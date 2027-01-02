import { Button } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmUsage } from './useLlmUsage'
import { Note, Section } from './shared'

/** 结果缓存概览：主区只留条数、命中与清除按钮，各能力明细收进高级设置 */
export function LlmCacheSummary({ usage }: { usage: ReturnType<typeof useLlmUsage> }) {
  const { cacheStats, cacheBusy, cacheMsg, clearLlmCache } = usage
  const { t } = useI18n()

  return (
    <Section
      title={t('settings.llm.cacheSection')}
      hint={
        cacheStats && cacheStats.totalHits > 0
          ? t('settings.llm.cacheSaved', { n: cacheStats.totalHits })
          : undefined
      }
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3 space-y-2">
        {cacheStats ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="fs-2 tabular-nums text-[var(--muted)]">
                {t('settings.llm.cacheLine', {
                  entries: cacheStats.entries,
                  hits: cacheStats.totalHits
                })}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={cacheBusy}
                onClick={() => void clearLlmCache()}
              >
                {cacheBusy ? t('settings.llm.clearing') : t('settings.llm.clearCache')}
              </Button>
            </div>
            {cacheMsg && <Note>{cacheMsg}</Note>}
          </>
        ) : (
          <Note>{t('settings.llm.loadingCache')}</Note>
        )}
      </div>
    </Section>
  )
}
