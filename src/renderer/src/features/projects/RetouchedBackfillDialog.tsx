import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { DragEvent as ReactDragEvent } from 'react'
import { FolderOpen, Loader2, Upload } from 'lucide-react'
import type { BackfillInput, BackfillReport, ImportProgress } from '@shared/types'
import { Button, Modal } from '../../components/ui'
import Progress from '../../components/Progress'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'
import { backfillSummaryLines, importPercent, importProgressText } from './projectView'

interface RetouchedBackfillDialogProps {
  projectId: number
  backfill: (input: BackfillInput) => Promise<BackfillReport>
  importProgress: ImportProgress | null
  onClose: () => void
  onDone: (report: BackfillReport) => void
  onGoPairing: (report: BackfillReport) => void
}

type BackfillPhase = 'claim' | 'running' | 'done'

export default function RetouchedBackfillDialog({
  projectId,
  backfill,
  importProgress,
  onClose,
  onDone,
  onGoPairing
}: RetouchedBackfillDialogProps) {
  const { t, locale } = useI18n()
  const [phase, setPhase] = useState<BackfillPhase>('claim')
  const [result, setResult] = useState<BackfillReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const close = (): void => {
    if (phase !== 'running') onClose()
  }

  const start = async (paths: string[]): Promise<void> => {
    if (phase === 'running') return
    if (paths.length === 0) {
      setError(t('flow.projects.backfillDropEmpty'))
      return
    }
    setPhase('running')
    setError(null)
    setResult(null)
    try {
      const report = await backfill({ projectId, paths })
      setResult(report)
      setPhase('done')
      onDone(report)
    } catch (err) {
      setError(t('flow.projects.backfillFailed', { message: explainError(err) }))
      setPhase('claim')
    }
  }

  const pickFolder = async (): Promise<void> => {
    if (phase === 'running') return
    setError(null)
    try {
      const picked = await window.api.pickFolder()
      if (picked) await start([picked])
    } catch (err) {
      setError(t('flow.projects.backfillFailed', { message: explainError(err) }))
    }
  }

  const onDrop = (event: ReactDragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    event.stopPropagation()
    event.nativeEvent.stopPropagation()
    if (phase === 'running') return
    const files = Array.from(event.dataTransfer?.files ?? [])
    const paths = files.map((file) => window.api.getPathForFile(file)).filter(Boolean)
    if (paths.length === 0) {
      setError(t('flow.projects.backfillDropEmpty'))
      return
    }
    void start(paths)
  }

  const stopDrag = (event: ReactDragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    event.stopPropagation()
    event.nativeEvent.stopPropagation()
  }

  const summaryLines = result ? backfillSummaryLines(result, locale) : []

  return createPortal(
    <Modal open onClose={close} title={t('flow.projects.backfillTitle')} showClose={phase !== 'running'}>
      {phase === 'claim' && (
        <div className="space-y-3">
          <p className="fs-2 leading-5 text-[var(--muted)]">{t('flow.projects.backfillHint')}</p>
          <Button
            variant="primary"
            className="px-3"
            icon={<FolderOpen size={14} />}
            onClick={() => void pickFolder()}
          >
            {t('flow.projects.pickRetouchedFolder')}
          </Button>
          <div
            data-backfill-drop
            className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel-2)] px-4 py-6 text-center"
            onDragEnter={stopDrag}
            onDragOver={stopDrag}
            onDragLeave={stopDrag}
            onDrop={onDrop}
          >
            <Upload size={22} className="mx-auto text-[var(--faint)]" />
            <div className="mt-2 fs-2 text-[var(--text)]">{t('flow.projects.backfillDropTitle')}</div>
            <div className="mt-1 fs-1 text-[var(--faint)]">{t('flow.projects.backfillDropSub')}</div>
          </div>
          {error && (
            <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
              {error}
            </div>
          )}
        </div>
      )}

      {phase === 'running' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 fs-2 text-[var(--muted)]">
            <Loader2 size={14} className="animate-spin" />
            <span>
              {importProgress ? importProgressText(importProgress, locale) : t('flow.projects.backfillMatching')}
            </span>
          </div>
          {importProgress && (
            <div>
              <Progress
                value={importPercent(importProgress)}
                label={t('flow.projects.importProgressLabel')}
              />
              <div className="mt-1.5 flex items-center justify-between fs-1 text-[var(--faint)]">
                <span className="truncate">{importProgress.current}</span>
                <span className="tabular-nums">
                  {importProgress.done}/{importProgress.total}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && result && (
        <div className="space-y-3">
          <div className="fs-3 text-[var(--text)]">{t('flow.projects.backfillSummaryTitle')}</div>
          <div className="space-y-1.5 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3">
            {summaryLines.map((line) => (
              <div key={line.key} className="fs-2 leading-5 tabular-nums text-[var(--text)]">
                {line.text}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-end gap-1.5">
            {result.pending > 0 && (
              <Button
                variant="primary"
                size="sm"
                className="px-3"
                onClick={() => onGoPairing(result)}
              >
                {t('flow.projects.backfillGoPairing', { count: result.pending })}
              </Button>
            )}
            <Button size="sm" className="px-3" onClick={close}>
              {t('flow.projects.backfillDone')}
            </Button>
          </div>
        </div>
      )}
    </Modal>,
    document.body
  )
}
