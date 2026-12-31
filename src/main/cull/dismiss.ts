import { getDb } from '../db'
import type { CullDismissKind } from '../../shared/types'

/** 推翻一条建议：幂等写入 cull_dismissals；重分析不会清掉这张表 */
export function dismissCull(input: { itemId: number; kind: CullDismissKind }): void {
  const itemId = Number(input?.itemId)
  const kind = input?.kind
  if (!Number.isInteger(itemId) || itemId <= 0) throw new Error('缺少照片 id')
  if (kind !== 'blur' && kind !== 'similar' && kind !== 'burst') {
    throw new Error('未知的推翻类型')
  }
  getDb()
    .prepare('INSERT OR IGNORE INTO cull_dismissals(item_id, kind, created_at) VALUES(?, ?, ?)')
    .run(itemId, kind, Date.now())
}
