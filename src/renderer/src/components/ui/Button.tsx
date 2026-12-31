import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'danger-solid'
export type ButtonSize = 'sm' | 'md' | 'lg'

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg'
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  ghost: 'btn-ghost',
  danger: 'btn-ghost btn-danger',
  'danger-solid': 'btn-danger-solid'
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 不传即既有基础按钮（次级）视觉；四种变体对应现有 .btn* 语义 */
  variant?: ButtonVariant
  /** 三档高度：sm 28 / md 32 / lg 38，不提供第四档 */
  size?: ButtonSize
  /** 文字前的图标 */
  icon?: ReactNode
}

/** 按钮原语：视觉沿用既有 .btn / .btn-sm / .btn-lg，焦点环走全局 --focus-ring */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size = 'md', icon, className, children, type = 'button', ...rest },
  ref
) {
  const classes = ['btn', SIZE_CLASS[size], variant ? VARIANT_CLASS[variant] : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {icon}
      {children}
    </button>
  )
})
