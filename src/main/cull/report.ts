import { getDb } from '../db'
import {
  summarizeCull,
  type CullGroupDraft
} from './logic'
import type {
  CullDismissKind,
  CullReport,
  CullSuggestion,
  CullWorkspace,
  CullWorkspaceGroup
} from '../../shared/types'

export interface CullResultGroup {
  kind: 'similar' | 'burst'
  keepItemId: number | null
  memberIds: number[]
}

export interface CullResultData {
  analyzedAt: number
  total: number
  groups: CullResultGroup[]
  blur: Array<{ itemId: number; score: number }>
}

/** 一次性事务替换分析结果：清空旧结果→写新结果→更新 meta；cull_dismissals 保持不动 */
export function replaceCullResults(data: CullResultData): void {
  const db = getDb()
  const run = db.transaction(() => {
    db.exec('DELETE FROM cull_group_items; DELETE FROM cull_groups; DELETE FROM cull_item_flags;')
    const insertGroup = db.prepare(
      'INSERT INTO cull_groups(kind, keep_item_id, created_at) VALUES(?, ?, ?)'
    )
    const insertItem = db.prepare(
      'INSERT OR REPLACE INTO cull_group_items(group_id, item_id, score, suggested) VALUES(?, ?, ?, ?)'
    )
    const insertFlag = db.prepare(
      'INSERT OR REPLACE INTO cull_item_flags(item_id, kind, score, created_at) VALUES(?, ?, ?, ?)'
    )
    const setMeta = db.prepare(
      'INSERT INTO cull_meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    for (const group of data.groups) {
      const info = insertGroup.run(group.kind, group.keepItemId, data.analyzedAt)
      const groupId = Number(info.lastInsertRowid)
      for (const itemId of group.memberIds) {
        insertItem.run(groupId, itemId, null, itemId === group.keepItemId ? 1 : 0)
      }
    }
    for (const flag of data.blur) {
      insertFlag.run(flag.itemId, 'blur', flag.score, data.analyzedAt)
    }
    setMeta.run('lastAnalyzedAt', String(data.analyzedAt))
    setMeta.run('total', String(data.total))
  })
  run()
}

function readMeta(): Map<string, string> {
  const rows = getDb().prepare('SELECT key, value FROM cull_meta').all() as Array<{
    key: string
    value: string | null
  }>
  const meta = new Map<string, string>()
  for (const row of rows) if (row.value !== null) meta.set(row.key, row.value)
  return meta
}

function loadDismissals(): Set<string> {
  const rows = getDb().prepare('SELECT item_id, kind FROM cull_dismissals').all() as Array<{
    item_id: number
    kind: string
  }>
  return new Set(rows.map((row) => `${row.item_id}:${row.kind}`))
}

/**
 * 读取结果并按 dismissals 过滤：被推翻的项从该 kind 的建议里整体剔除；
 * 组内剩余成员 <2 时整组不再出现；keep 被推翻或不在组里时 keepItemId 置空。
 */
function loadFilteredGroups(): {
  dismissed: Set<string>
  groups: Array<CullGroupDraft & { id: number; kind: 'similar' | 'burst' }>
  blur: Array<{ itemId: number; score: number }>
} {
  const db = getDb()
  const dismissed = loadDismissals()
  const groupRows = db
    .prepare('SELECT id, kind, keep_item_id FROM cull_groups ORDER BY id')
    .all() as Array<{ id: number; kind: string; keep_item_id: number | null }>
  const memberRows = db
    .prepare('SELECT group_id, item_id FROM cull_group_items ORDER BY group_id, item_id')
    .all() as Array<{ group_id: number; item_id: number }>
  const members = new Map<number, number[]>()
  for (const row of memberRows) {
    const list = members.get(row.group_id) ?? []
    list.push(row.item_id)
    members.set(row.group_id, list)
  }
  const groups: Array<CullGroupDraft & { id: number; kind: 'similar' | 'burst' }> = []
  for (const row of groupRows) {
    if (row.kind !== 'similar' && row.kind !== 'burst') continue
    const kind: 'similar' | 'burst' = row.kind
    const memberIds = (members.get(row.id) ?? []).filter(
      (id) => !dismissed.has(`${id}:${kind}`)
    )
    if (memberIds.length < 2) continue
    const keepItemId =
      row.keep_item_id !== null &&
      memberIds.includes(row.keep_item_id) &&
      !dismissed.has(`${row.keep_item_id}:${kind}`)
        ? row.keep_item_id
        : null
    groups.push({ id: row.id, kind, keepItemId, memberIds })
  }
  const flagRows = db
    .prepare("SELECT item_id, score FROM cull_item_flags WHERE kind = 'blur' ORDER BY item_id")
    .all() as Array<{ item_id: number; score: number }>
  const blur = flagRows
    .filter((row) => !dismissed.has(`${row.item_id}:blur`))
    .map((row) => ({ itemId: row.item_id, score: row.score }))
  return { dismissed, groups, blur }
}

export function getCullReport(): CullReport {
  const meta = readMeta()
  const analyzedAt = Number(meta.get('lastAnalyzedAt')) || null
  if (analyzedAt === null) {
    return summarizeCull({ analyzedAt: null, total: 0, groups: [], blurCount: 0 })
  }
  const { groups, blur } = loadFilteredGroups()
  return summarizeCull({
    analyzedAt,
    total: Number(meta.get('total')) || 0,
    groups,
    blurCount: blur.length
  })
}

export function getCullWorkspace(): CullWorkspace {
  const db = getDb()
  const { groups, blur } = loadFilteredGroups()
  const rows = db
    .prepare(
      'SELECT id, name, rating, flag FROM items WHERE trashed = 0 AND error IS NULL ORDER BY id'
    )
    .all() as Array<{ id: number; name: string; rating: number; flag: number }>
  const suggestionMap = new Map<number, CullSuggestion[]>()
  const pushSuggestion = (itemId: number, suggestion: CullSuggestion): void => {
    const list = suggestionMap.get(itemId) ?? []
    list.push(suggestion)
    suggestionMap.set(itemId, list)
  }
  for (const group of groups) {
    for (const itemId of group.memberIds) {
      pushSuggestion(itemId, {
        kind: group.kind,
        groupId: group.id,
        suggested: group.keepItemId === itemId
      })
    }
  }
  for (const flag of blur) pushSuggestion(flag.itemId, { kind: 'blur' })
  const items = rows.map((row) => ({
    id: row.id,
    name: row.name,
    rating: row.rating,
    flag: row.flag,
    suggestions: suggestionMap.get(row.id) ?? []
  }))
  const workspaceGroups: CullWorkspaceGroup[] = groups.map((group) => ({
    id: group.id,
    kind: group.kind,
    keepItemId: group.keepItemId,
    memberIds: group.memberIds.slice()
  }))
  return { items, groups: workspaceGroups }
}

export type { CullDismissKind }
