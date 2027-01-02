import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { useI18n } from '../hooks/useI18n'

export interface ContextMenuEntry {
  id: string
  label: string
  icon?: ReactNode
  /** 右侧的淡色说明，例如「3 张」 */
  hint?: string
  /** 分隔线，其余字段忽略 */
  separator?: boolean
  disabled?: boolean
  danger?: boolean
  checked?: boolean
  onSelect?: () => void
  /** 有子项时右侧出现箭头，悬停 / 聚焦展开 */
  children?: ContextMenuEntry[]
}

interface ContextMenuProps {
  x: number
  y: number
  items: ContextMenuEntry[]
  onClose: () => void
}

interface SubmenuState {
  id: string
  flip: boolean
}

/** 当前这一层菜单里可聚焦的项（跳过禁用与分隔线，不跨进子菜单） */
function levelItems(menu: Element): HTMLElement[] {
  return Array.from(menu.children)
    .map((child) => child.querySelector<HTMLElement>(':scope > [data-menu-item]'))
    .filter((el): el is HTMLElement => Boolean(el) && !(el as HTMLButtonElement).disabled)
}

/**
 * 图库与灯箱共用的单例右键菜单。
 * 位置按鼠标坐标贴边翻转，外点 / Esc / 右键空白都能关闭；同一时间只渲染一份。
 */
export default function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const { t } = useI18n()
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })
  const [sub, setSub] = useState<SubmenuState | null>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  /** 从子菜单按 ← 回到父项时，别让父项的 onFocus 立刻把子菜单又弹开 */
  const suppressFocusRef = useRef<string | null>(null)
  const focusSubRef = useRef(false)

  // 关闭时把焦点还给打开前的元素（右键前聚焦的卡片）
  useEffect(() => {
    restoreRef.current = document.activeElement as HTMLElement | null
    return () => {
      const previous = restoreRef.current
      restoreRef.current = null
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  // 先按鼠标位置渲染一帧，量出真实尺寸后再贴边收回来，避免闪一下
  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setPos({
      x: Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))
    })
  }, [x, y, items])

  useEffect(() => {
    setSub(null)
  }, [x, y])

  // 打开时焦点落到第一项，键盘用户不用先 Tab 才进得来
  useEffect(() => {
    const first = menuRef.current?.querySelector<HTMLElement>('[data-menu-item]:not(:disabled)')
    first?.focus({ preventScroll: true })
  }, [])

  // 用 → 打开子菜单后把焦点送进第一项
  useEffect(() => {
    if (!sub || !focusSubRef.current) return
    focusSubRef.current = false
    const submenu = menuRef.current?.querySelector<HTMLElement>('[data-submenu="true"]')
    submenu
      ?.querySelector<HTMLElement>('[data-menu-item]:not(:disabled)')
      ?.focus({ preventScroll: true })
  }, [sub])

  useEffect(() => {
    // 用捕获阶段：灯箱的 Esc 先跑（可能已经 preventDefault），这里再决定关菜单
    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const openSub = (entry: ContextMenuEntry): void => {
    if (!entry.children?.length) return
    const rect = menuRef.current?.getBoundingClientRect()
    const flip = rect ? rect.right + 220 > window.innerWidth - 8 : false
    setSub({ id: entry.id, flip })
  }

  const onItemKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    entry: ContextMenuEntry,
    hasChildren: boolean
  ): void => {
    const current = event.currentTarget
    const menu = current.closest<HTMLElement>('[role="menu"]')
    if (!menu) return
    const list = levelItems(menu)
    const index = list.indexOf(current)

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!list.length) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      list[(index + step + list.length) % list.length]?.focus()
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const target = event.key === 'Home' ? list[0] : list[list.length - 1]
      target?.focus()
      return
    }
    if (event.key === 'ArrowRight' && hasChildren) {
      event.preventDefault()
      if (sub?.id === entry.id) {
        // 子菜单已经展开：直接把焦点送进去
        const submenu = menu.querySelector<HTMLElement>('[data-submenu="true"]')
        submenu?.querySelector<HTMLElement>('[data-menu-item]:not(:disabled)')?.focus()
      } else {
        focusSubRef.current = true
        openSub(entry)
      }
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      const submenu = current.closest<HTMLElement>('[data-submenu="true"]')
      if (!submenu) {
        onClose()
        return
      }
      const parentId = submenu.dataset.parentId ?? ''
      suppressFocusRef.current = parentId
      setSub(null)
      const parent = menuRef.current?.querySelector<HTMLElement>(`[data-menu-id="${parentId}"]`)
      parent?.focus({ preventScroll: true })
    }
  }

  const onItemFocus = (entry: ContextMenuEntry, hasChildren: boolean): void => {
    if (!hasChildren) return
    if (suppressFocusRef.current === entry.id) {
      suppressFocusRef.current = null
      return
    }
    openSub(entry)
  }

  const renderEntry = (entry: ContextMenuEntry): ReactNode => {
    if (entry.separator) {
      return <div key={entry.id} role="separator" className="my-1 h-px bg-[var(--border)]" />
    }
    const hasChildren = Boolean(entry.children?.length)
    const active = sub?.id === entry.id
    return (
      <div key={entry.id} className="relative" role="none">
        <button
          type="button"
          role="menuitem"
          data-menu-item="true"
          data-menu-id={entry.id}
          aria-haspopup={hasChildren ? 'menu' : undefined}
          aria-expanded={hasChildren ? active : undefined}
          className={`menu-item ${entry.disabled ? 'cursor-default' : ''} ${
            entry.danger ? 'menu-item-danger' : ''
          } ${active ? 'bg-[var(--panel-3)]' : ''}`}
          disabled={entry.disabled}
          onMouseEnter={() => openSub(entry)}
          onFocus={() => onItemFocus(entry, hasChildren)}
          onKeyDown={(event) => onItemKeyDown(event, entry, hasChildren)}
          onClick={() => {
            if (entry.disabled) return
            if (hasChildren) {
              openSub(entry)
              return
            }
            entry.onSelect?.()
            onClose()
          }}
        >
          <span className="grid w-[14px] shrink-0 place-items-center text-[var(--muted)]">
            {entry.checked ? <Check size={14} /> : entry.icon}
          </span>
          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          {entry.hint && (
            <span className="shrink-0 fs-1 text-[var(--faint)]">{entry.hint}</span>
          )}
          {hasChildren && <ChevronRight size={14} className="shrink-0 text-[var(--faint)]" />}
        </button>

        {hasChildren && active && (
          <div
            role="menu"
            data-submenu="true"
            data-parent-id={entry.id}
            className={`absolute top-[-5px] z-10 min-w-[168px] max-w-[260px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)] ${
              sub?.flip ? 'right-full mr-1' : 'left-full ml-1'
            }`}
            style={{ maxHeight: '60vh', overflowY: 'auto' }}
            onMouseLeave={() => setSub(null)}
          >
            {entry.children?.map(renderEntry)}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-[80]"
      onPointerDown={onClose}
      onContextMenu={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div
        ref={menuRef}
        role="menu"
        aria-label={t('shell.contextMenu.aria')}
        data-context-menu="true"
        className="absolute min-w-[190px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]"
        style={{ left: pos.x, top: pos.y }}
        onPointerDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
      >
        {items.map(renderEntry)}
      </div>
    </div>
  )
}
