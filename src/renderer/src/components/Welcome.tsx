import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  FolderOpen,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react'
import type { LibrarySummary } from '@shared/types'
import { formatRelative } from '../lib/format'
import { useI18n } from '../hooks/useI18n'
import Logo from './Logo'
import SelfHealEntry from './SelfHealEntry'
import { errorText, explainError } from '../lib/errorHint'

interface WelcomeProps {
  onReady: (dir: string) => void
  onBack?: () => void
  backLabel?: string
  notice?: string | null
}

function coverStyle(id: string): CSSProperties {
  let hash = 0
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const hue = hash % 360
  return { background: `linear-gradient(140deg, hsl(${hue} 38% 34%), hsl(${(hue + 28) % 360} 34% 22%))` }
}

const initial = (name: string, fallback: string): string => name.trim().charAt(0) || fallback

export default function Welcome({ onReady, onBack, backLabel, notice }: WelcomeProps) {
  const [libraries, setLibraries] = useState<LibrarySummary[] | null>(null)
  const [covers, setCovers] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [corrupt, setCorrupt] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const menuRef = useRef<HTMLDivElement | null>(null)
  const { t, locale } = useI18n()

  const refresh = useCallback(async (): Promise<void> => {
    try { setLibraries(await window.api.listLibraries()) } catch (err) { setError(explainError(err)) }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => {
    if (!libraries) return
    const targets = libraries.filter((entry) => entry.status === 'ok')
    if (targets.length === 0) {
      setCovers({})
      return
    }
    let cancelled = false
    void Promise.all(
      targets.map(async (entry) => {
        try {
          return [entry.id, await window.api.libraryCover(entry.id)] as const
        } catch {
          return [entry.id, null] as const
        }
      })
    ).then((rows) => {
      if (cancelled) return
      const next: Record<string, string> = {}
      for (const [id, data] of rows) if (data) next[id] = data
      setCovers(next)
    })
    return () => {
      cancelled = true
    }
  }, [libraries])

  useEffect(() => {
    if (!menuId) return
    const close = (event: MouseEvent): void => {
      if (!(event.target instanceof Node)) return
      if (menuRef.current?.contains(event.target)) return
      setMenuId(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuId])

  const handleOpenError = (err: unknown, dir: string): void => {
    if (errorText(err).startsWith('INDEX_CORRUPT')) { setCorrupt(dir); setError(null); return }
    setCorrupt(null); setError(explainError(err))
  }

  const createLibrary = async (): Promise<void> => {
    const dir = await window.api.pickLibraryDir()
    if (!dir) return
    setBusy('new')
    setError(null)
    setCorrupt(null)
    try {
      const path = await window.api.createLibrary(dir)
      onReady(path)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const openOther = async (): Promise<void> => {
    const dir = await window.api.pickLibraryDir()
    if (!dir) return
    setBusy('pick')
    setError(null)
    try {
      const path = await window.api.openLibrary(dir)
      onReady(path)
    } catch (err) {
      handleOpenError(err, dir)
    } finally {
      setBusy(null)
    }
  }

  const openEntry = async (entry: LibrarySummary): Promise<void> => {
    if (entry.status !== 'ok' || busy) return
    setBusy(entry.id)
    setError(null)
    try {
      const path = await window.api.openLibrary(entry.path)
      onReady(path)
    } catch (err) {
      handleOpenError(err, entry.path)
    } finally {
      setBusy(null)
    }
  }

  const relocate = async (entry: LibrarySummary): Promise<void> => {
    setMenuId(null)
    setBusy(entry.id)
    setError(null)
    try {
      const result = await window.api.relocateLibrary(entry.id)
      if (!result.ok && !result.cancelled) setError(result.message ?? t('welcome.relocateFailed'))
      if (result.ok) await refresh()
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const forget = async (entry: LibrarySummary, alsoDeleteData: boolean): Promise<void> => {
    setMenuId(null)
    const ok = await window.api.confirm(
      alsoDeleteData
        ? t('welcome.deleteIndexConfirmTitle', { name: entry.name })
        : t('welcome.removeConfirmTitle', { name: entry.name }),
      alsoDeleteData ? t('welcome.deleteIndexConfirmBody') : t('welcome.removeConfirmBody')
    )
    if (!ok) return
    setError(null)
    try {
      await window.api.forgetLibrary(entry.id, alsoDeleteData)
      await refresh()
    } catch (err) {
      setError(explainError(err))
    }
  }

  const startRename = (entry: LibrarySummary): void => {
    setMenuId(null)
    setEditingId(entry.id)
    setDraftName(entry.name)
  }

  const commitRename = async (): Promise<void> => {
    const id = editingId
    const name = draftName.trim()
    setEditingId(null)
    if (!id || !name) return
    try {
      await window.api.renameLibrary(id, name)
      await refresh()
    } catch (err) {
      setError(explainError(err))
    }
  }

  const backButton = onBack ? (
    <div className="flex justify-start mb-4">
      <button className="btn btn-sm btn-ghost px-2" onClick={onBack}>
        <ArrowLeft size={14} />{' '}
        {backLabel ? t('welcome.backTo', { name: backLabel }) : t('welcome.backCurrent')}
      </button>
    </div>
  ) : null

  const noticeBlock = notice ? (
    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5 text-left fs-2 leading-5 text-[var(--danger-text)]">
      {t('welcome.notice.title')}
      <span className="break-all">{notice}</span>
      <div className="mt-1 text-[var(--muted)]">{t('welcome.notice.body')}</div>
      <SelfHealEntry kind="notice" libraryDir={libraries?.[0]?.path ?? notice} onRecovered={onReady} />
    </div>
  ) : null

  const errorBlock = corrupt ? (
    <SelfHealEntry kind="corrupt" libraryDir={corrupt} onRecovered={onReady} />
  ) : error ? (
    <div className="mt-4 fs-2 text-[var(--danger)]">{error}</div>
  ) : null

  if (!libraries) {
    return (
      <div className="grid h-full place-items-center bg-[var(--bg)] fs-2 text-[var(--faint)]">
        <span className="flex items-center gap-2">
          <Loader2 size={14} className="animate-spin" /> {t('welcome.loading')}
        </span>
      </div>
    )
  }

  if (libraries.length === 0) {
    return (
      <div className="h-full grid place-items-center bg-[var(--bg)]">
        <div className="w-[440px] text-center">
          {backButton}
          <div className="mx-auto mb-6 w-[64px] h-[64px]">
            <Logo size={64} decorative />
          </div>
          <h1 className="fs-6 font-bold m-0">{t('app.name')}</h1>
          <p className="fs-3 text-[var(--muted)] mt-2 mb-8">{t('welcome.tagline')}</p>

          <div className="flex flex-col gap-2">
            <button
              className="btn btn-lg btn-primary justify-center"
              onClick={() => void createLibrary()}
              disabled={busy !== null}
            >
              {busy === 'new' ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              {t('welcome.newLibrary')}
            </button>
            <button
              className="btn btn-lg justify-center"
              onClick={() => void openOther()}
              disabled={busy !== null}
            >
              {busy === 'pick' ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <FolderOpen size={16} />
              )}
              {t('welcome.openLibrary')}
            </button>
          </div>

          {noticeBlock}
          {errorBlock}

          <p className="mt-8 fs-2 text-[var(--faint)] leading-5">
            {t('welcome.footnote.line1')}
            <br />
            {t('welcome.footnote.line2')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg)]">
      <div className="mx-auto w-full max-w-[860px] px-6 py-10">
        {backButton}
        <div className="mb-7 flex items-center gap-3">
          <div className="h-[44px] w-[44px]">
            <Logo size={44} decorative />
          </div>
          <div>
            <div className="fs-5 font-bold text-[var(--text)]">{t('app.name')}</div>
            <div className="mt-0.5 fs-2 text-[var(--muted)]">{t('welcome.pickOrCreate')}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {libraries.map((entry) => (
            <div
              key={entry.id}
              className="relative rounded-2xl border border-[var(--border)] bg-[var(--panel)]"
            >
              <button
                type="button"
                className={`block w-full overflow-hidden rounded-2xl text-left ${
                  entry.status === 'ok' ? 'cursor-pointer' : 'cursor-default opacity-80'
                }`}
                onClick={() => void openEntry(entry)}
              >
                <div
                  className="relative h-[92px]"
                  style={covers[entry.id] ? undefined : coverStyle(entry.id)}
                >
                  {covers[entry.id] ? (
                    <>
                      <img
                        src={covers[entry.id]}
                        alt=""
                        className="h-full w-full object-cover"
                        draggable={false}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                    </>
                  ) : (
                    <span className="absolute bottom-2 left-3 fs-6 font-bold text-white/90">
                      {initial(entry.name, t('welcome.avatarFallback'))}
                    </span>
                  )}
                  {entry.status !== 'ok' && (
                    <span className="absolute right-2 top-2 rounded-lg bg-black/35 px-1.5 py-0.5 fs-1 text-white/90">
                      !
                    </span>
                  )}
                </div>
                <div className={`px-3 ${entry.status === 'ok' ? 'py-2.5' : 'pt-2.5 pb-1'}`}>
                  <div className="truncate fs-3 text-[var(--text)]" title={entry.path}>
                    {entry.name}
                  </div>
                  <div className="mt-0.5 fs-1 tabular-nums text-[var(--faint)]">
                    {t(entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other', {
                      n: entry.itemCount
                    })}{' '}
                    · {formatRelative(entry.lastOpened, locale)}
                  </div>
                  {entry.status === 'missing' && (
                    <div className="mt-1 flex items-center gap-1 fs-1 text-[var(--danger-text)]">
                      <AlertTriangle size={14} />{' '}
                      {entry.driveMissing ? t('welcome.missing.driveOffline') : t('welcome.missing.gone')}
                    </div>
                  )}
                  {entry.status === 'index-missing' && (
                    <div className="mt-1 flex items-center gap-1 fs-1 text-[var(--danger-text)]">
                      <AlertTriangle size={14} /> {t('welcome.indexMissing')}
                    </div>
                  )}
                </div>
              </button>
              {entry.status !== 'ok' && (
                <div className="px-3 pb-2.5">
                  <button
                    type="button"
                    className="fs-1 text-[var(--accent-emphasis)] hover:underline"
                    onClick={() => void relocate(entry)}
                  >
                    {t('welcome.relocate')}
                  </button>
                </div>
              )}

              <button
                className="btn btn-sm btn-ghost absolute right-1.5 top-1.5 w-6 px-0 text-white/85 hover:bg-black/25"
                onClick={(event) => {
                  event.stopPropagation()
                  setMenuId(menuId === entry.id ? null : entry.id)
                }}
                title={t('welcome.actions')}
              >
                {busy === entry.id ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <MoreHorizontal size={14} />
                )}
              </button>

              {editingId === entry.id && (
                <div className="absolute inset-x-2 top-1/2 z-20 -translate-y-1/2 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-2 shadow-[var(--shadow-2)]">
                  <input
                    className="input h-7 w-full fs-2"
                    value={draftName}
                    autoFocus
                    onChange={(event) => setDraftName(event.target.value)}
                    onBlur={() => void commitRename()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur()
                      if (event.key === 'Escape') setEditingId(null)
                    }}
                  />
                </div>
              )}

              {menuId === entry.id && (
                <div
                  ref={menuRef}
                  className="absolute right-2 top-9 z-30 w-[156px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]"
                >
                  <button
                    className="menu-item"
                    onClick={() => startRename(entry)}
                  >
                    <Pencil size={14} /> {t('welcome.rename')}
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => void relocate(entry)}
                  >
                    <MapPin size={14} /> {t('welcome.relocate')}
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => void forget(entry, false)}
                  >
                    <Trash2 size={14} /> {t('welcome.removeFromList')}
                  </button>
                  {entry.status === 'ok' && (
                    <button
                      className="menu-item menu-item-danger"
                      onClick={() => void forget(entry, true)}
                    >
                      <Trash2 size={14} /> {t('welcome.deleteIndex')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          <div className="grid min-h-[150px] place-items-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel-2)]/40">
            <div className="flex w-[150px] flex-col gap-2">
              <button
                className="btn btn-sm justify-center"
                onClick={() => void createLibrary()}
                disabled={busy !== null}
              >
                {busy === 'new' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                {t('welcome.newLibrary')}
              </button>
              <button
                className="btn btn-sm btn-ghost justify-center"
                onClick={() => void openOther()}
                disabled={busy !== null}
              >
                {busy === 'pick' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <FolderOpen size={14} />
                )}
                {t('welcome.openExistingShort')}
              </button>
            </div>
          </div>
        </div>

        {noticeBlock}
        {errorBlock}

        <p className="mt-8 fs-2 leading-5 text-[var(--faint)]">{t('welcome.footnote.inline')}</p>
      </div>
    </div>
  )
}
