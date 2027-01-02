import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, X } from 'lucide-react'
import type {
  DeliveryBundleResult,
  DeliveryScope,
  FinalsDefaults,
  FinalsExportProgress,
  ProjectPhoto,
  ProjectSummary
} from '@shared/types'
import Progress from '../../components/Progress'
import { useModalFocus } from '../../hooks/useModalFocus'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'
import BundleResultPanel from './BundleResultPanel'
import {
  canSubmitBundle,
  defaultScope,
  retouchedSelectedCount,
  scopeLabel,
  settingsSummary
} from './view'

interface ProjectDeliverDialogProps {
  project: ProjectSummary
  retouched: ProjectPhoto[]
  onClose: () => void
  onDelivered: () => void
}

export default function ProjectDeliverDialog({
  project,
  retouched,
  onClose,
  onDelivered
}: ProjectDeliverDialogProps) {
  const { t, locale } = useI18n()
  const modalRef = useModalFocus<HTMLDivElement>()
  const selected = retouchedSelectedCount(retouched)
  const all = retouched.length
  const [defaults, setDefaults] = useState<FinalsDefaults | null>(null)
  const [scope, setScope] = useState<DeliveryScope>(() => defaultScope(selected))
  const [markDelivered, setMarkDelivered] = useState(true)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<FinalsExportProgress | null>(null)
  const [result, setResult] = useState<DeliveryBundleResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    window.api
      .finalsDefaults()
      .then((value) => {
        if (!cancelled) setDefaults(value)
      })
      .catch((err) => {
        if (!cancelled) setError(explainError(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => window.api.onDeliveryProgress((next) => setProgress(next)), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !running) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, onClose])

  const close = (): void => {
    if (!running) onClose()
  }

  const submit = async (): Promise<void> => {
    if (running || !defaults || !canSubmitBundle(scope, selected, all)) return
    setRunning(true)
    setError(null)
    setProgress(null)
    setResult(null)
    try {
      const outcome = await window.api.deliveryBundle({
        projectId: project.id,
        scope,
        markDelivered
      })
      if (!outcome) return
      setResult(outcome)
      onDelivered()
    } catch (err) {
      setError(t('flow.delivery.bundleFailed', { message: explainError(err) }))
    } finally {
      setRunning(false)
      setProgress(null)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] p-4"
      onClick={close}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-deliver-title"
        tabIndex={-1}
        className="flex max-h-[88vh] w-[560px] max-w-[94vw] flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[48px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4">
          <span id="project-deliver-title" className="fs-4 font-bold">
            {t('flow.delivery.dialogTitle')}
          </span>
          <span className="truncate fs-2 text-[var(--faint)]">
            {project.name}
            {project.client ? ` · ${project.client}` : ''}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-ghost ml-auto px-1.5"
            onClick={close}
            disabled={running}
            title={t('flow.delivery.close')}
            aria-label={t('flow.delivery.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {result ? (
            <BundleResultPanel result={result} onClose={close} />
          ) : (
            <div className="space-y-3">
              <p className="fs-2 leading-5 text-[var(--muted)]">{t('flow.delivery.intro')}</p>

              <div>
                <div className="fs-2 font-bold text-[var(--text)]">{t('flow.delivery.scopeTitle')}</div>
                <div
                  className="mt-1.5 space-y-1.5"
                  role="group"
                  aria-label={t('flow.delivery.scopeTitle')}
                >
                  <label className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2">
                    <input
                      type="radio"
                      name="delivery-scope"
                      data-delivery-scope="selected"
                      className="mt-1"
                      checked={scope === 'selected'}
                      disabled={running || selected === 0}
                      onChange={() => setScope('selected')}
                    />
                    <span className="min-w-0">
                      <span className="block fs-2 text-[var(--text)]">
                        {scopeLabel('selected', selected, locale)}
                      </span>
                      <span className="block fs-1 text-[var(--faint)]">
                        {selected === 0
                          ? t('flow.delivery.scopeDisabledHint')
                          : t('flow.delivery.scopeSelectedHint')}
                      </span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2">
                    <input
                      type="radio"
                      name="delivery-scope"
                      data-delivery-scope="all"
                      className="mt-1"
                      checked={scope === 'all'}
                      disabled={running}
                      onChange={() => setScope('all')}
                    />
                    <span className="min-w-0">
                      <span className="block fs-2 text-[var(--text)]">
                        {scopeLabel('all', all, locale)}
                      </span>
                      <span className="block fs-1 text-[var(--faint)]">
                        {t('flow.delivery.scopeAllHint')}
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                <div className="fs-2 text-[var(--text)]">{t('flow.delivery.settingsTitle')}</div>
                <div className="mt-1 fs-2 text-[var(--muted)]">
                  {defaults ? settingsSummary(defaults, locale) : t('flow.delivery.settingsLoading')}
                </div>
                <div className="mt-1 fs-1 leading-4 text-[var(--faint)]">
                  {t('flow.delivery.settingsHint')}
                </div>
              </div>

              <p className="fs-2 leading-5 text-[var(--muted)]">{t('flow.delivery.bundleNote')}</p>

              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={markDelivered}
                  disabled={running}
                  onChange={(event) => setMarkDelivered(event.target.checked)}
                />
                <span>
                  <span className="block fs-2 text-[var(--text)]">
                    {t('flow.delivery.markDeliveredTitle')}
                  </span>
                  <span className="block fs-1 text-[var(--faint)]">
                    {t('flow.delivery.markDeliveredHint')}
                  </span>
                </span>
              </label>

              {running && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="flex items-center justify-between fs-2 text-[var(--muted)]">
                    <span className="flex items-center gap-1.5">
                      <Loader2 size={14} className="animate-spin" />
                      {t('flow.delivery.runningTitle')}
                    </span>
                    <span className="tabular-nums">
                      {progress ? `${progress.done}/${progress.total}` : t('flow.delivery.preparing')}
                    </span>
                  </div>
                  <Progress
                    value={
                      progress && progress.total
                        ? Math.round((progress.done / progress.total) * 100)
                        : 0
                    }
                    label={t('flow.delivery.progressLabel')}
                    className="mt-2"
                  />
                  <div className="mt-1.5 truncate fs-1 text-[var(--faint)]">
                    {progress?.current || t('flow.delivery.preparing')}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {!result && (
          <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-[var(--border)] px-4 py-2.5">
            <button type="button" className="btn btn-sm btn-ghost px-2.5" onClick={close} disabled={running}>
              {t('flow.delivery.cancel')}
            </button>
            <button
              type="button"
              className="btn btn-sm px-2.5"
              disabled={running || !defaults || !canSubmitBundle(scope, selected, all)}
              onClick={() => void submit()}
            >
              {running ? t('flow.delivery.submitting') : t('flow.delivery.submit')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
