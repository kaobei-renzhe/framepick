import { AlertTriangle, CheckCircle2, Pause, Play, Upload, X } from 'lucide-react'
import type { ImportProgress, ImportResult } from '@shared/types'
import { useI18n } from '../hooks/useI18n'
import Progress from './Progress'

interface ImportStatusCardProps {
  progress: ImportProgress | null
  running: boolean
  result: ImportResult | null
  /** 进度来源：刷新图库与恢复备份不渲染暂停/取消 */
  mode?: 'import' | 'sync' | 'restore'
  onPause: () => void
  onResume: () => void
  onCancel: () => void
  onDismiss: () => void
  onRetryErrors: () => void
  onViewErrors: () => void
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl bg-[var(--panel-2)] border border-[var(--border)] px-2 py-1.5">
      <div className="fs-1 text-[var(--faint)]">{label}</div>
      <div className={`fs-4 tabular-nums ${tone ?? 'text-[var(--text)]'}`}>{value}</div>
    </div>
  )
}

export default function ImportStatusCard({
  progress,
  running,
  result,
  mode = 'import',
  onPause,
  onResume,
  onCancel,
  onDismiss,
  onRetryErrors,
  onViewErrors
}: ImportStatusCardProps) {
  const { t } = useI18n()
  if (!running && !result) return null

  if (running) {
    const total = progress?.total ?? 0
    const done = progress?.done ?? 0
    const scanning = !progress || progress.phase === 'scanning'
    const percent = total > 0 ? Math.round((done / total) * 100) : 0
    const isImport = mode === 'import'
    const title =
      isImport && progress?.paused
        ? t('flow.import.status.pausedTitle')
        : mode === 'restore'
          ? t('flow.import.status.restoreTitle')
          : mode === 'sync'
            ? scanning
              ? t('flow.import.status.scanningTitle')
              : t('flow.import.status.syncTitle')
            : scanning
              ? t('flow.import.status.scanningTitle')
              : t('flow.import.status.importTitle')

    return (
      <div className="absolute bottom-4 right-4 z-40 w-[360px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
        <div className="flex items-center gap-2 fs-2">
          <Upload size={14} className="text-[var(--accent-emphasis)]" />
          <span className="text-[var(--text)]">{title}</span>
          <span className="ml-auto tabular-nums text-[var(--muted)]">
            {scanning ? t('flow.import.status.fileCount', { count: progress?.total ?? 0 }) : `${done}/${total}`}
          </span>
        </div>

        <Progress
          value={percent}
          label={mode === 'restore' ? t('flow.import.progress.restore') : mode === 'sync' ? t('flow.import.progress.sync') : t('flow.import.progress.import')}
          className="mt-2"
        />

        {!scanning && (
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <Stat label={t('flow.import.stat.added')} value={progress?.added ?? 0} tone="text-[var(--success)]" />
            <Stat label={t('flow.import.stat.skipped')} value={progress?.skipped ?? 0} />
            <Stat label={t('flow.import.stat.failed')} value={progress?.failed ?? 0} tone="text-[var(--danger-text)]" />
          </div>
        )}

        <div className="mt-2 fs-2 text-[var(--muted)] truncate" title={progress?.current ?? ''}>
          {progress?.current || t('flow.import.status.preparing')}
        </div>

        {!scanning && (
          <div className="mt-1 fs-2 text-[var(--faint)] tabular-nums">
            {t('flow.import.status.remainingFiles', { count: progress?.remaining ?? 0 })}
          </div>
        )}

        {isImport && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              className="btn btn-sm px-2"
              onClick={progress?.paused ? onResume : onPause}
            >
              {progress?.paused ? <Play size={14} /> : <Pause size={14} />}
              {progress?.paused ? t('flow.import.status.resume') : t('flow.import.status.pause')}
            </button>
            <button className="btn btn-sm btn-ghost btn-danger px-2" onClick={onCancel}>
              {t('flow.import.status.cancelImport')}
            </button>
            <span className="ml-auto fs-1 text-[var(--faint)]">{t('flow.import.status.backgroundNote')}</span>
          </div>
        )}
      </div>
    )
  }

  const summary = result as ImportResult
  return (
    <div className="absolute bottom-4 right-4 z-40 w-[380px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
      <div className="flex items-center gap-2">
        {summary.cancelled ? (
          <AlertTriangle size={14} className="text-amber-300" />
        ) : (
          <CheckCircle2 size={14} className="text-[var(--success)]" />
        )}
        <span className="fs-3 text-[var(--text)]">
          {summary.cancelled
            ? t('flow.import.status.cancelledTitle')
            : mode === 'sync'
              ? t('flow.import.status.syncDone')
              : mode === 'restore'
                ? t('flow.import.status.restoreDone')
                : t('flow.import.status.importDone')}
        </span>
        <button className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onDismiss} title={t('flow.import.close')}>
          <X size={14} />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
        <Stat label={t('flow.import.stat.importedOk')} value={summary.added} tone="text-[var(--success)]" />
        <Stat label={t('flow.import.stat.skipped')} value={summary.skipped} />
        <Stat label={t('flow.import.stat.failed')} value={summary.failed} tone="text-[var(--danger-text)]" />
        <Stat label={t('flow.import.stat.relinked')} value={summary.relinked} />
      </div>

      <div className="mt-2 fs-2 text-[var(--faint)]">
        {t('flow.import.summary.scanned', { count: summary.scanned })}
        {summary.roots.length === 1 ? t('flow.import.summary.switchedFolder') : ''}
      </div>

      {summary.errors.length > 0 && (
        <div className="mt-2 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2 py-1.5">
          <div className="fs-1 text-[var(--danger-text)] mb-1">
            {t('flow.import.summary.errorsTitle')}
          </div>
          <div className="max-h-[92px] overflow-y-auto space-y-0.5">
            {summary.errors.map((error) => (
              <div key={error.path} className="fs-1 text-[var(--danger-text)] truncate select-text">
                {error.name} · {error.message}
              </div>
            ))}
          </div>
          {summary.failed > summary.errors.length && (
            <div className="fs-1 text-[var(--faint)] mt-0.5">
              {t('flow.import.summary.moreErrors', { count: summary.failed - summary.errors.length })}
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-1.5">
            <button className="btn btn-sm px-2" onClick={onRetryErrors}>
              {t('flow.import.summary.retryFailed', { count: summary.failed })}
            </button>
            <button className="btn btn-sm btn-ghost px-2" onClick={onViewErrors}>
              {t('flow.import.summary.viewFailed', { count: summary.failed })}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
