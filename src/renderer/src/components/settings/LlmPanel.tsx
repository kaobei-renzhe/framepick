import { SwitchRow } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmSettings } from './useLlmSettings'
import type { useLlmUsage } from './useLlmUsage'
import { LlmAdvancedSection } from './LlmAdvancedSection'
import { LlmCacheSummary } from './LlmCacheSummary'
import { LlmCapabilitiesSection } from './LlmCapabilitiesSection'
import { LlmModelsSection } from './LlmModelsSection'
import { LlmUsageSummary } from './LlmUsageSummary'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'

interface LlmPanelProps {
  state: ReturnType<typeof useLlmSettings>
  usage: ReturnType<typeof useLlmUsage>
}

/** 大模型页：主区（总开关 / 模型卡片 / 功能分配 / 用量概览 / 缓存概览）+ 默认折叠的高级设置 */
export function LlmPanel({ state, usage }: LlmPanelProps) {
  const { llm, saveLlm } = state
  const { t } = useI18n()

  return (
    <>
      <PanelIntro>{t('settings.llm.purpose')}</PanelIntro>

      <Section
        title={t('settings.llm.serviceSection')}
        hint={
          llm
            ? llm.encryption === 'os'
              ? t('settings.llm.keyEncrypted')
              : t('settings.llm.keyEncryptionUnavailable')
            : undefined
        }
      >
        {!llm ? (
          <Note>{t('settings.llm.loadingConfig')}</Note>
        ) : (
          <>
            <Card title={t('settings.llm.mainSwitchTip')}>
              <SwitchRow
                label={t('settings.llm.enableLabel')}
                description={t('settings.llm.mainSwitchDesc')}
                checked={llm.settings.enabled}
                onChange={(next) => void saveLlm({ enabled: next })}
                toggleTitle={llm.settings.enabled ? t('settings.llm.toggleOff') : t('settings.llm.toggleOn')}
              />
            </Card>
            {llm.encryption === 'unavailable' && (
              <Note tone="danger">{t('settings.llm.encryptionBlocked')}</Note>
            )}
            <LlmModelsSection state={state} />
          </>
        )}
      </Section>

      {llm && <LlmCapabilitiesSection llm={llm} state={state} />}

      <LlmUsageSummary usage={usage} />
      <LlmCacheSummary usage={usage} />

      <Collapsible>
        {llm ? (
          <LlmAdvancedSection llm={llm} usage={usage} />
        ) : (
          <Note>{t('settings.llm.loadingConfig')}</Note>
        )}
      </Collapsible>
    </>
  )
}
