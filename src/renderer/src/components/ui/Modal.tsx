import { useEffect, useId, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useModalFocus } from '../../hooks/useModalFocus'
import { useI18n } from '../../hooks/useI18n'
import { IconButton } from './IconButton'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** 面板宽度等附加类 */
  className?: string
  showClose?: boolean
}

/** 弹层壳：role=dialog + aria-modal + useModalFocus 焦点循环与归还 + Esc / 遮罩关闭 */
export function Modal({ open, onClose, title, children, className, showClose = true }: ModalProps) {
  const { t } = useI18n()
  const modalRef = useModalFocus<HTMLDivElement>(open)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)]"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`max-h-[86vh] w-[520px] max-w-[92vw] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none ${
          className ?? ''
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[48px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4">
          <span id={titleId} className="fs-4 font-bold">
            {title}
          </span>
          {showClose && (
            <IconButton aria-label={t('common.close')} size="sm" className="ml-auto" onClick={onClose}>
              <X size={16} />
            </IconButton>
          )}
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}
