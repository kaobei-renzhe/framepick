import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({
  app: { getPath: () => state.userData },
  nativeImage: { createFromPath: vi.fn() }
}))
vi.mock('./logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { closeLibrary, getDb, openLibrary } = await import('./db')
const { importPaths } = await import('./importer')
const { markMissingByPath, rescan } = await import('./repo')
const { syncLibrary } = await import('./sync')

let root = ''

/** 找一个本机不存在的盘符根（模拟移动硬盘没插） */
function pickOfflineRoot(): string {
  for (const letter of 'ZYXWVUTSRQPONMLKJIHGFED') {
    const drive = `${letter}:\\`
    if (!existsSync(drive)) return drive
  }
  throw new Error('找不到不存在的盘符')
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-sync-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('syncLibrary · 离线盘', () => {
  it('移动硬盘离线（盘符根都不存在）时点刷新图库：离线盘上的照片不算丢失', async () => {
    const offline = pickOfflineRoot()
    const dir = join(offline, 'photos')
    const file = join(dir, 'a.jpg')
    // 直接造一条「在离线盘上」的来源 + 记录（盘符不存在，没法真导入）
    getDb().prepare('INSERT OR IGNORE INTO sources(path, recursive) VALUES(?, ?)').run(dir, 1)
    getDb()
      .prepare(
        'INSERT INTO items(path, name, ext, size, added_at, mtime, dir) VALUES(?, ?, ?, ?, ?, ?, ?)'
      )
      .run(file, 'a.jpg', '.jpg', 123, 1, 1, dir)

    const result = await syncLibrary(() => undefined, { recursive: true, skipDuplicates: true })

    // 离线盘归到 offlineRoots（文案：磁盘未连接，插回后会自动恢复）
    expect(result.offlineRoots).toHaveLength(1)
    expect(result.missingRoots).toHaveLength(0)
    expect(result.missing).toBe(0)
    const row = getDb().prepare('SELECT missing FROM items').get() as { missing: number }
    expect(row.missing).toBe(0)
  })

  it('盘还在、只是源目录被删了：仍按正常丢失处理，归到 missingRoots', async () => {
    const src = join(root, 'disk')
    mkdirSync(src, { recursive: true })
    await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .jpeg()
      .toFile(join(src, 'a.jpg'))
    await importPaths([src], () => undefined)

    rmSync(src, { recursive: true, force: true })
    const result = await syncLibrary(() => undefined, { recursive: true, skipDuplicates: true })

    expect(result.missingRoots).toHaveLength(1)
    expect(result.offlineRoots).toHaveLength(0)
    expect(result.missing).toBe(1)
    const row = getDb().prepare('SELECT missing FROM items').get() as { missing: number }
    expect(row.missing).toBe(1)
  })
})

describe('rescan · 插回后的对账', () => {
  it('标了丢失但文件其实在原路径：rescan 会把记录复位', async () => {
    const src = join(root, 'disk')
    mkdirSync(src, { recursive: true })
    const file = join(src, 'a.jpg')
    await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .jpeg()
      .toFile(file)
    await importPaths([src], () => undefined)

    // 模拟「离线期间被刷新图库标了丢失」，盘插回后文件就在原路径
    markMissingByPath([file])
    expect(
      (getDb().prepare('SELECT missing FROM items').get() as { missing: number }).missing
    ).toBe(1)

    const result = await rescan()

    expect(result.restored).toBe(1)
    expect(
      (getDb().prepare('SELECT missing FROM items').get() as { missing: number }).missing
    ).toBe(0)
  })
})
