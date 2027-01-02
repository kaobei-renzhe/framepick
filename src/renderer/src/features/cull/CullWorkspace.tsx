import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { ArrowLeft, Columns2, Loader2, RefreshCw } from 'lucide-react'
import type { MessageKey } from '@shared/i18n'
import { useI18n } from '../../hooks/useI18n'
import { isChromeVisible } from '../../lib/chromeVisibility'
import { photoUrl } from '../../lib/format'
import type { CullController } from './useCull'
import {
  groupOf,
  initialCullIndex,
  progressLabel,
  suggestionBadges
} from './cullView'
import { useCullKeys } from './useCullKeys'
import CullFilmstrip from './CullFilmstrip'
import CullCompare from './CullCompare'

interface CullWorkspaceProps {
  cull: CullController
  onExit: () => void
}

const FLAG_ACTIONS: Array<{ flag: number; labelKey: MessageKey; hint: string }> = [
  { flag: 1, labelKey: 'flow.cull.flag.keep', hint: 'P' },
  { flag: -1, labelKey: 'flow.cull.flag.reject', hint: 'X' },
  { flag: 0, labelKey: 'flow.cull.flag.clear', hint: 'U' }
]

/** 挑片台：全屏专注（无侧栏 / inspector），大图 + 顶部动作条 + 胶片条 + 建议角标 */
export default function CullWorkspace({ cull, onExit }: CullWorkspaceProps) {
  const { t, locale } = useI18n()
  const items = cull.workspace?.items ?? []
  const groups = cull.workspace?.groups ?? []
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [compareOpen, setCompareOpen] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [peek, setPeek] = useState(true)
  const [focusWithin, setFocusWithin] = useState(false)
  const hideTimer = useRef<number | null>(null)
  const hintTimer = useRef<number | null>(null)

  const currentIndex = currentId !== null ? items.findIndex((item) => item.id === currentId) : -1
  const current = currentIndex >= 0 ? items[currentIndex] : null
  const hasAnalysis = Boolean(cull.report && cull.report.analyzedAt !== null)
  const currentGroup = current ? groupOf(current.id, groups) : null
  const compareGroup = compareOpen && current ? currentGroup : null

  useEffect(() => {
    if (items.length === 0) {
      setCurrentId(null)
      return
    }
    if (currentId !== null && items.some((item) => item.id === currentId)) return
    const index = initialCullIndex(items)
    setCurrentId(index >= 0 ? items[index].id : null)
  }, [items, currentId])

  useEffect(() => {
    setCompareOpen(false)
  }, [currentId])

  useEffect(() => {
    if (compareOpen && !compareGroup) setCompareOpen(false)
  }, [compareOpen, compareGroup])

  // 顶部工具条初始显示，3 秒后自动收；指针进四边 68px 再唤出，键盘聚焦常显
  useEffect(() => {
    hideTimer.current = window.setTimeout(() => setPeek(false), 3000)
    return () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current)
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    }
  }, [])

  const showHint = useCallback((text: string): void => {
    setHint(text)
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(null), 2200)
  }, [])

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    const near =
      event.clientX - rect.left < 68 ||
      rect.right - event.clientX < 68 ||
      event.clientY - rect.top < 68 ||
      rect.bottom - event.clientY < 68
    if (near) {
      setPeek(true)
      if (hideTimer.current !== null) {
        window.clearTimeout(hideTimer.current)
        hideTimer.current = null
      }
      return
    }
    if (hideTimer.current === null) {
      hideTimer.current = window.setTimeout(() => {
        hideTimer.current = null
        setPeek(false)
      }, 3000)
    }
  }

  useCullKeys({
    enabled: true,
    compareOpen,
    current,
    currentIndex,
    items,
    groups,
    setRating: (id, rating) => void cull.setRating(id, rating),
    setFlag: (id, flag) => void cull.setFlag(id, flag),
    onNavigate: (id) => setCurrentId(id),
    onOpenCompare: () => setCompareOpen(true),
    onCloseCompare: () => setCompareOpen(false),
    onExit,
    onHint: showHint
  })

  if (!cull.workspace && cull.hasLibrary && !cull.analyzing) {
    return (
      <div
        data-cull-workspace
        className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center fs-2 text-[var(--faint)]"
      >
        {t('flow.cull.loading')}
      </div>
    )
  }

  if (cull.analyzing && !hasAnalysis) {
    return (
      <div
        data-cull-workspace
        className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center"
      >
        <div className="text-center">
          <Loader2 size={24} className="mx-auto mb-3 animate-spin text-[var(--faint)]" />
          <div className="fs-3 text-[var(--text)]">{progressLabel(cull.progress, locale)}</div>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button className="btn px-3" onClick={cull.cancel}>
              {t('flow.cull.cancel')}
            </button>
            <button className="btn px-3" onClick={onExit}>
              <ArrowLeft size={14} /> {t('flow.cull.backToLibrary')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (items.length === 0 || !hasAnalysis) {
    return (
      <div
        data-cull-workspace
        className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center"
      >
        <div className="max-w-[420px] text-center">
          <h1 className="fs-5 font-bold text-[var(--text)]">{t('flow.cull.title')}</h1>
          <p className="mt-2 fs-3 text-[var(--muted)]">{t('flow.cull.emptyText')}</p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              className="btn btn-primary px-3"
              disabled={!cull.hasLibrary}
              onClick={() => void cull.analyze(true)}
            >
              {t('flow.cull.startAnalyze')}
            </button>
            <button className="btn px-3" onClick={onExit}>
              <ArrowLeft size={14} /> {t('flow.cull.backToLibrary')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const chromeVisible = isChromeVisible({ immersive: true, peekBand: peek, focusWithin })
  const visibleSuggestions = current
    ? current.suggestions.filter((s) => cull.experimental || s.kind !== 'blur')
    : []
  const badges = current ? suggestionBadges(current, groups, cull.experimental, locale) : []

  const dismissCurrent = async (): Promise<void> => {
    if (!current) return
    for (const kind of [...new Set(visibleSuggestions.map((s) => s.kind))]) {
      await cull.dismiss(current.id, kind)
    }
  }

  return (
    <div
      data-cull-workspace
      data-cull-current-id={current?.id ?? ''}
      tabIndex={-1}
      className="flex-1 min-h-0 flex flex-col bg-[var(--bg)] border-t border-[var(--border)] relative outline-none select-none"
      onPointerMove={onPointerMove}
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false)
      }}
    >
      {compareGroup ? (
        <CullCompare
          group={compareGroup}
          items={items}
          experimental={cull.experimental}
          onAdopt={(groupId, chosenId) => {
            void cull.adoptGroup(groupId, chosenId)
            setCompareOpen(false)
          }}
          onClose={() => setCompareOpen(false)}
        />
      ) : (
        <>
          <header
            className={`absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] bg-[var(--panel)] px-3 py-2 transition-opacity duration-150 motion-reduce:transition-none ${
              chromeVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <button
              className="btn btn-sm btn-ghost px-2"
              onClick={onExit}
              title={t('flow.cull.exitTitle')}
            >
              <ArrowLeft size={14} /> {t('flow.cull.exit')}
            </button>
            <span className="fs-3 font-bold text-[var(--text)]">{t('flow.cull.title')}</span>
            <span className="fs-1 tabular-nums text-[var(--faint)]">
              {currentIndex + 1}/{items.length}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-1">
              {FLAG_ACTIONS.map((action) => {
                const label = t(action.labelKey)
                return (
                  <button
                    key={action.labelKey}
                    className={`btn btn-sm px-2 ${
                      current && current.flag === action.flag && action.flag !== 0
                        ? 'bg-[var(--accent-soft)]'
                        : ''
                    }`}
                    onClick={() => current && void cull.setFlag(current.id, action.flag)}
                    title={t('flow.cull.flagActionTitle', { label, hint: action.hint })}
                  >
                    {label}
                  </button>
                )
              })}
              <span className="fs-1 text-[var(--faint)]">{t('flow.cull.ratingLabel')}</span>
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  className={`btn btn-sm px-1.5 tabular-nums ${
                    current && current.rating === value && value > 0
                      ? 'bg-[var(--accent-soft)]'
                      : ''
                  }`}
                  onClick={() => current && void cull.setRating(current.id, value)}
                  title={t('flow.cull.starTitle', { value })}
                >
                  {value}
                </button>
              ))}
              <button
                className="btn btn-sm px-2"
                disabled={!currentGroup || currentGroup.memberIds.length < 2}
                onClick={() => setCompareOpen(true)}
                title={currentGroup ? t('flow.cull.compareTitle') : t('flow.cull.compareDisabledTitle')}
              >
                <Columns2 size={14} /> {t('flow.cull.compare')}
              </button>
              {cull.analyzing ? (
                <>
                  <span className="flex items-center gap-1 fs-1 text-[var(--faint)]">
                    <Loader2 size={12} className="animate-spin" /> {t('flow.cull.reanalyzing')}
                  </span>
                  <button className="btn btn-sm px-2" onClick={cull.cancel}>
                    {t('flow.cull.cancel')}
                  </button>
                </>
              ) : (
                <button
                  className="btn btn-sm btn-ghost px-1.5"
                  onClick={() => void cull.analyze(true)}
                  title={t('flow.cull.reanalyze')}
                  aria-label={t('flow.cull.reanalyze')}
                >
                  <RefreshCw size={14} />
                </button>
              )}
              <label
                className="flex items-center gap-1 fs-1 text-[var(--faint)]"
                title={t('flow.cull.experimentalTitle')}
              >
                <input
                  type="checkbox"
                  checked={cull.experimental}
                  onChange={(event) => cull.setExperimental(event.target.checked)}
                />
                {t('flow.cull.experimental')}
              </label>
            </div>
          </header>

          <div className="pointer-events-none absolute left-3 top-14 z-10 flex flex-wrap items-center gap-1.5">
            {badges.map((badge) => (
              <span
                key={badge}
                data-cull-badge
                className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-2 py-0.5 fs-1 text-[var(--text)]"
              >
                {badge}
              </span>
            ))}
            {visibleSuggestions.length > 0 && (
              <button
                className="pointer-events-auto btn btn-sm btn-ghost px-1.5 fs-1"
                onClick={() => void dismissCurrent()}
                title={t('flow.cull.dismissTitle')}
              >
                {t('flow.cull.dismiss')}
              </button>
            )}
          </div>

          <main className="relative flex-1 min-h-0 flex items-center justify-center px-4 pb-2 pt-12">
            {current ? (
              <img
                src={photoUrl(current.id)}
                alt={current.name}
                className="max-h-full max-w-full object-contain"
                draggable={false}
              />
            ) : (
              <span className="fs-2 text-[var(--faint)]">{t('flow.cull.noPhotos')}</span>
            )}
            {current && (
              <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center gap-2 fs-1 text-[var(--faint)]">
                <span className="max-w-[320px] truncate" title={current.name}>
                  {current.name}
                </span>
                {current.rating > 0 && <span>★ {current.rating}</span>}
                {current.flag !== 0 && <span>{current.flag > 0 ? t('flow.cull.flag.keep') : t('flow.cull.flag.reject')}</span>}
              </div>
            )}
          </main>

          <CullFilmstrip items={items} currentId={currentId} onSelect={setCurrentId} />
        </>
      )}

      {hint && (
        <div className="absolute bottom-[96px] left-1/2 z-30 -translate-x-1/2 rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-3 py-1.5 fs-2 text-[var(--text)] shadow-[var(--shadow-2)]">
          {hint}
        </div>
      )}
    </div>
  )
}
