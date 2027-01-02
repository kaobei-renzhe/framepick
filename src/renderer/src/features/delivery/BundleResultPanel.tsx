import { Check, FolderOpen } from 'lucide-react'
import type { DeliveryBundleResult } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import { bundleScopeLine, verifyLine } from './view'

interface BundleResultPanelProps {
  result: DeliveryBundleResult
  onClose: () => void
}

export default function BundleResultPanel({ result, onClose }: BundleResultPanelProps) {
  const { t, locale } = useI18n()
  return (
    <div>
      <div className="flex items-start gap-2 rounded-2xl border border-[var(--success)]/40 bg-[var(--panel-2)] px-3 py-3">
        <Check size={16} className="mt-0.5 shrink-0 text-[var(--success)]" />
        <div className="min-w-0">
          <div className="fs-3 text-[var(--text)]">
            {t('flow.delivery.bundleDeliveredTitle', { count: result.count, size: formatBytes(result.bytes) })}
          </div>
          <div className="mt-1 break-all fs-1 leading-4 text-[var(--faint)]">{result.dir}</div>
        </div>
      </div>

      <div className="mt-2 space-y-1 fs-2 text-[var(--muted)]">
        <div>{bundleScopeLine(result, locale)}</div>
        <div>{t('flow.delivery.manifestNote')}</div>
        <div className="text-[var(--text)]">
          {result.deliveredAt !== null
            ? t('flow.delivery.deliveredState')
            : t('flow.delivery.undeliveredState')}
        </div>
        <div data-verify-line>{verifyLine(result, locale)}</div>
      </div>

      {result.failed.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5">
          <div className="fs-2 text-[var(--warn)]">
            {t('flow.delivery.failedBundleTitle', { count: result.failed.length })}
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

      <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-[var(--border)] pt-3">
        <button
          type="button"
          className="btn btn-sm px-2.5"
          onClick={() => void window.api.showInFolder(result.dir)}
        >
          <FolderOpen size={14} /> {t('flow.delivery.openFolder')}
        </button>
        <button type="button" className="btn btn-sm px-2.5" onClick={onClose}>
          {t('flow.delivery.done')}
        </button>
      </div>
    </div>
  )
}
