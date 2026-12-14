import { describe, expect, it } from 'vitest'
import { activeFilterCount, clearFilter, filterSignature, hasActiveFilter } from './filters'

describe('filters 共享判定', () => {
  it('只有排序时不算有筛选', () => {
    expect(hasActiveFilter({ sort: 'added' })).toBe(false)
    expect(hasActiveFilter({ sort: 'rating', tagIds: [], facets: { face: [] }, onlyIds: [] })).toBe(
      false
    )
    expect(activeFilterCount({ sort: 'added' })).toBe(0)
  })

  it('任一筛选条件生效即视为有筛选', () => {
    expect(hasActiveFilter({ query: '海边' })).toBe(true)
    expect(hasActiveFilter({ folderId: 3 })).toBe(true)
    expect(hasActiveFilter({ tagIds: [1] })).toBe(true)
    expect(hasActiveFilter({ facets: { face: [2] } })).toBe(true)
    expect(hasActiveFilter({ trashed: true })).toBe(true)
    expect(hasActiveFilter({ onlyIds: [9] })).toBe(true)
    expect(hasActiveFilter({ minAiScore: 80 })).toBe(true)
    expect(hasActiveFilter({ unscored: true })).toBe(true)
  })

  it('activeFilterCount 按条件项计数', () => {
    expect(activeFilterCount({ query: 'a', tagIds: [1, 2], facets: { face: [3, 4] } })).toBe(3)
    expect(activeFilterCount({ minRating: 3, flag: -1, errors: true })).toBe(3)
  })

  it('clearFilter 清空条件并保留排序', () => {
    const cleared = clearFilter({ sort: 'mtime', query: 'x', tagIds: [1], errors: true })
    expect(cleared).toEqual({ sort: 'mtime' })
    expect(clearFilter({}).sort).toBe('added')
  })

  it('filterSignature 对标签与维度顺序不敏感', () => {
    expect(filterSignature({ tagIds: [2, 1], facets: { face: [4, 3] } })).toBe(
      filterSignature({ tagIds: [1, 2], facets: { face: [3, 4] } })
    )
    expect(filterSignature({ query: 'a' })).not.toBe(filterSignature({ query: 'b' }))
  })
})
