import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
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
const { startWatching, stopWatching } = await import('./watcher')

let root = ''
let photos = ''

async function makeJpeg(file: string): Promise<void> {
  await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 90, g: 120, b: 60 } } })
    .jpeg()
    .toFile(file)
}

async function waitFor(check: () => boolean, timeoutMs = 6000): Promise<boolean> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (check()) return true
    await new Promise((r) => setTimeout(r, 60))
  }
  return false
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lunaris-watcher-'))
  state.userData = join(root, 'userData')
  mkdirSync(state.userData, { recursive: true })
  openLibrary(join(root, 'Library'))
  photos = join(root, 'photos')
  mkdirSync(join(photos, 'trip'), { recursive: true })
})

afterEach(() => {
  stopWatching()
  closeLibrary()
  rmSync(root, { recursive: true, force: true })
})

describe('watcher · 目录级事件', () => {
  it('文件夹改名后自动对账：旧记录接回新路径，不靠手动刷新', async () => {
    await makeJpeg(join(photos, 'trip', 'a.jpg'))
    const result = await importPaths([photos], () => undefined)
    expect(result.added).toBe(1)

    const changes: Array<{ added: number; missing: number; relinked?: number }> = []
    startWatching((info) => changes.push(info))
    await new Promise((r) => setTimeout(r, 300))

    renameSync(join(photos, 'trip'), join(photos, 'trip2'))

    const ok = await waitFor(() => changes.length > 0)
    expect(ok).toBe(true)
    const row = getDb().prepare('SELECT path, missing FROM items').get() as {
      path: string
      missing: number
    }
    expect(row.path.endsWith(join('trip2', 'a.jpg'))).toBe(true)
    expect(row.missing).toBe(0)
    expect(changes[0].relinked).toBe(1)
  })

  it('文件夹移出监听范围后自动对账：标为丢失', async () => {
    await makeJpeg(join(photos, 'trip', 'a.jpg'))
    await importPaths([photos], () => undefined)
    const outside = join(root, 'outside')
    mkdirSync(outside, { recursive: true })

    const changes: Array<{ added: number; missing: number; relinked?: number }> = []
    startWatching((info) => changes.push(info))
    await new Promise((r) => setTimeout(r, 300))

    renameSync(join(photos, 'trip'), join(outside, 'trip'))
    const ok = await waitFor(() => changes.length > 0)
    expect(ok).toBe(true)
    const row = getDb().prepare('SELECT missing FROM items').get() as { missing: number }
    expect(row.missing).toBe(1)
    expect(changes[0].missing).toBe(1)
  })
})

