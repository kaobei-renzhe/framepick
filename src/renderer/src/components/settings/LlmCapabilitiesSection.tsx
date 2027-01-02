import type { LlmStatus } from '@shared/llm'
import { Select } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmSettings } from './useLlmSettings'
import { Card, Note, Section } from './shared'
import { CAPABILITY_SHORT_KEY, CAPABILITY_TITLE_KEY } from './llmText'

interface LlmCapabilitiesSectionProps {
  llm: LlmStatus
  state: ReturnType<typeof useLlmSettings>
}

/** 功能分配：五能力行 = 标题 + 短说明 + 路由下拉 + 能力开关 */
export function LlmCapabilitiesSection({ llm, state }: LlmCapabilitiesSectionProps) {
  const { t } = useI18n()
  return (
    <Section title={t('settings.llm.routeSection')}>
      <Note>{t('settings.llm.routeNote')}</Note>
      <Card className="space-y-3">
        {llm.capabilities.map((capability) => {
          const title = t(CAPABILITY_TITLE_KEY[capability.id])
          const short = t(CAPABILITY_SHORT_KEY[capability.id]) ?? capability.description
          const routeOptions = [
            { value: '', label: t('settings.llm.followDefault') },
            ...llm.settings.models.map((model) => ({
              value: model.id,
              label: t('settings.llm.routeOption', {
                name: model.name,
                locality:
                  model.locality === 'local'
                    ? t('settings.llm.localityLocal')
                    : t('settings.llm.localityExternal'),
                suffix: model.vision ? '' : t('settings.llm.routeNoVision')
              })
            }))
          ]
          return (
            <div key={capability.id} className="flex items-start gap-2">
              <div
                className="min-w-0 flex-1"
                title={
                  capability.id === 'photo.autoTag'
                    ? t('settings.llm.autoTagRouteTip')
                    : undefined
                }
              >
                <div className="fs-2 text-[var(--text)]">
                  {title}
                  {capability.maxItems ? (
                    <span className="fs-1 text-[var(--faint)]">
                      {t('settings.llm.maxItemsSuffix', { n: capability.maxItems })}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 fs-2 leading-[1.55] text-[var(--faint)]">{short}</div>
                {capability.modelName && (
                  <div className="mt-0.5 fs-1 leading-4 text-[var(--faint)]">
                    {t('settings.llm.currentRoute', {
                      name: capability.modelName,
                      locality:
                        capability.modelLocality === 'local'
                          ? t('settings.llm.routeLocal')
                          : t('settings.llm.routeExternal')
                    })}
                    {!capability.keyReady ? t('settings.llm.routeKeyMissing') : ''}
                  </div>
                )}
                {!capability.vision && capability.modelName && (
                  <div className="mt-0.5 fs-1 leading-4 text-[var(--warn)]">
                    {t('settings.llm.visionBlocked', { name: capability.modelName })}
                  </div>
                )}
              </div>
              <Select
                className="w-[150px] shrink-0"
                aria-label={t('settings.llm.routeAria', { name: title })}
                value={llm.settings.routing[capability.id] ?? ''}
                onChange={(value) => void state.setRouting(capability.id, value)}
                options={routeOptions}
              />
              <button
                type="button"
                className={`mt-1 w-[34px] h-[19px] rounded-full relative shrink-0 transition-colors ${
                  capability.enabled ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
                }`}
                onClick={() => void state.toggleCapability(capability.id)}
                aria-pressed={capability.enabled}
                title={capability.enabled ? t('settings.llm.capabilityOff') : t('settings.llm.capabilityOn')}
              >
                <span
                  className={`absolute top-[2px] w-[15px] h-[15px] rounded-full bg-white transition-all ${
                    capability.enabled ? 'left-[17px]' : 'left-[2px]'
                  }`}
                />
              </button>
            </div>
          )
        })}
      </Card>
    </Section>
  )
}
