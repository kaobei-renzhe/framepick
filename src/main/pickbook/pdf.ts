import { existsSync, mkdirSync, unlinkSync } from 'node:fs'
import { rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { PickbookLocale, PickExportProgress } from '../../shared/types'
import { buildPickbookHtml, type PickbookShot } from './html'
import { cancelActivePrint, printHtmlToPdf } from './print'

export const PICKBOOK_CANCELLED = 'EXPORT_CANCELLED'

export interface PickbookExportHandle {
  cancelled: boolean
}

export interface PickbookPdfMeta {
  token: string
  title: string
  client: string
  date: string
  lang: PickbookLocale
  shots: PickbookShot[]
}

export interface WritePickbookPdfOptions {
  onProgress?: (progress: PickExportProgress) => void
  isCancelled?: () => boolean
  /** 测试注入；缺省用隐藏窗口 printToPDF */
  renderPdf?: (html: string) => Promise<Buffer>
  /** 调用方在渲染阶段已持有单飞锁时传入 */
  handle?: PickbookExportHandle
}

let active: PickbookExportHandle | null = null

export function isPickbookExporting(): boolean {
  return active !== null
}

/** 同一时刻只允许一个 PDF 导出：渲染阶段就要拿锁，取消按钮才能在 render 阶段生效 */
export function beginPickbookExport(): PickbookExportHandle {
  if (active) throw new Error('已有选片册正在生成，请稍候')
  const handle: PickbookExportHandle = { cancelled: false }
  active = handle
  return handle
}

export function releasePickbookExport(handle?: PickbookExportHandle): void {
  if (!active) return
  if (handle && active !== handle) return
  active = null
}

export function cancelActivePickbook(): boolean {
  if (!active) return false
  active.cancelled = true
  cancelActivePrint()
  return true
}

function cancelledError(): Error {
  return new Error(PICKBOOK_CANCELLED)
}

/**
 * 构建选片册 HTML → 出 PDF → 临时文件 + rename 原子写。
 * 取消或失败都不留输出文件与 .tmp；最后统一释放单飞锁。
 */
export async function writePickbookPdf(
  outPath: string,
  meta: PickbookPdfMeta,
  opts: WritePickbookPdfOptions = {}
): Promise<void> {
  const handle = opts.handle ?? beginPickbookExport()
  if (active !== handle) throw new Error('已有选片册正在生成，请稍候')
  const isCancelled = (): boolean => handle.cancelled || Boolean(opts.isCancelled?.())
  const temp = `${outPath}.tmp`
  const assertActive = (): void => {
    if (isCancelled()) throw cancelledError()
  }
  try {
    assertActive()
    opts.onProgress?.({ phase: 'compose', done: 0, total: 1, current: '' })
    const html = buildPickbookHtml(meta)
    assertActive()
    let pdf: Buffer
    try {
      pdf = await (opts.renderPdf ?? printHtmlToPdf)(html)
    } catch (error) {
      if (isCancelled()) throw cancelledError()
      throw error
    }
    assertActive()
    opts.onProgress?.({ phase: 'compose', done: 1, total: 1, current: '' })
    opts.onProgress?.({ phase: 'write', done: 0, total: 1, current: '' })
    try {
      mkdirSync(dirname(outPath), { recursive: true })
      await writeFile(temp, pdf)
      await rename(temp, outPath)
    } catch (error) {
      if (isCancelled()) throw cancelledError()
      throw new Error(`写入选片册失败：${(error as Error).message}`)
    }
    opts.onProgress?.({ phase: 'write', done: 1, total: 1, current: '' })
  } finally {
    if (active === handle) active = null
    try {
      if (existsSync(temp)) unlinkSync(temp)
    } catch {
      /* 清理失败不影响结果 */
    }
  }
}
