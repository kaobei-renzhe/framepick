import type { LlmCapabilityId } from '@shared/llm'
import type { MessageKey } from '@shared/i18n'

export const CAPABILITY_TITLE_KEY: Record<LlmCapabilityId, MessageKey> = {
  'photo.quality': 'settings.llm.capability.quality.title',
  'photo.advice': 'settings.llm.capability.advice.title',
  'photo.smartFilter': 'settings.llm.capability.smartFilter.title',
  'photo.socratic': 'settings.llm.capability.socratic.title',
  'photo.autoTag': 'settings.llm.capability.autoTag.title'
}

export const CAPABILITY_SHORT_KEY: Record<LlmCapabilityId, MessageKey> = {
  'photo.quality': 'settings.llm.capability.quality.short',
  'photo.advice': 'settings.llm.capability.advice.short',
  'photo.smartFilter': 'settings.llm.capability.smartFilter.short',
  'photo.socratic': 'settings.llm.capability.socratic.short',
  'photo.autoTag': 'settings.llm.capability.autoTag.short'
}
