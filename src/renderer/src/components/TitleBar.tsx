import { useState } from 'react'
import { EDIT_COMMANDS, MENU_SECTIONS, type MenuSectionId } from '@shared/menu'
import { useI18n } from '../hooks/useI18n'

interface Props {
  libraryName: string
  onMenuAction: (id: string) => void
  onSwitch: () => void
}

const drag = { WebkitAppRegion: 'drag' } as React.CSSProperties
const noDrag = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

/** 36px 自定义标题栏：Windows 文件/设置两菜单 + 齿轮；mac 红绿灯死区 + 图库名 + 齿轮 */
export default function TitleBar({ libraryName, onMenuAction, onSwitch }: Props) {
  const { t } = useI18n()
  const isMac = window.env?.platform === 'darwin'
  const [open, setOpen] = useState<MenuSectionId | null>(null)

  const run = (id: string): void => {
    setOpen(null)
    if (id === 'app.quit') {
      window.close()
      return
    }
    const command = EDIT_COMMANDS[id]
    if (command) {
      const target = document.activeElement as HTMLElement | null
      const typing =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing) {
        document.execCommand(command)
        return
      }
      onMenuAction(id)
      return
    }
    onMenuAction(id)
  }

  const section = (id: MenuSectionId) => MENU_SECTIONS.find((entry) => entry.id === id)

  const dropdown = (id: MenuSectionId) => {
    const data = section(id)
    if (!data || open !== id) return null
    return (
      <>
        <div className="fixed inset-0 z-40" onClick={() => setOpen(null)} />
        <div className="absolute left-0 top-[34px] z-50 w-[230px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]" role="menu">
          {data.items.map((entry, index) =>
            entry === '---' ? (
              <div key={`sep-${index}`} className="my-1 h-px bg-[var(--border)]" />
            ) : (
              <button
                key={entry.id}
                role="menuitem"
                className="menu-item"
                onClick={() => run(entry.id)}
              >
                <span>{t(entry.labelKey)}</span>
                {entry.accelerator && (
                  <span className="ml-auto fs-1 tabular-nums text-[var(--faint)]">
                    {entry.accelerator.replace('CmdOrCtrl', isMac ? '⌘' : 'Ctrl')}
                  </span>
                )}
              </button>
            )
          )}
        </div>
      </>
    )
  }

  return (
    <div
      className="relative z-40 flex h-9 shrink-0 select-none items-center bg-[var(--chrome)]"
      style={drag}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(null)
      }}
    >
      {isMac && <div className="w-[78px] shrink-0" />}

      <div className="flex items-center gap-2 pl-4" style={noDrag}>
        <span className="fs-3 font-bold tracking-[0.06em] text-[var(--text)]">{t('app.name')}</span>
        {isMac && (
          <>
            <span className="h-3 w-px bg-[var(--border)]" />
            <button
              className="max-w-[260px] truncate fs-2 text-[var(--faint)] hover:text-[var(--text)]"
              onClick={onSwitch}
              title={t('shell.library.switch')}
            >
              {libraryName}
            </button>
          </>
        )}
      </div>

      {!isMac && (
        <div className="ml-3 flex items-center gap-0.5" style={noDrag}>
          {MENU_SECTIONS.map((entry) => (
            <div key={entry.id} className="relative">
              <button
                className={`h-7 rounded-lg px-2.5 fs-3 ${
                  open === entry.id
                    ? 'bg-[var(--panel-2)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--text)]'
                }`}
                onClick={() => setOpen((value) => (value === entry.id ? null : entry.id))}
                aria-haspopup="menu"
                aria-expanded={open === entry.id}
              >
                {t(entry.labelKey)}
              </button>
              {dropdown(entry.id)}
            </div>
          ))}
        </div>
      )}

      <div className="flex-1" />

      {/* Windows 原生三键 overlay 的 148px 禁区；mac 不渲染 */}
      {!isMac && <div className="w-[148px] shrink-0" />}
    </div>
  )
}
