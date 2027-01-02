import type { MetricsReport } from '@shared/types'
import { translate, type Locale } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'

export type MetricsLineKey = 'launches' | 'startup' | 'imports' | 'cull' | 'pickbook' | 'palette'

export interface MetricsLine {
  key: MetricsLineKey
  text: string
}

function replyMark(value: boolean | null, locale: Locale): string {
  if (value === null) return translate(locale, 'settings.about.metricsPending')
  return value ? translate(locale, 'settings.about.metricsYes') : translate(locale, 'settings.about.metricsNo')
}

export function metricsLines(report: MetricsReport, locale: Locale = getLocale()): MetricsLine[] {
  const { launches, startup, imports, cull, pickbook, palette } = report
  const replyRate =
    pickbook.replyRate === null
      ? translate(locale, 'settings.about.metricsReplyNone')
      : `${Math.round(pickbook.replyRate * 100)}%`
  return [
    {
      key: 'launches',
      text: translate(locale, 'settings.about.metricsLaunches', {
        total: launches.total,
        activeDays: launches.activeDays,
        d1: replyMark(launches.returnedD1, locale),
        d7: replyMark(launches.returnedD7, locale)
      })
    },
    {
      key: 'startup',
      text:
        startup.firstMs === null || startup.medianMs === null
          ? translate(locale, 'settings.about.metricsStartupEmpty')
          : translate(locale, 'settings.about.metricsStartup', {
              firstMs: startup.firstMs,
              medianMs: startup.medianMs
            })
    },
    {
      key: 'imports',
      text: translate(locale, 'settings.about.metricsImports', {
        started: translate(
          locale,
          imports.firstStarted
            ? 'settings.about.metricsStarted'
            : 'settings.about.metricsNotStarted'
        ),
        completed: translate(
          locale,
          imports.firstCompleted
            ? 'settings.about.metricsCompleted'
            : 'settings.about.metricsNotCompleted'
        ),
        itemsAdded: imports.itemsAdded
      })
    },
    {
      key: 'cull',
      text: translate(locale, 'settings.about.metricsCull', {
        started: cull.started,
        completed: cull.completed
      })
    },
    {
      key: 'pickbook',
      text: translate(locale, 'settings.about.metricsPickbook', {
        exports: pickbook.exports,
        replyRate
      })
    },
    {
      key: 'palette',
      text: translate(locale, 'settings.about.metricsPalette', {
        opened: palette.opened,
        executed: palette.executed
      })
    }
  ]
}
