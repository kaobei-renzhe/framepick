import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { BrowserWindow, ClipboardItem, app, clipboard, dialog, ipcMain, nativeImage, nativeTheme, shell } from 'electron'
import sharp from 'sharp'
import { getDb, getIndexPath, getLibraryPath, openLibrary, resolveIndexDir } from './db'
import {
  importPaths,
  rebuildThumbs,
  cancelImport,
  clearPendingImport,
  getPendingImport,
  importStatus,
  isImportRunning,
  pauseImport,
  reprocessPaths,
  resumeImport
} from './importer'
import { regroup } from './grouping'
import { buildCsv, createBackup, restoreBackup } from './backup'
import { ensureLogDir, log } from './logger'
import { exportDiagnostic } from './diagnostic'
import {
  getAgentAccess,
  getAutoBackup,
  getClipAutoIndex,
  getEmbeddingModel,
  getImportOptions,
  getIndexDirFor,
  getGrownFeatures,
  getLayout,
  getSkin,
  getTheme,
  getUseCase,
  getThumbCacheLimitMB,
  getThumbQuality,
  getPortraitThumbSize,
  getPortraitColumns,
  getPickDefaults,
  getFinalsDefaults,
  getAiFolderIds,
  saveAiFolderIds,
  getXmpSettings,
  libraryKey,
  readConfig,
  saveAgentAccess,
  saveAutoBackup,
  saveClipAutoIndex,
  saveEmbeddingModel,
  saveImportOptions,
  saveGrownFeatures,
  saveLayout,
  savePickDefaults,
  saveUseCase,
  saveFinalsDefaults,
  saveSkin,
  saveXmpSettings,
  saveTheme,
  saveThumbCacheLimitMB,
  saveAiScoreMinRating,
  getAiScoreMinRating,
  saveThumbQuality,
  savePortraitThumbSize,
  savePortraitColumns,
  setIndexDirFor,
  updateConfig
} from './settings'
import { TITLEBAR_OVERLAY_HEIGHT, titleBarColors } from './titlebar'
import { refreshAgentGateway } from './agent/gateway'
import { recentAudit } from './agent/audit'
import { buildMcpClientConfig } from './agent/snippet'
import { installAppMenu, isMac, isWindows } from './platform'
import { quotaSnapshot, resetQuota, saveQuotaSettings } from './llm/quota'
import type { LlmQuotaSettings } from '../shared/quota'
import { startAutoBackup } from './scheduler'
import { assertIndexHealthy, registerSelfHealIpc } from './selfheal'
import { registerCullIpc } from './cull/ipc'
import { registerProjectsIpc } from './projects/ipc'; import { registerDeliveryIpc } from './delivery/ipc'; import { registerMetricsIpc } from './metrics/ipc'; import { registerAgentHardeningIpc } from './agent/ipc'; import { registerReliabilityIpc } from './reliability/ipc'
import { checkForUpdates, onUpdateStatus, quitAndInstall, updateStatus, updatesEnabled } from './updater'
import {
  clipStatus,
  cancelClipIndex,
  indexEmbeddings,
  invalidateClipCache,
  listEmbeddingModels,
  searchByText,
  searchSimilar
} from './embeddings'
import { autoTagStatus, clearAutoTags, getAutoTagSettings, listAutoTagCategories, runAutoTag, saveAutoTagSettings } from './autoTag'
import {
  addTagCategory,
  countTagCategoryUsage,
  removeTagCategory,
  renameTagCategory,
  reorderTagCategories
} from './tagCategories'
import { downloadModel } from './clip/download'
import { resetModel } from './clip/embedder'
import { exportSettings, importSettings } from './configTransfer'
import { isEmbeddingModelId } from './clip/models'
import { isSafeExternalUrl } from './externalUrl'
import { startAutoClipIndex, stopAutoClipIndex } from './clip/autoIndex'
import { applyRelocate, buildRelocatePlan, getLastRelocateDir, rememberRelocateDir } from './relocate'
import { deleteGear, deleteKit, gearCatalog, gearScenarios, gearSuggestions, gearUsage, listGear, listKits, recommendGear, saveGear, saveKit } from './gear'
import { startWatching, stopWatching } from './watcher'
import { startVolumeWatch, volumeStatus } from './volumes'
import {
  importPersonModel,
  portraitFlags,
  portraitStatus,
  removePersonModel,
  scanPortrait,
  setPortraitOverride
} from './portrait'
import { clearThumbCache, pruneHighCache, thumbCacheStats } from './thumbs'
import { syncLibrary } from './sync'
import { moveIndexTo } from './libraryStore'
import {
  forgetLibrary,
  libraryCover,
  listLibraries,
  relocateLibrary,
  renameLibrary,
  searchOtherLibraries,
  touchLibrary
} from './libraries'
import {
  isBlockedExecutable,
  isInside,
  isPickedPath,
  rememberPickedPath
} from './pathGuard'
import { assertPublicHttpUrl, UnsafeUrlError } from './netGuard'
import {
  applyPickReply, createPickDraft, deletePickSession, exportPickSession, exportPickSessionById,
  getPickSessionSummary, updatePickDraft, updatePickDraftItems, listPickSessionItems,
  listPickSessions, newPickToken, previewPickReply
} from './pick'
import { exportFinals } from './finals'
import { cancelActivePickbook, pickbookSaveSpec } from './pickbook/ipc'
import { normalizePickWatermark } from '../shared/pick'
import {
  checkXmpConflicts,
  exportAllXmp,
  importXmpConflicts,
  scheduleXmpForFacet,
  scheduleXmpForTag,
  scheduleXmpWrite
} from './xmp'
import {
  countNotes,
  createNote,
  deleteNote,
  listThreads,
  setItemReference,
  updateNote
} from './notes'
import {
  getStatus as getLlmStatus,
  removeApiKey,
  runCapability,
  saveApiKey,
  scorePhotos,
  testConnection,
  updateConfig as updateLlmConfig,
  autoTagPhotos,
  cacheStats as llmCacheStats,
  clearCache as llmCacheClear
} from './llm'
import {
  addToFolder,
  createFolder,
  createStack,
  createTag,
  deleteFolder,
  deleteSmart,
  deleteTag,
  findDuplicates,
  getItem,
  getItemFile,
  listFolders,
  listItems,
  listDirTree,
  listSmart,
  listTags,
  moveFolder,
  removeFromFolder,
  renameFolder,
  rescan,
  restoreItems,
  purgeAllTrashed,
  purgeItems,
  saveSmart,
  setFolderCover,
  setTag,
  setTagParent,
  stats,
  thumbPathFor,
  trashItems,
  trashMissing,
  scoreCandidateCounts,
  unstack,
  updateItem,
  bulkUpdate,
  invalidateItemTotals
} from './repo'
import {
  bulkSetFacetValue,
  createFacet,
  createFacetValue,
  deleteFacet,
  listFacets,
  renameFacet,
  setItemFacet
} from './facets'
import type {
  AgentAccessSettings,
  AppDialogOptions,
  AppDialogResult,
  AppUseCase,
  AutoBackupSettings,
  AutoTagSettings,
  CreateNoteInput,
  EmbeddingModelId,
  FilterState,
  FinalsExportInput,
  GearSpec,
  GrownFeature,
  ImportOptions,
  ImportUrlResult,
  NoteKind,
  PickDraftInput,
  PickExportInput,
  PickReplyPreview,
  PickSessionPatch,
  RelocatePair,
  RendererErrorPayload,
  RetryFailedResult,
  ScenarioId,
  ThemeMode,
  IndexMoveResult
} from '../shared/types'
import { SUPPORTED_EXT_LIST } from '../shared/formats'; import { translate, type LanguageSetting, type MessageKey } from '../shared/i18n'; import { getLanguageState, saveLanguage } from './language'
import type { LayoutSizes } from '../shared/layout'
import type { ThumbQualityPref, ThumbCacheTarget } from '../shared/thumbs'
import {
  LLM_CAPABILITY_IDS,
  type LlmSettings,
  type LlmErrorCode,
  type LlmRunOutcome,
  type LlmCapabilityId
} from '../shared/llm'
import { SKINS, type SkinId } from '../shared/skins'

/** 主进程界面文案（系统对话框 / 用户可见报错）：按当前语言取值 */
const tr = (key: MessageKey, params?: Record<string, string | number>): string => translate(getLanguageState().locale, key, params)

const imageFilters = (): Array<{ name: string; extensions: string[] }> => [
  { name: tr('dialog.filter.rawPhotos'), extensions: SUPPORTED_EXT_LIST.map((ext) => ext.slice(1)) }
]

function activeWindow(): BrowserWindow | null {
  return BrowserWindow.getAllWindows()[0] ?? null
}

/** 批量 IPC 的入口上限：渲染层一次传几万个 id 会把主进程同步 SQL 拖死 */
const MAX_IDS_PER_CALL = 500

function sanitizeIds(value: unknown, max = MAX_IDS_PER_CALL): number[] {
  if (!Array.isArray(value)) return []
  const out: number[] = []
  for (const raw of value) {
    const id = Number(raw)
    if (Number.isInteger(id) && id > 0) out.push(id)
    if (out.length >= max) break
  }
  return out
}

/** 渲染层传来的选片参数统一收口，缺字段也能安全落到默认值 */
function normalizePickExportInput(raw: PickExportInput | undefined): PickExportInput {
  const input = raw ?? ({} as PickExportInput)
  return {
    itemIds: Array.isArray(input.itemIds) ? input.itemIds : [],
    title: String(input.title ?? '').trim(),
    client: String(input.client ?? '').trim(),
    watermark: String(input.watermark ?? '').trim(),
    maxEdge: Number(input.maxEdge) || 1200,
    watermarkStyle: normalizePickWatermark(input.watermarkStyle),
    format: input.format === 'pdf' ? 'pdf' : 'html',
    lang: input.lang === 'en' ? 'en' : 'zh',
    savePath: typeof input.savePath === 'string' && input.savePath.trim() ? input.savePath.trim() : undefined
  }
}

let dialogSeq = 1
const pendingDialogs = new Map<number, (result: AppDialogResult) => void>()

/** 请求界面用自己的弹窗渲染；窗口不在时退回系统弹窗，避免流程卡死 */
function askDialog(options: AppDialogOptions): Promise<AppDialogResult> {
  const win = activeWindow()
  // 界面还没加载完就发事件会丢，这时退回系统弹窗
  if (!win || win.webContents.isLoading()) {
    const buttons = options.onlyConfirm ? [options.confirmText ?? tr('dialog.gotIt')] : [options.cancelText ?? tr('dialog.cancel'), options.confirmText ?? tr('dialog.confirm')]
    return dialog
      .showMessageBox({
        type: options.kind === 'error' ? 'error' : options.kind === 'info' ? 'info' : 'warning',
        buttons,
        defaultId: options.onlyConfirm ? 0 : 1,
        cancelId: 0,
        message: options.title,
        detail: options.detail
      })
      .then((result) => ({
        confirmed: options.onlyConfirm ? true : result.response === 1,
        checked: Boolean(options.checkboxChecked)
      }))
  }

  const id = dialogSeq++
  return new Promise((resolve) => {
    pendingDialogs.set(id, resolve)
    win.webContents.send('ui:dialog-request', { id, ...options })
  })
}

function pushImportStatus(): void {
  const status = importStatus()
  if (status) activeWindow()?.webContents.send('import:progress', status)
}

function applySkinNative(id: SkinId): void {
  const def = SKINS.find((skin) => skin.id === id) ?? SKINS[0]
  nativeTheme.themeSource = def.mode === 'auto' ? getTheme() : def.mode
  const background =
    def.mode === 'auto'
      ? nativeTheme.shouldUseDarkColors
        ? '#171818'
        : '#FAF6EE'
      : def.base
  for (const win of BrowserWindow.getAllWindows()) {
    win.setBackgroundColor(background)
    if (isWindows) {
      win.setTitleBarOverlay({ ...titleBarColors(), height: TITLEBAR_OVERLAY_HEIGHT })
    }
  }
}

function restartWatcher(): void {
  // 导入、切库、刷新之后总数都可能变，列表缓存一并失效
  invalidateItemTotals()
  startWatching((info) => {
    activeWindow()?.webContents.send('library:changed', info)
  })
}

export function stopLibraryWatcher(): void {
  stopWatching()
  stopAutoClipIndex()
}

export function registerIpc(): void {
  registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc(); registerDeliveryIpc(); registerMetricsIpc(); registerAgentHardeningIpc(); registerReliabilityIpc()
  ipcMain.handle('library:pick', async () => {
    const result = await dialog.showOpenDialog({
      title: tr('dialog.pick.library'),
      properties: ['openDirectory', 'createDirectory']
    })
    if (result.canceled || !result.filePaths[0]) return null
    rememberPickedPath(result.filePaths[0])
    return result.filePaths[0]
  })

  const isKnownLibraryPath = (dir: string): boolean => {
    if (isPickedPath(dir)) return true
    if (isInside(app.getPath('userData'), dir)) return true
    try {
      return listLibraries().some((entry) => libraryKey(entry.path) === libraryKey(dir))
    } catch {
      return false
    }
  }

  ipcMain.handle('library:create', async (_e, dir: string) => {
    if (isImportRunning()) throw new Error(tr('dialog.error.importRunning'))
    if (!isKnownLibraryPath(dir)) throw new Error(tr('dialog.error.mustPickCreate'))
    mkdirSync(dir, { recursive: true })
    // 新建的图库从零开始，索引就用这个文件夹，别沿用同路径下的旧映射
    setIndexDirFor(dir, null)
    openLibrary(dir)
    regroup()
    invalidateClipCache()
    updateConfig({ library: dir })
    touchLibrary(dir)
    restartWatcher()
    await refreshAgentGateway()
    return dir
  })

  ipcMain.handle('library:open', async (_e, dir: string) => {
    if (isImportRunning()) throw new Error(tr('dialog.error.importRunning'))
    if (!isKnownLibraryPath(dir)) throw new Error(tr('dialog.error.mustPickOpen'))
    if (!existsSync(dir)) throw new Error(tr('dialog.error.libraryMissing'))
    assertIndexHealthy(dir, existsSync(join(dir, 'library.db')))
    if (existsSync(join(dir, 'library.db'))) setIndexDirFor(dir, null)
    openLibrary(dir)
    regroup()
    invalidateClipCache()
    updateConfig({ library: dir })
    touchLibrary(dir)
    restartWatcher()
    await refreshAgentGateway()
    return dir
  })

  ipcMain.handle('library:last', async () => {
    const config = readConfig()
    if (!config.library) return { dir: null }
    assertIndexHealthy(config.library)
    const indexDir = resolveIndexDir(config.library)
    if (!existsSync(join(indexDir, 'library.db'))) {
      // 索引目录不在了：把原因带回界面，别让用户以为图库凭空消失
      const mapped = getIndexDirFor(config.library)
      const missing = libraryKey(mapped) !== libraryKey(config.library) ? mapped : config.library
      void log.warn('library', '上次的索引目录里没有 library.db', {
        library: config.library,
        indexDir
      })
      return { dir: null, indexMissing: missing }
    }
    // 重启后需要重新打开上次使用的图库，否则渲染层拿不到数据
    openLibrary(config.library)
    regroup()
    invalidateClipCache()
    touchLibrary(config.library)
    restartWatcher()
    await refreshAgentGateway()
    return { dir: config.library }
  })

  /** 索引（db + 缩略图 + 预览）当前放在哪 */
  ipcMain.handle('library:storage', () => {
    const library = getLibraryPath()
    if (!library) return null
    return { library, indexDir: getIndexPath() || library }
  })

  const moveIndex = (target: string | null): IndexMoveResult => {
    try {
      const result = moveIndexTo(target)
      return { ok: true, indexDir: result.indexDir, files: result.files, cleaned: result.cleaned }
    } catch (error) {
      return { ok: false, message: (error as Error).message }
    }
  }

  ipcMain.handle('library:index:pick', async () => {
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.pick.indexDir'),
      properties: ['openDirectory', 'createDirectory']
    })
    if (picked.canceled || !picked.filePaths[0]) return { ok: false, cancelled: true }
    rememberPickedPath(picked.filePaths[0])
    return moveIndex(picked.filePaths[0])
  })

  ipcMain.handle('library:index:move', (_e, target: string | null) => {
    if (target !== null && !isPickedPath(target) && !isInside(app.getPath('userData'), target)) {
      return { ok: false, message: tr('dialog.error.mustPickMoveIndex') }
    }
    return moveIndex(target ?? null)
  })

  ipcMain.handle('libraries:list', () => listLibraries())

  ipcMain.handle('volumes:status', () => volumeStatus())

  // 移动硬盘插回：重开监听，并把高置信匹配的照片自动接回（其余仍留给用户确认）
  startVolumeWatch((next) => {
    activeWindow()?.webContents.send('volumes:status', next)
    const recovered = [
      ...(next.libraryRecovered ? [getLibraryPath()] : []),
      ...next.recoveredSources
    ].filter(Boolean)
    if (!recovered.length) return
    restartWatcher()

    void (async () => {
      // 插回后先对账一次：同路径的「文件丢失」直接复位
      //（典型场景：盘离线时点过「刷新图库」，或离线期间文件在盘上被删 / 改名）
      try {
        const result = await rescan()
        invalidateItemTotals()
        if (result.restored > 0) {
          activeWindow()?.webContents.send('library:changed', {
            added: 0,
            missing: 0,
            restored: result.restored
          })
        }
      } catch (error) {
        void log.warn('volumes', '磁盘恢复后的对账失败', {
          error: String((error as Error)?.message ?? error)
        })
      }

      // 剩下仍标丢失的（盘上被移动 / 改名）再按 relocate 的分级匹配接回
      for (const dir of recovered) {
        try {
          const plan = await buildRelocatePlan(dir)
          if (!plan.matched.length) continue
          rememberRelocateDir(dir)
          const result = applyRelocate(plan.matched)
          if (result.relinked > 0) {
            invalidateItemTotals()
            activeWindow()?.webContents.send('library:changed', {
              added: 0,
              missing: 0,
              relinked: result.relinked
            })
          }
        } catch (error) {
          void log.warn('volumes', '磁盘恢复后自动接回失败', {
            dir,
            error: String((error as Error)?.message ?? error)
          })
        }
      }
    })()
  })

  ipcMain.handle('libraries:cover', (_e, id: string) => libraryCover(String(id)))

  ipcMain.handle('libraries:search', (_e, query: string) =>
    searchOtherLibraries(String(query ?? ''))
  )

  ipcMain.handle('libraries:rename', (_e, id: string, name: string) =>
    renameLibrary(String(id), String(name))
  )

  ipcMain.handle('libraries:forget', (_e, id: string, alsoDeleteData: boolean) =>
    forgetLibrary(String(id), Boolean(alsoDeleteData))
  )

  ipcMain.handle('libraries:relocate', async (_e, id: string) => {
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.pick.relocateLibrary'),
      properties: ['openDirectory']
    })
    if (picked.canceled || !picked.filePaths[0]) return { ok: false, cancelled: true }
    rememberPickedPath(picked.filePaths[0])
    return relocateLibrary(String(id), picked.filePaths[0])
  })

  ipcMain.handle('xmp:settings:get', () => getXmpSettings())

  ipcMain.handle('xmp:settings:save', (_e, patch: Partial<{ enabled: boolean; ignoreExternal: boolean }>) =>
    saveXmpSettings(patch ?? {})
  )

  ipcMain.handle('xmp:exportAll', async () => {
    const win = activeWindow()
    return exportAllXmp((progress) => win?.webContents.send('xmp:progress', progress))
  })

  ipcMain.handle('xmp:check', async () => {
    const win = activeWindow()
    return checkXmpConflicts((progress) => win?.webContents.send('xmp:progress', progress))
  })

  ipcMain.handle('xmp:import', (_e, itemIds: number[]) => importXmpConflicts(sanitizeIds(itemIds)))

  ipcMain.handle('items:list', (_e, filter: FilterState, offset?: number, limit?: number) =>
    listItems(filter ?? {}, offset ?? 0, limit ?? 200)
  )
  ipcMain.handle('items:get', (_e, id: number) => getItem(id))
  ipcMain.handle(
    'items:update',
    (_e, id: number, patch: { rating?: number; note?: string; url?: string; flag?: number }) => {
      updateItem(id, patch)
      invalidateItemTotals()
      scheduleXmpWrite([id])
    }
  )
  ipcMain.handle(
    'items:bulkUpdate',
    (
      _e,
      ids: number[],
      patch: { rating?: number; note?: string; noteAppend?: boolean; url?: string; flag?: number }
    ) => {
      const safe = sanitizeIds(ids)
      const updated = bulkUpdate(safe, patch)
      invalidateItemTotals()
      scheduleXmpWrite(safe)
      return updated
    }
  )
  ipcMain.handle('items:delete', (_e, ids: number[]) => {
    trashItems(sanitizeIds(ids))
    invalidateItemTotals()
    regroup()
  })
  ipcMain.handle('items:trashMissing', () => {
    const ids = trashMissing()
    invalidateItemTotals()
    if (ids.length) regroup()
    return ids
  })
  ipcMain.handle('items:restore', (_e, ids: number[]) => {
    restoreItems(sanitizeIds(ids))
    invalidateItemTotals()
    regroup()
  })
  ipcMain.handle('items:purge', (_e, ids: number[]) => {
    purgeItems(sanitizeIds(ids))
    invalidateItemTotals()
    regroup()
  })
  ipcMain.handle('items:purgeAllTrashed', () => {
    const count = purgeAllTrashed()
    invalidateItemTotals()
    regroup()
    return count
  })
  ipcMain.handle('items:stack', (_e, ids: number[]) => createStack(sanitizeIds(ids)))
  ipcMain.handle('items:unstack', (_e, stackId: number) => {
    unstack(stackId)
    regroup()
  })
  ipcMain.handle('clipboard:copyImage', async (_e, id: number) => {
    const file = getItemFile(id)
    if (!file) return false
    // 统一转 PNG 再写剪贴板，兼容 jpg/webp/RAW 提取出的预览
    const png = await sharp(file, { failOn: 'none' }).png().toBuffer()
    const item = new ClipboardItem({ 'image/png': new Blob([png], { type: 'image/png' }) })
    await clipboard.write([item])
    return true
  })
  ipcMain.handle('items:rescan', async () => {
    const result = await rescan()
    invalidateItemTotals()
    return result
  })
  ipcMain.handle('stats:get', () => stats())

  ipcMain.handle('tags:list', () => listTags())
  ipcMain.handle('tags:create', (_e, name: string, color?: string, parentId?: number | null) =>
    createTag(name, color, parentId ?? null)
  )
  ipcMain.handle('tags:delete', (_e, id: number) => {
    scheduleXmpForTag(id)
    deleteTag(id)
  })
  ipcMain.handle('tags:setParent', (_e, id: number, parentId: number | null) =>
    setTagParent(id, parentId)
  )
  ipcMain.handle('tags:set', (_e, itemIds: number[], tagId: number, add: boolean) => {
    setTag(itemIds, tagId, add)
    scheduleXmpWrite(itemIds)
  })

  // 照片研读笔记
  ipcMain.handle('notes:list', (_e, itemId: number) => listThreads(Number(itemId)))
  ipcMain.handle('notes:count', (_e, itemId: number) => countNotes(Number(itemId)))
  ipcMain.handle('notes:create', (_e, input: CreateNoteInput) =>
    createNote(input ?? ({} as CreateNoteInput))
  )
  ipcMain.handle(
    'notes:update',
    (_e, id: number, patch: Partial<{ body: string; kind: NoteKind; tags: string[] }>) =>
      updateNote(Number(id), patch ?? {})
  )
  ipcMain.handle('notes:delete', (_e, id: number) => deleteNote(Number(id)))
  ipcMain.handle('notes:setReference', (_e, itemId: number, value: boolean) => {
    const id = Number(itemId)
    setItemReference(id, Boolean(value))
    // 参考片标记也是人的判断，同步进 XMP
    scheduleXmpWrite([id])
  })

  // 人像工作台：维度、取值与照片上的标记
  ipcMain.handle('facets:list', () => listFacets())
  ipcMain.handle('facets:create', (_e, name: string) => createFacet(name))
  ipcMain.handle('facets:rename', (_e, id: string, name: string) => {
    scheduleXmpForFacet(id)
    renameFacet(id, name)
  })
  ipcMain.handle('facets:delete', (_e, id: string) => {
    scheduleXmpForFacet(id)
    deleteFacet(id)
  })
  ipcMain.handle('facets:createValue', (_e, facetId: string, name: string) =>
    createFacetValue(facetId, name)
  )
  ipcMain.handle('facets:setItem', (_e, itemId: number, facetId: string, tagIds: number[]) => {
    setItemFacet(itemId, facetId, tagIds)
    scheduleXmpWrite([itemId])
  })
  ipcMain.handle(
    'facets:bulkSet',
    (_e, itemIds: number[], facetId: string, tagId: number, add: boolean) => {
      bulkSetFacetValue(itemIds, facetId, tagId, add)
      scheduleXmpWrite(itemIds)
    }
  )

  ipcMain.handle('folders:list', () => listFolders())
  ipcMain.handle('folders:create', (_e, name: string, parentId?: number | null) =>
    createFolder(name, parentId ?? null)
  )
  ipcMain.handle('folders:rename', (_e, id: number, name: string) => renameFolder(id, name))
  ipcMain.handle('folders:move', (_e, id: number, parentId: number | null, index: number) =>
    moveFolder(id, parentId ?? null, index)
  )
  ipcMain.handle('folders:cover', (_e, id: number, itemId: number | null) =>
    setFolderCover(id, itemId ?? null)
  )
  ipcMain.handle('folders:delete', (_e, id: number) => deleteFolder(id))
  ipcMain.handle('folders:add', (_e, itemIds: number[], folderId: number) =>
    addToFolder(itemIds, folderId)
  )
  ipcMain.handle('folders:remove', (_e, itemIds: number[], folderId: number) =>
    removeFromFolder(itemIds, folderId)
  )

  ipcMain.handle('smart:list', () => listSmart())
  ipcMain.handle('smart:save', (_e, name: string, filter: FilterState) => saveSmart(name, filter))
  ipcMain.handle('smart:delete', (_e, id: number) => deleteSmart(id))

  ipcMain.handle('pick:defaults', () => getPickDefaults())

  ipcMain.handle('pick:export', async (_e, input: PickExportInput) => {
    const request = normalizePickExportInput(input)
    if (request.itemIds.length === 0) throw new Error(tr('dialog.error.noPhotosSelected'))
    const defaults = getPickDefaults()
    const startDir =
      defaults.lastDir && existsSync(defaults.lastDir) ? defaults.lastDir : app.getPath('documents')
    const token = newPickToken()
    let filePath = request.savePath ?? ''
    if (!filePath) {
      const picked = await dialog.showSaveDialog(
        pickbookSaveSpec({ format: request.format ?? 'html', title: request.title, client: request.client, token, startDir })
      )
      if (picked.canceled || !picked.filePath) return null
      filePath = picked.filePath
    }
    const win = activeWindow()
    const result = await exportPickSession(request, filePath, (progress) => {
      win?.webContents.send('pick:export-progress', progress)
    })
    savePickDefaults({
      lastDir: dirname(filePath),
      lastClient: request.client,
      watermarkStyle: request.watermarkStyle
    })
    return result
  })

  ipcMain.handle('pick:createDraft', (_e, input: PickDraftInput | undefined) =>
    createPickDraft(input ?? { itemIds: [], title: '' })
  )

  ipcMain.handle('pick:updateSession', (_e, sessionId: number, patch: PickSessionPatch) =>
    updatePickDraft(Number(sessionId), patch ?? {})
  )

  ipcMain.handle('pick:updateDraftItems', (_e, sessionId: number, itemIds: number[]) =>
    updatePickDraftItems(Number(sessionId), Array.isArray(itemIds) ? itemIds : [])
  )

  /** 草稿单生成选片页：沿用同一单号，写回 file_path / sent_at，不新建会话 */
  ipcMain.handle(
    'pick:exportSession',
    async (_e, sessionId: number, input: PickExportInput) => {
      const session = getPickSessionSummary(Number(sessionId))
      if (!session) throw new Error(tr('dialog.error.pickSessionMissing'))
      if (session.sentAt) throw new Error(tr('dialog.error.pickSessionSent'))
      const request = normalizePickExportInput(input)
      const defaults = getPickDefaults()
      const startDir =
        defaults.lastDir && existsSync(defaults.lastDir) ? defaults.lastDir : app.getPath('documents')
      let filePath = request.savePath ?? ''
      if (!filePath) {
        const picked = await dialog.showSaveDialog(
          pickbookSaveSpec({
            format: request.format ?? 'html',
            title: request.title || session.title || tr('dialog.pick.exportTitle'),
            client: request.client || session.client,
            token: session.token,
            startDir
          })
        )
        if (picked.canceled || !picked.filePath) return null
        filePath = picked.filePath
      }
      const win = activeWindow()
      const result = await exportPickSessionById(session.id, request, filePath, (progress) => {
        win?.webContents.send('pick:export-progress', progress)
      })
      savePickDefaults({
        lastDir: dirname(filePath),
        lastClient: request.client,
        watermarkStyle: request.watermarkStyle
      })
      return result
    }
  )

  ipcMain.handle('pick:exportCancel', () => cancelActivePickbook())

  ipcMain.handle('pick:sessions', () => listPickSessions())

  ipcMain.handle('pick:deleteSession', (_e, sessionId: number) => {
    deletePickSession(Number(sessionId))
  })

  ipcMain.handle('pick:sessionItems', (_e, sessionId: number) =>
    listPickSessionItems(Number(sessionId))
  )

  ipcMain.handle('pick:pickLogo', async () => {
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.pick.logo'),
      properties: ['openFile'],
      filters: [{ name: tr('dialog.filter.images'), extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }]
    })
    return picked.canceled ? null : picked.filePaths[0] ?? null
  })

  ipcMain.handle('pick:preview', (_e, sessionId: number, text: string) =>
    previewPickReply(Number(sessionId), String(text ?? ''))
  )

  ipcMain.handle('pick:apply', (_e, sessionId: number, preview: PickReplyPreview) =>
    applyPickReply(Number(sessionId), {
      keep: Array.isArray(preview?.keep) ? preview.keep : [],
      fix: Array.isArray(preview?.fix) ? preview.fix : [],
      reject: Array.isArray(preview?.reject) ? preview.reject : [], unmatched: Array.isArray(preview?.unmatched) ? preview.unmatched : [],
      rejectRest: Boolean(preview?.rejectRest),
      note: String(preview?.note ?? ''),
      total: Number(preview?.total) || 0
    })
  )

  ipcMain.handle('finals:defaults', () => getFinalsDefaults())

  ipcMain.handle('finals:export', async (_e, input: FinalsExportInput) => {
    const raw = input ?? ({} as FinalsExportInput)
    const mode: FinalsExportInput['mode'] =
      raw.mode === 'copy' || raw.mode === 'png' || raw.mode === 'webp' ? raw.mode : 'jpeg'
    const request: FinalsExportInput = {
      itemIds: Array.isArray(raw.itemIds) ? raw.itemIds.map(Number) : [],
      mode,
      maxEdge: Number.isFinite(Number(raw.maxEdge)) ? Number(raw.maxEdge) : null,
      quality: Number(raw.quality) || 90,
      naming: raw.naming === 'prefix' ? 'prefix' : 'original',
      prefix: String(raw.prefix ?? '').trim(),
      watermark: String(raw.watermark ?? '').trim(),
      watermarkStyle: normalizePickWatermark(raw.watermarkStyle),
      keepMetadata: Boolean(raw.keepMetadata),
      collision: raw.collision === 'skip' ? 'skip' : 'rename'
    }
    if (request.itemIds.length === 0) throw new Error(tr('dialog.error.noPhotosSelected'))

    const defaults = getFinalsDefaults()
    const startDir =
      defaults.lastDir && existsSync(defaults.lastDir)
        ? defaults.lastDir
        : app.getPath('pictures')
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.pick.exportDir'),
      defaultPath: startDir,
      properties: ['openDirectory', 'createDirectory']
    })
    const dir = picked.canceled ? null : picked.filePaths[0]
    if (!dir) return null

    const win = activeWindow()
    const result = await exportFinals(request, dir, (progress) => {
      win?.webContents.send('finals:progress', progress)
    })
    saveFinalsDefaults({
      lastDir: dir,
      mode: request.mode,
      maxEdge: request.maxEdge,
      quality: request.quality,
      naming: request.naming,
      prefix: request.prefix,
      watermark: request.watermark,
      watermarkStyle: request.watermarkStyle,
      keepMetadata: request.keepMetadata,
      collision: request.collision
    })
    return result
  })

  ipcMain.handle('import:pickImages', async () => {
    const result = await dialog.showOpenDialog({
      title: tr('dialog.pick.images'),
      properties: ['openFile', 'multiSelections'],
      filters: imageFilters()
    })
    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('import:pickFolder', async () => {
    const result = await dialog.showOpenDialog({
      title: tr('dialog.pick.importFolder'),
      properties: ['openDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('import:paths', async (_e, paths: string[], options?: Partial<ImportOptions>) => {
    const win = activeWindow()
    // 记住这次的扫描选项，下次导入自动沿用
    const settings = saveImportOptions(options ?? {})
    const result = await importPaths(
      paths ?? [],
      (progress) => {
        win?.webContents.send('import:progress', progress)
      },
      true,
      settings
    )
    // 新导入的目录要纳入监听范围
    restartWatcher()
    return result
  })

  /**
   * Ctrl+V 粘贴剪贴板图片：截图类剪贴板没有磁盘路径，
   * 先落成图库「粘贴图片」目录里的 PNG，再走现有导入流程，不另建入库逻辑。
   */
  ipcMain.handle('import:pasteImage', async () => {
    const library = getLibraryPath()
    if (!library) return { ok: false, reason: 'no-library' as const }

    // Electron 45 的剪贴板是异步 W3C 风格 API：read() 拿到条目，再按 MIME 取 Blob
    let image: { data: Buffer; ext: string } | null = null
    try {
      const entries = await clipboard.read()
      for (const entry of entries) {
        const mime = entry.types.find((type) => type.startsWith('image/'))
        if (!mime) continue
        const blob = (await entry.getType(mime)) as Blob
        const buffer = Buffer.from(await blob.arrayBuffer())
        const ext =
          mime === 'image/jpeg'
            ? 'jpg'
            : mime === 'image/png'
              ? 'png'
              : mime === 'image/webp'
                ? 'webp'
                : mime === 'image/tiff'
                  ? 'tif'
                  : ''
        // bmp / gif 这类图库不直接收的格式，统一转成 PNG
        image = ext ? { data: buffer, ext } : { data: await sharp(buffer).png().toBuffer(), ext: 'png' }
        break
      }
    } catch {
      image = null
    }
    if (!image) return { ok: false, reason: 'empty' as const }

    const dir = join(library, '粘贴图片')
    mkdirSync(dir, { recursive: true })
    const now = new Date()
    const pad = (value: number, length = 2): string => String(value).padStart(length, '0')
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
      now.getHours()
    )}${pad(now.getMinutes())}${pad(now.getSeconds())}-${pad(now.getMilliseconds(), 3)}`
    const file = join(dir, `截图-${stamp}.${image.ext}`)
    writeFileSync(file, image.data)

    const win = activeWindow()
    const result = await importPaths(
      [file],
      (progress) => {
        win?.webContents.send('import:progress', progress)
      },
      true,
      { recursive: false, skipDuplicates: true }
    )
    restartWatcher()
    const row = getDb().prepare('SELECT id FROM items WHERE path = ?').get(file) as
      | { id: number }
      | undefined
    return { ok: true, itemId: row?.id ?? null, added: result.added }
  })

  /**
   * 拖图片网址进来：下载到图库「网页图片」目录，再走现有导入流程。
   * 只接受 http/https 与图片 MIME，失败一律返回 reason，不抛异常。
   */
  ipcMain.handle('import:fromUrl', async (_e, raw: string): Promise<ImportUrlResult> => {
    const library = getLibraryPath()
    if (!library) return { ok: false, reason: 'no-library' }

    let sourceUrl: URL
    try {
      sourceUrl = await assertPublicHttpUrl(String(raw))
    } catch {
      return { ok: false, reason: 'invalid-url' }
    }

    const maxBytes = 30 * 1024 * 1024
    let buffer: Buffer
    let mime = ''
    try {
      let response: Response | null = null
      // 手动跟随重定向，每一跳都重新校验，防止 302 跳到内网
      for (let hop = 0; hop <= 3; hop++) {
        response = await fetch(sourceUrl, {
          redirect: 'manual',
          signal: AbortSignal.timeout(20000)
        })
        const location = response.headers.get('location')
        if ([301, 302, 303, 307, 308].includes(response.status) && location) {
          void response.body?.cancel()
          sourceUrl = await assertPublicHttpUrl(new URL(location, sourceUrl).toString())
          continue
        }
        break
      }
      if (!response || !response.ok) return { ok: false, reason: 'download-failed' }
      mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
      if (!mime.startsWith('image/') || mime === 'image/svg+xml') {
        return { ok: false, reason: 'not-image' }
      }
      if (Number(response.headers.get('content-length') || 0) > maxBytes) {
        return { ok: false, reason: 'too-large' }
      }
      buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.length > maxBytes) return { ok: false, reason: 'too-large' }
    } catch (error) {
      return {
        ok: false,
        reason: error instanceof UnsafeUrlError ? 'invalid-url' : 'download-failed'
      }
    }

    // 图库直接收的格式原样落盘；gif / bmp / avif 之类先转 PNG
    const passthrough: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/tiff': 'tif'
    }
    let ext = passthrough[mime] ?? ''
    if (!ext) {
      try {
        buffer = await sharp(buffer).png().toBuffer()
        ext = 'png'
      } catch {
        return { ok: false, reason: 'not-image' }
      }
    }

    let stem = ''
    try {
      stem = decodeURIComponent(basename(sourceUrl.pathname))
    } catch {
      stem = basename(sourceUrl.pathname)
    }
    stem = stem
      .replace(/\.[^.]+$/, '')
      .replace(/[\\/:*?"<>|]/g, '')
      .trim()
      .slice(0, 60)
    if (!stem) stem = '网页图片'

    const now = new Date()
    const pad = (value: number, length = 2): string => String(value).padStart(length, '0')
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
      now.getHours()
    )}${pad(now.getMinutes())}${pad(now.getSeconds())}-${pad(now.getMilliseconds(), 3)}`

    const dir = join(library, '网页图片')
    mkdirSync(dir, { recursive: true })
    const file = join(dir, `${stem}-${stamp}.${ext}`)
    try {
      writeFileSync(file, buffer)
    } catch (error) {
      void log.warn('import', '网址图片写入失败', { url: sourceUrl.toString(), error: String(error) })
      return { ok: false, reason: 'download-failed' }
    }

    const win = activeWindow()
    const result = await importPaths(
      [file],
      (progress) => {
        win?.webContents.send('import:progress', progress)
      },
      true,
      { recursive: false, skipDuplicates: true }
    )
    restartWatcher()
    getDb().prepare('UPDATE items SET source_url = ? WHERE path = ?').run(sourceUrl.toString(), file)
    const row = getDb().prepare('SELECT id FROM items WHERE path = ?').get(file) as
      | { id: number }
      | undefined
    return { ok: true, itemId: row?.id ?? null, added: result.added }
  })

  /** 重试导入失败的记录：只重算已有行，不扫描磁盘、不新增记录 */
  ipcMain.handle('import:retryFailed', async (): Promise<RetryFailedResult> => {
    const rows = getDb()
      .prepare('SELECT path FROM items WHERE error IS NOT NULL AND trashed = 0')
      .all() as Array<{ path: string }>
    if (rows.length === 0) return { total: 0, recovered: 0, failed: 0 }
    const win = activeWindow()
    const result = await reprocessPaths(rows.map((row) => row.path), (progress) => {
      win?.webContents.send('import:progress', progress)
    })
    restartWatcher()
    return { total: rows.length, recovered: result.refreshed, failed: result.failed }
  })

  ipcMain.handle('import:pause', () => {
    pauseImport()
    pushImportStatus()
  })

  ipcMain.handle('import:resume', () => {
    resumeImport()
    pushImportStatus()
  })

  ipcMain.handle('import:cancel', () => {
    cancelImport()
    pushImportStatus()
  })

  ipcMain.handle('import:status', () => importStatus())

  ipcMain.handle('import:options:get', () => getImportOptions())

  ipcMain.handle('import:options:save', (_e, patch: Partial<ImportOptions>) =>
    saveImportOptions(patch ?? {})
  )

  ipcMain.handle('import:pending', () => getPendingImport())

  ipcMain.handle('import:pending:discard', () => {
    clearPendingImport()
  })

  ipcMain.handle('dirs:tree', () => listDirTree())

  ipcMain.handle('library:sync', async () => {
    const win = activeWindow()
    const result = await syncLibrary((progress) => {
      win?.webContents.send('import:progress', progress)
    }, getImportOptions())
    // 新出现的目录也要纳入监听
    restartWatcher()
    return result
  })

  ipcMain.handle('duplicates:find', () => findDuplicates())

  ipcMain.handle('library:backup', async () => {
    const choice = await askDialog({
      title: tr('dialog.backup.title'),
      detail: tr('dialog.backup.detail'),
      confirmText: tr('dialog.backup.confirm'),
      checkboxLabel: tr('dialog.backup.checkbox'),
      checkboxChecked: true
    })
    if (!choice.confirmed) return null

    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    const result = await dialog.showSaveDialog({
      title: tr('dialog.save.backup'),
      defaultPath: join(app.getPath('documents'), `framepick-backup-${stamp}.zip`),
      filters: [{ name: tr('dialog.filter.zip'), extensions: ['zip'] }]
    })
    if (result.canceled || !result.filePath) return null
    return createBackup(result.filePath, choice.checked)
  })

  ipcMain.handle('library:restore', async () => {
    if (isImportRunning()) throw new Error(tr('dialog.error.importRunningRestore'))
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.restore.pickTitle'),
      properties: ['openFile'],
      filters: [{ name: tr('dialog.filter.zip'), extensions: ['zip'] }]
    })
    if (picked.canceled || !picked.filePaths[0]) return null

    const target = await dialog.showOpenDialog({
      title: tr('dialog.restore.targetTitle'),
      properties: ['openDirectory', 'createDirectory']
    })
    if (target.canceled || !target.filePaths[0]) return null
    const dir = target.filePaths[0]

    // 不能覆盖当前正在使用的图库：数据库连接还开着（WAL），强行写 library.db 有损坏风险
    const current = getLibraryPath()
    if (current && resolve(dir).toLowerCase() === resolve(current).toLowerCase()) {
      await askDialog({
        kind: 'error',
        title: tr('dialog.restore.sameTitle'),
        detail: tr('dialog.restore.sameDetail'),
        onlyConfirm: true,
        confirmText: tr('dialog.gotIt')
      })
      return null
    }

    if (existsSync(join(dir, 'library.db'))) {
      const confirm = await askDialog({
        kind: 'warning',
        title: tr('dialog.restore.existingTitle'),
        detail: tr('dialog.restore.existingDetail'),
        confirmText: tr('dialog.overwrite'),
        danger: true
      })
      if (!confirm.confirmed) return null
    }

    restoreBackup(picked.filePaths[0], dir)
    // 恢复出来的库文件就在这个目录里，清掉可能存在的旧索引映射
    setIndexDirFor(dir, null)
    openLibrary(dir)
    // 恢复的是另一套数据，旧的向量缓存必须丢弃
    invalidateClipCache()
    regroup()
    updateConfig({ library: dir })
    touchLibrary(dir)
    restartWatcher()

    // 备份可能没打包缩略图，这里补齐，避免恢复后整页破图
    const win = activeWindow()
    await rebuildThumbs((progress) => win?.webContents.send('import:progress', progress))
    return dir
  })

  ipcMain.handle('library:exportCsv', async () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    const result = await dialog.showSaveDialog({
      title: tr('dialog.save.exportCsv'),
      defaultPath: join(app.getPath('documents'), `framepick-list-${stamp}.csv`),
      filters: [{ name: tr('dialog.filter.csv'), extensions: ['csv'] }]
    })
    if (result.canceled || !result.filePath) return null
    const { content, count } = buildCsv()
    writeFileSync(result.filePath, content, 'utf8')
    return { path: result.filePath, count }
  })

  ipcMain.handle('shell:showItem', (_e, path: string) => {
    if (typeof path !== 'string' || !path) return
    try {
      // 只允许定位图库里真实登记过的文件，避免渲染层拿任意路径去探测
      const row = getDb().prepare('SELECT 1 AS ok FROM items WHERE path = ?').get(path)
      if (!row) return
    } catch {
      return
    }
    shell.showItemInFolder(path)
  })

  // 打开外部链接：只放行 https，避免 file:// / javascript: 之类被滥用
  ipcMain.handle('shell:openExternal', async (_e, url: string) => {
    const target = String(url ?? '').trim()
    if (!isSafeExternalUrl(target)) return false
    try {
      await shell.openExternal(target)
      return true
    } catch {
      return false
    }
  })

  // 灯箱全屏：不传参数时按当前状态取反，返回切换后的结果
  ipcMain.handle('window:setFullScreen', (_e, value?: boolean) => {
    const win = activeWindow()
    if (!win) return false
    const next = typeof value === 'boolean' ? value : !win.isFullScreen()
    win.setFullScreen(next)
    return next
  })
  ipcMain.handle('window:isFullScreen', () => activeWindow()?.isFullScreen() ?? false)

  // 灯箱沉浸：Windows 用同色 overlay 配色「藏」三键，macOS 直接隐藏红绿灯
  ipcMain.handle('window:setOverlayImmersive', (_e, immersive: boolean) => {
    if (isWindows) {
      for (const win of BrowserWindow.getAllWindows()) {
        win.setTitleBarOverlay(
          immersive
            ? {
                color: '#0B0B0B',
                symbolColor: '#0B0B0B',
                height: TITLEBAR_OVERLAY_HEIGHT
              }
            : { ...titleBarColors(), height: TITLEBAR_OVERLAY_HEIGHT }
        )
      }
      return true
    }
    if (isMac) {
      for (const win of BrowserWindow.getAllWindows()) {
        win.setWindowButtonVisibility(!immersive)
      }
      return true
    }
    return false
  })

  // Alt + 拖拽卡片：交给系统原生拖拽，可直接拖到资源管理器 / 其它应用
  ipcMain.on('shell:startDrag', (event, itemId: number) => {
    const file = getItemFile(itemId)
    if (!file || !existsSync(file)) return
    const thumb = thumbPathFor(itemId, 'low')
    const iconPath = existsSync(thumb) ? thumb : thumbPathFor(itemId, 'mid')
    const icon = existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty()
    event.sender.startDrag({ file, icon })
  })

  ipcMain.handle('relocate:last', () => getLastRelocateDir())

  ipcMain.handle('relocate:plan', (_e, dir: string) => buildRelocatePlan(dir))

  ipcMain.handle('relocate:pick', async () => {
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.pick.relocateImages'),
      properties: ['openDirectory']
    })
    if (picked.canceled || !picked.filePaths[0]) return null
    const dir = picked.filePaths[0]
    rememberPickedPath(dir)
    const plan = await buildRelocatePlan(dir)
    rememberRelocateDir(dir)
    return plan
  })

  ipcMain.handle('relocate:apply', (_e, pairs: RelocatePair[]) => {
    const result = applyRelocate(pairs ?? [])
    invalidateItemTotals()
    return result
  })

  ipcMain.handle('gear:list', () => listGear())
  ipcMain.handle('gear:save', (_e, item: GearSpec & { id?: string }) => saveGear(item))
  ipcMain.handle('gear:delete', (_e, id: string) => deleteGear(id))
  ipcMain.handle('gear:catalog', () => gearCatalog())
  ipcMain.handle('gear:suggestions', () => gearSuggestions())
  ipcMain.handle('gear:scenarios', () => gearScenarios())
  ipcMain.handle('gear:recommend', (_e, scenario: ScenarioId) => recommendGear(scenario))
  ipcMain.handle('gear:usage', () => gearUsage())
  ipcMain.handle('gear:kits', () => listKits())
  ipcMain.handle(
    'gear:kitSave',
    (
      _e,
      kit: { name: string; scenario: ScenarioId; bodyId?: string; lensId?: string; accessoryIds?: string[] }
    ) => saveKit(kit)
  )
  ipcMain.handle('gear:kitDelete', (_e, id: string) => deleteKit(id))

  ipcMain.handle('settings:autoBackup:get', () => getAutoBackup())

  ipcMain.handle('settings:theme:get', () => getTheme())

  ipcMain.handle('settings:theme:save', (_e, mode: ThemeMode) => {
    const next = saveTheme(mode)
    // 固定深浅的皮肤会覆盖主题设置，这里统按当前皮肤刷新原生外观
    applySkinNative(getSkin())
    return next
  })

  ipcMain.handle('settings:skin:get', () => getSkin())

  ipcMain.handle('settings:skin:save', (_e, id: SkinId) => {
    const next = saveSkin(id)
    applySkinNative(next)
    return next
  })

  ipcMain.handle('settings:useCase:get', () => getUseCase())

  ipcMain.handle('settings:useCase:save', (_e, value: AppUseCase) => saveUseCase(value))

  ipcMain.handle('settings:grownFeatures:get', () => getGrownFeatures())

  ipcMain.handle('settings:grownFeatures:save', (_e, features: GrownFeature[]) => saveGrownFeatures(features))

  ipcMain.handle('settings:language:get', () => getLanguageState())

  ipcMain.handle('settings:language:save', (_e, value: LanguageSetting) => { saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state })

  ipcMain.handle('app:info', () => {
    const userData = app.getPath('userData')
    return {
      version: app.getVersion(),
      userData,
      modelsDir: join(userData, 'models')
    }
  })

  // 诊断包只收日志与运行环境，不碰 config.json / library.db / 照片 / 图库路径
  ipcMain.handle('diag:export', async () => {
    const picked = await dialog.showSaveDialog({
      title: tr('dialog.save.diag'),
      defaultPath: join(app.getPath('documents'), 'framepick-diagnostic.zip'),
      filters: [{ name: 'ZIP', extensions: ['zip'] }]
    })
    if (picked.canceled || !picked.filePath) return null
    return exportDiagnostic(picked.filePath)
  })

  ipcMain.handle('diag:openLogDir', async () => {
    const dir = await ensureLogDir()
    const error = await shell.openPath(dir)
    if (error) throw new Error(error)
  })

  // 渲染侧异常只落日志，不弹窗：界面自己的错误提示已经覆盖用户可见反馈
  ipcMain.handle('diag:rendererError', (_e, payload: RendererErrorPayload) => {
    const message = typeof payload?.message === 'string' ? payload.message : '未知渲染异常'
    log.error('renderer', message, {
      stack: typeof payload?.stack === 'string' ? payload.stack.slice(0, 1000) : undefined,
      url: typeof payload?.url === 'string' ? payload.url : undefined
    })
  })

  ipcMain.handle('update:status', () => updateStatus())
  // 没配更新源时关于页直接隐藏入口，而不是显示一个永远失败的按钮
  ipcMain.handle('update:enabled', () => updatesEnabled())
  ipcMain.handle('update:check', () => checkForUpdates())
  ipcMain.handle('update:install', () => quitAndInstall())
  // 状态变化（检查中 / 下载进度 / 下载完成）主动推给设置页
  onUpdateStatus((next) => {
    activeWindow()?.webContents.send('update:status', next)
  })

  ipcMain.handle('settings:export', async () => {
    const picked = await dialog.showSaveDialog({
      title: tr('dialog.save.exportConfig'),
      defaultPath: join(app.getPath('documents'), 'framepick-settings.json'),
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (picked.canceled || !picked.filePath) return null
    return exportSettings(picked.filePath)
  })

  ipcMain.handle('settings:import', async () => {
    const picked = await dialog.showOpenDialog({
      title: tr('dialog.open.importConfig'),
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (picked.canceled || !picked.filePaths[0]) return null
    return importSettings(picked.filePaths[0])
  })

  ipcMain.handle('shell:openPath', async (_e, path: string) => {
    if (typeof path !== 'string' || !path || !existsSync(path)) {
      throw new Error(tr('dialog.error.pathUnavailable'))
    }
    const library = getLibraryPath()
    const index = getIndexPath()
    const roots = [
      app.getPath('userData'),
      join(app.getPath('userData'), 'models'),
      library,
      index,
      library ? dirname(library) : ''
    ].filter(Boolean)
    if (!roots.some((root) => isInside(root, path))) {
      throw new Error(tr('dialog.error.onlyAppDataDir'))
    }
    if (isBlockedExecutable(path)) throw new Error(tr('dialog.error.cannotOpenExecutable'))
    const error = await shell.openPath(path)
    if (error) throw new Error(error)
  })

  ipcMain.handle('settings:layout:get', () => getLayout())

  ipcMain.handle('settings:layout:save', (_e, patch: Partial<LayoutSizes>) => saveLayout(patch ?? {}))

  ipcMain.handle('settings:thumbQuality:get', () => getThumbQuality())

  ipcMain.handle('settings:thumbQuality:save', (_e, pref: ThumbQualityPref) => saveThumbQuality(pref))

  ipcMain.handle('settings:portraitThumbSize:get', () => getPortraitThumbSize())

  ipcMain.handle('settings:portraitThumbSize:save', (_e, size: number) => savePortraitThumbSize(size))

  ipcMain.handle('settings:portraitColumns:get', () => getPortraitColumns())

  ipcMain.handle('settings:portraitColumns:save', (_e, columns: number) =>
    savePortraitColumns(columns)
  )

  ipcMain.handle('thumbs:cacheStats', () => thumbCacheStats())

  ipcMain.handle('thumbs:cacheClear', (_e, target: ThumbCacheTarget) =>
    clearThumbCache(target === 'all' ? 'all' : 'high')
  )

  ipcMain.handle('settings:thumbCacheLimit:get', () => getThumbCacheLimitMB())

  ipcMain.handle('settings:thumbCacheLimit:save', async (_e, mb: number) => {
    const limit = saveThumbCacheLimitMB(mb)
    // 调小上限时立刻生效，不用等下次浏览触发
    const freed = await pruneHighCache(true)
    return { limit, freed }
  })

  ipcMain.handle('settings:autoBackup:save', (_e, patch: Partial<AutoBackupSettings>) =>
    saveAutoBackup(patch)
  )

  ipcMain.handle('settings:autoBackup:pickDir', async () => {
    const result = await dialog.showOpenDialog({
      title: tr('dialog.pick.autoBackup'),
      properties: ['openDirectory', 'createDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  // 外部 Agent 接入（MCP 网关）：设置读写、最近审计与客户端配置片段
  ipcMain.handle('agent:access:get', () => getAgentAccess())

  ipcMain.handle('agent:access:set', async (_e, next: AgentAccessSettings) => {
    const saved = saveAgentAccess({
      enabled: next?.enabled === true,
      allowWrite: next?.allowWrite === true
    })
    await refreshAgentGateway()
    return saved
  })

  ipcMain.handle('agent:audit:recent', () => recentAudit(20))

  ipcMain.handle('agent:mcp:snippet', () =>
    buildMcpClientConfig({
      isPackaged: app.isPackaged,
      execPath: process.execPath,
      resourcesPath: process.resourcesPath,
      appPath: app.getAppPath()
    })
  )

  ipcMain.handle('clip:status', () => clipStatus())
  ipcMain.handle('clip:models', () => listEmbeddingModels())
  ipcMain.handle('clip:selectModel', (_e, id: EmbeddingModelId) => {
    if (!isEmbeddingModelId(id)) throw new Error(tr('dialog.error.unknownEmbeddingModel'))
    // 正在跑旧模型的索引就先停下，避免切完还在往旧 tag 里写
    cancelClipIndex()
    saveEmbeddingModel(id)
    // 换模型后必须丢掉旧 session 和向量缓存，否则会拿错维度的向量去比对
    resetModel()
    invalidateClipCache()
    const status = clipStatus()
    activeWindow()?.webContents.send('clip:auto-status', status)
    return status
  })
  ipcMain.handle('clip:autoIndex:get', () => getClipAutoIndex())

  ipcMain.handle('clip:autoIndex:save', (_e, enabled: boolean) => saveClipAutoIndex(enabled))

  ipcMain.handle('clip:index', async () => {
    const win = activeWindow()
    try {
      return await indexEmbeddings((progress) => {
        win?.webContents.send('clip:index-progress', progress)
      })
    } finally {
      // 成功、取消、异常都要让界面收起进度卡片
      win?.webContents.send('clip:index-end')
    }
  })

  ipcMain.handle('clip:cancel', () => {
    cancelClipIndex()
  })

  ipcMain.handle(
    'clip:searchText',
    (
      _e,
      query: string,
      filter: FilterState,
      limit?: number,
      offset?: number,
      cap?: number
    ) => searchByText(query, filter ?? {}, limit ?? 200, offset ?? 0, cap)
  )

  ipcMain.handle('clip:similar', (_e, itemId: number, limit?: number, offset?: number) =>
    searchSimilar(itemId, limit ?? 200, offset ?? 0)
  )

  ipcMain.handle('clip:download', async (_e, modelId?: EmbeddingModelId) => {
    const win = activeWindow()
    const id = isEmbeddingModelId(modelId) ? modelId : getEmbeddingModel()
    try {
      const dir = await downloadModel(id, (progress) => {
        if (win && !win.isDestroyed()) win.webContents.send('clip:download-progress', progress)
      })
      resetModel(id)
      return dir
    } finally {
      // 设置页也会直接调这个入口；统一发结束事件，避免全局下载卡片停在 100%
      if (win && !win.isDestroyed()) win.webContents.send('clip:download-end')
    }
  })

  ipcMain.handle('portrait:status', () => portraitStatus())

  ipcMain.handle('portrait:flags', (_e, ids: number[]) =>
    portraitFlags(Array.isArray(ids) ? ids : [])
  )

  ipcMain.handle('portrait:importModel', async () => {
    const result = await dialog.showOpenDialog({
      title: tr('dialog.pick.portraitModel'),
      properties: ['openFile'],
      filters: [{ name: tr('dialog.filter.onnx'), extensions: ['onnx'] }]
    })
    if (result.canceled || !result.filePaths[0]) return null
    importPersonModel(result.filePaths[0])
    return portraitStatus()
  })

  ipcMain.handle('portrait:removeModel', () => {
    removePersonModel()
    return portraitStatus()
  })

  ipcMain.handle('portrait:scan', (_e, ids: number[]) =>
    scanPortrait(Array.isArray(ids) ? ids : [])
  )

  ipcMain.handle('portrait:override', (_e, ids: number[], value: 0 | 1 | null) =>
    setPortraitOverride(
      Array.isArray(ids) ? ids : [],
      value === 0 || value === 1 ? value : null
    )
  )

  ipcMain.handle('clip:autoTagCategories', () => listAutoTagCategories())

  ipcMain.handle('clip:tagCategory:add', (_e, name: string) => addTagCategory(name))
  ipcMain.handle('clip:tagCategory:rename', (_e, from: string, to: string) =>
    renameTagCategory(from, to)
  )
  ipcMain.handle('clip:tagCategory:remove', (_e, name: string) => removeTagCategory(name))
  ipcMain.handle('clip:tagCategory:reorder', (_e, names: string[]) =>
    reorderTagCategories(Array.isArray(names) ? names : [])
  )
  ipcMain.handle('clip:tagCategory:count', (_e, name: string) => countTagCategoryUsage(name))

  ipcMain.handle('clip:autoTagSettings:get', () => getAutoTagSettings())

  ipcMain.handle('clip:autoTagSettings:save', (_e, patch: Partial<AutoTagSettings>) =>
    saveAutoTagSettings(patch ?? {})
  )

  ipcMain.handle('clip:autoTagStatus', () => autoTagStatus())

  ipcMain.handle('clip:autoTag', async () => {
    const win = activeWindow()
    return runAutoTag((progress) => win?.webContents.send('clip:autotag-progress', progress))
  })

  ipcMain.handle('clip:autoTagClear', () => clearAutoTags())

  startAutoBackup((result) => {
    activeWindow()?.webContents.send('backup:auto', result)
  })

  // 闲时自动建立语义索引：系统空闲 2 分钟后才会开始，小批量慢慢跑
  startAutoClipIndex((status) => {
    activeWindow()?.webContents.send('clip:auto-status', status)
  })

  ipcMain.handle('ui:confirm', async (_e, message: string, detail?: string) => {
    const result = await askDialog({ title: message, detail, confirmText: tr('dialog.confirm') })
    return result.confirmed
  })

  // 大模型：渲染层只碰状态与能力调用，密钥始终留在主进程
  ipcMain.handle('llm:status', () => getLlmStatus())
  // AI 用量配额：只对外部服务商调用计量，本地模型不经过这里
  ipcMain.handle('llm:quota', () => quotaSnapshot())
  ipcMain.handle('llm:quota:save', (_e, patch: Partial<LlmQuotaSettings>) =>
    saveQuotaSettings(patch ?? {})
  )
  ipcMain.handle('llm:quota:reset', () => resetQuota())
  ipcMain.handle('llm:settings:save', (_e, patch: Partial<LlmSettings>) =>
    updateLlmConfig(patch ?? {})
  )
  ipcMain.handle('llm:key:save', (_e, modelId: string, key: string) =>
    saveApiKey(String(modelId ?? ''), String(key ?? ''))
  )
  ipcMain.handle('llm:key:clear', (_e, modelId: string) => removeApiKey(String(modelId ?? '')))
  ipcMain.handle('llm:test', (_e, modelId?: string) =>
    testConnection(modelId ? String(modelId) : undefined)
  )
  // 用信封返回：IPC 抛出的 Error 会丢掉 code，渲染层就没法区分"未配置"和"限流"
  const envelope = async <T>(run: () => Promise<T>): Promise<LlmRunOutcome> => {
    try {
      return { ok: true, data: await run() }
    } catch (error) {
      const code = (error as { code?: LlmErrorCode }).code ?? 'unknown'
      return { ok: false, code, message: (error as Error)?.message || tr('dialog.error.callFailed') }
    }
  }

  ipcMain.handle('llm:run', (_e, id: string, input: unknown, force?: boolean) =>
    envelope(() => runCapability(String(id ?? ''), input, { force: Boolean(force) }))
  )
  // 评分与其它能力不同：结果要落库，所以单独开一个通道
  ipcMain.handle('llm:quality', (_e, itemIds: number[], force?: boolean) =>
    envelope(() => scorePhotos(Array.isArray(itemIds) ? itemIds : [], Boolean(force)))
  )

  // 大模型版自动分类：与本地零样本写同一张 auto_tags，靠 model 前缀区分来源
  ipcMain.handle('llm:autoTag', (_e, itemIds: number[]) =>
    envelope(() => autoTagPhotos(Array.isArray(itemIds) ? itemIds : []))
  )

  // AI 评分的星级门槛：设置页读写 + 当前范围内的照片数
  ipcMain.handle('llm:scoreMinRating:get', () => getAiScoreMinRating())
  ipcMain.handle('llm:scoreMinRating:save', (_e, value: number) => saveAiScoreMinRating(value))
  ipcMain.handle('llm:scopeFolders:get', () => {
    const ids = getAiFolderIds()
    if (!ids.length) return ids
    // 文件夹可能被删过、或换过图库：清掉不存在的 id，别让范围莫名挡住照片
    try {
      const known = new Set(listFolders().map((folder) => folder.id))
      const valid = ids.filter((id) => known.has(id))
      if (valid.length !== ids.length) saveAiFolderIds(valid)
      return valid
    } catch {
      return ids
    }
  })
  ipcMain.handle('llm:scopeFolders:save', (_e, ids: number[]) =>
    saveAiFolderIds(Array.isArray(ids) ? ids.map(Number) : [])
  )
  ipcMain.handle('llm:scoreCandidates', () =>
    scoreCandidateCounts(getAiScoreMinRating(), getAiFolderIds())
  )
  // 结果缓存：命中不花钱，所以只给统计与清理，不留开关
  ipcMain.handle('llm:cache:stats', () => llmCacheStats())
  ipcMain.handle('llm:cache:clear', (_e, capabilityId?: string) => {
    // 不传 = 清全部；传了就必须是已知能力，避免拼错 id 被当成"清全部"
    if (capabilityId === undefined || capabilityId === null || capabilityId === '') {
      return llmCacheClear()
    }
    if (!LLM_CAPABILITY_IDS.includes(capabilityId as LlmCapabilityId)) return 0
    return llmCacheClear(capabilityId as LlmCapabilityId)
  })

  ipcMain.on('ui:dialog-reply', (_e, id: number, result: AppDialogResult) => {
    const resolve = pendingDialogs.get(id)
    if (!resolve) return
    pendingDialogs.delete(id)
    resolve({ confirmed: Boolean(result?.confirmed), checked: Boolean(result?.checked) })
  })
}
