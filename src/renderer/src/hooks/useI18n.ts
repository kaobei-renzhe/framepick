import { useCallback, useSyncExternalStore } from 'react'
import type { Locale, MessageKey } from '@shared/i18n'
import { translate } from '@shared/i18n'
import { getLocale, subscribeLocale } from '../lib/i18n'

export function useI18n(): {
  locale: Locale
  t: (key: MessageKey, params?: Record<string, string | number>) => string
} {
  const locale = useSyncExternalStore(subscribeLocale, getLocale, getLocale)
  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale]
  )
  return { locale, t }
}
