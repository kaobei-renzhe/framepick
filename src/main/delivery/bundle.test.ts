import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeliveryManifest } from '../../shared/types'

const state = vi.hoisted(() => ({ userData: '' }))
const fsFault = vi.hoisted(() => ({ enospcManifestWrite: false, blankTxtRead: false }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  BrowserWindow: { getAllWindows: () => [] },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  const writeFileSyncMock = ((...args: Parameters<typeof actual.writeFileSync>) => {
    if (fsFault.enospcManifestWrite && String(args[0]).endsWith('交付清单.json')) {
      const error = new Error('ENOSPC: no space left on device, write') as NodeJS.ErrnoException
      error.code = 'ENOSPC'
      throw error
    }
    return actual.writeFileSync(...args)
  }) as typeof actual.writeFileSync
  const readFileSyncMock = ((...args: Parameters<typeof actual.readFileSync>) => {
    if (fsFault.blankTxtRead && String(args[0]).endsWith('交付清单.txt')) return '   '
    return actual.readFileSync(...args)
  }) as typeof actual.readFileSync
  return { ...actual, writeFileSync: writeFileSyncMock, readFileSync: readFileSyncMock }
})
vi.mock('../logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { closeLibrary, getDb, openLibrary } = await import('../db')
const { getProject } = await import('../projects/store')
const { bundleProject } = await import('./bundle')

let root = ''
let parentDir = ''
let sources = ''
let counter = 0
let tone = 0

async function seedItem(
  name: string,
  opts: { flag?: number; exists?: boolean } = {}
): Promise<number> {
  const file = join(sources, `${counter}-${name}`)
  if (opts.exists !== false) {
    const shade = 30 + ((tone++ * 37) % 190)
    await sharp({
      create: { width: 120, height: 80, channels: 3, background: { r: shade, g: 90, b: 160 } }
    })
      .jpeg({ quality: 86 })
      .toFile(file)
  }
  const info = getDb()
    .prepare(
      "INSERT INTO items(path, name, ext, added_at, flag) VALUES(?, ?, '.jpg', ?, ?)"
    )
    .run(file, name, counter + 1, opts.flag ?? 0)
  counter += 1
  return Number(info.lastInsertRowid)
}

function addProject(
  name: string,
  client: string,
  originals: number[],
  retouched: Array<{ id: number; derivedFrom: number | null }>
): number {
  const db = getDb()
  const now = 1000 + counter
  const projectId = Number(
    db
      .prepare("INSERT INTO projects(name, client, note, created_at, updated_at) VALUES(?, ?, '', ?, ?)")
      .run(name, client, now, now).lastInsertRowid
  )
  const insert = db.prepare(
    'INSERT INTO project_items(project_id, item_id, role, derived_from, link_method, confidence, added_at) VALUES(?, ?, ?, ?, ?, ?, ?)'
  )
  originals.forEach((id, index) => insert.run(projectId, id, 'original', null, null, null, now + index))
  retouched.forEach((entry, index) =>
    insert.run(projectId, entry.id, 'retouched', entry.derivedFrom, entry.derivedFrom ? 'manual' : null, entry.derivedFrom ? 1 : null, now + 100 + index)
  )
  return projectId
}

const NOW = new Date(2027, 0, 1, 20, 30).getTime()

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-bundle-'))
  state.userData = join(root, 'userData')
  parentDir = join(root, 'deliveries')
  sources = join(root, 'sources')
  mkdirSync(state.userData, { recursive: true })
  mkdirSync(parentDir, { recursive: true })
  mkdirSync(sources, { recursive: true })
  openLibrary(join(root, 'Library'))
})

afterEach(() => {
  fsFault.enospcManifestWrite = false
  fsFault.blankTxtRead = false
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

async function scenario() {
  const originalA = await seedItem('A原片.jpg', { flag: 1 })
  const originalB = await seedItem('B原片.jpg')
  const r1 = await seedItem('R1.jpg', { flag: 1 })
  const r2 = await seedItem('R2.jpg', { flag: 1 })
  const r3 = await seedItem('R3.jpg', { flag: 0 })
  const projectId = addProject('冬日街拍', '林小满', [originalA, originalB], [
    { id: r1, derivedFrom: originalA },
    { id: r2, derivedFrom: null },
    { id: r3, derivedFrom: originalB }
  ])
  return { projectId, originalA, originalB, r1, r2, r3 }
}

describe('bundleProject 范围与清单', () => {
  it('selected 只交付 flag=1 成片，写对原片映射 / 未配对 null / 两份清单', async () => {
    const { projectId, originalA } = await scenario()
    const result = await bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })
    expect(result).toMatchObject({ count: 2, scope: 'selected', scopeTotal: 2, mode: 'jpeg', skipped: 0 })
    expect(result.failed).toEqual([])
    expect(result.files).toHaveLength(2)
    expect(existsSync(result.dir)).toBe(true)
    expect(readdirSync(result.dir)).toContain('成片')
    expect(readdirSync(join(result.dir, '成片')).sort()).toEqual(['R1.jpg', 'R2.jpg'])
    const json = JSON.parse(readFileSync(join(result.dir, '交付清单.json'), 'utf8')) as DeliveryManifest
    expect(json.project).toMatchObject({ id: projectId, name: '冬日街拍', client: '林小满' })
    expect(json.version).toBe(1)
    expect(json.app).toBe('framepick')
    expect(json.scope).toBe('selected')
    expect(json.scopeTotal).toBe(2)
    expect(json.mode).toBe('jpeg')
    expect(json.exportedAt).toBe(NOW)
    expect(json.files).toHaveLength(2)
    expect(json.files[0]).toMatchObject({ file: 'R1.jpg', original: 'A原片.jpg' })
    expect(json.files[1]).toMatchObject({ file: 'R2.jpg', original: null })
    expect(json.files[0].width).toBe(120)
    expect(json.files[0].height).toBe(80)
    expect(json.totalBytes).toBe(result.bytes)
    expect(json.failed).toEqual([])
    expect(json.stats.retouched).toBe(3)

    const txt = readFileSync(join(result.dir, '交付清单.txt'), 'utf8')
    expect(txt).toContain('拾帧 · 交付清单\n')
    expect(txt).toContain('项目：冬日街拍\n')
    expect(txt).toContain('客户：林小满\n')
    expect(txt).toContain('交付时间：2027-01-01 20:30\n')
    expect(txt).toContain('交付范围：客户要的成片（2 张）\n')
    expect(txt).toContain('导出设置：JPEG\n')
    expect(txt).toContain('成片（2 张 · ')
    expect(txt).toContain('001  R1.jpg  原片：A原片.jpg  ')
    expect(txt).toContain('002  R2.jpg  原片：—  ')
    expect(txt).toContain('项目概览：入围 2 · 已修 2 · 已选 1 · 成片 3 · 待配对 1\n')
    expect(txt.endsWith('\n')).toBe(true)
    // 默认标记已交付：delivered_at 非空，统计联动
    const project = getProject(projectId)
    expect(project.deliveredAt).not.toBeNull()
    expect(result.deliveredAt).not.toBeNull()
    expect(result.stats.delivered).toBe(result.stats.selected)
    expect(result.stats.selected).toBe(1)
    expect(originalA).toBeGreaterThan(0)
  })

  it('all 交付全部成片（含 flag=0），scopeTotal=all 成片数', async () => {
    const { projectId } = await scenario()
    const result = await bundleProject({ projectId, scope: 'all' }, parentDir, { now: NOW })
    expect(result).toMatchObject({ count: 3, scope: 'all', scopeTotal: 3 })
    expect(readdirSync(join(result.dir, '成片')).sort()).toEqual(['R1.jpg', 'R2.jpg', 'R3.jpg'])
    const txt = readFileSync(join(result.dir, '交付清单.txt'), 'utf8')
    expect(txt).toContain('交付范围：全部成片（3 张）')
    expect(txt).toContain('成片（3 张 · ')
  })

  it('同名成片保留原名并自动加序号（naming=original / collision=rename）', async () => {
    const original = await seedItem('O.jpg')
    const r1 = await seedItem('同名.jpg', { flag: 1 })
    const r2 = await seedItem('同名.jpg', { flag: 1 })
    const projectId = addProject('同名测试', '', [original], [
      { id: r1, derivedFrom: original },
      { id: r2, derivedFrom: null }
    ])
    const result = await bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })
    expect(result.count).toBe(2)
    expect(result.files.map((file) => file.file).sort()).toEqual(['同名-2.jpg', '同名.jpg'])
    expect(readdirSync(join(result.dir, '成片')).sort()).toEqual(['同名-2.jpg', '同名.jpg'])
  })

  it('selected 没有 flag=1 成片抛「还没有客户要的成片」且不建目录、不改库', async () => {
    const original = await seedItem('O.jpg')
    const r = await seedItem('R.jpg', { flag: 0 })
    const projectId = addProject('无选中', '', [original], [{ id: r, derivedFrom: original }])
    await expect(bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })).rejects.toThrow(
      '还没有客户要的成片'
    )
    expect(readdirSync(parentDir)).toEqual([])
    expect(getProject(projectId).deliveredAt).toBeNull()
  })

  it('没有成片抛「项目里还没有成片」；项目不存在抛「项目不存在」', async () => {
    const original = await seedItem('O.jpg')
    const projectId = addProject('空项目', '', [original], [])
    await expect(bundleProject({ projectId, scope: 'all' }, parentDir, { now: NOW })).rejects.toThrow(
      '项目里还没有成片'
    )
    await expect(bundleProject({ projectId: 99999, scope: 'all' }, parentDir, { now: NOW })).rejects.toThrow(
      '项目不存在'
    )
    expect(readdirSync(parentDir)).toEqual([])
  })
})

describe('bundleProject 标记已交付 / 幂等 / 失败清理', () => {
  it('markDelivered:false 不改 delivered_at，deliveredAt 为 null', async () => {
    const { projectId } = await scenario()
    const result = await bundleProject(
      { projectId, scope: 'selected', markDelivered: false },
      parentDir,
      { now: NOW }
    )
    expect(result.deliveredAt).toBeNull()
    expect(result.stats.delivered).toBe(0)
    expect(getProject(projectId).deliveredAt).toBeNull()
    expect(existsSync(join(result.dir, '交付清单.txt'))).toBe(true)
  })

  it('默认标记已交付；同日再打包生成 -2 目录且 delivered_at 幂等不变', async () => {
    const { projectId } = await scenario()
    const first = await bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })
    const deliveredAt = getProject(projectId).deliveredAt
    expect(first.deliveredAt).toBe(deliveredAt)
    expect(deliveredAt).not.toBeNull()
    const second = await bundleProject({ projectId, scope: 'all' }, parentDir, { now: NOW })
    expect(second.dir).toBe(`${first.dir}-2`)
    expect(existsSync(join(second.dir, '成片'))).toBe(true)
    expect(readdirSync(join(second.dir, '成片')).length).toBe(3)
    expect(getProject(projectId).deliveredAt).toBe(deliveredAt)
    expect(second.deliveredAt).toBe(deliveredAt)
    expect(second.stats.delivered).toBe(second.stats.selected)
  })

  it('单张成片文件缺失：其余成功、失败进结果与清单「未导出」段', async () => {
    const original = await seedItem('O.jpg')
    const ok = await seedItem('OK.jpg', { flag: 1 })
    const missing = await seedItem('MISSING.jpg', { flag: 1, exists: false })
    const projectId = addProject('少量失败', '客户', [original], [
      { id: ok, derivedFrom: original },
      { id: missing, derivedFrom: null }
    ])
    const result = await bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })
    expect(result.count).toBe(1)
    expect(result.scopeTotal).toBe(2)
    expect(result.failed).toHaveLength(1)
    expect(result.failed[0].name).toBe('MISSING.jpg')
    expect(result.failed[0].message).toContain('原文件不在了')
    expect(result.files.map((file) => file.file)).toEqual(['OK.jpg'])
    const txt = readFileSync(join(result.dir, '交付清单.txt'), 'utf8')
    expect(txt).toContain('未导出（1 张）')
    expect(txt).toContain('- MISSING.jpg：原文件不在了')
  })

  it('全部导出失败：抛错并删除本次新建交付目录，delivered_at 不变', async () => {
    const original = await seedItem('O.jpg')
    const missing = await seedItem('MISSING.jpg', { flag: 1, exists: false })
    const projectId = addProject('全失败', '', [original], [{ id: missing, derivedFrom: original }])
    await expect(bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })).rejects.toThrow(
      '所有照片都没能导出'
    )
    expect(readdirSync(parentDir)).toEqual([])
    expect(getProject(projectId).deliveredAt).toBeNull()
  })

  it('清单写失败（磁盘满 ENOSPC）：抛中文原因、清理新建目录且不标记已交付', async () => {
    const { projectId } = await scenario()
    fsFault.enospcManifestWrite = true
    await expect(bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })).rejects.toThrow(
      '磁盘空间不足（ENOSPC）'
    )
    expect(readdirSync(parentDir).filter((name) => name.startsWith('拾帧交付_'))).toEqual([])
    expect(getProject(projectId).deliveredAt).toBeNull()
  })

  it('清单写后回读失败（交付清单.txt 为空）：抛「写后回读失败：…」、清理目录且不标记已交付', async () => {
    const { projectId } = await scenario()
    fsFault.blankTxtRead = true
    await expect(bundleProject({ projectId, scope: 'selected' }, parentDir, { now: NOW })).rejects.toThrow(
      '写后回读失败：交付清单.txt 为空'
    )
    expect(readdirSync(parentDir).filter((name) => name.startsWith('拾帧交付_'))).toEqual([])
    expect(getProject(projectId).deliveredAt).toBeNull()
  })
})
