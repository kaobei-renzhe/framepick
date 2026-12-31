import type { PickExportProgress, PickExportResult } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { PICKBOOK_UI_COPY } from './copy'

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

export function progressText(progress: PickExportProgress | null): string {
  if (!progress) return PICKBOOK_UI_COPY.progressPreparing
  if (progress.phase === 'compose') return PICKBOOK_UI_COPY.progressCompose
  if (progress.phase === 'write') return PICKBOOK_UI_COPY.progressWrite
  if (progress.phase === 'render') return PICKBOOK_UI_COPY.progressRender(progress.done, progress.total)
  return PICKBOOK_UI_COPY.progressHtml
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

export function resultSummary(result: PickExportResult): string {
  const size = formatBytes(result.bytes)
  if (result.format === 'pdf') return PICKBOOK_UI_COPY.resultPdf(result.count, size, result.pages ?? 1)
  return PICKBOOK_UI_COPY.resultHtml(result.count, size)
}

export function pickExportNotice(result: PickExportResult): string {
  const size = formatBytes(result.bytes)
  const failed = result.failed.length ? PICKBOOK_UI_COPY.noticeFailed(result.failed.length) : ''
  if (result.format === 'pdf') {
    return `${PICKBOOK_UI_COPY.noticePdf(result.count, size, result.pages ?? 1)}${failed}`
  }
  return `${PICKBOOK_UI_COPY.noticeHtml(result.count, size)}${failed}`
}

export function shouldSuggestSplit(count: number, bytes: number): boolean {
  return count > SPLIT_SUGGEST_COUNT || bytes > SPLIT_SUGGEST_BYTES
}
