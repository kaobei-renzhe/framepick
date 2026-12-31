import { useState } from 'react'
import { explainError } from '../../lib/errorHint'

/** 配置导出 / 导入：从关于页整组迁到存储位置页，文件内容与回执语义不变 */
export function useConfigTransfer() {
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
      setTransferMsg(`已导出全部偏好与 ${result.gear} 台设备：${result.path}`)
    } catch (error) {
      setTransferError(true)
      setTransferMsg(`导出失败：${explainError(error)}`)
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
        ? `；跳过 ${result.skipped.length} 项（图库路径或无效设备）`
        : ''
      const key = result.needsKey ? '。API Key 不随配置导出，请到「大模型」里重新填写' : ''
      setTransferMsg(
        `已导入 ${result.imported} 项偏好、${result.gear} 台设备${skipped}${key}。主题与布局需要重新载入界面后生效。`
      )
      setNeedReload(true)
    } catch (error) {
      setTransferError(true)
      setTransferMsg(`导入失败：${explainError(error)}`)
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
