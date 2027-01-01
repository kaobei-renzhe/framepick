import { existsSync } from 'node:fs'
import { app, dialog, ipcMain } from 'electron'
import type { DeliveryInput } from '../../shared/types'
import { getFinalsDefaults } from '../settings'
import { bundleProject } from './bundle'

/** 交付包保存位置由系统目录选择框决定；不写回 finalsDefaults，取消即返回 null */
export function registerDeliveryIpc(): void {
  ipcMain.handle('delivery:bundle', async (event, input: DeliveryInput) => {
    const request: DeliveryInput = {
      projectId: Number(input?.projectId) || 0,
      scope: input?.scope === 'all' ? 'all' : 'selected',
      markDelivered: input?.markDelivered !== false
    }
    const defaults = getFinalsDefaults()
    const startDir =
      defaults.lastDir && existsSync(defaults.lastDir)
        ? defaults.lastDir
        : app.getPath('pictures')
    const picked = await dialog.showOpenDialog({
      title: '选择交付包保存位置',
      defaultPath: startDir,
      properties: ['openDirectory', 'createDirectory']
    })
    if (picked.canceled || !picked.filePaths[0]) return null
    return bundleProject(request, picked.filePaths[0], {
      onProgress: (progress) => {
        if (!event.sender.isDestroyed()) event.sender.send('delivery:progress', progress)
      }
    })
  })
}
