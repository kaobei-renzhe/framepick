import { app, dialog, ipcMain } from 'electron'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MetricsExportFormat, MetricsReport } from '../../shared/types'
import { buildMetricsReport, reportToCsv, reportToJson } from './report'
import { clearMetrics, loadMetrics, recordPalette } from './store'

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** 默认文件名里的本地时间戳 YYYYMMDD-HHmmss */
function stamp(now: number): string {
  const date = new Date(now)
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}-${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
}

function currentReport(): MetricsReport {
  return buildMetricsReport(loadMetrics(), {
    appVersion: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    generatedAt: Date.now()
  })
}

export function registerMetricsIpc(): void {
  ipcMain.handle('metrics:summary', () => currentReport())

  ipcMain.handle('metrics:event', (_e, name: unknown) => {
    if (name === 'palette:open') recordPalette('open')
    else if (name === 'palette:run') recordPalette('run')
  })

  ipcMain.handle('metrics:export', async (_e, format: unknown) => {
    const fmt: MetricsExportFormat = format === 'csv' ? 'csv' : 'json'
    const picked = await dialog.showSaveDialog({
      title: '导出本地使用统计',
      defaultPath: join(app.getPath('documents'), `framepick-metrics-${stamp(Date.now())}.${fmt}`),
      filters:
        fmt === 'csv'
          ? [{ name: 'CSV', extensions: ['csv'] }]
          : [{ name: 'JSON', extensions: ['json'] }]
    })
    if (picked.canceled || !picked.filePath) return null
    const report = currentReport()
    const text = fmt === 'csv' ? reportToCsv(report) : reportToJson(report)
    writeFileSync(picked.filePath, text, 'utf8')
    return { path: picked.filePath, bytes: Buffer.byteLength(text, 'utf8') }
  })

  ipcMain.handle('metrics:reset', () => {
    clearMetrics()
    return currentReport()
  })
}
