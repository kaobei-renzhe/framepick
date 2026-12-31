import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: { getAllWindows: () => [] },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('../logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
}))

const { CURRENT_SCHEMA, closeLibrary, getDb, openLibrary } = await import('../db')
const { migrationV11 } = await import('./schema')

let root = ''

function namesOf(type: string): string[] {
  return (
    getDb()
      .prepare('SELECT name FROM sqlite_master WHERE type = ? ORDER BY name')
      .all(type) as Array<{ name: string }>
  ).map((row) => row.name)
}

function seedItems(count: number): void {
  const insert = getDb().prepare(
    "INSERT INTO items(path, name, ext, added_at) VALUES(?, ?, '.jpg', ?)"
  )
  for (let i = 1; i <= count; i++) insert.run(`C:\\lib\\p-${i}.jpg`, `p-${i}.jpg`, i)
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-projects-schema-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('schema 11 · projects / project_items', () => {
  it('新库建到 CURRENT_SCHEMA=11，两表 + 两索引 + purge 触发器齐全', () => {
    expect(CURRENT_SCHEMA).toBe(11)
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    expect(getDb().pragma('user_version', { simple: true })).toBe(11)
    const tables = namesOf('table')
    expect(tables).toContain('projects')
    expect(tables).toContain('project_items')
    const indexes = namesOf('index')
    expect(indexes).toContain('idx_project_items_item')
    expect(indexes).toContain('idx_project_items_derived')
    expect(namesOf('trigger')).toContain('trg_items_purge_project_items')
    const columns = (
      getDb().prepare('PRAGMA table_info(project_items)').all() as Array<{ name: string }>
    ).map((column) => column.name)
    for (const name of ['project_id', 'item_id', 'role', 'derived_from', 'link_method', 'confidence', 'added_at']) {
      expect(columns).toContain(name)
    }
  })

  it('旧库 10→11：补建项目表且既有 items 原样、无项目行', () => {
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(2)
    const db = getDb()
    // 模拟 v10 老库：去掉项目相关对象并回退版本号
    db.exec(`
      DROP TRIGGER trg_items_purge_project_items;
      DROP TABLE project_items;
      DROP TABLE projects;
    `)
    db.pragma('user_version = 10')
    closeLibrary()

    openLibrary(library)
    const upgraded = getDb()
    expect(upgraded.pragma('user_version', { simple: true })).toBe(11)
    expect(namesOf('table')).toContain('projects')
    expect(namesOf('trigger')).toContain('trg_items_purge_project_items')
    const items = upgraded.prepare('SELECT id, name FROM items ORDER BY id').all() as Array<{
      id: number
      name: string
    }>
    expect(items).toEqual([
      { id: 1, name: 'p-1.jpg' },
      { id: 2, name: 'p-2.jpg' }
    ])
    expect((upgraded.prepare('SELECT COUNT(*) AS c FROM projects').get() as { c: number }).c).toBe(0)
    expect(
      (upgraded.prepare('SELECT COUNT(*) AS c FROM project_items').get() as { c: number }).c
    ).toBe(0)
  })

  it('重复执行 migrationV11 幂等且不丢项目数据', () => {
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(1)
    const db = getDb()
    const now = 1000
    db.prepare('INSERT INTO projects(name, client, note, created_at, updated_at) VALUES(?, ?, ?, ?, ?)').run(
      '冬日街拍',
      '林小满',
      '',
      now,
      now
    )
    db.prepare('INSERT INTO project_items(project_id, item_id, role, added_at) VALUES(1, 1, ?, ?)').run(
      'original',
      now
    )
    expect(() => migrationV11(db)).not.toThrow()
    expect(() => migrationV11(db)).not.toThrow()
    expect((db.prepare('SELECT name FROM projects WHERE id = 1').get() as { name: string }).name).toBe(
      '冬日街拍'
    )
    expect((db.prepare('SELECT COUNT(*) AS c FROM project_items').get() as { c: number }).c).toBe(1)
  })

  it('purge items 触发器同时清理 item_id 与 derived_from 引用', () => {
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    seedItems(4)
    const db = getDb()
    const now = 2000
    db.prepare('INSERT INTO projects(name, client, note, created_at, updated_at) VALUES(?, ?, ?, ?, ?)').run(
      '清理测试',
      '',
      '',
      now,
      now
    )
    const insert = db.prepare(
      'INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(1, ?, ?, ?, ?, ?, ?)'
    )
    insert.run(1, 'original', null, null, null, now)
    insert.run(2, 'retouched', 1, 'explicit', 0.9, now)
    insert.run(3, 'retouched', 1, 'basename', 0.7, now)
    insert.run(4, 'original', null, null, null, now)
    // 清理原片：它的原片行与两张 derived_from 指向它的成片行都要被清掉；成片照片本身仍在 items
    db.prepare('DELETE FROM items WHERE id = 1').run()
    const remain = db.prepare('SELECT item_id FROM project_items ORDER BY item_id').all() as Array<{
      item_id: number
    }>
    expect(remain).toEqual([{ item_id: 4 }])
    expect((db.prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }).c).toBe(3)
    // 清理成片照片：只看 item_id 的那一行
    db.prepare('DELETE FROM items WHERE id = 2').run()
    expect(
      (db.prepare('SELECT COUNT(*) AS c FROM project_items WHERE item_id = 2').get() as { c: number }).c
    ).toBe(0)
  })
})
