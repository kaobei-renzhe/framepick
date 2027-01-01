import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { verifyWrittenFile } from './verify'

let root = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'framepick-verify-'))
})

afterEach(async () => {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      rmSync(root, { recursive: true, force: true })
      break
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 30))
    }
  }
})

describe('verifyWrittenFile', () => {
  it('jpeg 文件回读通过并返回实际宽高与字节数', async () => {
    const file = join(root, 'a.jpg')
    await sharp({ create: { width: 120, height: 80, channels: 3, background: '#336699' } })
      .jpeg({ quality: 88 })
      .toFile(file)
    const result = await verifyWrittenFile(file, { mode: 'jpeg', sourcePath: file })
    expect(result).toMatchObject({ ok: true, width: 120, height: 80, reason: null })
    expect(result.bytes).toBeGreaterThan(0)
  })

  it('png 与 webp 通过；格式与 mode 不匹配时判格式不符', async () => {
    const png = join(root, 'a.png')
    const webp = join(root, 'a.webp')
    await sharp({ create: { width: 64, height: 48, channels: 3, background: '#884422' } }).png().toFile(png)
    await sharp({ create: { width: 64, height: 48, channels: 3, background: '#224488' } }).webp().toFile(webp)
    expect(await verifyWrittenFile(png, { mode: 'png', sourcePath: png })).toMatchObject({
      ok: true,
      width: 64,
      height: 48
    })
    expect(await verifyWrittenFile(webp, { mode: 'webp', sourcePath: webp })).toMatchObject({
      ok: true,
      width: 64,
      height: 48
    })
    const mismatch = await verifyWrittenFile(png, { mode: 'jpeg', sourcePath: png })
    expect(mismatch.ok).toBe(false)
    expect(mismatch.reason).toBe('格式不符')
  })

  it('copy 模式大小一致通过（宽高 null），大小不一致失败', async () => {
    const source = join(root, 'source.bin')
    const copied = join(root, 'copied.bin')
    const changed = join(root, 'changed.bin')
    writeFileSync(source, Buffer.alloc(2345, 7))
    writeFileSync(copied, Buffer.alloc(2345, 7))
    writeFileSync(changed, Buffer.alloc(1000, 7))
    expect(await verifyWrittenFile(copied, { mode: 'copy', sourcePath: source })).toEqual({
      ok: true,
      bytes: 2345,
      width: null,
      height: null,
      reason: null
    })
    const bad = await verifyWrittenFile(changed, { mode: 'copy', sourcePath: source })
    expect(bad.ok).toBe(false)
    expect(bad.reason).toBe('与源文件大小不一致')
  })

  it('空文件失败（文件为空）', async () => {
    const file = join(root, 'empty.jpg')
    writeFileSync(file, Buffer.alloc(0))
    const result = await verifyWrittenFile(file, { mode: 'jpeg', sourcePath: file })
    expect(result).toEqual({
      ok: false,
      bytes: 0,
      width: null,
      height: null,
      reason: '文件为空'
    })
  })

  it('文件不存在失败（文件不存在）', async () => {
    const file = join(root, 'missing.jpg')
    const result = await verifyWrittenFile(file, { mode: 'jpeg', sourcePath: file })
    expect(result).toEqual({
      ok: false,
      bytes: 0,
      width: null,
      height: null,
      reason: '文件不存在'
    })
  })

  it('坏内容（非图片字节）失败（无法解码）', async () => {
    const file = join(root, 'bad.jpg')
    writeFileSync(file, Buffer.from('not-a-real-jpeg'))
    const result = await verifyWrittenFile(file, { mode: 'jpeg', sourcePath: file })
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('无法解码')
    expect(result.bytes).toBe(15)
  })
})
