import { AbortError, type TaskContext, type TaskHandler } from '../protocol'

export interface SimilarityItem {
  id: number
  vec: number[] | Float32Array
}

export interface SimilarityCluster {
  ids: number[]
  scores?: number[]
}

/** 余弦相似度：空向量、零向量、维度不一致都返回 0（不误连边） */
export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i]
    const y = b[i]
    dot += x * y
    normA += x * x
    normB += y * y
  }
  if (normA === 0 || normB === 0) return 0
  const value = dot / Math.sqrt(normA * normB)
  return Math.max(-1, Math.min(1, value))
}

/**
 * union-find 聚类：两两余弦相似度 ≥ threshold 时连边（阈值由调用方传入，不写死）。
 * 空向量被忽略；维度不一致的向量之间不比较、不连边，各自成簇；
 * 返回按簇内最小 id 升序排列的簇列表，簇内 id 升序。
 */
export function clusterBySimilarity(items: SimilarityItem[], threshold: number): number[][] {
  const valid = items.filter((item) => item.vec.length > 0)
  const count = valid.length
  if (count === 0) return []

  const parent = Array.from({ length: count }, (_, index) => index)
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

  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const a = valid[i].vec
      const b = valid[j].vec
      if (a.length !== b.length) continue
      if (cosine(a, b) >= threshold) union(i, j)
    }
  }

  const groups = new Map<number, number[]>()
  for (let i = 0; i < count; i += 1) {
    const root = find(i)
    const list = groups.get(root) ?? []
    list.push(valid[i].id)
    groups.set(root, list)
  }
  return [...groups.values()]
    .map((ids) => ids.slice().sort((a, b) => a - b))
    .sort((a, b) => a[0] - b[0])
}

/** 任务返回形态（3-C 可按需拼 scores）：与纯函数同源，不重复计算 */
export function clusterSimilarity(items: SimilarityItem[], threshold: number): SimilarityCluster[] {
  return clusterBySimilarity(items, threshold).map((ids) => ({ ids }))
}

export const similarityTask: TaskHandler = async (raw, ctx: TaskContext): Promise<SimilarityCluster[]> => {
  const payload = raw as { items?: SimilarityItem[]; threshold?: number } | null
  if (!payload || !Array.isArray(payload.items)) throw new Error('缺少向量列表')
  if (typeof payload.threshold !== 'number' || !Number.isFinite(payload.threshold)) {
    throw new Error('缺少相似度阈值')
  }
  if (ctx.isCancelled()) throw new AbortError()
  const result = clusterSimilarity(payload.items, payload.threshold)
  ctx.reportProgress(1, 1)
  return result
}
