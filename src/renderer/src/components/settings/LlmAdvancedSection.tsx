import type { LlmStatus } from '@shared/llm'
import { Field } from '../ui'
import type { useLlmUsage } from './useLlmUsage'
import { Note } from './shared'
import {
  LLM_CACHE_NOTE,
  LLM_CHAIN_LOCAL_NOTE,
  LLM_CHAIN_NOTE,
  LLM_DATA_DESTINATIONS,
  LLM_QUOTA_NOTE
} from './copy'

interface LlmAdvancedSectionProps {
  llm: LlmStatus
  usage: ReturnType<typeof useLlmUsage>
}

/** 大模型页高级设置：数据去向、用量阈值、缓存明细与链路说明，默认折叠 */
export function LlmAdvancedSection({ llm, usage }: LlmAdvancedSectionProps) {
  const { quota, cacheStats, saveQuotaPatch } = usage
  const cacheRows = cacheStats
    ? cacheStats.byCapability.filter((row) => row.entries > 0)
    : []

  return (
    <>
      <div className="space-y-1">
        <div className="fs-2 text-[var(--text)]">能力与数据去向</div>
        {LLM_DATA_DESTINATIONS.map((line) => (
          <Note key={line}>{line}</Note>
        ))}
        <Note>
          <span className="text-[var(--danger-text)]">☁️ 会外发</span>
          ：上面这四项能力会把你配置的服务商调用起来，图片会发给该服务商。
          <span className="ml-1 text-[var(--accent-text)]">🖥 只在本机</span>：
          {LLM_CHAIN_LOCAL_NOTE}
        </Note>
      </div>

      <div className="space-y-2">
        <div className="fs-2 text-[var(--text)]">用量阈值</div>
        {quota ? (
          <div className="grid grid-cols-3 gap-2">
            <Field label="单次提醒（张）">
              <input
                type="number"
                min={5}
                max={50}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label="单次提醒（张）"
                defaultValue={quota.settings.softPerBatch}
                onBlur={(event) =>
                  void saveQuotaPatch({ softPerBatch: Number(event.target.value) })
                }
              />
            </Field>
            <Field label="今日提醒（张）">
              <input
                type="number"
                min={20}
                max={200}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label="今日提醒（张）"
                defaultValue={quota.settings.softDaily}
                onBlur={(event) =>
                  void saveQuotaPatch({ softDaily: Number(event.target.value) })
                }
              />
            </Field>
            <Field label="今日上限（张）">
              <input
                type="number"
                min={50}
                max={500}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label="今日上限（张）"
                defaultValue={quota.settings.hardDaily}
                onBlur={(event) => void saveQuotaPatch({ hardDaily: Number(event.target.value) })}
              />
            </Field>
          </div>
        ) : (
          <Note>正在读取用量…</Note>
        )}
        <Note>{LLM_QUOTA_NOTE}</Note>
      </div>

      <div className="space-y-2">
        <div className="fs-2 text-[var(--text)]">各能力缓存明细</div>
        {cacheStats ? (
          cacheRows.length > 0 ? (
            cacheRows.map((row) => (
              <Note key={row.capabilityId}>
                {llm.capabilities.find((capability) => capability.id === row.capabilityId)?.title ??
                  row.capabilityId}
                {' · '}
                {row.entries} 条 / 命中 {row.hits} 次
              </Note>
            ))
          ) : (
            <Note>暂无各能力缓存明细。</Note>
          )
        ) : (
          <Note>正在读取缓存…</Note>
        )}
        <Note>{LLM_CACHE_NOTE}</Note>
      </div>

      <div className="space-y-1">
        <Note>{LLM_CHAIN_NOTE}</Note>
        {llm.lastCall && (
          <Note>
            上次调用：{llm.lastCall.ok ? '成功' : '失败'} · {llm.lastCall.latencyMs} ms
          </Note>
        )}
      </div>
    </>
  )
}
