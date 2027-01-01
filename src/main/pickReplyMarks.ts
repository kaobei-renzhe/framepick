import type Database from 'better-sqlite3'
import type { PickFixQueueSummary, PickReplyPreview } from '../shared/types'
import { recordPickReply } from './metrics/store'

export type ReplyMarkAction = 'keep' | 'fix' | 'reject'
export type ReplyMarkSource = 'slot' | 'paired'

export interface ReplyMarksActions {
  keep: number[]
  fix: number[]
  reject: number[]
}

export interface PlannedMark {
  itemId: number
  action: ReplyMarkAction
  source: ReplyMarkSource
}

export interface ReplyMarksPlan {
  marks: PlannedMark[]
  paired: number
  fixQueue: PickFixQueueSummary
}

const PRIORITY: Record<ReplyMarkAction, number> = { keep: 1, reject: 2, fix: 3 }

export interface ArbitratedReply {
  keep: number[]
  fix: number[]
  reject: number[]
  unmatched: number[]
}

/** 仲裁 fix > reject > keep；rejectRest 补其余；unmatched = 三类原始收集里越界的编号 */
export function arbitrateReply(valid: Set<number>, preview: PickReplyPreview): ArbitratedReply {
  const unique = (list: number[] | undefined): number[] =>
    [...new Set((list ?? []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b)
  const rawKeep = unique(preview.keep)
  const rawFix = unique(preview.fix)
  const rawReject = unique(preview.reject)
  const fix = rawFix.filter((seq) => valid.has(seq))
  const fixSet = new Set(fix)
  const reject = rawReject.filter((seq) => valid.has(seq) && !fixSet.has(seq))
  const rejectSet = new Set(reject)
  const keep = rawKeep.filter((seq) => valid.has(seq) && !fixSet.has(seq) && !rejectSet.has(seq))
  if (preview.rejectRest) {
    const keepSet = new Set(keep)
    for (const seq of [...valid].sort((a, b) => a - b)) {
      if (!fixSet.has(seq) && !keepSet.has(seq) && !rejectSet.has(seq)) {
        reject.push(seq)
        rejectSet.add(seq)
      }
    }
    reject.sort((a, b) => a - b)
  }
  const rawUnmatched = [...new Set([...(preview.unmatched ?? []).map(Number), ...rawKeep, ...rawFix, ...rawReject])]
    .filter((seq) => Number.isFinite(seq) && !valid.has(seq))
    .sort((a, b) => a - b)
  const unmatched = rawUnmatched
  return { keep, fix, reject, unmatched }
}

/** Schema 12：回传标记表 + 索引 + 删会话 / purge 照片清理触发器 */
export function migrationV12(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pick_reply_marks (
      session_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      source TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (session_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_pick_reply_marks_item ON pick_reply_marks(item_id);
    CREATE TRIGGER IF NOT EXISTS trg_items_purge_pick_reply_marks
    AFTER DELETE ON items
    BEGIN
      DELETE FROM pick_reply_marks WHERE item_id = OLD.id;
    END;
  `)
  const hasPickSessions = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pick_sessions'")
    .get()
  if (hasPickSessions) {
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS trg_pick_sessions_delete_marks
      AFTER DELETE ON pick_sessions
      BEGIN
        DELETE FROM pick_reply_marks WHERE session_id = OLD.id;
      END;
    `)
  }
}

/** 只读 project_items 找原片 ↔ 成片配对（跨全部项目、去重、排除自身） */
export function pairedIds(itemId: number, db: Database.Database): number[] {
  const rows = db
    .prepare(
      `SELECT DISTINCT r.item_id AS id
       FROM project_items o
       JOIN project_items r
         ON r.project_id = o.project_id AND r.role = 'retouched' AND r.derived_from = o.item_id
       WHERE o.role = 'original' AND o.item_id = ?
       UNION
       SELECT DISTINCT derived_from AS id
       FROM project_items
       WHERE role = 'retouched' AND item_id = ? AND derived_from IS NOT NULL`
    )
    .all(itemId, itemId) as Array<{ id: number }>
  return [...new Set(rows.map((row) => row.id).filter((id) => id !== itemId))].sort((a, b) => a - b)
}

/** 把照片归到「原片」：原片报自身；成片报其 derived_from 原片；无项目关联报自身 */
export function resolveOriginalId(itemId: number, db: Database.Database): number[] {
  const out = new Set<number>()
  const isOriginal = db
    .prepare("SELECT 1 FROM project_items WHERE item_id = ? AND role = 'original' LIMIT 1")
    .get(itemId)
  if (isOriginal) out.add(itemId)
  const retouched = db
    .prepare(
      "SELECT DISTINCT derived_from AS id FROM project_items WHERE item_id = ? AND role = 'retouched' AND derived_from IS NOT NULL"
    )
    .all(itemId) as Array<{ id: number }>
  for (const row of retouched) out.add(row.id)
  if (out.size === 0) out.add(itemId)
  return [...out].sort((a, b) => a - b)
}

/** 推导补修队列：Q1 = fix 解析到原片；Q2 = 成片槽 keep 反查原片 */
function buildFixQueue(marks: PlannedMark[], db: Database.Database): PickFixQueueSummary {
  const q1 = new Set<number>()
  const q2 = new Set<number>()
  const retouchedByItem = db.prepare(
    "SELECT DISTINCT derived_from AS id FROM project_items WHERE role = 'retouched' AND item_id = ? AND derived_from IS NOT NULL"
  )
  for (const mark of marks) {
    if (mark.action === 'fix') {
      for (const originalId of resolveOriginalId(mark.itemId, db)) q1.add(originalId)
    }
    if (mark.action === 'keep' && mark.source === 'slot') {
      const rows = retouchedByItem.all(mark.itemId) as Array<{ id: number }>
      for (const row of rows) q2.add(row.id)
    }
  }
  const total = new Set([...q1, ...q2]).size
  return { total, fix: q1.size, keepRetouched: q2.size }
}

/**
 * 只读计划：把最终 keep / fix / reject 的编号槽映射到照片，并带出配对照片；
 * 同一照片多个动作按 fix > reject > keep 合并；自身是编号槽则 source='slot'，否则 'paired'。
 */
export function planReplyMarks(
  sessionId: number,
  actions: ReplyMarksActions,
  db: Database.Database
): ReplyMarksPlan {
  const slotRows = db
    .prepare('SELECT seq, item_id FROM pick_items WHERE session_id = ?')
    .all(sessionId) as Array<{ seq: number; item_id: number }>
  const slotBySeq = new Map<number, number>()
  const slotItems = new Set<number>()
  for (const row of slotRows) {
    slotBySeq.set(row.seq, row.item_id)
    slotItems.add(row.item_id)
  }
  const chosen = new Map<number, ReplyMarkAction>()
  const consider = (itemId: number, action: ReplyMarkAction): void => {
    const current = chosen.get(itemId)
    if (!current || PRIORITY[action] > PRIORITY[current]) chosen.set(itemId, action)
  }
  const applySeqList = (seqs: number[] | undefined, action: ReplyMarkAction): void => {
    for (const raw of seqs ?? []) {
      const itemId = slotBySeq.get(Number(raw))
      if (itemId === undefined) continue
      consider(itemId, action)
      for (const paired of pairedIds(itemId, db)) consider(paired, action)
    }
  }
  applySeqList(actions.keep, 'keep')
  applySeqList(actions.reject, 'reject')
  applySeqList(actions.fix, 'fix')

  const marks: PlannedMark[] = [...chosen.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([itemId, action]) => ({
      itemId,
      action,
      source: slotItems.has(itemId) ? 'slot' : 'paired'
    }))
  return {
    marks,
    paired: marks.filter((mark) => mark.source === 'paired').length,
    fixQueue: buildFixQueue(marks, db)
  }
}

/** 事务内重建本单 marks，并同步 items.flag（先清上次本单涉及，再写本次） */
export function writeReplyMarks(
  sessionId: number,
  actions: ReplyMarksActions,
  now: number,
  db: Database.Database
): ReplyMarksPlan {
  const previous = db
    .prepare('SELECT item_id FROM pick_reply_marks WHERE session_id = ?')
    .all(sessionId) as Array<{ item_id: number }>
  const previousIds = [...new Set(previous.map((row) => row.item_id))]
  const plan = planReplyMarks(sessionId, actions, db)
  db.transaction(() => {
    db.prepare('DELETE FROM pick_reply_marks WHERE session_id = ?').run(sessionId)
    const insert = db.prepare(
      'INSERT INTO pick_reply_marks(session_id, item_id, action, source, created_at) VALUES(?, ?, ?, ?, ?)'
    )
    for (const mark of plan.marks) {
      insert.run(sessionId, mark.itemId, mark.action, mark.source, now)
    }
    const clearFlag = db.prepare('UPDATE items SET flag = 0 WHERE id = ?')
    for (const itemId of previousIds) clearFlag.run(itemId)
    const setFlag = db.prepare('UPDATE items SET flag = ? WHERE id = ?')
    for (const mark of plan.marks) {
      const flag = mark.action === 'keep' ? 1 : mark.action === 'reject' ? -1 : 0
      setFlag.run(flag, mark.itemId)
    }
  })()
  recordPickReply(sessionId)
  return plan
}
