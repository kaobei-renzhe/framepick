import { useMemo, useState } from 'react'
import type { PairCandidate, ProjectPhoto } from '@shared/types'
import { Button } from '../../components/ui'
import { explainError } from '../../lib/errorHint'
import { thumbUrl } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import { confidenceText, sourceBadgeText } from './projectView'
import PairingCandidates from './PairingCandidates'

interface PairingPairedListProps {
  projectId: number
  paired: ProjectPhoto[]
  originals: ProjectPhoto[]
  counts: Record<number, number>
  candidates: (projectId: number, retouchedId: number) => Promise<PairCandidate[]>
  onPair: (retouchedId: number, originalId: number) => Promise<void>
  onUnpair: (retouchedId: number) => Promise<void>
  busy: boolean
}

export default function PairingPairedList({
  projectId,
  paired,
  originals,
  counts,
  candidates,
  onPair,
  onUnpair,
  busy
}: PairingPairedListProps) {
  const { t, locale } = useI18n()
  const [reassignId, setReassignId] = useState<number | null>(null)
  const [reassignCandidates, setReassignCandidates] = useState<PairCandidate[] | null>(null)
  const [reassignLoading, setReassignLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const originalById = useMemo(
    () => new Map(originals.map((item) => [item.id, item])),
    [originals]
  )

  const openReassign = async (retouchedId: number): Promise<void> => {
    setError(null)
    setReassignId(retouchedId)
    setReassignCandidates(null)
    setReassignLoading(true)
    try {
      const list = await candidates(projectId, retouchedId)
      setReassignCandidates(list)
    } catch (err) {
      setReassignCandidates([])
      setError(t('flow.projects.pairingLoadError', { message: explainError(err) }))
    } finally {
      setReassignLoading(false)
    }
  }

  const handlePair = async (retouchedId: number, originalId: number): Promise<void> => {
    setError(null)
    try {
      await onPair(retouchedId, originalId)
      setReassignId(null)
      setReassignCandidates(null)
    } catch (err) {
      setError(t('flow.projects.pairingPairFailed', { message: explainError(err) }))
    }
  }

  const handleUnpair = async (retouchedId: number): Promise<void> => {
    setError(null)
    try {
      await onUnpair(retouchedId)
      if (reassignId === retouchedId) setReassignId(null)
    } catch (err) {
      setError(t('flow.projects.pairingUnpairFailed', { message: explainError(err) }))
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-5">
      {error && (
        <div className="mb-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
          {error}
        </div>
      )}
      {paired.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-10 text-center fs-2 text-[var(--faint)]">
          {t('flow.projects.pairingNoPaired')}
        </div>
      ) : (
        <div className="mx-auto max-w-[920px] space-y-2">
          <div className="fs-2 font-bold text-[var(--text)]">{t('flow.projects.pairingPairedListTitle')}</div>
          {paired.map((photo) => {
            const original = photo.derivedFrom !== null ? originalById.get(photo.derivedFrom) : undefined
            const badge = sourceBadgeText(photo, locale)
            const expanded = reassignId === photo.id
            return (
              <div
                key={photo.id}
                data-paired-row={photo.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <img
                    src={thumbUrl(photo.id, 'low')}
                    alt=""
                    className="h-10 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <span className="truncate fs-2 text-[var(--text)]" title={photo.name}>
                    {photo.name}
                  </span>
                  <span className="text-[var(--faint)]">→</span>
                  <span
                    className="truncate fs-2 text-[var(--text)]"
                    title={original?.name ?? ''}
                  >
                    {original?.name ?? ''}
                  </span>
                  {badge && (
                    <span className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--panel-3)] px-1.5 py-0.5 fs-1 text-[var(--muted)]">
                      {badge}
                    </span>
                  )}
                  {photo.confidence !== null && (
                    <span className="shrink-0 fs-1 tabular-nums text-[var(--faint)]">
                      {confidenceText(photo.confidence)}
                    </span>
                  )}
                  <div className="ml-auto flex shrink-0 items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void openReassign(photo.id)}
                    >
                      {t('flow.projects.pairingReassign')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void handleUnpair(photo.id)}
                    >
                      {t('flow.projects.pairingUnpair')}
                    </Button>
                  </div>
                </div>
                {expanded && (
                  <div className="mt-3 border-t border-[var(--border)] pt-3">
                    <PairingCandidates
                      title={t('flow.projects.pairingReassignHint')}
                      candidates={reassignCandidates}
                      originals={originals}
                      counts={counts}
                      loading={reassignLoading}
                      disabled={busy}
                      onPick={(originalId) => void handlePair(photo.id, originalId)}
                      onCancel={() => {
                        setReassignId(null)
                        setReassignCandidates(null)
                      }}
                      cancelLabel={t('flow.projects.pairingReassignCancel')}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
