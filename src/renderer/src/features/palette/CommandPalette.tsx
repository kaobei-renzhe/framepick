import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { useModalFocus } from '../../hooks/useModalFocus'
import { useI18n } from '../../hooks/useI18n'
import {
  PALETTE_GROUP_LABEL_KEY,
  buildPaletteItems,
  filterPaletteItems,
  type PaletteBaseContext,
  type PaletteItem
} from './paletteItems'

interface CommandPaletteProps {
  context: PaletteBaseContext
  onClose: () => void
}

function nextEnabled(items: PaletteItem[], from: number, delta: number): number {
  const length = items.length
  if (!length) return -1
  for (let step = 1; step <= length; step++) {
    const index = (((from + delta * step) % length) + length) % length
    if (!items[index]?.disabled) return index
  }
  return from
}

export default function CommandPalette({ context, onClose }: CommandPaletteProps) {
  const { t, locale } = useI18n()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const focusRef = useModalFocus<HTMLDivElement>()
  const inputRef = useRef<HTMLInputElement>(null)
  const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null)
  const modalRef = useCallback(
    (node: HTMLDivElement | null): void => {
      focusRef(node)
      setPanelNode(node)
    },
    [focusRef]
  )
  const listId = useId()

  const items = useMemo(
    () => buildPaletteItems({ ...context, query, locale }),
    [context, query, locale]
  )
  const visible = useMemo(() => filterPaletteItems(items, query), [items, query])

  // useModalFocus 先把焦点放到面板；等面板挂上后再把焦点移进输入框，打开即可输入
  useEffect(() => {
    if (panelNode) inputRef.current?.focus()
  }, [panelNode])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const runItem = (item: PaletteItem): void => {
    if (item.disabled) return
    void window.api.metricsEvent('palette:run').catch(() => undefined)
    onClose()
    item.run()
  }

  const move = (delta: number): void => {
    if (!visible.length) return
    setActiveIndex((current) => nextEnabled(visible, current, delta))
  }

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const item = visible[activeIndex]
      if (item) runItem(item)
    }
  }

  const activeItem = visible[activeIndex]
  const groups: Array<{ group: PaletteItem['group']; entries: Array<{ item: PaletteItem; index: number }> }> = []
  visible.forEach((item, index) => {
    const last = groups[groups.length - 1]
    if (last && last.group === item.group) last.entries.push({ item, index })
    else groups.push({ group: item.group, entries: [{ item, index }] })
  })

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-[var(--overlay)] px-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('shell.palette.title')}
        data-command-palette
        tabIndex={-1}
        className="h-fit w-[560px] max-w-[92vw] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] p-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]"
            />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeItem ? `palette-item-${activeItem.id}` : undefined}
              className="input input-search h-9 w-full fs-3"
              placeholder={t('shell.palette.placeholder')}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onInputKeyDown}
            />
          </div>
          <kbd className="shrink-0 rounded border border-[var(--border)] bg-[var(--panel-2)] px-1.5 py-0.5 fs-1 text-[var(--faint)]">
            Esc
          </kbd>
        </div>

        <div id={listId} role="listbox" aria-label={t('shell.palette.listAria')} className="max-h-[52vh] overflow-y-auto py-1">
          {visible.length === 0 ? (
            <div className="px-3 py-8 text-center fs-2 text-[var(--faint)]">{t('shell.palette.empty')}</div>
          ) : (
            groups.map((section) => (
              <div key={section.group}>
                <div className="px-3 pb-1 pt-2 fs-1 text-[var(--faint)]">
                  {t(PALETTE_GROUP_LABEL_KEY[section.group])}
                </div>
                {section.entries.map(({ item, index }) => {
                  const selected = index === activeIndex
                  return (
                    <button
                      key={item.id}
                      id={`palette-item-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={item.disabled}
                      tabIndex={-1}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left fs-3 transition-colors duration-150 motion-reduce:transition-none ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--text)]'
                      }`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runItem(item)}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.title}</span>
                      {item.shortcut && (
                        <kbd className="shrink-0 rounded border border-[var(--border)] bg-[var(--panel-2)] px-1.5 fs-1 tabular-nums text-[var(--faint)]">
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[var(--border)] px-3 py-2 fs-1 text-[var(--faint)]">
          {t('shell.palette.footer')}
        </div>
      </div>
    </div>
  )
}
