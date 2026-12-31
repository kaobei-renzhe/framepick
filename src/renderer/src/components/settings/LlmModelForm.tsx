import { LLM_MODEL_PRESETS, isLocalBaseUrl, type LlmStatus } from '@shared/llm'
import { Button, Field, Select } from '../ui'
import type { LlmModelDraft } from './llmDraft'
import { Note } from './shared'
import {
  LLM_MAX_TOKENS_DESC,
  LLM_MAX_TOKENS_LABEL,
  LLM_MAX_TOKENS_PLACEHOLDER,
  LLM_TEMPERATURE_DESC,
  LLM_TEMPERATURE_LABEL,
  LLM_TEMPERATURE_PLACEHOLDER
} from './copy'

const PRESET_OPTIONS = [
  { value: '', label: '自定义' },
  ...LLM_MODEL_PRESETS.map((preset) => ({ value: preset.id, label: preset.label }))
]

interface LlmModelFormProps {
  llm: LlmStatus
  editing: string | 'new'
  form: LlmModelDraft
  keyDrafts: Record<string, string>
  keyBusyId: string | null
  onPatch: (patch: Partial<LlmModelDraft>) => void
  onKeyDraft: (modelId: string, value: string) => void
  onCancel: () => void
  onSave: () => void
  onSaveKey: (modelId: string) => void
  onClearKey: (modelId: string) => void
}

/** 模型编辑表单：技术字段与 API Key 都在这里，主区卡片不展开 */
export function LlmModelForm({
  llm,
  editing,
  form,
  keyDrafts,
  keyBusyId,
  onPatch,
  onKeyDraft,
  onCancel,
  onSave,
  onSaveKey,
  onClearKey
}: LlmModelFormProps) {
  const existing = editing === 'new' ? null : llm.settings.models.find((item) => item.id === editing)
  const isLocal = existing ? existing.locality === 'local' : isLocalBaseUrl(form.baseUrl.trim())
  const keyHint = existing ? llm.keyHints[existing.id] : null
  const currentPresetId = LLM_MODEL_PRESETS.find((preset) => preset.baseUrl === form.baseUrl)?.id ?? ''

  return (
    <div className="space-y-2">
      {editing === 'new' && (
        <Field label="厂商预设">
          <Select
            className="mt-1 w-full"
            aria-label="厂商预设"
            value={currentPresetId}
            onChange={(value) => {
              const preset = LLM_MODEL_PRESETS.find((entry) => entry.id === value)
              if (!preset) return
              onPatch({
                name: preset.label,
                vendor: preset.vendor,
                provider: preset.provider,
                baseUrl: preset.baseUrl,
                model: preset.model,
                vision: preset.vision,
                jsonMode: preset.jsonMode
              })
            }}
            options={PRESET_OPTIONS}
          />
        </Field>
      )}

      <Note>
        厂商：{form.vendor || '自定义'} · 协议：
        {form.provider === 'anthropic' ? 'Anthropic' : 'OpenAI 兼容'}
      </Note>

      <div className="grid grid-cols-2 gap-2">
        <Field label="显示名称">
          <input
            className="input h-7 w-full fs-2"
            aria-label="显示名称"
            value={form.name}
            onChange={(event) => onPatch({ name: event.target.value })}
            placeholder="例如 DeepSeek V3"
          />
        </Field>
        <Field label="模型名">
          <input
            className="input h-7 w-full fs-2"
            aria-label="模型名"
            value={form.model}
            onChange={(event) => onPatch({ model: event.target.value })}
            placeholder="例如 gpt-4o-mini / qwen-vl-max"
          />
        </Field>
      </div>

      <div className="grid grid-cols-[1fr_90px] gap-2">
        <Field label="接口地址">
          <input
            className="input h-7 w-full fs-2"
            aria-label="接口地址"
            value={form.baseUrl}
            onChange={(event) => onPatch({ baseUrl: event.target.value })}
            placeholder="https://api.example.com/v1"
          />
        </Field>
        <Field label="超时（秒）">
          <input
            type="number"
            min={5}
            max={300}
            className="input h-7 w-full fs-2"
            aria-label="超时（秒）"
            value={form.timeoutSeconds}
            onChange={(event) => onPatch({ timeoutSeconds: event.target.value })}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={LLM_TEMPERATURE_LABEL} description={LLM_TEMPERATURE_DESC}>
          <input
            type="number"
            min={0}
            max={2}
            step={0.05}
            className="input h-7 w-full fs-2"
            aria-label={LLM_TEMPERATURE_LABEL}
            value={form.temperature}
            onChange={(event) => onPatch({ temperature: event.target.value })}
            placeholder={LLM_TEMPERATURE_PLACEHOLDER}
          />
        </Field>
        <Field label={LLM_MAX_TOKENS_LABEL} description={LLM_MAX_TOKENS_DESC}>
          <input
            type="number"
            min={16}
            max={32000}
            step={64}
            className="input h-7 w-full fs-2"
            aria-label={LLM_MAX_TOKENS_LABEL}
            value={form.maxOutputTokens}
            onChange={(event) => onPatch({ maxOutputTokens: event.target.value })}
            placeholder={LLM_MAX_TOKENS_PLACEHOLDER}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            className="h-3.5 w-3.5 accent-[var(--accent)]"
            checked={form.vision}
            onChange={(event) => onPatch({ vision: event.target.checked })}
          />
          <span className="fs-2">能看图</span>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            className="h-3.5 w-3.5 accent-[var(--accent)]"
            checked={form.jsonMode}
            onChange={(event) => onPatch({ jsonMode: event.target.checked })}
          />
          <span className="fs-2">支持 JSON 模式</span>
        </label>
      </div>

      {existing ? (
        existing.locality === 'external' ? (
          <div className="space-y-1.5">
            <div className="fs-2 text-[var(--text)]">API Key</div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                className="input h-7 flex-1 fs-2"
                aria-label="API Key"
                placeholder={keyHint ? `已保存 ${keyHint}` : '粘贴 API Key'}
                value={keyDrafts[existing.id] ?? ''}
                onChange={(event) => onKeyDraft(existing.id, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') onSaveKey(existing.id)
                }}
              />
              <Button
                size="sm"
                className="px-2"
                disabled={
                  !(keyDrafts[existing.id] ?? '').trim() ||
                  keyBusyId !== null ||
                  llm.encryption === 'unavailable'
                }
                onClick={() => onSaveKey(existing.id)}
              >
                保存
              </Button>
              {keyHint && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={keyBusyId !== null}
                  onClick={() => onClearKey(existing.id)}
                >
                  清除
                </Button>
              )}
            </div>
          </div>
        ) : (
          <Note>本机模型不需要 API Key；照片不会离开本机。</Note>
        )
      ) : (
        <Note>
          {isLocal ? '本机模型不需要 API Key；照片不会离开本机。' : '保存模型后，可在编辑表单里粘贴 API Key。'}
        </Note>
      )}

      <div className="flex items-center justify-end gap-1.5">
        <Button size="sm" variant="ghost" className="px-2" onClick={onCancel}>
          取消
        </Button>
        <Button size="sm" className="px-2.5" onClick={onSave}>
          保存模型
        </Button>
      </div>
    </div>
  )
}
