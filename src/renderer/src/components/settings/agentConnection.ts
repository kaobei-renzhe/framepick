import type { AgentAuditEntry } from '@shared/types'
import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'

/** 设置页错误码对照表（原在 copy.ts；AgentPanel 错误码块与 settingsCopy 测试用） */
export const AGENT_ERROR_CODES = [
  'disabled', 'forbidden', 'unknown_tool', 'invalid_params',
  'not_found', 'timeout', 'internal', 'confirm_denied'
] as const

const AGENT_ERROR_KEYS: Record<string, MessageKey> = {
  disabled: 'settings.agent.error.disabled',
  forbidden: 'settings.agent.error.forbidden',
  unknown_tool: 'settings.agent.error.unknown_tool',
  invalid_params: 'settings.agent.error.invalid_params',
  not_found: 'settings.agent.error.not_found',
  timeout: 'settings.agent.error.timeout',
  internal: 'settings.agent.error.internal',
  confirm_denied: 'settings.agent.error.confirm_denied'
}

export interface AgentLastSuccess {
  ts: number
  tool: string
}

export type AgentConnectionState =
  | { kind: 'disabled'; text: string }
  | { kind: 'no-library'; text: string }
  | { kind: 'ready'; text: string; lastSuccess: AgentLastSuccess | null }

export function agentErrorKey(code: string): MessageKey {
  return AGENT_ERROR_KEYS[code] ?? 'settings.agent.callFailed'
}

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
  audit: AgentAuditEntry[] | null,
  locale: Locale = getLocale()
): AgentConnectionState {
  if (!enabled) {
    return { kind: 'disabled', text: translate(locale, 'settings.agent.connDisabled') }
  }
  if (library === null) {
    return { kind: 'no-library', text: translate(locale, 'settings.agent.connNoLibrary') }
  }
  const last = findLastSuccess(audit)
  if (!last) {
    return {
      kind: 'ready',
      text: translate(locale, 'settings.agent.connReadyIdle'),
      lastSuccess: null
    }
  }
  return {
    kind: 'ready',
    text: translate(locale, 'settings.agent.connReadyLast', {
      time: formatClock(last.ts),
      tool: last.tool
    }),
    lastSuccess: last
  }
}

/** 审计错误码翻成人话；未知错误兜底 */
export function explainAgentError(error: string | undefined, locale: Locale = getLocale()): string | null {
  if (!error) return null
  const code = error.split(/[:：\s]/)[0]
  return translate(locale, agentErrorKey(code))
}
