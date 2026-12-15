import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  FocusEvent as ReactFocusEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  MoreHorizontal,
  Plus,
  RotateCcw,
  RotateCw,
  X
} from 'lucide-react'
import type { Folder, Item, NoteRegion, NoteThread, PhotoNote, Tag } from '@shared/types'
import { photoUrl } from '../lib/format'
import PhotoInspector, {
  type InspectorTab,
  type InspectorTabRequest
} from './inspector/PhotoInspector'
import type { PushUndo } from './inspector/ui'
import { inAiScope, outOfScopeText, type AiScope } from '../lib/aiScope'
import { isChromeVisible } from '../lib/chromeVisibility'
import { useModalFocus } from '../hooks/useModalFocus'

interface LightboxProps {
  items: Item[]
  index: number
  onClose: () => void
  onNavigate: (index: number) => void
  tags: Tag[]
  folders: Folder[]
  onRefresh: () => void
  onPushUndo: PushUndo
  /** 右键：先在 App 里选中这张，再在鼠标位置弹菜单 */
  onContextMenu: (id: number, x: number, y: number) => void
  aiReady: boolean
  canAsk: boolean
  /** AI 作用的照片：超出范围的单张不显示 AI 操作 */
  aiScope: AiScope | null
}

/**
 * 适应窗口时四周留出的边距：这里减去的是「两边之和」，
 * 96 对应每边 48px —— 工具条与图注都浮在照片下方的黑区里，不压照片。
 */
const FIT_PADDING = 96
/** 相对原图的最大放大倍率（按屏幕物理像素算，8 倍已经能看清单个像素） */
const MAX_ZOOM = 8
const MIN_ZOOM = 0.02
/** 指针进入上下这条带才唤出工具，离开后留 3 秒再退回去 */
const PEEK_BAND = 68
const PEEK_HOLD_MS = 3000
/** ⋯ 二级面板里的低频按钮 */
const MORE_BTN =
  'rounded-lg bg-white/8 px-2 py-1 fs-2 text-[var(--lb-text)] hover:bg-white/16'

export default function Lightbox({
  items,
  index,
  onClose,
  onNavigate,
  tags,
  folders,
  onRefresh,
  onPushUndo,
  onContextMenu,
  aiReady,
  canAsk,
  aiScope
}: LightboxProps) {
  const item = items[index]
  const itemId = item?.id ?? 0

  // 预加载前后各一张，翻页时少一次空白
  useEffect(() => {
    const neighbours = [items[index - 1], items[index + 1]].filter(Boolean)
    const loaders = neighbours.map((entry) => {
      const image = new Image()
      image.src = photoUrl(entry.id)
      return image
    })
    return () => {
      for (const image of loaders) image.src = ''
    }
  }, [items, index])
  // 超出 AI 作用的照片时，研读里的 AI 入口一并隐藏
  const scopeBlocked = Boolean(item && aiScope && !inAiScope(item, aiScope))
  const scopeHint = scopeBlocked && item && aiScope ? outOfScopeText(item, aiScope) : ''
  const stageRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [natural, setNatural] = useState({ w: 0, h: 0 })
  const [inspectorOpen, setInspectorOpen] = useState(false)
  /** 档案当前停在哪个 Tab（由 PhotoInspector 回报，F 键据此判断能不能框） */
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('info')
  const [tabRequest, setTabRequest] = useState<InspectorTabRequest | null>(null)
  const tabTokenRef = useRef(0)
  /** 点了图上的框 → 让研读 Tab 定位到那条线程 */
  const [focusThreadId, setFocusThreadId] = useState<number | null>(null)
  /** 研读笔记：圈选框要画在图上，所以由灯箱自己持有，不依赖侧栏是否展开 */
  const [threads, setThreads] = useState<NoteThread[]>([])
  /** null 表示「适应窗口」，数字表示手动缩放后的比例 */
  const [manualZoom, setManualZoom] = useState<number | null>(null)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  /** 查看时的旋转角度（顺时针），不改文件也不写库 */
  const [rotation, setRotation] = useState(0)
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(
    null
  )
  const imageRef = useRef<HTMLImageElement>(null)
  /** 框选模式：开着的时候拖画面是画框，不是平移 */
  const [drawing, setDrawing] = useState(false)
  /** 已框好、还没落库的区域；保存笔记后清空，避免和已存笔记的框重叠 */
  const [region, setRegion] = useState<NoteRegion | null>(null)
  /** 拖拽中的临时框；ref 给指针事件读最新值，state 只负责渲染 */
  const [draft, setDraft] = useState<NoteRegion | null>(null)
  const draftRef = useRef<NoteRegion | null>(null)
  const drawStartRef = useRef<{ x: number; y: number } | null>(null)
  const [hint, setHint] = useState('')
  /** ⋯ 二级面板：hover / Tab 聚焦即展开 */
  const [moreOpen, setMoreOpen] = useState(false)
  /** 全屏状态：Esc 先退全屏再关灯箱 */
  const [fullscreen, setFullscreen] = useState(false)
  /** 沉浸（工具按需浮出）默认开启；按反引号 ` 关掉 = 锁定工具常显（Tab 留给焦点导航） */
  const [immersive, setImmersive] = useState(true)
  /** 指针是否在四边 68px 唤回带内（上下左右都算） */
  const [peekBand, setPeekBand] = useState(false)
  const lastUserInputRef = useRef(Date.now())
  const shellRef = useRef<HTMLDivElement>(null)
  /** 弹层焦点环：打开时焦点移进灯箱，Tab 在灯箱内环形循环，关闭时把焦点还给触发元素 */
  const modalRef = useModalFocus<HTMLDivElement>()
  /** 焦点落在任一控件上：整条淡入并冻结自动隐藏 */
  const [focusWithin, setFocusWithin] = useState(false)
  /** 只有本灯箱自己进的全屏才负责退出，别动用户原本就有的全屏 */
  const ownFullscreenRef = useRef(false)
  const chromeVisible = isChromeVisible({
    immersive,
    peekBand,
    focusWithin,
    drawing,
    inspectorOpen,
    interacting: moreOpen
  })
  /** 关掉沉浸 = 锁定工具常显 */
  // 灯箱一打开就把 Windows 原生三键融进黑色舞台；关闭时恢复主题色
  // 原生 overlay 在网页层之上，网页挡不住它，只能改它自己的颜色
  useEffect(() => {
    void window.api.setOverlayImmersive(true)
    return () => {
      void window.api.setOverlayImmersive(false)
    }
  }, [])
  const chromeLocked = !immersive
  /** 透明度三档：静止 .38 / 触发 .72 / 常显或聚焦 1 */
  const ctrlOpacity = chromeVisible
    ? chromeLocked || focusWithin
      ? 'opacity-100'
      : 'opacity-[0.72]'
    : 'opacity-[0.38]'
  const infoOpacity = chromeVisible ? 'opacity-[0.72]' : 'opacity-[0.38]'
  const arrowOpacity = chromeVisible
    ? 'opacity-[0.45] hover:opacity-100 focus-visible:opacity-100'
    : 'opacity-0'
  const chromeMotion = `transition-opacity ${chromeVisible ? 'duration-150' : 'duration-200'} motion-reduce:transition-none`
  const chromePointer = chromeVisible ? 'pointer-events-auto' : 'pointer-events-none'

  /** 旋转 90/270 度后，图像的横向和纵向尺寸互换 */
  const upright = rotation % 180 === 0
  const shownW = upright ? natural.w : natural.h
  const shownH = upright ? natural.h : natural.w

  /**
   * 比例 = 一个图像像素对应多少 CSS 像素。
   * 适应窗口时不让小图被放大糊掉，所以上限压到 1。
   */
  const fitScale = useMemo(() => {
    if (!shownW || !viewport.w) return 0
    const raw = Math.min((viewport.w - FIT_PADDING) / shownW, (viewport.h - FIT_PADDING) / shownH)
    return Math.min(1, Math.max(MIN_ZOOM, raw))
  }, [shownW, shownH, viewport.w, viewport.h])

  /** 手动缩放允许小于「适应窗口」，方便整图缩小对比；下限仍是 MIN_ZOOM */
  const zoom = manualZoom === null ? fitScale : Math.max(MIN_ZOOM, manualZoom)
  /**
   * 屏幕缩放比；100% 指 1 个图像像素铺满 1 个物理像素，高分屏上才不会看着发虚。
   * 拖到另一块不同缩放的显示器时要跟着更新。
   */
  const [dpr, setDpr] = useState(() => window.devicePixelRatio || 1)
  const maxZoom = MAX_ZOOM / dpr

  useEffect(() => {
    const query = window.matchMedia(`(resolution: ${dpr}dppx)`)
    const onChange = (): void => setDpr(window.devicePixelRatio || 1)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [dpr])

  useEffect(() => {
    void window.api.isFullScreen().then((value) => {
      setFullscreen(value)
      // 用户本来就开着全屏时，关灯箱不该顺手把人家的全屏退掉
      ownFullscreenRef.current = false
    })
  }, [])

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    const next = await window.api.setFullScreen()
    ownFullscreenRef.current = next
    setFullscreen(next)
  }, [])

  const exitFullscreen = useCallback(async (): Promise<void> => {
    ownFullscreenRef.current = false
    setFullscreen(await window.api.setFullScreen(false))
  }, [])

  useEffect(() => {
    return () => {
      if (!ownFullscreenRef.current) return
      ownFullscreenRef.current = false
      void window.api.setFullScreen(false)
    }
  }, [])

  /**
   * 沉浸态按需浮出：指针进入**四边** 68px 唤回带（上下左右）才浮出工具，
   * 离开后留 3 秒再退回去。不在任意 pointermove 上唤出——手一抖工具条反复弹隐比常显更烦。
   * 四边缺一不可：左右箭头在屏幕中间高度，只判上下的话永远够不着（2026-12-14 修）。
   */
  useEffect(() => {
    if (!immersive) {
      setPeekBand(false)
      return
    }
    let hideTimer: number | null = null
    const clearHide = (): void => {
      if (hideTimer === null) return
      window.clearTimeout(hideTimer)
      hideTimer = null
    }
    const inBand = (x: number, y: number): boolean =>
      x < PEEK_BAND ||
      x > window.innerWidth - PEEK_BAND ||
      y < PEEK_BAND ||
      y > window.innerHeight - PEEK_BAND
    const onMove = (event: PointerEvent): void => {
      if (inBand(event.clientX, event.clientY)) {
        clearHide()
        setPeekBand(true)
        return
      }
      if (hideTimer !== null) return
      hideTimer = window.setTimeout(() => {
        hideTimer = null
        setPeekBand(false)
      }, PEEK_HOLD_MS)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      clearHide()
    }
  }, [immersive])

  const clampPan = useCallback(
    (next: { x: number; y: number }, scale: number) => {
      const maxX = Math.max(0, (shownW * scale - viewport.w) / 2)
      const maxY = Math.max(0, (shownH * scale - viewport.h) / 2)
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y))
      }
    },
    [shownW, shownH, viewport.w, viewport.h]
  )

  // 滚轮监听挂在原生事件上，需要随时读到最新的 zoom / pan
  const liveRef = useRef({ zoom, pan })
  liveRef.current = { zoom, pan }

  /** 以光标位置为锚点缩放：锚点下方的画面对应同一个图像像素 */
  const zoomAt = useCallback(
    (target: number, clientX: number, clientY: number) => {
      const stage = stageRef.current
      if (!stage || !natural.w) return
      const rect = stage.getBoundingClientRect()
      const { zoom: prev, pan: prevPan } = liveRef.current
      if (prev <= 0) return
      const next = Math.min(maxZoom, Math.max(MIN_ZOOM, target))
      if (Math.abs(next - prev) < 1e-4) return
      const mx = clientX - rect.left - rect.width / 2
      const my = clientY - rect.top - rect.height / 2
      const ix = (mx - prevPan.x) / prev
      const iy = (my - prevPan.y) / prev
      const nextPan = clampPan({ x: mx - ix * next, y: my - iy * next }, next)
      // 立刻同步到 liveRef：同一帧内的连续滚轮事件不会被 React 的批量渲染拖慢
      liveRef.current = { zoom: next, pan: nextPan }
      setManualZoom(next)
      setPan(nextPan)
    },
    [clampPan, maxZoom, natural.w]
  )

  const zoomCenter = useCallback(
    (target: number) => {
      const stage = stageRef.current
      if (!stage) return
      const rect = stage.getBoundingClientRect()
      zoomAt(target, rect.left + rect.width / 2, rect.top + rect.height / 2)
    },
    [zoomAt]
  )

  const zoomStep = useCallback(
    (factor: number) => zoomCenter(liveRef.current.zoom * factor),
    [zoomCenter]
  )

  const resetFit = useCallback(() => {
    setManualZoom(null)
    setPan({ x: 0, y: 0 })
  }, [])

  /** 旋转 90 度（delta 为负则逆时针）；旋转后先回正位置，避免照片飘出画面 */
  const rotateBy = useCallback((delta: number) => {
    setRotation((prev) => (prev + delta + 360) % 360)
    setPan({ x: 0, y: 0 })
    // 转起来以后坐标系跟着转，没画完的框直接作废，别留一个歪的
    drawStartRef.current = null
    draftRef.current = null
    setDraft(null)
    setDrawing(false)
  }, [])

  /**
   * 开关框选。旋转后照片的包围盒和画面不一致，硬算旋转矩阵容易出玄学，
   * 所以文档里的做法：转正了才让框。
   */
  const changeDrawing = useCallback(
    (next: boolean) => {
      if (next && rotation !== 0) {
        setHint('画面转着不好框，先按 Shift+R 转正')
        return
      }
      if (!next) {
        drawStartRef.current = null
        draftRef.current = null
        setDraft(null)
      }
      setDrawing(next)
    },
    [rotation]
  )

  useEffect(() => {
    if (!hint) return
    const timer = setTimeout(() => setHint(''), 2800)
    return () => clearTimeout(timer)
  }, [hint])

  /** 展开档案并落到指定 Tab；token 递增，PhotoInspector 收到后切一次 */
  const openInspector = useCallback((tab: InspectorTab) => {
    tabTokenRef.current += 1
    setTabRequest({ tab, token: tabTokenRef.current })
    setInspectorOpen(true)
  }, [])

  /** 点图上的框：展开档案 → 研读 → 滚到那条线程 */
  const focusThread = useCallback(
    (rootId: number) => {
      openInspector('study')
      setFocusThreadId(rootId)
    },
    [openInspector]
  )

  // 舞台尺寸（窗口缩放时要重算适应比例）
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const sync = (): void => setViewport({ w: stage.clientWidth, h: stage.clientHeight })
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // 滚轮缩放：React 的 onWheel 是 passive 的，拦不住页面滚动，这里用原生监听
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (event: WheelEvent): void => {
      if (!natural.w) return
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.0016)
      zoomAt(liveRef.current.zoom * factor, event.clientX, event.clientY)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [natural.w, zoomAt])

  // 切换照片时回到「适应窗口」，并且清掉上一张的旋转与框选
  useEffect(() => {
    setManualZoom(null)
    setPan({ x: 0, y: 0 })
    setRotation(0)
    setDrawing(false)
    setRegion(null)
    setDraft(null)
    draftRef.current = null
    drawStartRef.current = null
    setFocusThreadId(null)
    setHint('')
  }, [item?.id])

  // 圈选框来自笔记本身：侧栏没开也要能画出来，所以灯箱自己读一份
  useEffect(() => {
    if (!itemId) {
      setThreads([])
      return
    }
    let cancelled = false
    void window.api.notes
      .list(itemId)
      .then((list) => {
        if (!cancelled) setThreads(list)
      })
      .catch(() => {
        if (!cancelled) setThreads([])
      })
    return () => {
      cancelled = true
    }
  }, [itemId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      // 内层（输入框、弹窗）已经处理掉的键不要再抢
      if (e.defaultPrevented) return
      // 任何按键都算一次操作，沉浸态的隐藏计时从这里重新开始
      lastUserInputRef.current = Date.now()
      const target = e.target as HTMLElement | null
      const typing =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if (e.key === 'Escape') {
        if (typing) {
          // 正在写笔记时 Esc 只退出输入，别把整个灯箱关掉
          e.preventDefault()
          e.stopPropagation()
          target.blur()
          return
        }
        // 先关最上面一层：二级面板 → 全屏 → 框选 → 档案，最后才关灯箱
        if (moreOpen) {
          e.preventDefault()
          e.stopPropagation()
          setMoreOpen(false)
          return
        }
        if (fullscreen) {
          e.preventDefault()
          e.stopPropagation()
          void exitFullscreen()
          return
        }
        if (drawing) {
          e.preventDefault()
          e.stopPropagation()
          changeDrawing(false)
          return
        }
        if (inspectorOpen) {
          e.preventDefault()
          e.stopPropagation()
          setInspectorOpen(false)
          return
        }
        // 剩下交给外层：关闭灯箱
        return
      }
      if (typing) return

      if (e.key === '`') {
        e.preventDefault()
        setImmersive((value) => !value)
        return
      }
      if (e.key === '?') {
        e.preventDefault()
        setMoreOpen((value) => !value)
        return
      }
      if (e.key === 'F11') {
        e.preventDefault()
        void toggleFullscreen()
        return
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        if (inspectorOpen) setInspectorOpen(false)
        else openInspector('study')
        return
      }
      if (e.key === 'f' || e.key === 'F') {
        // 框选只对研读有意义：侧栏展开且停在研读 Tab
        if (!inspectorOpen || inspectorTab !== 'study') return
        e.preventDefault()
        changeDrawing(!drawing)
        return
      }
      // 灯箱只认左右键：按当前顺序翻页；J/K 是别名
      if (e.key === 'ArrowLeft' || e.key === 'j' || e.key === 'J') {
        e.preventDefault()
        if (index > 0) onNavigate(index - 1)
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'k' || e.key === 'K') {
        e.preventDefault()
        if (index < items.length - 1) onNavigate(index + 1)
        return
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        rotateBy(e.shiftKey ? -90 : 90)
        return
      }
      if (e.key === '+' || e.key === '=') {
        zoomStep(1.25)
        return
      }
      if (e.key === '-' || e.key === '_') {
        zoomStep(1 / 1.25)
        return
      }
      if (e.key === '0') resetFit()
    }
    // 捕获阶段先拿到键：Esc 取消框选/关侧栏要在「关闭灯箱」之前处理
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [
    changeDrawing,
    drawing,
    exitFullscreen,
    fullscreen,
    index,
    inspectorOpen,
    inspectorTab,
    items.length,
    moreOpen,
    onNavigate,
    openInspector,
    resetFit,
    rotateBy,
    toggleFullscreen,
    zoomStep
  ])

  if (!item) return null

  const ready = natural.w > 0 && zoom > 0
  const canPan = zoom > fitScale + 1e-4
  const percent = ready ? `${Math.round(zoom * dpr * 100)}%` : '—'

  // 没有任何拍摄信息时，底左 EXIF 整条不渲染；避免出现「f/— — ISO — 没有器材信息」的占位噪音
  const hasExif = Boolean(
    item.exif &&
      (item.exif.aperture || item.exif.shutter || item.exif.iso || item.exif.camera || item.exif.lens)
  )
  /**
   * 显示尺寸与偏移都对齐到「整物理像素」：
   * CSS 像素宽度取整会在 1.75 倍屏上变成 2999.5 物理像素，浏览器就会把图整体重采样一遍，
   * 100% 查看时反而变糊；这里换算成整数物理像素再折回 CSS。
   */
  const snap = (value: number): number => Math.round(value * dpr) / dpr
  /** 旋转后要占的画面尺寸 */
  const displayW = ready ? Math.round(shownW * zoom * dpr) / dpr : 0
  const displayH = ready ? Math.round(shownH * zoom * dpr) / dpr : 0
  /** 照片自身的布局尺寸（旋转前），90/270 度时与 displayW/H 互换 */
  const layerW = ready ? Math.round(natural.w * zoom * dpr) / dpr : 0
  const layerH = ready ? Math.round(natural.h * zoom * dpr) / dpr : 0
  const layerLeft = snap((displayW - layerW) / 2)
  const layerTop = snap((displayH - layerH) / 2)
  const offsetX = ready ? snap((viewport.w - displayW) / 2 + pan.x) : 0
  const offsetY = ready ? snap((viewport.h - displayH) / 2 + pan.y) : 0

  const onDoubleClick = (event: ReactMouseEvent<HTMLDivElement>): void => {
    // 双击左右箭头是"翻页"，不该被当成缩放开关；框选时也别乱缩放
    if (drawing) return
    if ((event.target as HTMLElement).closest('button')) return
    if (manualZoom === null) zoomAt(1 / dpr, event.clientX, event.clientY)
    else resetFit()
  }

  /** 屏幕坐标 → 照片内的归一化坐标；只取照片实际显示的那块（旋转时禁用框选） */
  const pointInImage = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const rect = imageRef.current?.getBoundingClientRect()
    if (!rect || !rect.width || !rect.height) return null
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    }
  }

  const pushDraft = (start: { x: number; y: number }, end: { x: number; y: number }): void => {
    const next = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      w: Math.abs(end.x - start.x),
      h: Math.abs(end.y - start.y)
    }
    draftRef.current = next
    setDraft(next)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    if (drawing) {
      const start = pointInImage(event.clientX, event.clientY)
      if (!start) return
      drawStartRef.current = start
      pushDraft(start, start)
      // 拖到画面外也要继续收事件，否则框会断在半路
      event.currentTarget.setPointerCapture(event.pointerId)
      return
    }
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const start = drawStartRef.current
    if (start) {
      const end = pointInImage(event.clientX, event.clientY)
      if (end) pushDraft(start, end)
      return
    }
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    // 超过阈值才算拖动，否则留给「点空白关闭」
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true
      setDragging(true)
    }
    if (!drag.moved) return
    setPan(clampPan({ x: drag.panX + dx, y: drag.panY + dy }, zoom))
  }

  /** 画框收尾：太小算误触；成功就留作待提交区域并退出框选 */
  const finishDraw = (): void => {
    drawStartRef.current = null
    const rect = draftRef.current
    draftRef.current = null
    setDraft(null)
    if (!rect) return
    if (rect.w < 0.02 || rect.h < 0.02) {
      setHint('框太小了，拖大一点再松手')
      return
    }
    setRegion(rect)
    setDrawing(false)
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (drawStartRef.current) {
      finishDraw()
      return
    }
    const drag = dragRef.current
    dragRef.current = null
    setDragging(false)
    if (drag && !drag.moved && event.target === event.currentTarget) onClose()
  }

  /** 指针被系统打断（比如切窗口）时，框到一半的作废，别留个半截框 */
  const cancelDrag = (): void => {
    drawStartRef.current = null
    draftRef.current = null
    setDraft(null)
    dragRef.current = null
    setDragging(false)
  }

  if (!item) return null

  return (
    <div
      ref={(node) => {
        shellRef.current = node
        modalRef(node)
      }}
      role="dialog"
      aria-modal="true"
      aria-label="照片查看器"
      tabIndex={-1}
      className="lightbox-fixed-dark fixed inset-0 z-50 overflow-hidden bg-[var(--lightbox)] outline-none"
      onFocus={(event: ReactFocusEvent<HTMLDivElement>) => {
        // 焦点落在弹层根节点本身不算「抓住控件」，否则一打开就永远不自动隐藏
        if (event.target !== event.currentTarget) setFocusWithin(true)
      }}
      onBlur={(event: ReactFocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false)
      }}
    >
      {/* 顶部只留文件名 + 计数：无底、无框、无 blur */}
      <div
        data-lb-chrome
        className={`pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-3 fs-3 ${infoOpacity} ${chromeMotion}`}
        style={{ width: 620, maxWidth: '62%', left: inspectorOpen ? 'calc(50% - 160px)' : '50%' }}
      >
        <span className="truncate fs-4 font-bold text-[var(--lb-text)]">{item.name}</span>
        <span className="min-w-[62px] shrink-0 fs-2 tabular-nums text-[var(--lb-faint)]">
          {index + 1} / {items.length}
        </span>
      </div>

      <div className="flex h-full min-h-0">
        <div
          ref={stageRef}
          className="relative min-h-0 flex-1 overflow-hidden select-none"
          style={{
            cursor: drawing ? 'crosshair' : dragging ? 'grabbing' : canPan ? 'grab' : 'default'
          }}
          onDoubleClick={onDoubleClick}
          onContextMenu={(event) => {
            event.preventDefault()
            // 框选时右键可能是想取消，不弹菜单
            if (drawing) return
            onContextMenu(item.id, event.clientX, event.clientY)
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
        >
        {/* 照片按目标物理像素尺寸渲染，浏览器按这个尺寸重新采样，放大时才不糊；
            旋转放在内层照片上，外层盒子用旋转后的尺寸参与居中与平移 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute left-0 top-0"
            style={
              ready
                ? {
                    width: `${displayW}px`,
                    height: `${displayH}px`,
                    transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`
                  }
                : { width: '100%', height: '100%' }
            }
          >
            <img
              ref={imageRef}
              src={photoUrl(item.id)}
              alt={item.name}
              draggable={false}
              onLoad={(event) => {
                const img = event.currentTarget
                setNatural({ w: img.naturalWidth, h: img.naturalHeight })
              }}
              className="absolute select-none pointer-events-auto"
              style={
                ready
                  ? {
                      left: `${layerLeft}px`,
                      top: `${layerTop}px`,
                      width: `${layerW}px`,
                      height: `${layerH}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      transform: `rotate(${rotation}deg)`,
                      // 10% 白勾边：夜景 / 低调人像的暗部才不会和纯黑背景糊成一片
                      boxShadow: '0 0 0 1px var(--lb-matte)'
                    }
                  : {
                      maxWidth: '100%',
                      maxHeight: '100%',
                      left: '50%',
                      top: '50%',
                      transform: 'translate(-50%, -50%)'
                    }
              }
            />
            {ready && (
              <RegionLayer
                threads={threads}
                selection={region}
                draft={draft}
                left={layerLeft}
                top={layerTop}
                width={layerW}
                height={layerH}
                rotation={rotation}
                drawing={drawing}
                onFocus={focusThread}
              />
            )}
          </div>
        </div>

        {index > 0 && (
          <button
            data-lb-chrome
            className={`absolute left-5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/8 hover:bg-white/16 grid place-items-center text-white/80 ${arrowOpacity} ${chromeMotion} ${
              chromeVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            onClick={() => onNavigate(index - 1)}
            title="上一张"
            aria-label="上一张"
          >
            <ChevronLeft size={24} strokeWidth={1.5} />
          </button>
        )}
        {index < items.length - 1 && (
          <button
            data-lb-chrome
            className={`absolute right-5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/8 hover:bg-white/16 grid place-items-center text-white/80 ${arrowOpacity} ${chromeMotion} ${
              chromeVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            onClick={() => onNavigate(index + 1)}
            title="下一张"
            aria-label="下一张"
          >
            <ChevronRight size={24} strokeWidth={1.5} />
          </button>
        )}

        {(drawing || hint) && (
          // 提示条抬到工具条上方，别和居中后的底部浮字条叠在一起
          <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1.5 fs-2 text-white/85">
            {/* 提示优先：框太小时框选模式还开着，别把提示盖掉 */}
            {hint || '在画面上拖拽，框出一块区域'}
          </div>
        )}
        </div>

        {inspectorOpen && (
          <aside className="flex min-h-0 w-[320px] shrink-0 flex-col border-l border-white/10 bg-[var(--panel)]">
            <PhotoInspector
              item={item}
              host="lightbox"
              compact
              showPreview={false}
              tabRequest={tabRequest ?? undefined}
              onTabChange={setInspectorTab}
              info={{ tags, folders, onRefresh, onPushUndo }}
              facet={{ onChanged: onRefresh }}
              study={{
                aiReady,
                canAsk: canAsk && !scopeBlocked,
                scopeBlocked,
                scopeHint,
                onNotesChange: setThreads,
                region,
                drawing,
                onRegionChange: setRegion,
                onDrawingChange: changeDrawing,
                focusThreadId,
                onThreadFocused: () => setFocusThreadId(null),
                onReferenceChange: onRefresh
              }}
            />
          </aside>
        )}
      </div>

      {/* 底左：EXIF 浮字。没有任何拍摄信息时整条不渲染，不留占位符 */}
      {hasExif && (
        <div
          data-lb-chrome
          className={`pointer-events-none absolute bottom-3 left-5 z-20 flex items-center gap-3 fs-2 tabular-nums text-[var(--lb-faint)] ${infoOpacity} ${chromeMotion}`}
        >
          {item.exif?.aperture && <span>{item.exif.aperture}</span>}
          {item.exif?.shutter && <span>{item.exif.shutter}</span>}
          {item.exif?.iso ? <span>ISO {item.exif.iso}</span> : null}
          {!inspectorOpen && (item.exif?.camera || item.exif?.lens) && (
            <>
              <span className="h-4 w-px bg-[var(--lb-rule)]" />
              <span className="min-w-0 max-w-[240px] shrink-0 truncate fs-1">
                {[item.exif?.camera, item.exif?.lens].filter(Boolean).join(' · ')}
              </span>
            </>
          )}
        </div>
      )}

      {/* 底部单行浮字条：− 百分比 + 适应 | 旋转 档案 | ⋯ ×，低频功能收进 ⋯ */}
      <div
        data-lb-chrome
        className={`absolute bottom-3 z-20 flex -translate-x-1/2 items-center gap-2 fs-2 text-[var(--lb-faint)] ${ctrlOpacity} ${chromePointer} ${chromeMotion}`}
        style={{ left: inspectorOpen ? 'calc(50% - 160px)' : '50%' }}
      >
        <button
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={() => zoomStep(1 / 1.25)}
          title="缩小 (-)"
          aria-label="缩小"
        >
          <Minus size={16} strokeWidth={1.75} />
        </button>
        <span className="min-w-[46px] text-center tabular-nums text-[var(--lb-text)]">{percent}</span>
        <button
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={() => zoomStep(1.25)}
          title="放大 (+)"
          aria-label="放大"
        >
          <Plus size={16} strokeWidth={1.75} />
        </button>
        <button
          className="h-7 rounded-full px-2 text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={resetFit}
          title="适应窗口 (0)"
        >
          适应
        </button>

        <span className="h-4 w-px bg-[var(--lb-rule)]" />
        <button
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={() => rotateBy(-90)}
          title="向左旋转 (Shift+R)"
          aria-label="向左旋转"
        >
          <RotateCcw size={16} strokeWidth={1.75} />
        </button>
        <button
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={() => rotateBy(90)}
          title="向右旋转 (R)"
          aria-label="向右旋转"
        >
          <RotateCw size={16} strokeWidth={1.75} />
        </button>
        <button
          className={`h-7 rounded-full px-2 fs-2 ${
            inspectorOpen
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]'
          }`}
          onClick={() => setInspectorOpen((value) => !value)}
          title="照片档案 (N)"
          aria-pressed={inspectorOpen}
        >
          档案
        </button>

        <div
          className="relative"
          onMouseEnter={() => setMoreOpen(true)}
          onMouseLeave={() => setMoreOpen(false)}
          onFocus={() => setMoreOpen(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setMoreOpen(false)
            }
          }}
        >
          <button
            className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
            onClick={() => setMoreOpen((value) => !value)}
            title="更多"
            aria-label="更多"
            aria-expanded={moreOpen}
          >
            <MoreHorizontal size={16} strokeWidth={1.75} />
          </button>
          {moreOpen && (
            <div className="absolute bottom-full left-1/2 z-30 mb-3 w-[248px] -translate-x-1/2 rounded-xl border border-[var(--lb-rule)] bg-[var(--lb-chrome)] p-3 fs-2 backdrop-blur-[18px]">
              <div className="mb-2 flex flex-wrap gap-1">
                <button className={MORE_BTN} onClick={() => void toggleFullscreen()}>
                  {fullscreen ? '退出全屏' : '全屏'}
                </button>
              </div>
              <div className="my-1 h-px bg-[var(--lb-rule)]" />
              {[
                ['滚轮', '缩放'],
                ['双击', '100%'],
                ['0', '适应窗口'],
                ['R / Shift+R', '旋转'],
                ['← →', '上一张 / 下一张'],
                ['F11', '全屏'],
                ['`', '工具常显'],
                ['N', '档案面板'],
                ['F', '框选'],
                ['Esc', '关闭']
              ].map(([key, value]) => (
                <div key={key} className="flex justify-between py-[3px]">
                  <span className="text-[var(--lb-faint)]">{key}</span>
                  <span className="text-[var(--lb-text)]">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--lb-faint)] hover:bg-[var(--lb-hover)] hover:text-[var(--lb-text)]"
          onClick={onClose}
          title="关闭 (Esc)"
          aria-label="关闭"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}

/**
 * 圈选层：必须复制 img 的定位样式并与它并排，缩放/平移/旋转全靠同一个盒子带过来。
 * 放进外层用百分比定位会在缩放后错位。
 */
function RegionLayer({
  threads,
  selection,
  draft,
  left,
  top,
  width,
  height,
  rotation,
  drawing,
  onFocus
}: {
  threads: NoteThread[]
  /** 已框好、还没落库的区域 */
  selection: NoteRegion | null
  /** 正在拖拽的临时框 */
  draft: NoteRegion | null
  left: number
  top: number
  width: number
  height: number
  rotation: number
  /** 框选时框不接收点击，免得抢走拖拽 */
  drawing: boolean
  /** 点框跳到对应的研读线程 */
  onFocus: (rootId: number) => void
}) {
  const marked = useMemo(
    () =>
      threads.flatMap((thread) =>
        [thread.root, ...thread.replies]
          .filter(
            (note): note is PhotoNote & { region: NoteRegion } =>
              Boolean(note.region && note.region.w > 0 && note.region.h > 0)
          )
          .map((note) => ({ note, rootId: thread.root.id }))
      ),
    [threads]
  )
  if (!marked.length && !selection && !draft) return null
  const place = (region: NoteRegion) => ({
    left: `${region.x * 100}%`,
    top: `${region.y * 100}%`,
    width: `${region.w * 100}%`,
    height: `${region.h * 100}%`
  })
  return (
    <div
      className="absolute pointer-events-none"
      style={{ left, top, width, height, transform: `rotate(${rotation}deg)` }}
    >
      {marked.map(({ note, rootId }) => (
        <div
          key={note.id}
          data-region-id={note.id}
          className="absolute rounded-[var(--r-1)] border"
          onClick={() => onFocus(rootId)}
          onPointerDown={(event) => event.stopPropagation()}
          title="看这条研读笔记"
          style={{
            ...place(note.region),
            borderColor: '#F2F5F8',
            background: 'rgba(0,0,0,0.16)',
            boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.45)',
            pointerEvents: drawing ? 'none' : 'auto',
            cursor: drawing ? 'crosshair' : 'pointer'
          }}
        />
      ))}
      {/* 待提交的框用虚线，和已经存进笔记的实线框区分开 */}
      {selection && (
        <div
          data-region-draft="selection"
          className="absolute rounded-[var(--r-1)] border border-dashed"
          style={{
            ...place(selection),
            borderColor: '#F2F5F8',
            background: 'rgba(0,0,0,0.10)',
            boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.45)'
          }}
        />
      )}
      {draft && (
        <div
          data-region-draft="drawing"
          className="absolute rounded-[var(--r-1)] border border-dashed border-[#F2F5F8] bg-black/15"
          style={{ ...place(draft), boxShadow: '0 0 0 1px rgba(0,0,0,.45)' }}
        />
      )}
    </div>
  )
}
