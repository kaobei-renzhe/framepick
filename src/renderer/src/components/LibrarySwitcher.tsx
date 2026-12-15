import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeftRight,
  FolderOpen,
  Loader2,
  Plus,
  X
} from 'lucide-react'
import type { LibrarySummary } from '@shared/types'
import { formatRelative, samePath } from '../lib/format'
import { useModalFocus } from '../hooks/useModalFocus'
import SearchInput from './SearchInput'
import { explainError } from '../lib/errorHint'

interface LibrarySwitcherProps {
  current: string
  onClose: () => void
  onSwitched: (dir: string) => void
}


export default function LibrarySwitcher({ current, onClose, onSwitched }: LibrarySwitcherProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [libraries, setLibraries] = useState<LibrarySummary[] | null>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (): Promise<void> => {
    try {
      setLibraries(await window.api.listLibraries())
    } catch (err) {
      setLibraries([])
      setError(explainError(err))
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    const list = libraries ?? []
    if (!text) return list
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(text) || item.path.toLowerCase().includes(text)
    )
  }, [libraries, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query, libraries])

  const openEntry = useCallback(
    async (entry: LibrarySummary): Promise<void> => {
      if (entry.status !== 'ok' || busy) return
      if (samePath(entry.path, current)) {
        onClose()
        return
      }
      setBusy(entry.id)
      setError(null)
      try {
        const dir = await window.api.openLibrary(entry.path)
        onSwitched(dir)
      } catch (err) {
        setError(explainError(err))
      } finally {
        setBusy(null)
      }
    },
    [busy, current, onClose, onSwitched]
  )

  const openOther = async (): Promise<void> => {
    const dir = await window.api.pickLibraryDir()
    if (!dir) return
    setBusy('open')
    setError(null)
    try {
      const path = await window.api.openLibrary(dir)
      onSwitched(path)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const createNew = async (): Promise<void> => {
    const dir = await window.api.pickLibraryDir()
    if (!dir) return
    setBusy('new')
    setError(null)
    try {
      const path = await window.api.createLibrary(dir)
      onSwitched(path)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const relocate = async (entry: LibrarySummary): Promise<void> => {
    setBusy(entry.id)
    setError(null)
    try {
      const result = await window.api.relocateLibrary(entry.id)
      if (!result.ok && !result.cancelled) setError(result.message ?? '重新定位失败')
      if (result.ok) await refresh()
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) => (filtered.length ? (index + 1) % filtered.length : 0))
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) =>
          filtered.length ? (index - 1 + filtered.length) % filtered.length : 0
        )
        return
      }
      if (event.key === 'Enter') {
        const entry = filtered[activeIndex]
        if (entry) {
          event.preventDefault()
          void openEntry(entry)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeIndex, filtered, onClose, openEntry])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={onClose}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="switcher-title"
        tabIndex={-1}
        className="flex w-[560px] max-h-[76vh] flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[46px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4">
          <ArrowLeftRight size={16} color="var(--accent-emphasis)" />
          <span id="switcher-title" className="fs-4 font-bold">切换图库</span>
          <span className="fs-2 text-[var(--faint)]">
            {libraries ? `${libraries.length} 个` : '正在读取…'}
          </span>
          <button className="btn btn-sm btn-ghost ml-auto px-1.5" onClick={onClose} title="关闭（Esc）" aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div className="shrink-0 px-3 pt-3">
          <SearchInput
            ariaLabel="搜索图库名或路径"
            placeholder="搜库名或路径…"
            value={query}
            autoFocus
            onChange={setQuery}
          />
        </div>

        <div className="min-h-[160px] flex-1 overflow-y-auto p-2">
          {libraries === null ? (
            <div className="flex items-center gap-2 px-3 py-6 fs-2 text-[var(--muted)]">
              <Loader2 size={14} className="animate-spin" /> 正在读取图库…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-3 py-8 text-center fs-2 text-[var(--faint)]">
              {query.trim() ? '没有匹配的图库' : '还没有其他图库'}
            </div>
          ) : (
            filtered.map((entry, index) => {
              const isCurrent = samePath(entry.path, current)
              const missing = entry.status !== 'ok'
              return (
                <div
                  key={entry.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-2 ${
                    index === activeIndex ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--panel-2)]'
                  } ${missing ? 'opacity-75' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => void openEntry(entry)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate fs-3 text-[var(--text)]">
                        {entry.name}
                      </span>
                      {isCurrent && (
                        <span className="rounded-lg bg-[var(--accent-soft)] px-1 py-0.5 fs-1 text-[var(--accent-text)]">
                          当前
                        </span>
                      )}
                      {entry.status === 'missing' && (
                        <span className="flex items-center gap-0.5 fs-1 text-[var(--danger-text)]">
                          <AlertTriangle size={14} />{' '}
                          {entry.driveMissing ? '磁盘未连接' : '目录不见了'}
                        </span>
                      )}
                      {entry.status === 'index-missing' && (
                        <span className="flex items-center gap-0.5 fs-1 text-[var(--danger-text)]">
                          <AlertTriangle size={14} /> 索引丢失
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate fs-1 text-[var(--faint)] select-text" title={entry.path}>
                      {entry.path}
                    </div>
                  </div>
                  <span className="shrink-0 fs-1 tabular-nums text-[var(--faint)]">
                    {entry.itemCount} 张 · {formatRelative(entry.lastOpened)}
                  </span>
                  {busy === entry.id ? (
                    <Loader2 size={14} className="shrink-0 animate-spin text-[var(--muted)]" />
                  ) : missing ? (
                    <button
                      className="btn btn-sm btn-ghost shrink-0 px-1.5 fs-1"
                      onClick={(event) => {
                        event.stopPropagation()
                        void relocate(entry)
                      }}
                    >
                      重新定位
                    </button>
                  ) : null}
                </div>
              )
            })
          )}
        </div>

        {error && (
          <div className="shrink-0 border-t border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2 fs-2 text-[var(--danger-text)]">
            {error}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 border-t border-[var(--border)] px-3 py-2.5">
          <button
            className="btn btn-sm btn-ghost px-2"
            onClick={() => void createNew()}
            disabled={busy !== null}
          >
            {busy === 'new' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            新建图库
          </button>
          <span className="fs-1 text-[var(--faint)]">↑↓ 选择 · Enter 切换 · Esc 关闭</span>
          <button
            className="btn btn-sm ml-auto px-2"
            onClick={() => void openOther()}
            disabled={busy !== null}
          >
            {busy === 'open' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FolderOpen size={14} />
            )}
            打开其他图库…
          </button>
        </div>
      </div>
    </div>
  )
}
