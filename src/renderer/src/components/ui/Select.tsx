import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { initialActiveIndex, resolveSelectKey, type SelectOption } from './selectLogic'
import { useI18n } from '../../hooks/useI18n'

export type { SelectOption } from './selectLogic'

export interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  'aria-label'?: string
  id?: string
  disabled?: boolean
  title?: string
  /** 外层宽度 / 边距等布局类；触发按钮始终撑满外层 */
  className?: string
}

/** 自绘下拉：选中 / 悬停只用中性灰 token，键盘操作交给 selectLogic 状态机 */
export function Select({
  value,
  onChange,
  options,
  'aria-label': ariaLabel,
  id,
  disabled,
  title,
  className
}: SelectProps) {
  const { t } = useI18n()
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLLIElement | null>>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const current = options.find((option) => option.value === value) ?? null

  const openList = (index: number): void => {
    if (disabled) return
    setActiveIndex(index >= 0 ? index : initialActiveIndex(options, value))
    setOpen(true)
  }

  const closeList = (focusTrigger: boolean): void => {
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus()
  }

  const selectOption = (index: number): void => {
    const option = options[index]
    if (!option || option.disabled) return
    if (option.value !== value) onChange(option.value)
    closeList(true)
  }

  // 打开时把焦点落到高亮项；移动高亮时焦点跟随，读屏能直接念出当前项
  useEffect(() => {
    if (!open) return
    const node = optionRefs.current[activeIndex]
    if (node) node.focus({ preventScroll: true })
  }, [open, activeIndex])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const result = resolveSelectKey({ open: false, key: event.key, activeIndex, options, value })
    if (result.action === 'open') {
      event.preventDefault()
      openList(result.activeIndex)
    }
  }

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const result = resolveSelectKey({ open: true, key: event.key, activeIndex, options, value })
    if (result.action === 'move') {
      event.preventDefault()
      setActiveIndex(result.activeIndex)
      return
    }
    if (result.action === 'confirm') {
      event.preventDefault()
      selectOption(result.activeIndex)
      return
    }
    if (result.action === 'close') {
      if (event.key === 'Tab') {
        setOpen(false)
        return
      }
      event.preventDefault()
      // 先拦住 Esc，避免冒泡到外层弹层的全局 Esc 监听把整个设置弹窗一起关掉
      event.stopPropagation()
      closeList(true)
    }
  }

  return (
    <div ref={rootRef} className={`relative inline-block ${className ?? ''}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`input h-7 w-full fs-2 flex items-center justify-between gap-1 text-left ${
          disabled ? 'cursor-default opacity-50' : ''
        }`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        disabled={disabled}
        title={title}
        onClick={() => (open ? closeList(false) : openList(initialActiveIndex(options, value)))}
        onKeyDown={onTriggerKeyDown}
      >
        <span
          className={`min-w-0 flex-1 truncate ${current ? 'text-[var(--text)]' : 'text-[var(--faint)]'}`}
        >
          {current?.label ?? t('common.pleaseSelect')}
        </span>
        <ChevronDown size={14} className="shrink-0 text-[var(--faint)]" />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 z-30 mt-1 max-h-[220px] min-w-[120px] overflow-auto rounded-xl border border-[var(--border)] bg-[var(--panel-2)] p-1 shadow-[var(--shadow-2)]"
          onKeyDown={onListKeyDown}
        >
          {options.map((option, index) => {
            const selected = option.value === value
            const active = index === activeIndex
            return (
              <li
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node
                }}
                role="option"
                aria-selected={selected}
                aria-disabled={option.disabled ? true : undefined}
                tabIndex={-1}
                className={`flex h-7 items-center justify-between gap-2 rounded-lg px-2 fs-2 outline-none ${
                  option.disabled ? 'cursor-default opacity-40' : 'cursor-pointer'
                }`}
                style={{
                  background: selected
                    ? 'var(--select-selected)'
                    : active
                      ? 'var(--select-hover)'
                      : undefined,
                  color: selected ? 'var(--select-selected-text)' : 'var(--text)'
                }}
                onMouseEnter={() => {
                  if (!option.disabled) setActiveIndex(index)
                }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(index)}
              >
                <span className="truncate">{option.label}</span>
                {selected && <Check size={13} className="shrink-0" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
