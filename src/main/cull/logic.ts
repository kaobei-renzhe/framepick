import type { CullReport } from '../../shared/types'

/** 相似分组阈值：CLIP 余弦相似度 ≥ 0.92 视为一组（3-C MVP 常量，不做设置项） */
export const CULL_SIMILARITY_THRESHOLD = 0.92
/** 疑似模糊阈值（0–100）：低于 15 才判疑似模糊；保守取值，宁可漏报不误杀 */
export const CULL_BLUR_THRESHOLD = 15

export interface CullGroupDraft {
  kind: 'similar' | 'burst'
  keepItemId: number | null
  memberIds: number[]
}

/**
 * 组内建议保留 1 张：清晰度 score 最高 → 有 ai_score 者高（-1 视为无）→ 较小 id。
 * 纯函数，保证同样输入每次选出同一张。
 */
export function pickKeepId(
  ids: number[],
  quality: ReadonlyMap<number, number>,
  aiScore: ReadonlyMap<number, number>
): number {
  if (ids.length === 0) return -1
  const sorted = ids.slice().sort((a, b) => {
    const qa = quality.get(a) ?? -1
    const qb = quality.get(b) ?? -1
    if (qa !== qb) return qb - qa
    const aa = aiScore.get(a) ?? -1
    const ab = aiScore.get(b) ?? -1
    if (aa !== ab) return ab - aa
    return a - b
  })
  return sorted[0]
}

/** 合并有交集的簇（并查集）：输出确定性的升序簇列表，包含单元素簇由调用方再过滤 */
export function mergeClusters(clusters: number[][]): number[][] {
  const unique = new Set<number>()
  for (const cluster of clusters) for (const id of cluster) unique.add(id)
  const ids = [...unique].sort((a, b) => a - b)
  if (ids.length === 0) return []
  const indexOf = new Map(ids.map((id, index) => [id, index]))
  const parent = ids.map((_, index) => index)
  const find = (x: number): number => {
    let root = x
    while (parent[root] !== root) root = parent[root]
    let cursor = x
    while (parent[cursor] !== cursor) {
      const next = parent[cursor]
      parent[cursor] = root
      cursor = next
    }
    return root
  }
  const union = (a: number, b: number): void => {
    const rootA = find(a)
    const rootB = find(b)
    if (rootA !== rootB) parent[rootB] = rootA
  }
  for (const cluster of clusters) {
    if (cluster.length < 2) continue
    const first = indexOf.get(cluster[0])
    if (first === undefined) continue
    for (let i = 1; i < cluster.length; i += 1) {
      const next = indexOf.get(cluster[i])
      if (next !== undefined) union(first, next)
    }
  }
  const groups = new Map<number, number[]>()
  for (const id of ids) {
    const root = find(indexOf.get(id) as number)
    const list = groups.get(root) ?? []
    list.push(id)
    groups.set(root, list)
  }
  return [...groups.values()].sort((a, b) => a[0] - b[0])
}

/** 相似组：CLIP 聚类 + 查重指纹组（并集）→ 过滤候选集后只留 ≥2 成员的组 */
export function buildSimilarGroupIds(
  clipClusters: number[][],
  fingerprintGroups: number[][],
  validIds: Iterable<number>
): number[][] {
  const valid = new Set(validIds)
  const filtered = (groups: number[][]): number[][] =>
    groups
      .map((group) => group.filter((id) => valid.has(id)))
      .filter((group) => group.length > 0)
  return mergeClusters([...filtered(clipClusters), ...filtered(fingerprintGroups)])
    .map((group) => group.slice().sort((a, b) => a - b))
    .filter((group) => group.length >= 2)
}

/** 连拍组：burst_key 非空且同 key ≥2 张 */
export function buildBurstGroupIds(items: Array<{ id: number; burstKey: string | null }>): number[][] {
  const byKey = new Map<string, number[]>()
  for (const item of items) {
    if (!item.burstKey) continue
    const list = byKey.get(item.burstKey) ?? []
    list.push(item.id)
    byKey.set(item.burstKey, list)
  }
  return [...byKey.values()]
    .filter((ids) => ids.length >= 2)
    .map((ids) => ids.slice().sort((a, b) => a - b))
    .sort((a, b) => a[0] - b[0])
}

/** 疑似模糊：清晰度分数低于保守阈值；没有分数（未算出）不判 */
export function selectBlurFlags(
  quality: ReadonlyMap<number, number>,
  threshold = CULL_BLUR_THRESHOLD
): Array<{ itemId: number; score: number }> {
  const flags: Array<{ itemId: number; score: number }> = []
  for (const [itemId, score] of quality) {
    if (!Number.isFinite(score)) continue
    if (score < threshold) flags.push({ itemId, score })
  }
  return flags.sort((a, b) => a.itemId - b.itemId)
}

/** 报告汇总：输入已按 dismissal 过滤后的组与模糊标记数，输出与工作台一致的计数 */
export function summarizeCull(input: {
  analyzedAt: number | null
  total: number
  groups: CullGroupDraft[]
  blurCount: number
}): CullReport {
  if (input.analyzedAt === null) {
    return {
      analyzedAt: null,
      total: 0,
      similar: { groups: 0, items: 0 },
      burst: { groups: 0 },
      blur: { count: 0 },
      suggestedKeeps: 0
    }
  }
  const similar = input.groups.filter((group) => group.kind === 'similar')
  const burst = input.groups.filter((group) => group.kind === 'burst')
  const similarItems = new Set<number>()
  for (const group of similar) for (const id of group.memberIds) similarItems.add(id)
  const keeps = new Set<number>()
  for (const group of input.groups) {
    if (group.keepItemId !== null) keeps.add(group.keepItemId)
  }
  return {
    analyzedAt: input.analyzedAt,
    total: input.total,
    similar: { groups: similar.length, items: similarItems.size },
    burst: { groups: burst.length },
    blur: { count: input.blurCount },
    suggestedKeeps: keeps.size
  }
}
