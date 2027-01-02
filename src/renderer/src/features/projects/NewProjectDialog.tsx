import { useEffect, useId, useMemo, useState } from 'react'
import { Check, FolderOpen, Loader2 } from 'lucide-react'
import type {
  ImportProgress,
  Item,
  ProjectCreateInput,
  ProjectFolderCreateResult,
  ProjectFolderInput,
  ProjectSummary
} from '@shared/types'
import { Button, Field, Modal } from '../../components/ui'
import Progress from '../../components/Progress'
import SearchInput from '../../components/SearchInput'
import { explainError } from '../../lib/errorHint'
import { thumbUrl } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import {
  canCreateProject,
  importPercent,
  importProgressText,
  nameError
} from './projectView'

type ProjectSource = 'library' | 'folder'
const PAGE = 120

interface NewProjectDialogProps {
  onClose: () => void
  onCreated: (project: ProjectSummary) => void
  createProject: (input: ProjectCreateInput) => Promise<ProjectSummary>
  createFromFolder: (input: ProjectFolderInput) => Promise<ProjectFolderCreateResult>
  importProgress: ImportProgress | null
  onNotify: (text: string) => void
}

export default function NewProjectDialog({
  onClose,
  onCreated,
  createProject,
  createFromFolder,
  importProgress,
  onNotify
}: NewProjectDialogProps) {
  const { t, locale } = useI18n()
  const ids = useId()
  const [name, setName] = useState('')
  const [client, setClient] = useState('')
  const [note, setNote] = useState('')
  const [source, setSource] = useState<ProjectSource>('library')
  const [query, setQuery] = useState('')
  const [candidates, setCandidates] = useState<Item[] | null>(null)
  const [loadingCandidates, setLoadingCandidates] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(() => new Set())
  const [dir, setDir] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (source !== 'library') return
    let cancelled = false
    setLoadingCandidates(true)
    const timer = setTimeout(
      () => {
        window.api
          .listItems({ sort: 'added', query: query.trim() || undefined }, 0, PAGE)
          .then((result) => {
            if (!cancelled) setCandidates(result.items)
          })
          .catch((err) => {
            if (cancelled) return
            setCandidates([])
            setError(t('flow.projects.listError', { message: explainError(err) }))
          })
          .finally(() => {
            if (!cancelled) setLoadingCandidates(false)
          })
      },
      query.trim() ? 260 : 0
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [source, query])

  const selectedCount = selected.size
  const nameProblem = name.trim() ? nameError(name, locale) : null
  const canSubmit = canCreateProject(name, source, selectedCount, dir)
  const title = t('flow.projects.newTitle')

  const close = (): void => {
    if (!busy) onClose()
  }

  const toggle = (id: number): void => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const pickFolder = async (): Promise<void> => {
    setError(null)
    try {
      const picked = await window.api.pickFolder()
      if (picked) setDir(picked)
    } catch (err) {
      setError(t('flow.projects.importFailed', { message: explainError(err) }))
    }
  }

  const submit = async (): Promise<void> => {
    if (!canSubmit || busy) return
    setBusy(true)
    setError(null)
    try {
      if (source === 'library') {
        const project = await createProject({
          name: name.trim(),
          client: client.trim(),
          note: note.trim(),
          itemIds: [...selected]
        })
        onNotify(t('flow.projects.createdToast', { name: project.name }))
        onCreated(project)
      } else if (dir) {
        const result = await createFromFolder({
          name: name.trim(),
          client: client.trim(),
          note: note.trim(),
          dir
        })
        onNotify(
          t('flow.projects.importedToast', {
            added: result.imported.added,
            skipped: result.imported.skipped,
            failed: result.imported.failed
          })
        )
        onCreated(result.project)
      }
    } catch (err) {
      setError(
        source === 'library'
          ? t('flow.projects.createFailed', { message: explainError(err) })
          : t('flow.projects.importFailed', { message: explainError(err) })
      )
    } finally {
      setBusy(false)
    }
  }

  const visibleCandidates = useMemo(() => candidates ?? [], [candidates])
  const importedProgress = busy && source === 'folder' ? importProgress : null

  return (
    <Modal open onClose={close} title={title} showClose={!busy} className="w-[640px] max-w-[94vw]">
      <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
        <Field label={`${t('flow.projects.fieldName')} *`} htmlFor={`${ids}-name`}>
          <input
            id={`${ids}-name`}
            className="input w-full"
            value={name}
            maxLength={120}
            placeholder={t('flow.projects.fieldNamePlaceholder')}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
          />
          {nameProblem && <div className="fs-1 text-[var(--danger-text)]">{nameProblem}</div>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('flow.projects.fieldClient')} htmlFor={`${ids}-client`}>
            <input
              id={`${ids}-client`}
              className="input w-full"
              value={client}
              maxLength={80}
              placeholder={t('flow.projects.fieldClientPlaceholder')}
              onChange={(event) => setClient(event.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label={t('flow.projects.fieldNote')} htmlFor={`${ids}-note`}>
            <input
              id={`${ids}-note`}
              className="input w-full"
              value={note}
              maxLength={500}
              placeholder={t('flow.projects.fieldNotePlaceholder')}
              onChange={(event) => setNote(event.target.value)}
              disabled={busy}
            />
          </Field>
        </div>

        <div>
          <div className="mb-1 fs-2 text-[var(--text)]">{t('flow.projects.sourceLabel')}</div>
          <div className="flex gap-1.5" role="group" aria-label={t('flow.projects.sourceLabel')}>
            {(['library', 'folder'] as const).map((id) => {
              const active = source === id
              return (
                <Button
                  key={id}
                  size="sm"
                  variant={active ? 'primary' : 'ghost'}
                  aria-pressed={active}
                  disabled={busy}
                  onClick={() => {
                    setSource(id)
                    setError(null)
                  }}
                >
                  {id === 'library' ? t('flow.projects.sourceLibrary') : t('flow.projects.sourceFolder')}
                </Button>
              )
            })}
          </div>
        </div>

        {source === 'library' ? (
          <div>
            <div className="flex items-center gap-2">
              <SearchInput
                className="min-w-0 flex-1"
                ariaLabel={t('flow.projects.searchAria')}
                placeholder={t('flow.projects.searchPlaceholder')}
                value={query}
                onChange={setQuery}
              />
              <span className="shrink-0 fs-2 tabular-nums text-[var(--muted)]">
                {t('flow.projects.pickedCount', { count: selectedCount })}
              </span>
            </div>
            <div className="mt-1 fs-1 text-[var(--faint)]">{t('flow.projects.pickerHint')}</div>
            {loadingCandidates && !candidates ? (
              <div className="mt-3 flex items-center gap-2 py-6 fs-2 text-[var(--muted)]">
                <Loader2 size={14} className="animate-spin" /> {t('flow.projects.pickerLoading')}
              </div>
            ) : visibleCandidates.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-[var(--border)] px-3 py-6 text-center fs-2 text-[var(--faint)]">
                {query.trim() ? t('flow.projects.pickerEmpty') : t('flow.projects.pickerEmptyNoQuery')}
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-5 gap-2">
                {visibleCandidates.map((item) => {
                  const active = selected.has(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-project-candidate={item.id}
                      aria-pressed={active}
                      disabled={busy}
                      onClick={() => toggle(item.id)}
                      title={item.name}
                      className={`group overflow-hidden rounded-2xl border text-left ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--panel-2)]'
                      }`}
                    >
                      <div className="relative aspect-square bg-[var(--panel-3)]">
                        <img
                          src={thumbUrl(item.id, 'low')}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        {active && (
                          <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                            <Check size={13} />
                          </span>
                        )}
                      </div>
                      <div className="truncate px-1.5 py-1 fs-1 text-[var(--faint)]">
                        {item.name}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3">
            <p className="fs-2 leading-5 text-[var(--muted)]">{t('flow.projects.sourceFolderHint')}</p>
            <div className="mt-2 flex items-center gap-2">
              <Button
                size="sm"
                icon={<FolderOpen size={14} />}
                onClick={() => void pickFolder()}
                disabled={busy}
              >
                {t('flow.projects.pickFolder')}
              </Button>
              <span className="min-w-0 flex-1 truncate fs-2 text-[var(--text)]" title={dir ?? undefined}>
                {dir ? t('flow.projects.folderPicked', { dir }) : t('flow.projects.folderNotPicked')}
              </span>
            </div>
            {importedProgress && (
              <div className="mt-2">
                <div className="flex items-center justify-between fs-2 text-[var(--muted)]">
                  <span className="truncate">{importProgressText(importedProgress, locale)}</span>
                  <span className="tabular-nums">
                    {importedProgress.done}/{importedProgress.total}
                  </span>
                </div>
                <Progress
                  value={importPercent(importedProgress)}
                  label={t('flow.projects.importProgressLabel')}
                  className="mt-1.5"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
            {error}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
        <Button size="sm" variant="ghost" onClick={close} disabled={busy}>
          {t('flow.projects.cancel')}
        </Button>
        <Button
          size="sm"
          variant="primary"
          className="ml-auto px-3"
          disabled={!canSubmit || busy}
          onClick={() => void submit()}
        >
          {busy
            ? source === 'folder'
              ? t('flow.projects.importing')
              : t('flow.projects.submitting')
            : source === 'library'
              ? t('flow.projects.submitCreate', { count: selectedCount })
              : t('flow.projects.submitFolder')}
        </Button>
      </div>
    </Modal>
  )
}
