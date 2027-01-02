import Progress from '../Progress'
import { Button } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmUsage } from './useLlmUsage'
import { Note, Section } from './shared'

/** 用量与限额概览：今日已用 + 进度条 + 熔断提示 + 重置按钮；阈值收进高级设置 */
export function LlmUsageSummary({ usage }: { usage: ReturnType<typeof useLlmUsage> }) {
  const { quota, resetQuotaUsage } = usage
  const { t } = useI18n()
  // 今日用量占比，用于进度条颜色分档
  const quotaRatio = quota ? quota.state.usedPhotos / Math.max(1, quota.settings.hardDaily) : 0

  return (
    <Section
      title={t('settings.llm.usageSection')}
      hint={
        quota && quota.verdict.level === 'circuit' ? (
          <span className="text-[var(--danger-text)]">{t('settings.llm.circuitOpen')}</span>
        ) : undefined
      }
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3">
        {quota ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="fs-2 text-[var(--muted)]">{t('settings.llm.usedToday')}</span>
              <span className="fs-3 tabular-nums text-[var(--text)]">
                {t('settings.llm.usedOf', { used: quota.state.usedPhotos, hard: quota.settings.hardDaily })}
                {quota.state.usedTokens > 0 && (
                  <span className="ml-2 fs-1 text-[var(--faint)]">
                    {(quota.state.usedTokens / 1000).toFixed(1)}k token
                  </span>
                )}
              </span>
            </div>
            <Progress
              value={Math.min(100, quotaRatio * 100)}
              label={t('settings.llm.usageProgress')}
              trackClassName="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]"
              barClassName="h-full rounded-full transition-[width]"
              barStyle={{
                background:
                  quotaRatio > 0.85
                    ? 'var(--danger)'
                    : quotaRatio > 0.6
                      ? 'var(--accent-strong)'
                      : 'var(--accent)'
              }}
            />
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                onClick={() => void resetQuotaUsage()}
              >
                {t('settings.llm.resetUsage')}
              </Button>
            </div>
          </>
        ) : (
          <Note>{t('settings.llm.loadingUsage')}</Note>
        )}
      </div>
    </Section>
  )
}
