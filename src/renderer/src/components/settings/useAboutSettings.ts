import { useEffect, useState } from 'react'
import type { AppInfo, MetricsExportFormat, MetricsReport, UpdateStatus } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

/** 关于页：版本与更新、数据目录打开、诊断日志导出；逻辑与原实现一致 */
export function useAboutSettings() {
  const { t } = useI18n()
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  /** 自动更新状态（没配更新地址时是 disabled） */
  const [update, setUpdate] = useState<UpdateStatus | null>(null)
  /** 没有可用更新源时，整块更新入口都不渲染 */
  const [updateEnabled, setUpdateEnabled] = useState(false)
  /** 打开目录失败的那一行显示原因 */
  const [openError, setOpenError] = useState<string | null>(null)
  /** 诊断日志导出与打开日志目录的状态 */
  const [diagMsg, setDiagMsg] = useState<string | null>(null)
  const [diagError, setDiagError] = useState(false)
  const [diagBusy, setDiagBusy] = useState(false)
  const [metrics, setMetrics] = useState<MetricsReport | null>(null)
  const [metricsMsg, setMetricsMsg] = useState<string | null>(null)
  const [metricsError, setMetricsError] = useState(false)
  const [metricsBusy, setMetricsBusy] = useState(false)

  useEffect(() => {
    void window.api
      .appInfo()
      .then(setAppInfo)
      .catch(() => setAppInfo(null))
    void window.api
      .updateStatus()
      .then(setUpdate)
      .catch(() => setUpdate(null))
    void window.api
      .updateEnabled()
      .then(setUpdateEnabled)
      .catch(() => setUpdateEnabled(false))
    void window.api
      .metricsSummary()
      .then(setMetrics)
      .catch(() => setMetrics(null))
  }, [])

  // 下载进度由主进程推送，设置页打开时保持同步
  useEffect(() => window.api.onUpdateStatus(setUpdate), [])

  /** 手动检查更新；留空地址时主进程会回 disabled */
  const checkUpdate = async (): Promise<void> => {
    try {
      setUpdate(await window.api.updateCheck())
    } catch {
      setUpdate({ state: 'error' })
    }
  }

  /** 打开数据目录，失败就在面板里说明原因 */
  const openDir = async (path: string): Promise<void> => {
    setOpenError(null)
    try {
      await window.api.openPath(path)
    } catch (error) {
      setOpenError(t('settings.about.msgOpenDirFailed', { path, message: explainError(error) }))
    }
  }

  /** 导出脱敏诊断包；用户取消保存时不提示 */
  const exportDiagnosticLog = async (): Promise<void> => {
    if (diagBusy) return
    setDiagBusy(true)
    setDiagMsg(null)
    setDiagError(false)
    try {
      const result = await window.api.exportDiagnostic()
      if (!result) return
      setDiagMsg(
        t('settings.about.msgDiagExported', {
          path: result.path,
          size: formatBytes(result.bytes)
        })
      )
    } catch (error) {
      setDiagError(true)
      setDiagMsg(t('settings.about.msgExportFailed', { message: explainError(error) }))
    } finally {
      setDiagBusy(false)
    }
  }

  /** 打开日志目录；目录不存在时主进程会自动创建 */
  const openDiagnosticLogDir = async (): Promise<void> => {
    setDiagMsg(null)
    setDiagError(false)
    try {
      await window.api.openLogDir()
    } catch (error) {
      setDiagError(true)
      setDiagMsg(t('settings.about.msgOpenLogDirFailed', { message: explainError(error) }))
    }
  }

  /** 导出本地统计；用户取消保存框时不提示 */
  const exportMetrics = async (format: MetricsExportFormat): Promise<void> => {
    if (metricsBusy) return
    setMetricsBusy(true)
    setMetricsMsg(null)
    setMetricsError(false)
    try {
      const result = await window.api.metricsExport(format)
      if (!result) return
      setMetricsMsg(
        t('settings.about.metricsExported', {
          path: result.path,
          size: formatBytes(result.bytes)
        })
      )
    } catch (error) {
      setMetricsError(true)
      setMetricsMsg(
        t('settings.about.metricsExportFailed', { message: explainError(error) })
      )
    } finally {
      setMetricsBusy(false)
    }
  }

  /** 清空本地统计并刷新摘要 */
  const resetMetrics = async (): Promise<void> => {
    if (metricsBusy) return
    setMetricsBusy(true)
    setMetricsMsg(null)
    setMetricsError(false)
    try {
      setMetrics(await window.api.metricsReset())
      setMetricsMsg(t('settings.about.metricsCleared'))
    } catch (error) {
      setMetricsError(true)
      setMetricsMsg(t('settings.about.metricsClearFailed', { message: explainError(error) }))
    } finally {
      setMetricsBusy(false)
    }
  }

  return {
    appInfo,
    update,
    updateEnabled,
    openError,
    diagMsg,
    diagError,
    diagBusy,
    checkUpdate,
    openDir,
    exportDiagnosticLog,
    openDiagnosticLogDir,
    metrics,
    metricsMsg,
    metricsError,
    metricsBusy,
    exportMetrics,
    resetMetrics
  }
}
