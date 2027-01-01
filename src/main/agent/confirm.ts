import { randomBytes } from 'node:crypto'
import { BrowserWindow } from 'electron'
import type { AgentConfirmRequest } from '../../shared/types'

export const AGENT_CONFIRM_TIMEOUT_MS = 20_000

interface PendingConfirm {
  timer: NodeJS.Timeout
  resolve: (allow: boolean) => void
}

const pending = new Map<string, PendingConfirm>()

/**
 * 向渲染层请求一次破坏性写操作确认；无可用窗口立即拒绝，超时也拒绝。
 * 不记忆「总是允许」：每次调用都生成新 id 走完整确认。
 */
export function requestAgentConfirm(
  input: { tool: string; summary: string },
  timeoutMs: number = AGENT_CONFIRM_TIMEOUT_MS
): Promise<boolean> {
  const windows = BrowserWindow.getAllWindows().filter((win) => !win.isDestroyed())
  if (windows.length === 0) return Promise.resolve(false)
  const id = randomBytes(8).toString('hex')
  const request: AgentConfirmRequest = { id, tool: input.tool, summary: input.summary }
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      if (!pending.delete(id)) return
      resolve(false)
    }, timeoutMs)
    pending.set(id, { timer, resolve })
    for (const win of windows) {
      try {
        win.webContents.send('agent:confirm-request', request)
      } catch {
        /* 窗口刚销毁：其余窗口仍可确认，全部不可用则等超时拒绝 */
      }
    }
  })
}

/** 渲染层回传结果：命中等候项则清定时器并 resolve；未知 id 返回 false */
export function resolveAgentConfirm(id: string, allow: boolean): boolean {
  const entry = pending.get(id)
  if (!entry) return false
  pending.delete(id)
  clearTimeout(entry.timer)
  entry.resolve(allow)
  return true
}

/** 网关停止 / 重启时把在途确认全部视为拒绝 */
export function cancelPendingAgentConfirms(): void {
  for (const [id, entry] of [...pending.entries()]) {
    pending.delete(id)
    clearTimeout(entry.timer)
    entry.resolve(false)
  }
}
