import { useEffect, useState } from 'react'
import type { UpdateStatus } from '@shared/types'
import { useI18n } from '../../hooks/useI18n'

const pillClass =
  'inline-flex h-6 max-w-[240px] items-center truncate rounded-full border border-[var(--border)] bg-[var(--panel-2)] px-2.5 fs-1 text-[var(--muted)]'

export default function UpdatePill() {
  const { t } = useI18n()
  const [enabled, setEnabled] = useState(false)
  const [status, setStatus] = useState<UpdateStatus>({ state: 'idle' })

  useEffect(() => {
    let alive = true
    void window.api
      .updateEnabled()
      .then((value) => {
        if (alive) setEnabled(value === true)
      })
      .catch(() => {
        if (alive) setEnabled(false)
      })
    void window.api
      .updateStatus()
      .then((value) => {
        if (alive) setStatus(value)
      })
      .catch(() => undefined)
    const off = window.api.onUpdateStatus(setStatus)
    return () => {
      alive = false
      off()
    }
  }, [])

  if (enabled !== true) return null

  if (status.state === 'available') {
    return (
      <span data-update-pill="available" role="status" aria-live="polite" className={pillClass}>
        {status.version
          ? t('shell.update.availableVersion', { version: status.version })
          : t('shell.update.available')}
      </span>
    )
  }

  if (status.state === 'downloading') {
    return (
      <span data-update-pill="downloading" role="status" aria-live="polite" className={pillClass}>
        {t('shell.update.downloading', { percent: status.percent ?? 0 })}
      </span>
    )
  }

  if (status.state === 'downloaded') {
    return (
      <button
        type="button"
        data-update-pill="downloaded"
        title={t('shell.update.restartHint')}
        className={`${pillClass} text-[var(--text)] hover:border-[var(--border-strong)]`}
        onClick={() => void window.api.updateInstall()}
      >
        {status.version
          ? t('shell.update.downloadedVersion', { version: status.version })
          : t('shell.update.downloaded')}
      </button>
    )
  }

  return null
}
