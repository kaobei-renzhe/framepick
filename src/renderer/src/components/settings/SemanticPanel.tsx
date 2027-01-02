import { Upload } from 'lucide-react'
import type { Folder } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import { Button, SwitchRow } from '../ui'
import type { useSemanticModels } from './useSemanticModels'
import type { useSemanticCategories } from './useSemanticCategories'
import type { useAiScope } from './useAiScope'
import { SemanticCategoriesSection } from './SemanticCategoriesSection'
import { SemanticScopeSection } from './SemanticScopeSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import {
  MODEL_BEST_FOR_KEY,
  MODEL_NOTE_KEY,
  MODEL_SPEED_KEY,
  MODEL_ZH_STRENGTH_KEY
} from './semanticText'

interface SemanticPanelProps {
  folders: Folder[]
  models: ReturnType<typeof useSemanticModels>
  categories: ReturnType<typeof useSemanticCategories>
  scope: ReturnType<typeof useAiScope>
}

/** 语义搜图页：五组主区 + 默认折叠的模型 / 索引 / 类目细节 */
export function SemanticPanel({ folders, models, categories, scope }: SemanticPanelProps) {
  const { t } = useI18n()
  const {
    autoClip,
    embeddingModels,
    modelBusy,
    modelMsg,
    portraitStatus,
    portraitBusy,
    portraitMsg,
    portraitError,
    toggleAutoClip,
    downloadAndSwitchModel,
    useExistingModel,
    importPortraitModel,
    removePortraitModel
  } = models

  return (
    <>
      <PanelIntro>{t('settings.semantic.purpose')}</PanelIntro>

      <Section title={t('settings.semantic.modelSection')}>
        <Note>{t('settings.semantic.modelDesc')}</Note>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] divide-y divide-[var(--border)]">
          {embeddingModels ? (
            embeddingModels.map((model) => (
              <div key={model.id} className="px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="fs-3">{model.label}</span>
                  {model.active && (
                    <span className="fs-1 px-1.5 py-[1px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {t('settings.semantic.badgeActive')}
                    </span>
                  )}
                  {!model.ready && (
                    <span className="fs-1 px-1.5 py-[1px] rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--faint)]">
                      {t('settings.semantic.badgeNotDownloaded')}
                    </span>
                  )}
                  <span className="ml-auto fs-1 text-[var(--faint)] tabular-nums">
                    {t('settings.semantic.modelMeta', {
                      size: formatBytes(model.bytes),
                      dim: model.dim
                    })}
                  </span>
                </div>
                <div className="fs-1 text-[var(--faint)] mt-0.5 leading-4">
                  {t(MODEL_NOTE_KEY[model.id])}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1 fs-1 text-[var(--faint)]">
                  {[
                    [t('settings.semantic.metaZh'), t(MODEL_ZH_STRENGTH_KEY[model.id])],
                    [t('settings.semantic.metaSpeed'), t(MODEL_SPEED_KEY[model.id])],
                    [t('settings.semantic.metaBestFor'), t(MODEL_BEST_FOR_KEY[model.id])]
                  ].map(([key, value]) => (
                    <span
                      key={key}
                      className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-1.5 py-[1px]"
                    >
                      {key} {value}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="fs-1 text-[var(--faint)] tabular-nums">
                    {t('settings.semantic.indexedCount', {
                      indexed: model.indexed,
                      total: model.total
                    })}
                  </span>
                  <div className="ml-auto">
                    {model.active && model.ready ? null : model.ready ? (
                      <Button
                        size="sm"
                        className="px-2"
                        disabled={modelBusy !== null}
                        onClick={() => void useExistingModel(model)}
                      >
                        {t('settings.semantic.useThisModel')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="px-2"
                        disabled={modelBusy !== null}
                        onClick={() => void downloadAndSwitchModel(model)}
                      >
                        {modelBusy === model.id
                          ? t('settings.semantic.downloading')
                          : t('settings.semantic.downloadAndUse')}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="px-3 py-2">
              <Note>{t('settings.semantic.loading')}</Note>
            </div>
          )}
        </div>
        {modelMsg && <Note tone="accent">{modelMsg}</Note>}
      </Section>

      <Section
        title={
          <span className="flex items-center gap-2">
            {t('settings.semantic.portraitSection')}
            <span
              className={`rounded-lg border px-1.5 py-[1px] fs-1 ${
                portraitStatus?.modelReady
                  ? 'border-[var(--success)]/40 text-[var(--success)]'
                  : 'border-[var(--border)] text-[var(--faint)]'
              }`}
            >
              {portraitStatus?.modelReady
                ? t('settings.semantic.badgeReady')
                : t('settings.semantic.badgeNotImported')}
            </span>
          </span>
        }
        hint={t('settings.semantic.portraitHint')}
      >
        <Card className="space-y-2">
          <Note>{t('settings.semantic.portraitDesc')}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<Upload size={14} />}
              disabled={portraitBusy}
              onClick={() => void importPortraitModel()}
            >
              {portraitBusy ? t('settings.semantic.processing') : t('settings.semantic.chooseFile')}
            </Button>
            {portraitStatus?.modelReady && (
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={portraitBusy}
                onClick={() => void removePortraitModel()}
              >
                {t('settings.semantic.remove')}
              </Button>
            )}
            <span className="ml-auto fs-1 text-[var(--faint)]">
              {t('settings.semantic.portraitFileMeta')}
            </span>
          </div>
          {portraitMsg && (
            <Note tone={portraitError ? 'danger' : 'accent'}>{portraitMsg}</Note>
          )}
        </Card>
      </Section>

      <Section title={t('settings.semantic.autoIndexSection')}>
        <Card>
          <SwitchRow
            label={t('settings.semantic.autoIndexLabel')}
            description={t('settings.semantic.autoIndexDesc')}
            checked={Boolean(autoClip)}
            disabled={autoClip === null}
            onChange={() => void toggleAutoClip()}
            toggleTitle={
              autoClip
                ? t('settings.semantic.autoIndexToggleOff')
                : t('settings.semantic.autoIndexToggleOn')
            }
          />
        </Card>
      </Section>

      <SemanticCategoriesSection state={categories} />
      <SemanticScopeSection folders={folders} state={scope} />

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.semantic.modelDetailTitle')}</div>
          <Note className="mt-1">{t('settings.semantic.modelDetail')}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.semantic.portraitScopeTitle')}</div>
          <Note className="mt-1">{t('settings.semantic.portraitScope')}</Note>
          <Note className="mt-1">{t('settings.semantic.portraitSourceNote')}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.semantic.autoIndexDetailTitle')}</div>
          <Note className="mt-1">{t('settings.semantic.autoIndexDetail')}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">
            {t('settings.semantic.categoryDetailTitle')}
          </div>
          <Note className="mt-1">{t('settings.semantic.categoryDetail')}</Note>
        </div>
      </Collapsible>
    </>
  )
}
