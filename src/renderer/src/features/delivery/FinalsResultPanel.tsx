import { Check } from 'lucide-react'
import type { FinalsExportResult } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { DELIVERY_COPY } from './copy'
import { finalsFileDims, verifyLine } from './view'

interface FinalsResultPanelProps {
  result: FinalsExportResult
}

export default function FinalsResultPanel({ result }: FinalsResultPanelProps) {
  const files = result.files ?? []
  const visibleFiles = files.slice(0, 8)
  return (
    <div>
      <div className="flex items-start gap-2 rounded-2xl border border-[var(--success)]/40 bg-[var(--panel-2)] px-3 py-3">
        <Check size={16} className="mt-0.5 shrink-0 text-[var(--success)]" />
        <div className="min-w-0">
          <div className="fs-3 text-[var(--text)]">
            {result.count > 0
              ? DELIVERY_COPY.exportedTitle(result.count, formatBytes(result.bytes))
              : DELIVERY_COPY.noNewFiles}
            {result.renamed > 0 && DELIVERY_COPY.renamedSuffix(result.renamed)}
            {result.skipped > 0 && DELIVERY_COPY.skippedSuffix(result.skipped)}
          </div>
          <div className="mt-1 break-all fs-1 leading-4 text-[var(--faint)]">{result.dir}</div>
        </div>
      </div>

      <div className="mt-2 fs-2 text-[var(--muted)]" data-verify-line>
        {verifyLine(result)}
      </div>

      {files.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
          <div className="fs-2 text-[var(--text)]">
            {DELIVERY_COPY.fileDetailsTitle(files.length)}
          </div>
          <div className="mt-1 space-y-0.5">
            {visibleFiles.map((file) => (
              <div key={`${file.id}-${file.file}`} className="truncate fs-1 text-[var(--faint)]">
                {file.file} · {formatBytes(file.bytes)} · {finalsFileDims(file)}
              </div>
            ))}
            {files.length > visibleFiles.length && (
              <div className="fs-1 text-[var(--faint)]">
                {DELIVERY_COPY.moreFiles(files.length - visibleFiles.length)}
              </div>
            )}
          </div>
        </div>
      )}

      {result.failed.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5">
          <div className="fs-2 text-[var(--warn)]">
            {DELIVERY_COPY.failedTitle(result.failed.length)}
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
    </div>
  )
}
