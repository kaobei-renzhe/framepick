import { Check, ImagePlus, Package, Pencil, Trash2 } from 'lucide-react'
import type { ProjectSummary } from '@shared/types'
import { Button } from '../../components/ui'
import { useI18n } from '../../hooks/useI18n'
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
  const { t } = useI18n()
  const canBackfillNow = canBackfill(summary.stats.originals)
  const canBundle = summary.stats.retouched > 0
  return (
    <div className="ml-auto flex items-center gap-1.5">
      {!canBackfillNow && (
        <span className="fs-1 text-[var(--faint)]">{t('flow.projects.backfillNeedsOriginals')}</span>
      )}
      <Button
        size="sm"
        variant="primary"
        icon={<ImagePlus size={14} />}
        disabled={!canBackfillNow}
        title={canBackfillNow ? t('flow.projects.backfillAction') : t('flow.projects.backfillNeedsOriginals')}
        onClick={onBackfill}
      >
        {t('flow.projects.backfillAction')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={<Package size={14} />}
        data-project-action="bundle"
        disabled={!canBundle}
        title={canBundle ? t('flow.projects.bundleAction') : t('flow.projects.bundleNeedsRetouched')}
        onClick={onBundle}
      >
        {t('flow.projects.bundleAction')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={summary.deliveredAt === null ? <Check size={14} /> : undefined}
        disabled={updatingDelivery}
        onClick={onToggleDelivered}
      >
        {summary.deliveredAt === null ? t('flow.projects.markDelivered') : t('flow.projects.unmarkDelivered')}
      </Button>
      <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={onEdit}>
        {t('flow.projects.edit')}
      </Button>
      <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={onDelete}>
        {t('flow.projects.delete')}
      </Button>
    </div>
  )
}
