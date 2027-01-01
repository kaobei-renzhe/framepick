import type { MetricsReport } from '../../shared/types'
import { addDays, dayKey, diffDays, type MetricsState } from './store'

export interface MetricsReportMeta {
  appVersion: string
  platform: string
  arch: string
  generatedAt: number
}

/**
 * 把本地状态聚合成匿名报告：只输出聚合数字 / 布尔 / 固定元信息，
 * 不含 session id、日期串、路径、文件名、标题、客户或 token。
 */
export function buildMetricsReport(state: MetricsState, meta: MetricsReportMeta): MetricsReport {
  const days = state.days
  let daysSinceFirst: number | null = null
  let returnedD1: boolean | null = null
  let returnedD7: boolean | null = null
  if (days.length > 0) {
    const firstDay = days[0]
    const today = dayKey(meta.generatedAt)
    daysSinceFirst = diffDays(today, firstDay)
    if (daysSinceFirst >= 1) returnedD1 = days.includes(addDays(firstDay, 1))
    if (daysSinceFirst >= 7) returnedD7 = days.some((day) => diffDays(day, firstDay) >= 7)
  }

  const samples = state.startupSamples
  const sortedSamples = [...samples].sort((a, b) => a - b)
  let medianMs: number | null = null
  if (sortedSamples.length > 0) {
    const middle = Math.floor(sortedSamples.length / 2)
    medianMs =
      sortedSamples.length % 2 === 1
        ? sortedSamples[middle]
        : Math.round((sortedSamples[middle - 1] + sortedSamples[middle]) / 2)
  }

  const exportedSessions = new Set(state.pickbook.exportedSessions).size
  const repliedSessions = new Set(state.pickbook.repliedSessions).size
  const replyRate =
    exportedSessions > 0 ? Math.round((repliedSessions / exportedSessions) * 100) / 100 : null

  return {
    schema: 1,
    app: 'framepick',
    generatedAt: meta.generatedAt,
    appVersion: meta.appVersion,
    platform: meta.platform,
    arch: meta.arch,
    launches: {
      total: state.launches,
      activeDays: days.length,
      daysSinceFirst,
      returnedD1,
      returnedD7
    },
    startup: {
      firstMs: samples.length > 0 ? samples[0] : null,
      lastMs: samples.length > 0 ? samples[samples.length - 1] : null,
      medianMs,
      samples: samples.length
    },
    imports: {
      started: state.imports.started,
      completed: state.imports.completed,
      firstStarted: state.imports.started > 0,
      firstCompleted: state.imports.completed > 0,
      itemsAdded: state.imports.itemsAdded
    },
    cull: { started: state.cull.started, completed: state.cull.completed },
    pickbook: {
      exports: state.pickbook.exports,
      exportedSessions,
      repliedSessions,
      replyRate
    },
    palette: { opened: state.palette.opened, executed: state.palette.executed }
  }
}

export function reportToJson(report: MetricsReport): string {
  return `${JSON.stringify(report, null, 2)}\n`
}

function csvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

function text(value: string | number | boolean | null): string {
  return value === null ? '' : String(value)
}

/** key,value 表头 + 固定 28 行；null → 空串，布尔 true/false，generatedAt 用 ISO */
export function reportToCsv(report: MetricsReport): string {
  const rows: Array<[string, string]> = [
    ['schema', String(report.schema)],
    ['app', report.app],
    ['generatedAt', new Date(report.generatedAt).toISOString()],
    ['appVersion', report.appVersion],
    ['platform', report.platform],
    ['arch', report.arch],
    ['launches.total', String(report.launches.total)],
    ['launches.activeDays', String(report.launches.activeDays)],
    ['launches.daysSinceFirst', text(report.launches.daysSinceFirst)],
    ['launches.returnedD1', text(report.launches.returnedD1)],
    ['launches.returnedD7', text(report.launches.returnedD7)],
    ['startup.firstMs', text(report.startup.firstMs)],
    ['startup.lastMs', text(report.startup.lastMs)],
    ['startup.medianMs', text(report.startup.medianMs)],
    ['startup.samples', String(report.startup.samples)],
    ['imports.started', String(report.imports.started)],
    ['imports.completed', String(report.imports.completed)],
    ['imports.firstStarted', text(report.imports.firstStarted)],
    ['imports.firstCompleted', text(report.imports.firstCompleted)],
    ['imports.itemsAdded', String(report.imports.itemsAdded)],
    ['cull.started', String(report.cull.started)],
    ['cull.completed', String(report.cull.completed)],
    ['pickbook.exports', String(report.pickbook.exports)],
    ['pickbook.exportedSessions', String(report.pickbook.exportedSessions)],
    ['pickbook.repliedSessions', String(report.pickbook.repliedSessions)],
    ['pickbook.replyRate', text(report.pickbook.replyRate)],
    ['palette.opened', String(report.palette.opened)],
    ['palette.executed', String(report.palette.executed)]
  ]
  const lines = ['key,value', ...rows.map(([key, value]) => `${csvCell(key)},${csvCell(value)}`)]
  return `${lines.join('\n')}\n`
}
