import { ipcMain } from 'electron'
import { analyzeCull, cancelCull } from './analyze'
import { getCullReport, getCullWorkspace } from './report'
import { dismissCull } from './dismiss'
import type { CullDismissKind } from '../../shared/types'

/** 挑片分析相关 IPC：全部本机、只读建议；用户动作仍走既有 items:update / items:bulkUpdate */
export function registerCullIpc(): void {
  ipcMain.handle('cull:analyze', (_e, input?: { force?: boolean }) => analyzeCull(input ?? {}))
  ipcMain.handle('cull:cancel', () => cancelCull())
  ipcMain.handle('cull:report', () => getCullReport())
  ipcMain.handle('cull:workspace', () => getCullWorkspace())
  ipcMain.handle('cull:dismiss', (_e, input: { itemId: number; kind: CullDismissKind }) =>
    dismissCull(input)
  )
}
