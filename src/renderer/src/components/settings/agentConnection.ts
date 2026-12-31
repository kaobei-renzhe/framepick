import type { AgentAuditEntry } from '@shared/types'
import { AGENT_ERROR_LABELS } from './copy'

export interface AgentLastSuccess {
  ts: number
  tool: string
}

export type AgentConnectionState =
  | { kind: 'disabled'; text: string }
  | { kind: 'no-library'; text: string }
  | { kind: 'ready'; text: string; lastSuccess: AgentLastSuccess | null }

/** 最近 20 条审计里第一条成功记录（按时间原有顺序，不重排） */
export function findLastSuccess(audit: AgentAuditEntry[] | null): AgentLastSuccess | null {
  if (!audit) return null
  const entry = audit.find((item) => item.ok)
  return entry ? { ts: entry.ts, tool: entry.tool } : null
}

/** HH:mm，状态行只显示到分钟 */
export function formatClock(ts: number): string {
  const date = new Date(ts)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * 连接状态行三态（零 IPC）：只由开关、是否打开图库与最近审计推导。
 * 未读回开关时按关闭处理；不展示 token / 端口。
 */
export function deriveAgentConnection(
  enabled: boolean,
  library: string | null,
  audit: AgentAuditEntry[] | null
): AgentConnectionState {
  if (!enabled) return { kind: 'disabled', text: '未开放外部连接' }
  if (library === null) return { kind: 'no-library', text: '已开启，但需要先打开一个图库' }
  const last = findLastSuccess(audit)
  if (!last) {
    return { kind: 'ready', text: '本机连接已就绪 · 还没有调用记录', lastSuccess: null }
  }
  return {
    kind: 'ready',
    text: `本机连接已就绪 · 最近一次成功调用：${formatClock(last.ts)} ${last.tool}`,
    lastSuccess: last
  }
}

/** 审计错误码翻成人话；未知错误兜底 */
export function explainAgentError(error: string | undefined): string | null {
  if (!error) return null
  const code = error.split(/[:：\s]/)[0]
  return AGENT_ERROR_LABELS[code] ?? '调用失败'
}
