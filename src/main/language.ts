import { app } from 'electron'
import {
  isLanguageSetting,
  resolveLocale,
  type LanguageSetting,
  type LanguageState
} from '../shared/i18n'
import { readConfig, updateConfig } from './settings'

export function getLanguage(): LanguageSetting {
  const stored = readConfig().language
  return isLanguageSetting(stored) ? stored : 'system'
}

export function saveLanguage(value: LanguageSetting): LanguageSetting {
  const next: LanguageSetting = isLanguageSetting(value) ? value : 'system'
  updateConfig({ language: next })
  return next
}

export function getLanguageState(): LanguageState {
  const setting = getLanguage()
  const systemLocale = resolveLocale('system', app.getLocale())
  const locale = setting === 'system' ? systemLocale : setting
  return { setting, locale, systemLocale }
}
