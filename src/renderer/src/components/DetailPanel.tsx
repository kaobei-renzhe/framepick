import { X } from 'lucide-react'
import type { Folder, Item, Tag } from '@shared/types'
import PhotoInspector from './inspector/PhotoInspector'
import type { PushUndo } from './inspector/ui'
import { inAiScope, outOfScopeText, type AiScope } from '../lib/aiScope'

interface DetailPanelProps {
  item: Item
  tags: Tag[]
  folders: Folder[]
  /** AI 作用的照片：超出范围的单张不显示 AI 操作 */
  aiScope: AiScope | null
  onClose: () => void
  onRefresh: () => void
  onOpenLightbox: () => void
  onPushUndo: PushUndo
  onUnstack: (stackId: number) => void
  onFindSimilar: () => void
  onAdvice: () => void
  onScore: () => void
  aiScoring: boolean
  /** 大模型总开关是否就绪；没就绪时相册里不出现任何 AI 入口 */
  aiReady: boolean
  /** 能力级开关：只有总开关就绪且该能力开启时才渲染入口 */
  canScore: boolean
  canAdvice: boolean
  /** 读片对话能力是否开启 */
  canStudy: boolean
  /** 当前模型看不了图：AI 入口不可用，但要说明原因 */
  visionBlocked: boolean
}

export default function DetailPanel({
  item,
  tags,
  folders,
  aiScope,
  onClose,
  onRefresh,
  onOpenLightbox,
  onPushUndo,
  onUnstack,
  onFindSimilar,
  onAdvice,
  onScore,
  aiScoring,
  aiReady,
  canScore,
  canAdvice,
  canStudy,
  visionBlocked
}: DetailPanelProps) {
  // 超出 AI 作用的照片时不显示任何 AI 操作，已评过的分数照常能看
  const scopeBlocked = aiScope !== null && !inAiScope(item, aiScope)
  const scopeHint = scopeBlocked && aiScope ? outOfScopeText(item, aiScope) : ''

  return (
    <aside
      className="flex min-h-0 shrink-0 flex-col overflow-x-hidden bg-[var(--chrome)]"
      style={{ width: 'var(--detail-w, 320px)' }}
    >
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-[var(--border)] px-3">
        <div className="truncate fs-3 font-bold" title={item.name}>
          {item.name}
        </div>
        <button className="btn btn-sm btn-ghost ml-auto px-1.5" onClick={onClose} title="关闭">
          <X size={14} />
        </button>
      </div>

      {aiReady && visionBlocked && (
        <div className="shrink-0 border-b border-[var(--border)] bg-[var(--panel-2)] px-3 py-1.5 fs-1 leading-4 text-[var(--warn)]">
          当前模型看不了图，AI 入口已停用；可在 设置 → 大模型 里换一个视觉模型。
        </div>
      )}

      <div className="min-h-0 flex-1">
        <PhotoInspector
          item={item}
          host="library"
          showPreview
          info={{
            tags,
            folders,
            onRefresh,
            onPushUndo,
            onOpenLightbox,
            onFindSimilar,
            onUnstack
          }}
          perf={
            aiReady && (canScore || canAdvice)
              ? {
                  aiScoring,
                  canScore: canScore && !scopeBlocked,
                  canAdvice: canAdvice && !scopeBlocked,
                  scopeBlocked,
                  scopeHint,
                  onScore,
                  onAdvice
                }
              : undefined
          }
          facet={{ onChanged: onRefresh }}
          study={{
            aiReady,
            canAsk: canStudy && !scopeBlocked,
            scopeBlocked,
            scopeHint,
            onReferenceChange: onRefresh
          }}
        />
      </div>
    </aside>
  )
}
