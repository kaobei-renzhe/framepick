import type {
  CullProgress,
  CullReport,
  CullWorkspaceGroup,
  CullWorkspaceItem
} from '@shared/types'
import { translate, type Locale } from '@shared/i18n'
import { getLocale } from '../../lib/i18n'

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
  experimental: boolean,
  locale: Locale = getLocale()
): string[] {
  const badges: string[] = []
  for (const suggestion of item.suggestions) {
    if (suggestion.kind === 'blur') {
      if (experimental) badges.push(translate(locale, 'flow.cull.badge.blur'))
      continue
    }
    const group =
      suggestion.groupId !== undefined
        ? groups.find((entry) => entry.id === suggestion.groupId)
        : groupOf(item.id, groups)
    if (!group) continue
    if (suggestion.suggested && group.keepItemId === item.id) {
      badges.push(translate(locale, 'flow.cull.badge.keep'))
      continue
    }
    badges.push(
      translate(
        locale,
        group.kind === 'similar' ? 'flow.cull.badge.similarGroup' : 'flow.cull.badge.burstGroup',
        { count: group.memberIds.length }
      )
    )
  }
  return [...new Set(badges)]
}

export function reportHeadline(total: number, locale: Locale = getLocale()): string {
  return translate(locale, 'flow.cull.report.headline', { total })
}

/** 报告卡条目：实验开关关闭时隐藏疑似模糊项 */
export function reportItems(
  report: CullReport,
  experimental: boolean,
  locale: Locale = getLocale()
): string[] {
  const items = [
    translate(locale, 'flow.cull.report.similar', { count: report.similar.groups }),
    translate(locale, 'flow.cull.report.keep', { count: report.suggestedKeeps })
  ]
  if (experimental) items.push(translate(locale, 'flow.cull.report.blur', { count: report.blur.count }))
  items.push(translate(locale, 'flow.cull.report.burst', { count: report.burst.groups }))
  return items
}

export function progressLabel(progress: CullProgress | null, locale: Locale = getLocale()): string {
  if (!progress || progress.total <= 0) return translate(locale, 'flow.cull.progress.analyzing')
  return translate(locale, 'flow.cull.progress.analyzingCount', {
    done: progress.done,
    total: progress.total
  })
}
