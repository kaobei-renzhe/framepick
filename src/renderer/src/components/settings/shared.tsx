import { useId, useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { useI18n } from '../../hooks/useI18n'

/** 页首一句用途：六页统一的三段式第一层 */
export function PanelIntro({ children }: { children: ReactNode }) {
  return <div className="fs-2 leading-[1.55] text-[var(--muted)]">{children}</div>
}

export function Section({
  title,
  hint,
  children
}: {
  title: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="fs-3">{title}</h3>
        {hint ? <span className="fs-1 text-[var(--faint)]">{hint}</span> : null}
      </div>
      {children}
    </section>
  )
}

export function Card({
  children,
  className,
  title
}: {
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5 ${
        className ?? ''
      }`}
      title={title}
    >
      {children}
    </div>
  )
}

const TONE_CLASS = {
  faint: 'text-[var(--faint)]',
  muted: 'text-[var(--muted)]',
  accent: 'text-[var(--accent-text)]',
  danger: 'text-[var(--danger-text)]',
  warn: 'text-[var(--warn)]',
  success: 'text-[var(--success)]'
} as const

export type NoteTone = keyof typeof TONE_CLASS

/** 说明文字统一 12px / 行高 1.55；不靠颜色单独表达状态 */
export function Note({
  children,
  tone = 'faint',
  className
}: {
  children: ReactNode
  tone?: NoteTone
  className?: string
}) {
  return (
    <div className={`fs-2 leading-[1.55] ${TONE_CLASS[tone]} ${className ?? ''}`}>{children}</div>
  )
}

/** 高级设置折叠：button[aria-expanded] 控区块，默认收起，键盘可达 */
export function Collapsible({
  title,
  defaultOpen = false,
  children
}: {
  title?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const regionId = useId()
  const { t } = useI18n()
  return (
    <div className="border-t border-[var(--border)] pt-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        className="flex h-8 w-full items-center gap-1.5 rounded-lg fs-2 text-[var(--faint)] transition-colors hover:text-[var(--text)]"
        onClick={() => setOpen((value) => !value)}
      >
        <ChevronRight
          size={14}
          className={`shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}
        />
        <span>{title ?? t('settings.advanced')}</span>
      </button>
      {open && (
        <div id={regionId} className="mt-2 space-y-3">
          {children}
        </div>
      )}
    </div>
  )
}
