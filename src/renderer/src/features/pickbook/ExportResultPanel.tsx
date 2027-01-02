import { Check } from 'lucide-react'
import type { PickExportResult } from '@shared/types'
import { useI18n } from '../../hooks/useI18n'
import { resultSummary, shouldSuggestSplit } from './view'

interface ExportResultPanelProps {
  result: PickExportResult
}

export default function ExportResultPanel({ result }: ExportResultPanelProps) {
  const { t, locale } = useI18n()
  const isPdf = result.format === 'pdf'
  const htmlTooBig = !isPdf && result.bytes > 20 * 1024 * 1024
  const splitHint = isPdf && shouldSuggestSplit(result.count, result.bytes)
  return (
    <div>
      <div className="flex items-start gap-2 rounded-2xl border border-[var(--success)]/40 bg-[var(--panel-2)] px-3 py-3">
        <Check size={16} className="mt-0.5 shrink-0 text-[var(--success)]" />
        <div className="min-w-0">
          <div className="fs-3 text-[var(--text)]">{resultSummary(result, locale)}</div>
          <div
            className="mt-1 break-all fs-1 leading-4 text-[var(--faint)] select-text"
            title={result.path}
          >
            {result.path}
          </div>
        </div>
      </div>
      {htmlTooBig && (
        <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5 fs-2 leading-5 text-[var(--warn)]">
          {t('flow.pickbook.htmlSizeWarn')}
        </div>
      )}
      {splitHint && (
        <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5 fs-2 leading-5 text-[var(--warn)]">
          {t('flow.pickbook.splitWarnResult')}
        </div>
      )}
      {result.failed.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5">
          <div className="fs-2 text-[var(--warn)]">
            {t('flow.pickbook.failedSkipped', { count: result.failed.length })}
          </div>
          <div className="mt-1 space-y-0.5">
            {result.failed.slice(0, 5).map((item) => (
              <div key={item.id} className="truncate fs-1 text-[var(--faint)]">
                {item.name} · {item.message}
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 fs-2 leading-5 text-[var(--muted)]">{t('flow.pickbook.resultTip')}</p>
    </div>
  )
}
