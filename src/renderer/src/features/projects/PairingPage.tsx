import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button, IconButton } from '../../components/ui'
import { useModalFocus } from '../../hooks/useModalFocus'
import { photoUrl, thumbUrl } from '../../lib/format'
import { PROJECTS_COPY } from './copy'
import { candidateClueText, pairProgressText } from './projectView'
import PairingCandidates from './PairingCandidates'
import PairingPairedList from './PairingPairedList'
import { usePairing } from './usePairing'
import type { ProjectsController } from './useProjects'

interface PairingPageProps {
  projectId: number
  controller: ProjectsController
  onClose: () => void
  onChanged?: () => void
  onNotify?: (text: string) => void
}

export default function PairingPage({
  projectId,
  controller,
  onClose,
  onChanged,
  onNotify
}: PairingPageProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const pairing = usePairing(projectId, controller, onChanged, onNotify)
  const {
    loading, error, retouched, originals, tab, pending, paired, counts, current,
    candidates, candidatesLoading, skippedIds, busy, switchTab, handlePick, handleSkip,
    handlePairedChange, handleUnpair, selectPending, loadCandidates
  } = pairing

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

  return createPortal(
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pairing-title"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] outline-none"
    >
      <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4">
        <span id="pairing-title" className="fs-4 font-bold text-[var(--text)]">
          {PROJECTS_COPY.pairingTitle}
        </span>
        <span className="fs-2 tabular-nums text-[var(--muted)]">
          {pairProgressText(pending.length, retouched.length)}
        </span>
        <div className="flex items-center gap-1" role="group" aria-label={PROJECTS_COPY.pairingTitle}>
          {(['pending', 'paired'] as const).map((id) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                data-pairing-tab={id}
                aria-pressed={active}
                onClick={() => switchTab(id)}
                className={`btn btn-sm px-2.5 ${
                  active
                    ? 'border-[var(--accent)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                    : 'btn-ghost text-[var(--muted)]'
                }`}
              >
                {id === 'pending' ? PROJECTS_COPY.pairingTabPending : PROJECTS_COPY.pairingTabPaired}
              </button>
            )
          })}
        </div>
        <IconButton
          aria-label={PROJECTS_COPY.pairingClose}
          title={PROJECTS_COPY.pairingClose}
          size="sm"
          className="ml-auto"
          onClick={onClose}
        >
          <X size={16} />
        </IconButton>
      </header>

      {error && (
        <div className="shrink-0 border-b border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2 fs-2 text-[var(--danger-text)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex-1 grid place-items-center fs-2 text-[var(--muted)]">
          {PROJECTS_COPY.pairingLoading}
        </div>
      ) : tab === 'paired' ? (
        <PairingPairedList
          projectId={projectId}
          paired={paired}
          originals={originals}
          counts={counts}
          candidates={loadCandidates}
          onPair={handlePairedChange}
          onUnpair={handleUnpair}
          busy={busy}
        />
      ) : pending.length === 0 ? (
        <div className="flex-1 grid place-items-center p-5">
          <div className="max-w-[400px] text-center">
            <div className="fs-4 text-[var(--text)]">{PROJECTS_COPY.pairingEmptyTitle}</div>
            <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
              {PROJECTS_COPY.pairingEmptyBody}
            </div>
            <Button size="sm" variant="primary" className="mt-4 px-3" onClick={onClose}>
              {PROJECTS_COPY.pairingBack}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <aside className="w-[210px] shrink-0 overflow-y-auto border-r border-[var(--border)] bg-[var(--panel)] p-2">
            <div className="px-1 pb-1.5 fs-1 text-[var(--faint)]">
              {PROJECTS_COPY.pairingPendingListTitle}
            </div>
            <div className="space-y-1">
              {pending.map((item) => {
                const active = item.id === (current?.id ?? null)
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-pairing-pending={item.id}
                    aria-pressed={active}
                    onClick={() => selectPending(item.id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-transparent hover:bg-[var(--panel-2)]'
                    }`}
                  >
                    <img
                      src={thumbUrl(item.id, 'low')}
                      alt=""
                      loading="lazy"
                      className="h-10 w-12 shrink-0 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate fs-1 text-[var(--text)]" title={item.name}>
                        {item.name}
                      </span>
                      {skippedIds.has(item.id) && (
                        <span className="block fs-1 text-[var(--faint)]">
                          {PROJECTS_COPY.pairingSkipped}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </aside>

          <div className="min-w-0 flex-1 overflow-hidden p-4">
            {!current ? (
              <div className="grid h-full place-items-center">
                <div className="max-w-[400px] text-center">
                  <div className="fs-4 text-[var(--text)]">{PROJECTS_COPY.pairingDoneTitle}</div>
                  <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
                    {PROJECTS_COPY.pairingDoneBody(pending.length)}
                  </div>
                  <Button size="sm" variant="primary" className="mt-4 px-3" onClick={onClose}>
                    {PROJECTS_COPY.pairingBack}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-0 gap-4">
                <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
                  <div className="relative grid min-h-0 flex-1 place-items-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--stage)]">
                    <img
                      src={photoUrl(current.id)}
                      alt={current.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2">
                    <span className="fs-1 text-[var(--faint)]">{PROJECTS_COPY.pairingClueLabel}</span>
                    <span className="fs-2 text-[var(--text)]" data-pairing-clue>
                      {candidatesLoading
                        ? PROJECTS_COPY.pairingLoading
                        : candidateClueText(candidates ?? [])}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto px-2"
                      disabled={busy}
                      onClick={handleSkip}
                    >
                      {PROJECTS_COPY.pairingSkip}
                    </Button>
                  </div>
                </div>
                <div className="w-[380px] shrink-0 overflow-y-auto pr-1">
                  <PairingCandidates
                    title={
                      (candidates?.length ?? 0) > 0
                        ? PROJECTS_COPY.pairingCandidatesTitle
                        : PROJECTS_COPY.pairingAllOriginalsTitle
                    }
                    candidates={candidates}
                    originals={originals}
                    counts={counts}
                    loading={candidatesLoading}
                    disabled={busy}
                    onPick={(originalId) => void handlePick(originalId)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
