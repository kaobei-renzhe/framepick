import type { PickExportProgress, PickExportResult } from '@shared/types'
import { translate, type Locale } from '@shared/i18n'
import { formatBytes } from '../../lib/format'
import { getLocale } from '../../lib/i18n'

export const SPLIT_SUGGEST_COUNT = 300
export const SPLIT_SUGGEST_BYTES = 20 * 1024 * 1024

/** IPC 会把主进程异常的 message 包一层前缀，这里只按错误码子串识别取消 */
export function isExportCancelled(error: unknown): boolean {
  if (typeof error === 'string') return error.includes('EXPORT_CANCELLED')
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    return typeof message === 'string' && message.includes('EXPORT_CANCELLED')
  }
  return false
}

export function progressText(
  progress: PickExportProgress | null,
  locale: Locale = getLocale()
): string {
  if (!progress) return translate(locale, 'flow.pickbook.progressPreparing')
  if (progress.phase === 'compose') return translate(locale, 'flow.pickbook.progressCompose')
  if (progress.phase === 'write') return translate(locale, 'flow.pickbook.progressWrite')
  if (progress.phase === 'render') {
    return translate(locale, 'flow.pickbook.progressRender', {
      done: progress.done,
      total: progress.total
    })
  }
  return translate(locale, 'flow.pickbook.progressHtml')
}

/** 进度条百分比：PDF 按阶段分段（render 0–70 / compose 70–90 / write 90–100），HTML 保持原算法 */
export function exportPercent(progress: PickExportProgress | null): number {
  if (!progress || !progress.total) return 0
  const ratio = Math.max(0, Math.min(1, progress.done / progress.total))
  if (progress.phase === 'render') return Math.round(ratio * 70)
  if (progress.phase === 'compose') return 70 + Math.round(ratio * 20)
  if (progress.phase === 'write') return 90 + Math.round(ratio * 10)
  return Math.round(ratio * 100)
}

export function resultSummary(result: PickExportResult, locale: Locale = getLocale()): string {
  const size = formatBytes(result.bytes)
  if (result.format === 'pdf') {
    return translate(locale, 'flow.pickbook.resultPdf', {
      count: result.count,
      size,
      pages: result.pages ?? 1
    })
  }
  return translate(locale, 'flow.pickbook.resultHtml', { count: result.count, size })
}

export function pickExportNotice(result: PickExportResult, locale: Locale = getLocale()): string {
  const size = formatBytes(result.bytes)
  const failed = result.failed.length
    ? translate(locale, 'flow.pickbook.noticeFailed', { count: result.failed.length })
    : ''
  if (result.format === 'pdf') {
    const notice = translate(locale, 'flow.pickbook.noticePdf', {
      count: result.count,
      size,
      pages: result.pages ?? 1
    })
    return `${notice}${failed}`
  }
  return `${translate(locale, 'flow.pickbook.noticeHtml', { count: result.count, size })}${failed}`
}

export function shouldSuggestSplit(count: number, bytes: number): boolean {
  return count > SPLIT_SUGGEST_COUNT || bytes > SPLIT_SUGGEST_BYTES
}
