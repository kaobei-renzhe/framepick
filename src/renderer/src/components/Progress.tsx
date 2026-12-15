import type { CSSProperties } from 'react'

const DEFAULT_TRACK = 'h-[4px] rounded-full bg-[var(--panel-3)] overflow-hidden'
const DEFAULT_BAR = 'h-full bg-[var(--accent)] transition-[width] duration-200'

interface ProgressProps {
  /** 0–100；越界/NaN 会被夹到 0–100 */
  value: number
  /** 读屏念出的名字，例如「导入进度」「语义搜图索引进度」 */
  label: string
  /** 追加到默认轨道上的类（例如 mt-2）——仅在没传 trackClassName 时生效 */
  className?: string
  /** 整串替换默认轨道样式（高度/底色/圆角不一样时用） */
  trackClassName?: string
  /** 整串替换默认填充条样式 */
  barClassName?: string
  /** 填充条额外内联样式（如按阈值变的背景色） */
  barStyle?: CSSProperties
}

/**
 * 统一进度条：外观沿用原来的 div 宽度条，额外带 progressbar 语义，
 * 读屏能读出「<label> 进度 xx%」（之前是纯装饰 div，读屏完全不知道进度）。
 */
export default function Progress({
  value,
  label,
  className,
  trackClassName,
  barClassName,
  barStyle
}: ProgressProps) {
  const percent = Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={trackClassName ?? `${DEFAULT_TRACK}${className ? ` ${className}` : ''}`}
    >
      <div
        className={barClassName ?? DEFAULT_BAR}
        style={{ width: `${percent}%`, ...barStyle }}
      />
    </div>
  )
}
