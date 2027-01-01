import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))
vi.mock('../logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
}))

const { CURRENT_SCHEMA, closeLibrary, getDb, openLibrary } = await import('../db')
const { migrationV10 } = await import('./schema')
const { dismissCull } = await import('./dismiss')
const { getCullReport, getCullWorkspace, replaceCullResults } = await import('./report')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-cull-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

function seedItems(count: number): void {
  const db = getDb()
  const insert = db.prepare(
    `INSERT INTO items(path, name, ext, added_at, rating, flag, note, missing)
     VALUES(?, ?, '.jpg', ?, 0, 0, '', 0)`
  )
  db.exec('BEGIN')
  for (let i = 1; i <= count; i += 1) {
    insert.run(join(root, `img-${i}.jpg`), `img-${i}.jpg`, i)
  }
  db.exec('COMMIT')
}

function tableNames(): string[] {
  return (
    getDb()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as Array<{ name: string }>
  ).map((row) => row.name)
}

describe('schema 12 与 cull 结果表', () => {
  it('新库建到 CURRENT_SCHEMA=12，五张 cull_* 表与索引齐全', () => {
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    expect(CURRENT_SCHEMA).toBe(12)
    expect(getDb().pragma('user_version', { simple: true })).toBe(12)
    const names = tableNames()
    for (const expected of [
      'cull_groups',
      'cull_group_items',
      'cull_item_flags',
      'cull_dismissals',
      'cull_meta'
    ]) {
      expect(names).toContain(expected)
    }
    const index = getDb()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_cull_group_items_item'")
      .get()
    expect(index).toBeTruthy()
  })

  it('旧库 9→10 升级保留既有数据，migrationV10 重复执行幂等', () => {
    const library = join(root, 'OldV9')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    const db = getDb()
    seedItems(2)
    db.prepare('UPDATE items SET rating = 4, flag = 1 WHERE id = 1').run()
    // 模拟 v9 老库：先回退版本再升级
    db.pragma('user_version = 9')
    replaceCullResults({
      analyzedAt: 100,
      total: 2,
      groups: [{ kind: 'similar', keepItemId: 1, memberIds: [1, 2] }],
      blur: []
    })
    closeLibrary()

    openLibrary(library)
    const upgraded = getDb()
    expect(upgraded.pragma('user_version', { simple: true })).toBe(12)
    expect(tableNames()).toContain('cull_groups')
    const row = upgraded.prepare('SELECT rating, flag, name FROM items WHERE id = 1').get() as {
      rating: number
      flag: number
      name: string
    }
    expect(row).toEqual({ rating: 4, flag: 1, name: 'img-1.jpg' })
    // 重复执行迁移不报错、结果不丢
    expect(() => migrationV10(upgraded)).not.toThrow()
    expect(() => migrationV10(upgraded)).not.toThrow()
    expect(getCullReport().analyzedAt).toBe(100)
  })

  it('结果写入与报告/工作台一致，且不改 items.flag / rating', () => {
    const library = join(root, 'Library2')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(5)
    const db = getDb()
    db.prepare('UPDATE items SET rating = 3, flag = -1 WHERE id = 2').run()
    const before = db.prepare('SELECT id, rating, flag FROM items ORDER BY id').all()

    replaceCullResults({
      analyzedAt: 2000,
      total: 5,
      groups: [
        { kind: 'similar', keepItemId: 1, memberIds: [1, 2, 3] },
        { kind: 'burst', keepItemId: 4, memberIds: [4, 5] }
      ],
      blur: [{ itemId: 3, score: 4.2 }]
    })

    expect(getCullReport()).toEqual({
      analyzedAt: 2000,
      total: 5,
      similar: { groups: 1, items: 3 },
      burst: { groups: 1 },
      blur: { count: 1 },
      suggestedKeeps: 2
    })
    const workspace = getCullWorkspace()
    expect(workspace.groups).toHaveLength(2)
    expect(workspace.groups[0]).toMatchObject({ kind: 'similar', keepItemId: 1, memberIds: [1, 2, 3] })
    expect(workspace.items.find((item) => item.id === 1)?.suggestions).toEqual([
      { kind: 'similar', groupId: workspace.groups[0].id, suggested: true }
    ])
    expect(workspace.items.find((item) => item.id === 2)?.suggestions).toEqual([
      { kind: 'similar', groupId: workspace.groups[0].id, suggested: false }
    ])
    expect(workspace.items.find((item) => item.id === 3)?.suggestions).toEqual([
      { kind: 'similar', groupId: workspace.groups[0].id, suggested: false },
      { kind: 'blur' }
    ])
    expect(workspace.items.find((item) => item.id === 2)).toMatchObject({ rating: 3, flag: -1 })

    const after = db.prepare('SELECT id, rating, flag FROM items ORDER BY id').all()
    expect(after).toEqual(before)
  })

  it('事务替换：写入中途失败回滚，保留上一次完整结果', () => {
    const library = join(root, 'Library3')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(4)
    replaceCullResults({
      analyzedAt: 1000,
      total: 4,
      groups: [{ kind: 'similar', keepItemId: 1, memberIds: [1, 2] }],
      blur: [{ itemId: 4, score: 3 }]
    })
    const db = getDb()
    db.exec(`
      CREATE TRIGGER fail_cull_insert BEFORE INSERT ON cull_group_items
      WHEN NEW.item_id = 999
      BEGIN SELECT RAISE(ABORT, 'boom'); END;
    `)
    expect(() =>
      replaceCullResults({
        analyzedAt: 2000,
        total: 4,
        groups: [{ kind: 'similar', keepItemId: 1, memberIds: [1, 999] }],
        blur: []
      })
    ).toThrow('boom')
    db.exec('DROP TRIGGER fail_cull_insert')
    expect(getCullReport()).toEqual({
      analyzedAt: 1000,
      total: 4,
      similar: { groups: 1, items: 2 },
      burst: { groups: 0 },
      blur: { count: 1 },
      suggestedKeeps: 1
    })
  })

  it('dismiss 剔除建议与计数，且重分析后仍保留', () => {
    const library = join(root, 'Library4')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(4)
    const data = {
      analyzedAt: 3000,
      total: 4,
      groups: [{ kind: 'similar' as const, keepItemId: 1, memberIds: [1, 2, 3] }],
      blur: [{ itemId: 3, score: 2 }]
    }
    replaceCullResults(data)
    dismissCull({ itemId: 1, kind: 'similar' })
    expect(getCullReport()).toMatchObject({
      similar: { groups: 1, items: 2 },
      suggestedKeeps: 0,
      blur: { count: 1 }
    })
    expect(getCullWorkspace().groups[0].keepItemId).toBeNull()
    expect(getCullWorkspace().items.find((item) => item.id === 1)?.suggestions).toEqual([])

    dismissCull({ itemId: 3, kind: 'blur' })
    dismissCull({ itemId: 3, kind: 'blur' })
    expect(getCullReport().blur.count).toBe(0)
    expect(getCullWorkspace().items.find((item) => item.id === 3)?.suggestions).toEqual([
      { kind: 'similar', groupId: 1, suggested: false }
    ])

    // 重新分析（replace 结果）后 dismissals 仍生效
    replaceCullResults(data)
    expect(getCullReport().suggestedKeeps).toBe(0)
    expect(getCullReport().blur.count).toBe(0)

    // 推翻成员后组内剩余 <2 时整组消失
    dismissCull({ itemId: 2, kind: 'similar' })
    expect(getCullReport().similar).toEqual({ groups: 0, items: 0 })
    expect(getCullWorkspace().groups.some((group) => group.kind === 'similar')).toBe(false)
  })
})
