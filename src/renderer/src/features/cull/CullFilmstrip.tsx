import type { CullWorkspaceItem } from '@shared/types'
import { thumbUrl } from '../../lib/format'

interface CullFilmstripProps {
  items: CullWorkspaceItem[]
  currentId: number | null
  onSelect: (id: number) => void
}

/** 底部胶片条：横向滚动缩略图，当前高亮，点击跳转 */
export default function CullFilmstrip({ items, currentId, onSelect }: CullFilmstripProps) {
  return (
    <div
      data-cull-filmstrip
      className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] bg-[var(--chrome)] px-3 py-2"
    >
      {items.map((item) => {
        const active = item.id === currentId
        return (
          <button
            key={item.id}
            type="button"
            data-cull-film-id={item.id}
            aria-current={active ? 'true' : undefined}
            className={`h-[54px] w-[76px] shrink-0 overflow-hidden rounded-lg border transition-colors duration-150 motion-reduce:transition-none ${
              active
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--accent-border)]'
            }`}
            onClick={() => onSelect(item.id)}
            title={item.name}
          >
            <img
              src={thumbUrl(item.id, 'low')}
              alt={item.name}
              className="h-full w-full object-cover"
              draggable={false}
            />
          </button>
        )
      })}
    </div>
  )
}
