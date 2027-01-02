import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'
import type { ShellMode } from '../shell/useShellMode'

export type PaletteGroup = 'mode' | 'action' | 'photo'

export interface PaletteItem {
  id: string
  group: PaletteGroup
  title: string
  keywords?: string[]
  shortcut?: string
  run: () => void
  disabled?: boolean
}

export interface PaletteContext {
  /** 平台修饰键文案：mac 为 ⌘，其余为 Ctrl */
  mod: string
  /** 缺省取 getLocale()（既有中文用例 0 diff；CommandPalette 显式传当前 locale） */
  locale?: Locale
  query?: string
  setMode: (mode: ShellMode) => void
  openSettings?: () => void
  openImport?: () => void
  refreshLibrary?: () => void
  switchLibrary?: () => void
  backupLibrary?: () => void
  exportCsv?: () => void
  openAutoBackup?: () => void
  openEquipment?: () => void
  openHelp?: () => void
  searchPhotos?: (query: string) => void
}

export type PaletteBaseContext = Omit<PaletteContext, 'query'>

export const PALETTE_GROUP_LABEL_KEY: Record<PaletteGroup, MessageKey> = {
  mode: 'shell.palette.group.mode',
  action: 'shell.palette.group.action',
  photo: 'shell.palette.group.photo'
}

const keywordsOf = (locale: Locale, key: MessageKey): string[] => translate(locale, key).split(',')

function modKey(mod: string, key: string): string {
  return mod === '⌘' ? `⌘${key}` : `${mod}+${key}`
}

/** 按 ctx 生成可用条目：缺回调的动作不生成，避免出现点了没反应的假条目 */
export function buildPaletteItems(ctx: PaletteContext): PaletteItem[] {
  const locale = ctx.locale ?? getLocale()
  const items: PaletteItem[] = [
    {
      id: 'mode-library',
      group: 'mode',
      title: translate(locale, 'shell.palette.item.modeLibrary'),
      keywords: keywordsOf(locale, 'shell.palette.kw.modeLibrary'),
      shortcut: modKey(ctx.mod, '1'),
      run: () => ctx.setMode('library')
    },
    {
      id: 'mode-cull',
      group: 'mode',
      title: translate(locale, 'shell.palette.item.modeCull'),
      keywords: keywordsOf(locale, 'shell.palette.kw.modeCull'),
      shortcut: modKey(ctx.mod, '2'),
      run: () => ctx.setMode('cull')
    },
    {
      id: 'mode-deliver',
      group: 'mode',
      title: translate(locale, 'shell.palette.item.modeDeliver'),
      keywords: keywordsOf(locale, 'shell.palette.kw.modeDeliver'),
      shortcut: modKey(ctx.mod, '3'),
      run: () => ctx.setMode('deliver')
    }
  ]

  const actions: Array<{
    id: string
    titleKey: MessageKey
    keywordsKey: MessageKey
    shortcut?: string
    run: (() => void) | undefined
  }> = [
    {
      id: 'action-settings',
      titleKey: 'shell.palette.item.settings',
      keywordsKey: 'shell.palette.kw.settings',
      shortcut: modKey(ctx.mod, ','),
      run: ctx.openSettings
    },
    {
      id: 'action-import',
      titleKey: 'shell.palette.item.import',
      keywordsKey: 'shell.palette.kw.import',
      run: ctx.openImport
    },
    {
      id: 'action-refresh',
      titleKey: 'shell.palette.item.refresh',
      keywordsKey: 'shell.palette.kw.refresh',
      run: ctx.refreshLibrary
    },
    {
      id: 'action-switch-library',
      titleKey: 'shell.palette.item.switchLibrary',
      keywordsKey: 'shell.palette.kw.switchLibrary',
      run: ctx.switchLibrary
    },
    {
      id: 'action-backup',
      titleKey: 'shell.palette.item.backup',
      keywordsKey: 'shell.palette.kw.backup',
      run: ctx.backupLibrary
    },
    {
      id: 'action-export-csv',
      titleKey: 'shell.palette.item.exportCsv',
      keywordsKey: 'shell.palette.kw.exportCsv',
      run: ctx.exportCsv
    },
    {
      id: 'action-auto-backup',
      titleKey: 'shell.palette.item.autoBackup',
      keywordsKey: 'shell.palette.kw.autoBackup',
      run: ctx.openAutoBackup
    },
    {
      id: 'action-equipment',
      titleKey: 'shell.palette.item.equipment',
      keywordsKey: 'shell.palette.kw.equipment',
      run: ctx.openEquipment
    },
    {
      id: 'action-help',
      titleKey: 'shell.palette.item.help',
      keywordsKey: 'shell.palette.kw.help',
      run: ctx.openHelp
    }
  ]
  for (const action of actions) {
    if (!action.run) continue
    const run = action.run
    items.push({
      id: action.id,
      group: 'action',
      title: translate(locale, action.titleKey),
      keywords: keywordsOf(locale, action.keywordsKey),
      ...(action.shortcut ? { shortcut: action.shortcut } : {}),
      run
    })
  }

  const query = (ctx.query ?? '').trim()
  if (query && ctx.searchPhotos) {
    const search = ctx.searchPhotos
    items.push({
      id: 'photo-search',
      group: 'photo',
      title: translate(locale, 'shell.palette.item.photoSearch', { query }),
      keywords: [query],
      run: () => search(query)
    })
  }
  return items
}

/** 标题 / keywords 子串匹配（大小写不敏感）；空查询只留模式+动作，保持原分组顺序 */
export function filterPaletteItems(items: PaletteItem[], query: string): PaletteItem[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return items.filter((item) => item.group !== 'photo')
  return items.filter((item) => {
    // 照片条目本身就是当前查询的搜索动作，有输入就必须可见
    if (item.group === 'photo') return true
    if (item.title.toLowerCase().includes(needle)) return true
    return (item.keywords ?? []).some((keyword) => keyword.toLowerCase().includes(needle))
  })
}
