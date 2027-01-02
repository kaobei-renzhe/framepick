import type { ReactNode } from 'react'
import { useI18n } from '../../hooks/useI18n'

export interface FieldProps {
  label: ReactNode
  description?: ReactNode
  /** 传入控件 id 时用 label 关联，点击标题可直接聚焦控件 */
  htmlFor?: string
  className?: string
  children: ReactNode
}

/** 单个表单项：标签 + 说明（12px / 行高 1.55）+ 控件 */
export function Field({ label, description, htmlFor, className, children }: FieldProps) {
  const title = htmlFor ? (
    <label htmlFor={htmlFor} className="block fs-2 text-[var(--text)]">
      {label}
    </label>
  ) : (
    <div className="fs-2 text-[var(--text)]">{label}</div>
  )
  return (
    <div className={`space-y-1.5 ${className ?? ''}`}>
      <div>
        {title}
        {description ? (
          <div className="mt-1 fs-2 leading-[1.55] text-[var(--faint)]">{description}</div>
        ) : null}
      </div>
      {children}
    </div>
  )
}

export interface FieldRowProps {
  title: ReactNode
  description?: ReactNode
  /** 右侧控件区；说明文字不会被控件挤压 */
  children?: ReactNode
  /** 多行控件用 start，单行选择器可用 center */
  align?: 'start' | 'center'
  className?: string
}

/** 左右布局的表单行：左侧标题 + 说明，右侧控件 */
export function FieldRow({
  title,
  description,
  children,
  align = 'start',
  className
}: FieldRowProps) {
  return (
    <div
      className={`flex gap-3 ${align === 'center' ? 'items-center' : 'items-start'} ${className ?? ''}`}
    >
      <div className="min-w-0 flex-1">
        <div className="fs-2 text-[var(--text)]">{title}</div>
        {description ? (
          <div className="mt-1 fs-2 leading-[1.55] text-[var(--faint)]">{description}</div>
        ) : null}
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  )
}

export interface SwitchRowProps {
  label: ReactNode
  description?: ReactNode
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  /** 开关自身悬停提示；不传时给通用开/关文案 */
  toggleTitle?: string
  /** sm 用于能力行等紧凑位置，md 与既有 38×21 开关一致 */
  size?: 'md' | 'sm'
  /** 开关下方附注（例如关闭时提示） */
  footer?: ReactNode
  className?: string
}

/** 开关行：沿用现有 button[aria-pressed] 开关写法，不换原生 checkbox */
export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  disabled,
  toggleTitle,
  size = 'md',
  footer,
  className
}: SwitchRowProps) {
  const { t } = useI18n()
  const track =
    size === 'sm'
      ? `relative mt-0.5 h-[19px] w-[34px] shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
        } ${disabled ? 'opacity-40' : ''}`
      : `relative mt-0.5 h-[21px] w-[38px] shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
        } ${disabled ? 'opacity-40' : ''}`
  const knob =
    size === 'sm'
      ? `absolute top-[2px] h-[15px] w-[15px] rounded-full bg-white transition-all ${
          checked ? 'left-[17px]' : 'left-[2px]'
        }`
      : `absolute top-[2px] h-[17px] w-[17px] rounded-full bg-white transition-all ${
          checked ? 'left-[19px]' : 'left-[2px]'
        }`
  return (
    <div className={`flex items-start gap-3 ${className ?? ''}`}>
      <div className="min-w-0 flex-1">
        <div className="fs-2 text-[var(--text)]">{label}</div>
        {description ? (
          <div className="mt-1 fs-2 leading-[1.55] text-[var(--faint)]">{description}</div>
        ) : null}
        {footer}
      </div>
      <button
        type="button"
        className={track}
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        disabled={disabled}
        title={toggleTitle ?? (checked ? t('common.toggleOff') : t('common.toggleOn'))}
      >
        <span className={knob} />
      </button>
    </div>
  )
}
