import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ BrowserWindow: class {} }))

import {
  beginPickbookExport,
  cancelActivePickbook,
  isPickbookExporting,
  releasePickbookExport,
  writePickbookPdf,
  type PickbookPdfMeta
} from './pdf'

const dirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'framepick-pdf-test-'))
  dirs.push(dir)
  return dir
}

function meta(overrides: Partial<PickbookPdfMeta> = {}): PickbookPdfMeta {
  return {
    token: 'tok12345',
    title: '测试项目',
    client: '王女士',
    date: '2026-12-31',
    lang: 'zh',
    shots: [1, 2, 3].map((seq) => ({ seq, width: 1200, height: 800, b64: 'QUJD' })),
    ...overrides
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  releasePickbookExport()
  while (dirs.length) rmSync(dirs.pop() as string, { recursive: true, force: true })
})

describe('writePickbookPdf 编排', () => {
  it('成功写盘、无 .tmp 残留、进度顺序固定', async () => {
    const dir = tempDir()
    const outPath = join(dir, 'book.pdf')
    const progress: Array<{ phase?: string; done: number; total: number }> = []
    let receivedHtml = ''
    await writePickbookPdf(outPath, meta(), {
      onProgress: (p) => progress.push(p),
      renderPdf: async (html) => {
        receivedHtml = html
        return Buffer.from('%PDF-1.4 fake')
      }
    })
    expect(readFileSync(outPath).toString('utf8')).toBe('%PDF-1.4 fake')
    expect(existsSync(`${outPath}.tmp`)).toBe(false)
    expect(progress).toEqual([
      { phase: 'compose', done: 0, total: 1, current: '' },
      { phase: 'compose', done: 1, total: 1, current: '' },
      { phase: 'write', done: 0, total: 1, current: '' },
      { phase: 'write', done: 1, total: 1, current: '' }
    ])
    expect(receivedHtml).toContain('<!doctype html>')
    expect(receivedHtml).toContain('data:image/jpeg;base64,QUJD')
    expect(receivedHtml).toContain('测试项目')
    expect(receivedHtml).toContain('王女士')
    expect(isPickbookExporting()).toBe(false)
  })

  it('单飞锁：运行中再次调用抛「已有选片册正在生成」', async () => {
    const dir = tempDir()
    const pending = deferred<Buffer>()
    const first = writePickbookPdf(join(dir, 'a.pdf'), meta(), { renderPdf: () => pending.promise })
    await Promise.resolve()
    expect(isPickbookExporting()).toBe(true)
    await expect(
      writePickbookPdf(join(dir, 'b.pdf'), meta(), {
        renderPdf: async () => Buffer.from('%PDF-1.4')
      })
    ).rejects.toThrow('已有选片册正在生成，请稍候')
    pending.resolve(Buffer.from('%PDF-1.4 first'))
    await first
    expect(existsSync(join(dir, 'b.pdf'))).toBe(false)
    expect(isPickbookExporting()).toBe(false)
  })

  it('render 阶段取消（isCancelled 为真）立即拒绝且不调用 renderPdf', async () => {
    const dir = tempDir()
    const outPath = join(dir, 'cancel-render.pdf')
    let called = 0
    await expect(
      writePickbookPdf(outPath, meta(), {
        isCancelled: () => true,
        renderPdf: async () => {
          called++
          return Buffer.from('%PDF-1.4')
        }
      })
    ).rejects.toThrow(/^EXPORT_CANCELLED$/)
    expect(called).toBe(0)
    expect(existsSync(outPath)).toBe(false)
    expect(existsSync(`${outPath}.tmp`)).toBe(false)
    expect(isPickbookExporting()).toBe(false)
  })

  it('compose 阶段取消：cancelActivePickbook 返回 true，拒绝后清理并可立即重跑', async () => {
    const dir = tempDir()
    const outPath = join(dir, 'cancel-compose.pdf')
    const pending = deferred<Buffer>()
    const writing = writePickbookPdf(outPath, meta(), { renderPdf: () => pending.promise })
    await Promise.resolve()
    expect(cancelActivePickbook()).toBe(true)
    pending.reject(new Error('Object has been destroyed'))
    await expect(writing).rejects.toThrow(/^EXPORT_CANCELLED$/)
    expect(existsSync(outPath)).toBe(false)
    expect(existsSync(`${outPath}.tmp`)).toBe(false)
    expect(isPickbookExporting()).toBe(false)
    expect(cancelActivePickbook()).toBe(false)
    await writePickbookPdf(outPath, meta(), {
      renderPdf: async () => Buffer.from('%PDF-1.4 retry')
    })
    expect(existsSync(outPath)).toBe(true)
  })

  it('renderPdf 普通失败保留原错误且清理锁与临时文件', async () => {
    const dir = tempDir()
    const outPath = join(dir, 'fail.pdf')
    await expect(
      writePickbookPdf(outPath, meta(), {
        renderPdf: async () => {
          throw new Error('生成 PDF 失败：boom')
        }
      })
    ).rejects.toThrow('生成 PDF 失败：boom')
    expect(existsSync(outPath)).toBe(false)
    expect(existsSync(`${outPath}.tmp`)).toBe(false)
    expect(isPickbookExporting()).toBe(false)
  })

  it('写盘失败（父路径是文件）清理 .tmp 并释放锁', async () => {
    const dir = tempDir()
    const blocker = join(dir, 'blocker')
    writeFileSync(blocker, 'x')
    const outPath = join(blocker, 'nested', 'book.pdf')
    await expect(
      writePickbookPdf(outPath, meta(), {
        renderPdf: async () => Buffer.from('%PDF-1.4')
      })
    ).rejects.toThrow('写入选片册失败')
    expect(existsSync(`${outPath}.tmp`)).toBe(false)
    expect(isPickbookExporting()).toBe(false)
  })

  it('无活动导出时 cancelActivePickbook 返回 false', () => {
    expect(cancelActivePickbook()).toBe(false)
  })

  it('调用方预先持有 handle 时复用同一把锁，结束后释放', async () => {
    const dir = tempDir()
    const handle = beginPickbookExport()
    expect(isPickbookExporting()).toBe(true)
    const outPath = join(dir, 'prelocked.pdf')
    await writePickbookPdf(outPath, meta(), {
      handle,
      isCancelled: () => handle.cancelled,
      renderPdf: async () => Buffer.from('%PDF-1.4 locked')
    })
    expect(existsSync(outPath)).toBe(true)
    expect(isPickbookExporting()).toBe(false)
  })

  it('英文 meta 传给 renderPdf 的 HTML 使用英文文案', async () => {
    const dir = tempDir()
    const outPath = join(dir, 'en.pdf')
    let receivedHtml = ''
    await writePickbookPdf(outPath, meta({ lang: 'en' }), {
      renderPdf: async (html) => {
        receivedHtml = html
        return Buffer.from('%PDF-1.4 en')
      }
    })
    expect(receivedHtml).toContain('<html lang="en">')
    expect(receivedHtml).toContain('Selection Book')
    expect(receivedHtml).toContain('3 photos')
  })
})

describe('pickbook 超时保护', () => {
  it('预先创建目录也不影响成功写盘', async () => {
    const dir = tempDir()
    const nested = join(dir, 'nested', 'deeper')
    mkdirSync(nested, { recursive: true })
    const outPath = join(nested, 'book.pdf')
    await writePickbookPdf(outPath, meta(), {
      renderPdf: async () => Buffer.from('%PDF-1.4 nested')
    })
    expect(readFileSync(outPath, 'utf8')).toBe('%PDF-1.4 nested')
  })
})
