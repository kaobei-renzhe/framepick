import type { LlmStatus } from '@shared/llm'
import { Select } from '../ui'
import type { useLlmSettings } from './useLlmSettings'
import { Card, Note, Section } from './shared'
import { LLM_CAPABILITY_SHORT, LLM_ROUTE_NOTE } from './copy'

interface LlmCapabilitiesSectionProps {
  llm: LlmStatus
  state: ReturnType<typeof useLlmSettings>
}

/** 功能分配：五能力行 = 标题 + 短说明 + 路由下拉 + 能力开关 */
export function LlmCapabilitiesSection({ llm, state }: LlmCapabilitiesSectionProps) {
  return (
    <Section title="功能分配">
      <Note>{LLM_ROUTE_NOTE}</Note>
      <Card className="space-y-3">
        {llm.capabilities.map((capability) => {
          const short = LLM_CAPABILITY_SHORT[capability.id] ?? capability.description
          const routeOptions = [
            { value: '', label: '跟随默认' },
            ...llm.settings.models.map((model) => ({
              value: model.id,
              label: `${model.name}（${model.locality === 'local' ? '本机' : '外部'}）${
                model.vision ? '' : ' · 无视觉'
              }`
            }))
          ]
          return (
            <div key={capability.id} className="flex items-start gap-2">
              <div
                className="min-w-0 flex-1"
                title={
                  capability.id === 'photo.autoTag'
                    ? '这里的路由只影响自定义模型分类；默认分类仍走本机零样本。'
                    : undefined
                }
              >
                <div className="fs-2 text-[var(--text)]">
                  {capability.title}
                  {capability.maxItems ? (
                    <span className="fs-1 text-[var(--faint)]">
                      {' '}
                      · 一次最多 {capability.maxItems} 张
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 fs-2 leading-[1.55] text-[var(--faint)]">{short}</div>
                {capability.modelName && (
                  <div className="mt-0.5 fs-1 leading-4 text-[var(--faint)]">
                    当前：{capability.modelName} ·{' '}
                    {capability.modelLocality === 'local'
                      ? '本机，不计额度'
                      : '外部，计入额度'}
                    {!capability.keyReady ? ' · 未存 Key' : ''}
                  </div>
                )}
                {!capability.vision && capability.modelName && (
                  <div className="mt-0.5 fs-1 leading-4 text-[var(--warn)]">
                    「{capability.modelName}」看不了图，这个功能会不可用
                  </div>
                )}
              </div>
              <Select
                className="w-[150px] shrink-0"
                aria-label={`${capability.title} 路由`}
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
                title={capability.enabled ? '关闭这个能力' : '开启这个能力'}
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
