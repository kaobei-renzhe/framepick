import { LLM_MODEL_PRESETS, isLocalBaseUrl, type LlmStatus } from '@shared/llm'
import { Button, Field, Select } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { LlmModelDraft } from './llmDraft'
import { Note } from './shared'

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
  const { t } = useI18n()
  const existing = editing === 'new' ? null : llm.settings.models.find((item) => item.id === editing)
  const isLocal = existing ? existing.locality === 'local' : isLocalBaseUrl(form.baseUrl.trim())
  const keyHint = existing ? llm.keyHints[existing.id] : null
  const currentPresetId = LLM_MODEL_PRESETS.find((preset) => preset.baseUrl === form.baseUrl)?.id ?? ''
  const presetOptions = [
    { value: '', label: t('settings.llm.custom') },
    ...LLM_MODEL_PRESETS.map((preset) => ({ value: preset.id, label: preset.label }))
  ]
  const temperatureLabel = t('settings.llm.temperatureLabel')
  const maxTokensLabel = t('settings.llm.maxTokensLabel')

  return (
    <div className="space-y-2">
      {editing === 'new' && (
        <Field label={t('settings.llm.presetLabel')}>
          <Select
            className="mt-1 w-full"
            aria-label={t('settings.llm.presetLabel')}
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
            options={presetOptions}
          />
        </Field>
      )}

      <Note>
        {t('settings.llm.vendorProtocol', {
          vendor: form.vendor || t('settings.llm.custom'),
          protocol: form.provider === 'anthropic' ? 'Anthropic' : t('settings.llm.protocolOpenai')
        })}
      </Note>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t('settings.llm.displayNameLabel')}>
          <input
            className="input h-7 w-full fs-2"
            aria-label={t('settings.llm.displayNameLabel')}
            value={form.name}
            onChange={(event) => onPatch({ name: event.target.value })}
            placeholder={t('settings.llm.displayNamePlaceholder')}
          />
        </Field>
        <Field label={t('settings.llm.modelNameLabel')}>
          <input
            className="input h-7 w-full fs-2"
            aria-label={t('settings.llm.modelNameLabel')}
            value={form.model}
            onChange={(event) => onPatch({ model: event.target.value })}
            placeholder={t('settings.llm.modelNamePlaceholder')}
          />
        </Field>
      </div>

      <div className="grid grid-cols-[1fr_90px] gap-2">
        <Field label={t('settings.llm.baseUrlLabel')}>
          <input
            className="input h-7 w-full fs-2"
            aria-label={t('settings.llm.baseUrlLabel')}
            value={form.baseUrl}
            onChange={(event) => onPatch({ baseUrl: event.target.value })}
            placeholder="https://api.example.com/v1"
          />
        </Field>
        <Field label={t('settings.llm.timeoutLabel')}>
          <input
            type="number"
            min={5}
            max={300}
            className="input h-7 w-full fs-2"
            aria-label={t('settings.llm.timeoutLabel')}
            value={form.timeoutSeconds}
            onChange={(event) => onPatch({ timeoutSeconds: event.target.value })}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={temperatureLabel} description={t('settings.llm.temperatureDesc')}>
          <input
            type="number"
            min={0}
            max={2}
            step={0.05}
            className="input h-7 w-full fs-2"
            aria-label={temperatureLabel}
            value={form.temperature}
            onChange={(event) => onPatch({ temperature: event.target.value })}
            placeholder={t('settings.llm.temperaturePlaceholder')}
          />
        </Field>
        <Field label={maxTokensLabel} description={t('settings.llm.maxTokensDesc')}>
          <input
            type="number"
            min={16}
            max={32000}
            step={64}
            className="input h-7 w-full fs-2"
            aria-label={maxTokensLabel}
            value={form.maxOutputTokens}
            onChange={(event) => onPatch({ maxOutputTokens: event.target.value })}
            placeholder={t('settings.llm.maxTokensPlaceholder')}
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
          <span className="fs-2">{t('settings.llm.visionCheck')}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            className="h-3.5 w-3.5 accent-[var(--accent)]"
            checked={form.jsonMode}
            onChange={(event) => onPatch({ jsonMode: event.target.checked })}
          />
          <span className="fs-2">{t('settings.llm.jsonModeCheck')}</span>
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
                placeholder={
                  keyHint
                    ? t('settings.llm.keySavedPlaceholder', { hint: keyHint })
                    : t('settings.llm.keyPastePlaceholder')
                }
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
                {t('settings.llm.save')}
              </Button>
              {keyHint && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={keyBusyId !== null}
                  onClick={() => onClearKey(existing.id)}
                >
                  {t('settings.llm.clear')}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <Note>{t('settings.llm.localNoKeyNote')}</Note>
        )
      ) : (
        <Note>
          {isLocal ? t('settings.llm.localNoKeyNote') : t('settings.llm.keyAfterSaveNote')}
        </Note>
      )}

      <div className="flex items-center justify-end gap-1.5">
        <Button size="sm" variant="ghost" className="px-2" onClick={onCancel}>
          {t('settings.llm.cancel')}
        </Button>
        <Button size="sm" className="px-2.5" onClick={onSave}>
          {t('settings.llm.saveModel')}
        </Button>
      </div>
    </div>
  )
}
