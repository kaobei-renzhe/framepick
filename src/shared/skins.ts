import type { MessageKey } from './i18n'

export type SkinId = 'classic' | 'night' | 'paper' | 'contrast'

export interface SkinDefinition {
  id: SkinId
  nameKey: MessageKey
  hintKey: MessageKey
  /** 决定原生控件与窗口底色；classic 跟随系统设置 */
  mode: 'auto' | 'dark' | 'light'
  /** 首屏/窗口底色，避免加载时闪白 */
  base: string
  /** 设置面板里的三色预览（背景 / 面板 / 强调色） */
  swatches: [string, string, string]
}

export const SKINS: SkinDefinition[] = [
  {
    id: 'classic',
    nameKey: 'settings.appearance.skin.classic.name',
    hintKey: 'settings.appearance.skin.classic.hint',
    mode: 'auto',
    base: '#171818',
    swatches: ['#171818', '#242424', '#FFFFFF']
  },
  {
    id: 'night',
    nameKey: 'settings.appearance.skin.night.name',
    hintKey: 'settings.appearance.skin.night.hint',
    mode: 'dark',
    base: '#171818',
    swatches: ['#171818', '#242424', '#FFFFFF']
  },
  {
    id: 'paper',
    nameKey: 'settings.appearance.skin.paper.name',
    hintKey: 'settings.appearance.skin.paper.hint',
    mode: 'light',
    base: '#FAF6EE',
    swatches: ['#FAF6EE', '#F4EEE3', '#1F1F1F']
  },
  {
    id: 'contrast',
    nameKey: 'settings.appearance.skin.contrast.name',
    hintKey: 'settings.appearance.skin.contrast.hint',
    mode: 'dark',
    base: '#0A0A0A',
    swatches: ['#0A0A0A', '#141414', '#FFFFFF']
  }
]

export const DEFAULT_SKIN: SkinId = 'classic'

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && SKINS.some((skin) => skin.id === value)
}

export function findSkin(id: string): SkinDefinition {
  return SKINS.find((skin) => skin.id === id) ?? SKINS[0]
}
