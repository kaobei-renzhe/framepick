import { SwitchRow } from '../ui'
import type { useLlmSettings } from './useLlmSettings'
import type { useLlmUsage } from './useLlmUsage'
import { LlmAdvancedSection } from './LlmAdvancedSection'
import { LlmCacheSummary } from './LlmCacheSummary'
import { LlmCapabilitiesSection } from './LlmCapabilitiesSection'
import { LlmModelsSection } from './LlmModelsSection'
import { LlmUsageSummary } from './LlmUsageSummary'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import { LLM_MAIN_SWITCH_DESC, LLM_MAIN_SWITCH_TIP } from './copy'

interface LlmPanelProps {
  state: ReturnType<typeof useLlmSettings>
  usage: ReturnType<typeof useLlmUsage>
}

/** 大模型页：主区（总开关 / 模型卡片 / 功能分配 / 用量概览 / 缓存概览）+ 默认折叠的高级设置 */
export function LlmPanel({ state, usage }: LlmPanelProps) {
  const { llm, saveLlm } = state

  return (
    <>
      <PanelIntro>给拾帧内部的 AI 能力配置模型服务；默认关闭，只有你点 AI 按钮才会调用。</PanelIntro>

      <Section
        title="模型服务"
        hint={
          llm
            ? llm.encryption === 'os'
              ? '密钥由系统加密保存'
              : '系统加密不可用'
            : undefined
        }
      >
        {!llm ? (
          <Note>读取配置中…</Note>
        ) : (
          <>
            <Card title={LLM_MAIN_SWITCH_TIP}>
              <SwitchRow
                label="启用 AI 能力（本机或自定义模型）"
                description={LLM_MAIN_SWITCH_DESC}
                checked={llm.settings.enabled}
                onChange={(next) => void saveLlm({ enabled: next })}
                toggleTitle={llm.settings.enabled ? '关闭大模型能力' : '开启大模型能力'}
              />
            </Card>
            {llm.encryption === 'unavailable' && (
              <Note tone="danger">
                系统加密不可用，已拒绝保存明文密钥；请先在系统里启用凭据保护。
              </Note>
            )}
            <LlmModelsSection state={state} />
          </>
        )}
      </Section>

      {llm && <LlmCapabilitiesSection llm={llm} state={state} />}

      <LlmUsageSummary usage={usage} />
      <LlmCacheSummary usage={usage} />

      <Collapsible>
        {llm ? <LlmAdvancedSection llm={llm} usage={usage} /> : <Note>读取配置中…</Note>}
      </Collapsible>
    </>
  )
}
