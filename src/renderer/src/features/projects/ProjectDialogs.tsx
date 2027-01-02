import { useId, useState } from 'react'
import type { ProjectSummary, ProjectUpdateInput } from '@shared/types'
import { Button, Field, Modal } from '../../components/ui'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'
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
  const { t, locale } = useI18n()
  const fieldIds = useId()
  const [name, setName] = useState(project.name)
  const [client, setClient] = useState(project.client)
  const [note, setNote] = useState(project.note)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameProblem = name.trim() ? nameError(name, locale) : null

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
      setError(t('flow.projects.saveFailed', { message: explainError(err) }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={close} title={t('flow.projects.editTitle')} showClose={!saving}>
      <div className="space-y-3">
        <Field label={`${t('flow.projects.fieldName')} *`} htmlFor={`${fieldIds}-edit-name`}>
          <input
            id={`${fieldIds}-edit-name`}
            className="input w-full"
            value={name}
            maxLength={120}
            placeholder={t('flow.projects.fieldNamePlaceholder')}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
          />
          {nameProblem && <div className="fs-1 text-[var(--danger-text)]">{nameProblem}</div>}
        </Field>
        <Field label={t('flow.projects.fieldClient')} htmlFor={`${fieldIds}-edit-client`}>
          <input
            id={`${fieldIds}-edit-client`}
            className="input w-full"
            value={client}
            maxLength={80}
            placeholder={t('flow.projects.fieldClientPlaceholder')}
            onChange={(event) => setClient(event.target.value)}
            disabled={saving}
          />
        </Field>
        <Field label={t('flow.projects.fieldNote')} htmlFor={`${fieldIds}-edit-note`}>
          <input
            id={`${fieldIds}-edit-note`}
            className="input w-full"
            value={note}
            maxLength={500}
            placeholder={t('flow.projects.fieldNotePlaceholder')}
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
            {t('flow.projects.cancel')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={saving || !canSubmitEdit(name, note)}
            onClick={() => void save()}
          >
            {t('flow.projects.save')}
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
  const { t } = useI18n()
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
      setError(t('flow.projects.deleteFailed', { message: explainError(err) }))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal open onClose={close} title={t('flow.projects.deleteTitle')} showClose={!deleting}>
      <p className="fs-2 leading-5 text-[var(--muted)]">{t('flow.projects.deleteBody')}</p>
      {error && (
        <div className="mt-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
          {error}
        </div>
      )}
      <div className="mt-4 flex justify-end gap-1.5">
        <Button size="sm" variant="ghost" disabled={deleting} onClick={close}>
          {t('flow.projects.cancel')}
        </Button>
        <Button
          size="sm"
          variant="danger-solid"
          disabled={deleting}
          onClick={() => void confirm()}
        >
          {t('flow.projects.deleteConfirm')}
        </Button>
      </div>
    </Modal>
  )
}
