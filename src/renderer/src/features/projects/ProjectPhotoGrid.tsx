import { X } from 'lucide-react'
import type { ProjectChip, ProjectPhoto } from '@shared/types'
import { thumbUrl } from '../../lib/format'
import { IconButton } from '../../components/ui'
import { useI18n } from '../../hooks/useI18n'
import {
  multiBadgeText,
  projectPhotoEmptyText,
  sourceBadgeText
} from './projectView'

interface ProjectPhotoGridProps {
  photos: ProjectPhoto[] | null
  chip: ProjectChip
  loading: boolean
  removingId: number | null
  onRemove: (itemId: number) => void
  retouchedCounts?: Record<number, number>
  onOpenPairing?: () => void
}

export default function ProjectPhotoGrid({
  photos,
  chip,
  loading,
  removingId,
  onRemove,
  retouchedCounts,
  onOpenPairing
}: ProjectPhotoGridProps) {
  const { t, locale } = useI18n()
  if (loading && photos === null) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-10 text-center fs-2 text-[var(--faint)]">
        {t('flow.projects.photosLoading')}
      </div>
    )
  }
  if (photos && photos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-10 text-center fs-2 text-[var(--faint)]">
        {projectPhotoEmptyText(chip, locale)}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
      {(photos ?? []).map((photo) => {
        const removing = removingId === photo.id
        const badge = sourceBadgeText(photo, locale)
        const multi =
          photo.role === 'original'
            ? multiBadgeText(retouchedCounts?.[photo.id] ?? 0, locale)
            : null
        const pending = photo.role === 'retouched' && photo.derivedFrom === null
        return (
          <div
            key={photo.id}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel-2)]"
          >
            <div className="relative aspect-[4/3] bg-[var(--panel-3)]">
              <img
                src={thumbUrl(photo.id, 'low')}
                alt={photo.name}
                loading="lazy"
                className="h-full w-full object-cover"
                style={photo.missing === 1 ? { opacity: 0.45 } : undefined}
              />
              {(badge || multi) && (
                <span
                  className="absolute left-1.5 top-1.5 rounded-lg bg-black/70 px-1.5 py-0.5 fs-1 tabular-nums text-white"
                  data-photo-badge
                >
                  {badge ?? multi}
                </span>
              )}
              {photo.missing === 1 && (
                <span className="absolute bottom-1.5 left-1.5 rounded-lg bg-black/65 px-1.5 py-0.5 fs-1 text-white">
                  {t('flow.projects.missingBadge')}
                </span>
              )}
              <div className="absolute right-1 top-1">
                <IconButton
                  aria-label={`${t('flow.projects.removePhoto')} ${photo.name}`}
                  title={t('flow.projects.removePhoto')}
                  size="sm"
                  disabled={removing}
                  className="bg-black/55 text-white hover:bg-black/75"
                  onClick={() => onRemove(photo.id)}
                >
                  <X size={14} />
                </IconButton>
              </div>
            </div>
            <div className="flex items-center gap-1 px-2 py-1.5">
              <span className="min-w-0 flex-1 truncate fs-1 text-[var(--faint)]" title={photo.name}>
                {photo.name}
              </span>
              {pending && onOpenPairing && (
                <button
                  type="button"
                  className="shrink-0 fs-1 text-[var(--accent-emphasis)] hover:underline"
                  onClick={onOpenPairing}
                >
                  {t('flow.projects.goPairing')}
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
