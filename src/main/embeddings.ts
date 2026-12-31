import { existsSync } from 'node:fs'
import { getDb } from './db'
import { filteredIds, getItem, getItemFile, getItemsByIds, thumbPathFor } from './repo'
import { activeModel, embedText, resolveModelDir } from './clip/embedder'
import { EMBEDDING_MODELS, modelTotalBytes, type EmbeddingModelSpec } from './clip/models'
import {
  appendClipVectors,
  clearVectorCache,
  loadVectors,
  refreshSnapshot
} from './clip/vectorStore'
import { beginIndexing, endIndexing, isTagging } from './taskLock'
import { getPool } from './workerpool/pool'
import { isAbortError } from './workerpool/protocol'
import { createEmbedPayload, type EmbedResult } from './workerpool/tasks/embed'
import { log } from './logger'
import type {
  ClipProgress,
  ClipStatus,
  EmbeddingModelInfo,
  FilterState,
  Item
} from '../shared/types'

export { appendClipVectors, clipSnapshotFile } from './clip/vectorStore'

export interface ClipSearchResult {
  items: Item[]
  scores: number[]
  /** 本次结果范围（cap 之后）的总数，翻页用 */
  total: number
  /** cap 之前的完整命中数，用来告诉用户「候选有多少」 */
  matched: number
}

interface RankedEntry {
  id: number
  score: number
}

/** 最近三次查询的完整排序：翻页时不用重新打分 */
const RANK_CACHE_TTL = 60_000
const rankCache: Array<{ key: string; at: number; ranked: RankedEntry[] }> = []

let running = false
let cancelRequested = false
let indexAbort: AbortController | null = null

export function invalidateClipCache(): void {
  clearVectorCache()
  rankCache.length = 0
}

export function clipStatus(): ClipStatus {
  const db = getDb()
  const model = activeModel()
  const total = (
    db.prepare('SELECT COUNT(*) AS c FROM items WHERE trashed = 0 AND missing = 0').get() as {
      c: number
    }
  ).c
  const indexed = (
    db
      .prepare(
        `SELECT COUNT(*) AS c FROM embeddings e
         JOIN items i ON i.id = e.item_id
         WHERE e.model = ? AND i.trashed = 0 AND i.missing = 0`
      )
      .get(model.tag) as { c: number }
  ).c
  return {
    modelReady: resolveModelDir(model.id) !== null,
    modelId: model.id,
    modelLabel: model.label,
    modelBytes: modelTotalBytes(model.id),
    indexed,
    total,
    running,
    dim: model.dim
  }
}

/** 设置页展示用：每个模型的下载状态、当前是否启用、索引进度 */
export function listEmbeddingModels(): EmbeddingModelInfo[] {
  const db = getDb()
  const total = (
    db.prepare('SELECT COUNT(*) AS c FROM items WHERE trashed = 0 AND missing = 0').get() as {
      c: number
    }
  ).c
  const active = activeModel()
  const countIndexed = db.prepare(
    `SELECT COUNT(*) AS c FROM embeddings e
     JOIN items i ON i.id = e.item_id
     WHERE e.model = ? AND i.trashed = 0 AND i.missing = 0`
  )
  return Object.values(EMBEDDING_MODELS).map((spec) => ({
    id: spec.id,
    label: spec.label,
    note: spec.note,
    bytes: modelTotalBytes(spec.id),
    dim: spec.dim,
    ready: resolveModelDir(spec.id) !== null,
    active: spec.id === active.id,
    indexed: (countIndexed.get(spec.tag) as { c: number }).c,
    total,
    zhStrength: spec.zhStrength,
    speed: spec.speed,
    bestFor: spec.bestFor
  }))
}

export function cancelClipIndex(): void {
  cancelRequested = true
  indexAbort?.abort()
}

export interface IndexOptions {
  /** 只处理前 N 张（闲时小批量用，不传表示全部） */
  limit?: number
  /** 每张之前检查一次，返回 false 就提前收工（用户回来 / 开始导入） */
  shouldContinue?: () => boolean
}

/** ONNX 图像推断统一交给 worker 池；主进程只负责调度、写库、进度与取消 */
function embedPayloadFor(model: EmbeddingModelSpec, modelDir: string, id: number, path: string) {
  return createEmbedPayload(model, modelDir, [{ id, path }])
}

export async function indexEmbeddings(
  onProgress: (progress: ClipProgress) => void,
  options: IndexOptions = {}
): Promise<{ indexed: number; failed: number; cancelled: boolean; stopped: boolean }> {
  if (running) return { indexed: 0, failed: 0, cancelled: true, stopped: false }
  if (isTagging()) throw new Error('正在做自动归类，等它完成再建索引')
  const model = activeModel()
  const modelDir = resolveModelDir(model.id)
  if (!modelDir) throw new Error(`${model.label} 模型还没下载`)

  running = true
  beginIndexing()
  cancelRequested = false
  const abort = new AbortController()
  indexAbort = abort
  const db = getDb()

  try {
    const rows = db
      .prepare(
        `SELECT i.id, i.name FROM items i
         WHERE i.trashed = 0 AND i.missing = 0
           AND NOT EXISTS (SELECT 1 FROM embeddings e WHERE e.item_id = i.id AND e.model = ?)
         ORDER BY i.id
         LIMIT ?`
      )
      .all(model.tag, options.limit && options.limit > 0 ? Math.floor(options.limit) : -1) as Array<{
      id: number
      name: string
    }>

    const total = rows.length
    const insert = db.prepare(
      'INSERT OR REPLACE INTO embeddings(item_id, model, dim, vec) VALUES(?, ?, ?, ?)'
    )
    /** 写入攒够这么多条再提交；每张单独提交会 fsync 一次，几万张就是几万次磁盘抖动 */
    const COMMIT_BATCH = 32
    let indexed = 0
    let failed = 0
    let done = 0
    let stopped = false
    let pending = 0
    let current = ''
    let lastReport = 0
    const failureSamples: string[] = []
    /** 本批已提交、但还没进缓存的向量 */
    const batch: Array<{ id: number; vec: Float32Array }> = []

    /** 进度也别每张都发：每 16 张、且两次之间至少隔 1 秒，界面不会被消息刷屏 */
    const REPORT_EVERY = 16
    const REPORT_GAP_MS = 1000
    const report = (force = false): void => {
      const now = Date.now()
      if (!force && done % REPORT_EVERY !== 0 && now - lastReport < REPORT_GAP_MS) return
      lastReport = now
      onProgress({ done, total, current })
    }
    report(true)

    db.exec('BEGIN')
    let committed = false
    try {
      for (const row of rows) {
        if (cancelRequested) break
        if (options.shouldContinue && !options.shouldContinue()) {
          stopped = true
          break
        }
        // 缩略图已经压到 720px，解码成本比原图低一个数量级；缺失时才回退到原图
        let source = thumbPathFor(row.id)
        if (!existsSync(source)) source = getItemFile(row.id) ?? ''
        try {
          if (!source || !existsSync(source)) throw new Error('文件不可用')
          const embedded = await getPool().run<EmbedResult>(
            'embed',
            embedPayloadFor(model, modelDir, row.id, source),
            { signal: abort.signal }
          )
          const item = embedded.items[0]
          if (!item?.vec) throw new Error(item?.error || '未知错误')
          const vector = Float32Array.from(item.vec)
          insert.run(
            row.id,
            model.tag,
            vector.length,
            Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength)
          )
          indexed++
          batch.push({ id: row.id, vec: vector })
          if (++pending >= COMMIT_BATCH) {
            db.exec('COMMIT')
            db.exec('BEGIN')
            pending = 0
            // 提交成功才进缓存，避免把回滚掉的向量留在里面
            appendClipVectors(batch)
            batch.length = 0
          }
        } catch (error) {
          if (isAbortError(error)) break
          failed++
          // 只留前几条原因，够定位就行，避免日志被上万条刷爆
          if (failureSamples.length < 3) failureSamples.push((error as Error).message || '未知错误')
        }
        done++
        current = row.name
        report()
      }
      db.exec('COMMIT')
      committed = true
      appendClipVectors(batch)
      batch.length = 0
    } finally {
      if (!committed) {
        try {
          db.exec('ROLLBACK')
        } catch {
          /* 没有活动事务时忽略 */
        }
      }
    }
    report(true)

    // 索引结束顺手刷新快照，下次启动直接读文件；条数对不上就等下次检索重建
    refreshSnapshot(model.tag)

    if (failed > 0) {
      void log.warn('clip', '语义索引部分失败', { indexed, failed, total, samples: failureSamples })
    }
    return { indexed, failed, cancelled: cancelRequested, stopped }
  } finally {
    if (indexAbort === abort) indexAbort = null
    running = false
    endIndexing()
  }
}

/** 对当前库的候选照片完整打分一次，结果按查询缓存，翻页直接切片 */
async function rankedAll(
  vector: Float32Array,
  filter: FilterState,
  excludeId: number | undefined,
  key: string
): Promise<RankedEntry[]> {
  const now = Date.now()
  const cached = rankCache.find((entry) => entry.key === key)
  if (cached && now - cached.at < RANK_CACHE_TTL) return cached.ranked

  const { ids, data, dim, count } = await loadVectors()
  const allowed = filteredIds({ ...filter, query: '' })
  const queryLength = Math.min(dim, vector.length)
  const ranked: RankedEntry[] = []
  for (let row = 0; row < count; row += 1) {
    const id = ids[row]
    if (id === excludeId) continue
    if (!allowed.has(id)) continue
    const offset = row * dim
    let sum = 0
    for (let d = 0; d < queryLength; d += 1) sum += vector[d] * data[offset + d]
    ranked.push({ id, score: sum })
  }
  ranked.sort((a, b) => b.score - a.score)
  rankCache.unshift({ key, at: now, ranked })
  if (rankCache.length > 3) rankCache.length = 3
  return ranked
}

function pageResult(
  ranked: RankedEntry[],
  limit: number,
  offset: number,
  matched = ranked.length
): ClipSearchResult {
  const start = Math.max(0, Math.floor(offset))
  const page = ranked.slice(start, start + Math.max(1, Math.floor(limit)))
  return {
    items: getItemsByIds(page.map((entry) => entry.id)),
    scores: page.map((entry) => Number(entry.score.toFixed(3))),
    total: ranked.length,
    matched
  }
}

/**
 * 语义搜图默认只保留最相关的 top N。
 * CLIP 的分数分布很平（top1→top500 只衰减 9–15%），绝对阈值划不出干净界线，
 * 所以按固定条数收敛：精确 50 / 标准 200 / 全部 0（不限）。
 */
export const DEFAULT_SEMANTIC_CAP = 200

export async function searchByText(
  query: string,
  filter: FilterState,
  limit = 200,
  offset = 0,
  cap = DEFAULT_SEMANTIC_CAP
): Promise<ClipSearchResult> {
  const text = query.trim()
  if (!text) return { items: [], scores: [], total: 0, matched: 0 }
  const model = activeModel()
  const vector = await embedText(text)
  const key = `text|${model.tag}|${text}|${JSON.stringify({ ...filter, query: '' })}`
  const ranked = await rankedAll(vector, filter, undefined, key)
  // total 跟着 cap 收敛，翻页到上限就停；matched 保留完整候选数给界面显示
  const capped = cap > 0 && cap < ranked.length ? ranked.slice(0, cap) : ranked
  return pageResult(capped, limit, offset, ranked.length)
}

export async function searchSimilar(
  itemId: number,
  limit = 200,
  offset = 0
): Promise<ClipSearchResult> {
  const model = activeModel()
  const row = getDb()
    .prepare('SELECT vec FROM embeddings WHERE item_id = ? AND model = ?')
    .get(itemId, model.tag) as { vec: Buffer } | undefined
  if (!row) {
    const item = getItem(itemId)
    throw new Error(
      item ? `这张图还没有 ${model.label} 索引，先重建一次索引` : '图片不存在'
    )
  }
  const vector = new Float32Array(row.vec.byteLength / 4)
  Buffer.from(vector.buffer).set(row.vec)
  const key = `similar|${model.tag}|${itemId}`
  const ranked = await rankedAll(vector, {}, itemId, key)
  return pageResult(ranked, limit, offset)
}
