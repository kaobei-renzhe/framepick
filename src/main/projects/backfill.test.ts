import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExifData, ImportProgress } from '../../shared/types'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: { getAllWindows: () => [] },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('../logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { closeLibrary, getDb, openLibrary } = await import('../db')
const { stopWatching } = await import('../watcher')
const { createProject, getProject, projectPhotos, removePhoto } = await import('./store')
const { runBackfill } = await import('./backfill')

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

function seedItem(input: {
  name: string
  dir?: string
  exif?: ExifData | null
  trashed?: number
  flag?: number
  writeFile?: boolean
}): { id: number; path: string } {
  const dir = input.dir ?? join(root, 'originals')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, input.name)
  if (input.writeFile !== false) writeFileSync(file, Buffer.from(`placeholder-${input.name}-${seq}`))
  const info = getDb()
    .prepare(
      'INSERT INTO items(path, name, ext, added_at, flag, trashed, exif) VALUES(?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      file,
      input.name,
      `.${input.name.split('.').pop()?.toLowerCase() ?? 'jpg'}`,
      ++seq,
      input.flag ?? 0,
      input.trashed ?? 0,
      JSON.stringify(input.exif ?? {})
    )
  return { id: Number(info.lastInsertRowid), path: file }
}

async function writeJpeg(dir: string, name: string, tone: number): Promise<string> {
  mkdirSync(dir, { recursive: true })
  const file = join(dir, name)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48" fill="hsl(${(tone * 47) % 360}, 45%, 48%)"/><circle cx="${18 + (tone % 4) * 8}" cy="24" r="10" fill="hsl(${(tone * 47 + 140) % 360}, 45%, 68%)"/></svg>`
  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(file)
  return file
}

function projectOf(ids: number[]): number { return createProject({ name: '回填测试', itemIds: ids }).id }

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-backfill-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
})

afterEach(() => {
  stopWatching()
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('runBackfill 路径展开与匹配', () => {
  it('混合命名：未入库走 importPaths、按档 linked、无候选进待配对', async () => {
    const originals = [
      seedItem({ name: 'DSC001.jpg' }),
      seedItem({ name: 'DSC002.jpg' }),
      seedItem({ name: 'DSC003.jpg' }),
      seedItem({ name: 'DSC004.jpg' }),
      seedItem({ name: 'DSC005.jpg' }),
      seedItem({ name: 'DSC006.jpg' }),
      seedItem({ name: 'DSC007.jpg' }),
      seedItem({ name: 'DSC008.jpg' })
    ]
    const projectId = projectOf(originals.map((item) => item.id))
    const folder = join(root, 'retouched')
    const names = [
      'DSC001.jpg',
      'DSC002_成片.jpg',
      'DSC003-Edit.jpg',
      'DSC004_retouched.jpg',
      'DSC005_final.jpg',
      'DSC006（1）.jpg',
      'DSC007_成片_final.jpg',
      '陌生文件名.jpg'
    ]
    for (let i = 0; i < names.length; i++) await writeJpeg(folder, names[i], i)
    const progress: ImportProgress[] = []
    const report = await runBackfill({ projectId, paths: [folder] }, (p) => progress.push(p))
    expect(progress.length).toBeGreaterThan(0)
    expect(report).toMatchObject({
      claimed: 8,
      imported: 8,
      skippedOriginal: 0,
      skippedExisting: 0,
      linked: { explicit: 1, basename: 6, exif: 0 },
      pending: 1,
      ambiguous: 0,
      unmatched: 1,
      multiPerOriginal: 0,
      originalsWithoutRetouched: 1
    })
    const stats = getProject(projectId).stats
    expect(stats).toMatchObject({
      originals: 8,
      retouched: 8,
      retouchedOriginals: 7,
      pendingPairing: 1
    })
    const rows = getDb()
      .prepare(
        'SELECT item_id, role, derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND role = ? ORDER BY item_id'
      )
      .all(projectId, 'retouched') as Array<{
      item_id: number
      role: string
      derived_from: number | null
      link_method: string | null
      confidence: number | null
    }>
    expect(rows).toHaveLength(8)
    const linked = rows.filter((row) => row.derived_from !== null)
    expect(linked).toHaveLength(7)
    expect(linked.map((row) => row.link_method)).toContain('explicit')
    expect(linked.map((row) => row.link_method)).toContain('basename')
    const pending = rows.filter((row) => row.derived_from === null)
    expect(pending).toHaveLength(1)
    expect(pending[0]).toMatchObject({ link_method: null, confidence: null })
    expect(projectPhotos({ projectId, chip: 'retouched' })).toHaveLength(8)
  })

  it('幂等重跑：imported=0、skippedExisting=全部已认领、已有配对被改写=0', async () => {
    const a = seedItem({ name: 'IMG001.jpg' })
    const b = seedItem({ name: 'IMG002.jpg' })
    const projectId = projectOf([a.id, b.id])
    const folder = join(root, 'retouched')
    await writeJpeg(folder, 'IMG001_成片.jpg', 1)
    await writeJpeg(folder, 'IMG002-Edit.jpg', 2)
    const first = await runBackfill({ projectId, paths: [folder] })
    expect(first.imported).toBe(2)
    expect(first.linked.basename).toBe(2)
    const retouchedRows = getDb()
      .prepare("SELECT item_id, derived_from FROM project_items WHERE project_id = ? AND role = 'retouched' ORDER BY item_id")
      .all(projectId) as Array<{ item_id: number; derived_from: number | null }>
    expect(retouchedRows).toHaveLength(2)
    // 手动改一条已有配对的字段，重跑不能被覆盖
    getDb()
      .prepare(
        "UPDATE project_items SET link_method = 'manual', confidence = 1 WHERE project_id = ? AND item_id = ?"
      )
      .run(projectId, retouchedRows[0].item_id)
    const before = retouchedRows[0].derived_from
    const second = await runBackfill({ projectId, paths: [folder] })
    expect(second).toMatchObject({
      claimed: 2,
      imported: 0,
      skippedOriginal: 0,
      skippedExisting: 2,
      linked: { explicit: 0, basename: 0, exif: 0 },
      pending: 0,
      ambiguous: 0,
      unmatched: 0,
      multiPerOriginal: 0,
      originalsWithoutRetouched: 0
    })
    const afterRow = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, retouchedRows[0].item_id) as {
      derived_from: number
      link_method: string
      confidence: number
    }
    expect(afterRow).toEqual({ derived_from: before, link_method: 'manual', confidence: 1 })
    expect(
      (getDb().prepare('SELECT COUNT(*) AS c FROM project_items WHERE project_id = ?').get(projectId) as { c: number }).c
    ).toBe(4)
    // 未被手动改的那条保持自动匹配方式
    const other = getDb()
      .prepare('SELECT link_method FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, retouchedRows[1].item_id) as { link_method: string }
    expect(other.link_method).toBe('basename')
  })

  it('已是本项目原片的文件跳过（skippedOriginal），不会写成 retouched', async () => {
    const folder = join(root, 'mixed')
    const original = seedItem({ name: 'DSC001.jpg', dir: folder })
    const retouched = seedItem({ name: 'DSC001_成片.jpg', dir: folder })
    const projectId = projectOf([original.id])
    const report = await runBackfill({ projectId, paths: [folder] })
    expect(report).toMatchObject({
      claimed: 2,
      imported: 0,
      skippedOriginal: 1,
      skippedExisting: 0,
      linked: { explicit: 0, basename: 1, exif: 0 },
      pending: 0,
      unmatched: 0
    })
    const rows = getDb()
      .prepare('SELECT item_id, role FROM project_items WHERE project_id = ? ORDER BY item_id')
      .all(projectId) as Array<{ item_id: number; role: string }>
    expect(rows).toEqual([
      { item_id: original.id, role: 'original' },
      { item_id: retouched.id, role: 'retouched' }
    ])
  })

  it('空目录 / 空 paths / 不存在路径 / 项目不存在：抛错且不写库', async () => {
    const a = seedItem({ name: 'A001.jpg' })
    const projectId = projectOf([a.id])
    const empty = join(root, 'empty')
    mkdirSync(empty, { recursive: true })
    await expect(runBackfill({ projectId, paths: [empty] })).rejects.toThrow('没有找到可认领的图片')
    await expect(runBackfill({ projectId, paths: [] })).rejects.toThrow('没有找到可认领的图片')
    await expect(
      runBackfill({ projectId, paths: [join(root, 'missing-dir')] })
    ).rejects.toThrow(/路径不存在/)
    await expect(runBackfill({ projectId: 999, paths: [empty] })).rejects.toThrow('项目不存在')
    expect(
      (getDb().prepare('SELECT COUNT(*) AS c FROM project_items WHERE project_id = ?').get(projectId) as { c: number }).c
    ).toBe(1)
  })

  it('同一原片多张成片：都 linked，multiPerOriginal 按原片数计', async () => {
    const original = seedItem({ name: 'IMG001.jpg' })
    const projectId = projectOf([original.id])
    const folder = join(root, 'multi')
    await writeJpeg(folder, 'IMG001_成片.jpg', 11)
    await writeJpeg(folder, 'IMG001-Edit.jpg', 12)
    const report = await runBackfill({ projectId, paths: [folder] })
    expect(report).toMatchObject({
      claimed: 2,
      imported: 2,
      linked: { explicit: 0, basename: 2, exif: 0 },
      pending: 0,
      multiPerOriginal: 1,
      originalsWithoutRetouched: 0
    })
    expect(getProject(projectId).stats).toMatchObject({
      originals: 1,
      retouched: 2,
      retouchedOriginals: 1,
      pendingPairing: 0
    })
  })

  it('多候选歧义：进待配对（derived_from NULL），不自动选', async () => {
    const a = seedItem({ name: 'DSC010.jpg' })
    const b = seedItem({ name: 'DSC010_成片.jpg' })
    const projectId = projectOf([a.id, b.id])
    const folder = join(root, 'ambiguous')
    await writeJpeg(folder, 'DSC010_final.jpg', 21)
    const report = await runBackfill({ projectId, paths: [folder] })
    expect(report).toMatchObject({
      claimed: 1,
      imported: 1,
      linked: { explicit: 0, basename: 0, exif: 0 },
      pending: 1,
      ambiguous: 1,
      unmatched: 0,
      multiPerOriginal: 0,
      originalsWithoutRetouched: 2
    })
    const stats = getProject(projectId).stats
    expect(stats).toMatchObject({ originals: 2, retouched: 1, retouchedOriginals: 0, pendingPairing: 1 })
    const row = getDb()
      .prepare("SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND role = 'retouched'")
      .get(projectId) as { derived_from: number | null; link_method: string | null; confidence: number | null }
    expect(row).toEqual({ derived_from: null, link_method: null, confidence: null })
  })

  it('EXIF 改名唯一命中 linked exif 0.8；缺字段进 unmatched', async () => {
    const folder = join(root, 'exif')
    const original = seedItem({
      name: 'E001.jpg',
      exif: exif({ takenAt: '2026-12-31T13:54:03.100Z' })
    })
    const full = seedItem({ name: 'E002.jpg', exif: exif({ takenAt: '2026-12-31T14:10:03.000Z' }) })
    const byExif = seedItem({
      name: '客户-001.jpg',
      dir: folder,
      exif: exif({ takenAt: '2026-12-31T13:54:03.900Z', camera: ' nikon zf ' })
    })
    const weak = seedItem({
      name: '客户-002.jpg',
      dir: folder,
      exif: exif({
        takenAt: '2026-12-31T14:10:03.000Z',
        aperture: undefined,
        shutter: undefined
      })
    })
    const projectId = projectOf([original.id, full.id])
    const report = await runBackfill({ projectId, paths: [folder] })
    expect(report).toMatchObject({
      claimed: 2,
      imported: 0,
      linked: { explicit: 0, basename: 0, exif: 1 },
      pending: 1,
      ambiguous: 0,
      unmatched: 1,
      originalsWithoutRetouched: 1
    })
    const linkedRow = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, byExif.id) as { derived_from: number; link_method: string; confidence: number }
    expect(linkedRow).toEqual({ derived_from: original.id, link_method: 'exif', confidence: 0.8 })
    const pendingRow = getDb()
      .prepare('SELECT derived_from, link_method, confidence FROM project_items WHERE project_id = ? AND item_id = ?')
      .get(projectId, weak.id) as { derived_from: number | null; link_method: string | null; confidence: number | null }
    expect(pendingRow).toEqual({ derived_from: null, link_method: null, confidence: null })
  })

  it('文件直收 + 去重 + 非图片忽略；含子目录递归与排序', async () => {
    const original = seedItem({ name: 'DSC020.jpg' })
    const projectId = projectOf([original.id])
    const folder = join(root, 'direct')
    const sub = join(folder, 'sub')
    const direct = await writeJpeg(folder, 'DSC020_成片.jpg', 31)
    await writeJpeg(sub, 'DSC020_final.jpg', 32)
    writeFileSync(join(folder, 'notes.txt'), 'not image')
    const report = await runBackfill({ projectId, paths: [direct, folder, direct] })
    expect(report.claimed).toBe(2)
    expect(report.imported).toBe(2)
    expect(report.linked.basename).toBe(2)
    expect(report.multiPerOriginal).toBe(1)
  })

  it('移出原片级联删除同项目 derived_from 成片行，照片仍在图库', async () => {
    const original = seedItem({ name: 'C001.jpg' })
    const projectId = projectOf([original.id])
    const folder = join(root, 'cascade')
    await writeJpeg(folder, 'C001_成片.jpg', 41)
    await writeJpeg(folder, 'C001-Edit.jpg', 42)
    await runBackfill({ projectId, paths: [folder] })
    const before = getProject(projectId).stats
    expect(before).toMatchObject({ originals: 1, retouched: 2, retouchedOriginals: 1 })
    const summary = removePhoto({ projectId, itemId: original.id })
    expect(summary.stats).toMatchObject({ originals: 0, retouched: 0, retouchedOriginals: 0, pendingPairing: 0 })
    expect(
      (getDb().prepare('SELECT COUNT(*) AS c FROM items').get() as { c: number }).c
    ).toBe(3)
  })
})
