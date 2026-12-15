import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Loader2, Search, Settings, Sparkles, X } from 'lucide-react'
import type { Item } from '@shared/types'
import type { LlmErrorCode, SmartFilterResult } from '@shared/llm'
import { thumbUrl } from '../lib/format'
import { inAiScope, loadAiScope, type AiScope } from '../lib/aiScope'
import { estimateBatchTokens } from '../lib/aiCost'
import { quotaHintForCapability } from '../lib/aiQuota'
import { llmHint } from '../lib/llmHint'
import { modLabel } from '../lib/platform'
import { useAiQuotaHint } from '../hooks/useAiQuotaHint'
import AiDataNotice from './AiDataNotice'
import { useModalFocus } from '../hooks/useModalFocus'

interface SmartFilterDialogProps {
  /** 当前已加载的照片，用来做候选与展示名字/缩略图 */
  items: Item[]
  /** 这个范围里的总数，用于说明"只看了样本" */
  total: number
  onApply: (rule: string, ids: number[]) => void
  onClose: () => void
  onOpenSettings: () => void
}

const MAX_ITEMS = 30
type Phase = 'idle' | 'loading' | 'done' | 'error'

export default function SmartFilterDialog({
  items,
  total,
  onApply,
  onClose,
  onOpenSettings
}: SmartFilterDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [rule, setRule] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<SmartFilterResult | null>(null)
  const [error, setError] = useState<{ code: LlmErrorCode; message: string } | null>(null)
  const busyRef = useRef(false)
  /** 设置里的「AI 作用的照片」：星级门槛 + 文件夹范围；null = 还没读回来 */
  const [scope, setScope] = useState<AiScope | null>(null)

  useEffect(() => {
    void loadAiScope().then(setScope)
  }, [])

  const inScope = useMemo(
    () => (scope === null ? [] : items.filter((item) => inAiScope(item, scope))),
    [items, scope]
  )
  const candidates = useMemo(() => inScope.slice(0, MAX_ITEMS), [inScope])
  const skipped = items.length - inScope.length
  const cost = useMemo(
    () => estimateBatchTokens('smartFilter', candidates.length),
    [candidates.length]
  )
  const boundary = useAiQuotaHint('photo.smartFilter', candidates.length, '筛选')
  const itemMap = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])
  const reasonMap = useMemo(
    () => new Map((result?.reasons ?? []).map((entry) => [entry.itemId, entry.reason])),
    [result]
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const run = async (): Promise<void> => {
    if (busyRef.current) return
    const text = rule.trim()
    if (!text || phase === 'loading' || candidates.length === 0) return
    busyRef.current = true
    try {
      // 配额先查：今日额度用完就别让用户白点一次确认；本机模型不计数
      const hint = await quotaHintForCapability('photo.smartFilter', candidates.length, '筛选')
      if (hint.level === 'hard') {
        setError({ code: 'quota_exceeded', message: hint.line })
        setPhase('error')
        return
      }
      // 只有外部调用才提醒量级：本机模型不产生费用
      if (hint.locality === 'external' && (cost.heavy || hint.level === 'soft')) {
        const ok = await window.api.confirm(
          '这次 AI 筛选会多花一点时间',
          `这次要处理 ${candidates.length} 张照片。` +
            (hint.line ? `\n\n${hint.line}` : '') +
            '确认继续吗？'
        )
        if (!ok) return
      }
      setPhase('loading')
      setError(null)
      const outcome = await window.api.llmRun('photo.smartFilter', {
        rule: text,
        itemIds: candidates.map((item) => item.id)
      })
      if (outcome.ok) {
        setResult(outcome.data as SmartFilterResult)
        setPhase('done')
      } else {
        setResult(null)
        setError({ code: outcome.code, message: outcome.message })
        setPhase('error')
      }
    } finally {
      busyRef.current = false
    }
  }

  const needsSettings = error?.code === 'not_configured' || error?.code === 'auth'
  const matched = result?.matchedIds ?? []
  const scopeHint = [
    scope && scope.minRating > 0 ? `需 ${scope.minRating} 星及以上` : '',
    scope && scope.folderIds.length > 0 ? '在选中的文件夹里' : ''
  ]
    .filter(Boolean)
    .join('，且')

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={onClose}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="smart-filter-title"
        tabIndex={-1}
        className="w-[560px] max-h-[84vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[46px] shrink-0 px-4 flex items-center gap-2 border-b border-[var(--border)]">
          <Sparkles size={16} color="var(--accent-emphasis)" />
          <span id="smart-filter-title" className="fs-4 font-bold">AI 智能筛选</span>
          <button className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onClose} title="关闭（Esc）" aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <textarea
            className="input w-full h-[66px] py-2 resize-none leading-5 fs-3"
            aria-label="描述想筛选的照片"
            placeholder="用一句话描述要挑哪些图，比如：画面里有海、低饱和冷色调、主体清晰不手抖"
            value={rule}
            onChange={(event) => {
              setRule(event.target.value)
              // 改了规则就作废旧结果，避免"新规则 + 旧命中"混在一起被应用
              if (phase !== 'loading') {
                setPhase('idle')
                setResult(null)
                setError(null)
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void run()
            }}
          />

          <AiDataNotice hint={boundary} className="mt-2" />

          <div className="mt-2 flex items-center gap-2 fs-1 text-[var(--faint)]">
            <span>
              当前视图 {total} 张 · 本次最多看 {MAX_ITEMS} 张
              {items.length < total ? '（从已加载的照片里取前 30 张）' : ''}
              {skipped > 0 && scope ? ` · 已跳过 ${skipped} 张（不在 AI 作用范围）` : ''}
            </span>
            <button
              className="btn btn-sm px-2.5 ml-auto"
              disabled={
                !rule.trim() ||
                phase === 'loading' ||
                candidates.length === 0 ||
                boundary?.level === 'hard'
              }
              onClick={() => void run()}
              title={`开始筛选（${modLabel}+Enter）`}
            >
              {phase === 'loading' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              {phase === 'loading' ? '筛选中…' : '开始筛选'}
            </button>
          </div>

          {scope !== null && candidates.length === 0 && (
            <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5 fs-2 leading-5 text-[var(--warn)]">
              当前视图里没有符合 AI 作用范围的照片
              {scopeHint ? `（需要${scopeHint}）` : ''}
              。可以先打星，或到「设置 → 语义搜图」放宽条件。
            </div>
          )}

          {phase === 'error' && error && (
            <div className="mt-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5">
              <div className="flex items-start gap-1.5 fs-2 leading-5 text-[var(--danger-text)]">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>{llmHint(error.code, error.message)}</span>
              </div>
              <div className="mt-1 fs-1 leading-4 text-[var(--danger-text)] opacity-70">
                {error.message}
              </div>
            </div>
          )}

          {phase === 'done' && result && (
            <div className="mt-3">
              <div className="fs-2 text-[var(--muted)]">
                看了 {result.evaluated} 张，命中 <span className="text-[var(--accent-emphasis)]">{matched.length}</span> 张
              </div>
              {result.errors?.length ? (
                <div className="mt-1 fs-1 leading-4 text-[var(--warn)]">
                  {result.errors.join('；')}
                </div>
              ) : null}

              {matched.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-4 text-center fs-2 text-[var(--faint)]">
                  这批里没有符合规则的图。可以换个说法，或先把候选范围缩小再筛。
                </div>
              ) : (
                <div className="mt-2 space-y-1">
                  {matched.map((id) => {
                    const item = itemMap.get(id)
                    return (
                      <div
                        key={id}
                        className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-2 py-1.5"
                      >
                        <div className="w-[38px] h-[38px] shrink-0 rounded-lg overflow-hidden border border-[var(--border)]">
                          <img src={thumbUrl(id, 'low')} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate fs-2 text-[var(--text)]">
                            {item?.name ?? `#${id}`}
                          </div>
                          <div className="truncate fs-1 leading-4 text-[var(--faint)]">
                            {reasonMap.get(id) ?? '模型没有给出理由'}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border)] flex items-center gap-2">
          <span className="fs-1 text-[var(--faint)]">
            只有点「开始筛选」才会发请求 · 这 {candidates.length} 张会多花一点时间
            {cost.heavy && boundary?.locality === 'external' ? '（量较大，会先确认）' : ''}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {needsSettings && (
              <button
                className="btn btn-sm px-2"
                onClick={() => {
                  onOpenSettings()
                  onClose()
                }}
              >
                <Settings size={14} /> 去设置
              </button>
            )}
            <button className="btn btn-sm btn-ghost px-2" onClick={onClose}>
              关闭
            </button>
            <button
              className="btn btn-sm px-2"
              disabled={matched.length === 0}
              onClick={() => onApply(rule.trim(), matched)}
            >
              只看这些
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
