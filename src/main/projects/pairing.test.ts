import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExifData } from '../../shared/types'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: { getAllWindows: () => [] },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('../logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { closeLibrary, getDb, openLibrary } = await import('../db')
const { stopWatching } = await import('../watcher')
const {
  candidates,
  createProject,
  getProject,
  pair,
  projectPhotos,
  removePhoto,
  unpair
} = await import('./store')

let root = ''
let seq = 0

function exif(overrides: Partial<ExifData> = {}): ExifData {
  return {
    camera: 'Nikon Zf',
    focal: '50mm',
    aperture: 'f/2.8',
    shutter: '1/250',
    takenAt: '2026-12-31T13:54:03.000Z',
    ...overrides
  }
}

function seedItem(name: string, exifValue?: ExifData): number {
  const dir = join(root, 'items')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, name)
  writeFileSync(file, Buffer.from(`x-${name}-${seq}`))
  const info = getDb()
    .prepare("INSERT INTO items(path, name, ext, added_at, exif) VALUES(?, ?, '.jpg', ?, ?)")
    .run(file, name, ++seq, JSON.stringify(exifValue ?? {}))
  return Number(info.lastInsertRowid)
}

function addRetouched(
  projectId: number,
  itemId: number,
  derivedFrom: number | null,
  method: string | null,
  confidence: number | null,
  addedAt: number
): void {
  getDb()
    .prepare(
      "INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, 'retouched', ?, ?, ?, ?)"
    )
    .run(projectId, itemId, derivedFrom, method, confidence, addedAt)
}

function setup() {
  const o1 = seedItem('DSC001.jpg', exif())
  const o2 = seedItem('DSC002.jpg', exif({ takenAt: '2026-12-31T14:00:00.000Z' }))
  const o3 = seedItem('DSC003.jpg')
  const project = createProject({ name: '配对测试', itemIds: [o1, o2, o3] })
  const r1 = seedItem('DSC001_成片.jpg')
  const r2 = seedItem('DSC001-Edit.jpg')
  const r3 = seedItem('DSC001_final.jpg')
  const r4 = seedItem('客户-002.jpg', exif({ takenAt: '2026-12-31T14:00:00.300Z' }))
  const r5 = seedItem('无关.jpg')
  addRetouched(project.id, r1, o1, 'basename', 0.85, 1)
  addRetouched(project.id, r2, o1, 'basename', 0.85, 2)
  addRetouched(project.id, r3, null, null, null, 3)
  addRetouched(project.id, r4, null, null, null, 4)
  addRetouched(project.id, r5, null, null, null, 5)
  return { projectId: project.id, o1, o2, o3, r1, r2, r3, r4, r5 }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-pairing-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
})

afterEach(() => {
  stopWatching()
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('projects:candidates 候选与 alreadyRetouched', () => {
  it('同名候选带 reason=basename 与已有成片角标数', () => {
    const { projectId, o1, r3 } = setup()
    expect(candidates(projectId, r3)).toEqual([
      { itemId: o1, name: 'DSC001.jpg', reason: 'basename', alreadyRetouched: 2 }
    ])
    // 也支持对象参数
    expect(candidates({ projectId, retouchedId: r3 })).toHaveLength(1)
  })

  it('EXIF 候选 reason=exif；无候选返回 []', () => {
    const { projectId, o2, r4, r5 } = setup()
    expect(candidates(projectId, r4)).toEqual([
      { itemId: o2, name: 'DSC002.jpg', reason: 'exif', alreadyRetouched: 0 }
    ])
    expect(candidates(projectId, r5)).toEqual([])
  })

  it('非法项目 / 非成片角色抛错', () => {
    const { projectId, o1 } = setup()
    expect(() => candidates(projectId, o1)).toThrow('成片不在这个项目里')
    expect(() => candidates(999, o1)).toThrow('项目不存在')
    expect(() => candidates(projectId, 99999)).toThrow('成片不在这个项目里')
  })
})

describe('projects:pair / unpair 与统计联动', () => {
  it('初始统计与 chips：待配对 3、成片 5、已修 1、待修 2', () => {
    const { projectId, o2, o3 } = setup()
    expect(getProject(projectId).stats).toEqual({
      originals: 3,
      retouched: 5,
      retouchedOriginals: 1,
      selected: 0,
      delivered: 0,
      pendingPairing: 3
    })
    expect(projectPhotos({ projectId, chip: 'pending' }).map((p) => p.id)).toEqual([o2, o3])
    expect(projectPhotos({ projectId, chip: 'retouched' })).toHaveLength(5)
  })

  it('pair 写 manual / 1.0，已修与待配对即时变化', () => {
    const { projectId, o2, o3, r5 } = setup()
    const summary = pair(projectId, r5, o3)
    expect(summary.stats).toMatchObject({
      originals: 3,
      retouched: 5,
      retouchedOriginals: 2,
      pendingPairing: 2
    })
    const row = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, r5) as { derived_from: number; link_method: string; confidence: number }
    expect(row).toEqual({ derived_from: o3, link_method: 'manual', confidence: 1 })
    expect(projectPhotos({ projectId, chip: 'pending' }).map((p) => p.id)).toEqual([o2])
    // 支持对象参数
    const changed = pair({ projectId, retouchedId: r5, originalId: o2 })
    expect(changed.stats).toMatchObject({ retouchedOriginals: 2, pendingPairing: 2 })
    const moved = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, r5) as { derived_from: number; link_method: string; confidence: number }
    expect(moved).toEqual({ derived_from: o2, link_method: 'manual', confidence: 1 })
    expect(projectPhotos({ projectId, chip: 'pending' }).map((p) => p.id)).toEqual([o3])
  })

  it('已配对成片改配覆盖旧配对（显式/基名也变人工）', () => {
    const { projectId, o1, o3, r1, r2 } = setup()
    const summary = pair(projectId, r1, o3)
    expect(summary.stats.retouchedOriginals).toBe(2)
    expect(summary.stats.pendingPairing).toBe(3)
    const moved = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, r1) as { derived_from: number; link_method: string; confidence: number }
    expect(moved).toEqual({ derived_from: o3, link_method: 'manual', confidence: 1 })
    // o1 还有 r2 成片，所以已修不变为 1
    const second = pair(projectId, r2, o3)
    expect(second.stats.retouchedOriginals).toBe(1)
    const originalStill = getDb()
      .prepare('SELECT COUNT(*) AS c FROM project_items WHERE project_id = ? AND role = ? AND derived_from = ?')
      .get(projectId, 'retouched', o1) as { c: number }
    expect(originalStill.c).toBe(0)
  })

  it('unpair 回待配对，三列清空，统计与候选角标同步回落', () => {
    const { projectId, o1, o2, o3, r3, r5 } = setup()
    pair(projectId, r5, o3)
    const afterPairCandidate = candidates(projectId, r3)
    expect(afterPairCandidate[0].alreadyRetouched).toBe(2)
    pair(projectId, r3, o1)
    // r3 自己配对后，候选角标把自身也算进去
    expect(candidates(projectId, r3)[0].alreadyRetouched).toBe(3)
    const summary = unpair(projectId, r3)
    expect(summary.stats).toMatchObject({ retouchedOriginals: 2, pendingPairing: 2 })
    const row = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, r3) as { derived_from: number | null; link_method: string | null; confidence: number | null }
    expect(row).toEqual({ derived_from: null, link_method: null, confidence: null })
    expect(candidates(projectId, r3)[0].alreadyRetouched).toBe(2)
    expect(projectPhotos({ projectId, chip: 'pending' }).map((p) => p.id)).toEqual([o2])
  })

  it('pair / unpair 校验：角色错误 / 不存在 / 跨项目抛错', () => {
    const { projectId, o1, o2, r1, r5 } = setup()
    expect(() => pair(projectId, o1, o2)).toThrow('成片不在这个项目里')
    expect(() => pair(projectId, r5, r1)).toThrow('原片不在这个项目里')
    expect(() => pair(projectId, r5, 99999)).toThrow('原片不在这个项目里')
    expect(() => pair(999, r5, o2)).toThrow('项目不存在')
    expect(() => unpair(projectId, o1)).toThrow('成片不在这个项目里')
    expect(() => unpair(999, r1)).toThrow('项目不存在')
  })

  it('removePhoto 移出原片级联清掉同项目 derived_from 成片行，照片仍在图库', () => {
    const { projectId, o1, o2, o3, r1, r2, r3, r4, r5 } = setup()
    const summary = removePhoto({ projectId, itemId: o1 })
    expect(summary.stats).toMatchObject({
      originals: 2,
      retouched: 3,
      retouchedOriginals: 0,
      pendingPairing: 3
    })
    const remaining = getDb()
      .prepare('SELECT item_id FROM project_items WHERE project_id = ? ORDER BY item_id')
      .all(projectId) as Array<{ item_id: number }>
    expect(remaining.map((row) => row.item_id)).toEqual([o2, o3, r3, r4, r5])
    expect(
      (getDb().prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }).c
    ).toBe(8)
    expect([r1, r2].every((id) => Boolean(getDb().prepare('SELECT 1 FROM items WHERE id = ?').get(id)))).toBe(true)
  })
})
