import { describe, expect, it } from 'vitest'
import { llmHint } from './llmHint'

describe('llmHint', () => {
  it('returns localized hints for known codes', () => {
    const zh = llmHint('auth', 'raw', 'zh-CN')
    const en = llmHint('auth', 'raw', 'en-US')
    expect(zh).toContain('API Key')
    expect(en).toContain('API key')
    expect(zh).not.toBe(en)
    expect(llmHint('cancelled', 'raw', 'en-US')).toBe('This call was cancelled.')
  })

  it('falls back to the original message for unknown codes', () => {
    expect(llmHint('unknown' as never, 'raw message', 'en-US')).toBe('raw message')
  })
})
