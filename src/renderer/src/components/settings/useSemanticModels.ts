import { useEffect, useState } from 'react'
import type {
  EmbeddingModelId,
  EmbeddingModelInfo,
  PortraitStatus
} from '@shared/types'
import { explainError } from '../../lib/errorHint'

/** 语义搜图页的本机模型、人像检测模型与自动索引开关；调用与原实现一致 */
export function useSemanticModels() {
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
          ? `已切换到 ${label}：旧模型索引保留，随时能切回；新模型还有 ${status.total - status.indexed} 张需要重建索引，点侧栏「语义搜图」或开启「闲时自动建立」慢慢跑。`
          : `已切换到 ${label}：旧模型索引保留，新模型的索引已就绪。`
      )
      await refreshModels()
      return true
    } catch (error) {
      setModelMsg(`切换失败：${explainError(error)}`)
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
        setModelMsg(
          `已下载并切换到 ${model.label}；旧模型索引保留。点侧栏「语义搜图」或等「闲时自动建立」跑完新索引后就能用`
        )
      }
    } catch (error) {
      setModelMsg(`下载失败：${explainError(error)}`)
    } finally {
      setModelBusy(null)
    }
  }

  const useExistingModel = async (model: EmbeddingModelInfo): Promise<void> => {
    if (modelBusy || model.active) return
    const ok = await window.api.confirm(
      `切换到 ${model.label}？`,
      '旧模型的索引会保留，但新模型需要重新建立索引才能用于搜图与自动归类。'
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
        setPortraitMsg('已导入，人像检测立即生效')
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
      '移除人像检测模型？',
      '移除后会回到自动归类的降级筛选，已有人工判定与自动归类标签不受影响。'
    )
    if (!ok) return
    setPortraitBusy(true)
    setPortraitMsg('')
    setPortraitError(false)
    try {
      setPortraitStatus(await window.api.portraitRemoveModel())
      setPortraitMsg('已移除，人像工作台回到自动归类筛选')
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
