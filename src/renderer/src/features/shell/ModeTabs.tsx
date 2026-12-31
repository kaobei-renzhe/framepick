import { Images, Send, SlidersHorizontal } from 'lucide-react'
import { isMac } from '../../lib/platform'
import type { ShellMode } from './useShellMode'

interface ModeTabsProps {
  mode: ShellMode
  onChange: (mode: ShellMode) => void
}

const MODES: Array<{ mode: ShellMode; label: string }> = [
  { mode: 'library', label: '图库' },
  { mode: 'cull', label: '挑片台' },
  { mode: 'deliver', label: '交付' }
]

function iconOf(mode: ShellMode) {
  if (mode === 'library') return <Images size={14} strokeWidth={1.75} />
  if (mode === 'cull') return <SlidersHorizontal size={14} strokeWidth={1.75} />
  return <Send size={14} strokeWidth={1.75} />
}

/** 顶栏三模式切换：纯灰阶，激活态用既有面板层次 + 粗体，不靠颜色区分 */
export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  return (
    <nav
      aria-label="主导航"
      className="flex items-center gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] p-0.5"
    >
      {MODES.map((entry) => {
        const active = entry.mode === mode
        return (
          <button
            key={entry.mode}
            type="button"
            data-mode={entry.mode}
            aria-current={active ? 'page' : undefined}
            className={`flex h-7 items-center gap-1.5 rounded-lg px-2.5 fs-2 transition-colors duration-150 motion-reduce:transition-none ${
              active
                ? 'bg-[var(--panel-3)] font-bold text-[var(--text)]'
                : 'text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--text)]'
            }`}
            onClick={() => onChange(entry.mode)}
          >
            {iconOf(entry.mode)}
            {entry.label}
          </button>
        )
      })}
    </nav>
  )
}

/** 标题栏右侧命令面板入口：按平台显示 ⌘K / Ctrl K */
export function CommandPaletteButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="btn btn-sm btn-ghost h-7 px-1.5"
      onClick={onOpen}
      title={isMac ? '命令面板（⌘K）' : '命令面板（Ctrl K）'}
      aria-label="打开命令面板"
    >
      <kbd className="rounded border border-[var(--border)] bg-[var(--panel-2)] px-1.5 py-0.5 fs-1 leading-none tabular-nums text-[var(--faint)]">
        {isMac ? '⌘K' : 'Ctrl K'}
      </kbd>
    </button>
  )
}
