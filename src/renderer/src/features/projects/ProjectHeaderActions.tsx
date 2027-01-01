import { Check, ImagePlus, Package, Pencil, Trash2 } from 'lucide-react'
import type { ProjectSummary } from '@shared/types'
import { Button } from '../../components/ui'
import { PROJECTS_COPY } from './copy'
import { canBackfill } from './projectView'

interface ProjectHeaderActionsProps {
  summary: ProjectSummary
  updatingDelivery: boolean
  onBackfill: () => void
  onBundle: () => void
  onToggleDelivered: () => void
  onEdit: () => void
  onDelete: () => void
}

export default function ProjectHeaderActions({
  summary,
  updatingDelivery,
  onBackfill,
  onBundle,
  onToggleDelivered,
  onEdit,
  onDelete
}: ProjectHeaderActionsProps) {
  const canBackfillNow = canBackfill(summary.stats.originals)
  const canBundle = summary.stats.retouched > 0
  return (
    <div className="ml-auto flex items-center gap-1.5">
      {!canBackfillNow && (
        <span className="fs-1 text-[var(--faint)]">{PROJECTS_COPY.backfillNeedsOriginals}</span>
      )}
      <Button
        size="sm"
        variant="primary"
        icon={<ImagePlus size={14} />}
        disabled={!canBackfillNow}
        title={canBackfillNow ? PROJECTS_COPY.backfillAction : PROJECTS_COPY.backfillNeedsOriginals}
        onClick={onBackfill}
      >
        {PROJECTS_COPY.backfillAction}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={<Package size={14} />}
        data-project-action="bundle"
        disabled={!canBundle}
        title={canBundle ? PROJECTS_COPY.bundleAction : PROJECTS_COPY.bundleNeedsRetouched}
        onClick={onBundle}
      >
        {PROJECTS_COPY.bundleAction}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={summary.deliveredAt === null ? <Check size={14} /> : undefined}
        disabled={updatingDelivery}
        onClick={onToggleDelivered}
      >
        {summary.deliveredAt === null ? PROJECTS_COPY.markDelivered : PROJECTS_COPY.unmarkDelivered}
      </Button>
      <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={onEdit}>
        {PROJECTS_COPY.edit}
      </Button>
      <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={onDelete}>
        {PROJECTS_COPY.delete}
      </Button>
    </div>
  )
}
