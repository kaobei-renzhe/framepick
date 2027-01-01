import { existsSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { BrowserWindow } from 'electron'
import type {
  ImportProgress, PairCandidate, PairInput, ProjectChip, ProjectCreateInput, ProjectFolderCreateResult,
  ProjectFolderInput, ProjectLinkMethod, ProjectListResult, ProjectPhoto, ProjectStats, ProjectSummary,
  ProjectUpdateInput, UnpairInput
} from '../../shared/types'
import { getDb } from '../db'
import { candidatesFor, parseExif } from './match'
import { importPaths } from '../importer'
import { invalidateItemTotals } from '../repo'
import { getImportOptions } from '../settings'
import { startWatching } from '../watcher'

const PROJECT_NAME_MAX = 120

interface ProjectRow {
  id: number; name: string; client: string; note: string
  created_at: number; updated_at: number; delivered_at: number | null
}

interface PhotoRow {
  id: number; name: string; role: string; derived_from: number | null; link_method: string | null
  confidence: number | null; flag: number; rating: number; missing: number
}

function normalizeName(raw: unknown): string {
  const name = String(raw ?? '').trim()
  if (!name) throw new Error('请填写项目名')
  if (name.length > PROJECT_NAME_MAX) throw new Error(`项目名不能超过 ${PROJECT_NAME_MAX} 字`)
  return name
}

function requireProjectRow(projectId: number): ProjectRow {
  const row = getDb().prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as ProjectRow | undefined
  if (!row) throw new Error('项目不存在')
  return row
}

function computeStats(row: ProjectRow): ProjectStats {
  const db = getDb()
  const base = db.prepare(
    `SELECT
       COALESCE(SUM(CASE WHEN pi.role = 'original' THEN 1 ELSE 0 END), 0) AS originals,
       COALESCE(SUM(CASE WHEN pi.role = 'retouched' THEN 1 ELSE 0 END), 0) AS retouched,
       COALESCE(SUM(CASE WHEN pi.role = 'retouched' AND pi.derived_from IS NULL THEN 1 ELSE 0 END), 0) AS pendingPairing,
       COALESCE(SUM(CASE WHEN pi.role = 'original' AND i.flag = 1 THEN 1 ELSE 0 END), 0) AS selected
     FROM project_items pi
     JOIN items i ON i.id = pi.item_id AND i.trashed = 0
     WHERE pi.project_id = ?`
  ).get(row.id) as { originals: number; retouched: number; pendingPairing: number; selected: number }
  const retouchedOriginals = (
    db.prepare(
      `SELECT COUNT(*) AS c FROM (
         SELECT DISTINCT r.derived_from AS item_id
         FROM project_items r
         JOIN items ri ON ri.id = r.item_id AND ri.trashed = 0
         JOIN project_items o ON o.project_id = r.project_id AND o.item_id = r.derived_from AND o.role = 'original'
         JOIN items oi ON oi.id = o.item_id AND oi.trashed = 0
         WHERE r.project_id = ? AND r.role = 'retouched' AND r.derived_from IS NOT NULL
       )`
    ).get(row.id) as { c: number }
  ).c
  const selected = Number(base.selected) || 0
  return {
    originals: Number(base.originals) || 0,
    retouched: Number(base.retouched) || 0,
    retouchedOriginals: Number(retouchedOriginals) || 0,
    selected,
    delivered: row.delivered_at ? selected : 0,
    pendingPairing: Number(base.pendingPairing) || 0
  }
}

function mapProject(row: ProjectRow): ProjectSummary {
  return {
    id: row.id, name: row.name, client: row.client, note: row.note,
    createdAt: row.created_at, updatedAt: row.updated_at,
    deliveredAt: row.delivered_at, stats: computeStats(row)
  }
}

function insertProject(name: string, client: string, note: string, ids: number[]): number {
  const db = getDb()
  const now = Date.now()
  return db.transaction(() => {
    const info = db.prepare(
      'INSERT INTO projects(name, client, note, created_at, updated_at, delivered_at) VALUES(?, ?, ?, ?, ?, NULL)'
    ).run(name, client, note, now, now)
    const projectId = Number(info.lastInsertRowid)
    const insert = db.prepare(
      "INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, 'original', NULL, NULL, NULL, ?)"
    )
    for (const itemId of ids) insert.run(projectId, itemId, now)
    return projectId
  })()
}

export function listProjects(): ProjectListResult {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM projects ORDER BY updated_at DESC, id DESC').all() as ProjectRow[]
  const ungrouped = (
    db.prepare(
      'SELECT COUNT(*) AS c FROM items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)'
    ).get() as { c: number }
  ).c
  return { projects: rows.map(mapProject), ungrouped: Number(ungrouped) || 0 }
}

export function getProject(projectId: number): ProjectSummary {
  return mapProject(requireProjectRow(projectId))
}

function mapPhoto(row: PhotoRow): ProjectPhoto {
  return {
    id: row.id, name: row.name,
    role: row.role === 'retouched' ? 'retouched' : 'original',
    derivedFrom: row.derived_from ?? null,
    linkMethod: (row.link_method as ProjectLinkMethod | null) ?? null,
    confidence: row.confidence ?? null,
    flag: row.flag, rating: row.rating, missing: row.missing
  }
}

export function projectPhotos(input: { projectId: number; chip: ProjectChip }): ProjectPhoto[] {
  const row = requireProjectRow(input.projectId)
  const chip: ProjectChip =
    input.chip === 'retouched' || input.chip === 'pending' || input.chip === 'delivered'
      ? input.chip : 'original'
  if (chip === 'delivered' && !row.delivered_at) return []
  const fields =
    'pi.item_id AS id, i.name AS name, pi.role AS role, pi.derived_from AS derived_from, pi.link_method AS link_method, pi.confidence AS confidence, i.flag AS flag, i.rating AS rating, i.missing AS missing'
  const from = 'FROM project_items pi JOIN items i ON i.id = pi.item_id AND i.trashed = 0 WHERE pi.project_id = ?'
  let where = ''
  if (chip === 'original') where = " AND pi.role = 'original'"
  else if (chip === 'retouched') where = " AND pi.role = 'retouched'"
  else if (chip === 'pending') {
    where =
      " AND pi.role = 'original' AND NOT EXISTS (SELECT 1 FROM project_items r WHERE r.project_id = pi.project_id AND r.role = 'retouched' AND r.derived_from = pi.item_id)"
  } else where = " AND pi.role = 'original' AND i.flag = 1"
  const rows = getDb()
    .prepare(`SELECT ${fields} ${from}${where} ORDER BY pi.added_at ASC, pi.item_id ASC`)
    .all(row.id) as PhotoRow[]
  return rows.map(mapPhoto)
}

export function createProject(input: ProjectCreateInput): ProjectSummary {
  const name = normalizeName(input.name)
  const db = getDb()
  const exists = db.prepare('SELECT 1 FROM items WHERE id = ? AND trashed = 0')
  const rawIds = Array.isArray(input.itemIds) ? input.itemIds : []
  const unique = [...new Set(rawIds.filter((id) => Number.isInteger(id) && id > 0))]
  const ids = unique.filter((id) => Boolean(exists.get(id))).sort((a, b) => a - b)
  if (ids.length === 0) throw new Error('至少选择一张照片')
  const projectId = insertProject(
    name, String(input.client ?? '').trim(), String(input.note ?? '').trim(), ids
  )
  return getProject(projectId)
}

function normalizePath(value: string): string {
  return resolve(value).replace(/[\\/]+$/, '').toLowerCase()
}

function isUnder(root: string, target: string): boolean {
  const r = normalizePath(root)
  const t = normalizePath(target)
  return t === r || t.startsWith(`${r}${sep}`)
}

/** 从文件夹导入并建项目：目录里没有可用照片时抛错且不建项目 */
export async function createFromFolder(
  input: ProjectFolderInput,
  onProgress?: (progress: ImportProgress) => void
): Promise<ProjectFolderCreateResult> {
  const name = normalizeName(input.name)
  const client = String(input.client ?? '').trim()
  const note = String(input.note ?? '').trim()
  const dir = String(input.dir ?? '').trim()
  if (!dir || !existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new Error('选择的文件夹不存在')
  }
  const result = await importPaths(
    [dir], onProgress ?? (() => undefined), true, getImportOptions()
  )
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
  const root = resolve(dir)
  const rows = getDb()
    .prepare('SELECT id, path, dir FROM items WHERE trashed = 0')
    .all() as Array<{ id: number; path: string; dir: string | null }>
  const ids = rows
    .filter((row) => isUnder(root, row.path) || (row.dir ? isUnder(root, row.dir) : false))
    .map((row) => row.id)
    .sort((a, b) => a - b)
  if (ids.length === 0) throw new Error('这个文件夹里没有照片')
  const projectId = insertProject(name, client, note, ids)
  return {
    project: getProject(projectId),
    imported: { added: result.added, skipped: result.skipped, failed: result.failed }
  }
}

export function updateProject(input: ProjectUpdateInput): ProjectSummary {
  const row = requireProjectRow(input.id)
  const name = input.name === undefined ? row.name : normalizeName(input.name)
  const client = input.client === undefined ? row.client : String(input.client ?? '').trim()
  const note = input.note === undefined ? row.note : String(input.note ?? '').trim()
  getDb()
    .prepare('UPDATE projects SET name = ?, client = ?, note = ?, updated_at = ? WHERE id = ?')
    .run(name, client, note, Date.now(), row.id)
  return getProject(row.id)
}

export function deleteProject(projectId: number): void {
  const row = requireProjectRow(projectId)
  const db = getDb()
  db.transaction(() => {
    db.prepare('DELETE FROM project_items WHERE project_id = ?').run(row.id)
    db.prepare('DELETE FROM projects WHERE id = ?').run(row.id)
  })()
}

export function removePhoto(input: { projectId: number; itemId: number }): ProjectSummary {
  const row = requireProjectRow(input.projectId)
  const db = getDb()
  db.transaction(() => {
    const member = db
      .prepare('SELECT role FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(row.id, input.itemId) as { role: string } | undefined
    if (!member) return
    db.prepare('DELETE FROM project_items WHERE project_id = ? AND item_id = ?').run(row.id, input.itemId)
    if (member.role === 'original') {
      db.prepare(
        "DELETE FROM project_items WHERE project_id = ? AND role = 'retouched' AND derived_from = ?"
      ).run(row.id, input.itemId)
    }
    db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(Date.now(), row.id)
  })()
  return getProject(row.id)
}

export function setDelivered(input: { projectId: number; delivered: boolean }): ProjectSummary {
  const row = requireProjectRow(input.projectId)
  const now = Date.now()
  const deliveredAt = input.delivered ? (row.delivered_at ?? now) : null
  getDb()
    .prepare('UPDATE projects SET delivered_at = ?, updated_at = ? WHERE id = ?')
    .run(deliveredAt, now, row.id)
  return getProject(row.id)
}

interface RetouchedPairArgs {
  projectId: number
  retouchedId: number
}

function pairArgs(
  projectIdOrInput: number | RetouchedPairArgs,
  retouchedId?: number
): RetouchedPairArgs {
  if (typeof projectIdOrInput === 'object') {
    return {
      projectId: Number(projectIdOrInput.projectId),
      retouchedId: Number(projectIdOrInput.retouchedId)
    }
  }
  return { projectId: Number(projectIdOrInput), retouchedId: Number(retouchedId) }
}

function requireRetouched(projectId: number, retouchedId: number): void {
  const row = getDb()
    .prepare('SELECT role FROM project_items WHERE project_id = ? AND item_id = ?')
    .get(projectId, retouchedId) as { role: string } | undefined
  if (!row || row.role !== 'retouched') throw new Error('成片不在这个项目里')
}

export function candidates(
  projectIdOrInput: number | RetouchedPairArgs,
  retouchedId?: number
): PairCandidate[] {
  const args = pairArgs(projectIdOrInput, retouchedId)
  const project = requireProjectRow(args.projectId)
  requireRetouched(project.id, args.retouchedId)
  const db = getDb()
  const retouched = db
    .prepare('SELECT id, name, exif FROM items WHERE id = ?')
    .get(args.retouchedId) as { id: number; name: string; exif: string | null } | undefined
  if (!retouched) throw new Error('成片照片不存在')
  const originalRows = db
    .prepare(
      `SELECT i.id AS id, i.name AS name, i.exif AS exif
       FROM project_items pi
       JOIN items i ON i.id = pi.item_id AND i.trashed = 0
       WHERE pi.project_id = ? AND pi.role = 'original'
       ORDER BY pi.added_at ASC, pi.item_id ASC`
    )
    .all(project.id) as Array<{ id: number; name: string; exif: string | null }>
  const originals = originalRows.map((row) => ({
    id: row.id,
    name: row.name,
    exif: parseExif(row.exif)
  }))
  const matches = candidatesFor(originals, {
    id: retouched.id, name: retouched.name, exif: parseExif(retouched.exif)
  })
  const nameById = new Map(originals.map((item) => [item.id, item.name]))
  const countStmt = db.prepare(
    `SELECT COUNT(*) AS c FROM project_items pi
     JOIN items i ON i.id = pi.item_id AND i.trashed = 0
     WHERE pi.project_id = ? AND pi.role = 'retouched' AND pi.derived_from = ?`
  )
  return matches.map((match) => ({
    itemId: match.itemId,
    name: nameById.get(match.itemId) ?? '',
    reason: match.reason,
    alreadyRetouched: Number((countStmt.get(project.id, match.itemId) as { c: number }).c) || 0
  }))
}

export function pair(
  projectIdOrInput: number | PairInput,
  retouchedId?: number,
  originalId?: number
): ProjectSummary {
  const args = typeof projectIdOrInput === 'object'
    ? projectIdOrInput
    : { projectId: Number(projectIdOrInput), retouchedId: Number(retouchedId), originalId: Number(originalId) }
  const project = requireProjectRow(Number(args.projectId))
  requireRetouched(project.id, Number(args.retouchedId))
  const db = getDb()
  const original = db
    .prepare('SELECT role FROM project_items WHERE project_id = ? AND item_id = ?')
    .get(project.id, Number(args.originalId)) as { role: string } | undefined
  if (!original || original.role !== 'original') throw new Error('原片不在这个项目里')
  db.transaction(() => {
    db.prepare(
      "UPDATE project_items SET derived_from = ?, link_method = 'manual', confidence = 1 WHERE project_id = ? AND item_id = ?"
    ).run(Number(args.originalId), project.id, Number(args.retouchedId))
    db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(Date.now(), project.id)
  })()
  return getProject(project.id)
}

export function unpair(
  projectIdOrInput: number | UnpairInput,
  retouchedId?: number
): ProjectSummary {
  const args = pairArgs(projectIdOrInput, retouchedId)
  const project = requireProjectRow(args.projectId)
  requireRetouched(project.id, args.retouchedId)
  const db = getDb()
  db.transaction(() => {
    db.prepare(
      'UPDATE project_items SET derived_from = NULL, link_method = NULL, confidence = NULL WHERE project_id = ? AND item_id = ?'
    ).run(project.id, args.retouchedId)
    db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(Date.now(), project.id)
  })()
  return getProject(project.id)
}
