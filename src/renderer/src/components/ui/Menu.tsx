import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from './Button'
import {
  initialActiveIndex,
  resolveSelectKey,
  type SelectOption
} from './selectLogic'

export interface MenuItem {
  id: string
  label: ReactNode
  disabled?: boolean
  danger?: boolean
  onSelect: () => void
}

export interface MenuProps {
  /** 触发按钮内容；不传时只显示更多图标（此时必须给 aria-label） */
  label?: ReactNode
  'aria-label'?: string
  items: MenuItem[]
  align?: 'left' | 'right'
  className?: string
}

/** 弹出菜单：定位、外点关闭与键盘状态机与 Select 共用 selectLogic */
export function Menu({
  label,
  'aria-label': ariaLabel,
  items,
  align = 'right',
  className
}: MenuProps) {
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const options: SelectOption[] = items.map((item) => ({
    value: item.id,
    label: String(item.id),
    disabled: item.disabled
  }))

  const openMenu = (): void => {
    setActiveIndex(initialActiveIndex(options, ''))
    setOpen(true)
  }

  const closeMenu = (focusTrigger: boolean): void => {
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus()
  }

  const runItem = (index: number): void => {
    const item = items[index]
    if (!item || item.disabled) return
    closeMenu(true)
    item.onSelect()
  }

  useEffect(() => {
    if (!open) return
    const node = itemRefs.current[activeIndex]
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

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        openMenu()
      }
      return
    }
    const result = resolveSelectKey({ open: true, key: event.key, activeIndex, options, value: '' })
    if (result.action === 'move') {
      event.preventDefault()
      setActiveIndex(result.activeIndex)
      return
    }
    if (result.action === 'confirm') {
      event.preventDefault()
      runItem(result.activeIndex)
      return
    }
    if (result.action === 'close') {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
      }
      closeMenu(event.key === 'Escape')
    }
  }

  return (
    <div
      ref={rootRef}
      className={`relative inline-block ${className ?? ''}`}
      onKeyDown={onKeyDown}
    >
      <Button
        ref={triggerRef}
        size="sm"
        variant="ghost"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? closeMenu(false) : openMenu())}
      >
        {label ?? <MoreHorizontal size={14} />}
      </Button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          className={`absolute z-30 mt-1 min-w-[160px] rounded-xl border border-[var(--border)] bg-[var(--panel-2)] p-1 shadow-[var(--shadow-2)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item, index) => {
            const active = index === activeIndex
            return (
              <button
                key={item.id}
                ref={(node) => {
                  itemRefs.current[index] = node
                }}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={`menu-item ${item.danger ? 'menu-item-danger' : ''}`}
                style={active && !item.disabled ? { background: 'var(--select-hover)' } : undefined}
                onMouseEnter={() => {
                  if (!item.disabled) setActiveIndex(index)
                }}
                onClick={() => runItem(index)}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
