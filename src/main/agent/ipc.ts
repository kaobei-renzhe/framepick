import { app, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import { exportAudit } from './audit'
import { resolveAgentConfirm } from './confirm'

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** 默认文件名里的本地时间戳 YYYYMMDD-HHmmss */
function stamp(now: number): string {
  const date = new Date(now)
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}-${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
}

export function registerAgentHardeningIpc(): void {
  ipcMain.handle('agent:audit:export', async () => {
    const picked = await dialog.showSaveDialog({
      title: '导出审计日志',
      defaultPath: join(app.getPath('documents'), `framepick-agent-audit-${stamp(Date.now())}.jsonl`),
      filters: [{ name: 'JSON Lines', extensions: ['jsonl'] }]
    })
    if (picked.canceled || !picked.filePath) return null
    return { path: picked.filePath, ...exportAudit(picked.filePath) }
  })

  ipcMain.handle('agent:confirm-response', (_e, id: unknown, allow: unknown) =>
    resolveAgentConfirm(String(id ?? ''), Boolean(allow))
  )
}
