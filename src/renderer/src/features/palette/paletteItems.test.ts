import { describe, expect, it, vi } from 'vitest'
import { translate } from '@shared/i18n'
import {
  PALETTE_GROUP_LABEL_KEY,
  buildPaletteItems,
  filterPaletteItems,
  type PaletteContext
} from './paletteItems'

function makeContext(overrides: Partial<PaletteContext> = {}): PaletteContext {
  return {
    mod: '⌘',
    setMode: vi.fn(),
    openSettings: vi.fn(),
    openImport: vi.fn(),
    refreshLibrary: vi.fn(),
    switchLibrary: vi.fn(),
    backupLibrary: vi.fn(),
    exportCsv: vi.fn(),
    openAutoBackup: vi.fn(),
    openEquipment: vi.fn(),
    openHelp: vi.fn(),
    searchPhotos: vi.fn(),
    ...overrides
  }
}

describe('buildPaletteItems', () => {
  it('空 query 生成模式 3 项 + 动作 9 项，按 模式 → 动作 分组顺序排列', () => {
    const items = buildPaletteItems(makeContext())
    expect(items).toHaveLength(12)
    expect(items.filter((item) => item.group === 'mode').map((item) => item.title)).toEqual([
      '切到图库',
      '切到挑片台',
      '切到交付'
    ])
    expect(items.filter((item) => item.group === 'action').map((item) => item.title)).toEqual([
      '打开设置',
      '导入照片…',
      '刷新图库',
      '切换图库…',
      '备份图库',
      '导出素材清单',
      '自动备份设置',
      '设备与搭配',
      '打开帮助'
    ])
    expect(items.some((item) => item.group === 'photo')).toBe(false)
    expect(items.map((item) => item.group)).toEqual([
      ...Array.from({ length: 3 }, () => 'mode'),
      ...Array.from({ length: 9 }, () => 'action')
    ])
  })

  it('模式条目携带平台快捷键并切到对应模式', () => {
    const ctx = makeContext()
    const items = buildPaletteItems(ctx)
    expect(items.find((item) => item.id === 'mode-library')?.shortcut).toBe('⌘1')
    expect(items.find((item) => item.id === 'mode-cull')?.shortcut).toBe('⌘2')
    expect(items.find((item) => item.id === 'action-settings')?.shortcut).toBe('⌘,')
    items.find((item) => item.id === 'mode-cull')?.run()
    expect(ctx.setMode).toHaveBeenCalledWith('cull')

    const ctrlItems = buildPaletteItems(makeContext({ mod: 'Ctrl' }))
    expect(ctrlItems.find((item) => item.id === 'mode-deliver')?.shortcut).toBe('Ctrl+3')
    expect(ctrlItems.find((item) => item.id === 'action-settings')?.shortcut).toBe('Ctrl+,')
  })

  it('缺少回调的动作不生成（无图库时只剩模式项）', () => {
    const items = buildPaletteItems({ mod: '⌘', setMode: vi.fn() })
    expect(items.map((item) => item.id)).toEqual(['mode-library', 'mode-cull', 'mode-deliver'])
    const helpOnly = buildPaletteItems({
      mod: '⌘',
      setMode: vi.fn(),
      openHelp: vi.fn(),
      searchPhotos: vi.fn()
    })
    expect(helpOnly.map((item) => item.id)).toEqual([
      'mode-library',
      'mode-cull',
      'mode-deliver',
      'action-help'
    ])
  })

  it('query 非空时追加 1 项照片搜索，空白查询不生成照片项', () => {
    const ctx = makeContext({ query: ' 樱花 ' })
    const items = buildPaletteItems(ctx)
    const photo = items.find((item) => item.group === 'photo')
    expect(photo?.title).toBe('在照片中搜索 “樱花”')
    photo?.run()
    expect(ctx.searchPhotos).toHaveBeenCalledWith('樱花')

    expect(buildPaletteItems(makeContext({ query: '   ' })).some((item) => item.group === 'photo')).toBe(
      false
    )
    expect(
      buildPaletteItems(makeContext({ query: '樱花', searchPhotos: undefined })).some(
        (item) => item.group === 'photo'
      )
    ).toBe(false)
  })
})

describe('filterPaletteItems', () => {
  it('空 query 返回模式 + 动作全量，不返回照片项', () => {
    const items = buildPaletteItems(makeContext({ query: '山' }))
    const out = filterPaletteItems(items, '   ')
    expect(out).toHaveLength(12)
    expect(out.every((item) => item.group !== 'photo')).toBe(true)
  })

  it('标题子串匹配且大小写不敏感', () => {
    const items = buildPaletteItems(makeContext())
    expect(filterPaletteItems(items, '设置').map((item) => item.title)).toEqual([
      '打开设置',
      '自动备份设置'
    ])
    expect(filterPaletteItems(items, 'HELP').map((item) => item.id)).toEqual(['action-help'])
  })

  it('keywords 子串匹配（大小写不敏感）', () => {
    const items = buildPaletteItems(makeContext())
    expect(filterPaletteItems(items, 'CSV').map((item) => item.id)).toEqual(['action-export-csv'])
    expect(filterPaletteItems(items, 'SYNC').map((item) => item.id)).toEqual(['action-refresh'])
    expect(filterPaletteItems(items, 'GEAR').map((item) => item.id)).toEqual(['action-equipment'])
    expect(filterPaletteItems(items, 'backup').map((item) => item.id)).toEqual([
      'action-backup',
      'action-auto-backup'
    ])
  })

  it('保持 模式 → 动作 → 照片 的分组顺序', () => {
    const items = buildPaletteItems(makeContext({ query: '图库' }))
    const out = filterPaletteItems(items, '图库')
    expect(out.map((item) => item.group)).toEqual(['mode', 'action', 'action', 'action', 'photo'])
    expect(out[0].title).toBe('切到图库')
    expect(out[out.length - 1].title).toBe('在照片中搜索 “图库”')
  })

  it('无匹配返回空数组', () => {
    const items = buildPaletteItems(makeContext())
    expect(filterPaletteItems(items, '绝对不存在的词')).toEqual([])
  })
})

describe('palette localization', () => {
  it('builds English titles and keywords for en-US', () => {
    const items = buildPaletteItems(makeContext({ locale: 'en-US' }))
    expect(items).toHaveLength(12)
    expect(items.find((item) => item.id === 'mode-library')?.title).toBe(translate('en-US', 'shell.palette.item.modeLibrary')); expect(items.find((item) => item.id === 'action-settings')?.title).toBe(translate('en-US', 'shell.palette.item.settings'))
    expect(filterPaletteItems(items, 'CSV').map((item) => item.id)).toEqual(['action-export-csv']); expect(filterPaletteItems(items, 'gear').map((item) => item.id)).toEqual(['action-equipment'])
    expect(filterPaletteItems(items, 'backup').map((item) => item.id)).toEqual(['action-backup', 'action-auto-backup']); expect(filterPaletteItems(items, 'Gear').map((item) => item.id)).toEqual(['action-equipment'])
    expect(filterPaletteItems(items, translate('zh-CN', 'shell.sidebar.more.settings'))).toEqual([])
    const photo = buildPaletteItems(makeContext({ locale: 'en-US', query: 'sakura' })).find((item) => item.group === 'photo')
    expect(photo?.title).toBe(translate('en-US', 'shell.palette.item.photoSearch', { query: 'sakura' }))
  })

  it('resolves palette group label keys in both locales', () => {
    for (const key of Object.values(PALETTE_GROUP_LABEL_KEY)) {
      expect(translate('zh-CN', key)).not.toBe(translate('en-US', key)); expect(translate('en-US', key).trim().length).toBeGreaterThan(0)
    }
  })
})
