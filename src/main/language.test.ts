import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '', systemLocale: 'zh-CN' }))
vi.mock('electron', () => ({
  app: {
    getPath: () => state.userData,
    getLocale: () => state.systemLocale
  }
}))

const { getLanguage, getLanguageState, saveLanguage } = await import('./language')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-language-'))
  state.userData = root
  state.systemLocale = 'zh-CN'
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

function writeRawConfig(value: unknown): void {
  writeFileSync(join(root, 'config.json'), JSON.stringify({ language: value }), 'utf8')
}

describe('language settings', () => {
  it('defaults to system and resolves the system locale', () => {
    expect(getLanguage()).toBe('system')
    expect(getLanguageState()).toEqual({
      setting: 'system',
      locale: 'zh-CN',
      systemLocale: 'zh-CN'
    })
  })

  it('persists saveLanguage into config.json and reads it back', () => {
    expect(saveLanguage('en-US')).toBe('en-US')
    const raw = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8')) as {
      language?: string
    }
    expect(raw.language).toBe('en-US')
    expect(getLanguage()).toBe('en-US')
  })

  it('keeps systemLocale while an explicit language overrides locale', () => {
    saveLanguage('en-US')
    expect(getLanguageState()).toEqual({
      setting: 'en-US',
      locale: 'en-US',
      systemLocale: 'zh-CN'
    })
  })

  it('normalizes invalid stored or saved values to system', () => {
    writeRawConfig('fr')
    expect(getLanguage()).toBe('system')
    expect(saveLanguage('fr' as never)).toBe('system')
    expect(getLanguage()).toBe('system')
  })

  it('maps en-GB to en-US and zh-TW to zh-CN for system locale', () => {
    state.systemLocale = 'en-GB'
    expect(getLanguageState().systemLocale).toBe('en-US')
    state.systemLocale = 'zh-TW'
    expect(getLanguageState().systemLocale).toBe('zh-CN')
  })
})
