import { existsSync, readdirSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { Dirent } from 'node:fs'
import { extname, join, parse, sep } from 'node:path'
import { getDb, getLibraryPath } from './db'
import { importPaths, isImportRunning, reprocessPaths } from './importer'
import { listSources, markMissingByPath } from './repo'
import { regroup } from './grouping'
import { SUPPORTED_EXT } from '../shared/formats'
import type { ImportOptions, ImportProgress, SyncResult } from '../shared/types'

const SKIP_DIRS = new Set(['node_modules', '.git', '$RECYCLE.BIN', 'System Volume Information'])
const MAX_DEPTH = 32

const idle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

interface SyncRoot {
  path: string
  recursive: boolean
}

/**
 * 手动刷新图库：扫一遍源目录，和数据库对账。
 * - 新文件：走导入流程（已存在的会被跳过）
 * - 删掉的文件：标记为「文件丢失」，记录和标签保留
 * - 找回的文件：取消丢失标记
 * - 被覆盖修改的文件：重算缩略图、EXIF、尺寸
 * 平时不做任何轮询，只有点「刷新图库」时才跑。
 */
export async function syncLibrary(
  onProgress: (progress: ImportProgress) => void,
  options: ImportOptions
): Promise<SyncResult> {
  if (isImportRunning()) throw new Error('正在导入，等当前任务结束再刷新')

  const db = getDb()
  const report = (current: string, total: number): void => {
    onProgress({
      phase: 'scanning',
      total,
      done: 0,
      remaining: 0,
      added: 0,
      skipped: 0,
      failed: 0,
      current,
      paused: false
    })
  }

  /** 源目录已不存在，但所在磁盘还在（目录被删 / 被挪走） */
  const missingRoots: string[] = []
  /** 源目录所在磁盘离线（盘符根都不存在 = 移动硬盘没插 / 网络盘断开） */
  const offlineRoots: string[] = []
  const rootMap = new Map<string, SyncRoot>()
  const addRoot = (path: string, recursive: boolean): void => {
    const key = path.toLowerCase().replace(/[\\/]+$/, '')
    if (!rootMap.has(key)) rootMap.set(key, { path, recursive })
  }

  for (const source of listSources()) {
    if (!source.path) continue
    if (!existsSync(source.path)) {
      const root = parse(source.path).root
      if (root !== '' && !existsSync(root)) offlineRoots.push(source.path)
      else missingRoots.push(source.path)
      continue
    }
    addRoot(source.path, source.recursive === 1)
  }

  // 离线盘下的行不算丢失：这些文件 stat 必然失败，不能当成「文件被删」把人吓一跳。
  // 盘还在、只是源目录被删 → 走 missingRoots，仍按正常丢失处理。
  const offlinePrefixes = offlineRoots.map((p) =>
    (p.endsWith(sep) ? p : `${p}${sep}`).toLowerCase()
  )
  const isOnOfflineDisk = (path: string): boolean => {
    if (offlinePrefixes.length === 0) return false
    const lower = path.toLowerCase()
    return offlinePrefixes.some((prefix) => lower.startsWith(prefix))
  }

  // 老图库可能没有来源记录：退而扫描每张照片所在目录（非递归），保证不漏
  const dirs = db
    .prepare(
      `SELECT DISTINCT dir FROM items
       WHERE trashed = 0 AND dir IS NOT NULL AND dir <> ''`
    )
    .all() as Array<{ dir: string }>
  const roots = [...rootMap.values()]
  for (const row of dirs) {
    const lower = row.dir.toLowerCase()
    const covered = roots.some(
      (root) =>
        root.recursive &&
        (lower === root.path.toLowerCase() ||
          lower.startsWith(`${root.path.toLowerCase()}${sep}`))
    )
    if (!covered) addRoot(row.dir, false)
  }
  // 索引被清空过（没有来源记录、也没有任何图片）时按图库根目录兜底扫一遍，
  // 让「刷新图库」能把丢掉的索引重新建起来
  if (rootMap.size === 0) {
    const library = getLibraryPath()
    if (library && existsSync(library)) addRoot(library, options.recursive !== false)
  }

  const found = new Map<string, string>()
  const scannedRoots = [...rootMap.values()]

  const walk = async (dir: string, recursive: boolean, depth = 0): Promise<void> => {
    if (depth > MAX_DEPTH) return
    let entries: Dirent[]
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue
      const name = entry.name
      if (entry.isDirectory()) {
        if (!recursive) continue
        if (SKIP_DIRS.has(name) || name.startsWith('.')) continue
        await walk(join(dir, name), recursive, depth + 1)
        continue
      }
      if (!SUPPORTED_EXT.has(extname(name).toLowerCase())) continue
      const full = join(dir, name)
      found.set(full.toLowerCase(), full)
      if (found.size % 200 === 0) {
        report(dir, found.size)
        await idle()
      }
    }
  }

  report(scannedRoots[0]?.path ?? '', 0)
  for (const root of scannedRoots) {
    report(root.path, found.size)
    await walk(root.path, root.recursive)
  }

  const rows = db
    .prepare('SELECT id, path, size, file_mtime, missing FROM items WHERE trashed = 0')
    .all() as Array<{ id: number; path: string; size: number; file_mtime: number; missing: number }>
  const known = new Set(rows.map((row) => row.path.toLowerCase()))

  const newFiles: string[] = []
  for (const [lower, actual] of found) {
    if (!known.has(lower)) newFiles.push(actual)
  }

  const deleted: string[] = []
  const restoredIds: number[] = []
  const modified: string[] = []

  // 分批异步 stat：3 万条记录也不能把主进程卡住
  const statInfo = new Array<{ exists: boolean; size: number; mtime: number }>(rows.length)
  let cursor = 0
  const worker = async (): Promise<void> => {
    while (cursor < rows.length) {
      const index = cursor++
      const row = rows[index]
      try {
        const info = await stat(row.path)
        statInfo[index] = { exists: true, size: info.size, mtime: Math.round(info.mtimeMs) }
      } catch {
        statInfo[index] = { exists: false, size: 0, mtime: 0 }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(64, rows.length) }, worker))

  rows.forEach((row, index) => {
    const info = statInfo[index]
    const hit = found.get(row.path.toLowerCase())
    if (!hit) {
      // 离线盘上的照片没扫到不算丢失，等盘插回后由卷监听触发恢复
      if (!info.exists && !isOnOfflineDisk(row.path)) deleted.push(row.path)
      return
    }
    if (row.missing === 1) {
      restoredIds.push(row.id)
      return
    }
    if (!info.exists) return
    const changed =
      info.size !== row.size || (row.file_mtime > 0 && info.mtime !== row.file_mtime)
    if (changed) modified.push(row.path)
  })

  if (restoredIds.length > 0) {
    const update = db.prepare('UPDATE items SET missing = 0 WHERE id = ?')
    db.transaction(() => {
      for (const id of restoredIds) update.run(id)
    })()
  }

  const missing = deleted.length > 0 ? markMissingByPath(deleted) : 0

  let added = 0
  let relinked = 0
  let failed = 0
  let refreshed = 0
  let cancelled = false

  if (newFiles.length > 0) {
    const result = await importPaths(newFiles, onProgress, false, options)
    added = result.added
    relinked = result.relinked
    failed += result.failed
    cancelled = result.cancelled
  }

  if (!cancelled && modified.length > 0) {
    const result = await reprocessPaths(modified, onProgress)
    refreshed = result.refreshed
    failed += result.failed
  }

  // importPaths 内部会 regroup；只处理修改/丢失时这里补一次
  if (newFiles.length === 0) regroup()

  // 改名/移动被接回原记录的那部分已经不算丢失：返回净丢失数，避免「丢失 12 · 接回 12」这种吓人的数字
  const netMissing = Math.max(0, missing - relinked)

  return {
    scanned: found.size,
    added,
    relinked,
    missing: netMissing,
    restored: restoredIds.length,
    refreshed,
    failed,
    missingRoots,
    offlineRoots
  }
}
