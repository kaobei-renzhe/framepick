import { Button } from '../ui'
import { useI18n } from '../../hooks/useI18n'
import type { useLlmSettings } from './useLlmSettings'
import { LlmModelForm } from './LlmModelForm'
import { Card, Note } from './shared'

interface LlmModelsSectionProps {
  state: ReturnType<typeof useLlmSettings>
}

/** 模型卡片列表：主区只留显示名、徽章与操作按钮，技术明细收进编辑表单 */
export function LlmModelsSection({ state }: LlmModelsSectionProps) {
  const {
    llm,
    llmEditing,
    llmForm,
    llmMsg,
    keyDrafts,
    keyBusyId,
    testingId,
    llmTests,
    startAddModel,
    startEditModel,
    patchForm,
    patchKeyDraft,
    commitModel,
    removeModel,
    setDefaultModel,
    saveModelKey,
    clearModelKey,
    testModel
  } = state
  const { t } = useI18n()

  if (!llm) return null

  return (
    <div className="space-y-2">
      {llm.settings.models.length === 0 && (
        <Note>{t('settings.llm.noModels')}</Note>
      )}
      {llm.settings.models.map((model) => {
        const hint = llm.keyHints[model.id]
        const test = llmTests[model.id]
        const isDefault = llm.settings.defaultModelId === model.id
        return (
          <Card key={model.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="fs-3 text-[var(--text)]">{model.name}</span>
              {isDefault && (
                <span className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-[1px] fs-1 text-[var(--accent-text)]">
                  {t('settings.llm.badgeDefault')}
                </span>
              )}
              <span
                className={`rounded-lg border px-1.5 py-[1px] fs-1 ${
                  model.vision
                    ? 'border-[var(--success)]/40 text-[var(--success)]'
                    : 'border-[var(--warn)]/40 text-[var(--warn)]'
                }`}
              >
                {model.vision ? t('settings.llm.visionOk') : t('settings.llm.visionUnavailable')}
              </span>
              <span
                className={`rounded-lg border px-1.5 py-[1px] fs-1 ${
                  model.locality === 'local'
                    ? 'border-[var(--success)]/40 text-[var(--success)]'
                    : 'border-[var(--border)] text-[var(--faint)]'
                }`}
              >
                {model.locality === 'local' ? t('settings.llm.localUnmetered') : t('settings.llm.externalMetered')}
              </span>
              <span className="rounded-lg border border-[var(--border)] px-1.5 py-[1px] fs-1 text-[var(--faint)]">
                {model.locality === 'local'
                  ? t('settings.llm.noKeyNeeded')
                  : hint
                    ? t('settings.llm.keySaved')
                    : t('settings.llm.keyMissing')}
              </span>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={testingId !== null || (model.locality === 'external' && !hint)}
                  onClick={() => void testModel(model.id)}
                  title={t('settings.llm.testTitle')}
                >
                  {testingId === model.id ? t('settings.llm.testing') : t('settings.llm.test')}
                </Button>
                {!isDefault && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="px-2"
                    onClick={() => void setDefaultModel(model.id)}
                  >
                    {t('settings.llm.setDefault')}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  onClick={() => startEditModel(model)}
                >
                  {t('settings.llm.edit')}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  className="px-2"
                  onClick={() => void removeModel(model)}
                >
                  {t('settings.llm.delete')}
                </Button>
              </div>
            </div>

            <div className="break-all fs-2 leading-[1.55] text-[var(--faint)]">
              {model.model || t('settings.llm.modelNameEmpty')}
            </div>
            {model.locality === 'external' && model.baseUrl.startsWith('http://') && (
              <Note tone="warn">{t('settings.llm.externalHttpsWarn')}</Note>
            )}
            {test && (
              <Note tone={test.ok ? 'success' : 'danger'}>
                {test.ok ? '✓ ' : ''}
                {t('settings.llm.testResult', { message: test.message, ms: test.latencyMs })}
              </Note>
            )}
            {llmEditing === model.id && (
              <div className="border-t border-[var(--border)] pt-2">
                <LlmModelForm
                  llm={llm}
                  editing={model.id}
                  form={llmForm}
                  keyDrafts={keyDrafts}
                  keyBusyId={keyBusyId}
                  onPatch={patchForm}
                  onKeyDraft={patchKeyDraft}
                  onCancel={() => state.setLlmEditing(null)}
                  onSave={() => void commitModel()}
                  onSaveKey={(id) => void saveModelKey(id)}
                  onClearKey={(id) => void clearModelKey(id)}
                />
              </div>
            )}
          </Card>
        )
      })}

      {llmEditing === 'new' ? (
        <Card className="border-[var(--accent-border)]">
          <LlmModelForm
            llm={llm}
            editing="new"
            form={llmForm}
            keyDrafts={keyDrafts}
            keyBusyId={keyBusyId}
            onPatch={patchForm}
            onKeyDraft={patchKeyDraft}
            onCancel={() => state.setLlmEditing(null)}
            onSave={() => void commitModel()}
            onSaveKey={(id) => void saveModelKey(id)}
            onClearKey={(id) => void clearModelKey(id)}
          />
        </Card>
      ) : (
        <Button size="sm" className="px-2" onClick={startAddModel}>
          {t('settings.llm.addModel')}
        </Button>
      )}

      {llmMsg && <Note tone="accent">{llmMsg}</Note>}
    </div>
  )
}
