import Progress from '../Progress'
import { Button } from '../ui'
import type { useLlmUsage } from './useLlmUsage'
import { Note, Section } from './shared'

/** 用量与限额概览：今日已用 + 进度条 + 熔断提示 + 重置按钮；阈值收进高级设置 */
export function LlmUsageSummary({ usage }: { usage: ReturnType<typeof useLlmUsage> }) {
  const { quota, resetQuotaUsage } = usage
  // 今日用量占比，用于进度条颜色分档
  const quotaRatio = quota ? quota.state.usedPhotos / Math.max(1, quota.settings.hardDaily) : 0

  return (
    <Section
      title="用量与限额"
      hint={
        quota && quota.verdict.level === 'circuit' ? (
          <span className="text-[var(--danger-text)]">已熔断，稍后自动恢复</span>
        ) : undefined
      }
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3">
        {quota ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="fs-2 text-[var(--muted)]">今日已用</span>
              <span className="fs-3 tabular-nums text-[var(--text)]">
                {quota.state.usedPhotos} / {quota.settings.hardDaily} 张
                {quota.state.usedTokens > 0 && (
                  <span className="ml-2 fs-1 text-[var(--faint)]">
                    {(quota.state.usedTokens / 1000).toFixed(1)}k token
                  </span>
                )}
              </span>
            </div>
            <Progress
              value={Math.min(100, quotaRatio * 100)}
              label="今日 AI 用量"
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
                重置今日用量
              </Button>
            </div>
          </>
        ) : (
          <Note>正在读取用量…</Note>
        )}
      </div>
    </Section>
  )
}
