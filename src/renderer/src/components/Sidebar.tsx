import { useEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent as ReactDragEvent, ReactNode } from 'react'
import {
  Archive,
  ArrowLeftRight,
  Camera,
  ChevronRight,
  Clock,
  Copy,
  FileSpreadsheet,
  Folder,
  FolderPlus,
  Images,
  Layers,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  TriangleAlert,
  Upload,
  UserCheck,
  Wrench,
  X
} from 'lucide-react'
import type {
  AppUseCase,
  ClipStatus,
  Facet,
  FilterState,
  Folder as FolderType,
  GrownFeature,
  ImportDirNode,
  SmartFolder,
  Stats,
  Tag
} from '@shared/types'
import { folderName, samePath, thumbUrl } from '../lib/format'
import SidebarChevron from './SidebarChevron'
import { useI18n } from '../hooks/useI18n'

interface DirRowsProps {
  nodes: ImportDirNode[]
  depth: number
  current: string | null | undefined
  expanded: string[]
  onToggle: (path: string) => void
  onPick: (path: string) => void
}

function DirRows({ nodes, depth, current, expanded, onToggle, onPick }: DirRowsProps) {
  const { t } = useI18n()
  return (
    <>
      {nodes.map((node) => {
        const open = expanded.includes(node.path)
        return (
          <div key={node.path}>
            <div
              role="button"
              tabIndex={0}
              aria-current={current === node.path ? 'true' : undefined}
              className={`side-item ${current === node.path ? 'active' : ''}`}
              style={{ paddingLeft: 8 + depth * 12 }}
              onClick={() => onPick(node.path)}
              onKeyDown={(event) => {
                // 内层展开按钮自己处理按键，别触发进入目录
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onPick(node.path)
                }
              }}
              title={node.path}
            >
              {node.children.length > 0 ? (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={open ? t('shell.sidebar.dir.collapse', { name: node.name }) : t('shell.sidebar.dir.expand', { name: node.name })}
                  className="-mx-1.5 h-6 w-6 grid place-items-center shrink-0 text-[var(--faint)] hover:text-[var(--text)]"
                  onClick={(event) => {
                    event.stopPropagation()
                    onToggle(node.path)
                  }}
                >
                  <SidebarChevron open={open} />
                </button>
              ) : (
                <span className="w-[12px] shrink-0" />
              )}
              <Folder size={14} strokeWidth={1.75} />
              <span className="truncate">{node.name}</span>
              <span className="count">{node.total}</span>
            </div>
            {open && node.children.length > 0 && (
              <DirRows
                nodes={node.children}
                depth={depth + 1}
                current={current}
                expanded={expanded}
                onToggle={onToggle}
                onPick={onPick}
              />
            )}
          </div>
        )
      })}
    </>
  )
}

interface SidebarProps {
  library: string
  /** 图库的显示名（可在启动页重命名） */
  libraryName: string
  stats: Stats
  tags: Tag[]
  /** 人像维度：作为统一多级筛选树的父节点，取值挂在它下面 */
  facets: Facet[]
  folders: FolderType[]
  smarts: SmartFolder[]
  dirTree: ImportDirNode[]
  filter: FilterState
  onFilter: (filter: FilterState) => void
  /** 首启使用方式：manage 时摄影功能收进「更多」 */
  useCase: AppUseCase
  /** 已经用过、应常驻主导航的摄影功能 */
  grownFeatures: GrownFeature[]
  onGrowFeature: (feature: GrownFeature) => void
  onImportFiles: () => void
  onImportFolder: () => void
  /** 打开人像工作台（独立三栏视图） */
  onPortrait: () => void
  onSync: () => void
  onRescan: () => void
  onDuplicates: () => void
  onSwitch: () => void
  onBackup: () => void
  onRestore: () => void
  onExport: () => void
  onAutoBackup: () => void
  clipStatus: ClipStatus | null
  onIndexClip: () => void
  onAutoTag: () => void
  onRelocate: () => void
  /** 打开「选片交付」工作区 */
  onPickDelivery: () => void
  lastRelocateDir: string | null
  onEquipment: () => void
  onSettings: () => void
  onCreateFolder: (name: string, parentId?: number | null) => void
  onRenameFolder: (id: number, name: string) => void
  /** 移动文件夹：可换父级，也可在同级里调整顺序 */
  onMoveFolder: (id: number, parentId: number | null, index: number) => void
  /** 把当前选中的照片设为文件夹封面 */
  onSetFolderCover: (id: number) => void
  onDropItems: (ids: number[], target: { folderId?: number; tagId?: number }) => void
  onDeleteFolder: (id: number) => void
  onDeleteTag: (id: number) => void
  /** 调整标签层级：parentId 为 null 时移回顶层 */
  onTagNest: (childId: number, parentId: number | null) => Promise<void>
  onDeleteSmart: (id: number) => void
}

export default function Sidebar({
  library,
  libraryName,
  stats,
  tags,
  facets,
  folders,
  smarts,
  dirTree,
  filter,
  onFilter,
  useCase,
  grownFeatures,
  onGrowFeature,
  onImportFiles,
  onImportFolder,
  onPortrait,
  onSync,
  onRescan,
  onDuplicates,
  onSwitch,
  onBackup,
  onRestore,
  onExport,
  onAutoBackup,
  clipStatus,
  onIndexClip,
  onAutoTag,
  onRelocate,
  onPickDelivery,
  lastRelocateDir,
  onEquipment,
  onSettings,
  onCreateFolder,
  onRenameFolder,
  onMoveFolder,
  onSetFolderCover,
  onDropItems,
  onDeleteFolder,
  onDeleteTag,
  onTagNest,
  onDeleteSmart
}: SidebarProps) {
  const { t } = useI18n()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  /** 标签树里被折叠的父标签 */
  const [collapsedTags, setCollapsedTags] = useState<number[]>([])
  /** 顶层标签超过 10 个时默认只露前 10 个 */
  const [tagsExpanded, setTagsExpanded] = useState(false)
  /** 人像维度：默认收起，展开后才列出该维度的取值 */
  const [expandedFacets, setExpandedFacets] = useState<string[]>([])
  const [expandedDirs, setExpandedDirs] = useState<string[]>([])
  const [dirsOpen, setDirsOpen] = useState(true)
  /** 三个筛选区各自折叠，避免侧栏被长列表占满 */
  const [openSections, setOpenSections] = useState({ folders: true, tags: true, smarts: true })
  /** 工具区默认收起：设备与搭配、备份、语义搜图这些低频入口不再占视线 */
  const [toolsOpen, setToolsOpen] = useState(false)
  /** manage 模式下被收起的摄影功能 */
  const [moreFeaturesOpen, setMoreFeaturesOpen] = useState(false)
  /** 底部「更多」菜单 */
  const [moreOpen, setMoreOpen] = useState(false)
  /** 右键菜单：替代原先悬停 × 直接删除 */
  const [menu, setMenu] = useState<{ x: number; y: number; kind: string; onDelete: () => void } | null>(
    null
  )
  /** 文件夹树：展开的父文件夹、新建到哪个父级、正在重命名的文件夹 */
  const [expandedFolders, setExpandedFolders] = useState<number[]>([])
  const [addingParent, setAddingParent] = useState<number | null>(null)
  const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null)
  const [folderMenu, setFolderMenu] = useState<{ x: number; y: number; folder: FolderType } | null>(
    null
  )
  /** 文件夹拖拽落点：before/after 排序，into 变成子文件夹 */
  const [folderDrop, setFolderDrop] = useState<{
    id: number
    zone: 'before' | 'into' | 'after'
  } | null>(null)
  const seededDirs = useRef(false)

  const toggleSection = (key: keyof typeof openSections): void =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))

  // 目录树首次加载时展开根节点，之后尊重用户的折叠状态
  useEffect(() => {
    if (seededDirs.current || dirTree.length === 0) return
    seededDirs.current = true
    setExpandedDirs(dirTree.map((node) => node.path))
  }, [dirTree])

  // 换库后标签与文件夹都是全新的，折叠/展开状态回到默认，别把上一个库的状态带过去
  useEffect(() => {
    setTagsExpanded(false)
    setExpandedFolders([])
    setAddingParent(null)
    setRenaming(null)
    setFolderMenu(null)
    setFolderDrop(null)
  }, [library])

  const toggleDir = (path: string): void => {
    setExpandedDirs((prev) => (prev.includes(path) ? prev.filter((item) => item !== path) : [...prev, path]))
  }

  const isLibraryDrag = (e: ReactDragEvent): boolean =>
    e.dataTransfer.types.includes('application/x-imagenest-items')

  const dragOver = (key: string) => (e: ReactDragEvent) => {
    if (!isLibraryDrag(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    if (dropTarget !== key) setDropTarget(key)
  }

  const dragLeave = (key: string) => () => {
    setDropTarget((current) => (current === key ? null : current))
  }

  const drop = (target: { folderId?: number; tagId?: number }) => (e: ReactDragEvent) => {
    if (!isLibraryDrag(e)) return
    e.preventDefault()
    e.stopPropagation()
    setDropTarget(null)
    try {
      const ids = JSON.parse(e.dataTransfer.getData('application/x-imagenest-items')) as number[]
      if (Array.isArray(ids) && ids.length) onDropItems(ids, target)
    } catch {
      /* 不是库内拖拽就忽略 */
    }
  }

  /* ── 文件夹树 ── */

  const folderChildren = useMemo(() => {
    const ids = new Set(folders.map((folder) => folder.id))
    const children = new Map<number, FolderType[]>()
    for (const folder of folders) {
      // 父级被删或不存在时按顶层处理，别让孤儿节点从侧栏消失
      const parent = folder.parentId != null && ids.has(folder.parentId) ? folder.parentId : 0
      const list = children.get(parent) ?? []
      list.push(folder)
      children.set(parent, list)
    }
    return children
  }, [folders])
  const foldersOf = (parentId: number | null): FolderType[] =>
    folderChildren.get(parentId ?? 0) ?? []

  const isFolderDrag = (event: ReactDragEvent): boolean =>
    event.dataTransfer.types.includes('application/x-imagenest-folder')

  /** 行的上 1/3 排到前面，下 1/3 排到后面，中间变成子文件夹 */
  const folderZoneAt = (event: ReactDragEvent): 'before' | 'into' | 'after' => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const ratio = (event.clientY - rect.top) / Math.max(1, rect.height)
    return ratio < 0.3 ? 'before' : ratio > 0.7 ? 'after' : 'into'
  }

  const dragOverFolder = (folderId: number) => (event: ReactDragEvent) => {
    if (!isFolderDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    const zone = folderZoneAt(event)
    setFolderDrop((current) =>
      current?.id === folderId && current.zone === zone ? current : { id: folderId, zone }
    )
  }

  const dropFolderOn = (folder: FolderType) => (event: ReactDragEvent) => {
    if (!isFolderDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    setFolderDrop(null)
    const dragId = Number(event.dataTransfer.getData('application/x-imagenest-folder'))
    if (!Number.isFinite(dragId) || !dragId || dragId === folder.id) return
    const zone = folderZoneAt(event)
    if (zone === 'into') {
      onMoveFolder(dragId, folder.id, foldersOf(folder.id).filter((f) => f.id !== dragId).length)
      return
    }
    const parentId = folder.parentId
    const siblings = foldersOf(parentId).filter((f) => f.id !== dragId)
    const at = siblings.findIndex((f) => f.id === folder.id)
    if (at < 0) return
    onMoveFolder(dragId, parentId, zone === 'before' ? at : at + 1)
  }

  /** 拖到「文件夹」分区标题上：移回顶层末尾 */
  const dragOverFolderRoot = (event: ReactDragEvent): void => {
    if (!isFolderDrag(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }

  const dropFolderRoot = (event: ReactDragEvent): void => {
    if (!isFolderDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    const dragId = Number(event.dataTransfer.getData('application/x-imagenest-folder'))
    if (!Number.isFinite(dragId) || !dragId) return
    onMoveFolder(dragId, null, foldersOf(null).filter((f) => f.id !== dragId).length)
  }

  const renderFolderTree = (folder: FolderType, depth: number): ReactNode => {
    const children = foldersOf(folder.id)
    const open = expandedFolders.includes(folder.id)
    const active = filter.folderId === folder.id
    const isRenaming = renaming?.id === folder.id
    const zone = folderDrop?.id === folder.id ? folderDrop.zone : null
    return (
      <div key={folder.id}>
        <div
          role="button"
          tabIndex={0}
          aria-current={active ? 'true' : undefined}
          className={`side-item group ${active ? 'active' : ''} ${
            zone === 'into' ? 'ring-1 ring-[var(--accent)] bg-[var(--panel-3)]' : ''
          } ${zone === 'before' ? 'shadow-[inset_0_2px_0_var(--accent)]' : ''} ${
            zone === 'after' ? 'shadow-[inset_0_-2px_0_var(--accent)]' : ''
          }`}
          style={{ paddingLeft: 6 + depth * 12 }}
          data-folder-id={folder.id}
          draggable={!isRenaming}
          onDragStart={(event) => {
            event.dataTransfer.setData('application/x-imagenest-folder', String(folder.id))
            event.dataTransfer.effectAllowed = 'move'
          }}
          onDragOver={(event) => {
            if (isFolderDrag(event)) dragOverFolder(folder.id)(event)
            else dragOver(`folder-${folder.id}`)(event)
          }}
          onDragLeave={() => {
            setFolderDrop((current) => (current?.id === folder.id ? null : current))
            dragLeave(`folder-${folder.id}`)()
          }}
          onDrop={(event) => {
            if (isFolderDrag(event)) dropFolderOn(folder)(event)
            else drop({ folderId: folder.id })(event)
          }}
          onClick={() => {
            if (isRenaming) return
            onFilter({ sort: filter.sort, folderId: folder.id })
          }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              if (!isRenaming) onFilter({ sort: filter.sort, folderId: folder.id })
            }
          }}
          title={t('shell.sidebar.folder.title', { name: folder.name, note: folder.note ? ` · ${folder.note}` : '' })}
          onContextMenu={(event) => {
            event.preventDefault()
            setFolderMenu({ x: event.clientX, y: event.clientY, folder })
          }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? t('shell.sidebar.dir.collapse', { name: folder.name }) : t('shell.sidebar.dir.expand', { name: folder.name })}
              className="-mx-1.5 h-6 w-6 grid place-items-center text-[var(--faint)] shrink-0"
              onClick={(event) => {
                event.stopPropagation()
                setExpandedFolders((prev) =>
                  prev.includes(folder.id)
                    ? prev.filter((id) => id !== folder.id)
                    : [...prev, folder.id]
                )
              }}
              title={open ? t('shell.sidebar.folder.collapseChildren') : t('shell.sidebar.folder.expandChildren')}
            >
              <SidebarChevron open={open} />
            </button>
          ) : (
            <span className="w-3 shrink-0" />
          )}
          {folder.coverItemId ? (
            <img
              src={thumbUrl(folder.coverItemId, 'low')}
              alt=""
              draggable={false}
              className="h-[15px] w-[15px] shrink-0 rounded-[var(--r-1)] object-cover"
              onError={(event) => {
                event.currentTarget.style.visibility = 'hidden'
              }}
            />
          ) : (
            <Folder size={14} strokeWidth={1.75} />
          )}
          {isRenaming ? (
            <input
              autoFocus
              className="input h-5 min-w-0 flex-1 fs-2"
              value={renaming.name}
              onChange={(event) => setRenaming({ id: folder.id, name: event.target.value })}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitRename()
                if (event.key === 'Escape') setRenaming(null)
              }}
              onBlur={commitRename}
            />
          ) : (
            <span className="truncate">{folder.name}</span>
          )}
          <span className={`count ${active ? 'group-hover:hidden' : ''}`}>{folder.count}</span>
          {active && (
            <button
              type="button"
              aria-label={t('shell.sidebar.folder.clearAria', { name: folder.name })}
              className="hidden group-hover:block ml-auto text-[var(--faint)] hover:text-[var(--accent-emphasis)]"
              title={t('shell.sidebar.folder.clearTitle')}
              onClick={(event) => {
                event.stopPropagation()
                onFilter({ sort: filter.sort })
              }}
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          )}
        </div>
        {open && children.map((child) => renderFolderTree(child, depth + 1))}
      </div>
    )
  }

  const tagIds = filter.tagIds ?? []
  const facetPicked = filter.facets ?? {}
  const hasFacetFilter = Object.values(facetPicked).some((list) => list.length > 0)
  const isAll =
    !filter.folderId &&
    tagIds.length === 0 &&
    !hasFacetFilter &&
    !filter.missing &&
    !filter.dir &&
    !filter.errors &&
    !filter.trashed &&
    !filter.pickAction

  /** 只比较筛选条件本身（忽略排序），用来判断哪个智能文件夹正生效 */
  const filterKey = (value: FilterState | SmartFolder['filter']): string =>
    JSON.stringify({
      query: value.query ?? '',
      folderId: value.folderId ?? null,
      dir: value.dir ?? null,
      tagIds: [...(value.tagIds ?? [])].sort((a, b) => a - b),
      // 维度筛选也纳入比较，否则同一张智能文件夹在不同维度下都会亮
      facets: Object.fromEntries(
        Object.entries(value.facets ?? {})
          .map(([key, list]) => [key, [...list].sort((a, b) => a - b)] as const)
          .sort(([a], [b]) => a.localeCompare(b))
      ),
      orientation: value.orientation ?? null,
      colorFamily: value.colorFamily ?? null,
      minRating: value.minRating ?? 0,
      flag: value.flag ?? 0,
      pickAction: value.pickAction ?? null,
      pickSessionId: value.pickSessionId ?? null,
      missing: Boolean(value.missing),
      errors: Boolean(value.errors)
    })

  const activeSmartId =
    smarts.find((smart) => filterKey(smart.filter) === filterKey(filter))?.id ?? null

  const commitFolder = (): void => {
    const value = name.trim()
    const parentId = addingParent
    if (value) onCreateFolder(value, parentId)
    // 建在某个父级下时把它展开，否则新文件夹藏在收起的分支里看不见
    if (value && parentId !== null) {
      setExpandedFolders((prev) => (prev.includes(parentId) ? prev : [...prev, parentId]))
    }
    setName('')
    setAdding(false)
    setAddingParent(null)
  }

  const cancelFolder = (): void => {
    setName('')
    setAdding(false)
    setAddingParent(null)
  }

  const commitRename = (): void => {
    if (!renaming) return
    const value = renaming.name.trim()
    const current = folders.find((folder) => folder.id === renaming.id)?.name
    if (value && value !== current) onRenameFolder(renaming.id, value)
    setRenaming(null)
  }

  const toggleTag = (id: number): void => {
    const next = tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id]
    onFilter({ ...filter, tagIds: next, folderId: null })
  }

  const unselectTag = (id: number): void => {
    onFilter({ ...filter, tagIds: tagIds.filter((t) => t !== id) })
  }

  /** 选中/取消某个维度的取值；同一维度内多选取 OR，跨维度取 AND */
  const toggleFacetValue = (facetId: string, valueId: number): void => {
    const current = facetPicked[facetId] ?? []
    const next = current.includes(valueId)
      ? current.filter((id) => id !== valueId)
      : [...current, valueId]
    const facets = { ...facetPicked }
    if (next.length > 0) facets[facetId] = next
    else delete facets[facetId]
    onFilter({ ...filter, facets, folderId: null })
  }

  const toggleFacetOpen = (facetId: string): void =>
    setExpandedFacets((prev) =>
      prev.includes(facetId) ? prev.filter((id) => id !== facetId) : [...prev, facetId]
    )

  /**
   * 统一的多级筛选树：维度不是单独开关，而是树上的父节点；
   * 维度取值本身就是标签，所以和普通标签共用同一套展开、选中与嵌套规则。
   */
  const { childrenOf, facetTags } = useMemo(() => {
    const known = new Set(tags.map((tag) => tag.id))
    const children = new Map<number, Tag[]>()
    for (const tag of tags) {
      const parent = tag.parentId != null && known.has(tag.parentId) ? tag.parentId : 0
      const list = children.get(parent) ?? []
      list.push(tag)
      children.set(parent, list)
    }
    const byFacet = new Map<string, Tag[]>()
    for (const tag of tags) {
      if (!tag.facetId) continue
      const list = byFacet.get(tag.facetId) ?? []
      list.push(tag)
      byFacet.set(tag.facetId, list)
    }
    return { childrenOf: children, facetTags: byFacet }
  }, [tags])

  /** 普通标签的子节点；维度取值只挂在所属维度下面，避免重复出现 */
  const subTagsOf = (id: number): Tag[] =>
    (childrenOf.get(id) ?? []).filter((tag) => !tag.facetId)

  const isTagDrag = (event: ReactDragEvent): boolean =>
    event.dataTransfer.types.includes('application/x-imagenest-tag')

  const dragOverTag = (key: string) => (event: ReactDragEvent) => {
    if (!isTagDrag(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dropTarget !== key) setDropTarget(key)
  }

  /** 把拖起的标签挂到 parentId 下；null 表示移回顶层 */
  const dropTagOn = (parentId: number | null) => (event: ReactDragEvent) => {
    if (!isTagDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    setDropTarget(null)
    const childId = Number(event.dataTransfer.getData('application/x-imagenest-tag'))
    if (Number.isFinite(childId) && childId && childId !== parentId) {
      void onTagNest(childId, parentId)
    }
  }

  const renderTagTree = (tag: Tag, depth: number): ReactNode => {
    const children = subTagsOf(tag.id)
    const collapsed = collapsedTags.includes(tag.id)
    const active = tagIds.includes(tag.id)
    const key = `tag-${tag.id}`
    return (
      <div key={tag.id}>
        <div
          role="button"
          tabIndex={0}
          aria-current={active ? 'true' : undefined}
          className={`side-item group ${active ? 'active' : ''} ${
            dropTarget === key ? 'ring-1 ring-[var(--accent)] bg-[var(--panel-3)]' : ''
          }`}
          style={{ paddingLeft: 6 + depth * 12 }}
          onClick={() => toggleTag(tag.id)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              toggleTag(tag.id)
            }
          }}
          title={t('shell.sidebar.tag.title', { name: tag.name })}
          draggable
          onDragStart={(event) => {
            event.dataTransfer.setData('application/x-imagenest-tag', String(tag.id))
            event.dataTransfer.effectAllowed = 'move'
          }}
          onContextMenu={(event) => {
            event.preventDefault()
            setMenu({
              x: event.clientX,
              y: event.clientY,
              kind: t('shell.sidebar.kind.tag'),
              onDelete: () => onDeleteTag(tag.id)
            })
          }}
          onDragOver={(event) => {
            if (isTagDrag(event)) dragOverTag(key)(event)
            else dragOver(key)(event)
          }}
          onDragLeave={dragLeave(key)}
          onDrop={(event) => {
            if (isTagDrag(event)) dropTagOn(tag.id)(event)
            else drop({ tagId: tag.id })(event)
          }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-label={collapsed ? t('shell.sidebar.tag.expand', { name: tag.name }) : t('shell.sidebar.tag.collapse', { name: tag.name })}
              className="-mx-1.5 h-6 w-6 grid place-items-center text-[var(--faint)] shrink-0"
              onClick={(event) => {
                event.stopPropagation()
                setCollapsedTags((prev) =>
                  prev.includes(tag.id) ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]
                )
              }}
              title={collapsed ? t('shell.sidebar.tag.expandChildren') : t('shell.sidebar.tag.collapseChildren')}
            >
              <SidebarChevron open={!collapsed} />
            </button>
          ) : (
            <span className="w-3 shrink-0" />
          )}
          <span className="truncate">{tag.name}</span>
          <span className={`count ${active ? 'group-hover:hidden' : ''}`}>{tag.count}</span>
          {active && (
            <button
              type="button"
              aria-label={t('shell.sidebar.tag.clearAria', { name: tag.name })}
              className="hidden group-hover:block ml-auto text-[var(--faint)] hover:text-[var(--accent-emphasis)]"
              title={t('shell.sidebar.tag.clearTitle')}
              onClick={(event) => {
                event.stopPropagation()
                unselectTag(tag.id)
              }}
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          )}
        </div>
        {!collapsed && children.map((child) => renderTagTree(child, depth + 1))}
      </div>
    )
  }

  /** 维度节点：和普通标签在同一棵树上，展开后列出取值，取值下面还能继续挂子标签 */
  const renderFacetNode = (facet: Facet): ReactNode => {
    const picked = facetPicked[facet.id] ?? []
    const open = expandedFacets.includes(facet.id)
    const values = facetTags.get(facet.id) ?? []
    return (
      <div key={facet.id}>
        <div
          role="button"
          tabIndex={0}
          aria-current={picked.length > 0 ? 'true' : undefined}
          aria-expanded={open}
          className={`side-item hover:bg-[var(--panel-2)] ${
            picked.length > 0 ? 'active' : ''
          }`}
          style={{ paddingLeft: 12 }}
          onClick={() => toggleFacetOpen(facet.id)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              toggleFacetOpen(facet.id)
            }
          }}
          title={picked.length > 0 ? t('shell.sidebar.facet.titlePicked', { name: facet.name, count: picked.length }) : t('shell.sidebar.facet.titleExpand', { name: facet.name })}
        >
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? t('shell.sidebar.facet.collapseAria', { name: facet.name }) : t('shell.sidebar.facet.expandAria', { name: facet.name })}
            className="-mx-1.5 h-6 w-6 grid place-items-center text-[var(--faint)] shrink-0 opacity-100"
            onClick={(event) => {
              event.stopPropagation()
              toggleFacetOpen(facet.id)
            }}
            title={open ? t('shell.sidebar.facet.collapseValues') : t('shell.sidebar.facet.expandValues')}
          >
            <SidebarChevron open={open} />
          </button>
          <Layers size={14} strokeWidth={1.75} />
          <span className="truncate">{facet.name}</span>
          <span className={`count ${picked.length > 0 ? 'text-[var(--accent-emphasis)]' : ''}`}>
            {picked.length > 0 ? `${picked.length}/${values.length}` : values.length}
          </span>
        </div>
        {open &&
          values.map((value) => {
            const active = picked.includes(value.id)
            const children = subTagsOf(value.id)
            const collapsed = collapsedTags.includes(value.id)
            return (
              <div key={value.id}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-current={active ? 'true' : undefined}
                  className={`side-item ${active ? 'active' : ''}`}
                  style={{ paddingLeft: 18 }}
                  onClick={() => toggleFacetValue(facet.id, value.id)}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      toggleFacetValue(facet.id, value.id)
                    }
                  }}
                  title={t('shell.sidebar.facet.valueTitle', { facet: facet.name, value: value.name })}
                >
                  {children.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={!collapsed}
                      aria-label={collapsed ? t('shell.sidebar.dir.expand', { name: value.name }) : t('shell.sidebar.dir.collapse', { name: value.name })}
                      className="-mx-1.5 h-6 w-6 grid place-items-center text-[var(--faint)] shrink-0"
                      onClick={(event) => {
                        event.stopPropagation()
                        setCollapsedTags((prev) =>
                          prev.includes(value.id)
                            ? prev.filter((id) => id !== value.id)
                            : [...prev, value.id]
                        )
                      }}
                      title={collapsed ? t('shell.sidebar.tag.expandChildren') : t('shell.sidebar.tag.collapseChildren')}
                    >
                      <SidebarChevron open={!collapsed} />
                    </button>
                  ) : (
                    <span className="w-3 shrink-0" />
                  )}
                  <span className="truncate">{value.name}</span>
                  <span className="count">{value.count}</span>
                </div>
                {!collapsed && children.map((child) => renderTagTree(child, 2))}
              </div>
            )
          })}
        {open && values.length === 0 && (
          <div className="px-2 py-1 pl-[18px] fs-2 text-[var(--faint)]">
            {t('shell.sidebar.facet.empty')}
          </div>
        )}
      </div>
    )
  }

  /** 摄影功能：manage 模式下没长出来的收进「更多」，点开一次后常驻主导航 */
  const photoNav = [
    {
      key: 'clientPicked' as GrownFeature,
      label: t('shell.sidebar.nav.clientPicked'),
      title: t('shell.sidebar.nav.clientPickedTitle'),
      icon: <UserCheck size={14} strokeWidth={1.75} />,
      count: stats.clientPicked,
      active: Boolean(filter.pickAction),
      visible: stats.clientPicked > 0,
      open: () => onFilter({ sort: filter.sort, pickAction: filter.pickAction ? undefined : 'any' })
    },
    {
      key: 'delivery' as GrownFeature,
      label: t('shell.sidebar.nav.delivery'),
      title: t('shell.sidebar.nav.deliveryTitle'),
      icon: <Send size={14} strokeWidth={1.75} />,
      count: 0,
      active: false,
      visible: true,
      open: onPickDelivery
    }
  ].filter((entry) => entry.visible)
  const isGrown = (key: GrownFeature): boolean =>
    useCase === 'pro' || grownFeatures.includes(key)
  const primaryNav = photoNav.filter((entry) => isGrown(entry.key))
  const moreNav = photoNav.filter((entry) => !isGrown(entry.key))
  /** manage 模式且没长出来时，标签区不再混排人像分类 */
  const showFacets = isGrown('facets')
  /** 顶层标签默认只露前 10 个，避免侧栏被长标签列表占满 */
  const topTags = subTagsOf(0)
  const shownTags = tagsExpanded ? topTags : topTags.slice(0, 10)

  return (
    <aside
      className="shrink-0 bg-[var(--chrome)] flex flex-col min-h-0 overflow-x-hidden"
      style={{ width: 'var(--sidebar-w, 236px)' }}
    >
      <div className="px-4 pt-3 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <div className="truncate fs-3 font-bold" title={library}>
              {libraryName}
            </div>
            {filter.dir && !samePath(filter.dir, library) && (
              <div className="mt-0.5 truncate fs-1 text-[var(--faint)]" title={filter.dir}>
                {folderName(filter.dir)}
              </div>
            )}
          </div>
          <button className="btn btn-sm btn-ghost px-1.5 shrink-0" title={t('shell.library.switch')} onClick={onSwitch}>
            <ArrowLeftRight size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        <button
          type="button"
          aria-current={isAll ? 'true' : undefined}
          className={`side-item w-full border-0 bg-transparent text-left ${isAll ? 'active' : ''}`}
          onClick={() => onFilter({ sort: filter.sort })}
        >
          <Images size={14} strokeWidth={1.75} />
          {t('shell.sidebar.nav.allPhotos')}
          <span className="count">{stats.total}</span>
        </button>
        <button
          type="button"
          className="side-item w-full border-0 bg-transparent text-left"
          onClick={onPortrait}
          title={t('shell.sidebar.nav.portraitTitle')}
        >
          <Camera size={14} strokeWidth={1.75} />
          {t('shell.sidebar.nav.portrait')}
        </button>

        {primaryNav.map((entry) => (
          <button
            key={entry.key}
            type="button"
            aria-current={entry.active ? 'true' : undefined}
            className={`side-item w-full border-0 bg-transparent text-left ${
              entry.active ? 'active' : ''
            }`}
            onClick={entry.open}
            title={entry.title}
          >
            {entry.icon}
            {entry.label}
            {entry.count > 0 && <span className="count">{entry.count}</span>}
          </button>
        ))}

        {stats.missing > 0 && (
          <button
            type="button"
            aria-current={filter.missing ? 'true' : undefined}
            className={`side-item w-full border-0 bg-transparent text-left ${
              filter.missing ? 'active' : ''
            }`}
            onClick={() => onFilter({ sort: filter.sort, missing: true })}
            title={t('shell.sidebar.nav.missingTitle')}
          >
            <TriangleAlert size={14} strokeWidth={1.75} />
            {t('shell.sidebar.nav.missing')}
            <span className="count">{stats.missing}</span>
          </button>
        )}

        {stats.errors > 0 && (
          <button
            type="button"
            aria-current={filter.errors ? 'true' : undefined}
            className={`side-item w-full border-0 bg-transparent text-left ${
              filter.errors ? 'active' : ''
            }`}
            onClick={() => onFilter({ sort: filter.sort, errors: true })}
            title={t('shell.sidebar.nav.errorsTitle')}
          >
            <TriangleAlert size={14} strokeWidth={1.75} />
            {t('shell.sidebar.nav.errors')}
            <span className="count">{stats.errors}</span>
          </button>
        )}

        {stats.trashed > 0 && (
          <button
            type="button"
            aria-current={filter.trashed ? 'true' : undefined}
            className={`side-item w-full border-0 bg-transparent text-left ${
              filter.trashed ? 'active' : ''
            }`}
            onClick={() => onFilter({ sort: filter.sort, trashed: true })}
            title={t('shell.sidebar.nav.trashTitle')}
          >
            <Trash2 size={14} strokeWidth={1.75} />
            {t('shell.sidebar.nav.trash')}
            <span className="count">{stats.trashed}</span>
          </button>
        )}

        {/* 导航段结束：下面开始是库内容，两段之间用分隔线断开 */}
        <div className="my-2.5 border-t border-[var(--border)]" />

        {moreNav.length > 0 && (
          <>
            <button
              type="button"
              aria-expanded={moreFeaturesOpen}
              className="section-title w-full border-0 bg-transparent text-left cursor-pointer select-none hover:text-[var(--muted)]"
              onClick={() => setMoreFeaturesOpen((open) => !open)}
              title={moreFeaturesOpen ? t('shell.sidebar.more.collapse') : t('shell.sidebar.more.expand')}
            >
              <SidebarChevron open={moreFeaturesOpen} />
              <span className="ml-1">{t('shell.sidebar.more.title')}</span>
              <span className="ml-auto fs-1">{moreNav.length}</span>
            </button>
            {moreFeaturesOpen &&
              moreNav.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  className="side-item w-full border-0 bg-transparent text-left"
                  onClick={() => {
                    onGrowFeature(entry.key)
                    entry.open()
                  }}
                  title={t('shell.sidebar.more.itemTitle', { title: entry.title })}
                >
                  {entry.icon}
                  {entry.label}
                  {entry.count > 0 && <span className="count">{entry.count}</span>}
                </button>
              ))}
          </>
        )}

        <button
          type="button"
          aria-expanded={dirsOpen}
          className="section-title w-full border-0 bg-transparent text-left cursor-pointer select-none hover:text-[var(--muted)]"
          onClick={() => setDirsOpen((open) => !open)}
          title={dirsOpen ? t('shell.sidebar.sourceDirs.collapse') : t('shell.sidebar.sourceDirs.expand')}
        >
          <SidebarChevron open={dirsOpen} />
          <span className="ml-1">{t('shell.sidebar.sourceDirs.title')}</span>
          <span className="ml-auto fs-1">{dirTree.length}</span>
        </button>
        {dirsOpen &&
          (dirTree.length === 0 ? (
            <div className="px-2 py-1 fs-2 text-[var(--faint)]">
              {t('shell.sidebar.sourceDirs.hint')}
            </div>
          ) : (
            <DirRows
              nodes={dirTree}
              depth={0}
              current={filter.dir}
              expanded={expandedDirs}
              onToggle={toggleDir}
              onPick={(path) => onFilter({ sort: filter.sort, dir: path })}
            />
          ))}

        <div
          role="button"
          tabIndex={0}
          aria-expanded={openSections.folders}
          className="section-title mt-3 cursor-pointer select-none hover:text-[var(--muted)]"
          onClick={() => toggleSection('folders')}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              toggleSection('folders')
            }
          }}
          title={openSections.folders ? t('shell.sidebar.folders.collapse') : t('shell.sidebar.folders.expand')}
          onDragOver={dragOverFolderRoot}
          onDrop={dropFolderRoot}
        >
          <SidebarChevron open={openSections.folders} />
          <span className="ml-1">{t('shell.sidebar.folders.title')}</span>
          <span className="ml-auto fs-1">{folders.length}</span>
          <button
            type="button"
            aria-label={t('shell.sidebar.folders.new')}
            className="btn btn-ghost h-5 px-1 ml-1"
            onClick={(event) => {
              event.stopPropagation()
              setAdding(true)
              setAddingParent(null)
            }}
            title={t('shell.sidebar.folders.new')}
          >
            <Plus size={14} strokeWidth={1.75} />
          </button>
        </div>

        {openSections.folders && adding && (
          <div className="px-1 pb-1">
            <input
              autoFocus
              className="input w-full h-7 fs-2"
              placeholder={addingParent !== null ? t('shell.sidebar.folders.newIn', { name: folders.find((folder) => folder.id === addingParent)?.name ?? '' }) : t('shell.sidebar.folders.newName')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitFolder()
                if (e.key === 'Escape') cancelFolder()
              }}
              onBlur={commitFolder}
            />
            {addingParent !== null && (
              <button
                className="mt-1 fs-1 text-[var(--faint)] hover:text-[var(--text)]"
                onMouseDown={(event) => {
                  // 别让输入框先 blur 提交，再取消
                  event.preventDefault()
                  cancelFolder()
                }}
              >
                {t('shell.sidebar.folders.cancel')}
              </button>
            )}
          </div>
        )}

        {openSections.folders && foldersOf(null).map((folder) => renderFolderTree(folder, 0))}

        {openSections.folders && folders.length === 0 && !adding && (
          <div className="px-2 py-1 fs-2 text-[var(--faint)]">{t('shell.sidebar.folders.empty')}</div>
        )}

        <button
          type="button"
          aria-expanded={openSections.tags}
          className={`section-title mt-3 w-full border-0 bg-transparent text-left cursor-pointer select-none hover:text-[var(--muted)] ${
            dropTarget === 'tag-root' ? 'ring-1 ring-[var(--accent)]' : ''
          }`}
          onClick={() => toggleSection('tags')}
          title={openSections.tags ? t('shell.sidebar.tags.collapse') : t('shell.sidebar.tags.expand')}
          onDragOver={dragOverTag('tag-root')}
          onDragLeave={dragLeave('tag-root')}
          onDrop={dropTagOn(null)}
        >
          <SidebarChevron open={openSections.tags} />
          <span className="ml-1">{t('shell.sidebar.tags.title')}</span>
          <span className="ml-auto fs-1">
            {(showFacets ? facets.length : 0) + subTagsOf(0).length}
          </span>
        </button>

        {/* 同一棵筛选树：普通标签与维度节点混在一起，层级一致、交互一致 */}
        {openSections.tags && shownTags.map((tag) => renderTagTree(tag, 0))}
        {openSections.tags && topTags.length > 10 && (
          <button
            className="mt-2 flex w-full items-center gap-1 border-t border-[var(--border)] px-2 pb-0.5 pt-1.5 text-left fs-2 text-[var(--muted)] hover:text-[var(--accent-emphasis)]"
            onClick={() => setTagsExpanded((open) => !open)}
            title={tagsExpanded ? t('shell.sidebar.tags.collapseAll') : t('shell.sidebar.tags.expandAll')}
          >
            <span className="truncate">
              {tagsExpanded ? t('shell.sidebar.tags.collapseAll') : t('shell.sidebar.tags.all', { count: topTags.length })}
            </span>
            <ChevronRight size={12} strokeWidth={1.75} className="shrink-0" />
          </button>
        )}
        {openSections.tags && showFacets && facets.map((facet) => renderFacetNode(facet))}
        {openSections.tags && !showFacets && facets.length > 0 && (
          <div className="px-2 py-1 fs-2 text-[var(--faint)]">
            {t('shell.sidebar.tags.portraitMoved')}
          </div>
        )}
        {openSections.tags && tags.length === 0 && facets.length === 0 && (
          <div className="px-2 py-1 fs-2 text-[var(--faint)]">{t('shell.sidebar.tags.empty')}</div>
        )}

        <button
          type="button"
          aria-expanded={openSections.smarts}
          className="section-title mt-3 w-full border-0 bg-transparent text-left cursor-pointer select-none hover:text-[var(--muted)]"
          onClick={() => toggleSection('smarts')}
          title={openSections.smarts ? t('shell.sidebar.smarts.collapse') : t('shell.sidebar.smarts.expand')}
        >
          <SidebarChevron open={openSections.smarts} />
          <span className="ml-1">{t('shell.sidebar.smarts.title')}</span>
          <span className="ml-auto fs-1">{smarts.length}</span>
        </button>
        {openSections.smarts &&
          smarts.map((smart) => (
            <div
              key={smart.id}
              role="button"
              tabIndex={0}
              aria-current={activeSmartId === smart.id ? 'true' : undefined}
              className={`side-item group ${activeSmartId === smart.id ? 'active' : ''}`}
              title={t('shell.sidebar.smarts.itemTitle', { name: smart.name })}
              onClick={() => onFilter({ ...smart.filter, sort: smart.filter.sort ?? filter.sort })}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onFilter({ ...smart.filter, sort: smart.filter.sort ?? filter.sort })
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                setMenu({
                  x: event.clientX,
                  y: event.clientY,
                  kind: t('shell.sidebar.kind.smart'),
                  onDelete: () => onDeleteSmart(smart.id)
                })
              }}
            >
              <Sparkles size={14} strokeWidth={1.75} />
              <span className="truncate">{smart.name}</span>
              {activeSmartId === smart.id && (
                <button
                  type="button"
                  aria-label={t('shell.sidebar.smarts.clearAria', { name: smart.name })}
                  className="hidden group-hover:block ml-auto text-[var(--faint)] hover:text-[var(--accent-emphasis)]"
                  title={t('shell.sidebar.smarts.clearTitle')}
                  onClick={(event) => {
                    event.stopPropagation()
                    onFilter({ sort: filter.sort })
                  }}
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              )}
            </div>
          ))}
        {openSections.smarts && smarts.length === 0 && (
          <div className="px-2 py-1 fs-2 text-[var(--faint)]">{t('shell.sidebar.smarts.empty')}</div>
        )}
        {/* 工具段：低频入口全部收在这里，默认不展开 */}
        <div className="my-2.5 border-t border-[var(--border)]" />
        <button
          type="button"
          aria-expanded={toolsOpen}
          className="section-title w-full border-0 bg-transparent text-left cursor-pointer select-none hover:text-[var(--muted)]"
          onClick={() => setToolsOpen((open) => !open)}
          title={toolsOpen ? t('shell.sidebar.tools.collapse') : t('shell.sidebar.tools.expand')}
        >
          <SidebarChevron open={toolsOpen} />
          <span className="ml-1">{t('shell.sidebar.tools.title')}</span>
          <Wrench size={14} strokeWidth={1.75} className="ml-auto opacity-70" />
        </button>
        {toolsOpen && (
          <>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onEquipment}
              title={t('shell.sidebar.tools.equipmentTitle')}
            >
              <Camera size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.equipment')}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onIndexClip}
              title={t('shell.sidebar.tools.semanticTitle')}
            >
              <Sparkles size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.semantic')}
              <span className="ml-auto fs-1 text-[var(--faint)] tabular-nums">
                {!clipStatus
                  ? ''
                  : !clipStatus.modelReady
                    ? t('shell.sidebar.tools.semanticNotDownloaded')
                    : clipStatus.running
                      ? t('shell.sidebar.tools.semanticRunning')
                      : `${clipStatus.indexed}/${clipStatus.total}`}
              </span>
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onAutoTag}
              title={t('shell.sidebar.tools.autoTagTitle')}
            >
              <TagIcon size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.autoTag')}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onRelocate}
              title={lastRelocateDir ? t('shell.sidebar.tools.relocateTitleLast', { dir: lastRelocateDir }) : t('shell.sidebar.tools.relocateTitle')}
            >
              <TriangleAlert size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.relocate')}
              {lastRelocateDir && (
                <span className="ml-auto max-w-[96px] truncate fs-1 text-[var(--faint)]">
                  {folderName(lastRelocateDir)}
                </span>
              )}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onBackup}
              title={t('shell.sidebar.tools.backupTitle')}
            >
              <Archive size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.backup')}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onRestore}
              title={t('shell.sidebar.tools.restoreTitle')}
            >
              <RefreshCw size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.restore')}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onAutoBackup}
              title={t('shell.sidebar.tools.autoBackupTitle')}
            >
              <Clock size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.autoBackup')}
            </button>
            <button
              type="button"
              className="side-item w-full border-0 bg-transparent text-left"
              onClick={onExport}
              title={t('shell.sidebar.tools.exportCsvTitle')}
            >
              <FileSpreadsheet size={14} strokeWidth={1.75} />
              {t('shell.sidebar.tools.exportCsv')}
            </button>
          </>
        )}
      </div>

      <div className="relative flex items-center gap-1.5 p-2 border-t border-[var(--border)]">
        <button
          className={`btn flex-1 justify-center ${stats.total === 0 ? 'btn-primary' : ''}`}
          onClick={onImportFiles}
          title={stats.total === 0 ? t('shell.sidebar.import.first') : t('shell.sidebar.import.more')}
        >
          <Upload size={16} strokeWidth={1.75} /> {t('shell.sidebar.import.button')}
        </button>
        <button
          className={`btn px-2 ${moreOpen ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''}`}
          onClick={() => setMoreOpen((open) => !open)}
          title={t('shell.sidebar.moreActions')}
        >
          <MoreHorizontal size={16} strokeWidth={1.75} />
        </button>

        {moreOpen && (
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setMoreOpen(false)} />
            <div className="absolute bottom-[46px] left-2 right-2 z-[61] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]">
              {[
                {
                  key: 'sync',
                  label: t('shell.sidebar.more.sync'),
                  title: t('shell.sidebar.more.syncTitle'),
                  icon: <RefreshCw size={14} strokeWidth={1.75} />,
                  run: onSync
                },
                {
                  key: 'folder',
                  label: t('shell.sidebar.more.importFolder'),
                  title: t('shell.sidebar.more.importFolderTitle'),
                  icon: <FolderPlus size={14} strokeWidth={1.75} />,
                  run: onImportFolder
                },
                {
                  key: 'rescan',
                  label: t('shell.sidebar.more.rescan'),
                  title: t('shell.sidebar.more.rescanTitle'),
                  icon: <RefreshCw size={14} strokeWidth={1.75} />,
                  run: onRescan
                },
                {
                  key: 'duplicates',
                  label: t('shell.sidebar.more.duplicates'),
                  title: t('shell.sidebar.more.duplicatesTitle'),
                  icon: <Copy size={14} strokeWidth={1.75} />,
                  run: onDuplicates
                },
                {
                  key: 'settings',
                  label: t('shell.sidebar.more.settings'),
                  title: t('shell.sidebar.more.settingsTitle'),
                  icon: <SettingsIcon size={14} strokeWidth={1.75} />,
                  run: onSettings
                }
              ].map((entry) => (
                <button
                  key={entry.key}
                  className="menu-item"
                  onClick={() => {
                    setMoreOpen(false)
                    entry.run()
                  }}
                  title={entry.title}
                >
                  {entry.icon}
                  {entry.label}
                </button>
              ))}
              <div className="mt-1 border-t border-[var(--border)] px-2.5 py-1.5 fs-1 text-[var(--faint)]">
                {t('shell.sidebar.stats', { tags: stats.tags, folders: stats.folders })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 文件夹菜单：新建子级、重命名、封面与删除 */}
      {folderMenu && (
        <div
          className="fixed inset-0 z-[70]"
          onClick={() => setFolderMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault()
            setFolderMenu(null)
          }}
        >
          <div
            className="absolute min-w-[172px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]"
            style={{
              left: Math.min(folderMenu.x, Math.max(8, window.innerWidth - 188)),
              top: Math.min(folderMenu.y, Math.max(8, window.innerHeight - 176))
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="px-3 py-1 fs-1 text-[var(--faint)]">{folderMenu.folder.name}</div>
            <button
              className="menu-item"
              onClick={() => {
                setAdding(true)
                setAddingParent(folderMenu.folder.id)
                setFolderMenu(null)
              }}
            >
              {t('shell.sidebar.folderMenu.newChild')}
            </button>
            <button
              className="menu-item"
              onClick={() => {
                setRenaming({ id: folderMenu.folder.id, name: folderMenu.folder.name })
                setFolderMenu(null)
              }}
            >
              {t('shell.sidebar.folderMenu.rename')}
            </button>
            <button
              className="menu-item"
              onClick={() => {
                const id = folderMenu.folder.id
                setFolderMenu(null)
                onSetFolderCover(id)
              }}
            >
              {t('shell.sidebar.folderMenu.setCover')}
            </button>
            <div className="my-1 h-px bg-[var(--border)]" />
            <button
              className="menu-item menu-item-danger"
              onClick={() => {
                const id = folderMenu.folder.id
                setFolderMenu(null)
                onDeleteFolder(id)
              }}
            >
              {t('shell.sidebar.folderMenu.delete')}
            </button>
          </div>
        </div>
      )}

      {/* 右键菜单：删除入口从悬停的 × 挪到这里，× 只负责取消选中 */}
      {menu && (
        <div
          className="fixed inset-0 z-[70]"
          onClick={() => setMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault()
            setMenu(null)
          }}
        >
          <div
            className="absolute min-w-[150px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-1 shadow-[var(--shadow-3)]"
            style={{ left: menu.x, top: menu.y }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="px-3 py-1 fs-1 text-[var(--faint)]">{t('shell.sidebar.clearHint')}</div>
            <button
              className="menu-item menu-item-danger"
              onClick={() => {
                const run = menu.onDelete
                setMenu(null)
                run()
              }}
            >
              {t('shell.sidebar.deleteKind', { kind: menu.kind })}
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}
