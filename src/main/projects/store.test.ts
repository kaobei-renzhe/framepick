import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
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

const { closeLibrary, getDb, openLibrary } = await import('../db')
const { stopWatching } = await import('../watcher')
const {
  createFromFolder,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  projectPhotos,
  removePhoto,
  setDelivered,
  updateProject
} = await import('./store')
import type { ImportProgress } from '../../shared/types'

let root = ''

function seedItem(
  index: number,
  opts: { flag?: number; trashed?: number; missing?: number } = {}
): number {
  const info = getDb()
    .prepare(
      "INSERT INTO items(path, name, ext, added_at, flag, trashed, missing) VALUES(?, ?, '.jpg', ?, ?, ?, ?)"
    )
    .run(
      `C:\\lib\\s-${index}.jpg`,
      `s-${index}.jpg`,
      index,
      opts.flag ?? 0,
      opts.trashed ?? 0,
      opts.missing ?? 0
    )
  return Number(info.lastInsertRowid)
}

function addMember(
  projectId: number,
  itemId: number,
  role: 'original' | 'retouched',
  derivedFrom: number | null = null,
  addedAt = 100
): void {
  getDb()
    .prepare(
      'INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      projectId,
      itemId,
      role,
      derivedFrom,
      role === 'retouched' && derivedFrom !== null ? 'explicit' : null,
      role === 'retouched' && derivedFrom !== null ? 0.9 : null,
      addedAt
    )
}

function photoIds(projectId: number, chip: 'original' | 'retouched' | 'pending' | 'delivered'): number[] {
  return projectPhotos({ projectId, chip }).map((photo) => photo.id)
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-projects-store-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
})

afterEach(() => {
  stopWatching()
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('项目 CRUD 与校验', () => {
  it('create 去重 / 过滤不存在与 trashed / 按 id 升序写 original', () => {
    const a = seedItem(1)
    const b = seedItem(2, { trashed: 1 })
    const c = seedItem(3)
    const project = createProject({
      name: '  冬日街拍  ',
      client: ' 林小满 ',
      note: ' 备注 ',
      itemIds: [c, a, c, 999, b]
    })
    expect(project.name).toBe('冬日街拍')
    expect(project.client).toBe('林小满')
    expect(project.note).toBe('备注')
    expect(project.stats).toMatchObject({ originals: 2, retouched: 0, retouchedOriginals: 0, selected: 0, delivered: 0, pendingPairing: 0 })
    expect(photoIds(project.id, 'original')).toEqual([a, c])
    const roles = getDb()
      .prepare('SELECT DISTINCT role, derived_from, link_method, confidence FROM project_items WHERE project_id = ?')
      .all(project.id) as Array<Record<string, unknown>>
    expect(roles).toEqual([{ role: 'original', derived_from: null, link_method: null, confidence: null }])
  })

  it('create 校验：空名 / 超长 / 全部非法或 trashed → 抛错', () => {
    const a = seedItem(1)
    const trashed = seedItem(2, { trashed: 1 })
    expect(() => createProject({ name: '   ', itemIds: [a] })).toThrow('请填写项目名')
    expect(() => createProject({ name: 'x'.repeat(121), itemIds: [a] })).toThrow(/120/)
    expect(() => createProject({ name: '项目', itemIds: [trashed, 999] })).toThrow('至少选择一张照片')
    expect(() => createProject({ name: '项目', itemIds: [] })).toThrow('至少选择一张照片')
  })

  it('list 排序 / get / 不存在抛错', () => {
    ;[1, 2, 3].forEach((i) => seedItem(i))
    const p1 = createProject({ name: 'P1', itemIds: [1] })
    const p2 = createProject({ name: 'P2', itemIds: [2] })
    getDb().prepare('UPDATE projects SET updated_at = 9000 WHERE id = ?').run(p1.id)
    getDb().prepare('UPDATE projects SET updated_at = 8000 WHERE id = ?').run(p2.id)
    expect(listProjects().projects.map((p) => p.id)).toEqual([p1.id, p2.id])
    getDb().prepare('UPDATE projects SET updated_at = 7000').run()
    expect(listProjects().projects.map((p) => p.id)).toEqual([p2.id, p1.id])
    expect(getProject(p1.id).name).toBe('P1')
    expect(() => getProject(999)).toThrow('项目不存在')
    expect(() => projectPhotos({ projectId: 999, chip: 'original' })).toThrow('项目不存在')
  })

  it('update 只改传入字段并刷新 updated_at；name 传空抛错', () => {
    seedItem(1)
    const project = createProject({ name: '旧名', client: '旧客户', note: '旧备注', itemIds: [1] })
    getDb().prepare('UPDATE projects SET updated_at = 1 WHERE id = ?').run(project.id)
    const updated = updateProject({ id: project.id, name: ' 新名 ', note: ' 新备注 ' })
    expect(updated.name).toBe('新名')
    expect(updated.client).toBe('旧客户')
    expect(updated.note).toBe('新备注')
    expect(updated.updatedAt).toBeGreaterThan(1)
    expect(() => updateProject({ id: project.id, name: '  ' })).toThrow('请填写项目名')
    expect(() => updateProject({ id: 999, name: 'X' })).toThrow('项目不存在')
  })

  it('delete 只删项目与引用行，不删 items；未分组恢复', () => {
    const a = seedItem(1)
    const b = seedItem(2)
    seedItem(3)
    const project = createProject({ name: '待删', itemIds: [a, b] })
    expect(listProjects().ungrouped).toBe(1)
    deleteProject(project.id)
    expect(listProjects().projects).toEqual([])
    expect((getDb().prepare('SELECT COUNT(*) AS c FROM project_items').get() as { c: number }).c).toBe(0)
    expect((getDb().prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }).c).toBe(3)
    expect(listProjects().ungrouped).toBe(3)
    expect(() => deleteProject(project.id)).toThrow('项目不存在')
  })
})

describe('统计口径与 chips', () => {
  function seedScenario() {
    const originals = [
      seedItem(1, { flag: 1 }),
      seedItem(2, { flag: 1 }),
      seedItem(3),
      seedItem(4, { missing: 1 }),
      seedItem(5)
    ]
    const project = createProject({ name: '统计项目', itemIds: originals })
    const retouched = [seedItem(6), seedItem(7), seedItem(8), seedItem(9)]
    addMember(project.id, retouched[0], 'retouched', originals[0], 101)
    addMember(project.id, retouched[1], 'retouched', originals[1], 102)
    addMember(project.id, retouched[2], 'retouched', originals[2], 103)
    addMember(project.id, retouched[3], 'retouched', null, 104)
    return { originals, retouched, projectId: project.id }
  }

  it('六项统计按口径计算，setDelivered 影响 delivered', () => {
    const { projectId } = seedScenario()
    expect(getProject(projectId).stats).toEqual({
      originals: 5,
      retouched: 4,
      retouchedOriginals: 3,
      selected: 2,
      delivered: 0,
      pendingPairing: 1
    })
    expect(setDelivered({ projectId, delivered: true }).stats.delivered).toBe(2)
    expect(setDelivered({ projectId, delivered: false }).stats.delivered).toBe(0)
  })

  it('retouchedOriginals 去重 derived_from，并排除非本项目 / 已回收站照片', () => {
    ;[1, 2, 3, 4, 5].forEach((i) => seedItem(i))
    const project = createProject({ name: '去重', itemIds: [1, 2] })
    addMember(project.id, 3, 'retouched', 1)
    addMember(project.id, 4, 'retouched', 1)
    addMember(project.id, 5, 'retouched', 99)
    expect(getProject(project.id).stats).toMatchObject({ retouched: 3, retouchedOriginals: 1 })
    getDb().prepare('UPDATE items SET trashed = 1 WHERE id = 3').run()
    getDb().prepare('UPDATE items SET trashed = 1 WHERE id = 4').run()
    expect(getProject(project.id).stats).toMatchObject({ retouched: 1, retouchedOriginals: 0, pendingPairing: 0 })
    getDb().prepare('UPDATE items SET trashed = 1 WHERE id = 1').run()
    expect(getProject(project.id).stats.originals).toBe(1)
  })

  it('四个 chip：original / retouched / pending / delivered 与 trashed 排除', () => {
    const { originals, retouched, projectId } = seedScenario()
    const originalPhotos = projectPhotos({ projectId, chip: 'original' })
    expect(originalPhotos.map((p) => p.id)).toEqual(originals)
    expect(originalPhotos.find((p) => p.id === originals[3])?.missing).toBe(1)
    expect(photoIds(projectId, 'retouched')).toEqual(retouched)
    expect(photoIds(projectId, 'pending')).toEqual([originals[3], originals[4]])
    expect(photoIds(projectId, 'delivered')).toEqual([])
    setDelivered({ projectId, delivered: true })
    expect(photoIds(projectId, 'delivered')).toEqual([originals[0], originals[1]])
    getDb().prepare('UPDATE items SET trashed = 1 WHERE id = ?').run(originals[4])
    expect(photoIds(projectId, 'original')).toEqual(originals.slice(0, 4))
    expect(photoIds(projectId, 'pending')).toEqual([originals[3]])
  })

  it('trashed 照片恢复后回到项目统计与网格', () => {
    const a = seedItem(1)
    const project = createProject({ name: '回收站', itemIds: [a] })
    getDb().prepare('UPDATE items SET trashed = 1 WHERE id = ?').run(a)
    expect(getProject(project.id).stats.originals).toBe(0)
    expect(photoIds(project.id, 'original')).toEqual([])
    getDb().prepare('UPDATE items SET trashed = 0 WHERE id = ?').run(a)
    expect(getProject(project.id).stats.originals).toBe(1)
    expect(photoIds(project.id, 'original')).toEqual([a])
  })
})

describe('removePhoto / setDelivered / 未分组', () => {
  it('removePhoto 原片级联删 derived_from 成片行，照片仍在图库', () => {
    const a = seedItem(1)
    const b = seedItem(2)
    const r1 = seedItem(3)
    const r2 = seedItem(4)
    const project = createProject({ name: '级联', itemIds: [a, b] })
    addMember(project.id, r1, 'retouched', a)
    addMember(project.id, r2, 'retouched', b)
    const after = removePhoto({ projectId: project.id, itemId: a })
    expect(after.stats).toMatchObject({ originals: 1, retouched: 1, retouchedOriginals: 1 })
    expect(photoIds(project.id, 'original')).toEqual([b])
    expect(photoIds(project.id, 'retouched')).toEqual([r2])
    expect(
      (getDb().prepare('SELECT COUNT(*) AS c FROM items WHERE id IN (?, ?)').get(a, r1) as { c: number }).c
    ).toBe(2)
    expect(listProjects().ungrouped).toBe(2)
  })

  it('removePhoto 成片只删该行；未分组随移出 / 删除变化；共享照片不算未分组', () => {
    const a = seedItem(1)
    const b = seedItem(2)
    const r = seedItem(3)
    const p1 = createProject({ name: 'P1', itemIds: [a, b] })
    addMember(p1.id, r, 'retouched', a)
    const p2 = createProject({ name: 'P2', itemIds: [a] })
    expect(listProjects().ungrouped).toBe(0)
    const after = removePhoto({ projectId: p1.id, itemId: r })
    expect(after.stats.retouched).toBe(0)
    expect((getDb().prepare('SELECT COUNT(*) AS c FROM items WHERE id = ?').get(r) as { c: number }).c).toBe(1)
    removePhoto({ projectId: p1.id, itemId: b })
    expect(listProjects().ungrouped).toBe(2)
    deleteProject(p1.id)
    expect(listProjects().ungrouped).toBe(2)
    deleteProject(p2.id)
    expect(listProjects().ungrouped).toBe(3)
  })

  it('setDelivered 幂等保留原时间；取消交付清空；不存在抛错', () => {
    seedItem(1)
    const project = createProject({ name: '交付', itemIds: [1] })
    getDb().prepare('UPDATE projects SET delivered_at = 500 WHERE id = ?').run(project.id)
    const kept = setDelivered({ projectId: project.id, delivered: true })
    expect(kept.deliveredAt).toBe(500)
    const cleared = setDelivered({ projectId: project.id, delivered: false })
    expect(cleared.deliveredAt).toBeNull()
    expect(() => setDelivered({ projectId: 999, delivered: true })).toThrow('项目不存在')
  })
})

describe('createFromFolder', () => {
  async function writeJpg(file: string, tone = 0): Promise<void> {
    await sharp({
      create: {
        width: 32,
        height: 24,
        channels: 3,
        background: { r: 60 + tone * 40, g: 90 + tone * 30, b: 150 - tone * 30 }
      }
    })
      .jpeg({ quality: 80 })
      .toFile(file)
  }

  it('导入目录（含子目录）建项目：进度事件、imported 数字、原片集合正确', async () => {
    const dir = join(root, 'shoot')
    const sub = join(dir, 'sub')
    mkdirSync(sub, { recursive: true })
    await writeJpg(join(dir, 'a.jpg'), 0)
    await writeJpg(join(dir, 'b.jpg'), 1)
    await writeJpg(join(sub, 'c.jpg'), 2)
    const progress: ImportProgress[] = []
    const result = await createFromFolder(
      { name: '文件夹项目', client: '客户', dir },
      (item) => progress.push(item)
    )
    expect(result.imported).toMatchObject({ added: 3, skipped: 0, failed: 0 })
    expect(result.project.name).toBe('文件夹项目')
    expect(result.project.stats.originals).toBe(3)
    expect(progress.length).toBeGreaterThan(0)
    expect(photoIds(result.project.id, 'original')).toHaveLength(3)
  })

  it('目录无照片 / 目录不存在 / 空名：抛错且不建项目、不导入', async () => {
    const empty = join(root, 'empty')
    mkdirSync(empty, { recursive: true })
    await expect(createFromFolder({ name: '空目录', dir: empty })).rejects.toThrow('这个文件夹里没有照片')
    await expect(createFromFolder({ name: '不存在', dir: join(root, 'nope') })).rejects.toThrow(
      '选择的文件夹不存在'
    )
    const dir = join(root, 'shoot2')
    mkdirSync(dir, { recursive: true })
    await writeJpg(join(dir, 'x.jpg'))
    await expect(createFromFolder({ name: '  ', dir })).rejects.toThrow('请填写项目名')
    expect(listProjects().projects).toEqual([])
    expect((getDb().prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }).c).toBe(0)
  })
})
