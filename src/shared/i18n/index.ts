import { zhCN, type MessageKey } from './zh-CN'
import { enUS } from './en-US'

export type { MessageKey }
export type Locale = 'zh-CN' | 'en-US'
export type LanguageSetting = 'system' | Locale

export interface LanguageState {
  setting: LanguageSetting
  /** 解析后的实际界面语言：setting === 'system' 时等于 systemLocale */
  locale: Locale
  /** 系统语言解析结果（app.getLocale() → Locale），供「跟随系统」提示与测试用 */
  systemLocale: Locale
}

export const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': zhCN,
  'en-US': enUS
}

export function isLanguageSetting(value: unknown): value is LanguageSetting {
  return value === 'system' || value === 'zh-CN' || value === 'en-US'
}

/** 显式语言优先；跟随系统时只识别中文（zh*），其它一律回落英文 */
export function resolveLocale(setting: LanguageSetting, systemLocale: string): Locale {
  if (setting === 'zh-CN' || setting === 'en-US') return setting
  return String(systemLocale ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
}

/** 占位符 {name} 缺失时保留原样，方便测试与一眼看出漏传的参数 */
export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) => {
    const value = params[name]
    if (value === undefined || value === null) return match
    return String(value)
  })
}

export function translate(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>
): string {
  const template = DICTIONARIES[locale]?.[key]
  if (typeof template !== 'string') return String(key)
  return interpolate(template, params)
}
