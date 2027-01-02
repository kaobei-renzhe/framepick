import { describe, expect, it } from 'vitest'
import type { CullReport, CullWorkspaceGroup, CullWorkspaceItem } from '@shared/types'
import {
  compareLayout,
  groupOf,
  initialCullIndex,
  navigateIndex,
  progressLabel,
  reportHeadline,
  reportItems,
  suggestionBadges
} from './cullView'

const item = (id: number, suggestions: CullWorkspaceItem['suggestions'] = []): CullWorkspaceItem => ({
  id,
  name: `img-${id}.jpg`,
  rating: 0,
  flag: 0,
  suggestions
})

const similarGroup: CullWorkspaceGroup = {
  id: 1,
  kind: 'similar',
  keepItemId: 1,
  memberIds: [1, 2, 3, 4, 5]
}
const burstGroup: CullWorkspaceGroup = {
  id: 2,
  kind: 'burst',
  keepItemId: 2,
  memberIds: [2, 6]
}

describe('cullView 纯函数', () => {
  it('导航：J/K 前后移动并在两端夹住，空列表返回 -1', () => {
    expect(navigateIndex(0, 1, 3)).toBe(1)
    expect(navigateIndex(1, -1, 3)).toBe(0)
    expect(navigateIndex(0, -1, 3)).toBe(0)
    expect(navigateIndex(2, 1, 3)).toBe(2)
    expect(navigateIndex(0, 1, 0)).toBe(-1)
  })

  it('初始定位：优先第一张有建议的照片，否则第一张', () => {
    const items = [item(1), item(2, [{ kind: 'blur' }]), item(3)]
    expect(initialCullIndex(items)).toBe(1)
    expect(initialCullIndex([item(1), item(2)])).toBe(0)
    expect(initialCullIndex([])).toBe(-1)
  })

  it('当前组解析与对比布局：2-up / 4-up / 最多 4 张', () => {
    expect(groupOf(2, [similarGroup, burstGroup])?.id).toBe(1)
    expect(groupOf(6, [similarGroup, burstGroup])?.id).toBe(2)
    expect(groupOf(9, [similarGroup, burstGroup])).toBeNull()
    expect(compareLayout({ ...burstGroup, memberIds: [2, 6] })).toEqual({
      columns: 2,
      ids: [2, 6]
    })
    expect(compareLayout({ ...burstGroup, memberIds: [2, 6, 7] })).toEqual({
      columns: 4,
      ids: [2, 6, 7]
    })
    expect(compareLayout(similarGroup)).toEqual({ columns: 4, ids: [1, 2, 3, 4] })
  })

  it('建议角标文案：建议保留 / 相似组 / 连拍组 / 疑似模糊，实验关闭隐藏模糊', () => {
    const groups = [similarGroup, burstGroup]
    const keep = item(1, [{ kind: 'similar', groupId: 1, suggested: true }])
    expect(suggestionBadges(keep, groups, true)).toEqual(['建议保留'])
    const member = item(3, [{ kind: 'similar', groupId: 1, suggested: false }])
    expect(suggestionBadges(member, groups, true)).toEqual(['相似组 · 共 5 张'])
    const burst = item(6, [{ kind: 'burst', groupId: 2, suggested: false }])
    expect(suggestionBadges(burst, groups, true)).toEqual(['连拍组 · 共 2 张'])
    const blurAndMember = item(4, [
      { kind: 'similar', groupId: 1, suggested: false },
      { kind: 'blur' }
    ])
    expect(suggestionBadges(blurAndMember, groups, true)).toEqual([
      '相似组 · 共 5 张',
      '疑似模糊'
    ])
    expect(suggestionBadges(blurAndMember, groups, false)).toEqual(['相似组 · 共 5 张'])
    expect(suggestionBadges(item(9), groups, true)).toEqual([])
  })

  it('报告文案与进度文案：实验开关控制疑似模糊项', () => {
    const report: CullReport = {
      analyzedAt: 1,
      total: 500,
      similar: { groups: 12, items: 30 },
      burst: { groups: 4 },
      blur: { count: 7 },
      suggestedKeeps: 16
    }
    expect(reportHeadline(report.total)).toBe('这 500 张里：')
    expect(reportItems(report, true)).toEqual([
      '相似 12 组',
      '建议保留 16 张',
      '疑似模糊 7 张',
      '连拍 4 组'
    ])
    expect(reportItems(report, false)).toEqual(['相似 12 组', '建议保留 16 张', '连拍 4 组'])
    expect(progressLabel({ phase: 'quality', done: 120, total: 500 })).toBe('正在分析… 120/500')
    expect(progressLabel(null)).toBe('正在分析…')
  })
})

describe('cullView English', () => {
  it('returns English cull text when locale is en-US', () => {
    const groups = [similarGroup, burstGroup]
    expect(suggestionBadges(item(1, [{ kind: 'similar', groupId: 1, suggested: true }]), groups, true, 'en-US')).toEqual(['Suggested keep'])
    expect(suggestionBadges(item(3, [{ kind: 'similar', groupId: 1, suggested: false }]), groups, true, 'en-US')).toEqual(['Similar · 5 photo(s)'])
    expect(suggestionBadges(item(6, [{ kind: 'burst', groupId: 2, suggested: false }]), groups, true, 'en-US')).toEqual(['Burst · 2 photo(s)'])
    expect(suggestionBadges(item(4, [{ kind: 'blur' }]), [similarGroup], true, 'en-US')).toEqual(['Likely blurry'])
    expect(reportHeadline(24, 'en-US')).toBe('Out of 24:')
    const report: CullReport = { analyzedAt: 1, total: 24, similar: { groups: 1, items: 4 }, burst: { groups: 1 }, blur: { count: 1 }, suggestedKeeps: 2 }
    expect(reportItems(report, true, 'en-US')).toEqual(['Similar: 1 group(s)', 'Suggested keeps: 2', 'Likely blurry: 1', 'Burst: 1 group(s)'])
    expect(reportItems(report, false, 'en-US')).toEqual(['Similar: 1 group(s)', 'Suggested keeps: 2', 'Burst: 1 group(s)'])
    expect(progressLabel(null, 'en-US')).toBe('Analyzing…')
    expect(progressLabel({ phase: 'quality', done: 12, total: 24 }, 'en-US')).toBe('Analyzing… 12/24')
  })
})
