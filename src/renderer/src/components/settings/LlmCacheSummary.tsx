import { Button } from '../ui'
import type { useLlmUsage } from './useLlmUsage'
import { Note, Section } from './shared'

/** 结果缓存概览：主区只留条数、命中与清除按钮，各能力明细收进高级设置 */
export function LlmCacheSummary({ usage }: { usage: ReturnType<typeof useLlmUsage> }) {
  const { cacheStats, cacheBusy, cacheMsg, clearLlmCache } = usage

  return (
    <Section
      title="结果缓存"
      hint={
        cacheStats && cacheStats.totalHits > 0
          ? `命中省下 ${cacheStats.totalHits} 次调用`
          : undefined
      }
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3 space-y-2">
        {cacheStats ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="fs-2 tabular-nums text-[var(--muted)]">
                已缓存 {cacheStats.entries} 条 · 命中 {cacheStats.totalHits} 次
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={cacheBusy}
                onClick={() => void clearLlmCache()}
              >
                {cacheBusy ? '清理中…' : '清除缓存'}
              </Button>
            </div>
            {cacheMsg && <Note>{cacheMsg}</Note>}
          </>
        ) : (
          <Note>正在读取缓存…</Note>
        )}
      </div>
    </Section>
  )
}
