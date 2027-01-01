import type { MetricsReport } from '@shared/types'
import {
  ABOUT_METRICS_CULL,
  ABOUT_METRICS_IMPORTS,
  ABOUT_METRICS_LAUNCHES,
  ABOUT_METRICS_NO,
  ABOUT_METRICS_PALETTE,
  ABOUT_METRICS_PENDING,
  ABOUT_METRICS_PICKBOOK,
  ABOUT_METRICS_REPLY_NONE,
  ABOUT_METRICS_STARTUP,
  ABOUT_METRICS_STARTUP_EMPTY,
  ABOUT_METRICS_YES
} from './copy'

export type MetricsLineKey = 'launches' | 'startup' | 'imports' | 'cull' | 'pickbook' | 'palette'

export interface MetricsLine {
  key: MetricsLineKey
  text: string
}

function replyMark(value: boolean | null): string {
  if (value === null) return ABOUT_METRICS_PENDING
  return value ? ABOUT_METRICS_YES : ABOUT_METRICS_NO
}

export function metricsLines(report: MetricsReport): MetricsLine[] {
  const { launches, startup, imports, cull, pickbook, palette } = report
  const replyRate =
    pickbook.replyRate === null ? ABOUT_METRICS_REPLY_NONE : `${Math.round(pickbook.replyRate * 100)}%`
  return [
    {
      key: 'launches',
      text: ABOUT_METRICS_LAUNCHES(
        launches.total,
        launches.activeDays,
        replyMark(launches.returnedD1),
        replyMark(launches.returnedD7)
      )
    },
    {
      key: 'startup',
      text:
        startup.firstMs === null || startup.medianMs === null
          ? ABOUT_METRICS_STARTUP_EMPTY
          : ABOUT_METRICS_STARTUP(startup.firstMs, startup.medianMs)
    },
    {
      key: 'imports',
      text: ABOUT_METRICS_IMPORTS(imports.firstStarted, imports.firstCompleted, imports.itemsAdded)
    },
    { key: 'cull', text: ABOUT_METRICS_CULL(cull.started, cull.completed) },
    { key: 'pickbook', text: ABOUT_METRICS_PICKBOOK(pickbook.exports, replyRate) },
    { key: 'palette', text: ABOUT_METRICS_PALETTE(palette.opened, palette.executed) }
  ]
}
