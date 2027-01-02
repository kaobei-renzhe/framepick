import { useEffect, useState } from 'react'
import type { XmpProgress, XmpSettings } from '@shared/types'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'


/** 写入照片信息（.xmp）：开关与全量导出 / 检查外部修改，逻辑与原实现一致 */
export function useXmpSettings() {
  const { t } = useI18n()
  const [xmp, setXmp] = useState<XmpSettings | null>(null)
  const [xmpBusy, setXmpBusy] = useState(false)
  const [xmpMsg, setXmpMsg] = useState<string | null>(null)
  const [xmpProgress, setXmpProgress] = useState<XmpProgress | null>(null)

  useEffect(() => {
    void window.api
      .getXmpSettings()
      .then(setXmp)
      .catch(() => setXmp({ enabled: false, ignoreExternal: false }))
  }, [])

  // 下载进度由主进程推送，设置页打开时保持同步
  useEffect(() => window.api.onXmpProgress(setXmpProgress), [])

  /** 存 XMP 开关；关闭只影响后续自动写入，不删已有侧车 */
  const changeXmp = async (patch: Partial<XmpSettings>): Promise<void> => {
    if (!xmp) return
    try {
      const next = await window.api.saveXmpSettings(patch)
      setXmp(next)
      setXmpMsg(
        patch.enabled === false
          ? t('settings.storage.msgXmpDisabled')
          : patch.enabled === true
            ? t('settings.storage.msgXmpEnabled')
            : t('settings.storage.msgSettingsSaved')
      )
    } catch {
      setXmpMsg(t('settings.storage.msgXmpSaveFailed'))
    }
  }

  const exportAllXmp = async (): Promise<void> => {
    if (xmpBusy) return
    const ok = await window.api.confirm(
      t('settings.storage.confirmExportXmpTitle'),
      t('settings.storage.confirmExportXmpBody')
    )
    if (!ok) return
    setXmpBusy(true)
    setXmpMsg(null)
    setXmpProgress(null)
    try {
      const result = await window.api.xmpExportAll()
      const skipped = result.skipped
        ? t('settings.storage.msgXmpExportSkipped', { count: result.skipped })
        : ''
      const failed = result.failed
        ? t('settings.storage.msgXmpExportPartFailed', { count: result.failed })
        : ''
      setXmpMsg(
        t('settings.storage.msgXmpExported', {
          written: result.written,
          skipped,
          failed
        })
      )
    } catch (error) {
      setXmpMsg(
        t('settings.storage.msgXmpExportFailedWithReason', { message: explainError(error) })
      )
    } finally {
      setXmpBusy(false)
      setXmpProgress(null)
    }
  }

  const checkXmp = async (): Promise<void> => {
    if (xmpBusy) return
    setXmpBusy(true)
    setXmpMsg(null)
    setXmpProgress(null)
    try {
      const result = await window.api.xmpCheckConflicts()
      if (result.ignored) {
        setXmpMsg(t('settings.storage.msgXmpIgnored'))
        return
      }
      if (result.conflicts.length === 0) {
        setXmpMsg(t('settings.storage.msgXmpChecked', { scanned: result.scanned }))
        return
      }
      const ok = await window.api.confirm(
        t('settings.storage.confirmXmpImportTitle', { count: result.conflicts.length }),
        t('settings.storage.confirmXmpImportBody')
      )
      if (!ok) {
        setXmpMsg(t('settings.storage.msgXmpSkippedImport', { count: result.conflicts.length }))
        return
      }
      const imported = await window.api.xmpImportConflicts(
        result.conflicts.map((item) => item.itemId)
      )
      const failed = imported.failed
        ? t('settings.storage.msgXmpImportPartFailed', { count: imported.failed })
        : ''
      setXmpMsg(t('settings.storage.msgXmpImported', { imported: imported.imported, failed }))
    } catch (error) {
      setXmpMsg(t('settings.storage.msgXmpCheckFailed', { message: explainError(error) }))
    } finally {
      setXmpBusy(false)
      setXmpProgress(null)
    }
  }

  return { xmp, xmpBusy, xmpMsg, xmpProgress, changeXmp, exportAllXmp, checkXmp }
}
