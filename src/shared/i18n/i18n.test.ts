import { describe, expect, it } from 'vitest'
import {
  DICTIONARIES,
  interpolate,
  isLanguageSetting,
  resolveLocale,
  translate,
  type LanguageSetting,
  type Locale,
  type MessageKey
} from './index'
import { zhCN } from './zh-CN'
import { enUS } from './en-US'

const CJK = /[\u3400-\u9fff]/
const EN_CJK_ALLOW = new Set<MessageKey>(['settings.language.zh.label'])
const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g

function placeholdersOf(template: string): string[] {
  const names = new Set<string>()
  let match: RegExpExecArray | null
  PLACEHOLDER.lastIndex = 0
  while ((match = PLACEHOLDER.exec(template))) names.add(match[1])
  return [...names].sort()
}

describe('dictionary alignment', () => {
  it('zh-CN and en-US expose the same key set', () => {
    expect(Object.keys(zhCN).sort()).toEqual(Object.keys(enUS).sort())
    expect(Object.keys(zhCN)).toHaveLength(1292)
  })

  it('all values are non-empty strings after trim', () => {
    for (const dict of [zhCN, enUS] as Array<Record<string, string>>) {
      for (const [key, value] of Object.entries(dict)) {
        expect(typeof value, key).toBe('string')
        expect(value.trim().length, key).toBeGreaterThan(0)
      }
    }
  })

  it('each key keeps the same placeholder set across locales', () => {
    for (const key of Object.keys(zhCN) as MessageKey[]) {
      expect(placeholdersOf(enUS[key]), key).toEqual(placeholdersOf(zhCN[key]))
    }
  })

  it('en values contain no CJK except the whitelisted language self-name', () => {
    for (const key of Object.keys(enUS) as MessageKey[]) {
      if (EN_CJK_ALLOW.has(key)) {
        expect(enUS[key]).toBe('中文')
        continue
      }
      expect(CJK.test(enUS[key]), `${key}: ${enUS[key]}`).toBe(false)
    }
  })
})

describe('translate', () => {
  it('returns the matching dictionary value for every key in both locales', () => {
    for (const key of Object.keys(zhCN) as MessageKey[]) {
      expect(translate('zh-CN', key)).toBe(zhCN[key])
      expect(translate('en-US', key)).toBe(enUS[key])
    }
    expect(translate('zh-CN', 'settings.language.title')).toBe('语言')
    expect(translate('en-US', 'settings.language.title')).toBe('Language')
    expect(DICTIONARIES['zh-CN']['settings.language.title']).toBe('语言')
  })

  it('returns the key itself for an unknown key at runtime', () => {
    const missing = 'no.such.key' as MessageKey
    expect(translate('zh-CN', missing)).toBe('no.such.key')
    expect(translate('en-US', missing)).toBe('no.such.key')
  })

  it('interpolates the template when params are provided', () => {
    expect(interpolate('{a} {b}', { a: 'x', b: 3 })).toBe('x 3')
  })
})

describe('interpolate', () => {
  it('replaces single, multiple and repeated placeholders', () => {
    expect(interpolate('{n}', { n: 3 })).toBe('3')
    expect(interpolate('{a} - {b}', { a: 'x', b: 'y' })).toBe('x - y')
    expect(interpolate('{a}-{a}-{b}', { a: 'x' })).toBe('x-x-{b}')
    expect(interpolate('共 {n} 张 · {name}', { n: 3, name: 'A' })).toBe('共 3 张 · A')
  })

  it('keeps missing, undefined and null placeholders untouched', () => {
    expect(interpolate('{a}-{b}', { a: undefined as unknown as string, b: null as unknown as string })).toBe(
      '{a}-{b}'
    )
    expect(interpolate('{missing}', {})).toBe('{missing}')
  })

  it('returns the template verbatim without params', () => {
    expect(interpolate('{a}')).toBe('{a}')
    expect(interpolate('plain')).toBe('plain')
  })
})

describe('resolveLocale', () => {
  it('prefers explicit settings over the system locale', () => {
    expect(resolveLocale('zh-CN', 'en-US')).toBe('zh-CN')
    expect(resolveLocale('en-US', 'zh-CN')).toBe('en-US')
  })

  it('resolves zh-like system locales to zh-CN', () => {
    for (const systemLocale of ['zh-CN', 'zh-TW', 'zh', 'ZH', 'zh-Hans']) {
      expect(resolveLocale('system', systemLocale), systemLocale).toBe('zh-CN')
    }
  })

  it('falls back to en-US for any other locale', () => {
    for (const systemLocale of ['en-US', 'en-GB', 'fr-FR', '', undefined as unknown as string]) {
      expect(resolveLocale('system', systemLocale), String(systemLocale)).toBe('en-US')
    }
  })
})

describe('isLanguageSetting', () => {
  it('accepts exactly system / zh-CN / en-US', () => {
    for (const value of ['system', 'zh-CN', 'en-US'] as LanguageSetting[]) {
      expect(isLanguageSetting(value)).toBe(true)
    }
    for (const value of ['en', 'zh', 'EN', 'en-us', null, undefined, 1, {}]) {
      expect(isLanguageSetting(value)).toBe(false)
    }
    expect(resolveLocale('system', 'zh') as Locale).toBe('zh-CN')
  })
})
