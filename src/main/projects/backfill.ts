import { existsSync, readdirSync, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { BrowserWindow } from 'electron'
import type { BackfillInput, BackfillReport, ImportProgress } from '../../shared/types'
import { SUPPORTED_EXT } from '../../shared/formats'
import { getDb } from '../db'
import { importPaths } from '../importer'
import { invalidateItemTotals } from '../repo'
import { getImportOptions } from '../settings'
import { startWatching } from '../watcher'
import { matchRetouched, parseExif, summarizeMatches, type MatchItem } from './match'
import { getProject } from './store'

interface ItemRow {
  id: number
  path: string
  name: string
  exif: string | null
}

function normalizeKey(filePath: string): string {
  return resolve(filePath).toLowerCase()
}

function collectFrom(target: string, out: string[]): void {
  const raw = String(target ?? '').trim()
  if (!raw) throw new Error('路径不存在：')
  const full = resolve(raw)
  if (!existsSync(full)) throw new Error(`路径不存在：${raw}`)
  const stat = statSync(full)
  if (stat.isDirectory()) {
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const child = resolve(full, entry.name)
      if (entry.isDirectory()) collectFrom(child, out)
      else if (entry.isFile() && SUPPORTED_EXT.has(extname(entry.name).toLowerCase())) {
        out.push(child)
      }
    }
    return
  }
  if (stat.isFile() && SUPPORTED_EXT.has(extname(full).toLowerCase())) out.push(full)
}

function expandPaths(paths: string[]): string[] {
  const collected: string[] = []
  for (const target of paths ?? []) collectFrom(target, collected)
  const unique = new Map<string, string>()
  for (const file of collected) {
    const key = normalizeKey(file)
    if (!unique.has(key)) unique.set(key, file)
  }
  return [...unique.values()].sort()
}

function readItemMap(): Map<string, ItemRow> {
  const rows = getDb()
    .prepare('SELECT id, path, name, exif FROM items')
    .all() as ItemRow[]
  const map = new Map<string, ItemRow>()
  for (const row of rows) map.set(normalizeKey(row.path), row)
  return map
}

function countMultiPerOriginal(projectId: number): number {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS c FROM (
         SELECT r.derived_from AS original_id
         FROM project_items r
         JOIN items ri ON ri.id = r.item_id AND ri.trashed = 0
         JOIN project_items o ON o.project_id = r.project_id AND o.item_id = r.derived_from AND o.role = 'original'
         JOIN items oi ON oi.id = o.item_id AND oi.trashed = 0
         WHERE r.project_id = ? AND r.role = 'retouched' AND r.derived_from IS NOT NULL
         GROUP BY r.derived_from
         HAVING COUNT(*) >= 2
       )`
    )
    .get(projectId) as { c: number }
  return Number(row.c) || 0
}

/**
 * 成片回填：展开路径 → 未入库的走既有 importPaths → 跳过已是原片 / 已认领 →
 * 按显式 / 基名容错 / EXIF 匹配 → 单事务写 retouched 行（待配对写 NULL）。
 */
export async function runBackfill(
  input: BackfillInput,
  onProgress?: (progress: ImportProgress) => void
): Promise<BackfillReport> {
  const projectId = Number(input?.projectId)
  getProject(projectId)
  const files = expandPaths(Array.isArray(input?.paths) ? input.paths : [])
  if (files.length === 0) throw new Error('没有找到可认领的图片')

  let itemMap = readItemMap()
  const missing = files.filter((file) => !itemMap.has(normalizeKey(file)))
  let imported = 0
  if (missing.length > 0) {
    const result = await importPaths(
      missing,
      onProgress ?? (() => undefined),
      true,
      getImportOptions()
    )
    imported = result.added
    invalidateItemTotals()
    startWatching((info) => {
      try {
        for (const win of BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed()) win.webContents.send('library:changed', info)
        }
      } catch {
        /* 无窗口环境（测试 / 后台）忽略广播 */
      }
    })
    itemMap = readItemMap()
  }

  const db = getDb()
  const members = db
    .prepare('SELECT item_id, role FROM project_items WHERE project_id = ?')
    .all(projectId) as Array<{ item_id: number; role: string }>
  const originalIds = new Set(members.filter((m) => m.role === 'original').map((m) => m.item_id))
  const retouchedIds = new Set(members.filter((m) => m.role === 'retouched').map((m) => m.item_id))

  let skippedOriginal = 0
  let skippedExisting = 0
  const toProcess: MatchItem[] = []
  for (const file of files) {
    const item = itemMap.get(normalizeKey(file))
    if (!item) continue
    if (originalIds.has(item.id)) {
      skippedOriginal++
      continue
    }
    if (retouchedIds.has(item.id)) {
      skippedExisting++
      continue
    }
    toProcess.push({ id: item.id, name: item.name, exif: parseExif(item.exif) })
  }

  const originalRows = db
    .prepare(
      `SELECT i.id AS id, i.path AS path, i.name AS name, i.exif AS exif
       FROM project_items pi
       JOIN items i ON i.id = pi.item_id AND i.trashed = 0
       WHERE pi.project_id = ? AND pi.role = 'original'
       ORDER BY pi.added_at ASC, pi.item_id ASC`
    )
    .all(projectId) as ItemRow[]
  const originals: MatchItem[] = originalRows.map((row) => ({
    id: row.id,
    name: row.name,
    exif: parseExif(row.exif)
  }))
  const outcomes = matchRetouched(originals, toProcess)
  const now = Date.now()
  const insert = db.prepare(
    "INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, 'retouched', ?, ?, ?, ?)"
  )
  const tx = db.transaction(() => {
    for (const outcome of outcomes) {
      if (outcome.status === 'linked') {
        insert.run(
          projectId,
          outcome.retouchedId,
          outcome.originalId,
          outcome.method,
          outcome.confidence,
          now
        )
      } else {
        insert.run(projectId, outcome.retouchedId, null, null, null, now)
      }
    }
    if (outcomes.length > 0) {
      db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(now, projectId)
    }
  })
  tx()

  const summary = summarizeMatches(outcomes, originals)
  const stats = getProject(projectId).stats
  return {
    claimed: files.length,
    imported,
    skippedOriginal,
    skippedExisting,
    linked: summary.linked,
    pending: summary.pending,
    ambiguous: summary.ambiguous,
    unmatched: summary.unmatched,
    multiPerOriginal: countMultiPerOriginal(projectId),
    originalsWithoutRetouched: Math.max(0, stats.originals - stats.retouchedOriginals)
  }
}
