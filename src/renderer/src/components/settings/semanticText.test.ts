import { describe, expect, it } from 'vitest'
import { translate } from '@shared/i18n'
import {
  MODEL_BEST_FOR_KEY,
  MODEL_NOTE_KEY,
  MODEL_SPEED_KEY,
  MODEL_ZH_STRENGTH_KEY
} from './semanticText'

describe('semanticText', () => {
  it('resolves every model metadata key in both locales', () => {
    for (const table of [
      MODEL_NOTE_KEY,
      MODEL_ZH_STRENGTH_KEY,
      MODEL_SPEED_KEY,
      MODEL_BEST_FOR_KEY
    ]) {
      for (const id of ['chinese-clip', 'siglip2'] as const) {
        const key = table[id]
        const zh = translate('zh-CN', key)
        const en = translate('en-US', key)
        expect(zh.trim().length).toBeGreaterThan(0)
        expect(en.trim().length).toBeGreaterThan(0)
        expect(zh).not.toBe(en)
      }
    }
  })

  it('gives the two models distinct strength, speed and best-for labels', () => {
    expect(translate('en-US', MODEL_ZH_STRENGTH_KEY['chinese-clip'])).not.toBe(
      translate('en-US', MODEL_ZH_STRENGTH_KEY.siglip2)
    )
    expect(translate('en-US', MODEL_SPEED_KEY['chinese-clip'])).not.toBe(
      translate('en-US', MODEL_SPEED_KEY.siglip2)
    )
    expect(translate('en-US', MODEL_BEST_FOR_KEY['chinese-clip'])).not.toBe(
      translate('en-US', MODEL_BEST_FOR_KEY.siglip2)
    )
    expect(MODEL_NOTE_KEY['chinese-clip']).not.toBe(MODEL_NOTE_KEY.siglip2)
  })
})
