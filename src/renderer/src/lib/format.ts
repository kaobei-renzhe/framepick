import type { ColorFamily } from '@shared/types'
import type { ThumbQuality } from '@shared/thumbs'
import { translate, type Locale, type MessageKey } from '@shared/i18n'; import { getLocale } from './i18n'

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 1)} ${units[i]}`
}

export function formatDate(ms: number): string {
  if (!ms) return '—'
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return '—'
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function thumbUrl(id: number, quality: ThumbQuality = 'mid'): string {
  return `thumb://item/${id}?q=${quality}`
}

export function photoUrl(id: number): string {
  return `photo://item/${id}`
}

export const COLOR_OPTIONS: Array<{ value: ColorFamily; label: string; hex: string }> = [
  { value: 'black', label: '黑', hex: '#1a1c21' },
  { value: 'gray', label: '灰', hex: '#8b93a3' },
  { value: 'white', label: '白', hex: '#e8ecf3' },
  { value: 'red', label: '红', hex: '#e5534b' },
  { value: 'orange', label: '橙', hex: '#e8873a' },
  { value: 'yellow', label: '黄', hex: '#dfc04a' },
  { value: 'green', label: '绿', hex: '#57a773' },
  { value: 'cyan', label: '青', hex: '#4bb8c9' },
  { value: 'blue', label: '蓝', hex: '#4f7fd4' },
  { value: 'purple', label: '紫', hex: '#8a6bd1' },
  { value: 'pink', label: '粉', hex: '#d96b9c' }
]

export function folderName(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? path
}

/** Windows 路径大小写不敏感，去掉末尾分隔符再比较 */
export function samePath(a: string, b: string): boolean {
  const normalize = (path: string): string =>
    path.replace(/[\\/]+$/, '').replace(/\//g, '\\').toLowerCase()
  return normalize(a) === normalize(b)
}

function agoKey(unit: 'minute' | 'hour' | 'day' | 'month' | 'year', n: number): MessageKey {
  const one = n === 1
  switch (unit) {
    case 'minute': return one ? 'time.minutesAgo_one' : 'time.minutesAgo_other'
    case 'hour': return one ? 'time.hoursAgo_one' : 'time.hoursAgo_other'
    case 'day': return one ? 'time.daysAgo_one' : 'time.daysAgo_other'
    case 'month': return one ? 'time.monthsAgo_one' : 'time.monthsAgo_other'
    default: return one ? 'time.yearsAgo_one' : 'time.yearsAgo_other'
  }
}

/** 图库卡片的「最后打开」：刚刚 / N 分钟前 / N 天前 / N 个月前 */
export function formatRelative(ms: number, locale: Locale = getLocale()): string {
  if (!ms) return translate(locale, 'time.neverOpened')
  const diff = Date.now() - ms
  if (diff < 60_000) return translate(locale, 'time.justNow')
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 60) return translate(locale, agoKey('minute', minutes), { n: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return translate(locale, agoKey('hour', hours), { n: hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return translate(locale, agoKey('day', days), { n: days })
  const months = Math.floor(days / 30)
  if (months < 12) return translate(locale, agoKey('month', months), { n: months })
  const years = Math.floor(months / 12)
  return translate(locale, agoKey('year', years), { n: years })
}

/** AI 评分配色：80 以上绿、60 以上黄、其余红，卡片与详情共用一套标准 */
export function scoreColor(score: number): string {
  if (score >= 80) return 'var(--success)'
  if (score >= 60) return 'var(--warn)'
  return 'var(--danger-text)'
}
