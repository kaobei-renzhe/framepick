import type { LlmModelEntry, LlmProviderId } from '@shared/llm'
import { LLM_MODEL_PRESETS } from '@shared/llm'

export interface LlmModelDraft {
  id: string | null
  name: string
  vendor: string
  provider: LlmProviderId
  baseUrl: string
  model: string
  vision: boolean
  jsonMode: boolean
  temperature: string
  maxOutputTokens: string
  timeoutSeconds: string
}

export function emptyLlmDraft(presetId = 'openai'): LlmModelDraft {
  const preset = LLM_MODEL_PRESETS.find((entry) => entry.id === presetId) ?? LLM_MODEL_PRESETS[0]
  return {
    id: null,
    name: preset.label,
    vendor: preset.vendor,
    provider: preset.provider,
    baseUrl: preset.baseUrl,
    model: preset.model,
    vision: preset.vision,
    jsonMode: preset.jsonMode,
    temperature: '',
    maxOutputTokens: '',
    timeoutSeconds: '60'
  }
}

export function draftFromModel(model: LlmModelEntry): LlmModelDraft {
  return {
    id: model.id,
    name: model.name,
    vendor: model.vendor,
    provider: model.provider,
    baseUrl: model.baseUrl,
    model: model.model,
    vision: model.vision,
    jsonMode: model.jsonMode,
    temperature: model.temperature === null ? '' : String(model.temperature),
    maxOutputTokens: model.maxOutputTokens === null ? '' : String(model.maxOutputTokens),
    timeoutSeconds: String(Math.round(model.timeoutMs / 1000))
  }
}
