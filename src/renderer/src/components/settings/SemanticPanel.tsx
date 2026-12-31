import { Upload } from 'lucide-react'
import type { Folder } from '@shared/types'
import { formatBytes } from '../../lib/format'
import { Button, SwitchRow } from '../ui'
import type { useSemanticModels } from './useSemanticModels'
import type { useSemanticCategories } from './useSemanticCategories'
import type { useAiScope } from './useAiScope'
import { SemanticCategoriesSection } from './SemanticCategoriesSection'
import { SemanticScopeSection } from './SemanticScopeSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import {
  SEMANTIC_AUTO_INDEX_DESC,
  SEMANTIC_AUTO_INDEX_DETAIL,
  SEMANTIC_CATEGORY_DETAIL,
  SEMANTIC_MODEL_DESC,
  SEMANTIC_MODEL_DETAIL,
  SEMANTIC_PORTRAIT_DESC,
  SEMANTIC_PORTRAIT_SCOPE,
  SEMANTIC_PURPOSE
} from './copy'

interface SemanticPanelProps {
  folders: Folder[]
  models: ReturnType<typeof useSemanticModels>
  categories: ReturnType<typeof useSemanticCategories>
  scope: ReturnType<typeof useAiScope>
}

/** 语义搜图页：五组主区 + 默认折叠的模型 / 索引 / 类目细节 */
export function SemanticPanel({ folders, models, categories, scope }: SemanticPanelProps) {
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
      <PanelIntro>{SEMANTIC_PURPOSE}</PanelIntro>

      <Section title="语义模型">
        <Note>{SEMANTIC_MODEL_DESC}</Note>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] divide-y divide-[var(--border)]">
          {embeddingModels ? (
            embeddingModels.map((model) => (
              <div key={model.id} className="px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="fs-3">{model.label}</span>
                  {model.active && (
                    <span className="fs-1 px-1.5 py-[1px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      使用中
                    </span>
                  )}
                  {!model.ready && (
                    <span className="fs-1 px-1.5 py-[1px] rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--faint)]">
                      未下载
                    </span>
                  )}
                  <span className="ml-auto fs-1 text-[var(--faint)] tabular-nums">
                    {formatBytes(model.bytes)} · {model.dim} 维
                  </span>
                </div>
                <div className="fs-1 text-[var(--faint)] mt-0.5 leading-4">{model.note}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1 fs-1 text-[var(--faint)]">
                  {[
                    ['中文', model.zhStrength],
                    ['速度', model.speed],
                    ['适合', model.bestFor]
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
                    已索引 {model.indexed}/{model.total}
                  </span>
                  <div className="ml-auto">
                    {model.active && model.ready ? null : model.ready ? (
                      <Button
                        size="sm"
                        className="px-2"
                        disabled={modelBusy !== null}
                        onClick={() => void useExistingModel(model)}
                      >
                        切换使用
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="px-2"
                        disabled={modelBusy !== null}
                        onClick={() => void downloadAndSwitchModel(model)}
                      >
                        {modelBusy === model.id ? '下载中…' : '下载并使用'}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="px-3 py-2">
              <Note>正在读取…</Note>
            </div>
          )}
        </div>
        {modelMsg && <Note tone="accent">{modelMsg}</Note>}
      </Section>

      <Section
        title={
          <span className="flex items-center gap-2">
            人像检测模型
            <span
              className={`rounded-lg border px-1.5 py-[1px] fs-1 ${
                portraitStatus?.modelReady
                  ? 'border-[var(--success)]/40 text-[var(--success)]'
                  : 'border-[var(--border)] text-[var(--faint)]'
              }`}
            >
              {portraitStatus?.modelReady ? '已就绪' : '未导入'}
            </span>
          </span>
        }
        hint="可选 · 约 43 MB"
      >
        <Card className="space-y-2">
          <Note>{SEMANTIC_PORTRAIT_DESC}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<Upload size={14} />}
              disabled={portraitBusy}
              onClick={() => void importPortraitModel()}
            >
              {portraitBusy ? '处理中…' : '选择文件'}
            </Button>
            {portraitStatus?.modelReady && (
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={portraitBusy}
                onClick={() => void removePortraitModel()}
              >
                移除
              </Button>
            )}
            <span className="ml-auto fs-1 text-[var(--faint)]">.onnx · 43,102,531 字节</span>
          </div>
          {portraitMsg && (
            <Note tone={portraitError ? 'danger' : 'accent'}>{portraitMsg}</Note>
          )}
        </Card>
      </Section>

      <Section title="自动索引">
        <Card>
          <SwitchRow
            label="空闲时自动建立索引"
            description={SEMANTIC_AUTO_INDEX_DESC}
            checked={Boolean(autoClip)}
            disabled={autoClip === null}
            onChange={() => void toggleAutoClip()}
            toggleTitle={autoClip ? '关闭空闲时自动建立索引' : '开启空闲时自动建立索引'}
          />
        </Card>
      </Section>

      <SemanticCategoriesSection state={categories} />
      <SemanticScopeSection folders={folders} state={scope} />

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">语义模型细节</div>
          <Note className="mt-1">{SEMANTIC_MODEL_DETAIL}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">人像检测范围与模型来源</div>
          <Note className="mt-1">{SEMANTIC_PORTRAIT_SCOPE}</Note>
          <Note className="mt-1">
            需要的话可以从 Xenova/detr-resnet-50 的 onnx/model_quantized.onnx
            获取，放到本机任意位置后在这里选择即可。
          </Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">自动索引细节</div>
          <Note className="mt-1">{SEMANTIC_AUTO_INDEX_DETAIL}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">分类类目细节</div>
          <Note className="mt-1">{SEMANTIC_CATEGORY_DETAIL}</Note>
        </div>
      </Collapsible>
    </>
  )
}
