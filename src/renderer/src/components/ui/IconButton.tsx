import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { ButtonSize } from './Button'

/** 方形尺寸与 Button 同三档：28 / 32 / 38 */
const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'btn-sm h-7 w-7 px-0',
  md: 'h-8 w-8 px-0',
  lg: 'btn-lg h-[38px] w-[38px] px-0'
}

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** 图标按钮没有可见文字，必须给读屏名称 */
  'aria-label': string
  size?: ButtonSize
  children: ReactNode
}

/** 图标按钮原语：ghost 风格，三段方形尺寸与 Button 对齐 */
export function IconButton({
  size = 'md',
  className,
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const classes = ['btn', 'btn-ghost', SIZE_CLASS[size], className ?? ''].filter(Boolean).join(' ')
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  )
}
