import { describe, expect, it } from 'vitest'
import type {
  DeliveryBundleResult,
  FinalsDefaults,
  ProjectPhoto
} from '@shared/types'
import { PICK_WATERMARK_DEFAULT } from '@shared/pick'
import {
  bundleScopeLine,
  canSubmitBundle,
  defaultScope,
  finalsFileDims,
  modeLabel,
  retouchedSelectedCount,
  scopeCount,
  scopeLabel,
  settingsSummary,
  verifyLine
} from './view'

function defaults(overrides: Partial<FinalsDefaults> = {}): FinalsDefaults {
  return {
    lastDir: null,
    mode: 'jpeg',
    maxEdge: null,
    quality: 90,
    naming: 'original',
    prefix: '',
    watermark: '',
    watermarkStyle: PICK_WATERMARK_DEFAULT,
    keepMetadata: false,
    collision: 'rename',
    ...overrides
  }
}

function photo(flag: number): ProjectPhoto {
  return {
    id: flag + 1,
    name: `p-${flag}.jpg`,
    role: 'retouched',
    derivedFrom: null,
    linkMethod: null,
    confidence: null,
    flag,
    rating: 0,
    missing: 0
  }
}

const result: DeliveryBundleResult = {
  dir: '/tmp/deliver',
  count: 2,
  bytes: 2048,
  skipped: 0,
  failed: [],
  files: [],
  scope: 'selected',
  scopeTotal: 2,
  mode: 'jpeg',
  deliveredAt: 123,
  stats: { originals: 1, retouched: 2, retouchedOriginals: 1, selected: 1, delivered: 1, pendingPairing: 0 }
}

describe('delivery view 纯函数', () => {
  it('retouchedSelectedCount 只统计 flag === 1', () => {
    expect(retouchedSelectedCount([photo(1), photo(0), photo(-1), photo(1)])).toBe(2)
    expect(retouchedSelectedCount([])).toBe(0)
  })

  it('defaultScope：有选中用 selected，否则 all', () => {
    expect(defaultScope(2)).toBe('selected')
    expect(defaultScope(0)).toBe('all')
  })

  it('scopeCount 与 canSubmitBundle', () => {
    expect(scopeCount('selected', 2, 5)).toBe(2)
    expect(scopeCount('all', 2, 5)).toBe(5)
    expect(canSubmitBundle('selected', 0, 5)).toBe(false)
    expect(canSubmitBundle('all', 0, 5)).toBe(true)
    expect(canSubmitBundle('selected', 1, 5)).toBe(true)
  })

  it('modeLabel 四种模式', () => {
    expect(modeLabel('jpeg')).toBe('JPEG')
    expect(modeLabel('png')).toBe('PNG')
    expect(modeLabel('webp')).toBe('WebP')
    expect(modeLabel('copy')).toBe('原件复制')
  })

  it('settingsSummary：jpeg 带水印与尺寸 / 质量', () => {
    const summary = settingsSummary(
      defaults({ mode: 'jpeg', maxEdge: null, quality: 90, watermark: ' 银月影像 ' })
    )
    expect(summary).toBe('JPEG · 原尺寸 · 质量 90 · 水印「银月影像」 · 去掉 EXIF/GPS')
    expect(
      settingsSummary(defaults({ maxEdge: 2048, quality: 80, watermark: '  ' }))
    ).toBe('JPEG · 长边 2048 · 质量 80 · 无水印 · 去掉 EXIF/GPS')
  })

  it('settingsSummary：png 不带质量；webp 带质量', () => {
    expect(
      settingsSummary(
        defaults({ mode: 'png', maxEdge: 2048, watermark: '', keepMetadata: true })
      )
    ).toBe('PNG · 长边 2048 · 无水印 · 保留拍摄信息')
    expect(settingsSummary(defaults({ mode: 'webp', quality: 75 }))).toContain('WebP · 原尺寸 · 质量 75')
  })

  it('settingsSummary：jpeg keepMetadata 与 copy 固定文案', () => {
    expect(
      settingsSummary(defaults({ keepMetadata: true, watermark: '水印' }))
    ).toBe('JPEG · 原尺寸 · 质量 90 · 水印「水印」 · 保留拍摄信息')
    expect(
      settingsSummary(defaults({ mode: 'copy', maxEdge: 1200, quality: 60, watermark: '水印' }))
    ).toBe('原件复制 · 保留原文件')
  })

  it('scopeLabel 与 bundleScopeLine', () => {
    expect(scopeLabel('selected', 2)).toBe('客户要的成片 · 2 张')
    expect(scopeLabel('all', 5)).toBe('全部成片 · 5 张')
    expect(bundleScopeLine(result)).toBe('交付范围：客户要的成片 · 2 张')
    expect(bundleScopeLine({ ...result, scope: 'all', scopeTotal: 5 })).toBe(
      '交付范围：全部成片 · 5 张'
    )
  })

  it('verifyLine：全部通过与回读失败计数', () => {
    expect(verifyLine({ count: 3, failed: [] })).toBe('写后回读全部通过（3 张）')
    expect(
      verifyLine({
        count: 1,
        failed: [
          { id: 1, name: 'a.jpg', message: '原文件不在了' },
          { id: 2, name: 'b.jpg', message: '写后回读失败：无法解码', stage: 'verify' }
        ]
      })
    ).toBe('写后回读未通过 1 张（已移除）')
  })

  it('finalsFileDims：有宽高输出 W×H，否则原件', () => {
    expect(finalsFileDims({ width: 1200, height: 800 })).toBe('1200×800')
    expect(finalsFileDims({ width: null, height: null })).toBe('原件')
    expect(finalsFileDims({ width: 0, height: 0 })).toBe('原件')
  })
})

describe('delivery view English', () => {
  it('returns English delivery labels when locale is en-US', () => {
    expect(modeLabel('copy', 'en-US')).toBe('Copy original')
    expect(settingsSummary(defaults({ mode: 'jpeg', maxEdge: null, quality: 90, watermark: ' Moon ' }), 'en-US')).toBe('JPEG · Original size · Quality 90 · Watermark "Moon" · Strip EXIF/GPS')
    expect(scopeLabel('selected', 2, 'en-US')).toBe('Client picks · 2')
    expect(bundleScopeLine(result, 'en-US')).toBe('Delivery scope: Client picks · 2')
    expect(verifyLine({ count: 3, failed: [] }, 'en-US')).toBe('Read-back after write passed for all 3')
    expect(finalsFileDims({ width: null, height: null }, 'en-US')).toBe('Original')
  })
})
