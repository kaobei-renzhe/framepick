import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import type { AgentAuditEntry } from '../../shared/types'
import { log } from '../logger'

const AUDIT_FILE = 'agent-audit.jsonl'
const MAX_ARGS_CHARS = 200

function auditFile(): string {
  return join(app.getPath('userData'), AUDIT_FILE)
}

/** 参数摘要进审计前截断到 200 字符，避免把大段 ids 写进日志 */
export function summarizeArgs(args: unknown, max = MAX_ARGS_CHARS): string {
  let raw: string
  try {
    raw = typeof args === 'string' ? args : JSON.stringify(args ?? {})
  } catch {
    return '[无法序列化]'
  }
  if (typeof raw !== 'string') raw = String(raw)
  if (raw.length <= max) return raw
  return `${raw.slice(0, max - 1)}…`
}

function isAuditEntry(value: unknown): value is AgentAuditEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.ts === 'number' &&
    typeof entry.tool === 'string' &&
    typeof entry.args === 'string' &&
    typeof entry.ok === 'boolean' &&
    typeof entry.durationMs === 'number' &&
    (entry.error === undefined || typeof entry.error === 'string')
  )
}

/** 追加一行审计；写失败只记 warn，绝不影响工具调用结果 */
export function appendAudit(entry: AgentAuditEntry): void {
  try {
    const file = auditFile()
    mkdirSync(dirname(file), { recursive: true })
    appendFileSync(file, `${JSON.stringify(entry)}\n`, 'utf8')
  } catch (error) {
    void log.warn('agent', '写审计日志失败', { error: String((error as Error)?.message ?? error) })
  }
}

/** 独立导出审计日志：原样复制（逐字节一致），写失败抛出；count 为非空行数 */
export function exportAudit(target: string): { bytes: number; count: number } {
  let raw = ''
  try {
    raw = readFileSync(auditFile(), 'utf8')
  } catch {
    raw = ''
  }
  writeFileSync(target, raw, 'utf8')
  return {
    bytes: Buffer.byteLength(raw, 'utf8'),
    count: raw.split(/\r?\n/).filter((line) => line.trim()).length
  }
}

/** 读最近 limit 条（新的在前）；文件不存在返回 []，坏行跳过 */
export function recentAudit(limit = 20): AgentAuditEntry[] {
  try {
    const text = readFileSync(auditFile(), 'utf8')
    const entries: AgentAuditEntry[] = []
    for (const line of text.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (isAuditEntry(parsed)) entries.push(parsed)
      } catch {
        /* 坏行直接跳过 */
      }
    }
    return entries.slice(-Math.max(0, limit)).reverse()
  } catch {
    return []
  }
}
