import type { LlmStatus } from '@shared/llm'
import { Field } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmUsage } from './useLlmUsage'
import { Note } from './shared'
import { CAPABILITY_TITLE_KEY } from './llmText'

const DATA_DEST_KEYS = [
  'settings.llm.dataDest.local',
  'settings.llm.dataDest.autoTag',
  'settings.llm.dataDest.llm'
] as const

interface LlmAdvancedSectionProps {
  llm: LlmStatus
  usage: ReturnType<typeof useLlmUsage>
}

/** 大模型页高级设置：数据去向、用量阈值、缓存明细与链路说明，默认折叠 */
export function LlmAdvancedSection({ llm, usage }: LlmAdvancedSectionProps) {
  const { quota, cacheStats, saveQuotaPatch } = usage
  const { t } = useI18n()
  const cacheRows = cacheStats
    ? cacheStats.byCapability.filter((row) => row.entries > 0)
    : []

  return (
    <>
      <div className="space-y-1">
        <div className="fs-2 text-[var(--text)]">{t('settings.llm.dataDestTitle')}</div>
        {DATA_DEST_KEYS.map((key) => (
          <Note key={key}>{t(key)}</Note>
        ))}
        <Note>
          <span className="text-[var(--danger-text)]">{t('settings.llm.dataOutLabel')}</span>
          {t('settings.llm.dataOutBody')}
          <span className="ml-1 text-[var(--accent-text)]">{t('settings.llm.dataLocalLabel')}</span>
          {t('settings.llm.dataLocalBody', { note: t('settings.llm.chainLocalNote') })}
        </Note>
      </div>

      <div className="space-y-2">
        <div className="fs-2 text-[var(--text)]">{t('settings.llm.quotaSection')}</div>
        {quota ? (
          <div className="grid grid-cols-3 gap-2">
            <Field label={t('settings.llm.softPerBatchLabel')}>
              <input
                type="number"
                min={5}
                max={50}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label={t('settings.llm.softPerBatchLabel')}
                defaultValue={quota.settings.softPerBatch}
                onBlur={(event) =>
                  void saveQuotaPatch({ softPerBatch: Number(event.target.value) })
                }
              />
            </Field>
            <Field label={t('settings.llm.softDailyLabel')}>
              <input
                type="number"
                min={20}
                max={200}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label={t('settings.llm.softDailyLabel')}
                defaultValue={quota.settings.softDaily}
                onBlur={(event) =>
                  void saveQuotaPatch({ softDaily: Number(event.target.value) })
                }
              />
            </Field>
            <Field label={t('settings.llm.hardDailyLabel')}>
              <input
                type="number"
                min={50}
                max={500}
                className="input mt-1 h-7 w-full fs-2 tabular-nums"
                aria-label={t('settings.llm.hardDailyLabel')}
                defaultValue={quota.settings.hardDaily}
                onBlur={(event) => void saveQuotaPatch({ hardDaily: Number(event.target.value) })}
              />
            </Field>
          </div>
        ) : (
          <Note>{t('settings.llm.loadingUsage')}</Note>
        )}
        <Note>{t('settings.llm.quotaNote')}</Note>
      </div>

      <div className="space-y-2">
        <div className="fs-2 text-[var(--text)]">{t('settings.llm.cacheDetailTitle')}</div>
        {cacheStats ? (
          cacheRows.length > 0 ? (
            cacheRows.map((row) => {
              const cap = llm.capabilities.find((capability) => capability.id === row.capabilityId)
              return (
                <Note key={row.capabilityId}>
                  {t('settings.llm.cacheRow', {
                    title: cap ? t(CAPABILITY_TITLE_KEY[cap.id]) : row.capabilityId,
                    entries: row.entries,
                    hits: row.hits
                  })}
                </Note>
              )
            })
          ) : (
            <Note>{t('settings.llm.cacheEmpty')}</Note>
          )
        ) : (
          <Note>{t('settings.llm.loadingCache')}</Note>
        )}
        <Note>{t('settings.llm.cacheNote')}</Note>
      </div>

      <div className="space-y-1">
        <Note>{t('settings.llm.chainNote')}</Note>
        {llm.lastCall && (
          <Note>
            {t('settings.llm.lastCall', {
              status: llm.lastCall.ok ? t('settings.llm.callOk') : t('settings.llm.callFailed'),
              ms: llm.lastCall.latencyMs
            })}
          </Note>
        )}
      </div>
    </>
  )
}
