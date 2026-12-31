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

export const PALETTE_GROUP_LABEL: Record<PaletteGroup, string> = {
  mode: '模式',
  action: '动作',
  photo: '照片'
}

function modKey(mod: string, key: string): string {
  return mod === '⌘' ? `⌘${key}` : `${mod}+${key}`
}

/** 按 ctx 生成可用条目：缺回调的动作不生成，避免出现点了没反应的假条目 */
export function buildPaletteItems(ctx: PaletteContext): PaletteItem[] {
  const items: PaletteItem[] = [
    {
      id: 'mode-library',
      group: 'mode',
      title: '切到图库',
      keywords: ['图库', 'library', 'gallery', '模式'],
      shortcut: modKey(ctx.mod, '1'),
      run: () => ctx.setMode('library')
    },
    {
      id: 'mode-cull',
      group: 'mode',
      title: '切到挑片台',
      keywords: ['挑片台', '挑片', 'cull', '模式'],
      shortcut: modKey(ctx.mod, '2'),
      run: () => ctx.setMode('cull')
    },
    {
      id: 'mode-deliver',
      group: 'mode',
      title: '切到交付',
      keywords: ['交付', '选片', 'deliver', '模式'],
      shortcut: modKey(ctx.mod, '3'),
      run: () => ctx.setMode('deliver')
    }
  ]

  const actions: Array<{
    id: string
    title: string
    keywords: string[]
    shortcut?: string
    run: (() => void) | undefined
  }> = [
    {
      id: 'action-settings',
      title: '打开设置',
      keywords: ['设置', '偏好', 'settings', '选项'],
      shortcut: modKey(ctx.mod, ','),
      run: ctx.openSettings
    },
    {
      id: 'action-import',
      title: '导入照片…',
      keywords: ['导入', '拖入', 'import'],
      run: ctx.openImport
    },
    {
      id: 'action-refresh',
      title: '刷新图库',
      keywords: ['刷新', '同步', 'scan', 'sync', 'refresh'],
      run: ctx.refreshLibrary
    },
    {
      id: 'action-switch-library',
      title: '切换图库…',
      keywords: ['切换图库', '打开图库', '图库列表', 'library', 'switch'],
      run: ctx.switchLibrary
    },
    {
      id: 'action-backup',
      title: '备份图库',
      keywords: ['备份', 'backup'],
      run: ctx.backupLibrary
    },
    {
      id: 'action-export-csv',
      title: '导出素材清单',
      keywords: ['导出', '素材清单', 'csv', 'export'],
      run: ctx.exportCsv
    },
    {
      id: 'action-auto-backup',
      title: '自动备份设置',
      keywords: ['自动备份', '备份设置', 'auto backup'],
      run: ctx.openAutoBackup
    },
    {
      id: 'action-equipment',
      title: '设备与搭配',
      keywords: ['设备', '器材', '搭配', 'gear', 'equipment'],
      run: ctx.openEquipment
    },
    {
      id: 'action-help',
      title: '打开帮助',
      keywords: ['帮助', '使用说明', '快捷键', 'help'],
      run: ctx.openHelp
    }
  ]
  for (const action of actions) {
    if (!action.run) continue
    const run = action.run
    items.push({
      id: action.id,
      group: 'action',
      title: action.title,
      keywords: action.keywords,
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
      title: `在照片中搜索 “${query}”`,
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
