import { BrowserWindow } from 'electron'
import { existsSync } from 'node:fs'
import { getDb } from '../db'
import { findDuplicates, getItemFile, thumbPathFor } from '../repo'
import { activeModel } from '../clip/embedder'
import { getPool } from '../workerpool/pool'
import { AbortError, isAbortError } from '../workerpool/protocol'
import type { SharpnessResult } from '../workerpool/tasks/quality'
import type { SimilarityCluster } from '../workerpool/tasks/similarity'
import { log } from '../logger'
import {
  CULL_BLUR_THRESHOLD,
  CULL_SIMILARITY_THRESHOLD,
  buildBurstGroupIds,
  buildSimilarGroupIds,
  pickKeepId,
  selectBlurFlags,
  type CullGroupDraft
} from './logic'
import { replaceCullResults } from './report'
import { recordCullStart, recordCullDone } from '../metrics/store'
import type { CullProgress } from '../../shared/types'

interface CandidateRow {
  id: number
  name: string
  path: string
  burst_key: string | null
  hash: string | null
  ai_score: number
}

let running = false
let abortController: AbortController | null = null
let lastEmitAt = 0
let lastPhase = ''
let lastProgress: CullProgress = { phase: 'done', done: 0, total: 0 }

function broadcast(progress: CullProgress): void {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send('cull:progress', progress)
  }
}

/** 进度节流：阶段切换 / 最后一项立即发，其余 ≥80ms 一次，避免 500 张刷爆 IPC */
function emit(progress: CullProgress, force = false): void {
  lastProgress = progress
  const now = Date.now()
  if (!force && progress.phase === lastPhase && progress.done < progress.total && now - lastEmitAt < 80) {
    return
  }
  lastPhase = progress.phase
  lastEmitAt = now
  broadcast(progress)
}

function sourceFor(row: CandidateRow): string | null {
  let source = thumbPathFor(row.id)
  if (!existsSync(source)) source = getItemFile(row.id) ?? ''
  if (!source || !existsSync(source)) return null
  return source
}

async function measureQuality(
  rows: CandidateRow[],
  signal: AbortSignal,
  quality: Map<number, number>
): Promise<void> {
  const total = rows.length
  emit({ phase: 'quality', done: 0, total }, true)
  if (total === 0) return
  let done = 0
  const chunkSize = Math.max(16, getPool().size * 4)
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    if (signal.aborted) throw new AbortError()
    const chunk = rows.slice(offset, offset + chunkSize)
    await Promise.all(
      chunk.map(async (row) => {
        if (signal.aborted) return
        const source = sourceFor(row)
        if (!source) {
          done += 1
          emit({ phase: 'quality', done, total })
          return
        }
        try {
          const result = await getPool().run<SharpnessResult>(
            'quality',
            { path: source, maxEdge: 512 },
            { signal }
          )
          quality.set(row.id, result.score)
        } catch (error) {
          if (isAbortError(error) || signal.aborted) return
        }
        done += 1
        emit({ phase: 'quality', done, total })
      })
    )
    if (signal.aborted) throw new AbortError()
  }
}

async function loadClipClusters(signal: AbortSignal): Promise<number[][]> {
  try {
    const model = activeModel()
    const rows = getDb()
      .prepare(
        `SELECT e.item_id, e.vec FROM embeddings e
         JOIN items i ON i.id = e.item_id
         WHERE e.model = ? AND i.trashed = 0 AND i.error IS NULL
         ORDER BY e.item_id`
      )
      .all(model.tag) as Array<{ item_id: number; vec: Buffer }>
    if (rows.length < 2) return []
    const items = rows.map((row) => {
      const vec = new Float32Array(Math.floor(row.vec.byteLength / 4))
      Buffer.from(vec.buffer).set(row.vec)
      return { id: row.item_id, vec }
    })
    const clusters = await getPool().run<SimilarityCluster[]>(
      'similarity',
      { items, threshold: CULL_SIMILARITY_THRESHOLD },
      { signal }
    )
    return clusters.map((cluster) => cluster.ids)
  } catch (error) {
    if (isAbortError(error) || signal.aborted) throw error
    // 无 CLIP 向量 / 模型缺失：降级为仅指纹分组，不阻塞其它阶段
    return []
  }
}

function fingerprintClusters(): number[][] {
  try {
    return findDuplicates().map((group) => group.items.map((item) => item.id))
  } catch {
    return []
  }
}

async function runAnalysis(signal: AbortSignal): Promise<void> {
  const db = getDb()
  const rows = db
    .prepare(
      `SELECT id, name, path, burst_key, hash, ai_score FROM items
       WHERE trashed = 0 AND error IS NULL ORDER BY id`
    )
    .all() as CandidateRow[]
  const total = rows.length
  const quality = new Map<number, number>()

  await measureQuality(rows, signal, quality)

  emit({ phase: 'similar', done: 0, total }, true)
  const clipClusters = await loadClipClusters(signal)
  if (signal.aborted) throw new AbortError()
  const fingerprintGroups = fingerprintClusters()
  const similarIds = buildSimilarGroupIds(clipClusters, fingerprintGroups, rows.map((row) => row.id))
  const aiScore = new Map(rows.map((row) => [row.id, row.ai_score]))
  const similarGroups: CullGroupDraft[] = similarIds.map((memberIds) => ({
    kind: 'similar' as const,
    keepItemId: pickKeepId(memberIds, quality, aiScore),
    memberIds
  }))
  emit({ phase: 'similar', done: total, total }, true)

  emit({ phase: 'burst', done: 0, total }, true)
  const burstIds = buildBurstGroupIds(rows.map((row) => ({ id: row.id, burstKey: row.burst_key })))
  const burstGroups: CullGroupDraft[] = burstIds.map((memberIds) => ({
    kind: 'burst' as const,
    keepItemId: pickKeepId(memberIds, quality, aiScore),
    memberIds
  }))
  emit({ phase: 'burst', done: total, total }, true)
  if (signal.aborted) throw new AbortError()

  const blur = selectBlurFlags(quality, CULL_BLUR_THRESHOLD)
  replaceCullResults({
    analyzedAt: Date.now(),
    total,
    groups: [...similarGroups, ...burstGroups],
    blur
  })
  recordCullDone()
  emit({ phase: 'done', done: total, total }, true)
}

/** 启动一次分析：单飞；真正的工作在后台跑，进度通过 cull:progress 广播 */
export async function analyzeCull(options: { force?: boolean } = {}): Promise<{ started: boolean }> {
  void options
  if (running) return { started: false }
  recordCullStart()
  running = true
  const controller = new AbortController()
  abortController = controller
  void runAnalysis(controller.signal)
    .catch((error) => {
      if (!isAbortError(error)) {
        void log.warn('cull', '挑片分析失败', { error: (error as Error).message })
      }
    })
    .finally(() => {
      if (abortController === controller) abortController = null
      running = false
      const done: CullProgress = {
        phase: 'done',
        done: lastProgress.done,
        total: lastProgress.total
      }
      broadcast(done)
    })
  return { started: true }
}

export function cancelCull(): void {
  abortController?.abort()
}
