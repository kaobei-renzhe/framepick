import { useEffect, useState } from 'react'
import type {
  EmbeddingModelId,
  EmbeddingModelInfo,
  PortraitStatus
} from '@shared/types'
import { explainError } from '../../lib/errorHint'
import { useI18n } from '../../hooks/useI18n'

/** 语义搜图页的本机模型、人像检测模型与自动索引开关；调用与原实现一致 */
export function useSemanticModels() {
  const { t } = useI18n()
  const [autoClip, setAutoClip] = useState<boolean | null>(null)
  const [embeddingModels, setEmbeddingModels] = useState<EmbeddingModelInfo[] | null>(null)
  const [modelBusy, setModelBusy] = useState<EmbeddingModelId | null>(null)
  const [modelMsg, setModelMsg] = useState<string | null>(null)
  /** 人像检测模型：只支持本地导入，不再提供下载 */
  const [portraitStatus, setPortraitStatus] = useState<PortraitStatus | null>(null)
  const [portraitBusy, setPortraitBusy] = useState(false)
  const [portraitMsg, setPortraitMsg] = useState('')
  const [portraitError, setPortraitError] = useState(false)

  useEffect(() => {
    void window.api
      .getClipAutoIndex()
      .then(setAutoClip)
      .catch(() => setAutoClip(true))
    void window.api
      .listEmbeddingModels()
      .then(setEmbeddingModels)
      .catch(() => setEmbeddingModels(null))
    void window.api
      .portraitStatus()
      .then(setPortraitStatus)
      .catch(() => setPortraitStatus(null))
  }, [])

  const toggleAutoClip = async (): Promise<void> => {
    if (autoClip === null) return
    const next = await window.api.saveClipAutoIndex(!autoClip)
    setAutoClip(next)
  }

  const refreshModels = async (): Promise<void> => {
    try {
      setEmbeddingModels(await window.api.listEmbeddingModels())
    } catch {
      /* 读取失败保留旧值，下次打开设置再刷新 */
    }
  }

  const switchModel = async (id: EmbeddingModelId, label: string): Promise<boolean> => {
    setModelBusy(id)
    setModelMsg(null)
    try {
      const status = await window.api.selectEmbeddingModel(id)
      setModelMsg(
        status.total > status.indexed
          ? t('settings.semantic.msgSwitchedRebuild', {
              label,
              n: status.total - status.indexed
            })
          : t('settings.semantic.msgSwitchedReady', { label })
      )
      await refreshModels()
      return true
    } catch (error) {
      setModelMsg(t('settings.semantic.msgSwitchFailed', { message: explainError(error) }))
      return false
    } finally {
      setModelBusy(null)
    }
  }

  const downloadAndSwitchModel = async (model: EmbeddingModelInfo): Promise<void> => {
    if (modelBusy) return
    setModelBusy(model.id)
    setModelMsg(null)
    try {
      await window.api.clipDownloadModel(model.id)
      const ok = await switchModel(model.id, model.label)
      if (ok) {
        setModelMsg(t('settings.semantic.msgDownloadedSwitched', { label: model.label }))
      }
    } catch (error) {
      setModelMsg(t('settings.semantic.msgDownloadFailed', { message: explainError(error) }))
    } finally {
      setModelBusy(null)
    }
  }

  const useExistingModel = async (model: EmbeddingModelInfo): Promise<void> => {
    if (modelBusy || model.active) return
    const ok = await window.api.confirm(
      t('settings.semantic.confirmSwitchTitle', { label: model.label }),
      t('settings.semantic.confirmSwitchBody')
    )
    if (ok) await switchModel(model.id, model.label)
  }

  const importPortraitModel = async (): Promise<void> => {
    if (portraitBusy) return
    setPortraitBusy(true)
    setPortraitMsg('')
    setPortraitError(false)
    try {
      const next = await window.api.portraitImportModel()
      if (next) {
        setPortraitStatus(next)
        setPortraitMsg(t('settings.semantic.portraitImported'))
      }
    } catch (error) {
      setPortraitError(true)
      setPortraitMsg(explainError(error))
    } finally {
      setPortraitBusy(false)
    }
  }

  const removePortraitModel = async (): Promise<void> => {
    if (portraitBusy) return
    const ok = await window.api.confirm(
      t('settings.semantic.confirmRemovePortraitTitle'),
      t('settings.semantic.confirmRemovePortraitBody')
    )
    if (!ok) return
    setPortraitBusy(true)
    setPortraitMsg('')
    setPortraitError(false)
    try {
      setPortraitStatus(await window.api.portraitRemoveModel())
      setPortraitMsg(t('settings.semantic.portraitRemoved'))
    } catch (error) {
      setPortraitError(true)
      setPortraitMsg(explainError(error))
    } finally {
      setPortraitBusy(false)
    }
  }

  return {
    autoClip,
    embeddingModels,
    modelBusy,
    modelMsg,
    portraitStatus,
    portraitBusy,
    portraitMsg,
    portraitError,
    toggleAutoClip,
    downloadAndSwitchModel,
    useExistingModel,
    importPortraitModel,
    removePortraitModel
  }
}
