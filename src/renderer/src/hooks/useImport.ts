import { useCallback, useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type {
  FilterState,
  ImportOptions,
  ImportProgress,
  ImportResult,
  PendingImport
} from '@shared/types'
import { explainError } from '../lib/errorHint'
import { useI18n } from './useI18n'

const FIRST_IMPORT_TIP_KEY = 'lunaris:first-import-tip'

interface ImportContext {
  library: string | null
  notify: (text: string) => void
  bump: () => void
  setFilter: Dispatch<SetStateAction<FilterState>>
}

export interface ImportController {
  importOpen: boolean
  openImportDialog: () => void
  closeImportDialog: () => void
  importOptions: ImportOptions
  setImportOptions: Dispatch<SetStateAction<ImportOptions>>
  importRunning: boolean
  progress: ImportProgress | null
  /** 进度卡来源：同步/恢复不提供暂停与取消 */
  progressMode: 'import' | 'sync' | 'restore'
  /** 恢复备份等不走导入的流程也会用到进度条，结束后手动收起 */
  clearProgress: () => void
  importResult: ImportResult | null
  setImportResult: Dispatch<SetStateAction<ImportResult | null>>
  pendingImport: PendingImport | null
  firstImportHint: number | null
  closeFirstImportHint: () => void
  /** 仅收起提示，不写 localStorage（自动超时用） */
  hideFirstImportHint: () => void
  startImport: (paths: string[], override?: ImportOptions) => Promise<void>
  importFiles: () => Promise<void>
  importFolder: () => Promise<void>
  resumePendingImport: () => void
  discardPendingImport: () => void
  retryFailedImports: () => Promise<void>
  syncLibrary: () => Promise<void>
}

/** 导入流程：开始导入、断点续导、进度、失败重试与首导提示 */
export function useImport({ library, notify, bump, setFilter }: ImportContext): ImportController {
  const { t } = useI18n()
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importRunning, setImportRunning] = useState(false)
  const [progressMode, setProgressMode] = useState<'import' | 'sync' | 'restore'>('import')
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null)
  const [importOptions, setImportOptions] = useState<ImportOptions>({
    recursive: true,
    skipDuplicates: true
  })
  const [firstImportHint, setFirstImportHint] = useState<number | null>(null)

  useEffect(() => {
    void window.api.getImportOptions().then(setImportOptions)
  }, [])

  useEffect(() => window.api.onImportProgress(setProgress), [])

  // 打开图库时看看上次有没有被中断的导入任务
  useEffect(() => {
    if (!library) {
      setPendingImport(null)
      return
    }
    let cancelled = false
    void window.api
      .pendingImport()
      .then((task) => {
        if (!cancelled) setPendingImport(task)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [library])

  const closeFirstImportHint = useCallback((): void => {
    localStorage.setItem(FIRST_IMPORT_TIP_KEY, '1')
    setFirstImportHint(null)
  }, [])

  const hideFirstImportHint = useCallback((): void => {
    setFirstImportHint(null)
  }, [])

  const startImport = useCallback(
    async (paths: string[], override?: ImportOptions) => {
      if (!paths.length) return
      const options = override ?? importOptions
      if (override) setImportOptions(override)
      setPendingImport(null)
      setImportOpen(false)
      setImportResult(null)
      setProgress(null)
      setProgressMode('import')
      setImportRunning(true)
      try {
        const result = await window.api.importPaths(paths, options)
        setImportResult(result)
        if (result.added > 0 && localStorage.getItem(FIRST_IMPORT_TIP_KEY) !== '1') {
          setFirstImportHint(result.added)
        }
        // 只导入了一个文件夹时，视图直接切到它，按原目录结构展示
        if (result.roots.length === 1) {
          setFilter((prev) => ({ sort: prev.sort, dir: result.roots[0] }))
        }
        bump()
      } catch (error) {
        notify(t('flow.import.notify.failed', { message: explainError(error) }))
      } finally {
        setImportRunning(false)
        setProgress(null)
      }
    },
    [importOptions, notify, bump, setFilter, t]
  )

  const importFiles = useCallback(async () => {
    const paths = await window.api.pickImages()
    await startImport(paths)
  }, [startImport])

  const importFolder = useCallback(async () => {
    const dir = await window.api.pickFolder()
    if (dir) await startImport([dir])
  }, [startImport])

  const openImportDialog = useCallback(() => setImportOpen(true), [])
  const closeImportDialog = useCallback(() => setImportOpen(false), [])
  const clearProgress = useCallback(() => setProgress(null), [])

  const resumePendingImport = useCallback(() => {
    if (!pendingImport) return
    // 继续时强制跳过已导入的照片，只处理剩下的
    void startImport(pendingImport.paths, { ...pendingImport.options, skipDuplicates: true })
  }, [pendingImport, startImport])

  const discardPendingImport = useCallback(() => {
    void window.api.discardPendingImport()
    setPendingImport(null)
    notify(t('flow.import.notify.discarded'))
  }, [notify, t])

  /** 重试导入失败的记录：修好的会从「导入异常」里消失 */
  const retryFailedImports = useCallback(async (): Promise<void> => {
    // 上一轮导入的失败清单已经过时，先收起，避免修好后还挂着旧错误
    setProgressMode('import')
    setImportResult(null)
    try {
      const result = await window.api.retryFailedImports()
      if (result.total === 0) {
        notify(t('flow.import.notify.noRetry'))
        return
      }
      notify(
        result.failed
          ? t('flow.import.notify.retryDonePartial', { recovered: result.recovered, failed: result.failed })
          : t('flow.import.notify.retryDone', { recovered: result.recovered })
      )
      // 全部修好时退出「导入异常」视图，别把用户留在空列表里
      if (result.failed === 0) {
        setFilter((prev) => (prev.errors ? { ...prev, errors: false } : prev))
      }
      bump()
    } catch (error) {
      notify(t('flow.import.notify.retryFailed', { message: explainError(error) }))
    }
  }, [notify, bump, setFilter, t])

  const syncLibrary = useCallback(async () => {
    if (importRunning) {
      notify(t('flow.import.notify.importRunning'))
      return
    }
    setImportOpen(false)
    setImportResult(null)
    setProgress(null)
    setProgressMode('sync')
    setImportRunning(true)
    try {
      const result = await window.api.syncLibrary()
      const parts = [
        t('flow.import.notify.partScanned', { count: result.scanned }),
        t('flow.import.notify.partAdded', { count: result.added }),
        t('flow.import.notify.partMissing', { count: result.missing }),
        t('flow.import.notify.partRestored', { count: result.restored }),
        ...(result.relinked > 0 ? [t('flow.import.notify.partRelinked', { count: result.relinked })] : []),
        t('flow.import.notify.partRefreshed', { count: result.refreshed })
      ]
      if (result.failed > 0) parts.push(t('flow.import.notify.partFailed', { count: result.failed }))
      // 两种「源目录扫不到」分开说：盘没插 → 插回自动恢复；目录没了 → 用人话提示去重新定位
      const notes: string[] = []
      if (result.offlineRoots.length > 0) {
        notes.push(t('flow.import.notify.offlineRoots', { count: result.offlineRoots.length }))
      }
      if (result.missingRoots.length > 0) {
        notes.push(t('flow.import.notify.missingRoots', { count: result.missingRoots.length }))
      }
      const roots = notes.length ? ` · ${notes.join(' · ')}` : ''
      notify(t('flow.import.notify.syncDone', { parts: parts.join(' · '), roots }))
      bump()
    } catch (error) {
      notify(t('flow.import.notify.syncFailed', { message: explainError(error) }))
    } finally {
      setImportRunning(false)
      setProgress(null)
    }
  }, [importRunning, notify, bump, t])

  return {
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
  }
}
