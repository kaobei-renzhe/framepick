import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CrashReport } from '../../shared/types'

export const SESSION_FILE = 'session.json'

let activeDir: string | null = null
let previous: CrashReport | null = null
let startedAtIso = ''

/** 设置会话标记目录；传 null 关闭（未配置时所有函数 no-op，不碰真实 userData） */
export function configureReliability(dir: string | null): void {
  activeDir = dir && dir.trim() ? dir : null
  previous = null
  startedAtIso = ''
}

function sessionPath(): string {
  return join(activeDir as string, SESSION_FILE)
}

function defaultIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

function readMarker(file: string): unknown {
  let raw = ''
  try {
    raw = readFileSync(file, 'utf8')
  } catch {
    return null
  }
  if (!raw.trim()) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function writeMarker(data: Record<string, unknown>): void {
  if (!activeDir) return
  try {
    mkdirSync(activeDir, { recursive: true })
    writeFileSync(sessionPath(), JSON.stringify(data, null, 2), 'utf8')
  } catch {
    /* 会话标记写失败不影响启动 / 退出 */
  }
}

/**
 * 启动时判定上次是否异常退出，然后覆盖写本次会话标记。
 * 另一存活实例（pid 不同且存活）不误报；pid 与本进程相同一律按异常退出处理（真实重启必换 pid）。
 */
export function initSession(options: { now?: number; isAlive?: (pid: number) => boolean } = {}): void {
  if (!activeDir) return
  const file = sessionPath()
  const marker = readMarker(file)
  if (marker === null) {
    previous = null
  } else if (typeof marker !== 'object' || marker === null || Array.isArray(marker)) {
    previous = { fatal: false }
  } else {
    const data = marker as Record<string, unknown>
    const fatal = data.fatal === true
    const pid = Number.isInteger(data.pid) && (data.pid as number) > 0 ? (data.pid as number) : 0
    const isAlive = options.isAlive ?? defaultIsAlive
    if (!fatal && pid > 0 && pid !== process.pid && isAlive(pid)) {
      previous = null
    } else {
      const startedAt = typeof data.startedAt === 'string' && data.startedAt ? data.startedAt : undefined
      const summary = fatal && typeof data.summary === 'string' && data.summary ? data.summary : undefined
      previous = {
        fatal,
        ...(startedAt ? { startedAt } : {}),
        ...(summary ? { summary } : {})
      }
    }
  }
  startedAtIso = new Date(options.now ?? Date.now()).toISOString()
  writeMarker({ pid: process.pid, startedAt: startedAtIso })
}

/** 正常退出（before-quit）：删掉本次会话标记，下次启动不提示 */
export function markCleanExit(): void {
  if (!activeDir) return
  try {
    rmSync(sessionPath(), { force: true })
  } catch {
    /* 删不掉时下次最多提示一次通用异常退出 */
  }
}

/** 致命退出：保留本次 startedAt，写入 fatal 与截断到 300 字符的错误摘要 */
export function markFatalExit(summary: string): void {
  if (!activeDir) return
  writeMarker({
    pid: process.pid,
    startedAt: startedAtIso || new Date().toISOString(),
    fatal: true,
    summary: String(summary).slice(0, 300)
  })
}

export function getCrashReport(): CrashReport | null {
  return previous ? { ...previous } : null
}

/** 只清内存里的上次报告；磁盘上的 session.json 是当前会话标记，不删 */
export function ackCrash(): void {
  previous = null
}
