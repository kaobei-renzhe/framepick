import { useEffect, useState } from 'react'
import { ChevronRight, Images, Loader2, Plus } from 'lucide-react'
import { Button } from '../../components/ui'
import NewProjectDialog from './NewProjectDialog'
import { PROJECTS_COPY } from './copy'
import { projectStatsLine, ungroupedHintText } from './projectView'
import type { ProjectsController } from './useProjects'

interface ProjectListProps {
  controller: ProjectsController
  onOpenProject: (projectId: number) => void
  onGoLibrary: () => void
  onModalOpenChange?: (open: boolean) => void
  onNotify: (text: string) => void
}

export default function ProjectList({
  controller,
  onOpenProject,
  onGoLibrary,
  onModalOpenChange,
  onNotify
}: ProjectListProps) {
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    onModalOpenChange?.(dialogOpen)
    return () => onModalOpenChange?.(false)
  }, [dialogOpen, onModalOpenChange])

  const projects = controller.list
  const ungrouped = controller.ungrouped

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg)]">
      <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4">
        <div className="fs-4 font-bold text-[var(--text)]">{PROJECTS_COPY.listTitle}</div>
        <span className="fs-2 text-[var(--faint)]">
          {projects === null ? PROJECTS_COPY.listLoading : PROJECTS_COPY.listSubtitle(projects.length)}
        </span>
        <Button
          variant="primary"
          size="sm"
          className="ml-auto px-3"
          icon={<Plus size={14} />}
          onClick={() => setDialogOpen(true)}
        >
          {PROJECTS_COPY.newProject}
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {controller.error && (
          <div className="mx-auto mb-3 max-w-[880px] rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
            {controller.error}
          </div>
        )}

        {projects === null ? (
          <div className="flex items-center gap-2 fs-2 text-[var(--muted)]">
            <Loader2 size={14} className="animate-spin" /> {PROJECTS_COPY.listLoading}
          </div>
        ) : projects.length === 0 ? (
          <div className="mx-auto max-w-[420px] py-8 text-center">
            <div className="fs-4 text-[var(--text)]">{PROJECTS_COPY.listEmptyTitle}</div>
            <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
              {PROJECTS_COPY.listEmptyBody}
            </div>
            <Button
              variant="primary"
              size="sm"
              className="mt-4 px-3"
              icon={<Plus size={14} />}
              onClick={() => setDialogOpen(true)}
            >
              {PROJECTS_COPY.listEmptyAction}
            </Button>
          </div>
        ) : (
          <div className="mx-auto max-w-[880px] space-y-2">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                data-project-id={project.id}
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 text-left hover:border-[var(--border-strong)]"
                onClick={() => onOpenProject(project.id)}
              >
                <div className="flex items-center gap-2">
                  <span className="truncate fs-3 font-bold text-[var(--text)]">{project.name}</span>
                  {project.deliveredAt !== null && (
                    <span className="shrink-0 rounded-lg border border-[var(--success-border)] bg-[var(--success-soft)] px-1.5 py-0.5 fs-1 text-[var(--success)]">
                      {PROJECTS_COPY.deliveredBadge}
                    </span>
                  )}
                  {project.client && (
                    <span className="truncate fs-2 text-[var(--faint)]">{project.client}</span>
                  )}
                  <ChevronRight size={16} className="ml-auto shrink-0 text-[var(--faint)]" />
                </div>
                <div className="mt-1 fs-2 tabular-nums text-[var(--muted)]">
                  {projectStatsLine(project.stats)}
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="mx-auto mt-4 max-w-[880px] rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Images size={14} className="shrink-0 text-[var(--faint)]" />
            <span className="fs-2 text-[var(--text)]">
              {PROJECTS_COPY.ungroupedTitle(ungrouped)}
            </span>
            <span className="fs-1 text-[var(--faint)]">{ungroupedHintText(ungrouped)}</span>
            {ungrouped > 0 && (
              <Button size="sm" className="ml-auto px-2" onClick={onGoLibrary}>
                {PROJECTS_COPY.ungroupedAction}
              </Button>
            )}
          </div>
        </div>
      </div>

      {dialogOpen && (
        <NewProjectDialog
          onClose={() => setDialogOpen(false)}
          onCreated={(project) => {
            setDialogOpen(false)
            onOpenProject(project.id)
          }}
          createProject={controller.create}
          createFromFolder={controller.createFromFolder}
          importProgress={controller.importProgress}
          onNotify={onNotify}
        />
      )}
    </div>
  )
}
