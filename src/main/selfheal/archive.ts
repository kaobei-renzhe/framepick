import Database from 'better-sqlite3'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CURRENT_SCHEMA, resolveIndexDir } from '../db'
import { log } from '../logger'
import { listZipEntries, readZipEntry } from '../zip'

const COMPAT_BACKUP_APPS = new Set(['photocoffer', 'lunaris', 'image-nest', 'framepick'])

export interface IndexCheckResult {
  ok: boolean
  ms: number
  reason?: string
}

export interface BackupVerifyResult {
  ok: boolean
  reason?: string
}

/** 只读打开 SQLite 文件并执行 quick_check；文件不存在视为健康（新库 / 索引丢失） */
export function checkSqliteFile(file: string): IndexCheckResult {
  const started = Date.now()
  if (!existsSync(file)) return { ok: true, ms: Date.now() - started }
  let handle: Database.Database | null = null
  try {
    handle = new Database(file, { readonly: true, fileMustExist: true })
    const rows = handle.pragma('quick_check(1)') as Array<Record<string, unknown>>
    const first = rows[0] ? String(Object.values(rows[0])[0] ?? '') : ''
    if (first === 'ok') return { ok: true, ms: Date.now() - started }
    return { ok: false, ms: Date.now() - started, reason: first || '索引文件检查未通过' }
  } catch (error) {
    return {
      ok: false,
      ms: Date.now() - started,
      reason: (error as Error).message || '无法读取索引文件'
    }
  } finally {
    try {
      handle?.close()
    } catch {
      /* 坏库连接可能关不掉 */
    }
  }
}

/** 检查图库的 library.db：preferLocal=true 时优先看图库目录本地索引（library:open 语义） */
export function checkIndexFile(libraryDir: string, preferLocal = false): IndexCheckResult {
  const indexDir = preferLocal ? libraryDir : resolveIndexDir(libraryDir)
  return checkSqliteFile(join(indexDir, 'library.db'))
}

/** 打开库前调用：损坏时抛 INDEX_CORRUPT（不修复、不改文件），通过时记录耗时 */
export function assertIndexHealthy(libraryDir: string, preferLocal = false): void {
  const result = checkIndexFile(libraryDir, preferLocal)
  if (!result.ok) {
    throw new Error(`INDEX_CORRUPT: 图库索引已损坏（${result.reason ?? '快速检查未通过'}）`)
  }
  void log.info('db', '索引完整性检查通过', { ms: result.ms, library: libraryDir })
}

/** 校验备份 zip：条目齐全、meta 合法兼容、解出的 library.db 通过 quick_check */
export function verifyBackupArchive(zipPath: string): BackupVerifyResult {
  if (!existsSync(zipPath)) return { ok: false, reason: '备份文件不存在' }
  let entries: ReturnType<typeof listZipEntries>
  try {
    entries = listZipEntries(zipPath)
  } catch (error) {
    return { ok: false, reason: `备份包无法读取（${(error as Error).message}）` }
  }
  const dbEntry = entries.find((entry) => entry.name === 'library.db')
  const metaEntry = entries.find((entry) => entry.name === 'meta.json')
  if (!dbEntry) return { ok: false, reason: '备份包里没有图库的数据文件，可能不是拾帧的备份' }
  if (!metaEntry) return { ok: false, reason: '备份包缺少元数据（meta.json）' }
  let meta: Record<string, unknown>
  try {
    const parsed = JSON.parse(readZipEntry(zipPath, metaEntry).toString('utf8')) as unknown
    if (!parsed || typeof parsed !== 'object') throw new Error('元数据不是对象')
    meta = parsed as Record<string, unknown>
  } catch {
    return { ok: false, reason: '备份包的元数据损坏，无法确认版本' }
  }
  const app = String(meta.app ?? '')
  if (!COMPAT_BACKUP_APPS.has(app)) return { ok: false, reason: '这不是拾帧的备份' }
  if (meta.format !== 1) return { ok: false, reason: '备份格式不受支持' }
  const version = Number(meta.userVersion)
  if (!Number.isFinite(version)) return { ok: false, reason: '备份包的元数据损坏，无法确认版本' }
  if (version > CURRENT_SCHEMA) {
    return { ok: false, reason: `备份来自更新版本（结构 ${version}），请先升级拾帧再恢复` }
  }
  const tempDir = mkdtempSync(join(tmpdir(), 'framepick-backup-check-'))
  try {
    mkdirSync(tempDir, { recursive: true })
    const extracted = join(tempDir, 'library.db')
    writeFileSync(extracted, readZipEntry(zipPath, dbEntry))
    const check = checkSqliteFile(extracted)
    if (!check.ok) {
      return {
        ok: false,
        reason: `备份包里的索引文件损坏（${check.reason ?? '检查未通过'}）`
      }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: `备份包校验失败（${(error as Error).message}）` }
  } finally {
    try {
      rmSync(tempDir, { recursive: true, force: true })
    } catch {
      /* 临时目录清理失败不影响校验结论 */
    }
  }
}
