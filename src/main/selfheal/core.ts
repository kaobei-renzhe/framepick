import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import type { Dirent } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { closeLibrary, getDb, getLibraryPath, openLibrary, resolveIndexDir } from '../db'
import { log } from '../logger'
import { addSources } from '../repo'
import { getAutoBackup, readConfig } from '../settings'
import { syncLibrary } from '../sync'
import { applySidecarToItem, readSidecar } from '../xmp'
import { listZipEntries, readZipEntry } from '../zip'
import { SUPPORTED_EXT } from '../../shared/formats'
import type {
  HealBackupInfo,
  HealProgress,
  HealRebuildReport,
  HealRestoreReport
} from '../../shared/types'
import { checkSqliteFile, verifyBackupArchive } from './archive'

const INDEX_FILES = ['library.db', 'library.db-wal', 'library.db-shm'] as const
const BACKUP_PREFIX = 'image-nest-auto-'
const SCAN_SKIP_DIRS = new Set([
  'thumbnails',
  'previews',
  'vectors',
  'node_modules',
  '.git',
  '$RECYCLE.BIN',
  'System Volume Information'
])

interface KeptFiles {
  keptFiles: string[]
  renames: Array<{ from: string; to: string }>
}

function samePath(a: string, b: string): boolean {
  const norm = (value: string): string =>
    value.replace(/[\\/]+$/, '').replace(/\//g, '\\').toLowerCase()
  return norm(a) === norm(b)
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function stampNow(): string {
  const date = new Date()
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

/** 把 indexDir 里的 library.db / -wal / -shm 改名为 .corrupt-<stamp> 保留；中途失败会改回 */
function keepCorruptFiles(indexDir: string): KeptFiles {
  mkdirSync(indexDir, { recursive: true })
  const stamp = stampNow()
  let seq = 1
  let mainTarget = ''
  for (;;) {
    const suffix = seq === 1 ? '' : `-${seq}`
    const candidate = join(indexDir, `library.db.corrupt-${stamp}${suffix}`)
    if (!existsSync(candidate) && !existsSync(`${candidate}-wal`) && !existsSync(`${candidate}-shm`)) {
      mainTarget = candidate
      break
    }
    seq++
  }
  const targets = [mainTarget, `${mainTarget}-wal`, `${mainTarget}-shm`]
  const renames: Array<{ from: string; to: string }> = []
  try {
    for (let index = 0; index < INDEX_FILES.length; index++) {
      const from = join(indexDir, INDEX_FILES[index])
      if (!existsSync(from)) continue
      renameSync(from, targets[index])
      renames.push({ from, to: targets[index] })
    }
  } catch (error) {
    restoreKeptFiles({ keptFiles: [], renames })
    throw error
  }
  return { keptFiles: renames.map((pair) => pair.to), renames }
}

function restoreKeptFiles(kept: KeptFiles): void {
  for (const pair of [...kept.renames].reverse()) {
    try {
      if (existsSync(pair.to) && !existsSync(pair.from)) renameSync(pair.to, pair.from)
    } catch {
      /* 回滚尽力而为 */
    }
  }
}

function removeIndexFiles(indexDir: string): void {
  for (const name of INDEX_FILES) {
    try {
      rmSync(join(indexDir, name), { force: true })
    } catch {
      /* 清理尽力而为 */
    }
  }
}

function closeIfCurrent(libraryDir: string): void {
  const current = getLibraryPath()
  if (!current || !samePath(current, libraryDir)) return
  try {
    closeLibrary()
  } catch {
    /* 坏库连接可能关不掉，后面直接覆盖索引 */
  }
}

/** 找出图库目录下直接含原图的文件夹（排除 thumbnails / previews 等缓存目录），交给 syncLibrary 扫描 */
function scanRoots(libraryDir: string): string[] {
  const roots: string[] = []
  const walk = (dir: string, depth: number): void => {
    if (depth > 32) return
    let entries: Dirent[]
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    const hasImage = entries.some(
      (entry) => entry.isFile() && SUPPORTED_EXT.has(extname(entry.name).toLowerCase())
    )
    if (hasImage) roots.push(dir)
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue
      if (SCAN_SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
      walk(join(dir, entry.name), depth + 1)
    }
  }
  walk(libraryDir, 0)
  return roots
}

/** 从备份恢复 library.db 到 libraryDir 的索引目录；失败回滚旧文件 */
export async function restoreIndexFromBackup(
  zipPath: string,
  libraryDir: string
): Promise<HealRestoreReport> {
  const verified = verifyBackupArchive(zipPath)
  if (!verified.ok) throw new Error(`备份文件校验失败：${verified.reason ?? '未知原因'}`)
  const indexDir = resolveIndexDir(libraryDir)
  closeIfCurrent(libraryDir)
  const kept = keepCorruptFiles(indexDir)
  const tempFile = join(indexDir, `library.db.restore-${process.pid}-${Date.now()}`)
  try {
    const entries = listZipEntries(zipPath)
    const dbEntry = entries.find((entry) => entry.name === 'library.db')
    if (!dbEntry) throw new Error('备份包里没有图库的数据文件')
    writeFileSync(tempFile, readZipEntry(zipPath, dbEntry))
    renameSync(tempFile, join(indexDir, 'library.db'))
    const check = checkSqliteFile(join(indexDir, 'library.db'))
    if (!check.ok) throw new Error(`恢复后的索引校验失败（${check.reason ?? '检查未通过'}）`)
    return { ok: true, keptFiles: kept.keptFiles, source: zipPath }
  } catch (error) {
    try {
      if (existsSync(tempFile)) rmSync(tempFile, { force: true })
    } catch {
      /* 清理临时文件 */
    }
    removeIndexFiles(indexDir)
    restoreKeptFiles(kept)
    throw error
  }
}

/** 从原图 + 同名 XMP 重建新索引：只读原图与 XMP，不恢复 AI 内容 */
export async function rebuildIndexFromXmp(
  libraryDir: string,
  onProgress?: (progress: HealProgress) => void
): Promise<HealRebuildReport> {
  const indexDir = resolveIndexDir(libraryDir)
  closeIfCurrent(libraryDir)
  const kept = keepCorruptFiles(indexDir)
  try {
    openLibrary(libraryDir)
    addSources(scanRoots(libraryDir).map((root) => ({ path: root, recursive: false })))
    onProgress?.({ phase: 'scan', done: 0, total: 0 })
    const synced = await syncLibrary(
      (progress) => onProgress?.({ phase: 'scan', done: progress.done, total: progress.total }),
      { recursive: true, skipDuplicates: false }
    )
    const rows = getDb()
      .prepare('SELECT id, path FROM items WHERE trashed = 0 ORDER BY id')
      .all() as Array<{ id: number; path: string }>
    let xmpFound = 0
    let xmpApplied = 0
    let xmpFailed = 0
    onProgress?.({ phase: 'xmp', done: 0, total: rows.length })
    for (let index = 0; index < rows.length; index++) {
      const sidecar = await readSidecar(rows[index].path)
      if (sidecar) {
        xmpFound++
        try {
          applySidecarToItem(rows[index].id, sidecar, true)
          xmpApplied++
        } catch (error) {
          xmpFailed++
          void log.warn('heal', 'XMP 写回索引失败', {
            path: rows[index].path,
            error: (error as Error).message
          })
        }
      }
      if ((index + 1) % 50 === 0 || index === rows.length - 1) {
        onProgress?.({ phase: 'xmp', done: index + 1, total: rows.length })
      }
    }
    onProgress?.({ phase: 'done', done: rows.length, total: rows.length })
    return { scanned: synced.scanned, xmpFound, xmpApplied, xmpFailed }
  } catch (error) {
    try {
      closeLibrary()
    } catch {
      /* 新库可能还没打开 */
    }
    removeIndexFiles(indexDir)
    restoreKeptFiles(kept)
    throw error
  }
}

/** 保留损坏索引并新建空库 */
export function resetIndex(libraryDir: string): { keptFiles: string[] } {
  const indexDir = resolveIndexDir(libraryDir)
  closeIfCurrent(libraryDir)
  const kept = keepCorruptFiles(indexDir)
  try {
    openLibrary(libraryDir)
    void log.info('heal', '已保留旧索引并新建空库', {
      library: libraryDir,
      kept: kept.keptFiles.length
    })
    return { keptFiles: kept.keptFiles }
  } catch (error) {
    try {
      closeLibrary()
    } catch {
      /* 忽略关闭失败 */
    }
    removeIndexFiles(indexDir)
    restoreKeptFiles(kept)
    throw error
  }
}

/** 当前自动备份目录里的候选备份（按 mtime 倒序；无目录/无权限返回空数组） */
export function listBackups(): HealBackupInfo[] {
  const settings = getAutoBackup()
  const library = getLibraryPath() || readConfig().library || ''
  const directory = settings.directory ?? (library ? join(dirname(library), 'image-nest-backups') : '')
  if (!directory) return []
  try {
    const list: HealBackupInfo[] = []
    for (const name of readdirSync(directory)) {
      if (!name.startsWith(BACKUP_PREFIX) || !name.endsWith('.zip')) continue
      const full = join(directory, name)
      try {
        const info = statSync(full)
        list.push({ path: full, name, size: info.size, mtime: Math.round(info.mtimeMs) })
      } catch {
        /* 文件可能刚被清理 */
      }
    }
    return list.sort((a, b) => b.mtime - a.mtime)
  } catch {
    return []
  }
}
