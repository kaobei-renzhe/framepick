import type { Locale } from './index'

// 仅用原生 Intl；非有限输入返回空串，避免界面出现 NaN / Invalid Date
export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  if (!Number.isFinite(value)) return ''
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatDate(ts: number, locale: Locale): string {
  if (!Number.isFinite(ts)) return ''
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(ts)
}

export function formatDateTime(ts: number, locale: Locale): string {
  if (!Number.isFinite(ts)) return ''
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(ts)
}
