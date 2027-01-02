import type { LlmErrorCode } from '@shared/llm'
import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from './i18n'

/** 错误码 → 用户能看懂的下一步（不给技术黑话） */
const HINT_KEYS: Partial<Record<LlmErrorCode, MessageKey>> = {
  not_configured: 'llm.hint.not_configured',
  auth: 'llm.hint.auth',
  rate_limit: 'llm.hint.rate_limit',
  timeout: 'llm.hint.timeout',
  network: 'llm.hint.network',
  bad_request: 'llm.hint.bad_request',
  bad_response: 'llm.hint.bad_response',
  cancelled: 'llm.hint.cancelled',
  quota_exceeded: 'llm.hint.quota_exceeded'
}

export function llmHint(
  code: LlmErrorCode,
  message: string,
  locale: Locale = getLocale()
): string {
  const key = HINT_KEYS[code]
  return key ? translate(locale, key) : message
}
