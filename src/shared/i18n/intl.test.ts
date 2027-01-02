import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatNumber } from './intl'

describe('formatNumber', () => {
  it('formats with locale grouping', () => {
    expect(formatNumber(1234567, 'en-US')).toBe('1,234,567')
    expect(formatNumber(1234.5, 'zh-CN')).toContain('1,234.5')
  })

  it('returns empty string for non-finite values', () => {
    expect(formatNumber(NaN, 'zh-CN')).toBe('')
    expect(formatNumber(Infinity, 'en-US')).toBe('')
    expect(formatNumber(-Infinity, 'en-US')).toBe('')
  })
})

describe('formatDate', () => {
  it('renders the year in both locales with different output', () => {
    const ts = new Date(2027, 0, 2).getTime()
    const zh = formatDate(ts, 'zh-CN')
    const en = formatDate(ts, 'en-US')
    expect(zh).toContain('2027')
    expect(en).toContain('2027')
    expect(zh).not.toBe(en)
  })

  it('returns empty string for non-finite timestamps', () => {
    expect(formatDate(NaN, 'zh-CN')).toBe('')
    expect(formatDate(Infinity, 'en-US')).toBe('')
  })
})

describe('formatDateTime', () => {
  it('renders the year and 24h clock, differing across locales', () => {
    const ts = new Date(2027, 0, 2, 15, 4).getTime()
    const zh = formatDateTime(ts, 'zh-CN')
    const en = formatDateTime(ts, 'en-US')
    expect(zh).toContain('2027')
    expect(zh).toContain('15:04')
    expect(en).toContain('2027')
    expect(en).toContain('15:04')
    expect(zh).not.toBe(en)
  })

  it('returns empty string for non-finite timestamps', () => {
    expect(formatDateTime(NaN, 'zh-CN')).toBe('')
    expect(formatDateTime(-Infinity, 'en-US')).toBe('')
  })
})
