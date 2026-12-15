import type { KeyboardEvent, ReactNode, Ref } from 'react'
import { Search } from 'lucide-react'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  /** 读屏念出的名称（placeholder 不能代替可访问名称） */
  ariaLabel: string
  placeholder?: string
  /** 外层容器附加类（例如 flex-1 max-w-[420px]） */
  className?: string
  /** 输入框附加类（高度、字号、右内边距等） */
  inputClassName?: string
  inputRef?: Ref<HTMLInputElement>
  /** 右侧操作按钮（例如清空 / 语义搜图开关） */
  rightSlot?: ReactNode
  dataSearchInput?: boolean
  autoFocus?: boolean
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
}

/** 全应用统一搜索框：14px 图标 + 32px 左内边距，高度继承 .input 或由调用点覆盖 */
export default function SearchInput({
  value,
  onChange,
  ariaLabel,
  placeholder,
  className,
  inputClassName,
  inputRef,
  rightSlot,
  dataSearchInput,
  autoFocus,
  onKeyDown
}: SearchInputProps) {
  return (
    <div className={`relative ${className ?? ''}`}>
      <Search
        size={14}
        strokeWidth={1.75}
        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)] pointer-events-none"
      />
      <input
        ref={inputRef}
        className={`input w-full input-search ${inputClassName ?? ''}`}
        data-search-input={dataSearchInput ? '' : undefined}
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {rightSlot}
    </div>
  )
}
