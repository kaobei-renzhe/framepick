import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PICK_WATERMARK_DEFAULT } from '../shared/pick'

const fault = vi.hoisted(() => ({ mode: '' as '' | 'write' | 'copy', target: '', code: '' }))

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  const makeError = (): NodeJS.ErrnoException => {
    const error = new Error(`${fault.code}: simulated fault`) as NodeJS.ErrnoException
    error.code = fault.code
    return error
  }
  const writeFileMock = (async (...args: unknown[]) => {
    if (fault.mode === 'write' && String(args[0]).includes(fault.target)) throw makeError()
    return (actual.writeFile as (...rest: unknown[]) => Promise<void>)(...args)
  }) as unknown as typeof actual.writeFile
  const copyFileMock = (async (src: string, dest: string) => {
    if (fault.mode === 'copy' && String(dest).includes(fault.target)) throw makeError()
    return actual.copyFile(src, dest)
  }) as unknown as typeof actual.copyFile
  return { ...actual, writeFile: writeFileMock, copyFile: copyFileMock }
})

vi.mock('electron', () => ({ app: { getPath: () => process.cwd() } }))
vi.mock('./logger', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { exportFinalsTo } = await import('./finals')

const baseInput = {
  itemIds: [1, 2],
  mode: 'jpeg' as const,
  maxEdge: null,
  quality: 90,
  naming: 'original' as const,
  prefix: '',
  watermark: '',
  watermarkStyle: PICK_WATERMARK_DEFAULT,
  keepMetadata: false,
  collision: 'rename' as const
}

let root = ''
let sourceA = ''
let sourceB = ''

beforeEach(async () => {
  fault.mode = ''
  fault.target = ''
  fault.code = ''
  root = mkdtempSync(join(tmpdir(), 'framepick-finals-faults-'))
  sourceA = join(root, 'A.jpg')
  sourceB = join(root, 'B.jpg')
  for (const [file, color] of [
    [sourceA, '#4a6fa5'],
    [sourceB, '#a56f4a']
  ] as const) {
    await sharp({ create: { width: 160, height: 120, channels: 3, background: color } })
      .jpeg({ quality: 90 })
      .toFile(file)
  }
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 30 })
})

const sources = () => [
  { id: 1, name: 'A.jpg', path: sourceA, file: sourceA },
  { id: 2, name: 'B.jpg', path: sourceB, file: sourceB }
]

describe('exportFinalsTo 故障注入', () => {
  it('render 磁盘满（ENOSPC）：失败列表显示中文原因，无 .part / 目标残留，另一张继续成功', async () => {
    fault.mode = 'write'
    fault.target = 'A.jpg.part'
    fault.code = 'ENOSPC'
    const dir = join(root, 'out-enospc')
    const result = await exportFinalsTo(baseInput, dir, sources())
    expect(result.count).toBe(1)
    expect(result.files.map((file) => file.file)).toEqual(['B.jpg'])
    expect(result.failed).toEqual([
      { id: 1, name: 'A.jpg', message: '磁盘空间不足（ENOSPC）' }
    ])
    expect(readdirSync(dir).sort()).toEqual(['B.jpg'])
    expect(existsSync(join(dir, 'A.jpg'))).toBe(false)
  })

  it('render 权限拒绝（EACCES）：失败列表显示中文原因，其余张成功', async () => {
    fault.mode = 'write'
    fault.target = 'A.jpg.part'
    fault.code = 'EACCES'
    const dir = join(root, 'out-eacces')
    const result = await exportFinalsTo(baseInput, dir, sources())
    expect(result.count).toBe(1)
    expect(result.failed).toEqual([
      { id: 1, name: 'A.jpg', message: '没有权限写入该位置（EACCES）' }
    ])
    expect(readdirSync(dir).sort()).toEqual(['B.jpg'])
  })

  it('copy 模式磁盘满（ENOSPC）：无 .part 残留，另一张成功', async () => {
    fault.mode = 'copy'
    fault.target = 'A.jpg.part'
    fault.code = 'ENOSPC'
    const dir = join(root, 'out-copy')
    const result = await exportFinalsTo({ ...baseInput, mode: 'copy' }, dir, sources())
    expect(result.count).toBe(1)
    expect(result.failed).toEqual([
      { id: 1, name: 'A.jpg', message: '磁盘空间不足（ENOSPC）' }
    ])
    expect(readdirSync(dir).sort()).toEqual(['B.jpg'])
    expect(existsSync(join(dir, 'A.jpg.part'))).toBe(false)
  })

  it('中途外接盘拔出（全部 ENOENT）：整体抛错且目录无残留文件', async () => {
    fault.mode = 'write'
    fault.target = '.part'
    fault.code = 'ENOENT'
    const dir = join(root, 'out-gone')
    await expect(exportFinalsTo(baseInput, dir, sources())).rejects.toThrow('所有照片都没能导出')
    expect(existsSync(dir)).toBe(true)
    expect(readdirSync(dir)).toEqual([])
  })
})
