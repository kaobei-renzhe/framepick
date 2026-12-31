import { Loader2 } from 'lucide-react'
import type { PickExportFormat, PickExportProgress } from '@shared/types'
import Progress from '../../components/Progress'
import { PICKBOOK_UI_COPY } from './copy'
import { exportPercent, progressText } from './view'

interface ExportRunPanelProps {
  format: PickExportFormat
  progress: PickExportProgress | null
  cancelling: boolean
  onCancel: () => void
}

export default function ExportRunPanel({
  format,
  progress,
  cancelling,
  onCancel
}: ExportRunPanelProps) {
  const label = format === 'html' ? PICKBOOK_UI_COPY.progressHtml : progressText(progress)
  const count = progress
    ? `${progress.done}/${progress.total}`
    : PICKBOOK_UI_COPY.progressPreparing
  return (
    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
      <div className="flex items-center justify-between fs-2 text-[var(--muted)]">
        <span className="flex items-center gap-1.5">
          <Loader2 size={14} className="animate-spin" />
          {label}
        </span>
        <span className="tabular-nums">{count}</span>
      </div>
      <Progress
        value={exportPercent(progress)}
        label={
          format === 'pdf'
            ? PICKBOOK_UI_COPY.progressLabelPdf
            : PICKBOOK_UI_COPY.progressLabelHtml
        }
        className="mt-2"
      />
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="truncate fs-1 text-[var(--faint)]">
          {progress?.current || PICKBOOK_UI_COPY.progressPreparing}
        </span>
        {format === 'pdf' && (
          <button
            type="button"
            className="btn btn-sm btn-ghost px-2 shrink-0"
            disabled={cancelling}
            onClick={onCancel}
          >
            {cancelling ? PICKBOOK_UI_COPY.cancelling : PICKBOOK_UI_COPY.cancel}
          </button>
        )}
      </div>
    </div>
  )
}
