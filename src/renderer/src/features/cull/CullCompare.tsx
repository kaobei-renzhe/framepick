import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import type { CullWorkspaceGroup, CullWorkspaceItem } from '@shared/types'
import { photoUrl } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import { compareLayout, navigateIndex, suggestionBadges } from './cullView'

interface CullCompareProps {
  group: CullWorkspaceGroup
  items: CullWorkspaceItem[]
  experimental: boolean
  onAdopt: (groupId: number, chosenId: number) => void
  onClose: () => void
}

/** 对比视图：同组 2-up / 4-up 并排，「采纳推荐」= keep 保留 + 其余淘汰 */
export default function CullCompare({
  group,
  items,
  experimental,
  onAdopt,
  onClose
}: CullCompareProps) {
  const { t, locale } = useI18n()
  const layout = useMemo(() => compareLayout(group), [group])
  const itemMap = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])
  const [activeId, setActiveId] = useState<number>(
    () => group.keepItemId ?? layout.ids[0] ?? -1
  )

  useEffect(() => {
    if (!layout.ids.includes(activeId)) setActiveId(group.keepItemId ?? layout.ids[0] ?? -1)
  }, [layout, activeId, group.keepItemId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        const index = layout.ids.indexOf(activeId)
        const next = navigateIndex(
          index < 0 ? 0 : index,
          event.key === 'ArrowRight' ? 1 : -1,
          layout.ids.length
        )
        if (next >= 0) setActiveId(layout.ids[next])
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        if (activeId > 0) onAdopt(group.id, activeId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [layout, activeId, group.id, onAdopt])

  return (
    <div data-cull-compare className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <span className="fs-4 font-bold text-[var(--text)]">
          {group.kind === 'similar' ? t('flow.cull.compare.titleSimilar') : t('flow.cull.compare.titleBurst')}
        </span>
        <span className="fs-2 text-[var(--faint)]">
          {t('flow.cull.compare.count', { count: group.memberIds.length })}
        </span>
        <button className="btn btn-sm ml-auto px-2" onClick={onClose}>
          <ArrowLeft size={14} /> {t('flow.cull.compare.back')}
        </button>
      </div>

      <div
        className={`grid min-h-0 flex-1 gap-3 ${
          layout.columns === 2 ? 'grid-cols-2' : 'grid-cols-4'
        }`}
      >
        {layout.ids.map((id) => {
          const item = itemMap.get(id)
          const active = id === activeId
          const recommended = group.keepItemId === id
          const badges = item ? suggestionBadges(item, [group], experimental, locale) : []
          return (
            <div
              key={id}
              data-cull-compare-id={id}
              className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-[var(--panel)] transition-colors duration-150 motion-reduce:transition-none ${
                active ? 'border-[var(--accent-border)]' : 'border-[var(--border)]'
              }`}
              onMouseEnter={() => setActiveId(id)}
            >
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[var(--bg)]">
                {item ? (
                  <img
                    src={photoUrl(id)}
                    alt={item.name}
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                ) : (
                  <span className="fs-2 text-[var(--faint)]">{t('flow.cull.compare.unavailable')}</span>
                )}
                {recommended && (
                  <span className="absolute left-2 top-2 rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-2 py-0.5 fs-1 text-[var(--text)]">
                    {t('flow.cull.badge.keep')}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2 border-t border-[var(--border)] px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate fs-2 text-[var(--text)]" title={item?.name}>
                    {item?.name ?? `#${id}`}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 fs-1 text-[var(--faint)]">
                    <span>{item?.rating ? `★ ${item.rating}` : t('flow.cull.compare.unrated')}</span>
                    {item && item.flag !== 0 && (
                      <span>{item.flag > 0 ? t('flow.cull.flag.keep') : t('flow.cull.flag.reject')}</span>
                    )}
                    {badges.map((badge) => (
                      <span key={badge}>{badge}</span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm px-2 ${active ? 'btn-primary' : ''}`}
                  onClick={() => onAdopt(group.id, id)}
                >
                  <Check size={14} /> {t('flow.cull.compare.pick')}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-2">
        <button
          type="button"
          className="btn btn-primary px-3"
          disabled={group.keepItemId === null}
          onClick={() => {
            if (group.keepItemId !== null) onAdopt(group.id, group.keepItemId)
          }}
        >
          {t('flow.cull.compare.adopt')}
        </button>
        <span className="fs-1 text-[var(--faint)]">{t('flow.cull.compare.hint')}</span>
      </div>
    </div>
  )
}
