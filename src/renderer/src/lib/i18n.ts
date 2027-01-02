import type { LanguageState, Locale, MessageKey } from '@shared/i18n'
import { translate } from '@shared/i18n'

const CACHE_KEY = 'lunaris:locale'

let locale: Locale = 'zh-CN'
const listeners = new Set<() => void>()

export function getLocale(): Locale {
  return locale
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 只接受 zh-CN / en-US；值变化才通知订阅者，但每次都同步 html lang 与首屏缓存 */
export function setLocale(next: Locale): void {
  if (next !== 'zh-CN' && next !== 'en-US') return
  const changed = next !== locale
  locale = next
  if (typeof document !== 'undefined') document.documentElement.lang = locale
  if (typeof document !== 'undefined') document.title = translate(locale, 'app.name')
  try {
    localStorage.setItem(CACHE_KEY, locale)
  } catch {
    /* 隐私模式写不进去也不影响使用 */
  }
  if (!changed) return
  for (const listener of [...listeners]) listener()
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return translate(locale, key, params)
}

export function applyLanguageState(state: LanguageState): void {
  setLocale(state.locale)
}

export async function initI18n(): Promise<void> {
  try {
    applyLanguageState(await window.api.getLanguage())
  } catch {
    /* 读取失败保持默认 zh-CN */
  }
}
