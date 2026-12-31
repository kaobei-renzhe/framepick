import { describe, expect, it } from 'vitest'
import {
  clusterBySimilarity,
  clusterSimilarity,
  cosine,
  similarityTask,
  type SimilarityItem
} from './similarity'

const item = (id: number, vec: number[]): SimilarityItem => ({ id, vec })

describe('余弦相似度', () => {
  it('同向 / 正交 / 反向 / 零向量', () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1, 6)
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0, 6)
    expect(cosine([1, 0], [-1, 0])).toBeCloseTo(-1, 6)
    expect(cosine([0, 0], [1, 0])).toBe(0)
    expect(cosine(new Float32Array([1, 1]), new Float32Array([1, 1]))).toBeCloseTo(1, 6)
  })

  it('空向量与维度不一致安全返回 0', () => {
    expect(cosine([], [])).toBe(0)
    expect(cosine([1, 2], [1, 2, 3])).toBe(0)
    expect(cosine([], [1])).toBe(0)
  })
})

describe('余弦阈值 union-find 聚类', () => {
  it('同向量成簇，不同向量各自成簇', () => {
    const clusters = clusterBySimilarity(
      [item(1, [1, 0]), item(2, [1, 0]), item(3, [0, 1])],
      0.92
    )
    expect(clusters).toEqual([[1, 2], [3]])
  })

  it('阈值由调用方决定：等于阈值时连边，高于阈值不连', () => {
    const items = [item(1, [1, 0]), item(2, [1, 0])]
    expect(clusterBySimilarity(items, 0.5)).toEqual([[1, 2]])
    expect(clusterBySimilarity(items, 1.01)).toEqual([[1], [2]])
  })

  it('并查集传递性：A~B、B~C 足以连成一簇', () => {
    const a = [1, 0]
    const b = [0.8, 0.6]
    const c = [0.28, 0.96]
    const clusters = clusterBySimilarity([item(1, a), item(2, b), item(3, c)], 0.75)
    expect(clusters).toEqual([[1, 2, 3]])
  })

  it('维度不一致不连边、空向量忽略、空输入返回空数组', () => {
    const clusters = clusterBySimilarity(
      [item(1, [1, 0]), item(2, [1, 0, 0]), item(3, []), item(4, [1, 0])],
      0.9
    )
    expect(clusters).toEqual([[1, 4], [2]])
    expect(clusterBySimilarity([], 0.9)).toEqual([])
    expect(clusterBySimilarity([item(1, []), item(2, [])], 0.9)).toEqual([])
  })

  it('输出确定性：簇按最小 id 升序，簇内 id 升序', () => {
    const clusters = clusterBySimilarity(
      [item(5, [1, 0]), item(2, [1, 0]), item(3, [0, 1])],
      0.9
    )
    expect(clusters).toEqual([[2, 5], [3]])
    expect(clusterSimilarity([item(5, [1, 0]), item(2, [1, 0])], 0.9)).toEqual([
      { ids: [2, 5] }
    ])
  })
})

describe('similarity 任务处理器', () => {
  it('校验参数并返回集群与进度', async () => {
    const ctx = { reportProgress: () => undefined, isCancelled: () => false }
    await expect(similarityTask({ items: [] }, ctx)).rejects.toThrow('缺少相似度阈值')
    await expect(similarityTask({ threshold: 0.9 }, ctx)).rejects.toThrow('缺少向量列表')

    const progress: Array<[number, number]> = []
    const result = await similarityTask(
      { items: [item(1, [1, 0]), item(2, [1, 0])], threshold: 0.9 },
      { reportProgress: (done, total) => progress.push([done, total]), isCancelled: () => false }
    )
    expect(result).toEqual([{ ids: [1, 2] }])
    expect(progress).toEqual([[1, 1]])
    await expect(
      similarityTask(
        { items: [item(1, [1, 0])], threshold: 0.9 },
        { reportProgress: () => undefined, isCancelled: () => true }
      )
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})
