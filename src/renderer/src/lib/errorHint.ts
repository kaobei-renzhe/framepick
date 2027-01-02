import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from './i18n'

/** 错误关键词 → 用户能看懂的话 + 下一步（一句话，塞得进纯文本 toast） */
const HINTS: Array<{ keywords: string[]; hintKey: MessageKey }> = [
  {
    keywords: ['heic', 'heif', 'hevc'],
    hintKey: 'error.hint.heic'
  },
  {
    keywords: ['enospc', '空间不足', 'no space'],
    hintKey: 'error.hint.noSpace'
  },
  {
    keywords: ['eacces', 'permission denied', '拒绝访问'],
    hintKey: 'error.hint.permission'
  },
  {
    keywords: ['模型下载', '下载失败', 'download'],
    hintKey: 'error.hint.modelDownload'
  },
  {
    keywords: ['econnreset', 'etimedout', 'enotfound', '网络', 'network'],
    hintKey: 'error.hint.network'
  }
]

/** 用户主动取消不算错误：保持原文，别翻译成"失败" */
const CANCEL_KEYWORDS = ['取消', 'cancelled', 'abort']

/** 原始错误 → 用户能看懂的话 + 下一步（一句话，塞得进 toast） */
export function friendlyError(raw: string, locale: Locale = getLocale()): string {
  const text = String(raw ?? '')
  const lower = text.toLowerCase()
  // 取消优先判定：否则"模型下载已取消"会被翻译成下载失败
  if (CANCEL_KEYWORDS.some((keyword) => lower.includes(keyword))) return text
  const rule = HINTS.find((entry) => entry.keywords.some((keyword) => lower.includes(keyword)))
  return rule ? translate(locale, rule.hintKey) : text
}

/** 从 unknown 错误里取出干净的文本：剥 IPC 前缀 + 剥 Error: 前缀 */
export function errorText(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? (error as { message?: unknown }).message
      : error
  return String(message ?? '')
    .replace(/^Error invoking remote method '[^']+':\s*/, '')
    .replace(/^Error:\s*/, '')
}

/** 一步到位：unknown 错误 → 可直接 notify 的人话 */
export function explainError(error: unknown, locale: Locale = getLocale()): string {
  return friendlyError(errorText(error), locale)
}
