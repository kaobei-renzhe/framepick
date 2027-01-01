import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: { getAllWindows: () => [] },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('./logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { CURRENT_SCHEMA, closeLibrary, getDb, openLibrary } = await import('./db')
const { applyPickReply, previewPickReply } = await import('./pick')
const { migrationV12, pairedIds, resolveOriginalId } = await import('./pickReplyMarks')
const { createBackup, restoreBackup } = await import('./backup')
const { verifyBackupArchive } = await import('./selfheal/archive')
const { ZipWriter } = await import('./zip')

let root = ''
let counter = 0

function item(opts: { flag?: number; rating?: number } = {}): number {
  const name = `p-${++counter}.jpg`
  const info = getDb().prepare("INSERT INTO items(path, name, ext, added_at, flag, rating) VALUES(?, ?, '.jpg', ?, ?, ?)").run(`C:\\test\\${name}`, name, counter, opts.flag ?? 0, opts.rating ?? 0)
  return Number(info.lastInsertRowid)
}

function session(slotItems: number[]): number {
  const db = getDb()
  const info = db.prepare("INSERT INTO pick_sessions(token, title, client, photo_count, created_at, updated_at) VALUES(?, '测试', '', ?, ?, ?)").run(`tok-${++counter}`, slotItems.length, counter, counter)
  const sessionId = Number(info.lastInsertRowid)
  const insert = db.prepare('INSERT INTO pick_items(session_id, seq, item_id) VALUES(?, ?, ?)')
  slotItems.forEach((itemId, index) => insert.run(sessionId, index + 1, itemId))
  return sessionId
}

function addProject(groups: Array<{ original: number; retouched?: number[] }>): number {
  const db = getDb()
  const now = 1000 + counter
  const projectId = Number(db.prepare("INSERT INTO projects(name, client, note, created_at, updated_at) VALUES('项目', '', '', ?, ?)").run(now, now).lastInsertRowid)
  const insert = db.prepare('INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, ?, ?, ?, ?, ?)')
  for (const group of groups) {
    insert.run(projectId, group.original, 'original', null, null, null, now)
    for (const id of group.retouched ?? []) insert.run(projectId, id, 'retouched', group.original, 'manual', 1, now)
  }
  return projectId
}

function marks(sessionId: number): Array<{ item_id: number; action: string; source: string }> {
  return getDb().prepare('SELECT item_id, action, source FROM pick_reply_marks WHERE session_id = ? ORDER BY item_id').all(sessionId) as Array<{ item_id: number; action: string; source: string }>
}

function flagOf(itemId: number): number {
  return (getDb().prepare('SELECT flag FROM items WHERE id = ?').get(itemId) as { flag: number }).flag
}

function ratingOf(itemId: number): number {
  return (getDb().prepare('SELECT rating FROM items WHERE id = ?').get(itemId) as { rating: number }).rating
}

function actionsOf(sessionId: number): Record<number, string | null> {
  const rows = getDb().prepare('SELECT seq, action FROM pick_items WHERE session_id = ? ORDER BY seq').all(sessionId) as Array<{ seq: number; action: string | null }>
  const out: Record<number, string | null> = {}
  for (const row of rows) out[row.seq] = row.action
  return out
}

function setupPairing() {
  const a = item({ flag: 0, rating: 4 }); const b = item({ flag: 1, rating: 5 }); const c = item()
  const d = item(); const e = item(); const f = item(); const ra = item({ flag: -1 }); const rc = item(); const re = item()
  addProject([{ original: a, retouched: [ra] }, { original: c, retouched: [rc] }, { original: e, retouched: [re] }, { original: b }])
  const originals = [a, b, c, d, e, f]
  return { a, b, c, d, e, f, ra, rc, re, originals, sessionId: session(originals) }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-marks-')); state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true }); openLibrary(join(root, 'Library'))
})

afterEach(() => {
  closeLibrary(); rmSync(root, { recursive: true, force: true })
})

describe('schema 12 与迁移 / 触发器', () => {
  it('新库建到 CURRENT_SCHEMA=12，marks 表 / 索引 / 两个触发器齐全', () => {
    expect(CURRENT_SCHEMA).toBe(12)
    const db = getDb()
    expect(db.pragma('user_version', { simple: true })).toBe(12)
    const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>).map((r) => r.name)
    expect(tables).toContain('pick_reply_marks')
    const indexes = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all() as Array<{ name: string }>).map((r) => r.name)
    expect(indexes).toContain('idx_pick_reply_marks_item')
    const triggers = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all() as Array<{ name: string }>).map((r) => r.name)
    expect(triggers).toContain('trg_pick_sessions_delete_marks')
    expect(triggers).toContain('trg_items_purge_pick_reply_marks')
    const columns = (db.prepare('PRAGMA table_info(pick_reply_marks)').all() as Array<{ name: string }>).map((r) => r.name)
    expect(columns).toEqual(['session_id', 'item_id', 'action', 'source', 'created_at'])
  })

  it('旧库 11→12 保留既有 pick_items.action；重复 migrationV12 幂等不丢 marks', () => {
    const library = join(root, 'Library')
    const sessionId = session([item(), item()])
    getDb().prepare("UPDATE pick_items SET action = 'keep' WHERE session_id = ? AND seq = 1").run(sessionId)
    getDb().exec(`
      DROP TRIGGER trg_pick_sessions_delete_marks;
      DROP TRIGGER trg_items_purge_pick_reply_marks;
      DROP TABLE pick_reply_marks;
    `)
    getDb().pragma('user_version = 11')
    closeLibrary()

    openLibrary(library)
    const db = getDb()
    expect(db.pragma('user_version', { simple: true })).toBe(12)
    expect((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'pick_reply_marks'").get())).toBeTruthy()
    expect(actionsOf(sessionId)[1]).toBe('keep')
    db.prepare("INSERT INTO pick_reply_marks(session_id, item_id, action, source, created_at) VALUES(?, 1, 'keep', 'slot', 1)").run(sessionId)
    expect(() => migrationV12(db)).not.toThrow()
    expect(() => migrationV12(db)).not.toThrow()
    expect(marks(sessionId)).toHaveLength(1)
  })

  it('触发器：删除会话 / purge 照片自动清掉对应 marks', () => {
    const a = item()
    const b = item()
    const sessionId = session([a, b])
    addProject([{ original: a, retouched: [b] }])
    applyPickReply(sessionId, previewPickReply(sessionId, '要：1'))
    expect(marks(sessionId)).toHaveLength(2)
    const db = getDb()
    db.prepare('DELETE FROM items WHERE id = ?').run(a)
    expect(marks(sessionId).map((m) => m.item_id)).toEqual([b])
    db.prepare('DELETE FROM pick_sessions WHERE id = ?').run(sessionId)
    expect(marks(sessionId)).toEqual([])
  })
})

describe('备份兼容（schema 12 / 旧 11 备份）', () => {
  it('schema 12 备份 verify / restore 保留 pick_reply_marks', async () => {
    const sid = session([item(), item()])
    applyPickReply(sid, previewPickReply(sid, '要：1；不要：2'))
    const zip = join(root, 'b12.zip')
    await createBackup(zip, false)
    expect(verifyBackupArchive(zip)).toEqual({ ok: true })
    const before = marks(sid)
    closeLibrary()
    const restored = join(root, 'Restored12')
    restoreBackup(zip, restored)
    openLibrary(restored)
    expect(getDb().pragma('user_version', { simple: true })).toBe(12)
    expect(marks(sid)).toEqual(before)
  })

  it('schema 11 旧备份恢复后升 12，既有选片动作保留', () => {
    const oldLibrary = join(root, 'Old11')
    mkdirSync(oldLibrary, { recursive: true })
    openLibrary(oldLibrary)
    const sid = session([item(), item()])
    getDb().prepare("UPDATE pick_items SET action = 'fix' WHERE session_id = ? AND seq = 2").run(sid)
    getDb().exec('DROP TRIGGER trg_pick_sessions_delete_marks; DROP TRIGGER trg_items_purge_pick_reply_marks; DROP TABLE pick_reply_marks;')
    getDb().pragma('user_version = 11')
    closeLibrary()
    const zip = join(root, 'b11.zip')
    const writer = new ZipWriter(zip)
    writer.addFile('library.db', readFileSync(join(oldLibrary, 'library.db')), true)
    writer.addFile('meta.json', Buffer.from(JSON.stringify({ app: 'photocoffer', format: 1, userVersion: 11 }), 'utf8'), true)
    writer.finish()
    expect(verifyBackupArchive(zip)).toEqual({ ok: true })
    const restored = join(root, 'Restored11')
    restoreBackup(zip, restored)
    openLibrary(restored)
    expect(getDb().pragma('user_version', { simple: true })).toBe(12)
    expect(actionsOf(sid)[2]).toBe('fix')
    expect((getDb().prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'pick_reply_marks'").get())).toBeTruthy()
  })
})

describe('配对 helper', () => {
  it('pairedIds：原片 → 同项目全部成片、成片 → derived_from、跨项目 union、无关联为空', () => {
    const o1 = item()
    const o2 = item()
    const r1 = item()
    const r2 = item()
    const r3 = item()
    const free = item()
    addProject([{ original: o1, retouched: [r1, r2] }])
    addProject([{ original: o1, retouched: [r3] }, { original: o2 }])
    expect(pairedIds(o1, getDb())).toEqual([r1, r2, r3])
    expect(pairedIds(r1, getDb())).toEqual([o1])
    expect(pairedIds(free, getDb())).toEqual([])
    expect(resolveOriginalId(o1, getDb())).toEqual([o1])
    expect(resolveOriginalId(r1, getDb())).toEqual([o1])
    expect(resolveOriginalId(free, getDb())).toEqual([free])
  })
})

describe('preview / apply：marks、旗标、补修队列', () => {
  it('预览不落库且与 apply 一致；apply 写 slot+paired marks 与旗标、仲裁 fix>reject>keep', () => {
    const env = setupPairing()
    const db = getDb()
    const before = { marks: marks(env.sessionId), actions: actionsOf(env.sessionId), flagB: flagOf(env.b) }
    const preview = previewPickReply(env.sessionId, '要：1、3-4；要修：5；不要：6')
    expect(preview.keep).toEqual([1, 3, 4])
    expect(preview.fix).toEqual([5])
    expect(preview.reject).toEqual([6])
    expect(preview.unmatched).toEqual([])
    expect(preview.rejectRest).toBe(false)
    expect(preview.paired).toBe(3)
    expect(preview.fixQueue).toEqual({ total: 1, fix: 1, keepRetouched: 0 })
    expect(marks(env.sessionId)).toEqual(before.marks)
    expect(actionsOf(env.sessionId)).toEqual(before.actions)
    expect(flagOf(env.b)).toBe(1)
    expect(flagOf(env.a)).toBe(0)
    expect((db.prepare('SELECT reply_count FROM pick_sessions WHERE id = ?').get(env.sessionId) as { reply_count: number }).reply_count).toBe(0)

    const applied = applyPickReply(env.sessionId, preview)
    expect(applied).toMatchObject({
      keep: 3,
      fix: 1,
      reject: 1,
      unmatched: [],
      paired: 3,
      fixQueue: { total: 1, fix: 1, keepRetouched: 0 },
      replyCount: 1
    })
    expect(actionsOf(env.sessionId)).toEqual({ 1: 'keep', 2: null, 3: 'keep', 4: 'keep', 5: 'fix', 6: 'reject' })
    expect(marks(env.sessionId)).toEqual([
      { item_id: env.a, action: 'keep', source: 'slot' },
      { item_id: env.c, action: 'keep', source: 'slot' },
      { item_id: env.d, action: 'keep', source: 'slot' },
      { item_id: env.e, action: 'fix', source: 'slot' },
      { item_id: env.f, action: 'reject', source: 'slot' },
      { item_id: env.ra, action: 'keep', source: 'paired' },
      { item_id: env.rc, action: 'keep', source: 'paired' },
      { item_id: env.re, action: 'fix', source: 'paired' }
    ])
    expect(applied.unmatched).toEqual([])
    expect(flagOf(env.a)).toBe(1)
    expect(flagOf(env.c)).toBe(1)
    expect(flagOf(env.d)).toBe(1)
    expect(flagOf(env.e)).toBe(0)
    expect(flagOf(env.f)).toBe(-1)
    expect(flagOf(env.ra)).toBe(1)
    expect(flagOf(env.rc)).toBe(1)
    expect(flagOf(env.re)).toBe(0)
    expect(flagOf(env.b)).toBe(1)
    expect(flagOf(env.d)).toBe(1)
    expect(ratingOf(env.a)).toBe(4)
    expect(ratingOf(env.b)).toBe(5)
  })

  it('重传覆盖：旧 marks 删除、上次 flag 清零、未提及回待定、未涉及不改', () => {
    const env = setupPairing()
    applyPickReply(env.sessionId, previewPickReply(env.sessionId, '要：1、3-4；要修：5；不要：6'))
    const again = applyPickReply(env.sessionId, previewPickReply(env.sessionId, '要：1'))
    expect(again).toMatchObject({ keep: 1, fix: 0, reject: 0, paired: 1, fixQueue: { total: 0, fix: 0, keepRetouched: 0 }, replyCount: 2 })
    expect(marks(env.sessionId)).toEqual([
      { item_id: env.a, action: 'keep', source: 'slot' },
      { item_id: env.ra, action: 'keep', source: 'paired' }
    ])
    expect(actionsOf(env.sessionId)).toEqual({ 1: 'keep', 2: null, 3: null, 4: null, 5: null, 6: null })
    expect(flagOf(env.a)).toBe(1)
    expect(flagOf(env.ra)).toBe(1)
    for (const id of [env.c, env.d, env.e, env.f, env.rc, env.re]) expect(flagOf(id)).toBe(0)
    expect(flagOf(env.b)).toBe(1)
  })

  it('同一原片多张成片：都写 paired；成片槽反查原片；原片槽 keep 不计 Q2', () => {
    const o = item()
    const r1 = item()
    const r2 = item()
    addProject([{ original: o, retouched: [r1, r2] }])
    const sid = session([o])
    const preview = previewPickReply(sid, '要：1')
    expect(preview.paired).toBe(2)
    expect(preview.fixQueue).toEqual({ total: 0, fix: 0, keepRetouched: 0 })
    applyPickReply(sid, preview)
    expect(marks(sid)).toEqual([
      { item_id: o, action: 'keep', source: 'slot' },
      { item_id: r1, action: 'keep', source: 'paired' },
      { item_id: r2, action: 'keep', source: 'paired' }
    ])
    expect([flagOf(o), flagOf(r1), flagOf(r2)]).toEqual([1, 1, 1])

    const rsid = session([r1])
    const rPreview = previewPickReply(rsid, '要：1')
    expect(rPreview.paired).toBe(1)
    expect(rPreview.fixQueue).toEqual({ total: 1, fix: 0, keepRetouched: 1 })
    applyPickReply(rsid, rPreview)
    expect(marks(rsid)).toEqual([
      { item_id: o, action: 'keep', source: 'paired' },
      { item_id: r1, action: 'keep', source: 'slot' }
    ])
    expect(flagOf(o)).toBe(1)
    expect(flagOf(r1)).toBe(1)
  })

  it('冲突合并 fix > reject > keep；Q1/Q2 重叠时 total < fix + keepRetouched', () => {
    const o = item()
    const r1 = item()
    const r2 = item()
    addProject([{ original: o, retouched: [r1, r2] }])
    const sid = session([o, r1])
    const fixReply = applyPickReply(sid, previewPickReply(sid, '要：1；要修：2'))
    expect(fixReply.fix).toBe(1)
    expect(fixReply.paired).toBe(1)
    expect(marks(sid)).toEqual([
      { item_id: o, action: 'fix', source: 'slot' },
      { item_id: r1, action: 'fix', source: 'slot' },
      { item_id: r2, action: 'keep', source: 'paired' }
    ])
    expect(flagOf(o)).toBe(0)
    expect(flagOf(r1)).toBe(0)
    expect(flagOf(r2)).toBe(1)
    expect(fixReply.fixQueue).toEqual({ total: 1, fix: 1, keepRetouched: 0 })
    const rejectReply = applyPickReply(sid, previewPickReply(sid, '要：1；不要：2'))
    expect(rejectReply.reject).toBe(1)
    expect(marks(sid)).toEqual([
      { item_id: o, action: 'reject', source: 'slot' },
      { item_id: r1, action: 'reject', source: 'slot' },
      { item_id: r2, action: 'keep', source: 'paired' }
    ])
    expect([flagOf(o), flagOf(r1), flagOf(r2)]).toEqual([-1, -1, 1])

    const overlapSession = session([r1, r2])
    const overlap = applyPickReply(overlapSession, previewPickReply(overlapSession, '要修：1；要：2'))
    expect(overlap.fixQueue).toEqual({ total: 1, fix: 1, keepRetouched: 1 })
    expect(flagOf(o)).toBe(0)
    expect(flagOf(r1)).toBe(0)
    expect(flagOf(r2)).toBe(1)
  })

  it('无项目会话：只写 slot marks / 旗标，补修队列 Q1 为 fix 槽照片', () => {
    const a = item({ rating: 3 })
    const b = item({ flag: 1 })
    const sid = session([a, b])
    const preview = previewPickReply(sid, '要：1；要修：2')
    expect(preview.paired).toBe(0)
    expect(preview.fixQueue).toEqual({ total: 1, fix: 1, keepRetouched: 0 })
    const applied = applyPickReply(sid, preview)
    expect(applied.paired).toBe(0)
    expect(marks(sid)).toEqual([
      { item_id: a, action: 'keep', source: 'slot' },
      { item_id: b, action: 'fix', source: 'slot' }
    ])
    expect(flagOf(a)).toBe(1)
    expect(flagOf(b)).toBe(0)
    expect(ratingOf(a)).toBe(3)
  })

  it('rejectRest 补其余：显式不要优先于其余，keep/fix 不受影响', () => {
    const a = item()
    const b = item()
    const c = item()
    const sid = session([a, b, c])
    const preview = previewPickReply(sid, '要：1；要修：2；不要：其余')
    expect(preview.keep).toEqual([1])
    expect(preview.fix).toEqual([2])
    expect(preview.reject).toEqual([3])
    expect(preview.rejectRest).toBe(true)
    const applied = applyPickReply(sid, preview)
    expect(applied).toMatchObject({ keep: 1, fix: 1, reject: 1 })
    expect(actionsOf(sid)).toEqual({ 1: 'keep', 2: 'fix', 3: 'reject' })
    expect([flagOf(a), flagOf(b), flagOf(c)]).toEqual([1, 0, -1])
  })

  it('unmatched 包含 keep / fix / reject 越界编号且不落 marks', () => {
    const a = item()
    const sid = session([a])
    const preview = previewPickReply(sid, '要：1、99；要修：88；不要：77')
    expect(preview.keep).toEqual([1])
    expect(preview.unmatched).toEqual([77, 88, 99])
    const applied = applyPickReply(sid, preview)
    expect(applied.unmatched).toEqual([77, 88, 99])
    expect(marks(sid)).toEqual([{ item_id: a, action: 'keep', source: 'slot' }])
  })
})
