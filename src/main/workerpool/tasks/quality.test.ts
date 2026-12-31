import { afterAll, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import {
  laplacianVariance,
  measureSharpness,
  normalizeVariance,
  qualityTask,
  type SharpnessResult
} from './quality'

const dir = mkdtempSync(join(tmpdir(), 'framepick-quality-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function checkerboard(size: number): Uint8Array {
  const gray = new Uint8Array(size * size)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      gray[y * size + x] = (x + y) % 2 === 0 ? 255 : 0
    }
  }
  return gray
}

function ramp(size: number): Uint8Array {
  const gray = new Uint8Array(size * size)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) gray[y * size + x] = Math.round((x / (size - 1)) * 255)
  }
  return gray
}

async function writeGray(name: string, gray: Uint8Array, size: number, blur = 0): Promise<string> {
  const file = join(dir, name)
  let pipeline = sharp(Buffer.from(gray), { raw: { width: size, height: size, channels: 1 } })
  if (blur > 0) pipeline = pipeline.blur(blur)
  await pipeline.png().toFile(file)
  return file
}

describe('Laplacian 清晰度启发式', () => {
  it('边界安全：1×1 / 2×2 / 全黑 / 长度不足返回 0', () => {
    expect(laplacianVariance(new Uint8Array([128]), 1, 1)).toBe(0)
    expect(laplacianVariance(new Uint8Array(4), 2, 2)).toBe(0)
    expect(laplacianVariance(new Uint8Array(16), 4, 4)).toBe(0)
    expect(laplacianVariance(new Uint8Array(4), 3, 3)).toBe(0)
    expect(laplacianVariance(new Uint8Array(0), 0, 0)).toBe(0)
  })

  it('棋盘高频方差远高于平滑渐变/纯色', () => {
    const sharpArray = checkerboard(32)
    const smoothArray = ramp(32)
    const flat = new Uint8Array(32 * 32).fill(120)
    const high = laplacianVariance(sharpArray, 32, 32)
    const low = laplacianVariance(smoothArray, 32, 32)
    expect(high).toBeGreaterThan(low * 10)
    expect(laplacianVariance(flat, 32, 32)).toBe(0)
  })

  it('normalizeVariance 单调、0–100 且有边界', () => {
    expect(normalizeVariance(0)).toBe(0)
    expect(normalizeVariance(-100)).toBe(0)
    expect(normalizeVariance(Number.NaN)).toBe(0)
    expect(normalizeVariance(Number.POSITIVE_INFINITY)).toBe(0)
    expect(normalizeVariance(300)).toBe(50)
    expect(normalizeVariance(1000)).toBeGreaterThan(normalizeVariance(300))
    expect(normalizeVariance(1e9)).toBeLessThanOrEqual(100)
    expect(normalizeVariance(1e9)).toBeGreaterThan(99)
  })

  it('measureSharpness：清晰棋盘分数明显高于强模糊与纯色', async () => {
    const gray = checkerboard(96)
    const sharpFile = await writeGray('sharp.png', gray, 96)
    const blurFile = await writeGray('blur.png', gray, 96, 6)
    const flatFile = await writeGray('flat.png', new Uint8Array(96 * 96).fill(200), 96)

    const sharpResult = await measureSharpness(sharpFile)
    const blurResult = await measureSharpness(blurFile)
    const flatResult = await measureSharpness(flatFile)
    expect(sharpResult.method).toBe('laplacian')
    expect(sharpResult.score).toBeGreaterThan(80)
    expect(blurResult.score).toBeLessThan(sharpResult.score - 20)
    expect(flatResult.score).toBe(0)
  })

  it('qualityTask：参数校验 / 取消 / 进度与结果', async () => {
    const gray = checkerboard(96)
    const file = await writeGray('task.png', gray, 96)
    await expect(qualityTask({}, { reportProgress: () => undefined, isCancelled: () => false })).rejects.toThrow(
      '缺少图片路径'
    )
    await expect(
      qualityTask({ path: file }, { reportProgress: () => undefined, isCancelled: () => true })
    ).rejects.toMatchObject({ name: 'AbortError' })

    const progress: Array<[number, number]> = []
    const result = (await qualityTask(
      { path: file, maxEdge: 512 },
      { reportProgress: (done, total) => progress.push([done, total]), isCancelled: () => false }
    )) as SharpnessResult
    expect(result.method).toBe('laplacian')
    expect(result.score).toBeGreaterThan(80)
    expect(progress).toEqual([[1, 1]])
  })
})
