import type { AgentAccessSettings } from '../../shared/types'
import { AgentToolError } from './errors'

export interface AgentPolicyTarget {
  level: 'read' | 'write'
  name?: string
}

/**
 * 权限闸：总开关关 → 一律拒绝；写工具还要再开「允许写入」。
 * 错误文案是对外契约（proposal ⑤ / spec Scenario），不要改写措辞。
 */
export function authorize(tool: AgentPolicyTarget, settings: AgentAccessSettings): void {
  if (!settings.enabled) {
    throw new AgentToolError('disabled', 'agent access disabled')
  }
  if (tool.level === 'write' && !settings.allowWrite) {
    throw new AgentToolError('forbidden', 'forbidden: write disabled')
  }
}
