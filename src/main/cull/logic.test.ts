import { describe, expect, it } from 'vitest'
import {
  CULL_BLUR_THRESHOLD,
  buildBurstGroupIds,
  buildSimilarGroupIds,
  mergeClusters,
  pickKeepId,
  selectBlurFlags,
  summarizeCull
} from './logic'

describe('挑片分析纯逻辑', () => {
  it('pickKeepId：清晰度最高优先，其次有 ai_score 者，再取较小 id', () => {
    const quality = new Map([
      [1, 50],
      [2, 80],
      [3, 80],
      [4, 80]
    ])
    const aiScore = new Map([
      [1, 99],
      [2, -1],
      [3, 60],
      [4, 60]
    ])
    expect(pickKeepId([1, 2, 3, 4], quality, aiScore)).toBe(3)
    expect(pickKeepId([3, 4], new Map([[3, 50], [4, 50]]), new Map())).toBe(3)
    expect(pickKeepId([5, 2], new Map(), new Map([[5, 10], [2, -1]]))).toBe(5)
    expect(pickKeepId([], quality, aiScore)).toBe(-1)
  })

  it('mergeClusters：有交集的簇合并、去重且输出确定', () => {
    expect(mergeClusters([[3, 2], [2, 1], [5], [5, 4]])).toEqual([[1, 2, 3], [4, 5]])
    expect(mergeClusters([[7, 8], [1, 2]])).toEqual([[1, 2], [7, 8]])
    expect(mergeClusters([])).toEqual([])
  })

  it('buildSimilarGroupIds：CLIP 簇 + 指纹组合并，过滤非候选与单张', () => {
    const groups = buildSimilarGroupIds(
      [[1, 2], [8], [5, 6]],
      [[2, 3], [6, 7], [9, 10]],
      [1, 2, 3, 5, 6, 7, 8]
    )
    expect(groups).toEqual([[1, 2, 3], [5, 6, 7]])
  })

  it('buildBurstGroupIds：同 burst_key 且 ≥2 成组，忽略空 key 与单张', () => {
    const groups = buildBurstGroupIds([
      { id: 4, burstKey: 'b' },
      { id: 2, burstKey: 'a' },
      { id: 1, burstKey: null },
      { id: 3, burstKey: 'a' },
      { id: 5, burstKey: 'a' },
      { id: 6, burstKey: 'single' }
    ])
    expect(groups).toEqual([[2, 3, 5]])
  })

  it('selectBlurFlags：低于保守阈值才产出，等于阈值/NaN 不计', () => {
    const quality = new Map([
      [1, 5],
      [2, 14.9],
      [3, CULL_BLUR_THRESHOLD],
      [4, 80],
      [5, Number.NaN]
    ])
    expect(selectBlurFlags(quality)).toEqual([
      { itemId: 1, score: 5 },
      { itemId: 2, score: 14.9 }
    ])
    expect(selectBlurFlags(quality, 10)).toEqual([{ itemId: 1, score: 5 }])
  })

  it('summarizeCull：聚合计数、建议保留去重，无分析时全 0', () => {
    const groups = [
      { kind: 'similar' as const, keepItemId: 1, memberIds: [1, 2, 3] },
      { kind: 'similar' as const, keepItemId: 4, memberIds: [4, 5] },
      { kind: 'burst' as const, keepItemId: 1, memberIds: [1, 2] }
    ]
    expect(summarizeCull({ analyzedAt: 100, total: 10, groups, blurCount: 2 })).toEqual({
      analyzedAt: 100,
      total: 10,
      similar: { groups: 2, items: 5 },
      burst: { groups: 1 },
      blur: { count: 2 },
      suggestedKeeps: 2
    })
    expect(summarizeCull({ analyzedAt: null, total: 10, groups, blurCount: 2 })).toEqual({
      analyzedAt: null,
      total: 0,
      similar: { groups: 0, items: 0 },
      burst: { groups: 0 },
      blur: { count: 0 },
      suggestedKeeps: 0
    })
  })
})
