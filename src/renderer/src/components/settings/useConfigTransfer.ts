import { useState } from 'react'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

/** 配置导出 / 导入：从关于页整组迁到存储位置页，文件内容与回执语义不变 */
export function useConfigTransfer() {
  const { t } = useI18n()
  /** 配置导出/导入的状态提示 */
  const [transferMsg, setTransferMsg] = useState<string | null>(null)
  const [transferError, setTransferError] = useState(false)
  const [transferBusy, setTransferBusy] = useState<'export' | 'import' | null>(null)
  /** 导入后需要重新载入界面才能应用主题与布局 */
  const [needReload, setNeedReload] = useState(false)

  /** 导出偏好设置（不含 API Key 与图库路径） */
  const exportConfig = async (): Promise<void> => {
    if (transferBusy) return
    setTransferBusy('export')
    setTransferMsg(null)
    setTransferError(false)
    setNeedReload(false)
    try {
      const result = await window.api.exportSettings()
      if (!result) return
      setTransferMsg(
        t('settings.storage.msgConfigExported', { gear: result.gear, path: result.path })
      )
    } catch (error) {
      setTransferError(true)
      setTransferMsg(t('settings.storage.msgConfigExportFailed', { message: explainError(error) }))
    } finally {
      setTransferBusy(null)
    }
  }

  /** 导入偏好设置：逐字段合并，不碰图库路径 */
  const importConfig = async (): Promise<void> => {
    if (transferBusy) return
    setTransferBusy('import')
    setTransferMsg(null)
    setTransferError(false)
    setNeedReload(false)
    try {
      const result = await window.api.importSettings()
      if (!result) return
      const skipped = result.skipped.length
        ? t('settings.storage.configSkipped', { count: result.skipped.length })
        : ''
      const key = result.needsKey ? t('settings.storage.configNeedsKey') : ''
      setTransferMsg(
        t('settings.storage.msgConfigImported', {
          imported: result.imported,
          gear: result.gear,
          skipped,
          key
        })
      )
      setNeedReload(true)
    } catch (error) {
      setTransferError(true)
      setTransferMsg(t('settings.storage.msgConfigImportFailed', { message: explainError(error) }))
    } finally {
      setTransferBusy(null)
    }
  }

  return {
    transferMsg,
    transferError,
    transferBusy,
    needReload,
    exportConfig,
    importConfig
  }
}
