import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { PairCandidate, ProjectPhoto } from '@shared/types'
import SearchInput from '../../components/SearchInput'
import { thumbUrl } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import { existingRetouchedBadge } from './projectView'

interface PairingCandidatesProps {
  title: string
  candidates: PairCandidate[] | null
  originals: ProjectPhoto[]
  counts: Record<number, number>
  loading: boolean
  disabled: boolean
  onPick: (originalId: number) => void
  onCancel?: () => void
  cancelLabel?: string
}

export default function PairingCandidates({
  title,
  candidates,
  originals,
  counts,
  loading,
  disabled,
  onPick,
  onCancel,
  cancelLabel
}: PairingCandidatesProps) {
  const { t, locale } = useI18n()
  const [query, setQuery] = useState('')
  const byId = useMemo(() => new Map(originals.map((item) => [item.id, item])), [originals])
  const useCandidates = (candidates?.length ?? 0) > 0
  const items = useMemo(() => {
    if (useCandidates && candidates) {
      return candidates.map((candidate) => ({
        id: candidate.itemId,
        name: candidate.name || byId.get(candidate.itemId)?.name || '',
        already: candidate.alreadyRetouched,
        missing: byId.get(candidate.itemId)?.missing ?? 0
      }))
    }
    const q = query.trim().toLowerCase()
    return originals
      .filter((item) => !q || item.name.toLowerCase().includes(q))
      .map((item) => ({
        id: item.id,
        name: item.name,
        already: counts[item.id] ?? 0,
        missing: item.missing
      }))
  }, [useCandidates, candidates, originals, byId, counts, query])

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2">
        <div className="fs-2 font-bold text-[var(--text)]">{title}</div>
        <span className="fs-1 text-[var(--faint)]">{t('flow.projects.pairingPickHint')}</span>
        {onCancel && (
          <button
            type="button"
            className="btn btn-sm btn-ghost ml-auto px-2"
            disabled={disabled}
            onClick={onCancel}
          >
            {cancelLabel ?? t('flow.projects.pairingReassignCancel')}
          </button>
        )}
      </div>
      {!useCandidates && (
        <SearchInput
          className="mt-2 w-full"
          ariaLabel={t('flow.projects.pairingCandidateSearchAria')}
          placeholder={t('flow.projects.pairingCandidateSearchPlaceholder')}
          value={query}
          onChange={setQuery}
        />
      )}
      {loading ? (
        <div className="mt-3 flex items-center gap-2 py-6 fs-2 text-[var(--muted)]">
          <Loader2 size={14} className="animate-spin" /> {t('flow.projects.pairingLoading')}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-[var(--border)] px-3 py-6 text-center fs-2 text-[var(--faint)]">
          {originals.length === 0 ? t('flow.projects.pairingNoOriginals') : t('flow.projects.pairingNoCandidates')}
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {items.map((item) => {
            const badge = existingRetouchedBadge(item.already, locale)
            return (
              <button
                key={item.id}
                type="button"
                data-pairing-candidate={item.id}
                disabled={disabled}
                onClick={() => onPick(item.id)}
                title={item.name}
                className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] text-left hover:border-[var(--accent)] disabled:opacity-50"
              >
                <div className="relative aspect-[4/3] bg-[var(--panel-3)]">
                  <img
                    src={thumbUrl(item.id, 'mid')}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    style={item.missing === 1 ? { opacity: 0.45 } : undefined}
                  />
                  {badge && (
                    <span className="absolute left-1.5 top-1.5 rounded-lg bg-black/70 px-1.5 py-0.5 fs-1 tabular-nums text-white">
                      {badge}
                    </span>
                  )}
                </div>
                <div className="truncate px-2 py-1.5 fs-1 text-[var(--faint)]">{item.name}</div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
