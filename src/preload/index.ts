import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type {
  Api,
  AppDialogRequest,
  AutoBackupResult,
  AutoTagProgress,
  ClipDownloadProgress,
  ClipProgress,
  ClipStatus,
  FilterState,
  ImportOptions,
  ImportProgress,
  LibraryChange,
  FinalsExportProgress,
  PickExportProgress,
  UpdateStatus, HealBackupInfo, HealRestoreReport, HealRebuildReport, HealProgress, AgentConfirmRequest,
  VolumeStatus,
  XmpProgress,
  CullProgress
} from '../shared/types'

const api: Api = {
  pickLibraryDir: () => ipcRenderer.invoke('library:pick'), createLibrary: (dir: string) => ipcRenderer.invoke('library:create', dir), openLibrary: (dir: string) => ipcRenderer.invoke('library:open', dir), lastLibrary: () => ipcRenderer.invoke('library:last'), getLibraryStorage: () => ipcRenderer.invoke('library:storage'), exportSettings: () => ipcRenderer.invoke('settings:export'), importSettings: () => ipcRenderer.invoke('settings:import'), getUseCase: () => ipcRenderer.invoke('settings:useCase:get'),
  saveUseCase: (value) => ipcRenderer.invoke('settings:useCase:save', value), getGrownFeatures: () => ipcRenderer.invoke('settings:grownFeatures:get'), saveGrownFeatures: (features) => ipcRenderer.invoke('settings:grownFeatures:save', features), agentAccessGet: () => ipcRenderer.invoke('agent:access:get'), agentAccessSet: (settings) => ipcRenderer.invoke('agent:access:set', settings), agentAuditRecent: () => ipcRenderer.invoke('agent:audit:recent'), agentMcpSnippet: () => ipcRenderer.invoke('agent:mcp:snippet'), agentAuditExport: () => ipcRenderer.invoke('agent:audit:export'), agentConfirmResponse: (id, allow) => ipcRenderer.invoke('agent:confirm-response', id, allow), appInfo: () => ipcRenderer.invoke('app:info'),
  onAgentConfirmRequest: (cb) => { const handler = (_e: unknown, payload: AgentConfirmRequest): void => cb(payload); ipcRenderer.on('agent:confirm-request', handler); return () => ipcRenderer.removeListener('agent:confirm-request', handler) },
  exportDiagnostic: () => ipcRenderer.invoke('diag:export'), openLogDir: () => ipcRenderer.invoke('diag:openLogDir'), reportRendererError: (payload) => ipcRenderer.invoke('diag:rendererError', payload), crashReport: () => ipcRenderer.invoke('reliability:crash-report'), crashAck: () => ipcRenderer.invoke('reliability:crash-ack'),
  updateStatus: () => ipcRenderer.invoke('update:status'), updateEnabled: () => ipcRenderer.invoke('update:enabled'),
  updateCheck: () => ipcRenderer.invoke('update:check'), updateInstall: () => ipcRenderer.invoke('update:install'),
  onUpdateStatus: (cb) => {
    const handler = (_e: unknown, payload: UpdateStatus): void => cb(payload)
    ipcRenderer.on('update:status', handler); return () => ipcRenderer.removeListener('update:status', handler)
  },
  listLibraries: () => ipcRenderer.invoke('libraries:list'),
  libraryCover: (id: string) => ipcRenderer.invoke('libraries:cover', id),
  searchOtherLibraries: (query: string) => ipcRenderer.invoke('libraries:search', query),
  renameLibrary: (id: string, name: string) => ipcRenderer.invoke('libraries:rename', id, name),
  forgetLibrary: (id: string, alsoDeleteData: boolean) => ipcRenderer.invoke('libraries:forget', id, alsoDeleteData),
  relocateLibrary: (id: string) => ipcRenderer.invoke('libraries:relocate', id),
  getXmpSettings: () => ipcRenderer.invoke('xmp:settings:get'),
  saveXmpSettings: (patch) => ipcRenderer.invoke('xmp:settings:save', patch),
  xmpExportAll: () => ipcRenderer.invoke('xmp:exportAll'),
  xmpCheckConflicts: () => ipcRenderer.invoke('xmp:check'),
  xmpImportConflicts: (itemIds: number[]) => ipcRenderer.invoke('xmp:import', itemIds),
  onXmpProgress: (cb) => {
    const handler = (_e: unknown, payload: XmpProgress): void => cb(payload)
    ipcRenderer.on('xmp:progress', handler)
    return () => ipcRenderer.removeListener('xmp:progress', handler)
  },
  pickIndexDir: () => ipcRenderer.invoke('library:index:pick'),
  moveIndexDir: (target) => ipcRenderer.invoke('library:index:move', target),

  listItems: (filter: FilterState, offset?: number, limit?: number) =>
    ipcRenderer.invoke('items:list', filter, offset, limit),
  getItem: (id: number) => ipcRenderer.invoke('items:get', id),
  updateItem: (id: number, patch) => ipcRenderer.invoke('items:update', id, patch),
  bulkUpdate: (ids: number[], patch) => ipcRenderer.invoke('items:bulkUpdate', ids, patch),
  deleteItems: (ids: number[]) => ipcRenderer.invoke('items:delete', ids),
  trashMissing: () => ipcRenderer.invoke('items:trashMissing'),
  restoreItems: (ids: number[]) => ipcRenderer.invoke('items:restore', ids),
  purgeItems: (ids: number[]) => ipcRenderer.invoke('items:purge', ids),
  purgeAllTrashed: () => ipcRenderer.invoke('items:purgeAllTrashed'),
  copyImage: (id: number) => ipcRenderer.invoke('clipboard:copyImage', id),
  stackItems: (ids: number[]) => ipcRenderer.invoke('items:stack', ids),
  unstack: (stackId: number) => ipcRenderer.invoke('items:unstack', stackId),
  rescan: () => ipcRenderer.invoke('items:rescan'),
  stats: () => ipcRenderer.invoke('stats:get'),

  listTags: () => ipcRenderer.invoke('tags:list'),
  listFacets: () => ipcRenderer.invoke('facets:list'),
  createFacet: (name: string) => ipcRenderer.invoke('facets:create', name),
  renameFacet: (id: string, name: string) => ipcRenderer.invoke('facets:rename', id, name),
  deleteFacet: (id: string) => ipcRenderer.invoke('facets:delete', id),
  createFacetValue: (facetId: string, name: string) => ipcRenderer.invoke('facets:createValue', facetId, name),
  setItemFacet: (itemId: number, facetId: string, tagIds: number[]) =>
    ipcRenderer.invoke('facets:setItem', itemId, facetId, tagIds),
  bulkSetFacetValue: (itemIds: number[], facetId: string, tagId: number, add: boolean) =>
    ipcRenderer.invoke('facets:bulkSet', itemIds, facetId, tagId, add),
  createTag: (name: string, color?: string, parentId?: number | null) => ipcRenderer.invoke('tags:create', name, color, parentId ?? null),
  deleteTag: (id: number) => ipcRenderer.invoke('tags:delete', id),
  setTagParent: (id: number, parentId: number | null) =>
    ipcRenderer.invoke('tags:setParent', id, parentId),
  setTag: (itemIds: number[], tagId: number, add: boolean) =>
    ipcRenderer.invoke('tags:set', itemIds, tagId, add),

  notes: {
    list: (itemId: number) => ipcRenderer.invoke('notes:list', itemId),
    count: (itemId: number) => ipcRenderer.invoke('notes:count', itemId),
    create: (input) => ipcRenderer.invoke('notes:create', input),
    update: (id: number, patch) => ipcRenderer.invoke('notes:update', id, patch),
    remove: (id: number) => ipcRenderer.invoke('notes:delete', id),
    setReference: (itemId: number, value: boolean) =>
      ipcRenderer.invoke('notes:setReference', itemId, value)
  },

  listFolders: () => ipcRenderer.invoke('folders:list'),
  createFolder: (name: string, parentId?: number | null) =>
    ipcRenderer.invoke('folders:create', name, parentId ?? null),
  renameFolder: (id: number, name: string) => ipcRenderer.invoke('folders:rename', id, name),
  moveFolder: (id: number, parentId: number | null, index: number) =>
    ipcRenderer.invoke('folders:move', id, parentId, index),
  setFolderCover: (id: number, itemId: number | null) =>
    ipcRenderer.invoke('folders:cover', id, itemId),
  deleteFolder: (id: number) => ipcRenderer.invoke('folders:delete', id),
  addToFolder: (itemIds: number[], folderId: number) =>
    ipcRenderer.invoke('folders:add', itemIds, folderId),
  removeFromFolder: (itemIds: number[], folderId: number) =>
    ipcRenderer.invoke('folders:remove', itemIds, folderId),

  listSmart: () => ipcRenderer.invoke('smart:list'),
  saveSmart: (name: string, filter: FilterState) => ipcRenderer.invoke('smart:save', name, filter),
  deleteSmart: (id: number) => ipcRenderer.invoke('smart:delete', id),

  pickDefaults: () => ipcRenderer.invoke('pick:defaults'),
  pickExport: (input) => ipcRenderer.invoke('pick:export', input),
  pickExportCancel: () => ipcRenderer.invoke('pick:exportCancel'),
  pickCreateDraft: (input) => ipcRenderer.invoke('pick:createDraft', input),
  pickExportSession: (sessionId, input) => ipcRenderer.invoke('pick:exportSession', sessionId, input),
  pickUpdateSession: (sessionId, patch) => ipcRenderer.invoke('pick:updateSession', sessionId, patch),
  pickUpdateDraftItems: (sessionId, itemIds) => ipcRenderer.invoke('pick:updateDraftItems', sessionId, itemIds),
  listPickSessions: () => ipcRenderer.invoke('pick:sessions'),
  deletePickSession: (sessionId) => ipcRenderer.invoke('pick:deleteSession', sessionId),
  listPickSessionItems: (sessionId) => ipcRenderer.invoke('pick:sessionItems', sessionId),
  pickPickLogo: () => ipcRenderer.invoke('pick:pickLogo'),
  pickReplyPreview: (sessionId, text) => ipcRenderer.invoke('pick:preview', sessionId, text),
  pickApplyReply: (sessionId, preview) => ipcRenderer.invoke('pick:apply', sessionId, preview),
  projectsList: () => ipcRenderer.invoke('projects:list'),
  projectsGet: (projectId) => ipcRenderer.invoke('projects:get', projectId),
  projectsCreate: (input) => ipcRenderer.invoke('projects:create', input),
  projectsCreateFromFolder: (input) => ipcRenderer.invoke('projects:createFromFolder', input),
  projectsUpdate: (input) => ipcRenderer.invoke('projects:update', input),
  projectsDelete: (projectId) => ipcRenderer.invoke('projects:delete', projectId),
  projectsRemovePhoto: (input) => ipcRenderer.invoke('projects:removePhoto', input),
  projectsPhotos: (input) => ipcRenderer.invoke('projects:photos', input),
  projectsSetDelivered: (input) => ipcRenderer.invoke('projects:setDelivered', input),
  projectsBackfill: (input) => ipcRenderer.invoke('projects:backfill', input),
  projectsCandidates: (input) => ipcRenderer.invoke('projects:candidates', input),
  projectsPair: (input) => ipcRenderer.invoke('projects:pair', input),
  projectsUnpair: (input) => ipcRenderer.invoke('projects:unpair', input),

  finalsDefaults: () => ipcRenderer.invoke('finals:defaults'), finalsExport: (input) => ipcRenderer.invoke('finals:export', input),
  deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input),
  metricsSummary: () => ipcRenderer.invoke('metrics:summary'), metricsEvent: (name) => ipcRenderer.invoke('metrics:event', name), metricsExport: (format) => ipcRenderer.invoke('metrics:export', format), metricsReset: () => ipcRenderer.invoke('metrics:reset'),

  pickImages: () => ipcRenderer.invoke('import:pickImages'),
  pickFolder: () => ipcRenderer.invoke('import:pickFolder'),
  importPaths: (paths: string[], options?: Partial<ImportOptions>) =>
    ipcRenderer.invoke('import:paths', paths, options),
  pasteImage: () => ipcRenderer.invoke('import:pasteImage'),
  importUrl: (url: string) => ipcRenderer.invoke('import:fromUrl', url),
  retryFailedImports: () => ipcRenderer.invoke('import:retryFailed'),
  pauseImport: () => ipcRenderer.invoke('import:pause'),
  resumeImport: () => ipcRenderer.invoke('import:resume'),
  cancelImport: () => ipcRenderer.invoke('import:cancel'),
  importStatus: () => ipcRenderer.invoke('import:status'),
  getImportOptions: () => ipcRenderer.invoke('import:options:get'),
  saveImportOptions: (options: Partial<ImportOptions>) => ipcRenderer.invoke('import:options:save', options),
  listDirTree: () => ipcRenderer.invoke('dirs:tree'),
  syncLibrary: () => ipcRenderer.invoke('library:sync'),
  pendingImport: () => ipcRenderer.invoke('import:pending'),
  discardPendingImport: () => ipcRenderer.invoke('import:pending:discard'),

  findDuplicates: () => ipcRenderer.invoke('duplicates:find'),
  backupLibrary: () => ipcRenderer.invoke('library:backup'),
  restoreLibrary: () => ipcRenderer.invoke('library:restore'),
  healBackups: () => ipcRenderer.invoke('heal:backups'),
  healRestore: (payload) => ipcRenderer.invoke('heal:restore', payload),
  healRebuild: (payload) => ipcRenderer.invoke('heal:rebuild', payload),
  healReset: (payload) => ipcRenderer.invoke('heal:reset', payload),
  healPick: (kind, libraryDir) => ipcRenderer.invoke('heal:pick', kind, libraryDir),
  exportCsv: () => ipcRenderer.invoke('library:exportCsv'),
  getAutoBackup: () => ipcRenderer.invoke('settings:autoBackup:get'),
  saveAutoBackup: (patch) => ipcRenderer.invoke('settings:autoBackup:save', patch),
  pickAutoBackupDir: () => ipcRenderer.invoke('settings:autoBackup:pickDir'),
  clipStatus: () => ipcRenderer.invoke('clip:status'),
  listEmbeddingModels: () => ipcRenderer.invoke('clip:models'),
  selectEmbeddingModel: (id) => ipcRenderer.invoke('clip:selectModel', id),
  getClipAutoIndex: () => ipcRenderer.invoke('clip:autoIndex:get'),
  saveClipAutoIndex: (enabled: boolean) => ipcRenderer.invoke('clip:autoIndex:save', enabled),
  clipIndex: () => ipcRenderer.invoke('clip:index'),
  clipCancel: () => ipcRenderer.invoke('clip:cancel'),
  clipSearchText: (query: string, filter: FilterState, limit?: number, offset?: number, cap?: number) =>
    ipcRenderer.invoke('clip:searchText', query, filter, limit, offset, cap),
  clipSimilar: (itemId: number, limit?: number, offset?: number) => ipcRenderer.invoke('clip:similar', itemId, limit, offset),
  clipDownloadModel: (id) => ipcRenderer.invoke('clip:download', id),
  cullAnalyze: (input) => ipcRenderer.invoke('cull:analyze', input),
  cullCancel: () => ipcRenderer.invoke('cull:cancel'),
  cullReport: () => ipcRenderer.invoke('cull:report'),
  cullWorkspace: () => ipcRenderer.invoke('cull:workspace'),
  cullDismiss: (input) => ipcRenderer.invoke('cull:dismiss', input),
  autoTagCategories: () => ipcRenderer.invoke('clip:autoTagCategories'),
  addTagCategory: (name: string) => ipcRenderer.invoke('clip:tagCategory:add', name),
  renameTagCategory: (from: string, to: string) => ipcRenderer.invoke('clip:tagCategory:rename', from, to),
  removeTagCategory: (name: string) => ipcRenderer.invoke('clip:tagCategory:remove', name),
  reorderTagCategories: (names: string[]) => ipcRenderer.invoke('clip:tagCategory:reorder', names),
  countTagCategory: (name: string) => ipcRenderer.invoke('clip:tagCategory:count', name),
  getAutoTagSettings: () => ipcRenderer.invoke('clip:autoTagSettings:get'),
  saveAutoTagSettings: (patch) => ipcRenderer.invoke('clip:autoTagSettings:save', patch),
  autoTagStatus: () => ipcRenderer.invoke('clip:autoTagStatus'),
  autoTag: () => ipcRenderer.invoke('clip:autoTag'),
  clearAutoTags: () => ipcRenderer.invoke('clip:autoTagClear'),
  showInFolder: (path: string) => ipcRenderer.invoke('shell:showItem', path),
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  setFullScreen: (value?: boolean) => ipcRenderer.invoke('window:setFullScreen', value),
  isFullScreen: () => ipcRenderer.invoke('window:isFullScreen'),
  setOverlayImmersive: (value: boolean) => ipcRenderer.invoke('window:setOverlayImmersive', value),
  openPath: (path: string) => ipcRenderer.invoke('shell:openPath', path),
  pickRelocateDir: () => ipcRenderer.invoke('relocate:pick'),
  planRelocate: (dir) => ipcRenderer.invoke('relocate:plan', dir),
  lastRelocateDir: () => ipcRenderer.invoke('relocate:last'),
  applyRelocate: (pairs) => ipcRenderer.invoke('relocate:apply', pairs),
  listGear: () => ipcRenderer.invoke('gear:list'),
  saveGear: (item) => ipcRenderer.invoke('gear:save', item),
  deleteGear: (id: string) => ipcRenderer.invoke('gear:delete', id),
  gearCatalog: () => ipcRenderer.invoke('gear:catalog'),
  gearSuggestions: () => ipcRenderer.invoke('gear:suggestions'),
  gearScenarios: () => ipcRenderer.invoke('gear:scenarios'),
  recommendGear: (scenario) => ipcRenderer.invoke('gear:recommend', scenario),
  gearUsage: () => ipcRenderer.invoke('gear:usage'),
  listKits: () => ipcRenderer.invoke('gear:kits'),
  saveKit: (kit) => ipcRenderer.invoke('gear:kitSave', kit),
  deleteKit: (id: string) => ipcRenderer.invoke('gear:kitDelete', id),
  getTheme: () => ipcRenderer.invoke('settings:theme:get'), getLanguage: () => ipcRenderer.invoke('settings:language:get'),
  saveTheme: (mode) => ipcRenderer.invoke('settings:theme:save', mode), saveLanguage: (value) => ipcRenderer.invoke('settings:language:save', value),
  getSkin: () => ipcRenderer.invoke('settings:skin:get'),
  saveSkin: (id) => ipcRenderer.invoke('settings:skin:save', id),
  getLayout: () => ipcRenderer.invoke('settings:layout:get'),
  saveLayout: (patch) => ipcRenderer.invoke('settings:layout:save', patch),
  getThumbQuality: () => ipcRenderer.invoke('settings:thumbQuality:get'),
  saveThumbQuality: (quality) => ipcRenderer.invoke('settings:thumbQuality:save', quality),
  getPortraitThumbSize: () => ipcRenderer.invoke('settings:portraitThumbSize:get'),
  savePortraitThumbSize: (size) => ipcRenderer.invoke('settings:portraitThumbSize:save', size),
  getPortraitColumns: () => ipcRenderer.invoke('settings:portraitColumns:get'),
  savePortraitColumns: (columns) => ipcRenderer.invoke('settings:portraitColumns:save', columns),
  thumbCacheStats: () => ipcRenderer.invoke('thumbs:cacheStats'),
  clearThumbCache: (target) => ipcRenderer.invoke('thumbs:cacheClear', target),
  getThumbCacheLimit: () => ipcRenderer.invoke('settings:thumbCacheLimit:get'),
  saveThumbCacheLimit: (mb) => ipcRenderer.invoke('settings:thumbCacheLimit:save', mb),
  llmStatus: () => ipcRenderer.invoke('llm:status'),
  llmQuota: () => ipcRenderer.invoke('llm:quota'),
  llmSaveQuota: (patch: unknown) => ipcRenderer.invoke('llm:quota:save', patch),
  llmResetQuota: () => ipcRenderer.invoke('llm:quota:reset'),
  llmSaveSettings: (patch) => ipcRenderer.invoke('llm:settings:save', patch),
  llmSaveKey: (modelId, key) => ipcRenderer.invoke('llm:key:save', modelId, key),
  llmClearKey: (modelId) => ipcRenderer.invoke('llm:key:clear', modelId),
  llmTest: (modelId?: string) => ipcRenderer.invoke('llm:test', modelId),
  llmRun: (capabilityId, input, force?: boolean) => ipcRenderer.invoke('llm:run', capabilityId, input, force),
  llmScore: (itemIds, force?: boolean) => ipcRenderer.invoke('llm:quality', itemIds, force),
  llmCacheStats: () => ipcRenderer.invoke('llm:cache:stats'),
  llmCacheClear: (capabilityId?: string) => ipcRenderer.invoke('llm:cache:clear', capabilityId),
  llmAutoTag: (itemIds: number[]) => ipcRenderer.invoke('llm:autoTag', itemIds),
  getAiScoreMinRating: () => ipcRenderer.invoke('llm:scoreMinRating:get'),
  saveAiScoreMinRating: (value: number) => ipcRenderer.invoke('llm:scoreMinRating:save', value),
  getAiFolderIds: () => ipcRenderer.invoke('llm:scopeFolders:get'),
  saveAiFolderIds: (ids: number[]) => ipcRenderer.invoke('llm:scopeFolders:save', ids),
  aiScoreCandidates: () => ipcRenderer.invoke('llm:scoreCandidates'),
  startDrag: (itemId: number) => ipcRenderer.send('shell:startDrag', itemId),
  confirm: (message: string, detail?: string) => ipcRenderer.invoke('ui:confirm', message, detail),
  replyDialog: (id, result) => ipcRenderer.send('ui:dialog-reply', id, result),
  onDialogRequest: (cb) => {
    const handler = (_e: unknown, request: AppDialogRequest): void => cb(request)
    ipcRenderer.on('ui:dialog-request', handler)
    return () => ipcRenderer.removeListener('ui:dialog-request', handler)
  },

  getPathForFile: (file: File) => webUtils.getPathForFile(file),
  onImportProgress: (cb: (p: ImportProgress) => void) => {
    const handler = (_e: unknown, payload: ImportProgress): void => cb(payload)
    ipcRenderer.on('import:progress', handler)
    return () => ipcRenderer.removeListener('import:progress', handler)
  },
  onLibraryChanged: (cb: (info: LibraryChange) => void) => {
    const handler = (_e: unknown, payload: LibraryChange): void => cb(payload)
    ipcRenderer.on('library:changed', handler)
    return () => ipcRenderer.removeListener('library:changed', handler)
  },
  volumeStatus: () => ipcRenderer.invoke('volumes:status'),
  onVolumeStatus: (cb: (status: VolumeStatus) => void) => {
    const handler = (_e: unknown, payload: VolumeStatus): void => cb(payload)
    ipcRenderer.on('volumes:status', handler)
    return () => ipcRenderer.removeListener('volumes:status', handler)
  },
  onAutoBackup: (cb: (result: AutoBackupResult) => void) => {
    const handler = (_e: unknown, payload: AutoBackupResult): void => cb(payload)
    ipcRenderer.on('backup:auto', handler)
    return () => ipcRenderer.removeListener('backup:auto', handler)
  },
  onHealProgress: (cb: (progress: HealProgress) => void) => {
    const handler = (_e: unknown, payload: HealProgress): void => cb(payload)
    ipcRenderer.on('heal:progress', handler)
    return () => ipcRenderer.removeListener('heal:progress', handler)
  },
  onClipIndex: (cb: (progress: ClipProgress) => void) => {
    const handler = (_e: unknown, payload: ClipProgress): void => cb(payload)
    ipcRenderer.on('clip:index-progress', handler)
    return () => ipcRenderer.removeListener('clip:index-progress', handler)
  },
  onClipIndexEnd: (cb: () => void) => {
    const handler = (): void => cb()
    ipcRenderer.on('clip:index-end', handler)
    return () => ipcRenderer.removeListener('clip:index-end', handler)
  },
  onClipAutoStatus: (cb: (status: ClipStatus) => void) => {
    const handler = (_e: unknown, payload: ClipStatus): void => cb(payload)
    ipcRenderer.on('clip:auto-status', handler)
    return () => ipcRenderer.removeListener('clip:auto-status', handler)
  },
  onClipDownload: (cb: (progress: ClipDownloadProgress) => void) => {
    const handler = (_e: unknown, payload: ClipDownloadProgress): void => cb(payload)
    ipcRenderer.on('clip:download-progress', handler)
    return () => ipcRenderer.removeListener('clip:download-progress', handler)
  },
  onClipDownloadEnd: (cb: () => void) => {
    const handler = (): void => cb()
    ipcRenderer.on('clip:download-end', handler)
    return () => ipcRenderer.removeListener('clip:download-end', handler)
  },
  onCullProgress: (cb: (progress: CullProgress) => void) => {
    const handler = (_e: unknown, payload: CullProgress): void => cb(payload)
    ipcRenderer.on('cull:progress', handler)
    return () => ipcRenderer.removeListener('cull:progress', handler)
  },
  portraitStatus: () => ipcRenderer.invoke('portrait:status'),
  portraitFlags: (ids: number[]) => ipcRenderer.invoke('portrait:flags', ids),
  portraitImportModel: () => ipcRenderer.invoke('portrait:importModel'),
  portraitRemoveModel: () => ipcRenderer.invoke('portrait:removeModel'),
  portraitScan: (ids: number[]) => ipcRenderer.invoke('portrait:scan', ids),
  portraitOverride: (ids: number[], value: 0 | 1 | null) => ipcRenderer.invoke('portrait:override', ids, value),
  onMenuAction: (cb: (id: string) => void) => {
    const handler = (_e: unknown, id: string): void => cb(id)
    ipcRenderer.on('menu:action', handler)
    return () => ipcRenderer.removeListener('menu:action', handler)
  },
  onAutoTagProgress: (cb: (progress: AutoTagProgress) => void) => {
    const handler = (_e: unknown, payload: AutoTagProgress): void => cb(payload)
    ipcRenderer.on('clip:autotag-progress', handler)
    return () => ipcRenderer.removeListener('clip:autotag-progress', handler)
  },
  onPickProgress: (cb) => {
    const handler = (_e: unknown, payload: PickExportProgress): void => cb(payload); ipcRenderer.on('pick:export-progress', handler)
    return () => ipcRenderer.removeListener('pick:export-progress', handler)
  },
  onFinalsProgress: (cb) => {
    const handler = (_e: unknown, payload: FinalsExportProgress): void => cb(payload); ipcRenderer.on('finals:progress', handler)
    return () => ipcRenderer.removeListener('finals:progress', handler)
  },
  onDeliveryProgress: (cb) => {
    const handler = (_e: unknown, payload: FinalsExportProgress): void => cb(payload); ipcRenderer.on('delivery:progress', handler)
    return () => ipcRenderer.removeListener('delivery:progress', handler)
  }
}

contextBridge.exposeInMainWorld('api', api)

// 渲染侧未捕获异常写回主进程日志：只记录，不弹窗，避免与界面自己的错误提示重复
function reportRendererIssue(message: string, stack?: string): void {
  try {
    void ipcRenderer
      .invoke('diag:rendererError', {
        message,
        stack: stack?.slice(0, 1000),
        url: window.location.href
      })
      .catch(() => undefined)
  } catch {
    /* 页面销毁时 ipcRenderer 可能已不可用 */
  }
}

window.addEventListener('error', (event) => {
  const e = event.error
  const stack = e && typeof e.stack === 'string' ? e.stack : undefined
  reportRendererIssue(event.message || '渲染异常', stack)
})

window.addEventListener('unhandledrejection', (event) => {
  const e = event.reason
  const stack = e && typeof e.stack === 'string' ? e.stack : undefined
  const message = e && typeof e.message === 'string' ? e.message : `未处理的 Promise 拒绝：${String(e)}`
  reportRendererIssue(message, stack)
})

contextBridge.exposeInMainWorld('env', { platform: process.platform })
