import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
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
const { createBackup, restoreBackup } = await import('../backup')
const { verifyBackupArchive } = await import('../selfheal/archive')
const { ZipWriter } = await import('../zip')
const { listProjects } = await import('./store')

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-projects-backup-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('schema 11 备份兼容', () => {
  it('schema 11 备份 verify / restore 后 projects 与 project_items 保留', async () => {
    const library = join(root, 'Library')
    mkdirSync(library, { recursive: true })
    openLibrary(library)
    const db = getDb()
    db.prepare("INSERT INTO items(path, name, ext, added_at) VALUES('C:\\lib\\a.jpg', 'a.jpg', '.jpg', 1)").run()
    db.prepare("INSERT INTO items(path, name, ext, added_at) VALUES('C:\\lib\\b.jpg', 'b.jpg', '.jpg', 2)").run()
    db.prepare(
      "INSERT INTO projects(name, client, note, created_at, updated_at, delivered_at) VALUES('冬日街拍', '林小满', '备注', 10, 20, NULL)"
    ).run()
    db.prepare(
      "INSERT INTO project_items(project_id, item_id, role, added_at) VALUES(1, 1, 'original', 10)"
    ).run()
    const zip = join(root, 'backup-schema11.zip')
    await createBackup(zip, false)
    expect(verifyBackupArchive(zip)).toEqual({ ok: true })
    closeLibrary()

    const restored = join(root, 'Restored')
    restoreBackup(zip, restored)
    expect(existsSync(join(restored, 'library.db'))).toBe(true)
    openLibrary(restored)
    const restoredDb = getDb()
    expect(restoredDb.pragma('user_version', { simple: true })).toBe(CURRENT_SCHEMA)
    expect(restoredDb.pragma('user_version', { simple: true })).toBe(11)
    const project = restoredDb.prepare('SELECT name, client, note FROM projects WHERE id = 1').get() as {
      name: string
      client: string
      note: string
    }
    expect(project).toEqual({ name: '冬日街拍', client: '林小满', note: '备注' })
    const member = restoredDb
      .prepare('SELECT project_id, item_id, role FROM project_items WHERE project_id = 1')
      .get() as { project_id: number; item_id: number; role: string }
    expect(member).toEqual({ project_id: 1, item_id: 1, role: 'original' })
    expect(listProjects().ungrouped).toBe(1)
  })

  it('schema 10 旧备份恢复后打开能升级到 11，既有照片归未分组', () => {
    const oldLibrary = join(root, 'OldLibrary')
    mkdirSync(oldLibrary, { recursive: true })
    openLibrary(oldLibrary)
    const db = getDb()
    db.prepare("INSERT INTO items(path, name, ext, added_at) VALUES('C:\\lib\\old1.jpg', 'old1.jpg', '.jpg', 1)").run()
    db.prepare("INSERT INTO items(path, name, ext, added_at) VALUES('C:\\lib\\old2.jpg', 'old2.jpg', '.jpg', 2)").run()
    // 造 schema 10 旧库快照：移除 v11 对象并回退 user_version
    db.exec(`
      DROP TRIGGER trg_items_purge_project_items;
      DROP TABLE project_items;
      DROP TABLE projects;
    `)
    db.pragma('user_version = 10')
    closeLibrary()

    const oldZip = join(root, 'old-schema10.zip')
    const writer = new ZipWriter(oldZip)
    writer.addFile('library.db', readFileSync(join(oldLibrary, 'library.db')), true)
    writer.addFile(
      'meta.json',
      Buffer.from(
        JSON.stringify({ app: 'photocoffer', format: 1, userVersion: 10 }),
        'utf8'
      ),
      true
    )
    writer.finish()
    expect(verifyBackupArchive(oldZip)).toEqual({ ok: true })

    const restored = join(root, 'RestoredOld')
    restoreBackup(oldZip, restored)
    openLibrary(restored)
    const upgraded = getDb()
    expect(upgraded.pragma('user_version', { simple: true })).toBe(11)
    expect(listProjects().projects).toEqual([])
    expect(listProjects().ungrouped).toBe(2)
  })
})
