import { useEffect, useState } from 'react'
import type {
  LlmCapabilityId,
  LlmModelEntry,
  LlmSettings,
  LlmStatus,
  LlmTestResult
} from '@shared/llm'
import { isLocalBaseUrl, LLM_CAPABILITY_IDS } from '@shared/llm'
import { useI18n } from '../../hooks/useI18n'
import { draftFromModel, emptyLlmDraft, type LlmModelDraft } from './llmDraft'
import { CAPABILITY_TITLE_KEY } from './llmText'

/** 大模型页：模型列表、编辑表单、Key、测试、路由与能力开关；保存逻辑与原实现逐行一致 */
export function useLlmSettings() {
  const { t } = useI18n()
  const [llm, setLlm] = useState<LlmStatus | null>(null)
  /** 正在编辑的模型 id；'new' 表示添加表单 */
  const [llmEditing, setLlmEditing] = useState<string | 'new' | null>(null)
  const [llmForm, setLlmForm] = useState<LlmModelDraft>(() => emptyLlmDraft())
  const [llmMsg, setLlmMsg] = useState<string | null>(null)
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({})
  const [keyBusyId, setKeyBusyId] = useState<string | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [llmTests, setLlmTests] = useState<Record<string, LlmTestResult | undefined>>({})

  useEffect(() => {
    void window.api
      .llmStatus()
      .then(setLlm)
      .catch(() => setLlm(null))
  }, [])

  const saveLlm = async (patch: Partial<LlmSettings>): Promise<void> => {
    setLlm(await window.api.llmSaveSettings(patch))
  }

  const startAddModel = (): void => {
    setLlmForm(emptyLlmDraft())
    setLlmEditing('new')
    setLlmMsg(null)
  }

  const startEditModel = (model: LlmModelEntry): void => {
    setLlmForm(draftFromModel(model))
    setLlmEditing(model.id)
    setLlmMsg(null)
  }

  const patchForm = (patch: Partial<LlmModelDraft>): void =>
    setLlmForm((prev) => ({ ...prev, ...patch }))

  const patchKeyDraft = (modelId: string, value: string): void =>
    setKeyDrafts((prev) => ({ ...prev, [modelId]: value }))

  const commitModel = async (): Promise<void> => {
    if (!llm || !llmEditing) return
    const model = llmForm.model.trim()
    if (!model) {
      setLlmMsg(t('settings.llm.modelNameRequired'))
      return
    }
    const id = llmForm.id ?? `m_${Date.now().toString(36)}`
    const entry: LlmModelEntry = {
      id,
      name: llmForm.name.trim() || model,
      vendor: llmForm.vendor.trim() || '自定义',
      provider: llmForm.provider,
      baseUrl: llmForm.baseUrl.trim(),
      model,
      locality: isLocalBaseUrl(llmForm.baseUrl.trim()) ? 'local' : 'external',
      vision: llmForm.vision,
      jsonMode: llmForm.jsonMode,
      temperature: llmForm.temperature.trim() === '' ? null : Number(llmForm.temperature),
      maxOutputTokens:
        llmForm.maxOutputTokens.trim() === '' ? null : Number(llmForm.maxOutputTokens),
      contextTokens: null,
      maxRetries: 2,
      timeoutMs: Math.max(5, Number(llmForm.timeoutSeconds) || 60) * 1000
    }
    const exists = llm.settings.models.some((item) => item.id === id)
    const models = exists
      ? llm.settings.models.map((item) => (item.id === id ? entry : item))
      : [...llm.settings.models, entry]
    const currentDefault = llm.settings.models.find((item) => item.id === llm.settings.defaultModelId)
    const defaultModelId =
      !currentDefault || !currentDefault.model.trim() ? id : llm.settings.defaultModelId
    await saveLlm({ models, defaultModelId })
    setLlmEditing(null)
    setLlmMsg(exists ? t('settings.llm.modelUpdated') : t('settings.llm.modelAdded'))
  }

  const removeModel = async (model: LlmModelEntry): Promise<void> => {
    if (!llm) return
    const usedBy = llm.capabilities
      .filter((entry) => entry.modelId === model.id)
      .map((entry) => t(CAPABILITY_TITLE_KEY[entry.id]))
    if (usedBy.length > 0) {
      const ok = await window.api.confirm(
        t('settings.llm.deleteModelTitle', { name: model.name }),
        t('settings.llm.deleteModelBody', { names: usedBy.join(t('settings.llm.listSeparator')) })
      )
      if (!ok) return
    }
    const models = llm.settings.models.filter((item) => item.id !== model.id)
    const routing = { ...llm.settings.routing }
    for (const id of LLM_CAPABILITY_IDS) {
      if (routing[id] === model.id) delete routing[id]
    }
    const defaultModelId =
      llm.settings.defaultModelId === model.id ? models[0]?.id ?? '' : llm.settings.defaultModelId
    await saveLlm({ models, routing, defaultModelId })
    if (llmEditing === model.id) setLlmEditing(null)
    setLlmMsg(t('settings.llm.modelDeleted'))
  }

  const setDefaultModel = async (modelId: string): Promise<void> => {
    await saveLlm({ defaultModelId: modelId })
    setLlmMsg(t('settings.llm.defaultSet'))
  }

  const saveModelKey = async (modelId: string): Promise<void> => {
    const value = (keyDrafts[modelId] ?? '').trim()
    if (!value || keyBusyId) return
    setKeyBusyId(modelId)
    try {
      setLlm(await window.api.llmSaveKey(modelId, value))
      setKeyDrafts((prev) => ({ ...prev, [modelId]: '' }))
      setLlmMsg(t('settings.llm.keySavedMsg'))
    } finally {
      setKeyBusyId(null)
    }
  }

  const clearModelKey = async (modelId: string): Promise<void> => {
    setKeyBusyId(modelId)
    try {
      setLlm(await window.api.llmClearKey(modelId))
      setLlmMsg(t('settings.llm.keyClearedMsg'))
    } finally {
      setKeyBusyId(null)
    }
  }

  const testModel = async (modelId: string): Promise<void> => {
    if (testingId) return
    setTestingId(modelId)
    try {
      const result = await window.api.llmTest(modelId)
      setLlmTests((prev) => ({ ...prev, [modelId]: result }))
      setLlm(await window.api.llmStatus())
    } finally {
      setTestingId(null)
    }
  }

  const setRouting = async (capability: LlmCapabilityId, modelId: string): Promise<void> => {
    if (!llm) return
    const routing = { ...llm.settings.routing }
    if (modelId) routing[capability] = modelId
    else delete routing[capability]
    await saveLlm({ routing })
  }

  const toggleCapability = async (capability: LlmCapabilityId): Promise<void> => {
    if (!llm) return
    await saveLlm({
      capabilities: {
        ...llm.settings.capabilities,
        [capability]: !llm.settings.capabilities[capability]
      }
    })
  }

  return {
    llm,
    llmEditing,
    setLlmEditing,
    llmForm,
    llmMsg,
    keyDrafts,
    keyBusyId,
    testingId,
    llmTests,
    saveLlm,
    startAddModel,
    startEditModel,
    patchForm,
    patchKeyDraft,
    commitModel,
    removeModel,
    setDefaultModel,
    saveModelKey,
    clearModelKey,
    testModel,
    setRouting,
    toggleCapability
  }
}
