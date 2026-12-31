import type {
  CullProgress,
  CullReport,
  CullWorkspaceGroup,
  CullWorkspaceItem
} from '@shared/types'

export const CULL_EMPTY_TEXT = '导入照片并开始分析后，这里会出现挑片建议'

/** 导航：J 下一张（+1）/ K 上一张（-1），两端夹住不绕回 */
export function navigateIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return -1
  return Math.max(0, Math.min(length - 1, current + delta))
}

/** 进入挑片台默认定位：第一张有建议的照片；都没有建议则第一张 */
export function initialCullIndex(items: CullWorkspaceItem[]): number {
  if (items.length === 0) return -1
  const first = items.findIndex((item) => item.suggestions.length > 0)
  return first >= 0 ? first : 0
}

/** 当前照片所属分组（相似组 / 连拍组）；不在任何组返回 null */
export function groupOf(itemId: number, groups: CullWorkspaceGroup[]): CullWorkspaceGroup | null {
  return groups.find((group) => group.memberIds.includes(itemId)) ?? null
}

/** 对比布局：2 张 → 2-up；3–4 张 → 4-up；超过 4 张按组内顺序取前 4 */
export function compareLayout(group: CullWorkspaceGroup): { columns: 2 | 4; ids: number[] } {
  const ids = group.memberIds.slice(0, 4)
  return { columns: ids.length <= 2 ? 2 : 4, ids }
}

/** 建议角标文案（纯灰阶；实验开关关闭时不显示疑似模糊） */
export function suggestionBadges(
  item: CullWorkspaceItem,
  groups: CullWorkspaceGroup[],
  experimental: boolean
): string[] {
  const badges: string[] = []
  for (const suggestion of item.suggestions) {
    if (suggestion.kind === 'blur') {
      if (experimental) badges.push('疑似模糊')
      continue
    }
    const group =
      suggestion.groupId !== undefined
        ? groups.find((entry) => entry.id === suggestion.groupId)
        : groupOf(item.id, groups)
    if (!group) continue
    if (suggestion.suggested && group.keepItemId === item.id) {
      badges.push('建议保留')
      continue
    }
    badges.push(`${group.kind === 'similar' ? '相似组' : '连拍组'} · 共 ${group.memberIds.length} 张`)
  }
  return [...new Set(badges)]
}

export function reportHeadline(total: number): string {
  return `这 ${total} 张里：`
}

/** 报告卡条目：实验开关关闭时隐藏疑似模糊项 */
export function reportItems(report: CullReport, experimental: boolean): string[] {
  const items = [`相似 ${report.similar.groups} 组`, `建议保留 ${report.suggestedKeeps} 张`]
  if (experimental) items.push(`疑似模糊 ${report.blur.count} 张`)
  items.push(`连拍 ${report.burst.groups} 组`)
  return items
}

export function progressLabel(progress: CullProgress | null): string {
  if (!progress || progress.total <= 0) return '正在分析…'
  return `正在分析… ${progress.done}/${progress.total}`
}
