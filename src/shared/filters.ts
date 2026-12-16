import type { FilterState } from './types'

/** 默认筛选（按最新导入排序，无其他条件） */
export const RESET_FILTER: FilterState = { sort: 'added' }

/** 是否处于筛选状态（sort 不算筛选；空数组/空对象视为未筛选） */
export function hasActiveFilter(filter: FilterState): boolean {
  return (
    Boolean(filter.query) ||
    Boolean(filter.folderId) ||
    Boolean(filter.dir) ||
    filter.dateFrom !== undefined ||
    filter.dateTo !== undefined ||
    Boolean(filter.camera) ||
    Boolean(filter.lens) ||
    Boolean(filter.errors) ||
    Boolean(filter.missing) ||
    Boolean(filter.trashed) ||
    Boolean(filter.pickAction) ||
    (filter.tagIds?.length ?? 0) > 0 ||
    Object.values(filter.facets ?? {}).some((list) => (list?.length ?? 0) > 0) ||
    Boolean(filter.colorFamily) ||
    Boolean(filter.orientation) ||
    (filter.flag ?? 0) !== 0 ||
    (filter.minRating ?? 0) > 0 ||
    (filter.minAiScore ?? 0) > 0 ||
    Boolean(filter.unscored) ||
    (filter.onlyIds?.length ?? 0) > 0
  )
}

/** 折叠筛选区后展示「还有几个条件在生效」的计数 */
export function activeFilterCount(filter: FilterState): number {
  const facetCount = Object.values(filter.facets ?? {}).reduce((sum, list) => sum + list.length, 0)
  return [
    filter.query,
    filter.folderId,
    filter.dir,
    filter.dateFrom !== undefined || filter.dateTo !== undefined,
    filter.camera,
    filter.lens,
    filter.errors,
    filter.colorFamily,
    filter.orientation,
    filter.flag,
    filter.missing,
    (filter.minRating ?? 0) > 0,
    (filter.minAiScore ?? 0) > 0,
    filter.unscored,
    filter.pickAction,
    (filter.onlyIds?.length ?? 0) > 0,
    (filter.tagIds?.length ?? 0) > 0,
    facetCount > 0
  ].filter(Boolean).length
}

/** 清空筛选条件但保留当前排序 */
export function clearFilter(filter: FilterState): FilterState {
  return { sort: filter.sort ?? 'added' }
}

/** 列表滚动重置用的筛选签名：标签/维度已排序，保证同一筛选得到同一签名 */
export function filterSignature(filter: FilterState): string {
  const facets = Object.entries(filter.facets ?? {})
    .map(([key, list]) => [key, [...list].sort((a, b) => a - b)] as const)
    .sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify({
    sort: filter.sort ?? '',
    query: filter.query ?? '',
    folderId: filter.folderId ?? '',
    dir: filter.dir ?? '',
    dateFrom: filter.dateFrom ?? '',
    dateTo: filter.dateTo ?? '',
    camera: filter.camera ?? '',
    lens: filter.lens ?? '',
    errors: Boolean(filter.errors),
    tagIds: [...(filter.tagIds ?? [])].sort((a, b) => a - b),
    colorFamily: filter.colorFamily ?? '',
    orientation: filter.orientation ?? '',
    minRating: filter.minRating ?? 0,
    flag: filter.flag ?? 0,
    missing: Boolean(filter.missing),
    trashed: Boolean(filter.trashed),
    onlyIds: filter.onlyIds ?? [],
    pickAction: filter.pickAction ?? '',
    pickSessionId: filter.pickSessionId ?? '',
    minAiScore: filter.minAiScore ?? 0,
    unscored: Boolean(filter.unscored),
    facets
  })
}
