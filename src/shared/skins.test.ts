import { describe, expect, it } from 'vitest'
import { DEFAULT_SKIN, findSkin, isSkinId, SKINS } from './skins'
import { translate } from './i18n'

describe('皮肤表', () => {
  it('id 唯一，且第一项就是默认皮肤', () => {
    const ids = SKINS.map((skin) => skin.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(SKINS[0].id).toBe(DEFAULT_SKIN)
  })

  it('每个皮肤都给出三色预览与合法底色', () => {
    for (const skin of SKINS) {
      expect(skin.swatches).toHaveLength(3)
      expect(skin.base).toMatch(/^#[0-9a-f]{6}$/i)
      expect(['auto', 'dark', 'light']).toContain(skin.mode)
    }
  })

  it('纯灰阶定稿色值', () => {
    expect(findSkin('classic').base).toBe('#171818')
    expect(findSkin('night').base).toBe('#171818')
    expect(findSkin('classic').swatches[2]).toBe('#FFFFFF')
    expect(findSkin('paper').swatches[2]).toBe('#1F1F1F')
    expect(findSkin('contrast').base).toBe('#0A0A0A')
  })
})

describe('isSkinId', () => {
  it('只认表里有的 id', () => {
    expect(isSkinId('classic')).toBe(true)
    expect(isSkinId('night')).toBe(true)
    expect(isSkinId('nope')).toBe(false)
    expect(isSkinId(undefined)).toBe(false)
    expect(isSkinId(42)).toBe(false)
  })

  it('被砍掉的旧皮肤 id 不再合法，迁移依赖 findSkin 回落', () => {
    expect(isSkinId('eclipse')).toBe(false)
    expect(isSkinId('aurora')).toBe(false)
    expect(isSkinId('graphite')).toBe(false)
    expect(isSkinId('mist')).toBe(false)
    expect(findSkin('eclipse').id).toBe(DEFAULT_SKIN)
  })
})

describe('findSkin', () => {
  it('找到就返回对应皮肤', () => {
    expect(findSkin('paper').id).toBe('paper')
  })

  it('找不到退回默认皮肤，不返回空', () => {
    expect(findSkin('ghost').id).toBe(DEFAULT_SKIN)
  })
})

describe('skin text keys', () => {
  it('skin text keys resolve in both locales', () => {
    for (const skin of SKINS) {
      for (const key of [skin.nameKey, skin.hintKey]) {
        const zh = translate('zh-CN', key)
        const en = translate('en-US', key)
        expect(zh.trim().length).toBeGreaterThan(0)
        expect(en.trim().length).toBeGreaterThan(0)
        expect(zh).not.toBe(en)
      }
    }
  })
})
