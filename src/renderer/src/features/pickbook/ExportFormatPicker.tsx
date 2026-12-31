import type { PickExportFormat, PickbookLocale } from '@shared/types'
import { PICKBOOK_UI_COPY } from './copy'

interface ExportFormatPickerProps {
  format: PickExportFormat
  lang: PickbookLocale
  count: number
  disabled: boolean
  onFormatChange: (format: PickExportFormat) => void
  onLangChange: (lang: PickbookLocale) => void
}

export default function ExportFormatPicker({
  format,
  lang,
  count,
  disabled,
  onFormatChange,
  onLangChange
}: ExportFormatPickerProps) {
  const formats: Array<{ id: PickExportFormat; label: string; note: string }> = [
    { id: 'html', label: PICKBOOK_UI_COPY.formatHtml, note: PICKBOOK_UI_COPY.formatHtmlNote },
    { id: 'pdf', label: PICKBOOK_UI_COPY.formatPdf, note: PICKBOOK_UI_COPY.formatPdfNote }
  ]
  const langs: Array<{ id: PickbookLocale; label: string }> = [
    { id: 'zh', label: PICKBOOK_UI_COPY.langZh },
    { id: 'en', label: PICKBOOK_UI_COPY.langEn }
  ]
  return (
    <div className="mb-3">
      <div className="block fs-2 text-[var(--muted)] mb-1">{PICKBOOK_UI_COPY.formatLabel}</div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={PICKBOOK_UI_COPY.formatLabel}>
        {formats.map((item) => {
          const active = format === item.id
          return (
            <button
              key={item.id}
              type="button"
              data-pickbook-format={item.id}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onFormatChange(item.id)}
              className={`text-left rounded-2xl border px-3 py-2 ${
                active
                  ? 'border-[var(--accent)] bg-[var(--panel-2)]'
                  : 'border-[var(--border)] hover:border-[var(--muted)]'
              }`}
            >
              <span className="flex items-center gap-1.5 fs-2 text-[var(--text)]">
                <span className={active ? 'font-bold text-[var(--accent-emphasis)]' : ''}>
                  {item.label}
                </span>
                {item.id === 'html' && (
                  <span className="fs-1 text-[var(--faint)]">{PICKBOOK_UI_COPY.defaultTag}</span>
                )}
              </span>
              <span className="block mt-0.5 fs-1 leading-4 text-[var(--faint)]">{item.note}</span>
            </button>
          )
        })}
      </div>
      {format === 'pdf' && (
        <>
          <div className="mt-3 block fs-2 text-[var(--muted)]">{PICKBOOK_UI_COPY.langLabel}</div>
          <div className="mt-1 flex gap-1.5" role="group" aria-label={PICKBOOK_UI_COPY.langLabel}>
            {langs.map((item) => {
              const active = lang === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  data-pickbook-lang={item.id}
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => onLangChange(item.id)}
                  className={`btn btn-sm px-2.5 ${
                    active ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
          <div className="mt-1 fs-1 leading-4 text-[var(--faint)]">{PICKBOOK_UI_COPY.langHint}</div>
          <div className="mt-2 fs-1 leading-4 text-[var(--faint)]">{PICKBOOK_UI_COPY.pdfSpec}</div>
          {count > 300 && (
            <div className="mt-2 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2 fs-2 leading-5 text-[var(--warn)]">
              {PICKBOOK_UI_COPY.splitWarnInput(count)}
            </div>
          )}
        </>
      )}
    </div>
  )
}
