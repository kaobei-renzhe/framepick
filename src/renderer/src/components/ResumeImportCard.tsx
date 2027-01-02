import { History, Upload, X } from 'lucide-react'
import type { PendingImport } from '@shared/types'
import { folderName } from '../lib/format'
import { useI18n } from '../hooks/useI18n'

interface ResumeImportCardProps {
  pending: PendingImport
  onResume: () => void
  onDiscard: () => void
}

export default function ResumeImportCard({ pending, onResume, onDiscard }: ResumeImportCardProps) {
  const { t } = useI18n()
  const label =
    pending.paths.length > 1
      ? t('flow.import.resume.multiPaths', { name: folderName(pending.paths[0]), count: pending.paths.length })
      : folderName(pending.paths[0])

  return (
    <div className="absolute bottom-4 right-4 z-40 w-[344px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
      <div className="flex items-center gap-2">
        <History size={14} className="text-[var(--accent-emphasis)]" />
        <span className="fs-3 text-[var(--text)]">{t('flow.import.resume.title')}</span>
        <button
          className="btn btn-sm btn-ghost px-1.5 ml-auto"
          onClick={onDiscard}
          title={t('flow.import.resume.discardTitle')}
        >
          <X size={14} />
        </button>
      </div>

      <div className="mt-1.5 fs-2 text-[var(--text)] truncate" title={pending.paths.join('\n')}>
        {label}
      </div>
      <div className="mt-1 fs-2 text-[var(--faint)] tabular-nums">
        {pending.total > 0
          ? t('flow.import.resume.progress', { done: Math.min(pending.done, pending.total), total: pending.total })
          : t('flow.import.resume.scanning')}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <button className="btn btn-sm btn-primary px-3" onClick={onResume}>
          <Upload size={14} /> {t('flow.import.resume.resume')}
        </button>
        <button className="btn btn-sm btn-ghost px-2" onClick={onDiscard}>
          {t('flow.import.resume.discard')}
        </button>
      </div>

      <div className="mt-1.5 fs-1 text-[var(--faint)] leading-4">
        {t('flow.import.resume.note')}
      </div>
    </div>
  )
}
