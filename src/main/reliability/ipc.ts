import { ipcMain } from 'electron'
import { ackCrash, getCrashReport } from './session'

export function registerReliabilityIpc(): void {
  ipcMain.handle('reliability:crash-report', () => getCrashReport())
  ipcMain.handle('reliability:crash-ack', () => {
    ackCrash()
  })
}
