import { mkdirSync, mkdtempSync, rmSync, unlinkSync } from 'node:fs'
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
const { markMissingByPath } = await import('./repo')

let root = ''
let photo = ''

async function makeJpeg(file: string): Promise<void> {
  await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 120, g: 90, b: 60 } } })
    .jpeg()
    .toFile(file)
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-importer-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
  mkdirSync(join(root, 'photos'), { recursive: true })
  photo = join(root, 'photos', 'a.jpg')
  await makeJpeg(photo)
})

afterEach(() => {
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('importPaths · 找回被标丢失的记录', () => {
  it('文件标丢失后还原回原路径：再次导入会复位 missing 并记为接回', async () => {
    const first = await importPaths([photo], () => undefined)
    expect(first.added).toBe(1)

    const row = getDb().prepare('SELECT id, missing FROM items WHERE path = ?').get(photo) as {
      id: number
      missing: number
    }
    expect(row.missing).toBe(0)

    // 模拟「删到回收站 → 标丢失 → 还原回原路径」
    unlinkSync(photo)
    markMissingByPath([photo])
    await makeJpeg(photo)

    const second = await importPaths([photo], () => undefined)
    expect(second.relinked).toBe(1)
    expect(second.skipped).toBe(0)
    const after = getDb().prepare('SELECT missing FROM items WHERE id = ?').get(row.id) as {
      missing: number
    }
    expect(after.missing).toBe(0)
  })
})
