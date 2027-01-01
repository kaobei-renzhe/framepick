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

/** 破坏性写操作：覆盖备注、保存或覆盖智能文件夹、移除标签；其余写工具与读工具返回 false */
export function isDestructiveWrite(toolName: string, args: unknown): boolean {
  if (toolName === 'set_note' || toolName === 'save_smart_folder') return true
  if (toolName === 'tag_photos') {
    return Boolean(
      args && typeof args === 'object' && (args as { action?: unknown }).action === 'remove'
    )
  }
  return false
}
