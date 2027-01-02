import { useEffect, useState } from 'react'
import type { LlmQuotaSettings, QuotaVerdict } from '@shared/quota'
import type { CacheStats } from '@shared/llm'
import { useI18n } from '../../hooks/useI18n'

export interface LlmQuotaSnapshot {
  settings: LlmQuotaSettings
  state: { usedPhotos: number; usedTokens: number; pausedUntil: number }
  verdict: QuotaVerdict
}

/** 大模型页的用量配额与结果缓存：只读快照 + 原有保存 / 重置 / 清除逻辑 */
export function useLlmUsage() {
  const { t } = useI18n()
  const [quota, setQuota] = useState<LlmQuotaSnapshot | null>(null)
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null)
  const [cacheBusy, setCacheBusy] = useState(false)
  const [cacheMsg, setCacheMsg] = useState('')

  useEffect(() => {
    void window.api
      .llmQuota()
      .then(setQuota)
      .catch(() => setQuota(null))
    void window.api
      .llmCacheStats()
      .then(setCacheStats)
      .catch(() => setCacheStats(null))
  }, [])

  /** 保存配额阈值后重新拉一次快照，保证界面与主进程一致 */
  const saveQuotaPatch = async (patch: Partial<LlmQuotaSettings>): Promise<void> => {
    try {
      await window.api.llmSaveQuota(patch)
      setQuota(await window.api.llmQuota())
    } catch {
      // 保存失败保留旧快照，不打断用户操作
    }
  }

  const resetQuotaUsage = async (): Promise<void> => {
    try {
      await window.api.llmResetQuota()
      setQuota(await window.api.llmQuota())
    } catch {
      // 同上
    }
  }

  /** 清空结果缓存后重新拉统计，让条数立刻归零 */
  const clearLlmCache = async (): Promise<void> => {
    if (cacheBusy) return
    setCacheBusy(true)
    setCacheMsg('')
    try {
      const removed = await window.api.llmCacheClear()
      setCacheStats(await window.api.llmCacheStats())
      setCacheMsg(
        removed > 0
          ? t('settings.llm.cacheCleared', { n: removed })
          : t('settings.llm.cacheAlreadyEmpty')
      )
    } catch {
      setCacheMsg(t('settings.llm.cacheClearFailed'))
    } finally {
      setCacheBusy(false)
    }
  }

  return { quota, cacheStats, cacheBusy, cacheMsg, saveQuotaPatch, resetQuotaUsage, clearLlmCache }
}
