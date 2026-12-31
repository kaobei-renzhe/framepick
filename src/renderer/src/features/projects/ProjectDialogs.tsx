import { useId, useState } from 'react'
import type { ProjectSummary, ProjectUpdateInput } from '@shared/types'
import { Button, Field, Modal } from '../../components/ui'
import { explainError } from '../../lib/errorHint'
import { PROJECTS_COPY } from './copy'
import { canSubmitEdit, nameError } from './projectView'

interface ProjectEditDialogProps {
  project: ProjectSummary
  onClose: () => void
  onSaved: (updated: ProjectSummary) => void
  updateProject: (input: ProjectUpdateInput) => Promise<ProjectSummary>
}

export function ProjectEditDialog({
  project,
  onClose,
  onSaved,
  updateProject
}: ProjectEditDialogProps) {
  const fieldIds = useId()
  const [name, setName] = useState(project.name)
  const [client, setClient] = useState(project.client)
  const [note, setNote] = useState(project.note)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameProblem = name.trim() ? nameError(name) : null

  const close = (): void => {
    if (!saving) onClose()
  }

  const save = async (): Promise<void> => {
    if (!canSubmitEdit(name, note) || saving) return
    setSaving(true)
    setError(null)
    try {
      const updated = await updateProject({
        id: project.id,
        name: name.trim(),
        client: client.trim(),
        note: note.trim()
      })
      onSaved(updated)
    } catch (err) {
      setError(PROJECTS_COPY.saveFailed(explainError(err)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={close} title={PROJECTS_COPY.editTitle} showClose={!saving}>
      <div className="space-y-3">
        <Field label={`${PROJECTS_COPY.fieldName} *`} htmlFor={`${fieldIds}-edit-name`}>
          <input
            id={`${fieldIds}-edit-name`}
            className="input w-full"
            value={name}
            maxLength={120}
            placeholder={PROJECTS_COPY.fieldNamePlaceholder}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
          />
          {nameProblem && <div className="fs-1 text-[var(--danger-text)]">{nameProblem}</div>}
        </Field>
        <Field label={PROJECTS_COPY.fieldClient} htmlFor={`${fieldIds}-edit-client`}>
          <input
            id={`${fieldIds}-edit-client`}
            className="input w-full"
            value={client}
            maxLength={80}
            placeholder={PROJECTS_COPY.fieldClientPlaceholder}
            onChange={(event) => setClient(event.target.value)}
            disabled={saving}
          />
        </Field>
        <Field label={PROJECTS_COPY.fieldNote} htmlFor={`${fieldIds}-edit-note`}>
          <input
            id={`${fieldIds}-edit-note`}
            className="input w-full"
            value={note}
            maxLength={500}
            placeholder={PROJECTS_COPY.fieldNotePlaceholder}
            onChange={(event) => setNote(event.target.value)}
            disabled={saving}
          />
        </Field>
        {error && (
          <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
            {error}
          </div>
        )}
        <div className="flex justify-end gap-1.5 pt-1">
          <Button size="sm" variant="ghost" disabled={saving} onClick={close}>
            {PROJECTS_COPY.cancel}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={saving || !canSubmitEdit(name, note)}
            onClick={() => void save()}
          >
            {PROJECTS_COPY.save}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

interface ProjectDeleteDialogProps {
  project: ProjectSummary
  onClose: () => void
  onDeleted: (name: string) => void
  removeProject: (projectId: number) => Promise<void>
}

export function ProjectDeleteDialog({
  project,
  onClose,
  onDeleted,
  removeProject
}: ProjectDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const close = (): void => {
    if (!deleting) onClose()
  }

  const confirm = async (): Promise<void> => {
    if (deleting) return
    setDeleting(true)
    setError(null)
    try {
      const name = project.name
      await removeProject(project.id)
      onDeleted(name)
    } catch (err) {
      setError(PROJECTS_COPY.deleteFailed(explainError(err)))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal open onClose={close} title={PROJECTS_COPY.deleteTitle} showClose={!deleting}>
      <p className="fs-2 leading-5 text-[var(--muted)]">{PROJECTS_COPY.deleteBody}</p>
      {error && (
        <div className="mt-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
          {error}
        </div>
      )}
      <div className="mt-4 flex justify-end gap-1.5">
        <Button size="sm" variant="ghost" disabled={deleting} onClick={close}>
          {PROJECTS_COPY.cancel}
        </Button>
        <Button
          size="sm"
          variant="danger-solid"
          disabled={deleting}
          onClick={() => void confirm()}
        >
          {PROJECTS_COPY.deleteConfirm}
        </Button>
      </div>
    </Modal>
  )
}
