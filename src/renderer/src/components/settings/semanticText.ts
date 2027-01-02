import type { EmbeddingModelId } from '@shared/types'
import type { MessageKey } from '@shared/i18n'

export const MODEL_NOTE_KEY: Record<EmbeddingModelId, MessageKey> = {
  'chinese-clip': 'settings.semantic.model.chineseClip.note',
  siglip2: 'settings.semantic.model.siglip2.note'
}

export const MODEL_ZH_STRENGTH_KEY: Record<EmbeddingModelId, MessageKey> = {
  'chinese-clip': 'settings.semantic.model.chineseClip.zhStrength',
  siglip2: 'settings.semantic.model.siglip2.zhStrength'
}

export const MODEL_SPEED_KEY: Record<EmbeddingModelId, MessageKey> = {
  'chinese-clip': 'settings.semantic.model.chineseClip.speed',
  siglip2: 'settings.semantic.model.siglip2.speed'
}

export const MODEL_BEST_FOR_KEY: Record<EmbeddingModelId, MessageKey> = {
  'chinese-clip': 'settings.semantic.model.chineseClip.bestFor',
  siglip2: 'settings.semantic.model.siglip2.bestFor'
}
