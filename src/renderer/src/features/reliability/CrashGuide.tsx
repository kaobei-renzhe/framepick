import { useEffect, useState } from 'react'
import type { CrashReport } from '@shared/types'
import { Button, Modal } from '../../components/ui'
import { formatBytes } from '../../lib/format'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

export default function CrashGuide() {
  const { t } = useI18n()
  const [report, setReport] = useState<CrashReport | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [msgError, setMsgError] = useState(false)

  useEffect(() => {
    let alive = true
    void window.api
      .crashReport()
      .then((next) => {
        if (alive && next) setReport(next)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const close = (): void => {
    void window.api.crashAck().catch(() => undefined)
    setReport(null)
  }

  const runExport = async (): Promise<void> => {
    if (busy) return
    setBusy(true)
    setMsg(null)
    setMsgError(false)
    try {
      const result = await window.api.exportDiagnostic()
      if (!result) return
      setMsg(t('flow.crash.exported', { path: result.path, size: formatBytes(result.bytes) }))
    } catch (error) {
      setMsgError(true)
      setMsg(t('flow.crash.exportFailed', { message: explainError(error) }))
    } finally {
      setBusy(false)
    }
  }

  const runOpenLogDir = async (): Promise<void> => {
    setMsg(null)
    setMsgError(false)
    try {
      await window.api.openLogDir()
    } catch (error) {
      setMsgError(true)
      setMsg(t('flow.crash.openFailed', { message: explainError(error) }))
    }
  }

  if (report === null) return null

  return (
    <div data-crash-guide>
      <Modal open title={t('flow.crash.title')} onClose={close}>
        <div className="space-y-3">
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">
            {report.fatal ? t('flow.crash.bodyFatal') : t('flow.crash.bodyGeneric')}
          </div>
          {report.fatal && report.summary && (
            <div className="space-y-1">
              <div className="fs-1 text-[var(--faint)]">{t('flow.crash.summaryLabel')}</div>
              <div className="break-all select-text rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--muted)]">
                {report.summary}
              </div>
            </div>
          )}
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">{t('flow.crash.hint')}</div>
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button size="sm" variant="ghost" className="px-2.5" onClick={() => void runOpenLogDir()}>
              {t('flow.crash.openLogDir')}
            </Button>
            <Button size="sm" variant="ghost" className="px-2.5" onClick={close}>
              {t('flow.crash.close')}
            </Button>
            <Button size="sm" className="px-2.5" disabled={busy} onClick={() => void runExport()}>
              {busy ? t('flow.crash.exporting') : t('flow.crash.exportAction')}
            </Button>
          </div>
          {msg && (
            <div
              className="break-all select-text fs-2 leading-[1.55]"
              style={{ color: msgError ? 'var(--danger-text)' : 'var(--accent-text)' }}
            >
              {msg}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
