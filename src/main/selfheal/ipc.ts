import { BrowserWindow, dialog, ipcMain } from 'electron'
import { getLibraryPath } from '../db'
import { log } from '../logger'
import { rememberPickedPath } from '../pathGuard'
import { readConfig } from '../settings'
import type { HealProgress } from '../../shared/types'
import { listBackups, rebuildIndexFromXmp, resetIndex, restoreIndexFromBackup } from './core'

function broadcast(progress: HealProgress): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (win.isDestroyed()) continue
    win.webContents.send('heal:progress', progress)
  }
}

/** 自愈相关 IPC：全部本机回环，只服务设置外/欢迎页向导 */
export function registerSelfHealIpc(): void {
  ipcMain.handle('heal:backups', () => listBackups())

  ipcMain.handle(
    'heal:restore',
    async (_e, payload: { zipPath?: string; libraryDir?: string } | string) => {
      const zipPath = typeof payload === 'string' ? payload : String(payload?.zipPath ?? '')
      const libraryDir =
        (typeof payload === 'object' ? payload?.libraryDir : '') ||
        getLibraryPath() ||
        readConfig().library ||
        ''
      if (!zipPath) throw new Error('请选择要恢复的备份文件')
      if (!libraryDir) throw new Error('找不到要恢复的图库目录')
      const report = await restoreIndexFromBackup(zipPath, libraryDir)
      void log.info('heal', '已从备份恢复索引', { library: libraryDir, source: zipPath })
      return report
    }
  )

  ipcMain.handle('heal:rebuild', async (_e, payload: { libraryDir?: string }) => {
    const libraryDir = String(payload?.libraryDir ?? '')
    if (!libraryDir) throw new Error('请选择要重建的图库文件夹')
    const report = await rebuildIndexFromXmp(libraryDir, broadcast)
    void log.info('heal', '已从 XMP 重建索引', { library: libraryDir, report })
    return report
  })

  ipcMain.handle('heal:reset', async (_e, payload: { libraryDir?: string }) => {
    const libraryDir = String(payload?.libraryDir ?? '')
    if (!libraryDir) throw new Error('请选择要新建空库的图库文件夹')
    return resetIndex(libraryDir)
  })

  ipcMain.handle('heal:pick', async (_e, kind: 'backup' | 'folder', libraryDir?: string) => {
    if (kind === 'backup') {
      const picked = await dialog.showOpenDialog({
        title: '选择拾帧备份文件',
        properties: ['openFile'],
        filters: [{ name: 'Zip 压缩包', extensions: ['zip'] }]
      })
      return picked.canceled || !picked.filePaths[0] ? null : picked.filePaths[0]
    }
    const picked = await dialog.showOpenDialog({
      title: '选择要重建索引的图库文件夹',
      defaultPath: libraryDir || undefined,
      properties: ['openDirectory', 'createDirectory']
    })
    if (picked.canceled || !picked.filePaths[0]) return null
    rememberPickedPath(picked.filePaths[0])
    return picked.filePaths[0]
  })
}
