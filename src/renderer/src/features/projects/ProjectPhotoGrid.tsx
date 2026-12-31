import { X } from 'lucide-react'
import type { ProjectChip, ProjectPhoto } from '@shared/types'
import { thumbUrl } from '../../lib/format'
import { IconButton } from '../../components/ui'
import { PROJECTS_COPY } from './copy'
import { projectPhotoEmptyText } from './projectView'

interface ProjectPhotoGridProps {
  photos: ProjectPhoto[] | null
  chip: ProjectChip
  loading: boolean
  removingId: number | null
  onRemove: (itemId: number) => void
}

export default function ProjectPhotoGrid({
  photos,
  chip,
  loading,
  removingId,
  onRemove
}: ProjectPhotoGridProps) {
  if (loading && photos === null) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-10 text-center fs-2 text-[var(--faint)]">
        {PROJECTS_COPY.photosLoading}
      </div>
    )
  }
  if (photos && photos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-10 text-center fs-2 text-[var(--faint)]">
        {projectPhotoEmptyText(chip)}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
      {(photos ?? []).map((photo) => {
        const removing = removingId === photo.id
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
              {photo.missing === 1 && (
                <span className="absolute left-1.5 top-1.5 rounded-lg bg-black/65 px-1.5 py-0.5 fs-1 text-white">
                  {PROJECTS_COPY.missingBadge}
                </span>
              )}
              <div className="absolute right-1 top-1">
                <IconButton
                  aria-label={`${PROJECTS_COPY.removePhoto} ${photo.name}`}
                  title={PROJECTS_COPY.removePhoto}
                  size="sm"
                  disabled={removing}
                  className="bg-black/55 text-white hover:bg-black/75"
                  onClick={() => onRemove(photo.id)}
                >
                  <X size={14} />
                </IconButton>
              </div>
            </div>
            <div className="truncate px-2 py-1.5 fs-1 text-[var(--faint)]" title={photo.name}>
              {photo.name}
            </div>
          </div>
        )
      })}
    </div>
  )
}
