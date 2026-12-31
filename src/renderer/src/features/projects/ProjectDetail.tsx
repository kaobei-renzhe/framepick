import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Pencil, Trash2 } from 'lucide-react'
import type { ProjectChip, ProjectPhoto, ProjectSummary } from '@shared/types'
import { Button } from '../../components/ui'
import { explainError } from '../../lib/errorHint'
import ProjectPhotoGrid from './ProjectPhotoGrid'
import { ProjectDeleteDialog, ProjectEditDialog } from './ProjectDialogs'
import { PROJECTS_COPY } from './copy'
import { projectChips, projectFlowSteps } from './projectView'
import type { ProjectsController } from './useProjects'

interface ProjectDetailProps {
  projectId: number
  controller: ProjectsController
  onBack: () => void
  onNotify: (text: string) => void
  onModalOpenChange?: (open: boolean) => void
}

export default function ProjectDetail({
  projectId,
  controller,
  onBack,
  onNotify,
  onModalOpenChange
}: ProjectDetailProps) {
  const loadProject = controller.get
  const loadPhotos = controller.photos
  const updateProject = controller.update
  const removeProject = controller.remove
  const removePhoto = controller.removePhoto
  const setDelivered = controller.setDelivered

  const [summary, setSummary] = useState<ProjectSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [chip, setChip] = useState<ProjectChip>('original')
  const [photos, setPhotos] = useState<ProjectPhoto[] | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [photoTick, setPhotoTick] = useState(0)
  const [removingId, setRemovingId] = useState<number | null>(null)
  const [updatingDelivery, setUpdatingDelivery] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setSummary(null)
    setError(null)
    setChip('original')
    setPhotos(null)
    loadProject(projectId)
      .then((project) => {
        if (!cancelled) setSummary(project)
      })
      .catch((err) => {
        if (!cancelled) setError(PROJECTS_COPY.loadError(explainError(err)))
      })
    return () => {
      cancelled = true
    }
  }, [projectId, loadProject])

  useEffect(() => {
    let cancelled = false
    setLoadingPhotos(true)
    setPhotoError(null)
    loadPhotos(projectId, chip)
      .then((list) => {
        if (!cancelled) setPhotos(list)
      })
      .catch((err) => {
        if (!cancelled) {
          setPhotos([])
          setPhotoError(PROJECTS_COPY.photosError(explainError(err)))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPhotos(false)
      })
    return () => {
      cancelled = true
    }
  }, [projectId, chip, photoTick, loadPhotos])

  useEffect(() => {
    onModalOpenChange?.(editOpen || deleteOpen)
    return () => onModalOpenChange?.(false)
  }, [editOpen, deleteOpen, onModalOpenChange])

  const toggleDelivered = async (): Promise<void> => {
    if (!summary || updatingDelivery) return
    setUpdatingDelivery(true)
    try {
      const updated = await setDelivered(summary.id, summary.deliveredAt === null)
      setSummary(updated)
      setPhotoTick((value) => value + 1)
    } catch (err) {
      onNotify(PROJECTS_COPY.deliveredFailed(explainError(err)))
    } finally {
      setUpdatingDelivery(false)
    }
  }

  const handleRemove = async (itemId: number): Promise<void> => {
    if (!summary || removingId !== null) return
    setRemovingId(itemId)
    try {
      const updated = await removePhoto(summary.id, itemId)
      setSummary(updated)
      setPhotoTick((value) => value + 1)
      onNotify(PROJECTS_COPY.toastPhotoRemoved)
    } catch (err) {
      onNotify(PROJECTS_COPY.removePhotoFailed(explainError(err)))
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg)]">
      <header className="flex min-h-[52px] shrink-0 flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-1.5">
        <Button
          size="sm"
          variant="ghost"
          className="px-2"
          icon={<ArrowLeft size={14} />}
          onClick={onBack}
        >
          {PROJECTS_COPY.backToProjects}
        </Button>
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate fs-4 font-bold text-[var(--text)]">
            {summary ? summary.name : PROJECTS_COPY.listTitle}
          </span>
          {summary?.client && (
            <span className="truncate fs-2 text-[var(--muted)]">{summary.client}</span>
          )}
          {summary && summary.deliveredAt !== null && (
            <span className="shrink-0 rounded-lg border border-[var(--success-border)] bg-[var(--success-soft)] px-1.5 py-0.5 fs-1 text-[var(--success)]">
              {PROJECTS_COPY.deliveredState}
            </span>
          )}
        </div>
        {summary && (
          <div className="ml-auto flex items-center gap-1.5">
            <Button
              size="sm"
              variant={summary.deliveredAt === null ? 'primary' : 'ghost'}
              icon={summary.deliveredAt === null ? <Check size={14} /> : undefined}
              disabled={updatingDelivery}
              onClick={() => void toggleDelivered()}
            >
              {summary.deliveredAt === null
                ? PROJECTS_COPY.markDelivered
                : PROJECTS_COPY.unmarkDelivered}
            </Button>
            <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditOpen(true)}>
              {PROJECTS_COPY.edit}
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<Trash2 size={14} />}
              onClick={() => setDeleteOpen(true)}
            >
              {PROJECTS_COPY.delete}
            </Button>
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {error ? (
          <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
            {error}
          </div>
        ) : !summary ? (
          <div className="fs-2 text-[var(--muted)]">{PROJECTS_COPY.listLoading}</div>
        ) : (
          <div className="mx-auto max-w-[1080px] space-y-4">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {projectFlowSteps(summary.stats).map((step, index) => (
                <div
                  key={step.key}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2"
                >
                  <div className="flex items-center gap-1.5 fs-1 text-[var(--faint)]">
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--panel-3)] fs-1 tabular-nums">
                      {index + 1}
                    </span>
                    {step.label}
                  </div>
                  <div className="mt-1 fs-4 font-bold tabular-nums text-[var(--text)]">
                    {step.value}
                  </div>
                </div>
              ))}
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={PROJECTS_COPY.chipsLabel}
            >
              {projectChips().map((item) => {
                const active = chip === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-project-chip={item.id}
                    aria-pressed={active}
                    onClick={() => setChip(item.id)}
                    className={`btn btn-sm px-2.5 ${
                      active
                        ? 'border-[var(--accent)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                        : 'btn-ghost text-[var(--muted)]'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            {photoError && (
              <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
                {photoError}
              </div>
            )}
            <ProjectPhotoGrid
              photos={photos}
              chip={chip}
              loading={loadingPhotos}
              removingId={removingId}
              onRemove={(itemId) => void handleRemove(itemId)}
            />
          </div>
        )}
      </div>

      {editOpen && summary && (
        <ProjectEditDialog
          project={summary}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setSummary(updated)
            setEditOpen(false)
          }}
          updateProject={updateProject}
        />
      )}
      {deleteOpen && summary && (
        <ProjectDeleteDialog
          project={summary}
          onClose={() => setDeleteOpen(false)}
          onDeleted={(name) => {
            setDeleteOpen(false)
            onNotify(PROJECTS_COPY.deletedToast(name))
            onBack()
          }}
          removeProject={removeProject}
        />
      )}
    </div>
  )
}
