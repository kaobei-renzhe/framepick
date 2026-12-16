import { basename, dirname, join, sep } from 'node:path'
import { existsSync, unlinkSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { Database } from 'better-sqlite3'
import { getDb, getIndexPath, getLibraryPath } from './db'
import { RAW_EXT } from '../shared/formats'
import { THUMB_SUFFIX, type ThumbQuality } from '../shared/thumbs'
import { FLAG_FILTER_NOT_PICKED, FLAG_FILTER_NOT_REJECTED } from '../shared/types'
import type {
  DuplicateGroup,
  ExifData,
  FilterState,
  Folder,
  ImportDirNode,
  Item,
  ItemQuality,
  SmartFolder,
  Stats,
  Tag
} from '../shared/types'

interface ItemRow {
  id: number
  path: string
  name: string
  ext: string
  size: number
  width: number
  height: number
  mtime: number
  added_at: number
  hash: string | null
  dominant: string | null
  color_family: string | null
  palette: string | null
  exif: string | null
  rating: number
  note: string
  url: string | null
  missing: number
  flag: number
  pair_key: string | null
  burst_key: string | null
  stack_id: number | null
  stack_cover: number
  dir: string | null
  error: string | null
  reference: number
}

export function thumbPathFor(id: number, quality: ThumbQuality = 'mid'): string {
  const bucket = String(id % 100).padStart(2, '0')
  return join(getIndexPath(), 'thumbnails', bucket, `${id}${THUMB_SUFFIX[quality]}.webp`)
}

export function previewPathFor(id: number): string {
  const bucket = String(id % 100).padStart(2, '0')
  return join(getIndexPath(), 'previews', bucket, `${id}.jpg`)
}

function parseJson<T>(value: string | null): T | null {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

function loadTagsFor(db: Database, ids: number[]): Map<number, Tag[]> {
  const map = new Map<number, Tag[]>()
  if (ids.length === 0) return map
  for (const part of chunk(ids, 400)) {
    const rows = db
      .prepare(
        `SELECT it.item_id, t.id, t.name, t.color
         FROM item_tags it JOIN tags t ON t.id = it.tag_id
         WHERE it.item_id IN (${part.map(() => '?').join(',')})`
      )
      .all(...part) as Array<{ item_id: number; id: number; name: string; color: string }>
    for (const r of rows) {
      const list = map.get(r.item_id) ?? []
      list.push({ id: r.id, name: r.name, color: r.color, count: 0 })
      map.set(r.item_id, list)
    }
  }
  return map
}

function loadFoldersFor(db: Database, ids: number[]): Map<number, number[]> {
  const map = new Map<number, number[]>()
  if (ids.length === 0) return map
  for (const part of chunk(ids, 400)) {
    const rows = db
      .prepare(
        `SELECT item_id, folder_id FROM item_folders
         WHERE item_id IN (${part.map(() => '?').join(',')})`
      )
      .all(...part) as Array<{ item_id: number; folder_id: number }>
    for (const r of rows) {
      const list = map.get(r.item_id) ?? []
      list.push(r.folder_id)
      map.set(r.item_id, list)
    }
  }
  return map
}

function loadQualitiesFor(db: Database, ids: number[]): Map<number, ItemQuality> {
  const map = new Map<number, ItemQuality>()
  if (ids.length === 0) return map
  for (const part of chunk(ids, 400)) {
    const rows = db
      .prepare(
        `SELECT item_id, composition, exposure, color, sharpness, overall, comment, model, updated_at
         FROM quality_scores WHERE item_id IN (${part.map(() => '?').join(',')})`
      )
      .all(...part) as Array<{
      item_id: number
      composition: number
      exposure: number
      color: number
      sharpness: number
      overall: number
      comment: string
      model: string
      updated_at: number
    }>
    for (const r of rows) {
      map.set(r.item_id, {
        composition: r.composition,
        exposure: r.exposure,
        color: r.color,
        sharpness: r.sharpness,
        overall: r.overall,
        comment: r.comment,
        model: r.model,
        updatedAt: r.updated_at
      })
    }
  }
  return map
}

function mapItems(rows: ItemRow[]): Item[] {
  const db = getDb()
  const ids = rows.map((r) => r.id)
  const tagMap = loadTagsFor(db, ids)
  const folderMap = loadFoldersFor(db, ids)
  const qualityMap = loadQualitiesFor(db, ids)
  const { pairCounts, burstCounts, stackCounts } = loadGroupCounts(db, rows)
  return rows.map((r) => ({
    id: r.id,
    path: r.path,
    name: r.name,
    ext: r.ext,
    size: r.size,
    width: r.width,
    height: r.height,
    mtime: r.mtime,
    addedAt: r.added_at,
    rating: r.rating,
    note: r.note,
    url: r.url,
    flag: r.flag,
    pairCount: r.pair_key ? pairCounts.get(r.pair_key) ?? 1 : 1,
    burstCount: r.burst_key ? burstCounts.get(r.burst_key) ?? 1 : 1,
    stackId: r.stack_id,
    stackCount: r.stack_id ? stackCounts.get(r.stack_id) ?? 1 : 1,
    groupKey: r.stack_id ? `s${r.stack_id}` : r.burst_key,
    groupCount: r.stack_id
      ? stackCounts.get(r.stack_id) ?? 1
      : r.burst_key
        ? burstCounts.get(r.burst_key) ?? 1
        : 1,
    dominant: r.dominant,
    palette: parseJson<string[]>(r.palette) ?? [],
    exif: parseJson<ExifData>(r.exif),
    missing: r.missing,
    error: r.error ?? null,
    tags: tagMap.get(r.id) ?? [],
    folderIds: folderMap.get(r.id) ?? [],
    quality: qualityMap.get(r.id) ?? null,
    reference: r.reference ?? 0
  }))
}

function loadGroupCounts(
  db: Database,
  rows: ItemRow[]
): {
  pairCounts: Map<string, number>
  burstCounts: Map<string, number>
  stackCounts: Map<number, number>
} {
  const pairKeys = Array.from(new Set(rows.map((r) => r.pair_key).filter((k): k is string => !!k)))
  const burstKeys = Array.from(new Set(rows.map((r) => r.burst_key).filter((k): k is string => !!k)))
  const stackIds = Array.from(new Set(rows.map((r) => r.stack_id).filter((k): k is number => !!k)))
  const pairCounts = new Map<string, number>()
  const burstCounts = new Map<string, number>()
  const stackCounts = new Map<number, number>()

  for (const part of chunk(pairKeys, 400)) {
    const found = db
      .prepare(
        `SELECT pair_key, COUNT(*) AS c FROM items
         WHERE trashed = 0 AND pair_key IN (${part.map(() => '?').join(',')})
         GROUP BY pair_key`
      )
      .all(...part) as Array<{ pair_key: string; c: number }>
    for (const row of found) pairCounts.set(row.pair_key, row.c)
  }

  for (const part of chunk(burstKeys, 400)) {
    const found = db
      .prepare(
        `SELECT burst_key, COUNT(*) AS c FROM items
         WHERE trashed = 0 AND burst_key IN (${part.map(() => '?').join(',')})
           AND (pair_key IS NULL OR pair_cover = 1)
         GROUP BY burst_key`
      )
      .all(...part) as Array<{ burst_key: string; c: number }>
    for (const row of found) burstCounts.set(row.burst_key, row.c)
  }

  for (const part of chunk(stackIds, 400)) {
    const found = db
      .prepare(
        `SELECT stack_id, COUNT(*) AS c FROM items
         WHERE trashed = 0 AND missing = 0
           AND stack_id IN (${part.map(() => '?').join(',')})
         GROUP BY stack_id`
      )
      .all(...part) as Array<{ stack_id: number; c: number }>
    for (const row of found) stackCounts.set(row.stack_id, row.c)
  }

  return { pairCounts, burstCounts, stackCounts }
}

function buildWhere(filter: FilterState, params: Array<string | number>): string[] {
  const where: string[] = [filter.trashed ? 'i.trashed = 1' : 'i.trashed = 0']
  const expandedGroups = filter.expandedGroups ?? []
  const expandedBursts = expandedGroups.filter((key) => key.startsWith('b'))
  const expandedStacks = expandedGroups
    .filter((key) => key.startsWith('s'))
    .map((key) => Number(key.slice(1)))
    .filter((value) => Number.isFinite(value))

  if (filter.trashed) {
    // 回收站逐张展示，不按连拍/堆叠折叠，否则删掉的封面会把同组照片藏起来
  } else if (filter.errors) {
    // 异常视图：把导入失败的文件集中列出来，方便重新处理
    where.push('i.error IS NOT NULL')
  } else {
    where.push('i.error IS NULL')

    if (filter.missing) {
      // 丢失视图不折叠分组，逐张展示才方便重新定位
      where.push('i.missing = 1')
    } else {
      where.push('i.missing = 0', '(i.pair_key IS NULL OR i.pair_cover = 1)')

      if (expandedStacks.length) {
        where.push(
          `(i.stack_id IS NULL OR i.stack_cover = 1 OR i.stack_id IN (${expandedStacks
            .map(() => '?')
            .join(',')}))`
        )
        params.push(...expandedStacks)
      } else {
        where.push('(i.stack_id IS NULL OR i.stack_cover = 1)')
      }

      if (!filter.expandBursts) {
        if (expandedBursts.length) {
          where.push(
            `(i.burst_key IS NULL OR i.burst_cover = 1 OR i.burst_key IN (${expandedBursts
              .map(() => '?')
              .join(',')}))`
          )
          params.push(...expandedBursts)
        } else {
          where.push('(i.burst_key IS NULL OR i.burst_cover = 1)')
        }
      }
    }
  }
  if (filter.flag) {
    if (filter.flag === FLAG_FILTER_NOT_REJECTED) where.push('i.flag >= 0')
    else if (filter.flag === FLAG_FILTER_NOT_PICKED) where.push('i.flag = 0')
    else {
      where.push('i.flag = ?')
      params.push(filter.flag)
    }
  }

  if (filter.minRating && filter.minRating > 0) {
    where.push('i.rating >= ?')
    params.push(filter.minRating)
  }
  // ai_score 由 quality_scores 同步物化，-1 = 未评分，过滤不必再回表 EXISTS
  if (filter.minAiScore && filter.minAiScore > 0) {
    where.push('i.ai_score >= ?')
    params.push(filter.minAiScore)
  }
  if (filter.unscored) {
    where.push('i.ai_score < 0')
  }
  if (filter.onlyIds && filter.onlyIds.length > 0) {
    where.push(`i.id IN (${filter.onlyIds.map(() => '?').join(',')})`)
    params.push(...filter.onlyIds)
  }
  if (filter.pickAction) {
    // 客户的判断单独一张表，和主人自己的旗标互不干扰；
    // 历史里点「看这一单」时用 pickSessionId 指定会话
    const action =
      filter.pickAction === 'keep'
        ? "= 'keep'"
        : filter.pickAction === 'fix'
          ? "= 'fix'"
          : "IN ('keep','fix')"
    if (filter.pickSessionId) {
      where.push(
        `EXISTS (SELECT 1 FROM pick_items pi WHERE pi.item_id = i.id
                 AND pi.session_id = ? AND pi.action ${action})`
      )
      params.push(filter.pickSessionId)
    } else {
      where.push(
        `EXISTS (SELECT 1 FROM pick_items pi WHERE pi.item_id = i.id
                 AND pi.session_id = (SELECT id FROM pick_sessions
                                      WHERE received_at IS NOT NULL
                                      ORDER BY received_at DESC, id DESC LIMIT 1)
                 AND pi.action ${action})`
      )
    }
  }
  if (filter.colorFamily) {
    where.push('i.color_family = ?')
    params.push(filter.colorFamily)
  }
  if (filter.orientation === 'landscape') where.push('i.width > i.height')
  if (filter.orientation === 'portrait') where.push('i.height > i.width')
  if (filter.orientation === 'square') where.push('i.width = i.height')

  if (filter.folderId) {
    where.push('EXISTS (SELECT 1 FROM item_folders f WHERE f.item_id = i.id AND f.folder_id = ?)')
    params.push(filter.folderId)
  }

  if (filter.dir) {
    // 目录筛选包含子目录；用 instr 做前缀匹配，避开 Windows 路径的 LIKE 转义
    where.push(
      "(lower(i.dir) = lower(?) OR instr(lower(i.dir), lower(?)) = 1)"
    )
    params.push(filter.dir, filter.dir.endsWith(sep) ? filter.dir : `${filter.dir}${sep}`)
  }

  // 拍摄时间按 items.mtime（导入时写入 EXIF 拍摄时间，没有则退回文件修改时间）
  if (typeof filter.dateFrom === 'number' && Number.isFinite(filter.dateFrom)) {
    where.push('i.mtime >= ?')
    params.push(filter.dateFrom)
  }
  if (typeof filter.dateTo === 'number' && Number.isFinite(filter.dateTo)) {
    where.push('i.mtime <= ?')
    params.push(filter.dateTo)
  }
  if (filter.camera) {
    // EXIF 里的相机是「厂商 + 型号」拼出来的，用不区分大小写的包含匹配，别让 Agent 猜完整拼写
    where.push(
      "instr(lower(coalesce(json_extract(CASE WHEN json_valid(i.exif) THEN i.exif ELSE NULL END, '$.camera'), '')), lower(?)) > 0"
    )
    params.push(filter.camera)
  }
  if (filter.lens) {
    where.push(
      "instr(lower(coalesce(json_extract(CASE WHEN json_valid(i.exif) THEN i.exif ELSE NULL END, '$.lens'), '')), lower(?)) > 0"
    )
    params.push(filter.lens)
  }

  for (const tagId of filter.tagIds ?? []) {
    // 多级标签：选中父标签等于选中整棵子树，多个选中项之间仍是 AND
    const subtree = tagSubtreeIds(tagId)
    where.push(
      `EXISTS (SELECT 1 FROM item_tags it WHERE it.item_id = i.id
               AND it.tag_id IN (${subtree.map(() => '?').join(',')}))`
    )
    params.push(...subtree)
  }

  // 人像维度：同一维度内 OR（IN），维度之间 AND（多个 EXISTS）；
  // 取值下如果还挂了子标签，选中取值时连整棵子树一起命中，和普通标签的多级语义保持一致
  for (const tagIds of Object.values(filter.facets ?? {})) {
    const picked = (tagIds ?? []).filter((id) => Number.isFinite(id))
    if (!picked.length) continue
    const subtree = [...new Set(picked.flatMap((id) => tagSubtreeIds(id)))]
    where.push(
      `EXISTS (SELECT 1 FROM item_tags itf
               WHERE itf.item_id = i.id
                 AND itf.tag_id IN (${subtree.map(() => '?').join(',')}))`
    )
    params.push(...subtree)
  }

  const q = (filter.query ?? '').trim()
  if (q) {
    const like = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`
    if (q.length >= 3) {
      const fts = `"${q.replace(/"/g, '""')}"`
      where.push(
        `(i.id IN (SELECT rowid FROM items_fts WHERE items_fts MATCH ?)
          OR EXISTS (SELECT 1 FROM item_tags it2 JOIN tags t2 ON t2.id = it2.tag_id
                     WHERE it2.item_id = i.id AND t2.name LIKE ? ESCAPE '\\'))`
      )
      params.push(fts, like)
    } else {
      where.push(
        `(i.name LIKE ? ESCAPE '\\' OR i.note LIKE ? ESCAPE '\\' OR coalesce(i.url, '') LIKE ? ESCAPE '\\'
          OR EXISTS (SELECT 1 FROM item_tags it2 JOIN tags t2 ON t2.id = it2.tag_id
                     WHERE it2.item_id = i.id AND t2.name LIKE ? ESCAPE '\\'))`
      )
      params.push(like, like, like, like)
    }
  }

  return where
}

/** 列表总数缓存：翻页时不必每页重跑一次 COUNT；写操作会主动清空 */
const totalCache = new Map<string, { value: number; at: number }>()
const TOTAL_TTL_MS = 2000

export function invalidateItemTotals(): void {
  totalCache.clear()
}

export function listItems(
  filter: FilterState,
  offset = 0,
  limit = 200
): { items: Item[]; total: number } {
  const db = getDb()
  const params: Array<string | number> = []
  const where = buildWhere(filter, params)
  const whereSql = `WHERE ${where.join(' AND ')}`
  const sort = filter.sort ?? 'added'
  const orderMap: Record<string, string> = {
    added: 'i.added_at DESC, i.id DESC',
    name: 'i.name COLLATE NOCASE ASC',
    mtime: 'i.mtime DESC',
    rating: 'i.rating DESC, i.added_at DESC',
    size: 'i.size DESC',
    // 没评过分的（ai_score = -1）排在最后，走 idx_items_ai_score 索引
    ai: 'i.ai_score DESC, i.added_at DESC'
  }
  const order = orderMap[sort] ?? orderMap.added

  const cacheKey = `${getLibraryPath()}|${JSON.stringify(filter)}`
  const cached = totalCache.get(cacheKey)
  let total: number
  if (offset > 0 && cached && Date.now() - cached.at < TOTAL_TTL_MS) {
    total = cached.value
  } else {
    total = (db.prepare(`SELECT COUNT(*) AS c FROM items i ${whereSql}`).get(...params) as {
      c: number
    }).c
    totalCache.set(cacheKey, { value: total, at: Date.now() })
  }

  const rows = db
    .prepare(`SELECT i.* FROM items i ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as ItemRow[]

  return { items: mapItems(rows), total }
}

/**
 * 当前筛选条件下所有可见条目的 id（语义搜图用来限定候选范围）。
 */
export function filteredIds(filter: FilterState): Set<number> {
  const db = getDb()
  const params: Array<string | number> = []
  const where = buildWhere(filter, params)
  const rows = db
    .prepare(`SELECT i.id FROM items i WHERE ${where.join(' AND ')}`)
    .all(...params) as Array<{ id: number }>
  return new Set(rows.map((row) => row.id))
}

export function getItemsByIds(ids: number[]): Item[] {
  if (ids.length === 0) return []
  const db = getDb()
  const found = new Map<number, Item>()
  for (const part of chunk(ids, 400)) {
    const rows = db
      .prepare(`SELECT * FROM items WHERE id IN (${part.map(() => '?').join(',')})`)
      .all(...part) as ItemRow[]
    for (const item of mapItems(rows)) found.set(item.id, item)
  }
  return ids.map((id) => found.get(id)).filter((item): item is Item => !!item)
}

export function getItem(id: number): Item | null {
  const row = getDb().prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  if (!row) return null
  return mapItems([row])[0] ?? null
}

/**
 * 灯箱/详情页真正要显示的文件：RAW 用导入时抽出的内嵌预览，TIFF 用转好的 JPEG 预览。
 */
export function getItemFile(id: number): string | null {
  const row = getDb().prepare('SELECT path, ext FROM items WHERE id = ?').get(id) as
    | { path: string; ext: string }
    | undefined
  if (!row) return null
  if (RAW_EXT.has(row.ext) || row.ext === '.tif' || row.ext === '.tiff') {
    const preview = previewPathFor(id)
    if (existsSync(preview)) return preview
  }
  return row.path
}

/**
 * 灯箱专用：TIFF 没有预览时退到大缩略图，避免 Chromium 直接渲染原图导致空白。
 */
export function getLightboxFile(id: number): string | null {
  const row = getDb().prepare('SELECT path, ext FROM items WHERE id = ?').get(id) as
    | { path: string; ext: string }
    | undefined
  if (!row) return null
  if (row.ext === '.tif' || row.ext === '.tiff') {
    const preview = previewPathFor(id)
    if (existsSync(preview)) return preview
    const thumb = thumbPathFor(id)
    if (existsSync(thumb)) return thumb
  }
  return getItemFile(id)
}

export function updateItem(
  id: number,
  patch: { rating?: number; note?: string; url?: string; flag?: number }
): void {
  const sets: string[] = []
  const params: Array<string | number> = []
  if (patch.rating !== undefined) {
    sets.push('rating = ?')
    params.push(patch.rating)
  }
  if (patch.flag !== undefined) {
    sets.push('flag = ?')
    params.push(patch.flag)
  }
  if (patch.note !== undefined) {
    sets.push('note = ?')
    params.push(patch.note)
  }
  if (patch.url !== undefined) {
    sets.push('url = ?')
    params.push(patch.url)
  }
  if (sets.length === 0) return
  params.push(id)
  getDb().prepare(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`).run(...params)
}

/**
 * 批量更新：选中几千张时也只走一次 IPC。
 * 每 400 个 id 一批，批内用事务，按实际出现的字段拼 SET。
 */
export function bulkUpdate(
  ids: number[],
  patch: { rating?: number; note?: string; noteAppend?: boolean; url?: string; flag?: number }
): number {
  const clean = [...new Set(ids.filter((id) => Number.isFinite(id)))]
  if (clean.length === 0) return 0

  const sets: string[] = []
  const values: Array<string | number> = []
  if (patch.rating !== undefined) {
    sets.push('rating = ?')
    values.push(patch.rating)
  }
  if (patch.flag !== undefined) {
    sets.push('flag = ?')
    values.push(patch.flag)
  }
  if (patch.note !== undefined) {
    if (patch.noteAppend) {
      // 追加模式在库里用一条 SQL 完成：空备注直接写，否则换行接在后面
      sets.push("note = CASE WHEN trim(note) = '' THEN ? ELSE note || char(10) || ? END")
      values.push(patch.note, patch.note)
    } else {
      sets.push('note = ?')
      values.push(patch.note)
    }
  }
  if (patch.url !== undefined) {
    sets.push('url = ?')
    values.push(patch.url)
  }
  if (sets.length === 0) return 0

  const db = getDb()
  let updated = 0
  const tx = db.transaction((list: number[]) => {
    const placeholders = list.map(() => '?').join(',')
    db.prepare(`UPDATE items SET ${sets.join(', ')} WHERE id IN (${placeholders})`).run(
      ...values,
      ...list
    )
  })
  for (const part of chunk(clean, 400)) {
    tx(part)
    updated += part.length
  }
  return updated
}

/**
 * 保存大模型评分：同一张图重复评分只保留最新的一份。
 * 返回真正写入的条数（失败的图不会走到这里）。
 */
/**
 * 保存大模型判定的分类标签。
 *
 * 写入与本地零样本同一张 auto_tags 表，靠 model 字段区分来源（`llm:` 前缀）。
 * score 归一化到 0-1，与本地相似度同量纲；item_id 是主键，一张图只保留最新一条。
 */
export function saveLlmAutoTags(
  items: Array<{ itemId: number; category: string; confidence: number }>,
  model: string
): number {
  if (items.length === 0) return 0
  const db = getDb()
  const stmt = db.prepare(
    `INSERT INTO auto_tags (item_id, category, score, model) VALUES (?, ?, ?, ?)
     ON CONFLICT(item_id) DO UPDATE SET
       category = excluded.category,
       score = excluded.score,
       model = excluded.model`
  )
  const tx = db.transaction((list: typeof items) => {
    for (const item of list) {
      stmt.run(item.itemId, item.category, Math.max(0, Math.min(1, item.confidence / 100)), model)
    }
  })
  tx(items)
  return items.length
}

export function saveQualityScores(
  scores: Array<{
    itemId: number
    composition: number
    exposure: number
    color: number
    sharpness: number
    overall: number
    comment: string
  }>,
  model: string
): number {
  if (scores.length === 0) return 0
  const db = getDb()
  const stmt = db.prepare(
    `INSERT INTO quality_scores
       (item_id, composition, exposure, color, sharpness, overall, comment, model, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(item_id) DO UPDATE SET
       composition = excluded.composition,
       exposure = excluded.exposure,
       color = excluded.color,
       sharpness = excluded.sharpness,
       overall = excluded.overall,
       comment = excluded.comment,
       model = excluded.model,
       updated_at = excluded.updated_at`
  )
  // 列表的 ai 排序读 items.ai_score，写评分时同步一份，排序才能走索引
  const syncScore = db.prepare('UPDATE items SET ai_score = ? WHERE id = ?')
  const now = Date.now()
  const tx = db.transaction((list: typeof scores) => {
    for (const score of list) {
      stmt.run(
        score.itemId,
        score.composition,
        score.exposure,
        score.color,
        score.sharpness,
        score.overall,
        score.comment.slice(0, 300),
        model.slice(0, 80),
        now
      )
      syncScore.run(score.overall, score.itemId)
    }
  })
  tx(scores)
  return scores.length
}

/**
 * 移入回收站（软删除）：记录和缩略图都保留，方便 Ctrl+Z 撤销。
 */
export function trashItems(ids: number[]): void {
  const db = getDb()
  const stmt = db.prepare('UPDATE items SET trashed = 1 WHERE id = ?')
  const tx = db.transaction((list: number[]) => {
    for (const id of list) stmt.run(id)
  })
  tx(ids)
}

export function restoreItems(ids: number[]): void {
  const db = getDb()
  const stmt = db.prepare('UPDATE items SET trashed = 0 WHERE id = ?')
  const tx = db.transaction((list: number[]) => {
    for (const id of list) stmt.run(id)
  })
  tx(ids)
}

/** 把文件已丢失的记录一次性移入回收站，返回处理过的 id 以便撤销；不碰磁盘上的文件 */
export function trashMissing(): number[] {
  const ids = (
    getDb()
      .prepare('SELECT id FROM items WHERE trashed = 0 AND missing = 1')
      .all() as Array<{ id: number }>
  ).map((row) => row.id)
  if (ids.length) trashItems(ids)
  return ids
}

/**
 * AI 评分的候选数量。
 * total = 可参与评分的照片（未删、未丢、没有导入错误）；matched = 其中同时满足星级门槛与文件夹范围的。
 * 两个范围都不限时两者相等，未标星的照片也会被算进去。
 */
export function scoreCandidateCounts(
  minRating: number,
  folderIds: number[] = []
): { matched: number; total: number } {
  const db = getDb()
  const base = 'FROM items WHERE trashed = 0 AND missing = 0 AND error IS NULL'
  const total = (db.prepare(`SELECT COUNT(*) AS c ${base}`).get() as { c: number }).c
  const clauses: string[] = []
  const params: number[] = []
  if (minRating > 0) {
    clauses.push('rating >= ?')
    params.push(minRating)
  }
  if (folderIds.length > 0) {
    clauses.push(
      `id IN (SELECT item_id FROM item_folders WHERE folder_id IN (${folderIds
        .map(() => '?')
        .join(',')}))`
    )
    params.push(...folderIds)
  }
  if (clauses.length === 0) return { matched: total, total }
  const matched = (
    db.prepare(`SELECT COUNT(*) AS c ${base} AND ${clauses.join(' AND ')}`).get(...params) as {
      c: number
    }
  ).c
  return { matched, total }
}

/**
 * 彻底删除记录与缓存文件，仅用于导入失败时的清理。
 */
export function purgeItems(ids: number[]): void {
  const db = getDb()
  const del = db.prepare('DELETE FROM items WHERE id = ?')
  const delTags = db.prepare('DELETE FROM item_tags WHERE item_id = ?')
  const delFolders = db.prepare('DELETE FROM item_folders WHERE item_id = ?')
  const delVectors = db.prepare('DELETE FROM embeddings WHERE item_id = ?')
  const delAutoTags = db.prepare('DELETE FROM auto_tags WHERE item_id = ?')
  const delScores = db.prepare('DELETE FROM quality_scores WHERE item_id = ?')
  const tx = db.transaction((list: number[]) => {
    for (const id of list) {
      del.run(id)
      delTags.run(id)
      delFolders.run(id)
      delVectors.run(id)
      delAutoTags.run(id)
      delScores.run(id)
      for (const p of [thumbPathFor(id), thumbPathFor(id, 'low'), thumbPathFor(id, 'high'), previewPathFor(id)]) {
        try {
          if (existsSync(p)) unlinkSync(p)
        } catch {
          /* 缩略图清理失败不影响记录删除 */
        }
      }
    }
  })
  tx(ids)
}

/** 清空回收站：分批彻底删除，返回删掉的条数 */
export function purgeAllTrashed(): number {
  const rows = getDb().prepare('SELECT id FROM items WHERE trashed = 1').all() as Array<{
    id: number
  }>
  const ids = rows.map((row) => row.id)
  for (let start = 0; start < ids.length; start += 400) {
    purgeItems(ids.slice(start, start + 400))
  }
  return ids.length
}

/**
 * 损坏/无法识别的文件不删记录，只打上错误标记，
 * 这样导入不会中断，事后还能在「导入异常」里看到它们。
 */
export function markItemError(id: number, message: string): void {
  const db = getDb()
  db.prepare('UPDATE items SET error = ?, width = 0, height = 0 WHERE id = ?').run(
    message.slice(0, 300),
    id
  )
  for (const p of [thumbPathFor(id), thumbPathFor(id, 'low'), thumbPathFor(id, 'high'), previewPathFor(id)]) {
    try {
      if (existsSync(p)) unlinkSync(p)
    } catch {
      /* 半成品缩略图清理失败忽略 */
    }
  }
}

export interface Source {
  path: string
  recursive: number
}

/**
 * 手动堆叠：把选中的图片收成一组，封面取评分最高的一张。
 * 手动堆叠优先于自动连拍，成员原有的连拍标记会被清掉。
 */
export function createStack(ids: number[]): number {
  const db = getDb()
  const clean = Array.from(new Set(ids))
  if (clean.length < 2) throw new Error('至少选择两张图片')

  const rows = db
    .prepare(
      `SELECT id, rating FROM items
       WHERE trashed = 0 AND id IN (${clean.map(() => '?').join(',')})`
    )
    .all(...clean) as Array<{ id: number; rating: number }>
  if (rows.length < 2) throw new Error('可用的图片不足两张')

  const info = db.prepare('INSERT INTO stacks(name, created_at) VALUES(NULL, ?)').run(Date.now())
  const stackId = Number(info.lastInsertRowid)
  const cover = [...rows].sort((a, b) => b.rating - a.rating || a.id - b.id)[0]

  const update = db.prepare(
    `UPDATE items SET stack_id = ?, stack_cover = ?, burst_key = NULL, burst_cover = 0 WHERE id = ?`
  )
  const tx = db.transaction(() => {
    for (const row of rows) update.run(stackId, row.id === cover.id ? 1 : 0, row.id)
  })
  tx()
  return stackId
}

export function unstack(stackId: number): void {
  const db = getDb()
  const tx = db.transaction(() => {
    db.prepare('UPDATE items SET stack_id = NULL, stack_cover = 0 WHERE stack_id = ?').run(stackId)
    db.prepare('DELETE FROM stacks WHERE id = ?').run(stackId)
  })
  tx()
}

export function listSources(): Source[] {
  return getDb().prepare('SELECT path, recursive FROM sources').all() as Source[]
}

export function addSources(entries: Array<{ path: string; recursive: boolean }>): void {
  const db = getDb()
  const stmt = db.prepare('INSERT OR IGNORE INTO sources(path, recursive) VALUES(?, ?)')
  const tx = db.transaction(() => {
    for (const entry of entries) stmt.run(entry.path, entry.recursive ? 1 : 0)
  })
  tx()
}

export function markMissingByPath(paths: string[]): number {
  const db = getDb()
  const stmt = db.prepare('UPDATE items SET missing = 1 WHERE path = ? AND trashed = 0')
  let changed = 0
  const tx = db.transaction(() => {
    for (const p of paths) changed += stmt.run(p).changes
  })
  tx()
  return changed
}

/**
 * 库内有没有照片的路径落在这个目录之下。
 * 用于 watcher：目录被改名/移走后只剩旧名字（枚举不到里面的文件），
 * 靠它判断这个「消失的路径」是不是一整夹照片，值不值得做一次整库对账。
 * 沿用目录筛选用过的 instr 前缀匹配，避开 Windows 路径的 LIKE 转义。
 */
export function hasItemsUnder(dir: string): boolean {
  const prefix = dir.endsWith(sep) ? dir : `${dir}${sep}`
  const row = getDb()
    .prepare(
      'SELECT 1 AS hit FROM items WHERE trashed = 0 AND instr(lower(path), lower(?)) = 1 LIMIT 1'
    )
    .get(prefix)
  return Boolean(row)
}

/**
 * 文件被移动/改名后，把新路径接回原来的记录，保住标签和评分。
 * 优先按「文件名 + 大小」匹配；改名场景下名字会变，退化成「同大小且旧路径已不存在」的唯一候选。
 */
export function findMissingMatch(name: string, size: number): { id: number; path: string } | null {
  const rows = getDb()
    .prepare(
      `SELECT id, path, name, missing FROM items
       WHERE trashed = 0 AND size = ?
       ORDER BY (name = ?) DESC, missing DESC LIMIT 20`
    )
    .all(size, name) as Array<{ id: number; path: string; name: string; missing: number }>

  const orphans = rows.filter((row) => !existsSync(row.path))
  const sameName = orphans.find((row) => row.name === name)
  if (sameName) return sameName
  // 只有唯一孤儿时才认领，避免把同尺寸的另一张图错接过来
  return orphans.length === 1 ? orphans[0] : null
}

export function relinkItem(id: number, path: string, name: string, ext: string): boolean {
  try {
    // 目录也要跟着更新，否则「源目录」树和目录筛选还停在旧位置
    getDb()
      .prepare('UPDATE items SET path = ?, name = ?, ext = ?, dir = ?, missing = 0 WHERE id = ?')
      .run(path, name, ext, dirname(path), id)
    return true
  } catch {
    // 新路径已被别的记录占用
    return false
  }
}

/**
 * 刷新图库：分批异步 stat，按 64 并发让出事件循环。
 * 3 万张时同步逐条 existsSync 会把主进程冻住好几秒。
 */
export async function rescan(): Promise<{ missing: number; restored: number }> {
  const db = getDb()
  const rows = db.prepare('SELECT id, path, missing FROM items WHERE trashed = 0').all() as Array<{
    id: number
    path: string
    missing: number
  }>
  const results = new Array<number>(rows.length).fill(0)
  let cursor = 0
  const worker = async (): Promise<void> => {
    while (cursor < rows.length) {
      const index = cursor++
      const row = rows[index]
      try {
        await stat(row.path)
      } catch {
        results[index] = 1
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(64, rows.length) }, worker))

  let missing = 0
  let restored = 0
  const changed: Array<{ id: number; gone: number }> = []
  rows.forEach((row, index) => {
    const gone = results[index] ? 1 : 0
    if (gone) missing++
    else if (row.missing) restored++
    if (gone !== row.missing) changed.push({ id: row.id, gone })
  })
  if (changed.length) {
    const upd = db.prepare('UPDATE items SET missing = ? WHERE id = ?')
    db.transaction(() => {
      for (const entry of changed) upd.run(entry.gone, entry.id)
    })()
  }
  return { missing, restored }
}

export function stats(): Stats {
  const db = getDb()
  const row = db
    .prepare(
      `SELECT
         coalesce(SUM(CASE WHEN missing = 0 AND error IS NULL THEN 1 ELSE 0 END), 0) AS total,
         coalesce(SUM(CASE WHEN missing = 0 AND error IS NULL THEN size ELSE 0 END), 0) AS bytes
       FROM items
       WHERE trashed = 0
         AND (pair_key IS NULL OR pair_cover = 1)
         AND (burst_key IS NULL OR burst_cover = 1)
         AND (stack_id IS NULL OR stack_cover = 1)`
    )
    .get() as { total: number; bytes: number }
  // 丢失数量按“逐张”统计，和「文件丢失」视图里的条数保持一致
  const missing = (
    db.prepare('SELECT COUNT(*) AS c FROM items WHERE trashed = 0 AND missing = 1').get() as {
      c: number
    }
  ).c
  const errors = (
    db.prepare('SELECT COUNT(*) AS c FROM items WHERE trashed = 0 AND error IS NOT NULL').get() as {
      c: number
    }
  ).c
  const tags = (db.prepare('SELECT COUNT(*) AS c FROM tags').get() as { c: number }).c
  const folders = (db.prepare('SELECT COUNT(*) AS c FROM folders').get() as { c: number }).c
  const trashed = (
    db.prepare('SELECT COUNT(*) AS c FROM items WHERE trashed = 1').get() as { c: number }
  ).c
  // 「客户已选」入口用：最近一单里客户要的 + 要修的
  const clientPicked = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT pi.item_id) AS c
         FROM pick_items pi JOIN items i ON i.id = pi.item_id
         WHERE pi.action IN ('keep','fix') AND i.trashed = 0
           AND pi.session_id = (SELECT id FROM pick_sessions
                                WHERE received_at IS NOT NULL
                                ORDER BY received_at DESC, id DESC LIMIT 1)`
      )
      .get() as { c: number }
  ).c
  return { total: row.total, missing, bytes: row.bytes, tags, folders, errors, clientPicked, trashed }
}

interface DirBucket {
  path: string
  name: string
  count: number
  children: Map<string, DirBucket>
}

/**
 * 媒体库的源目录树：优先以图库目录为根，按原始层级组织；
 * 图库之外导入的目录单独成根。这样不会出现一长串「绝对路径」平铺。
 */
export function listDirTree(): ImportDirNode[] {
  const db = getDb()
  const rows = db
    .prepare(
      `SELECT dir, COUNT(*) AS c FROM items
       WHERE trashed = 0 AND missing = 0 AND error IS NULL AND dir IS NOT NULL AND dir <> ''
       GROUP BY dir`
    )
    .all() as Array<{ dir: string; c: number }>
  if (rows.length === 0) return []

  const sources = listSources()
    .map((source) => source.path.replace(/[\\/]+$/, ''))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  const library = getLibraryPath().replace(/[\\/]+$/, '')

  const roots = new Map<string, DirBucket>()
  const ensure = (nodePath: string, nodeName: string): DirBucket => {
    const found = roots.get(nodePath.toLowerCase())
    if (found) return found
    const created: DirBucket = {
      path: nodePath,
      name: nodeName || nodePath,
      count: 0,
      children: new Map()
    }
    roots.set(nodePath.toLowerCase(), created)
    return created
  }

  const isInside = (child: string, parent: string): boolean => {
    const c = child.toLowerCase()
    const p = parent.toLowerCase()
    return c === p || c.startsWith(`${p}${sep}`)
  }

  const addUnder = (rootPath: string, rootName: string, dir: string, count: number): void => {
    let node = ensure(rootPath, rootName)
    const rest = dir.slice(rootPath.length).split(sep).filter(Boolean)
    let currentPath = rootPath
    for (const segment of rest) {
      currentPath = currentPath.endsWith(sep)
        ? `${currentPath}${segment}`
        : `${currentPath}${sep}${segment}`
      const key = currentPath.toLowerCase()
      let child = node.children.get(key)
      if (!child) {
        child = { path: currentPath, name: segment, count: 0, children: new Map() }
        node.children.set(key, child)
      }
      node = child
    }
    node.count += count
  }

  const unmatched: Array<{ dir: string; count: number }> = []
  for (const row of rows) {
    const dir = row.dir
    const lower = dir.toLowerCase()
    const source = sources.find(
      (entry) =>
        lower === entry.toLowerCase() || lower.startsWith(`${entry.toLowerCase()}${sep}`)
    )

    if (library && isInside(dir, library)) {
      addUnder(library, basename(library) || library, dir, row.c)
    } else if (source) {
      addUnder(source, basename(source) || source, dir, row.c)
    } else {
      // 既不在图库内、也没有登记来源：等所有行处理完，用公共父目录统一成树
      unmatched.push({ dir, count: row.c })
    }
  }

  if (unmatched.length > 0) {
    const ancestor = commonAncestor(unmatched.map((item) => item.dir))
    const name = basename(ancestor) || ancestor
    for (const item of unmatched) addUnder(ancestor, name, item.dir, item.count)
  }

  const finalize = (node: DirBucket): ImportDirNode => {
    const children = [...node.children.values()]
      .map(finalize)
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    return {
      path: node.path,
      name: node.name,
      count: node.count,
      total: node.count + children.reduce((sum, child) => sum + child.total, 0),
      children
    }
  }

  return [...roots.values()]
    .map(finalize)
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
}

/** 多个目录的最深公共父目录，用来给「找不到来源」的图片兜底成树 */
function commonAncestor(dirs: string[]): string {
  if (dirs.length === 0) return ''
  if (dirs.length === 1) return dirs[0]
  const split = dirs.map((dir) => dir.split(sep).filter(Boolean))
  const first = split[0]
  let length = 0
  while (
    length < first.length &&
    split.every((parts) => (parts[length] ?? '').toLowerCase() === first[length].toLowerCase())
  ) {
    length++
  }
  const prefix = first.slice(0, length).join(sep)
  if (!prefix) return dirs[0]
  // 盘符根（E:）要补一个分隔符，避免后续拼接成 E:照片
  return /^[a-zA-Z]:$/.test(prefix) ? `${prefix}${sep}` : prefix
}

export function listTags(): Tag[] {
  return getDb()
    .prepare(
      `SELECT t.id, t.name, t.color, t.parent_id AS parentId, t.facet_id AS facetId,
              coalesce(SUM(CASE WHEN i.id IS NULL THEN 0 ELSE 1 END), 0) AS count
       FROM tags t
       LEFT JOIN item_tags it ON it.tag_id = t.id
       LEFT JOIN items i ON i.id = it.item_id AND i.trashed = 0 AND i.missing = 0
       GROUP BY t.id ORDER BY t.name COLLATE NOCASE`
    )
    .all() as Tag[]
}

/** 某个标签的整棵子树（含自身），用于筛选与防环校验 */
export function tagSubtreeIds(tagId: number): number[] {
  const rows = getDb()
    .prepare(
      `WITH RECURSIVE sub(id) AS (
         SELECT ?
         UNION ALL
         SELECT t.id FROM tags t JOIN sub ON t.parent_id = sub.id
       ) SELECT id FROM sub`
    )
    .all(tagId) as Array<{ id: number }>
  return rows.map((row) => row.id)
}

export function createTag(name: string, color = '#7aa2f7', parentId: number | null = null): Tag {
  const db = getDb()
  const clean = name.trim()
  const existing = db
    .prepare('SELECT id, name, color, parent_id AS parentId, facet_id AS facetId FROM tags WHERE name = ?')
    .get(clean) as { id: number; name: string; color: string; parentId: number | null; facetId: string | null } | undefined
  if (existing) return { ...existing, count: 0 }
  const parent =
    parentId === null ? null : (db.prepare('SELECT id FROM tags WHERE id = ?').get(parentId) ? parentId : null)
  const info = db
    .prepare('INSERT INTO tags(name, color, created_at, parent_id) VALUES(?, ?, ?, ?)')
    .run(clean, color, Date.now(), parent)
  return { id: Number(info.lastInsertRowid), name: clean, color, count: 0, parentId: parent }
}

/** 调整标签层级；禁止挂到自己或自己的后代下面 */
export function setTagParent(id: number, parentId: number | null): void {
  const db = getDb()
  let cursor = parentId
  const seen = new Set<number>()
  while (cursor !== null) {
    if (cursor === id) throw new Error('不能挂到自己或自己的子标签下面')
    if (seen.has(cursor)) throw new Error('标签层级存在循环，请先整理好再改')
    seen.add(cursor)
    const row = db.prepare('SELECT parent_id AS parentId FROM tags WHERE id = ?').get(cursor) as
      | { parentId: number | null }
      | undefined
    if (!row) throw new Error('目标标签不存在')
    cursor = row.parentId ?? null
  }
  db.prepare('UPDATE tags SET parent_id = ? WHERE id = ?').run(parentId, id)
}

export function deleteTag(id: number): void {
  const db = getDb()
  const row = db.prepare('SELECT parent_id AS parentId FROM tags WHERE id = ?').get(id) as
    | { parentId: number | null }
    | undefined
  const parent = row?.parentId ?? null
  const tx = db.transaction(() => {
    // 子标签上提一层，不跟着一起消失
    db.prepare('UPDATE tags SET parent_id = ? WHERE parent_id = ?').run(parent, id)
    db.prepare('DELETE FROM item_tags WHERE tag_id = ?').run(id)
    db.prepare('DELETE FROM tags WHERE id = ?').run(id)
  })
  tx()
}

export function setTag(itemIds: number[], tagId: number, add: boolean): void {
  const db = getDb()
  // 目标可能在拖拽途中被删掉，明确报错好让界面提示，而不是静默成功
  if (add && !db.prepare('SELECT 1 FROM tags WHERE id = ?').get(tagId)) {
    throw new Error('目标标签已不存在，刷新后再试')
  }
  const stmt = add
    ? db.prepare('INSERT OR IGNORE INTO item_tags(item_id, tag_id) VALUES(?, ?)')
    : db.prepare('DELETE FROM item_tags WHERE item_id = ? AND tag_id = ?')
  const tx = db.transaction(() => {
    for (const itemId of itemIds) stmt.run(itemId, tagId)
  })
  tx()
}

/**
 * 文件夹列表：扁平返回，带上父级与同级排序，由渲染层组树。
 * 封面优先用户指定的那张，失效时回退到文件夹里最新加入的一张。
 */
export function listFolders(): Folder[] {
  const db = getDb()
  const rows = db
    .prepare(
      `SELECT f.id, f.name, f.parent_id AS parentId, f.sort, f.cover_item_id AS coverItemId,
              coalesce(f.note, '') AS note,
              coalesce(SUM(CASE WHEN i.id IS NULL THEN 0 ELSE 1 END), 0) AS count
       FROM folders f
       LEFT JOIN item_folders fi ON fi.folder_id = f.id
       LEFT JOIN items i ON i.id = fi.item_id AND i.trashed = 0 AND i.missing = 0
       GROUP BY f.id
       ORDER BY f.sort, f.name COLLATE NOCASE`
    )
    .all() as Array<{
    id: number
    name: string
    parentId: number | null
    sort: number
    coverItemId: number | null
    note: string
    count: number
  }>

  const fallback = new Map<number, number>()
  const candidates = db
    .prepare(
      `SELECT fi.folder_id AS folderId, i.id
       FROM item_folders fi
       JOIN items i ON i.id = fi.item_id
       WHERE i.trashed = 0 AND i.missing = 0
       ORDER BY i.added_at DESC, i.id DESC`
    )
    .all() as Array<{ folderId: number; id: number }>
  for (const row of candidates) {
    if (!fallback.has(row.folderId)) fallback.set(row.folderId, row.id)
  }
  const usable = db.prepare('SELECT 1 FROM items WHERE id = ? AND trashed = 0 AND missing = 0')

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    count: row.count,
    parentId: row.parentId ?? null,
    sort: row.sort,
    coverItemId:
      (row.coverItemId && usable.get(row.coverItemId) ? row.coverItemId : null) ??
      fallback.get(row.id) ??
      null,
    note: row.note
  }))
}

export function createFolder(name: string, parentId: number | null = null): Folder {
  const db = getDb()
  const clean = name.trim()
  if (!clean) throw new Error('文件夹名不能为空')
  if (parentId !== null && !db.prepare('SELECT 1 FROM folders WHERE id = ?').get(parentId)) {
    throw new Error('上级文件夹已不存在，刷新后再试')
  }
  const existing = db.prepare('SELECT id FROM folders WHERE name = ?').get(clean)
  if (existing) throw new Error('已经有同名文件夹了')
  const next = db
    .prepare(
      'SELECT coalesce(MAX(sort), -1) + 1 AS sort FROM folders WHERE coalesce(parent_id, 0) = coalesce(?, 0)'
    )
    .get(parentId) as { sort: number }
  const info = db
    .prepare('INSERT INTO folders(name, created_at, parent_id, sort) VALUES(?, ?, ?, ?)')
    .run(clean, Date.now(), parentId, next.sort)
  return {
    id: Number(info.lastInsertRowid),
    name: clean,
    count: 0,
    parentId,
    sort: next.sort,
    coverItemId: null,
    note: ''
  }
}

export function renameFolder(id: number, name: string): void {
  const db = getDb()
  const clean = name.trim()
  if (!clean) throw new Error('文件夹名不能为空')
  if (!db.prepare('SELECT 1 FROM folders WHERE id = ?').get(id)) {
    throw new Error('文件夹已不存在')
  }
  const dup = db.prepare('SELECT id FROM folders WHERE name = ? AND id <> ?').get(clean, id)
  if (dup) throw new Error('已经有同名文件夹了')
  db.prepare('UPDATE folders SET name = ? WHERE id = ?').run(clean, id)
}

/** 移动文件夹：可以换父级，也可以在目标同级里插到指定位置 */
export function moveFolder(id: number, parentId: number | null, index: number): void {
  const db = getDb()
  const self = db.prepare('SELECT id FROM folders WHERE id = ?').get(id)
  if (!self) throw new Error('文件夹已不存在')
  if (parentId !== null) {
    if (!db.prepare('SELECT 1 FROM folders WHERE id = ?').get(parentId)) {
      throw new Error('目标文件夹已不存在，刷新后再试')
    }
    // 不能把文件夹挂到自己或自己的子孙下面
    let cursor: number | null = parentId
    const seen = new Set<number>()
    while (cursor !== null) {
      if (cursor === id) throw new Error('不能把文件夹移到它自己的子文件夹里')
      if (seen.has(cursor)) break
      seen.add(cursor)
      const row = db.prepare('SELECT parent_id AS parentId FROM folders WHERE id = ?').get(cursor) as
        | { parentId: number | null }
        | undefined
      cursor = row?.parentId ?? null
    }
  }

  const siblings = db
    .prepare(
      `SELECT id FROM folders
       WHERE id <> ? AND coalesce(parent_id, 0) = coalesce(?, 0)
       ORDER BY sort, name COLLATE NOCASE`
    )
    .all(id, parentId) as Array<{ id: number }>
  const at = Math.max(0, Math.min(Number.isFinite(index) ? index : siblings.length, siblings.length))
  siblings.splice(at, 0, { id })

  const update = db.prepare('UPDATE folders SET parent_id = ?, sort = ? WHERE id = ?')
  db.transaction(() => {
    siblings.forEach((row, position) => update.run(parentId, position, row.id))
  })()
}

export function setFolderCover(id: number, itemId: number | null): void {
  const db = getDb()
  if (!db.prepare('SELECT 1 FROM folders WHERE id = ?').get(id)) {
    throw new Error('文件夹已不存在')
  }
  if (itemId !== null) {
    const item = db
      .prepare('SELECT 1 FROM items WHERE id = ? AND trashed = 0 AND missing = 0')
      .get(itemId)
    if (!item) throw new Error('这张照片已经不在图库里了')
  }
  db.prepare('UPDATE folders SET cover_item_id = ? WHERE id = ?').run(itemId, id)
}

/** 删除文件夹：里面的照片只解除归档，子文件夹上提到它的上一级 */
export function deleteFolder(id: number): void {
  const db = getDb()
  const row = db.prepare('SELECT parent_id AS parentId FROM folders WHERE id = ?').get(id) as
    | { parentId: number | null }
    | undefined
  const parentId = row?.parentId ?? null
  db.transaction(() => {
    db.prepare('UPDATE folders SET parent_id = ? WHERE parent_id = ?').run(parentId, id)
    db.prepare('DELETE FROM item_folders WHERE folder_id = ?').run(id)
    db.prepare('DELETE FROM folders WHERE id = ?').run(id)
  })()
}

export function addToFolder(itemIds: number[], folderId: number): void {
  const db = getDb()
  // 目标文件夹可能已被删除：拖拽落点还在，但库里已经没了
  if (!db.prepare('SELECT 1 FROM folders WHERE id = ?').get(folderId)) {
    throw new Error('目标文件夹已不存在，刷新后再试')
  }
  const stmt = db.prepare('INSERT OR IGNORE INTO item_folders(item_id, folder_id) VALUES(?, ?)')
  const tx = db.transaction(() => {
    for (const id of itemIds) stmt.run(id, folderId)
  })
  tx()
}

export function removeFromFolder(itemIds: number[], folderId: number): void {
  const db = getDb()
  const stmt = db.prepare('DELETE FROM item_folders WHERE item_id = ? AND folder_id = ?')
  const tx = db.transaction(() => {
    for (const id of itemIds) stmt.run(id, folderId)
  })
  tx()
}

export function listSmart(): SmartFolder[] {
  const rows = getDb().prepare('SELECT id, name, filter FROM smart_folders ORDER BY id').all() as Array<{
    id: number
    name: string
    filter: string
  }>
  return rows.map((r) => ({ id: r.id, name: r.name, filter: parseJson<FilterState>(r.filter) ?? {} }))
}

export function saveSmart(name: string, filter: FilterState): SmartFolder {
  const db = getDb()
  const info = db
    .prepare(
      `INSERT INTO smart_folders(name, filter) VALUES(?, ?)
       ON CONFLICT(name) DO UPDATE SET filter = excluded.filter`
    )
    .run(name.trim(), JSON.stringify(filter))
  const id =
    Number(info.lastInsertRowid) ||
    (db.prepare('SELECT id FROM smart_folders WHERE name = ?').get(name.trim()) as { id: number }).id
  return { id, name: name.trim(), filter }
}

export function deleteSmart(id: number): void {
  getDb().prepare('DELETE FROM smart_folders WHERE id = ?').run(id)
}

export interface ExportRow {
  name: string
  path: string
  ext: string
  size: number
  width: number
  height: number
  takenAt: number
  rating: number
  flag: number
  note: string
  url: string | null
  missing: number
  tags: string[]
  folders: string[]
  exif: ExifData | null
  pairCount: number
  burstCount: number
  stackCount: number
}

export function exportRows(): ExportRow[] {
  const db = getDb()
  const rows = db
    .prepare('SELECT * FROM items WHERE trashed = 0 ORDER BY added_at DESC')
    .all() as ItemRow[]
  const ids = rows.map((r) => r.id)
  const tagMap = loadTagsFor(db, ids)
  const folderMap = loadFoldersFor(db, ids)
  const { pairCounts, burstCounts, stackCounts } = loadGroupCounts(db, rows)
  const folderNames = new Map(listFolders().map((folder) => [folder.id, folder.name]))

  return rows.map((row) => ({
    name: row.name,
    path: row.path,
    ext: row.ext,
    size: row.size,
    width: row.width,
    height: row.height,
    takenAt: row.mtime,
    rating: row.rating,
    flag: row.flag,
    note: row.note,
    url: row.url,
    missing: row.missing,
    tags: (tagMap.get(row.id) ?? []).map((tag) => tag.name),
    folders: (folderMap.get(row.id) ?? [])
      .map((id) => folderNames.get(id))
      .filter((name): name is string => !!name),
    exif: parseJson<ExifData>(row.exif),
    pairCount: row.pair_key ? pairCounts.get(row.pair_key) ?? 1 : 1,
    burstCount: row.burst_key ? burstCounts.get(row.burst_key) ?? 1 : 1,
    stackCount: row.stack_id ? stackCounts.get(row.stack_id) ?? 1 : 1
  }))
}

export function findDuplicates(): DuplicateGroup[] {
  const rows = getDb()
    .prepare(
      `SELECT id, hash FROM items
       WHERE hash IS NOT NULL AND hash <> '' AND trashed = 0 AND missing = 0 AND error IS NULL
       ORDER BY id`
    )
    .all() as Array<{ id: number; hash: string }>
  const valid = rows.filter((row) => /^[0-9a-f]{16}$/i.test(row.hash))
  if (valid.length < 2) return []

  // 64 位哈希按 8 个字节分别掩码建桶：
  // 差异 ≤6 bit 时必然至少有一个字节完全一致，这样既不会漏报，也不用全量两两比较。
  const buckets = new Map<string, number[]>()
  for (let index = 0; index < valid.length; index++) {
    const hash = valid[index].hash
    for (let byte = 0; byte < 8; byte++) {
      const key = `${hash.slice(0, byte * 2)}*${hash.slice(byte * 2 + 2)}`
      const list = buckets.get(key)
      if (list) list.push(index)
      else buckets.set(key, [index])
    }
  }

  const parent = valid.map((_, index) => index)
  const find = (start: number): number => {
    let root = start
    while (parent[root] !== root) root = parent[root]
    let cursor = start
    while (parent[cursor] !== root) {
      const next = parent[cursor]
      parent[cursor] = root
      cursor = next
    }
    return root
  }
  const union = (a: number, b: number): void => {
    const rootA = find(a)
    const rootB = find(b)
    if (rootA !== rootB) parent[rootB] = rootA
  }

  for (const list of buckets.values()) {
    if (list.length < 2) continue
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (find(list[i]) === find(list[j])) continue
        if (hamming(valid[list[i]].hash, valid[list[j]].hash) <= 6) union(list[i], list[j])
      }
    }
  }

  const grouped = new Map<number, number[]>()
  for (let index = 0; index < valid.length; index++) {
    const root = find(index)
    const list = grouped.get(root) ?? []
    list.push(index)
    grouped.set(root, list)
  }

  const groups: DuplicateGroup[] = []
  for (const [root, indexes] of grouped) {
    if (indexes.length < 2) continue
    const items = getItemsByIds(indexes.map((index) => valid[index].id))
    if (items.length > 1) groups.push({ hash: valid[root].hash, items })
  }
  return groups.sort((a, b) => b.items.length - a.items.length)
}

function hamming(a: string, b: string): number {
  let diff = 0
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`)
  while (x > 0n) {
    diff += Number(x & 1n)
    x >>= 1n
  }
  return diff
}
