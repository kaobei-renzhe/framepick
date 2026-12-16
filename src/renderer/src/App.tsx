import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  FolderOpen,
  FolderPlus,
  Layers,
  Maximize,
  RefreshCw,
  Star,
  Tag as TagIcon,
  Trash2,
  TriangleAlert
} from 'lucide-react'
import type {
  AppUseCase,
  ClipDownloadProgress,
  ClipProgress,
  ClipStatus,
  CrossLibraryHint,
  EmbeddingModelId,
  GrownFeature,
  Facet,
  FilterState,
  Folder,
  ImportDirNode,
  Item,
  ItemQuality,
  PickApplyResult,
  PickExportResult,
  PickSessionSummary,
  SemanticCapMode,
  SmartFolder,
  Stats,
  Tag,
  VolumeStatus
} from '@shared/types'
import { filterSignature, hasActiveFilter, RESET_FILTER } from '@shared/filters'
import Sidebar from './components/Sidebar'
import Toolbar from './components/Toolbar'
import Gallery from './components/Gallery'
import DetailPanel from './components/DetailPanel'
import ResizeHandle from './components/ResizeHandle'
import Progress from './components/Progress'
import Lightbox from './components/Lightbox'
import PortraitWorkspace from './PortraitWorkspace'
import { pickScorable } from './lib/scoreQueue'
import DuplicatesDialog from './components/DuplicatesDialog'
import AutoBackupDialog from './components/AutoBackupDialog'
import AutoTagDialog from './components/AutoTagDialog'
import RelocateDialog from './components/RelocateDialog'
import EquipmentDialog from './components/EquipmentDialog'
import SettingsDialog, { type SettingsTab } from './components/SettingsDialog'
import AdviceDialog from './components/AdviceDialog'
import HelpDialog from './components/HelpDialog'
import SmartFilterDialog from './components/SmartFilterDialog'
import PickExportDialog from './components/PickExportDialog'
import FinalsExportDialog from './components/FinalsExportDialog'
import ContextMenu, { type ContextMenuEntry } from './components/ContextMenu'
import PickImportDialog from './components/PickImportDialog'
import PickDelivery from './components/PickDelivery'
import FirstRunDialog from './components/FirstRunDialog'
import FirstImportHint from './components/FirstImportHint'
import ImportDialog from './components/ImportDialog'
import ImportStatusCard from './components/ImportStatusCard'
import ResumeImportCard from './components/ResumeImportCard'
import Welcome from './components/Welcome'
import LibrarySwitcher from './components/LibrarySwitcher'
import TitleBar from './components/TitleBar'
import { formatBytes, folderName, samePath } from './lib/format'
import { pickHttpUrl } from './lib/urlImport'
import { inAiScope, loadAiScope, type AiScope } from './lib/aiScope'
import { estimateBatchTokens } from './lib/aiCost'
import { quotaHintForCapability } from './lib/aiQuota'
import { llmHint } from './lib/llmHint'
import { explainError } from './lib/errorHint'
import { useLayoutSizes } from './hooks/useLayoutSizes'
import { useAppearance } from './hooks/useAppearance'
import { useLightbox } from './hooks/useLightbox'
import { useShortcuts } from './hooks/useShortcuts'
import { useSelection } from './hooks/useSelection'
import { useImport } from './hooks/useImport'
import { useGlobalKeys } from './hooks/useGlobalKeys'
import { modLabel } from './lib/platform'

const EMPTY_STATS: Stats = {
  total: 0,
  missing: 0,
  tags: 0,
  folders: 0,
  bytes: 0,
  errors: 0,
  clientPicked: 0,
  trashed: 0
}
const PAGE = 200
/** 语义搜图三档：固定条数收敛，0 = 不限（全部） */
const SEMANTIC_CAPS: Record<SemanticCapMode, number> = { precise: 50, normal: 200, all: 0 }

interface Toast {
  text: string
  undo?: boolean
}

export default function App() {
  const [library, setLibrary] = useState<string | null>(null)
  /** 图库显示名（启动页可重命名） */
  const [libraryName, setLibraryName] = useState('')
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [booting, setBooting] = useState(true)
  const [items, setItems] = useState<Item[]>([])
  const [total, setTotal] = useState(0)
  /** 当前库零结果时，其他库的命中提示 */
  const [otherHint, setOtherHint] = useState<CrossLibraryHint | null>(null)
  const [tags, setTags] = useState<Tag[]>([])
  const [facets, setFacets] = useState<Facet[]>([])
  const [folders, setFolders] = useState<Folder[]>([])
  const [smarts, setSmarts] = useState<SmartFolder[]>([])
  const [dirTree, setDirTree] = useState<ImportDirNode[]>([])
  const [stats, setStats] = useState<Stats>(EMPTY_STATS)
  /** 移动硬盘在线状态：盘拔掉时用横幅提示，避免用户以为照片丢了 */
  const [volume, setVolume] = useState<VolumeStatus | null>(null)
  const [filter, setFilter] = useState<FilterState>(RESET_FILTER)
  const [thumbSize, setThumbSize] = useState(230)
  const [duplicatesOpen, setDuplicatesOpen] = useState(false)
  const [autoBackupOpen, setAutoBackupOpen] = useState(false)
  const [autoTagOpen, setAutoTagOpen] = useState(false)
  /** 首启二选一：null = 还没选过 */
  const [useCase, setUseCase] = useState<AppUseCase | null>(null)
  const [useCaseLoaded, setUseCaseLoaded] = useState(false)
  /** 摄影功能用过一次后常驻主导航 */
  const [grownFeatures, setGrownFeatures] = useState<GrownFeature[]>([])
  /** 人像工作台：独立三栏视图，和主图库共用同一份 items */
  const [portraitOpen, setPortraitOpen] = useState(false)
  const [relocateOpen, setRelocateOpen] = useState(false)
  const [equipmentOpen, setEquipmentOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance')
  const [helpOpen, setHelpOpen] = useState(false)
  /** 上次的索引目录里没有 library.db：在欢迎页上说清楚，别让用户以为图库没了 */
  const [indexMissing, setIndexMissing] = useState<string | null>(null)
  const [adviceOpen, setAdviceOpen] = useState(false)
  const [aiScoring, setAiScoring] = useState(false)
  /** 大模型是否可用：关掉开关或没存 Key 时，相册里的 AI 入口只引导去设置，不发请求 */
  const [aiReady, setAiReady] = useState(false)
  /** 每个能力自己的开关，关掉后对应入口直接隐藏 */
  const [aiCaps, setAiCaps] = useState<Record<string, boolean>>({})
  /** 当前模型看不了图：AI 入口不可用，但要在界面上说清楚原因 */
  const [aiVisionBlocked, setAiVisionBlocked] = useState(false)
  /** AI 作用的照片（星级 + 文件夹）：单张的 AI 入口据此显隐；null = 还没读回来 */
  const [aiScope, setAiScope] = useState<AiScope | null>(null)
  const [smartFilterOpen, setSmartFilterOpen] = useState(false)
  const [pickExportOpen, setPickExportOpen] = useState(false)
  /** 从选片交付打开草稿：生成时写回同一单，不新建 */
  const [pickExportDraft, setPickExportDraft] = useState<{
    session: PickSessionSummary
    itemIds: number[]
  } | null>(null)
  const [finalsExportOpen, setFinalsExportOpen] = useState(false)
  /** 导出成品的目标照片；null = 用主图库当前选中的照片 */
  const [finalsExportIds, setFinalsExportIds] = useState<number[] | null>(null)
  /** 右键菜单：同一时间只有一份，位置是鼠标坐标 */
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; id: number } | null>(null)
  const [pickImportOpen, setPickImportOpen] = useState(false)
  /** 选片交付视图：和主图库、人像工作台同级 */
  const [pickDeliveryOpen, setPickDeliveryOpen] = useState(false)
  /** 回传或删除后递增，让交付视图重新拉会话 */
  const [pickDeliveryTick, setPickDeliveryTick] = useState(0)
  /** 从选片交付进入导入时，预选那一单 */
  const [pickImportSessionId, setPickImportSessionId] = useState<number | null>(null)
  /** AI 筛选用的规则文案，仅用于工具栏 chip 展示；筛选条件本身在 filter.onlyIds 里 */
  const [aiRule, setAiRule] = useState<string | null>(null)
  const [lastRelocateDir, setLastRelocateDir] = useState<string | null>(null)
  const [semanticMode, setSemanticMode] = useState(false)
  /** 语义搜图结果档位：精确 50 / 标准 200 / 全部；切换后立即重搜 */
  const [capMode, setCapMode] = useState<SemanticCapMode>('normal')
  /** cap 之前的完整候选数，用来显示「候选 N 张」 */
  const [matched, setMatched] = useState(0)
  const [clipStatus, setClipStatus] = useState<ClipStatus | null>(null)
  const [clipProgress, setClipProgress] = useState<ClipProgress | null>(null)
  const [clipCardMinimized, setClipCardMinimized] = useState(false)
  const [clipDownload, setClipDownload] = useState<ClipDownloadProgress | null>(null)
  const [similar, setSimilar] = useState<{ id: number; name: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  /** 读屏播报区文本：live region 常驻 DOM，只换文本（条件渲染的节点不会被稳定播报） */
  const [liveText, setLiveText] = useState('')
  /** 同一句 toast 连续出现时交替加零宽空格，让文本变一下才会被读屏再次念出 */
  const liveSeqRef = useRef(0)
  const [expandedGroups, setExpandedGroups] = useState<string[]>([])
  const [tick, setTick] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)
  const itemsRef = useRef<Item[]>([])
  const totalRef = useRef(0)
  const filterRef = useRef(filter)
  const loadingMoreRef = useRef(false)
  const undoRef = useRef<Array<{ label: string; run: () => Promise<void> }>>([])
  const aiScoringRef = useRef(false)
  const shellRef = useRef<HTMLDivElement>(null)

  const {
    selectedIds,
    activeId,
    setSelectedIds,
    setActiveId,
    selectAll,
    moveSelection,
    moveSelectionBy,
    restoreSelection
  } = useSelection(itemsRef)

  filterRef.current = { ...filter, expandedGroups }
  totalRef.current = total

  const bump = useCallback(() => setTick((v) => v + 1), [])

  /** 打开设置；从 AI 弹窗点「去设置」时直接落到「大模型」分类 */
  const openSettings = useCallback((tab: SettingsTab = 'appearance') => {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }, [])

  const { layoutRef, resizeRef, resizeLayout, commitResize, resetLayout } = useLayoutSizes(shellRef, library)

  const applyItems = useCallback((list: Item[]) => {
    itemsRef.current = list
    setItems(list)
    // 列表变化后，选区与当前项只保留仍在列表里的 id
    const ids = new Set(list.map((item) => item.id))
    setSelectedIds((prev) => {
      const kept = prev.filter((id) => ids.has(id))
      return kept.length === prev.length ? prev : kept
    })
    setActiveId((prev) => (prev !== null && !ids.has(prev) ? null : prev))
  }, [setSelectedIds, setActiveId])

  /** 原地更新已加载条目：评星/旗标/评分这类确定值的操作不必整表重拉 */
  const patchItems = useCallback(
    (ids: number[], patch: Partial<Item> | ((item: Item) => Partial<Item>)) => {
      if (!ids.length) return
      const targets = new Set(ids)
      const next = itemsRef.current.map((item) => {
        if (!targets.has(item.id)) return item
        const delta = typeof patch === 'function' ? patch(item) : patch
        return { ...item, ...delta }
      })
      itemsRef.current = next
      setItems(next)
    },
    []
  )

  const refreshStats = useCallback(async () => {
    setStats(await window.api.stats())
  }, [])

  const notify = useCallback((text: string) => setToast({ text }), [])

  /** 用过一次就常驻主导航；配置写失败也不影响本次会话 */
  const growFeature = useCallback((feature: GrownFeature) => {
    setGrownFeatures((prev) => {
      if (prev.includes(feature)) return prev
      const next = [...prev, feature]
      void window.api.saveGrownFeatures(next).catch(() => undefined)
      return next
    })
  }, [])

  const chooseUseCase = useCallback(async (value: AppUseCase): Promise<void> => {
    try {
      setUseCase(await window.api.saveUseCase(value))
    } catch {
      setUseCase(value)
    }
  }, [])

  const {
    importOpen,
    openImportDialog,
    closeImportDialog,
    importOptions,
    setImportOptions,
    importRunning,
    progress,
    progressMode,
    clearProgress,
    importResult,
    setImportResult,
    pendingImport,
    firstImportHint,
    closeFirstImportHint,
    hideFirstImportHint,
    startImport,
    importFiles,
    importFolder,
    resumePendingImport,
    discardPendingImport,
    retryFailedImports,
    syncLibrary
  } = useImport({ library, notify, bump, setFilter })

  const pushUndo = useCallback(
    (label: string, run: () => Promise<void>, showToast = true) => {
      undoRef.current.push({ label, run })
      if (undoRef.current.length > 20) undoRef.current.shift()
      if (showToast) setToast({ text: label, undo: true })
    },
    []
  )

  const undoLast = useCallback(async () => {
    const entry = undoRef.current.pop()
    if (!entry) {
      notify('没有可撤销的操作')
      return
    }
    try {
      await entry.run()
      setTick((v) => v + 1)
      notify(`已撤销：${entry.label}`)
    } catch (error) {
      notify(`撤销失败：${explainError(error)}`)
    }
  }, [notify])

  const { lightboxId, revealTick, openLightbox, closeLightbox } = useLightbox(restoreSelection)

  const refreshMeta = useCallback(async () => {
    const [nextTags, nextFolders, nextSmarts, nextStats, nextDirs, nextFacets] = await Promise.all([
      window.api.listTags(),
      window.api.listFolders(),
      window.api.listSmart(),
      window.api.stats(),
      window.api.listDirTree(),
      window.api.listFacets()
    ])
    setTags(nextTags)
    setFolders(nextFolders)
    setSmarts(nextSmarts)
    setStats(nextStats)
    setDirTree(nextDirs)
    setFacets(nextFacets)
    // 文件夹可能刚被删或新建，处理范围跟着刷新，免得按钮该出现却不出现
    void loadAiScope().then(setAiScope)
  }, [])

  useEffect(() => {
    window.api
      .lastLibrary()
      .then((result) => {
        if (result?.dir) setLibrary(result.dir)
        else if (result?.indexMissing) setIndexMissing(result.indexMissing)
      })
      .catch(() => undefined)
      .finally(() => setBooting(false))
  }, [])

  // 首启使用方式与「用过即常驻」功能一起读回来，避免侧栏闪一下再收起
  useEffect(() => {
    let cancelled = false
    void Promise.all([window.api.getUseCase(), window.api.getGrownFeatures()])
      .then(([value, features]) => {
        if (cancelled) return
        setUseCase(value)
        setGrownFeatures(features)
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setUseCaseLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // 侧栏显示库名：优先用启动页里改过的名字
  useEffect(() => {
    if (!library) {
      setLibraryName('')
      return
    }
    let cancelled = false
    void window.api
      .listLibraries()
      .then((list) => {
        if (cancelled) return
        setLibraryName(
          list.find((item) => samePath(item.path, library))?.name ?? folderName(library)
        )
      })
      .catch(() => {
        if (!cancelled) setLibraryName(folderName(library))
      })
    return () => {
      cancelled = true
    }
  }, [library])

  const { theme, changeTheme, skin, changeSkin, thumbQuality, changeThumbQuality } = useAppearance()

  /** 筛选签名：只有筛选真的变了才把列表收回到第一页 */
  const filterKey = useMemo(() => JSON.stringify(filter), [filter])
  filterRef.current = filter
  const lastFilterKeyRef = useRef('')

  useEffect(() => {
    if (!library) return
    // 找相似模式下列表由该操作接管
    if (similar) return
    let cancelled = false
    setLoading(true)
    const filterChanged = lastFilterKeyRef.current !== filterKey
    lastFilterKeyRef.current = filterKey
    // 换筛选只取首页；只是展开/收起分组时保留已加载条数
    const keep = filterChanged ? PAGE : Math.max(PAGE, itemsRef.current.length)
    const timer = setTimeout(async () => {
      const current = filterRef.current
      try {
        const query = (current.query ?? '').trim()
        if (semanticMode && query) {
          const result = await window.api.clipSearchText(
            query,
            { ...current, query: '' },
            200,
            0,
            SEMANTIC_CAPS[capMode]
          )
          if (cancelled) return
          applyItems(result.items)
          setTotal(result.total)
          setMatched(result.matched)
          return
        }
        const result = await window.api.listItems({ ...current, expandedGroups }, 0, keep)
        if (cancelled) return
        applyItems(result.items)
        setTotal(result.total)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, semanticMode ? 320 : 120)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [library, filterKey, expandedGroups, tick, applyItems, semanticMode, capMode, similar])

  // 本库零结果时，顺手探一下其他库有没有可能命中的内容
  useEffect(() => {
    const query = (filter.query ?? '').trim()
    if (!library || loading || total > 0 || !query) {
      setOtherHint(null)
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      void window.api
        .searchOtherLibraries(query)
        .then((hint) => {
          if (!cancelled) setOtherHint(hint.total > 0 ? hint : null)
        })
        .catch(() => {
          if (!cancelled) setOtherHint(null)
        })
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [library, filter.query, total, loading, tick])

  // 导入/评分等操作会连续 bump tick：元数据刷新合并成一次 300ms 防抖
  useEffect(() => {
    if (!library) return
    const timer = setTimeout(() => {
      void refreshMeta()
      void window.api.clipStatus().then(setClipStatus).catch(() => undefined)
      void window.api.lastRelocateDir().then(setLastRelocateDir).catch(() => undefined)
    }, 300)
    return () => clearTimeout(timer)
  }, [library, tick, refreshMeta])

  useEffect(() => window.api.onClipIndex(setClipProgress), [])
  // 索引结束（完成 / 取消 / 出错）后收起进度卡片，并刷新侧栏的已索引数量
  useEffect(
    () =>
      window.api.onClipIndexEnd(() => {
        setClipProgress(null)
        void window.api.clipStatus().then(setClipStatus).catch(() => undefined)
      }),
    []
  )
  useEffect(() => window.api.onClipAutoStatus(setClipStatus), [])
  useEffect(() => window.api.onClipDownload(setClipDownload), [])
  // 设置页也能发起模型下载；结束事件一到就收起全局进度卡片
  useEffect(() => window.api.onClipDownloadEnd(() => setClipDownload(null)), [])

  useEffect(
    () =>
      window.api.onLibraryChanged((info) => {
        const parts: string[] = []
        if (info.added) parts.push(`新增 ${info.added}`)
        if (info.relinked) parts.push(`接回 ${info.relinked}`)
        if (info.restored) parts.push(`找回 ${info.restored}`)
        if (info.missing) parts.push(`丢失 ${info.missing}`)
        // 外部 Agent 写库也会发 library:changed（计数全 0），只刷新不弹「文件变化」
        if (parts.length) setToast({ text: `检测到文件变化 · ${parts.join(' · ')}` })
        setTick((v) => v + 1)
      }),
    []
  )

  useEffect(() => {
    let cancelled = false
    void window.api
      .volumeStatus()
      .then((next) => {
        if (!cancelled) setVolume(next)
      })
      .catch(() => undefined)
    const off = window.api.onVolumeStatus((next) => {
      setVolume(next)
      if (next.libraryRecovered || next.recoveredSources.length > 0) {
        setToast({ text: '磁盘已重新连接，正在接回照片' })
        setTick((v) => v + 1)
      }
    })
    return () => {
      cancelled = true
      off()
    }
  }, [])

  useEffect(
    () =>
      window.api.onAutoBackup((result) => {
        setToast({
          text: result.ok
            ? `自动备份完成 · ${formatBytes(result.size ?? 0)}`
            : `自动备份失败：${result.error ?? '未知错误'}`
        })
      }),
    []
  )

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 10000)
    return () => clearTimeout(timer)
  }, [toast])

  // 读屏播报：写入常驻 live region。同一句话连续出现时靠零宽空格制造一次“文本变化”，
  // 否则读屏认为内容没变不会重念
  useEffect(() => {
    if (!toast) {
      setLiveText('')
      return
    }
    liveSeqRef.current += 1
    setLiveText(liveSeqRef.current % 2 === 1 ? toast.text : `${toast.text}\u200B`)
  }, [toast])

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return
    const current = itemsRef.current
    if (current.length >= totalRef.current) return
    loadingMoreRef.current = true
    setLoadingMore(true)
    try {
      const activeFilter = filterRef.current
      const query = (activeFilter.query ?? '').trim()
      const result =
        semanticMode && query
          ? await window.api.clipSearchText(
              query,
              { ...activeFilter, query: '' },
              PAGE,
              current.length,
              SEMANTIC_CAPS[capMode]
            )
          : similar
            ? await window.api.clipSimilar(similar.id, PAGE, current.length)
            : await window.api.listItems(activeFilter, current.length, PAGE)
      const seen = new Set(current.map((i) => i.id))
      const merged = [...current, ...result.items.filter((i) => !seen.has(i.id))]
      applyItems(merged)
      setTotal(result.total)
      // listItems 没有 matched；语义搜图与找相似才有
      setMatched(
        'matched' in result && typeof result.matched === 'number' ? result.matched : 0
      )
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }, [applyItems, semanticMode, capMode, similar])

  useEffect(() => {
    const onDragEnter = (e: DragEvent): void => {
      e.preventDefault()
      dragDepth.current += 1
      if (library) setDragging(true)
    }
    const onDragOver = (e: DragEvent): void => {
      e.preventDefault()
    }
    const onDragLeave = (e: DragEvent): void => {
      e.preventDefault()
      dragDepth.current = Math.max(0, dragDepth.current - 1)
      if (dragDepth.current === 0) setDragging(false)
    }
    const onDrop = (e: DragEvent): void => {
      e.preventDefault()
      dragDepth.current = 0
      setDragging(false)
      if (!library) return
      // 库内拖拽（整理到文件夹/标签）不当作导入
      if (e.dataTransfer?.types.includes('application/x-imagenest-items')) return
      const files = Array.from(e.dataTransfer?.files ?? [])
      const paths = files.map((f) => window.api.getPathForFile(f)).filter(Boolean)
      if (paths.length > 0) {
        void startImport(paths)
        return
      }
      // 从浏览器拖照片网址进来：交给主进程下载后再走导入
      const raw =
        e.dataTransfer?.getData('text/uri-list') || e.dataTransfer?.getData('text/plain') || ''
      const url = pickHttpUrl(raw)
      if (!url) return
      notify('正在从网址取图…')
      void window.api
        .importUrl(url)
        .then((result) => {
          if (!result.ok) {
            notify(
              result.reason === 'not-image'
                ? '这个网址不是照片'
                : result.reason === 'too-large'
                  ? '照片超过 30 MB，先存下来再导入吧'
                  : result.reason === 'invalid-url'
                    ? '只支持 http/https 照片地址'
                    : result.reason === 'no-library'
                      ? '先打开一个图库'
                      : '下载失败，检查网址或网络'
            )
            return
          }
          setTick((value) => value + 1)
          notify(result.added === 0 ? '这张图已经在图库里了' : '已从网址存入图库')
        })
        .catch((error) => notify(`网址导入失败：${explainError(error)}`))
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [library, startImport])

  // Ctrl+V：剪贴板里是照片文件就直接导入；截图这类没有路径的位图交给主进程落盘再入库
  useEffect(() => {
    const onPaste = (event: ClipboardEvent): void => {
      if (!library) return
      const target = event.target as HTMLElement | null
      const typing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (typing) return

      const data = event.clipboardData
      if (!data) return

      const files = Array.from(data.files).filter((file) => file.type.startsWith('image/'))
      const paths = files.map((file) => window.api.getPathForFile(file)).filter(Boolean)
      if (paths.length) {
        event.preventDefault()
        void startImport(paths)
        return
      }

      // 网页 / 截图工具复制出来的只有位图，没有磁盘路径，让主进程从系统剪贴板读
      if (!Array.from(data.items).some((entry) => entry.type.startsWith('image/'))) return
      event.preventDefault()
      void window.api
        .pasteImage()
        .then((result) => {
          if (!result.ok) {
            if (result.reason === 'no-library') notify('先打开一个图库再粘贴')
            return
          }
          setTick((value) => value + 1)
          notify(result.added === 0 ? '这张图已经在图库里了' : '已存入图库')
        })
        .catch((error) => notify(`粘贴失败：${explainError(error)}`))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [library, notify, startImport])

  const deleteSelected = useCallback(async () => {
    const ids = selectedIds.length ? [...selectedIds] : activeId ? [activeId] : []
    if (!ids.length) return
    await window.api.deleteItems(ids)
    setSelectedIds([])
    setActiveId(null)
    pushUndo(`已移除 ${ids.length} 张，按 ${modLabel}+Z 撤销`, async () => {
      await window.api.restoreItems(ids)
      setTick((v) => v + 1)
    })
    bump()
  }, [selectedIds, activeId, pushUndo, bump])

  /** 丢失视图里一次性清理所有丢失记录：只动索引，不动磁盘，可撤销 */
  const clearMissing = useCallback(async () => {
    const snapshot = await window.api.stats()
    if (!snapshot.missing) {
      notify('没有可清理的丢失记录')
      return
    }
    const ok = await window.api.confirm(
      '清理丢失记录',
      `将移除 ${snapshot.missing} 条文件已丢失的索引记录。磁盘上的原图不受影响，清理后可按 ${modLabel}+Z 撤销。`
    )
    if (!ok) return
    const ids = await window.api.trashMissing()
    if (!ids.length) return
    setSelectedIds([])
    setActiveId(null)
    pushUndo(`已清理 ${ids.length} 条丢失记录，按 ${modLabel}+Z 撤销`, async () => {
      await window.api.restoreItems(ids)
      setTick((v) => v + 1)
    })
    bump()
  }, [notify, pushUndo, bump])

  /** 回收站：把选中的照片恢复到主图库 */
  const restoreSelected = useCallback(async () => {
    const ids = selectedIds.length ? [...selectedIds] : activeId ? [activeId] : []
    if (!ids.length) return
    await window.api.restoreItems(ids)
    setSelectedIds([])
    setActiveId(null)
    // 全部恢复了就退出回收站视图，别让用户留在空列表里
    if (ids.length >= stats.trashed) {
      setFilter((prev) => (prev.trashed ? { ...prev, trashed: false } : prev))
    }
    notify(`已恢复 ${ids.length} 张`)
    bump()
  }, [selectedIds, activeId, stats.trashed, notify, bump])

  /** 回收站：彻底删除记录与缩略图缓存，原图文件不动 */
  const purgeSelected = useCallback(async () => {
    const ids = selectedIds.length ? [...selectedIds] : activeId ? [activeId] : []
    if (!ids.length) return
    const ok = await window.api.confirm(
      '彻底删除这些照片？',
      `会删除 ${ids.length} 条记录与缩略图缓存，无法撤销；磁盘上的原图文件不会动。`
    )
    if (!ok) return
    await window.api.purgeItems(ids)
    setSelectedIds([])
    setActiveId(null)
    if (ids.length >= stats.trashed) {
      setFilter((prev) => (prev.trashed ? { ...prev, trashed: false } : prev))
    }
    notify(`已彻底删除 ${ids.length} 条记录`)
    bump()
  }, [selectedIds, activeId, stats.trashed, notify, bump])

  /** 回收站：清空，并退出空视图 */
  const purgeAllTrashed = useCallback(async () => {
    if (stats.trashed === 0) {
      notify('回收站已经是空的')
      return
    }
    const ok = await window.api.confirm(
      '清空回收站？',
      `会彻底删除 ${stats.trashed} 条记录与缩略图缓存，无法撤销；原图文件不受影响。`
    )
    if (!ok) return
    const count = await window.api.purgeAllTrashed()
    setSelectedIds([])
    setActiveId(null)
    setFilter((prev) => ({ ...prev, trashed: false }))
    notify(`已清空回收站 · ${count} 条`)
    bump()
  }, [stats.trashed, notify, bump])

  const rateSelected = useCallback(
    async (rating: number) => {
      const ids = selectedIds.length ? selectedIds : activeId ? [activeId] : []
      if (!ids.length) return
      const before = itemsRef.current
        .filter((i) => ids.includes(i.id))
        .map((i) => ({ id: i.id, rating: i.rating }))
      await window.api.bulkUpdate(ids, { rating })
      pushUndo(
        `评分改为 ${rating} 星`,
        async () => {
          // 撤销时按旧分值分组回写，最多 6 次 IPC，不再逐张
          const groups = new Map<number, number[]>()
          for (const prev of before) {
            const list = groups.get(prev.rating) ?? []
            list.push(prev.id)
            groups.set(prev.rating, list)
          }
          for (const [value, group] of groups) {
            await window.api.bulkUpdate(group, { rating: value })
          }
        },
        false
      )
      patchItems(ids, { rating })
      void refreshStats().catch(() => undefined)
    },
    [selectedIds, activeId, pushUndo, patchItems, refreshStats]
  )

  const setFlagSelected = useCallback(
    async (flag: number) => {
      const ids = selectedIds.length ? selectedIds : activeId ? [activeId] : []
      if (!ids.length) return
      const before = itemsRef.current
        .filter((i) => ids.includes(i.id))
        .map((i) => ({ id: i.id, flag: i.flag }))
      await window.api.bulkUpdate(ids, { flag })
      pushUndo(
        `旗标：${flag > 0 ? '留用' : flag < 0 ? '淘汰' : '清除'}`,
        async () => {
          const groups = new Map<number, number[]>()
          for (const prev of before) {
            const list = groups.get(prev.flag) ?? []
            list.push(prev.id)
            groups.set(prev.flag, list)
          }
          for (const [value, group] of groups) {
            await window.api.bulkUpdate(group, { flag: value })
          }
        },
        false
      )
      patchItems(ids, { flag })
      void refreshStats().catch(() => undefined)
    },
    [selectedIds, activeId, pushUndo, patchItems, refreshStats]
  )

  /** 批量备注：追加交给主进程一条 SQL 完成，撤销按旧备注分组回写 */
  const bulkNoteSelected = useCallback(
    async (text: string, append: boolean) => {
      const value = text.trim()
      const ids = selectedIds.length ? selectedIds : activeId ? [activeId] : []
      if (!ids.length || !value) return
      const before = itemsRef.current
        .filter((i) => ids.includes(i.id))
        .map((i) => ({ id: i.id, note: i.note ?? '' }))
      await window.api.bulkUpdate(ids, append ? { note: value, noteAppend: true } : { note: value })
      pushUndo(
        append ? `已给 ${ids.length} 张追加备注` : `已替换 ${ids.length} 张的备注`,
        async () => {
          const groups = new Map<string, number[]>()
          for (const prev of before) {
            const list = groups.get(prev.note) ?? []
            list.push(prev.id)
            groups.set(prev.note, list)
          }
          for (const [note, group] of groups) {
            await window.api.bulkUpdate(group, { note })
          }
        },
        false
      )
      notify(append ? `已给 ${ids.length} 张追加备注` : `已替换 ${ids.length} 张的备注`)
      if (append) bump()
      else patchItems(ids, { note: value })
    },
    [selectedIds, activeId, pushUndo, notify, bump, patchItems]
  )

  /**
   * 大模型版 AI 分类：与本地零样本写同一张 auto_tags，靠 model 前缀区分来源。
   * 定位是「少量精选照片的精确标注」——全库走这条路既贵又慢，所以只做手动触发。
   */
  const [aiAutoTagging, setAiAutoTagging] = useState(false)
  const autoTagItems = useCallback(
    async (ids: number[]) => {
      if (!ids.length || aiAutoTagging) return
      const picked = ids.slice(0, 12)

      const quotaHint = await quotaHintForCapability('photo.autoTag', picked.length, '分类')
      if (quotaHint.level === 'hard') {
        notify(quotaHint.line)
        return
      }
      const ok = await window.api.confirm(
        'AI 分类',
        `本次会让 AI 判断 ${picked.length} 张照片的类目。` +
          (ids.length > 12 ? `\n超出单次上限的 ${ids.length - 12} 张本次不处理。` : '') +
          `\n\n${quotaHint.line}`
      )
      if (!ok) return

      setAiAutoTagging(true)
      try {
        const outcome = await window.api.llmAutoTag(picked)
        if (!outcome.ok) {
          notify(llmHint(outcome.code, outcome.message))
          return
        }
        const { persisted, failed, results } = outcome.data
        const parts = [`已分类 ${persisted} 张`]
        if (failed.length) parts.push(`${failed.length} 张没归类`)
        if (ids.length > 12) parts.push(`本次只处理前 12 张`)
        notify(parts.join('，'))
        if (results.length) bump()
      } finally {
        setAiAutoTagging(false)
      }
    },
    [aiAutoTagging, notify, bump]
  )

  /**
   * 大模型评分：一次最多 12 张（能力侧也会拦），结果由主进程直接落库，
   * 这里只负责刷新列表，让卡片角标与详情面板立刻读到分数。
   */
  const scoreItems = useCallback(
    async (ids: number[], force = false) => {
      if (!ids.length || aiScoringRef.current) return
      // 批量评分只处理设置里圈定的范围；单张按钮在范围外根本不会出现
      const scope = await loadAiScope()
      const items = itemsRef.current
      const ratings = new Map(items.map((item) => [item.id, item.rating]))
      const inScope = new Set(
        items.filter((item) => inAiScope(item, scope)).map((item) => item.id)
      )
      const candidates = pickScorable(ids, ratings, scope.minRating).filter((id) =>
        inScope.has(id)
      )
      const skipped = ids.length - candidates.length
      if (!candidates.length) {
        const rule = [
          scope.minRating > 0 ? `${scope.minRating} 星及以上` : '',
          scope.folderIds.length > 0 ? '在选中的文件夹里' : ''
        ]
          .filter(Boolean)
          .join('、')
        notify(`选中的照片都不在「AI 作用的照片」里${rule ? `（需要${rule}）` : ''}，已全部跳过`)
        return
      }
      const picked = candidates.slice(0, 12)
      // 批量处理前先把数量和预估 token 交给用户确认；单张点选不再多弹一次
      const quotaHint = await quotaHintForCapability('photo.quality', picked.length, '评分')
      if (quotaHint.level === 'hard') {
        notify(quotaHint.line)
        return
      }
      if (picked.length > 1) {
        const cost = estimateBatchTokens('quality', picked.length)
        const external = quotaHint.locality === 'external'
        const detail =
          `本次会给 ${picked.length} 张照片评分，会多花一点时间。` +
          (skipped > 0 ? `另有 ${skipped} 张不在 AI 作用范围，会跳过。` : '') +
          (external && cost.heavy ? '这次调用量较大，确认后才会开始。' : '') +
          (quotaHint.line ? `\n\n${quotaHint.line}` : '')
        const ok = await window.api.confirm(
          external && cost.heavy ? '这次评分花的时间会久一些' : 'AI 评分',
          detail
        )
        if (!ok) return
      }
      aiScoringRef.current = true
      setAiScoring(true)
      try {
        const outcome = await window.api.llmScore(picked, force)
        if (!outcome.ok) {
          notify(outcome.message)
          return
        }
        const { results, failed, persisted } = outcome.data
        const average = results.length
          ? Math.round(results.reduce((sum, item) => sum + item.overall, 0) / results.length)
          : 0
        const extra = [
          failed.length ? `${failed.length} 张失败` : '',
          skipped ? `跳过 ${skipped} 张不在 AI 作用范围` : '',
          candidates.length > picked.length ? `本次只评了前 ${picked.length} 张` : ''
        ]
          .filter(Boolean)
          .join('，')
        notify(`已评分 ${persisted} 张，平均 ${average} 分${extra ? `（${extra}）` : ''}`)
        if (results.length) {
          // 主进程已把结果落库；这里按同一份结果原地更新，避免整表重拉与 6 个元数据 IPC
          let model = ''
          try {
            const status = await window.api.llmStatus()
            const routed = status.settings.routing['photo.quality']
            const entry =
              (routed
                ? status.settings.models.find((item) => item.id === routed)
                : undefined) ??
              status.settings.models.find((item) => item.id === status.settings.defaultModelId) ??
              status.settings.models[0]
            model = entry?.model ?? ''
          } catch {
            // 拿不到模型名时留空，详情面板会显示「未知模型」，不影响分数展示
          }
          const updatedAt = Date.now()
          const qualityById = new Map<number, ItemQuality>(
            results.map((score) => [
              score.itemId,
              {
                composition: score.composition,
                exposure: score.exposure,
                color: score.color,
                sharpness: score.sharpness,
                overall: score.overall,
                comment: score.comment.slice(0, 300),
                model: model.slice(0, 80),
                updatedAt
              }
            ])
          )
          patchItems(
            results.map((score) => score.itemId),
            (item) => ({ quality: qualityById.get(item.id) ?? item.quality })
          )
          void refreshStats().catch(() => undefined)
        }
      } catch (error) {
        // IPC 层本身出错（例如主进程没准备好）时也要给用户回执，不能静默失败
        notify(`评分失败：${explainError(error)}`)
      } finally {
        aiScoringRef.current = false
        setAiScoring(false)
      }
    },
    [notify, patchItems, refreshStats]
  )

  const clearAiFilter = useCallback(() => {
    setAiRule(null)
    setFilter((prev) => ({ ...prev, onlyIds: undefined }))
  }, [])

  // 设置面板开关/换 Key 后回到主界面要立刻反映到 AI 入口的可用状态
  useEffect(() => {
    if (!library) {
      setAiScope(null)
      return
    }
    // 处理范围跟着图库与设置走：换库或关掉设置面板时重新读一次
    void loadAiScope().then(setAiScope)
    void window.api
      .llmStatus()
      .then((status) => {
        // 视觉能力是硬门槛：模型看不了图时，对应的 AI 入口直接不可用
        setAiReady(status.ready)
        setAiCaps(
          Object.fromEntries(
            status.capabilities.map((capability) => [
              capability.id,
              capability.enabled && capability.vision && capability.keyReady
            ])
          )
        )
        setAiVisionBlocked(
          status.capabilities.some((capability) => capability.enabled && !capability.vision)
        )
      })
      .catch(() => {
        setAiReady(false)
        setAiCaps({})
        setAiVisionBlocked(false)
      })
  }, [library, settingsOpen])

  // AI 评分入口被关掉（或总开关关闭）时，把隐藏起来的 AI 排序与筛选项一并复位，
  // 免得不显示却还在偷偷过滤结果
  const aiScoreAvailable = aiReady && aiCaps['photo.quality'] !== false
  useEffect(() => {
    if (aiScoreAvailable) return
    if ((filter.sort ?? 'added') !== 'ai' && !filter.minAiScore && !filter.unscored) return
    setFilter((prev) => ({
      ...prev,
      sort: prev.sort === 'ai' ? 'added' : prev.sort,
      minAiScore: 0,
      unscored: false
    }))
  }, [aiScoreAvailable, filter.sort, filter.minAiScore, filter.unscored])

  const applyAiFilter = useCallback(
    (rule: string, ids: number[]) => {
      setAiRule(rule)
      setFilter((prev) => ({ ...prev, onlyIds: ids }))
      setSmartFilterOpen(false)
      setSelectedIds([])
      setActiveId(null)
      notify(`AI 筛出 ${ids.length} 张：${rule}`)
    },
    [notify]
  )

  // 从侧栏或其它入口换掉整套筛选条件时，AI 规则文案也要跟着消失，避免 chip 与结果不一致
  useEffect(() => {
    if (aiRule && !filter.onlyIds?.length) setAiRule(null)
  }, [aiRule, filter.onlyIds])

  const stackSelected = useCallback(async () => {
    if (selectedIds.length < 2) return
    try {
      await window.api.stackItems(selectedIds)
      notify(`已堆叠 ${selectedIds.length} 张`)
      setSelectedIds([])
      bump()
    } catch (error) {
      notify(`堆叠失败：${explainError(error)}`)
    }
  }, [selectedIds, notify, bump])

  const unstackItem = useCallback(
    async (stackId: number) => {
      await window.api.unstack(stackId)
      setExpandedGroups((prev) => prev.filter((key) => key !== `s${stackId}`))
      notify('已拆开堆叠')
      bump()
    },
    [notify, bump]
  )

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    )
  }, [])

  // 所有「盖住主图库的弹层」都算 modal：任何一个开着，主图库快捷键一律让位
  const modalOpen =
    importOpen ||
    duplicatesOpen ||
    autoBackupOpen ||
    autoTagOpen ||
    relocateOpen ||
    equipmentOpen ||
    settingsOpen ||
    helpOpen ||
    adviceOpen ||
    smartFilterOpen ||
    pickExportOpen ||
    finalsExportOpen ||
    pickImportOpen ||
    switcherOpen ||
    (library !== null && useCaseLoaded && useCase === null) // 首次选择用途弹窗

  useShortcuts({
    portraitOpen,
    pickDeliveryOpen,
    helpOpen,
    modalOpen,
    library,
    useCaseLoaded,
    useCase,
    lightboxId,
    activeId,
    selectedIds,
    setSelectedIds,
    selectAll,
    setActiveId,
    openLightbox,
    closeLightbox,
    undoLast,
    deleteSelected,
    rateSelected,
    setFlagSelected,
    moveSelection,
    moveSelectionBy,
    notify
  })

  const selectedIdsRef = useRef<number[]>([])
  selectedIdsRef.current = selectedIds

  const handleSelect = useCallback((id: number, e: ReactMouseEvent): void => {
    const current = selectedIdsRef.current
    const additive = e.ctrlKey || e.metaKey
    if (e.shiftKey && current.length > 0) {
      const list = itemsRef.current
      const from = list.findIndex((i) => i.id === current[current.length - 1])
      const to = list.findIndex((i) => i.id === id)
      if (from >= 0 && to >= 0) {
        const [start, end] = from < to ? [from, to] : [to, from]
        setSelectedIds(list.slice(start, end + 1).map((i) => i.id))
        return
      }
    }
    if (additive) {
      setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    } else {
      setSelectedIds([id])
      setActiveId(id)
    }
  }, [setActiveId, setSelectedIds])

  const addSelectedToFolder = useCallback(
    async (folderId: number): Promise<void> => {
      const ids = selectedIds.length ? selectedIds : activeId ? [activeId] : []
      if (!ids.length) return
      await window.api.addToFolder(ids, folderId)
      pushUndo(
        `已加入「${folders.find((f) => f.id === folderId)?.name ?? ''}」`,
        async () => {
          await window.api.removeFromFolder(ids, folderId)
        },
        false
      )
      notify(`已加入「${folders.find((f) => f.id === folderId)?.name ?? ''}」`)
      bump()
    },
    [selectedIds, activeId, folders, pushUndo, notify, bump]
  )

  /** 右键菜单 / 拖拽共用的打标签：失败时把主进程的原因带出来 */
  const addSelectedTag = useCallback(
    async (tagId: number): Promise<void> => {
      const ids = selectedIds.length ? selectedIds : activeId ? [activeId] : []
      if (!ids.length) return
      const name = tags.find((tag) => tag.id === tagId)?.name ?? ''
      try {
        await window.api.setTag(ids, tagId, true)
        pushUndo(
          `已打上「${name}」`,
          async () => {
            await window.api.setTag(ids, tagId, false)
          },
          false
        )
        notify(`已打上「${name}」`)
        bump()
      } catch (error) {
        notify(`打标签失败：${explainError(error)}`)
      }
    },
    [selectedIds, activeId, tags, pushUndo, notify, bump]
  )

  /** 右键先把这张选上（已在多选里就保持多选），再在鼠标位置弹菜单 */
  const openItemContextMenu = useCallback(
    (id: number, position: { clientX: number; clientY: number; preventDefault: () => void }): void => {
      position.preventDefault()
      setSelectedIds((prev) => (prev.includes(id) ? prev : [id]))
      setActiveId(id)
      setContextMenu({ x: position.clientX, y: position.clientY, id })
    },
    []
  )

  const handleDropItems = useCallback(
    async (
      ids: number[],
      target: { folderId?: number; tagId?: number }
    ): Promise<void> => {
      if (!ids.length) return
      try {
        if (target.folderId) {
          await window.api.addToFolder(ids, target.folderId)
          pushUndo(`已加入「${folders.find((f) => f.id === target.folderId)?.name ?? ''}」`, async () => {
            await window.api.removeFromFolder(ids, target.folderId as number)
          })
        }
        if (target.tagId) {
          await window.api.setTag(ids, target.tagId, true)
          pushUndo(`已打上「${tags.find((t) => t.id === target.tagId)?.name ?? ''}」`, async () => {
            await window.api.setTag(ids, target.tagId as number, false)
          })
        }
        bump()
      } catch (error) {
        // 目标可能在拖拽途中被删掉，别静默失败
        notify(`拖入失败：${explainError(error)}`)
      }
    },
    [folders, tags, pushUndo, bump, notify]
  )

  /** 右键菜单条目：回收站视图只给恢复与彻底删除，主库给完整动作 */
  const buildItemMenu = useCallback(
    (item: Item): ContextMenuEntry[] => {
      const ids = selectedIds.includes(item.id) ? selectedIds : [item.id]
    const base: ContextMenuEntry[] = [
      {
        id: 'open',
        label: '打开',
        icon: <Maximize size={14} />,
        onSelect: () => openLightbox(item.id)
      },
      {
        id: 'reveal',
        label: '在资源管理器中显示',
        icon: <FolderOpen size={14} />,
        onSelect: () => void window.api.showInFolder(item.path)
      }
    ]
    if (filter.trashed) {
      return [
        ...base,
        { id: 'trash-sep', label: '', separator: true },
        {
          id: 'restore',
          label: `从回收站恢复${ids.length > 1 ? `（${ids.length} 张）` : ''}`,
          icon: <RefreshCw size={14} />,
          onSelect: () => void restoreSelected()
        },
        {
          id: 'purge',
          label: `彻底删除${ids.length > 1 ? `（${ids.length} 张）` : ''}`,
          icon: <Trash2 size={14} />,
          danger: true,
          onSelect: () => void purgeSelected()
        }
      ]
    }
    const tagChildren: ContextMenuEntry[] = tags.length
      ? tags.map((tag) => ({
          id: `tag-${tag.id}`,
          label: tag.name,
          onSelect: () => void addSelectedTag(tag.id)
        }))
      : [{ id: 'tag-empty', label: '还没有标签', disabled: true }]
    const folderChildren: ContextMenuEntry[] = folders.length
      ? folders.map((folder) => ({
          id: `folder-${folder.id}`,
          label: folder.name,
          onSelect: () => void addSelectedToFolder(folder.id)
        }))
      : [{ id: 'folder-empty', label: '还没有文件夹', disabled: true }]
    return [
      ...base,
      {
        id: 'copy',
        label: '复制照片',
        icon: <Copy size={14} />,
        onSelect: () =>
          void window.api
            .copyImage(item.id)
            .then((ok) => notify(ok ? '已复制照片到剪贴板' : '复制失败，试试其它照片'))
      },
      { id: 'action-sep', label: '', separator: true },
      {
        id: 'rate',
        label: '评分',
        icon: <Star size={14} />,
        hint: item.rating ? '★'.repeat(item.rating) : undefined,
        children: [
          ...[1, 2, 3, 4, 5].map((n) => ({
            id: `rate-${n}`,
            label: '★'.repeat(n),
            checked: item.rating === n,
            onSelect: () => void rateSelected(n)
          })),
          {
            id: 'rate-0',
            label: '清除评分',
            checked: item.rating === 0,
            onSelect: () => void rateSelected(0)
          }
        ]
      },
      { id: 'tag', label: '加标签', icon: <TagIcon size={14} />, children: tagChildren },
      {
        id: 'folder',
        label: '加入文件夹',
        icon: <FolderPlus size={14} />,
        children: folderChildren
      },
      {
        id: 'stack',
        label: ids.length > 1 ? `堆叠这 ${ids.length} 张` : '堆叠',
        icon: <Layers size={14} />,
        disabled: ids.length < 2,
        onSelect: () => void stackSelected()
      },
      { id: 'remove-sep', label: '', separator: true },
      {
        id: 'remove',
        label: '移除',
        icon: <Trash2 size={14} />,
        danger: true,
        onSelect: () => void deleteSelected()
      }
      ]
    },
    [
      selectedIds,
      filter.trashed,
      openLightbox,
      restoreSelected,
      purgeSelected,
      tags,
      folders,
      addSelectedTag,
      addSelectedToFolder,
      notify,
      rateSelected,
      stackSelected,
      deleteSelected
    ]
  )

  const saveSmart = useCallback(
    async (name: string): Promise<void> => {
      if (!name.trim()) return
      await window.api.saveSmart(name.trim(), filter)
      notify(`已保存智能文件夹「${name.trim()}」`)
      bump()
    },
    [filter, notify, bump]
  )

  const createFolder = useCallback(
    async (name: string, parentId: number | null = null): Promise<void> => {
      if (!name.trim()) return
      try {
        await window.api.createFolder(name.trim(), parentId)
        bump()
      } catch (error) {
        notify(`新建文件夹失败：${explainError(error)}`)
      }
    },
    [bump, notify]
  )

  const renameFolder = useCallback(
    async (id: number, name: string): Promise<void> => {
      if (!name.trim()) return
      try {
        await window.api.renameFolder(id, name.trim())
        bump()
      } catch (error) {
        notify(`重命名失败：${explainError(error)}`)
      }
    },
    [bump, notify]
  )

  const moveFolder = useCallback(
    async (id: number, parentId: number | null, index: number): Promise<void> => {
      try {
        await window.api.moveFolder(id, parentId, index)
        bump()
      } catch (error) {
        notify(`移动文件夹失败：${explainError(error)}`)
      }
    },
    [bump, notify]
  )

  /** 把当前选中的照片设为文件夹封面；没有选中就给出提示 */
  const setFolderCover = useCallback(
    async (folderId: number): Promise<void> => {
      const id = activeId ?? selectedIds[0] ?? null
      const item = id ? itemsRef.current.find((entry) => entry.id === id) : null
      if (!item) {
        notify('先在文件夹里选一张照片，再设为封面')
        return
      }
      try {
        await window.api.setFolderCover(folderId, item.id)
        notify(`已把「${item.name}」设为封面`)
        bump()
      } catch (error) {
        notify(`设置封面失败：${explainError(error)}`)
      }
    },
    [activeId, selectedIds, notify, bump]
  )

  const rescan = useCallback(async (): Promise<void> => {
    const result = await window.api.rescan()
    notify(`扫描完成 · 丢失 ${result.missing} · 恢复 ${result.restored}`)
    bump()
  }, [notify, bump])

  const backupLibrary = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.backupLibrary()
      if (result) notify(`备份完成 · ${formatBytes(result.size)}`)
    } catch (error) {
      notify(`备份失败：${explainError(error)}`)
    }
  }, [notify])

  const restoreLibrary = useCallback(async (): Promise<void> => {
    try {
      const dir = await window.api.restoreLibrary()
      if (!dir) return
      undoRef.current = [] // 撤销栈绑定当前图库，恢复后清空
      setToast(null)
      setLibrary(dir)
      setFilter({ ...RESET_FILTER })
      setSelectedIds([])
      setActiveId(null)
      setExpandedGroups([])
      setSemanticMode(false)
      setSimilar(null)
      setPickDeliveryOpen(false)
      notify('已从备份恢复')
      bump()
    } catch (error) {
      notify(`恢复失败：${explainError(error)}`)
    } finally {
      // 恢复时补齐缩略图会走导入进度条，结束后要收起来
      clearProgress()
    }
  }, [notify, bump, clearProgress])

  const exportCsv = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.exportCsv()
      if (result) notify(`已导出 ${result.count} 条素材清单`)
    } catch (error) {
      notify(`导出失败：${explainError(error)}`)
    }
  }, [notify])

  const downloadClipModel = useCallback(
    async (modelId?: EmbeddingModelId): Promise<boolean> => {
      try {
        setClipDownload({ received: 0, total: 0, file: '' })
        await window.api.clipDownloadModel(modelId)
        setToast({ text: '语义搜图模型下载完成' })
        setClipStatus(await window.api.clipStatus())
        return true
      } catch (error) {
        notify(`模型下载失败：${explainError(error)}`)
        return false
      } finally {
        setClipDownload(null)
      }
    },
    [notify]
  )

  const startClipIndex = useCallback(async (): Promise<void> => {
    try {
      setClipCardMinimized(false)
      setClipProgress({ done: 0, total: 0, current: '' })
      const result = await window.api.clipIndex()
      notify(
        result.cancelled
          ? `语义搜图已停止 · 本次新增 ${result.indexed} 张`
          : `语义搜图完成 · 新增 ${result.indexed} 张${result.failed ? ` · 失败 ${result.failed}` : ''}`
      )
      setClipStatus(await window.api.clipStatus())
      bump()
    } catch (error) {
      notify(`语义搜图失败：${explainError(error)}`)
    } finally {
      setClipProgress(null)
    }
  }, [notify, bump])

  const ensureClipIndex = useCallback(async (): Promise<void> => {
    const status = await window.api.clipStatus()
    setClipStatus(status)
    if (!status.modelReady) {
      const ok = await window.api.confirm(
        '描述搜图需要先下载语义搜图模型',
        `${status.modelLabel} 模型约 ${formatBytes(status.modelBytes)}，只会下载一次，保存到本机。继续吗？`
      )
      if (!ok) return
      if (!(await downloadClipModel(status.modelId))) return
    }
    await startClipIndex()
  }, [downloadClipModel, startClipIndex])

  const toggleSemantic = useCallback(async (): Promise<void> => {
    if (semanticMode) {
      setSemanticMode(false)
      return
    }
    const status = await window.api.clipStatus()
    setClipStatus(status)

    if (!status.modelReady) {
      const ok = await window.api.confirm(
        '描述搜图需要先下载语义搜图模型',
        `${status.modelLabel} 模型约 ${formatBytes(status.modelBytes)}，只会下载一次，保存到本机。继续吗？`
      )
      if (!ok) return
      const ready = await downloadClipModel(status.modelId)
      if (!ready) return
    }

    const fresh = await window.api.clipStatus()
    setClipStatus(fresh)
    setSemanticMode(true)
    if (fresh.total > fresh.indexed && !fresh.running) {
      notify('正在后台建立索引，完成后就能按描述搜')
      void startClipIndex()
    }
  }, [semanticMode, downloadClipModel, startClipIndex, notify])

  const findSimilar = useCallback(
    async (id: number): Promise<void> => {
      try {
        const item = itemsRef.current.find((entry) => entry.id === id)
        const result = await window.api.clipSimilar(id, 200)
        setSimilar({ id, name: item?.name ?? '当前照片' })
        applyItems(result.items)
        setTotal(result.total)
        setSelectedIds([])
        setActiveId(null)
      } catch (error) {
        notify(`找相似失败：${explainError(error)}`)
      }
    },
    [applyItems, notify]
  )

  const exitSimilar = useCallback((): void => {
    setSimilar(null)
    bump()
  }, [bump])

  const activeItem = items.find((i) => i.id === activeId) ?? null
  const lightboxIndex = items.findIndex((i) => i.id === lightboxId)

  // 灯箱里的照片被筛选/删除掉后自动关闭，避免 lightboxId 悬空锁死快捷键
  useEffect(() => {
    if (lightboxId !== null && lightboxIndex < 0) closeLightbox()
  }, [lightboxId, lightboxIndex, closeLightbox])
  const contextMenuItem = contextMenu ? items.find((i) => i.id === contextMenu.id) ?? null : null

  /** 选片页按相册里的顺序编号，而不是按用户点选的先后 */
  const pickItemIds = useMemo(
    () => items.filter((item) => selectedIds.includes(item.id)).map((item) => item.id),
    [items, selectedIds]
  )
  const pickTitle = useMemo(() => {
    const d = new Date()
    const pad = (n: number): string => String(n).padStart(2, '0')
    const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    const first = items.find((item) => selectedIds.includes(item.id))
    const dir = filter.dir ?? (first ? first.path.replace(/[\\/][^\\/]+$/, '') : '')
    return `${dir ? folderName(dir) : '选片'} · ${stamp}`
  }, [items, selectedIds, filter.dir])

  /** 把当前选中的一批照片存成「待交付」草稿，生成选片页留给交付视图 */
  const savePickDraft = useCallback(async (): Promise<void> => {
    if (!pickItemIds.length) return
    try {
      await window.api.pickCreateDraft({ itemIds: pickItemIds, title: pickTitle })
      notify('已存为待交付，去侧栏「选片交付」里生成浏览页')
      setSelectedIds([])
      setPickDeliveryTick((value) => value + 1)
    } catch (error) {
      notify(`存草稿失败：${explainError(error)}`)
    }
  }, [pickItemIds, pickTitle, notify])

  /** 人像工作台：把当前选中的照片加入选片草稿 */
  const addPortraitToPick = useCallback(
    async (ids: number[]): Promise<void> => {
      if (!ids.length) return
      try {
        await window.api.pickCreateDraft({
          itemIds: ids,
          title: `人像选片 ${new Date().toLocaleDateString('zh-CN')}`
        })
        notify(`已加入选片：${ids.length} 张`)
        setPickDeliveryTick((value) => value + 1)
      } catch (error) {
        notify(`加入选片失败：${explainError(error)}`)
      }
    },
    [notify]
  )

  const handleMenuAction = useCallback(
    (id: string): void => {
      switch (id) {
        case 'import.files':
        case 'import.folder':
          openImportDialog()
          return
        case 'library.switch':
          setSwitcherOpen(true)
          return
        case 'settings.open.appearance':
          openSettings('appearance')
          return
        case 'settings.open.llm':
          openSettings('llm')
          return
        case 'settings.open.semantic':
          openSettings('semantic')
          return
        case 'settings.open.storage':
          openSettings('storage')
          return
        case 'app.about':
          openSettings('about')
          return
        case 'app.help':
          setHelpOpen(true)
          return
        case 'view.gallery':
          setPortraitOpen(false)
          setPickDeliveryOpen(false)
          return
        case 'view.portrait':
          setPortraitOpen(true)
          setPickDeliveryOpen(false)
          return
        case 'view.delivery':
          setPickDeliveryOpen(true)
          setPortraitOpen(false)
          return
        case 'view.fullscreen':
          void window.api.setFullScreen()
          return
        case 'photo.addToPick':
          void savePickDraft()
          return
        case 'photo.export':
          setFinalsExportIds(null)
          setFinalsExportOpen(true)
          return
        case 'photo.rate.0':
          void rateSelected(0)
          return
        case 'photo.rate.1':
        case 'photo.rate.2':
        case 'photo.rate.3':
        case 'photo.rate.4':
        case 'photo.rate.5':
          void rateSelected(Number(id.slice(-1)))
          return
        case 'photo.flag.keep':
          void setFlagSelected(1)
          return
        case 'photo.flag.reject':
          void setFlagSelected(-1)
          return
        case 'photo.flag.clear':
          void setFlagSelected(0)
          return
        case 'edit.undo':
          void undoLast()
          return
        case 'edit.selectAll': {
          const count = selectAll()
          if (count > 0) notify(`已选中当前加载的 ${count} 张`)
          return
        }
        case 'edit.copy': {
          const id = selectedIds[0] ?? activeId
          if (!id) return
          void window.api.copyImage(id).then((ok) => {
            notify(ok ? '已复制照片到剪贴板' : '复制失败，试试其它照片')
          })
          return
        }
        default:
          return
      }
    },
    [
      activeId,
      notify,
      openImportDialog,
      openSettings,
      rateSelected,
      savePickDraft,
      selectAll,
      selectedIds,
      setFlagSelected,
      undoLast
    ]
  )

  useEffect(() => window.api.onMenuAction(handleMenuAction), [handleMenuAction])

  useGlobalKeys({
    enabled: !lightboxId && !modalOpen,
    onView: (view) => handleMenuAction(`view.${view}`),
    onSearch: () => document.querySelector<HTMLInputElement>('[data-search-input]')?.focus(),
    onSettings: () => openSettings('appearance'),
    onReload: bump
  })

  const titleBar = (
    <TitleBar
      libraryName={libraryName || (library ? folderName(library) : '拾帧')}
      onMenuAction={handleMenuAction}
      onSwitch={() => setSwitcherOpen(true)}
    />
  )

  // 条件/排序/模式变化时让瀑布流回到顶部
  const listResetKey = [
    filterSignature(filter),
    semanticMode ? `sem${capMode}` : '',
    similar ? `sim${similar.id}` : ''
  ].join('|')

  /** 当前列表是否由「语义搜图」驱动：决定结果档位条与计数文案 */
  const semanticSearch = semanticMode && !similar && Boolean((filter.query ?? '').trim())

  /** 热切换图库：主进程已经换好库，这里只重置视图状态 */
  const switchLibrary = useCallback(
    (dir: string): void => {
      setSwitcherOpen(false)
      undoRef.current = [] // 撤销栈绑定当前图库，切库清空
      setToast(null)
      setLibrary(dir)
      setFilter({ ...RESET_FILTER })
      setSelectedIds([])
      setActiveId(null)
      setExpandedGroups([])
      setSemanticMode(false)
      setSimilar(null)
      setOtherHint(null)
      setPickDeliveryOpen(false)
      closeLightbox()
      bump()
    },
    [closeLightbox, bump]
  )

  /** 零结果提示：切到命中的第一个库，并把查询词一起带过去 */
  const openOtherLibrary = useCallback(async (): Promise<void> => {
    const target = otherHint?.matches[0]
    if (!target) return
    const query = filter.query ?? ''
    try {
      const dir = await window.api.openLibrary(target.path)
      switchLibrary(dir)
      setFilter({ sort: 'added', query })
    } catch (error) {
      notify(`切换图库失败：${explainError(error)}`)
    }
  }, [otherHint, filter.query, switchLibrary, notify])

  /** 收敛传给 Sidebar 的函数 props：引用稳定，避免无关重渲染 */
  const sidebarActions = useMemo(
    () => ({
      onFilter: (next: FilterState): void => {
        setFilter(next)
        setSelectedIds([])
        setActiveId(null)
      },
      onGrowFeature: growFeature,
      onImportFiles: openImportDialog,
      onImportFolder: openImportDialog,
      onPortrait: (): void => {
        growFeature('portrait')
        growFeature('facets')
        setPortraitOpen(true)
      },
      onSync: (): void => {
        void syncLibrary()
      },
      onRescan: rescan,
      onDuplicates: (): void => setDuplicatesOpen(true),
      onSwitch: (): void => setSwitcherOpen(true),
      onBackup: backupLibrary,
      onRestore: restoreLibrary,
      onExport: exportCsv,
      onAutoBackup: (): void => setAutoBackupOpen(true),
      onIndexClip: (): void => {
        void ensureClipIndex()
      },
      onAutoTag: (): void => setAutoTagOpen(true),
      onRelocate: (): void => setRelocateOpen(true),
      onPickDelivery: (): void => {
        growFeature('delivery')
        setPickDeliveryOpen(true)
      },
      onEquipment: (): void => setEquipmentOpen(true),
      onSettings: (): void => openSettings('appearance'),
      onCreateFolder: createFolder,
      onRenameFolder: renameFolder,
      onMoveFolder: moveFolder,
      onSetFolderCover: setFolderCover,
      onDropItems: handleDropItems,
      onDeleteFolder: async (id: number): Promise<void> => {
        const ok = await window.api.confirm(
          '删除这个文件夹？',
          '里面的照片不会被删除；子文件夹会移到上一级。'
        )
        if (ok) {
          await window.api.deleteFolder(id)
          if (filter.folderId === id) setFilter({ ...filter, folderId: null })
          bump()
        }
      },
      onDeleteTag: async (id: number): Promise<void> => {
        const ok = await window.api.confirm('删除这个标签？', '标签会从所有照片上移除。')
        if (ok) {
          await window.api.deleteTag(id)
          setFilter({ ...filter, tagIds: (filter.tagIds ?? []).filter((t) => t !== id) })
          bump()
        }
      },
      onTagNest: async (childId: number, parentId: number | null): Promise<void> => {
        try {
          await window.api.setTagParent(childId, parentId)
          bump()
        } catch (error) {
          notify(explainError(error))
        }
      },
      onDeleteSmart: async (id: number): Promise<void> => {
        await window.api.deleteSmart(id)
        bump()
      }
    }),
    [
      filter,
      bump,
      notify,
      openImportDialog,
      growFeature,
      syncLibrary,
      rescan,
      backupLibrary,
      restoreLibrary,
      exportCsv,
      ensureClipIndex,
      openSettings,
      createFolder,
      renameFolder,
      moveFolder,
      setFolderCover,
      handleDropItems
    ]
  )

  /** 收敛传给 Toolbar 的函数 props：引用稳定，避免无关重渲染 */
  const toolbarActions = useMemo(
    () => ({
      onFilter: (next: FilterState): void => setFilter(next),
      onThumbSize: (size: number): void => setThumbSize(size),
      onRateSelected: rateSelected,
      onFlagSelected: setFlagSelected,
      onStackSelected: stackSelected,
      onScoreSelected: (): void => {
        void scoreItems(selectedIds)
      },
      onAutoTagSelected: (): void => {
        void autoTagItems(selectedIds)
      },
      onOpenSmartFilter: (): void => setSmartFilterOpen(true),
      onClearAi: clearAiFilter,
      onSemanticCap: (mode: SemanticCapMode): void => setCapMode(mode),
      onToggleSemantic: (): void => {
        void toggleSemantic()
      },
      onAddToFolder: addSelectedToFolder,
      onDeleteSelected: deleteSelected,
      onClearMissing: clearMissing,
      onRetryErrors: (): void => {
        void retryFailedImports()
      },
      onRestoreSelected: (): void => {
        void restoreSelected()
      },
      onPurgeSelected: (): void => {
        void purgeSelected()
      },
      onPurgeAllTrashed: (): void => {
        void purgeAllTrashed()
      },
      onClearSelection: (): void => setSelectedIds([]),
      onBulkNote: bulkNoteSelected,
      onSaveSmart: saveSmart,
      onSaveDraft: (): void => {
        void savePickDraft()
      },
      onExportPick: (): void => {
        setPickExportDraft(null)
        setPickExportOpen(true)
      },
      onExportFinals: (): void => {
        setFinalsExportIds(null)
        setFinalsExportOpen(true)
      }
    }),
    [
      selectedIds,
      rateSelected,
      setFlagSelected,
      stackSelected,
      scoreItems,
      autoTagItems,
      clearAiFilter,
      toggleSemantic,
      addSelectedToFolder,
      deleteSelected,
      clearMissing,
      retryFailedImports,
      restoreSelected,
      purgeSelected,
      purgeAllTrashed,
      bulkNoteSelected,
      saveSmart,
      savePickDraft
    ]
  )

  if (booting) {
    return (
      <div className="h-full flex flex-col">
        {titleBar}
        <div className="flex-1 grid place-items-center border-t border-[var(--border)] text-[var(--faint)] fs-3">正在打开图库…</div>
      </div>
    )
  }

  if (!library) {
    return (
      <div className="h-full flex flex-col">
        {titleBar}
        <div className="flex-1 min-h-0 border-t border-[var(--border)]">
          <Welcome
            notice={indexMissing}
            onReady={(dir) => {
              setIndexMissing(null)
              setLibrary(dir)
              setFilter({ ...RESET_FILTER })
              setSelectedIds([])
              setActiveId(null)
              setSemanticMode(false)
              setSimilar(null)
              setPickDeliveryOpen(false)
            }}
          />
        </div>
      </div>
    )
  }

  if (portraitOpen) {
    return (
      <div className="h-full flex flex-col">
        {titleBar}
        <div className="flex-1 min-h-0 border-t border-[var(--border)]">
          <PortraitWorkspace
            onBack={() => setPortraitOpen(false)}
            aiReady={aiReady}
            canAsk={aiCaps['photo.socratic'] !== false}
            aiScope={aiScope}
            onAddToPick={addPortraitToPick}
            onAutoTag={() => setAutoTagOpen(true)}
            onHelp={() => setHelpOpen(true)}
            refreshTick={tick}
          />
        </div>
      </div>
    )
  }

  return (
    <div ref={shellRef} className="h-full flex flex-col relative">
      {titleBar}
      <div className="flex-1 flex min-h-0 border-t border-[var(--border)]">
        <Sidebar
          library={library}
          libraryName={libraryName || folderName(library)}
          stats={stats}
          tags={tags}
          facets={facets}
          folders={folders}
          smarts={smarts}
          dirTree={dirTree}
          filter={filter}
          useCase={useCase ?? 'pro'}
          grownFeatures={grownFeatures}
          clipStatus={clipStatus}
          lastRelocateDir={lastRelocateDir}
          {...sidebarActions}
        />

        <ResizeHandle
          title="拖动调整左栏宽度，双击复位"
          onStart={() => {
            resizeRef.current = { side: 'sidebar', origin: layoutRef.current.sidebar }
          }}
          onDrag={(delta) => resizeLayout('sidebar', delta)}
          onCommit={commitResize}
          onReset={resetLayout}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {volume && (volume.libraryOffline || volume.offlineSources.length > 0) && (
            <div className="shrink-0 flex items-center gap-2 bg-[var(--warn-soft)] px-4 py-2 fs-2 text-[var(--text)]">
              <TriangleAlert size={14} className="text-[var(--warn)] shrink-0" />
              <span>
                {volume.libraryOffline
                  ? '图库所在磁盘未连接，自动同步已暂停；插回后会自动恢复。'
                  : `有 ${volume.offlineSources.length} 个导入目录所在磁盘未连接，插回后会自动接回。`}
              </span>
              <button
                className="btn btn-sm ml-auto px-2"
                onClick={() => setRelocateOpen(true)}
              >
                重新定位
              </button>
            </div>
          )}
          <Toolbar
            filter={filter}
            total={total}
            loading={loading}
            selectedIds={selectedIds}
            folders={folders}
            thumbSize={thumbSize}
            canAutoTag={aiCaps['photo.autoTag'] !== false}
            aiAutoTagging={aiAutoTagging}
            aiScoring={aiScoring}
            aiRule={aiRule}
            aiReady={aiReady}
            aiVisionBlocked={aiVisionBlocked}
            canScore={aiCaps['photo.quality'] !== false}
            canSmartFilter={aiCaps['photo.smartFilter'] !== false}
            semanticMode={semanticMode}
            semanticSearch={semanticSearch}
            semanticCap={capMode}
            semanticMatched={matched}
            clipStatus={clipStatus}
            trashView={Boolean(filter.trashed)}
            {...toolbarActions}
          />
          {similar && (
            <div className="shrink-0 px-4 py-2 bg-[var(--panel)] flex items-center gap-3 fs-2">
              <span className="text-[var(--text)]">
                与「{similar.name}」相似 · {total} 张
              </span>
              <button className="btn btn-sm px-2 ml-auto" onClick={exitSimilar}>
                返回全部
              </button>
            </div>
          )}
          <Gallery
            items={items}
            total={total}
            selectedIds={selectedIds}
            thumbSize={thumbSize}
            quality={thumbQuality}
            loading={loading}
            loadingMore={loadingMore}
            hasMore={items.length < total}
            resetKey={listResetKey}
            focusId={lightboxId ?? activeId}
            focusTick={revealTick}
            expandedGroups={expandedGroups}
            onExpandGroup={toggleGroup}
            onLoadMore={loadMore}
            onSelect={handleSelect}
            onOpen={openLightbox}
            onContextMenu={openItemContextMenu}
            onImportFiles={openImportDialog}
            otherHint={otherHint}
            onOpenOtherLibrary={() => void openOtherLibrary()}
            hasFilter={hasActiveFilter(filter)}
          />
        </div>

        {activeItem && (
          <ResizeHandle
            title="拖动调整右栏宽度，双击复位"
            onStart={() => {
              resizeRef.current = { side: 'detail', origin: layoutRef.current.detail }
            }}
            onDrag={(delta) => resizeLayout('detail', delta)}
            onCommit={commitResize}
            onReset={resetLayout}
          />
        )}

        {activeItem && (
          <DetailPanel
            item={activeItem}
            tags={tags}
            folders={folders}
            aiScope={aiScope}
            onClose={() => setActiveId(null)}
            onRefresh={bump}
            onOpenLightbox={() => openLightbox(activeItem.id)}
            onPushUndo={pushUndo}
            onUnstack={unstackItem}
            onFindSimilar={() => void findSimilar(activeItem.id)}
            onAdvice={() => setAdviceOpen(true)}
            onScore={() => void scoreItems([activeItem.id], true)}
            aiScoring={aiScoring}
            aiReady={aiReady}
            visionBlocked={aiVisionBlocked}
            canScore={aiCaps['photo.quality'] !== false}
            canAdvice={aiCaps['photo.advice'] !== false}
            canStudy={aiCaps['photo.socratic'] !== false}
          />
        )}
      </div>

      {dragging && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-[rgba(9,11,15,0.82)] pointer-events-none">
          <div className="px-10 py-8 rounded-2xl border-2 border-dashed border-[var(--drop-fg)] text-center">
            <div className="fs-5 text-[var(--drop-fg)] font-bold">松手就收进图库</div>
            <div className="fs-2 text-[var(--drop-fg-muted)] mt-1">支持文件夹、文件与照片网址</div>
          </div>
        </div>
      )}

      {pendingImport && !importRunning && !importResult && (
        <ResumeImportCard
          pending={pendingImport}
          onResume={resumePendingImport}
          onDiscard={discardPendingImport}
        />
      )}

      <ImportStatusCard
        progress={progress}
        running={importRunning}
        result={importResult}
        mode={progressMode}
        onPause={() => void window.api.pauseImport()}
        onResume={() => void window.api.resumeImport()}
        onCancel={() => {
          void window.api.cancelImport()
          notify('正在停止导入…')
        }}
        onDismiss={() => setImportResult(null)}
        onRetryErrors={() => void retryFailedImports()}
        onViewErrors={() => setFilter((prev) => ({ ...prev, errors: true }))}
      />

      {firstImportHint !== null && (
        <FirstImportHint
          count={firstImportHint}
          onTag={() => {
            closeFirstImportHint()
            setAutoTagOpen(true)
          }}
          onSend={() => {
            closeFirstImportHint()
            growFeature('delivery')
            setPickDeliveryOpen(true)
          }}
          onClose={closeFirstImportHint}
          onAutoHide={hideFirstImportHint}
        />
      )}

      {library && useCaseLoaded && useCase === null && (
        <FirstRunDialog onChoose={(value) => void chooseUseCase(value)} />
      )}

      {clipDownload && (
        <div className="absolute bottom-[86px] left-1/2 -translate-x-1/2 z-[60] w-[360px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
          <div className="flex items-center justify-between fs-2 mb-2">
            <span className="text-[var(--muted)] truncate pr-3">正在下载语义搜图模型</span>
            <span className="text-[var(--text)] tabular-nums">
              {clipDownload.total
                ? `${Math.round((clipDownload.received / clipDownload.total) * 100)}%`
                : '…'}
            </span>
          </div>
          <Progress
            value={
              clipDownload.total
                ? Math.round((clipDownload.received / clipDownload.total) * 100)
                : 0
            }
            label="语义搜图模型下载进度"
          />
        </div>
      )}

      {clipProgress && !clipDownload && (
        clipCardMinimized ? (
          <div className="absolute bottom-[86px] left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 shadow-[var(--shadow-3)]">
            <span className="fs-2 text-[var(--muted)]">语义搜图</span>
            <span className="fs-2 text-[var(--text)] tabular-nums">
              {clipProgress.total ? `${clipProgress.done}/${clipProgress.total}` : '正在准备…'}
              {clipProgress.total
                ? ` · ${Math.round((clipProgress.done / clipProgress.total) * 100)}%`
                : ''}
            </span>
            <button
              className="btn btn-ghost h-5 px-1"
              title="展开进度"
              onClick={() => setClipCardMinimized(false)}
            >
              <ChevronUp size={14} />
            </button>
          </div>
        ) : (
          <div className="absolute bottom-[86px] left-1/2 -translate-x-1/2 z-40 w-[360px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
            <div className="flex items-center justify-between fs-2 mb-2">
              <span className="text-[var(--muted)] truncate pr-3">
                正在索引 {clipProgress.current || (clipProgress.total ? '' : '正在准备…')}
              </span>
              <span className="flex items-center gap-1 shrink-0">
                <span className="text-[var(--text)] tabular-nums">
                  {clipProgress.total ? `${clipProgress.done}/${clipProgress.total}` : '—'}
                </span>
                <button
                  className="btn btn-ghost h-5 px-1"
                  title="最小化，处理别的事"
                  onClick={() => setClipCardMinimized(true)}
                >
                  <ChevronDown size={14} />
                </button>
              </span>
            </div>
            <Progress
              value={
                clipProgress.total
                  ? Math.round((clipProgress.done / clipProgress.total) * 100)
                  : 0
              }
              label="语义搜图索引进度"
            />
            <div className="mt-2 flex items-center gap-1.5">
              <button
                className="btn btn-sm btn-ghost btn-danger px-2"
                onClick={() => {
                  void window.api.clipCancel()
                  notify('正在停止索引…')
                }}
              >
                停止索引
              </button>
              <span className="ml-auto fs-1 text-[var(--faint)]">
                只占用 2 个 CPU 线程
              </span>
            </div>
          </div>
        )
      )}

      {/* 读屏播报常驻区：节点一直在 DOM 里、只改文本；视觉上隐藏（sr-only）。
          可见的 toast 不再挂 role=status/aria-live，避免同一条被播报两遍 */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveText}
      </div>

      {toast && (
        <div
          className={`absolute ${
            firstImportHint !== null ? 'bottom-[72px]' : 'bottom-4'
          } left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 fs-3 text-[var(--text)] shadow-[var(--shadow-2)]`}
        >
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              className="text-[var(--accent-emphasis)] hover:underline"
              onClick={() => void undoLast()}
            >
              撤销
            </button>
          )}
        </div>
      )}

      {lightboxId !== null && lightboxIndex >= 0 && (
        <Lightbox
          items={items}
          index={lightboxIndex}
          onClose={closeLightbox}
          onNavigate={(next) => {
            const item = items[next]
            if (item) openLightbox(item.id)
          }}
          tags={tags}
          folders={folders}
          onRefresh={bump}
          onPushUndo={pushUndo}
          onContextMenu={(id, x, y) =>
            openItemContextMenu(id, { clientX: x, clientY: y, preventDefault: () => undefined })
          }
          aiReady={aiReady}
          canAsk={aiCaps['photo.socratic'] !== false}
          aiScope={aiScope}
        />
      )}

      {contextMenu && contextMenuItem && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={buildItemMenu(contextMenuItem)}
          onClose={() => setContextMenu(null)}
        />
      )}

      {importOpen && (
        <ImportDialog
          options={importOptions}
          onOptions={setImportOptions}
          onPickFolder={importFolder}
          onPickFiles={importFiles}
          onClose={closeImportDialog}
        />
      )}

      {duplicatesOpen && (
        <DuplicatesDialog
          onClose={() => setDuplicatesOpen(false)}
          onRemove={async (ids) => {
            await window.api.deleteItems(ids)
            pushUndo(`已移除 ${ids.length} 张重复照片`, async () => {
              await window.api.restoreItems(ids)
              bump()
            })
            bump()
          }}
        />
      )}

      {autoBackupOpen && (
        <AutoBackupDialog
          onClose={() => setAutoBackupOpen(false)}
          onSaved={(settings) => {
            notify(
              settings.enabled
                ? `自动备份已开启 · 每 ${settings.intervalDays} 天 · 保留 ${settings.keep} 份`
                : '自动备份已关闭'
            )
          }}
        />
      )}

      {autoTagOpen && (
        <AutoTagDialog
          onClose={() => setAutoTagOpen(false)}
          onFinished={(message) => {
            notify(message)
            bump()
          }}
        />
      )}

      {relocateOpen && (
        <RelocateDialog
          onClose={() => {
            setRelocateOpen(false)
            // 选过文件夹但没应用就关掉时，侧栏也要更新
            void window.api.lastRelocateDir().then(setLastRelocateDir)
          }}
          onFinished={(message) => {
            setRelocateOpen(false)
            // 接回后「文件丢失」视图通常空了，直接回到全部照片
            setFilter({ sort: filter.sort })
            notify(message)
            bump()
          }}
        />
      )}

      {equipmentOpen && <EquipmentDialog onClose={() => setEquipmentOpen(false)} />}

      {settingsOpen && (
        <SettingsDialog
          theme={theme}
          onChange={changeTheme}
          skin={skin}
          onSkin={changeSkin}
          useCase={useCase ?? 'pro'}
          onUseCase={(value) => void chooseUseCase(value)}
          thumbQuality={thumbQuality}
          onThumbQuality={changeThumbQuality}
          folders={folders}
          library={library}
          onNotify={notify}
          onClose={() => {
            setSettingsOpen(false)
            // XMP 导入可能改了星级/标签，关掉设置后刷新一次
            bump()
          }}
          initialTab={settingsTab}
        />
      )}

      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}

      {adviceOpen && activeItem && (
        <AdviceDialog
          item={activeItem}
          onClose={() => setAdviceOpen(false)}
          onOpenSettings={() => openSettings('llm')}
        />
      )}

      {smartFilterOpen && (
        <SmartFilterDialog
          items={items}
          total={total}
          onApply={applyAiFilter}
          onClose={() => setSmartFilterOpen(false)}
          onOpenSettings={() => openSettings('llm')}
        />
      )}

      {pickExportOpen && (
        <PickExportDialog
          itemIds={pickExportDraft?.itemIds ?? pickItemIds}
          defaultTitle={pickExportDraft?.session.title ?? pickTitle}
          sessionId={pickExportDraft?.session.id}
          defaultClient={pickExportDraft?.session.client}
          onClose={() => {
            setPickExportOpen(false)
            setPickExportDraft(null)
          }}
          onExported={(result: PickExportResult) => {
            notify(
              `已生成浏览页 · ${result.count} 张 · ${formatBytes(result.bytes)}${
                result.failed.length ? `（${result.failed.length} 张读取失败已跳过）` : ''
              }`
            )
            setPickDeliveryTick((value) => value + 1)
          }}
        />
      )}

      {finalsExportOpen && (
        <FinalsExportDialog
          itemIds={finalsExportIds ?? pickItemIds}
          onClose={() => {
            setFinalsExportOpen(false)
            setFinalsExportIds(null)
          }}
          onExported={(result) => {
            notify(
              `已导出 ${result.count} 张到 ${folderName(result.dir)}${
                result.failed.length ? `（${result.failed.length} 张失败）` : ''
              }`
            )
          }}
        />
      )}

      {pickImportOpen && (
        <PickImportDialog
          initialSessionId={pickImportSessionId}
          onClose={() => setPickImportOpen(false)}
          onApplied={(result: PickApplyResult, sessionId: number) => {
            setPickImportOpen(false)
            setPickImportSessionId(null)
            // 在选片交付里粘贴反馈时，留在原视图看这一单更新；在主图库入口进来才跳去筛选
            if (!pickDeliveryOpen) {
              setFilter({ ...filter, pickAction: 'any', pickSessionId: sessionId })
            }
            setPickDeliveryTick((value) => value + 1)
            notify(
              `浏览页已选 ${result.keep + result.fix} 张（要修 ${result.fix} 张）${
                result.unmatched.length ? ` · ${result.unmatched.length} 个编号对不上` : ''
              }${result.replyCount > 1 ? ` · 第 ${result.replyCount} 次回传` : ''}`
            )
            bump()
          }}
        />
      )}

      {pickDeliveryOpen && (
        <PickDelivery
          refreshTick={pickDeliveryTick}
          onBack={() => setPickDeliveryOpen(false)}
          onPickNew={() => {
            setPickDeliveryOpen(false)
            setSelectedIds([])
            notify('在主图库选中照片后，点选中操作条里的「生成浏览页」')
          }}
          onOpenImport={(sessionId) => {
            setPickImportSessionId(sessionId)
            setPickImportOpen(true)
          }}
          onViewSession={(sessionId) => {
            setPickDeliveryOpen(false)
            setFilter({ ...filter, pickAction: 'any', pickSessionId: sessionId })
            setSelectedIds([])
            setActiveId(null)
          }}
          onExportFinals={(itemIds) => {
            setFinalsExportIds(itemIds)
            setFinalsExportOpen(true)
          }}
          onExportDraft={(session, itemIds) => {
            setPickExportDraft({ session, itemIds })
            setPickExportOpen(true)
          }}
          onDeleted={(sessionId) => {
            // 正在看这一单时把它删了，筛选条件也一起收回，避免列表空着
            if (filter.pickSessionId === sessionId) {
              setFilter({ ...filter, pickAction: undefined, pickSessionId: undefined })
            }
            setPickDeliveryTick((value) => value + 1)
            bump()
          }}
        />
      )}
      {switcherOpen && (
        <LibrarySwitcher
          current={library}
          onClose={() => setSwitcherOpen(false)}
          onSwitched={switchLibrary}
        />
      )}
    </div>
  )
}
