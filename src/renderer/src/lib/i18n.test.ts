import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { translate } from '@shared/i18n'

let mod: typeof import('./i18n')

beforeEach(async () => {
  vi.resetModules()
  mod = await import('./i18n')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('i18n runtime store', () => {
  it('defaults to zh-CN', () => {
    expect(mod.getLocale()).toBe('zh-CN')
  })

  it('notifies listeners once on change and not on same-value calls', () => {
    const listener = vi.fn()
    const off = mod.subscribeLocale(listener)
    mod.setLocale('en-US')
    expect(mod.getLocale()).toBe('en-US')
    expect(listener).toHaveBeenCalledTimes(1)
    mod.setLocale('en-US')
    expect(listener).toHaveBeenCalledTimes(1)
    off()
    mod.setLocale('zh-CN')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('translates with the current locale', () => {
    expect(mod.t('settings.language.title')).toBe(translate('zh-CN', 'settings.language.title'))
    mod.setLocale('en-US')
    expect(mod.t('settings.language.title')).toBe('Language')
  })

  it('writes html lang and localStorage cache, ignoring invalid values', () => {
    const store = new Map<string, string>()
    const documentStub = { documentElement: { lang: 'zh-CN' }, title: '' }
    vi.stubGlobal('document', documentStub)
    vi.stubGlobal('localStorage', {
      setItem: (key: string, value: string) => {
        store.set(key, value)
      }
    })
    mod.setLocale('zh-CN')
    expect(documentStub.documentElement.lang).toBe('zh-CN')
    expect(documentStub.title).toBe(translate('zh-CN', 'app.name'))
    expect(store.get('lunaris:locale')).toBe('zh-CN')

    mod.setLocale('fr' as never)
    expect(documentStub.documentElement.lang).toBe('zh-CN')
    expect(store.get('lunaris:locale')).toBe('zh-CN')

    mod.setLocale('en-US')
    expect(documentStub.documentElement.lang).toBe('en-US')
    expect(documentStub.title).toBe('Framepick')
    expect(store.get('lunaris:locale')).toBe('en-US')
  })

  it('applies a language state and falls back to zh-CN when init fails', async () => {
    mod.applyLanguageState({ setting: 'en-US', locale: 'en-US', systemLocale: 'zh-CN' })
    expect(mod.getLocale()).toBe('en-US')

    vi.stubGlobal('window', {
      api: {
        getLanguage: vi.fn().mockResolvedValue({
          setting: 'en-US',
          locale: 'en-US',
          systemLocale: 'zh-CN'
        })
      }
    })
    await mod.initI18n()
    expect(mod.getLocale()).toBe('en-US')

    mod.setLocale('zh-CN')
    vi.stubGlobal('window', {
      api: { getLanguage: vi.fn().mockRejectedValue(new Error('boom')) }
    })
    await expect(mod.initI18n()).resolves.toBeUndefined()
    expect(mod.getLocale()).toBe('zh-CN')
  })
})
