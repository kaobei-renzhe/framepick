import { useEffect, useRef, useState } from 'react'
import { CircleHelp, Info, TriangleAlert } from 'lucide-react'
import type { AppDialogRequest } from '@shared/types'
import { useModalFocus } from '../hooks/useModalFocus'
import { useI18n } from '../hooks/useI18n'

const ICON_STYLE: Record<string, { Icon: typeof Info; color: string }> = {
  question: { Icon: CircleHelp, color: 'var(--accent-emphasis)' },
  warning: { Icon: TriangleAlert, color: 'var(--warn)' },
  error: { Icon: TriangleAlert, color: 'var(--danger)' },
  info: { Icon: Info, color: 'var(--accent-emphasis)' }
}

/**
 * 应用内确认弹窗：主进程通过 ui:dialog-request 发起，这里渲染并回传结果。
 * 用 CSS 变量取色，跟随当前界面风格；系统弹窗只在窗口不存在时兜底。
 */
export default function AppDialogHost() {
  const { t } = useI18n()
  const [queue, setQueue] = useState<AppDialogRequest[]>([])
  const [checked, setChecked] = useState(false)
  const confirmRef = useRef<HTMLButtonElement | null>(null)
  const current = queue[0]
  const modalRef = useModalFocus<HTMLDivElement>(Boolean(current))

  useEffect(() => {
    return window.api.onDialogRequest((request) => {
      setQueue((prev) => [...prev, request])
    })
  }, [])

  const reply = (confirmed: boolean): void => {
    if (!current) return
    window.api.replyDialog(current.id, { confirmed, checked })
    setQueue((prev) => prev.slice(1))
  }

  useEffect(() => {
    if (!current) return
    setChecked(Boolean(current.checkboxChecked))
    // 弹窗一出现就把焦点放到确认按钮，回车即可继续
    const timer = window.setTimeout(() => confirmRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [current])

  useEffect(() => {
    if (!current) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        reply(false)
        return
      }
      // 焦点在复选框上时把回车留给复选框自己
      if (event.key === 'Enter' && !(document.activeElement instanceof HTMLInputElement)) {
        event.preventDefault()
        reply(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!current) return null

  const { Icon, color } = ICON_STYLE[current.kind ?? 'question'] ?? ICON_STYLE.question

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-[var(--overlay)] "
      onClick={() => reply(Boolean(current.onlyConfirm))}
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] overflow-hidden outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3 px-4 pt-4 pb-3">
          <Icon size={18} color={color} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="fs-4 font-bold leading-5 text-[var(--text)]">{current.title}</div>
            {current.detail && (
              <div className="mt-1.5 fs-2 leading-5 text-[var(--muted)]">{current.detail}</div>
            )}
            {current.checkboxLabel && (
              <label className="mt-3 flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="mt-[2px] accent-[var(--accent)]"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />
                <span className="fs-2 leading-4 text-[var(--muted)]">{current.checkboxLabel}</span>
              </label>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--border)] bg-[var(--panel-2)]">
          {!current.onlyConfirm && (
            <button className="btn" onClick={() => reply(false)}>
              {current.cancelText ?? t('dialog.cancel')}
            </button>
          )}
          <button
            ref={confirmRef}
            className={`btn ${current.danger ? 'btn-danger-solid' : 'btn-primary'}`}
            onClick={() => reply(true)}
          >
            {current.confirmText ?? t('dialog.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
