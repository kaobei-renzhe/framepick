import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Crop,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  X
} from 'lucide-react'
import type {
  Item,
  NoteMode,
  NoteRegion,
  NoteThread,
  PhotoNote,
  SocraticReply,
  SocraticTurn
} from '@shared/types'
import { formatDate } from '../../lib/format'
import { llmHint } from '../../lib/llmHint'
import { modLabel } from '../../lib/platform'
import { useAiQuotaHint } from '../../hooks/useAiQuotaHint'
import AiDataNotice from '../AiDataNotice'
import { explainError } from '../../lib/errorHint'

export interface StudyTabProps {
  item: Item
  compact?: boolean
  /** 大模型总开关就绪 */
  aiReady?: boolean
  /** 读片对话能力是否开启 */
  canAsk?: boolean
  /** 这张不在 AI 作用的照片内：隐藏所有 AI 入口，只留手工笔记 */
  scopeBlocked?: boolean
  scopeHint?: string
  /** 灯箱用：把最新线程同步出去，圈选层跟着增删刷新 */
  onNotesChange?: (threads: NoteThread[]) => void
  /** 灯箱用：已框好、还没提交的区域 */
  region?: NoteRegion | null
  /** 灯箱用：是否正在框选 */
  drawing?: boolean
  onRegionChange?: (region: NoteRegion | null) => void
  onDrawingChange?: (next: boolean) => void
  /** 灯箱用：点了图上的框要定位到哪条线程（根笔记 id） */
  focusThreadId?: number | null
  onThreadFocused?: () => void
  /** 参考片状态变化后通知外层刷新照片 */
  onReferenceChange?: () => void
}

const KIND_LABEL: Record<PhotoNote['kind'], string> = {
  question: '提问',
  answer: '回答',
  insight: '提炼',
  intent: '意图',
  tech: '技法'
}

function noteKindLabel(note: PhotoNote): string {
  if (note.author === 'ai') return note.kind === 'answer' ? '解释' : '反问'
  return KIND_LABEL[note.kind]
}

function modeLabel(mode: NoteMode): string {
  return mode === 'study' ? '研读' : '复盘'
}


function threadHistory(thread: NoteThread): SocraticTurn[] {
  return [
    { role: 'me', text: thread.root.body },
    ...thread.replies.map((note) => ({ role: note.author, text: note.body }))
  ]
}

export default function StudyTab({
  item,
  compact,
  aiReady = false,
  canAsk = false,
  scopeBlocked = false,
  scopeHint = '',
  onNotesChange,
  region = null,
  drawing = false,
  onRegionChange,
  onDrawingChange,
  focusThreadId = null,
  onThreadFocused,
  onReferenceChange
}: StudyTabProps) {
  const [threads, setThreads] = useState<NoteThread[] | null>(null)
  /** 线程卡片，点圈选框时要把对应的滚进视野 */
  const cardRefs = useRef(new Map<number, HTMLDivElement>())
  /** 最新选中的照片 id；异步结果回来时用它判断是不是已经翻到别的照片 */
  const currentItemId = useRef(item.id)
  const [flashId, setFlashId] = useState<number | null>(null)
  const [mode, setMode] = useState<NoteMode>(item.reference === 1 ? 'study' : 'review')
  const [reference, setReference] = useState(item.reference === 1)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [aiError, setAiError] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiThreadId, setAiThreadId] = useState<number | null>(null)
  const [followFor, setFollowFor] = useState<number | null>(null)
  const [followDraft, setFollowDraft] = useState('')
  const [followBusy, setFollowBusy] = useState(false)
  const aiQuotaHint = useAiQuotaHint('photo.socratic', 1, '研读')
  const aiHardBlocked = aiQuotaHint?.level === 'hard'

  // 提交前更新当前照片 id，旧请求返回时才知道自己已经过期
  useLayoutEffect(() => {
    currentItemId.current = item.id
  }, [item.id])

  // 参考片默认研读，自己的片子默认复盘；换照片/改标记时回到对应默认
  useEffect(() => {
    setReference(item.reference === 1)
    setMode(item.reference === 1 ? 'study' : 'review')
    setDraft('')
    setFollowFor(null)
    setFollowDraft('')
    setAiError('')
  }, [item.id, item.reference])

  const load = useCallback(async (): Promise<void> => {
    const targetId = item.id
    try {
      const list = await window.api.notes.list(targetId)
      // 翻片很快时，上一张的请求可能后到；晚到的结果不能覆盖当前照片
      if (currentItemId.current !== targetId) return
      setThreads(list)
      onNotesChange?.(list)
      setError('')
    } catch (err) {
      if (currentItemId.current !== targetId) return
      setThreads([])
      onNotesChange?.([])
      setError(`读取笔记失败：${explainError(err)}`)
    }
  }, [item.id, onNotesChange])

  useEffect(() => {
    setThreads(null)
    void load()
  }, [load])

  // 从图上的框跳过来：滚到对应线程并闪一下，然后让灯箱把焦点清掉
  useEffect(() => {
    if (!focusThreadId || !threads) return
    const card = cardRefs.current.get(focusThreadId)
    if (card) {
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      setFlashId(focusThreadId)
    }
    onThreadFocused?.()
  }, [focusThreadId, threads, onThreadFocused])

  useEffect(() => {
    if (flashId === null) return
    const timer = setTimeout(() => setFlashId(null), 1600)
    return () => clearTimeout(timer)
  }, [flashId])

  const ordered = useMemo(
    () => [...(threads ?? [])].sort((a, b) => b.root.createdAt - a.root.createdAt),
    [threads]
  )

  const submit = async (): Promise<void> => {
    const body = draft.trim()
    if (!body || busy || aiBusy) return
    setBusy(true)
    setError('')
    setAiError('')
    try {
      await window.api.notes.create({
        itemId: item.id,
        kind: 'question',
        mode,
        body,
        author: 'me',
        region: region ?? null
      })
      setDraft('')
      // 区域已经跟着笔记落库了，灯箱上的待提交虚线框该收了，免得和实线框叠在一起
      if (region) onRegionChange?.(null)
      await load()
    } catch (err) {
      setError(`保存笔记失败：${explainError(err)}`)
    } finally {
      setBusy(false)
    }
  }

  /** 返回这轮提问是否已经落库；AI 失败时问题仍会保存，只是没有回答 */
  const askAi = async (args: {
    question: string
    parentId: number | null
    thread: NoteThread | null
    mode: NoteMode
    region: NoteRegion | null
    skip: boolean
  }): Promise<boolean> => {
    const question = args.question.trim()
    if (!question || aiBusy) return false
    let savedQuestion = false
    setAiBusy(true)
    setAiThreadId(args.thread?.root.id ?? null)
    setAiError('')
    setError('')
    const isRoot = args.parentId === null
    try {
      // 历史必须在保存本轮问题之前取，否则同一句会进两次上下文
      const history = args.thread ? threadHistory(args.thread) : []
      const userNote = await window.api.notes.create({
        itemId: item.id,
        parentId: args.parentId,
        kind: 'question',
        mode: args.mode,
        body: question,
        author: 'me',
        // 区域只挂在根笔记上：一个线程一个框，追问沿用这个框
        region: isRoot ? args.region : null
      })
      savedQuestion = true
      if (isRoot && args.region) onRegionChange?.(null)

      const outcome = await window.api.llmRun('photo.socratic', {
        itemId: item.id,
        question,
        history,
        mode: args.mode,
        region: args.region,
        skipSocratic: args.skip
      })
      if (!outcome.ok) {
        setAiError(llmHint(outcome.code, outcome.message))
        await load()
        return savedQuestion
      }

      const reply = outcome.data as SocraticReply
      await window.api.notes.create({
        itemId: item.id,
        parentId: args.parentId ?? userNote.id,
        kind: reply.stage === 'probe' ? 'question' : 'answer',
        mode: args.mode,
        body: reply.text,
        author: 'ai'
      })
      await load()
    } catch (err) {
      setAiError(`AI 反问失败：${explainError(err)}`)
      await load()
    } finally {
      setAiBusy(false)
      setAiThreadId(null)
    }
    return savedQuestion
  }

  const submitWithAi = async (skip: boolean): Promise<void> => {
    const body = draft.trim()
    if (!body || aiBusy) return
    setDraft('')
    const saved = await askAi({ question: body, parentId: null, thread: null, mode, region, skip })
    // 提问没落库就把原文还回去；落库成功则保持清空，避免重复提交
    if (!saved) setDraft((current) => current || body)
  }

  const submitFollow = async (thread: NoteThread): Promise<void> => {
    const body = followDraft.trim()
    if (!body || followBusy || aiBusy) return
    setFollowBusy(true)
    setError('')
    setAiError('')
    try {
      await window.api.notes.create({
        itemId: item.id,
        parentId: thread.root.id,
        kind: 'question',
        mode: thread.root.mode,
        body,
        author: 'me'
      })
      setFollowDraft('')
      setFollowFor(null)
      await load()
    } catch (err) {
      setError(`保存追问失败：${explainError(err)}`)
    } finally {
      setFollowBusy(false)
    }
  }

  const submitFollowWithAi = async (thread: NoteThread, skip: boolean): Promise<void> => {
    const body = followDraft.trim()
    if (!body || aiBusy) return
    setFollowDraft('')
    setFollowFor(null)
    const saved = await askAi({
      question: body,
      parentId: thread.root.id,
      thread,
      mode: thread.root.mode,
      // 追问沿用这个线程自己的框；没有就用当前框选的
      region: thread.root.region ?? region ?? null,
      skip
    })
    if (!saved) {
      setFollowDraft((current) => current || body)
      setFollowFor((current) => current ?? thread.root.id)
    }
  }

  const remove = async (thread: NoteThread): Promise<void> => {
    const ok = await window.api.confirm(
      '删除这条研读笔记？',
      '下面的追问会一起删除，不会影响照片、标签和备注。'
    )
    if (!ok) return
    try {
      await window.api.notes.remove(thread.root.id)
      await load()
    } catch (err) {
      setError(`删除失败：${explainError(err)}`)
    }
  }

  const aiAvailable = aiReady && canAsk && !scopeBlocked
  const rootThinking = aiBusy && aiThreadId === null

  const toggleReference = async (): Promise<void> => {
    const next = !reference
    setReference(next)
    setMode(next ? 'study' : 'review')
    try {
      await window.api.notes.setReference(item.id, next)
      onReferenceChange?.()
    } catch (err) {
      setReference(!next)
      setError(`保存参考片状态失败：${explainError(err)}`)
    }
  }

  return (
    <div className={compact ? 'space-y-2.5 p-2.5' : 'space-y-3 p-3'}>
      <div className="flex items-center gap-1">
        <span className="fs-2 font-medium text-[var(--text)]">模式</span>
        <div className="ml-auto flex rounded-lg border border-[var(--border)] p-0.5">
          {(['study', 'review'] as NoteMode[]).map((entry) => (
            <button
              key={entry}
              className={`h-6 rounded-lg px-2 fs-1 transition-colors ${
                mode === entry
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--faint)] hover:text-[var(--text)]'
              }`}
              onClick={() => setMode(entry)}
              title={
                entry === 'study' ? '研读：拆解这张为什么好' : '复盘：对照当时的意图看差在哪'
              }
            >
              {modeLabel(entry)}
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-1.5">
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-[var(--accent)]"
          checked={reference}
          onChange={() => void toggleReference()}
        />
        <span className="fs-2 text-[var(--text)]">参考片（学习用）</span>
        <span className="ml-auto fs-1 text-[var(--faint)]">按学别人拍法的方式提问</span>
      </label>

      <div className="fs-1 leading-4 text-[var(--faint)]">
        {!aiReady
          ? '大模型未启用，仍可手工记笔记；到「设置 → 大模型」配置后就能让老师反问。'
          : scopeBlocked
            ? `${scopeHint || '这张不在「AI 作用的照片」里'}，AI 对话不可用；手工记笔记不受影响。`
            : !canAsk
              ? '读片对话能力已关闭，仍可手工记笔记。'
              : 'AI 会先反问，最多两轮；也可以直接让它给答案。'}
      </div>

      {error && (
        <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2.5 py-2 fs-1 leading-4 text-[var(--danger-text)]">
          {error}
        </div>
      )}
      {aiError && (
        <div className="rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--warn)]">
          <div className="flex items-start gap-1.5">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>{aiError}</span>
          </div>
        </div>
      )}

      <AiDataNotice hint={aiQuotaHint} />

      {threads === null ? (
        <div className="py-6 text-center fs-2 text-[var(--faint)]">读取笔记…</div>
      ) : ordered.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-[var(--border)] bg-transparent px-3 py-7 text-center">
          <div>
            <BookOpen size={24} className="mx-auto mb-1.5 text-[var(--faint)] opacity-60" />
            <div className="fs-2 text-[var(--muted)]">还没有研读笔记</div>
            <div className="mt-1 fs-1 leading-4 text-[var(--faint)]">
              写下：这块为什么吸引你、用了什么手法、下次怎么用。
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {ordered.map((thread) => {
            // 只数反问轮次；「直接给答案」的那条是解释，不该占用 2 轮配额
            const aiTurns = thread.replies.filter(
              (note) => note.author === 'ai' && note.kind === 'question'
            ).length
            const thinking = aiBusy && aiThreadId === thread.root.id
            return (
              <div
                key={thread.root.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(thread.root.id, el)
                  else cardRefs.current.delete(thread.root.id)
                }}
                className={`rounded-2xl border bg-[var(--panel-2)] px-2.5 py-2 ${
                  flashId === thread.root.id
                    ? 'border-[var(--accent)] shadow-[0_0_0_2px_var(--accent-soft)]'
                    : 'border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-1.5 fs-1 text-[var(--faint)]">
                  <span className="rounded-lg bg-[var(--accent-soft)] px-1 py-0.5 text-[var(--accent-text)]">
                    {modeLabel(thread.root.mode)}
                  </span>
                  <span>{noteKindLabel(thread.root)}</span>
                  {thread.root.region && <span>· 框选区域</span>}
                  {aiTurns > 0 && <span>· 反问 {Math.min(aiTurns, 2)}/2</span>}
                  <span className="ml-auto tabular-nums">{formatDate(thread.root.createdAt)}</span>
                  <button
                    className="grid h-5 w-5 place-items-center rounded-lg text-[var(--faint)] hover:bg-[var(--panel-2)] hover:text-[var(--danger-text)]"
                    onClick={() => void remove(thread)}
                    title="删除这条笔记"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mt-1.5 whitespace-pre-wrap fs-2 leading-5 text-[var(--text)]">
                  {thread.root.body}
                </div>

                {thread.replies.length > 0 && (
                  <div className="mt-2 space-y-1.5 border-l border-[var(--border)] pl-2">
                    {thread.replies.map((reply) => (
                      <div key={reply.id}>
                        <div className="flex items-center gap-1 fs-1 text-[var(--faint)]">
                          <span className={reply.author === 'ai' ? 'text-[var(--accent-emphasis)]' : ''}>
                            {reply.author === 'ai' ? 'AI' : '我'}
                          </span>
                          <span>{noteKindLabel(reply)}</span>
                          <span className="ml-auto tabular-nums">{formatDate(reply.createdAt)}</span>
                        </div>
                        <div
                          className={`mt-0.5 whitespace-pre-wrap fs-2 leading-4 ${
                            reply.author === 'ai'
                              ? 'text-[var(--accent-text)]'
                              : 'text-[var(--text)]'
                          }`}
                        >
                          {reply.body}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {thinking && (
                  <div className="mt-2 flex items-center gap-1.5 fs-1 text-[var(--muted)]">
                    <Loader2 size={14} className="animate-spin" /> 老师正在想…
                  </div>
                )}

                {followFor === thread.root.id ? (
                  <div className="mt-2">
                    <textarea
                      className="input h-[48px] w-full resize-none py-1.5 fs-2 leading-5"
                      placeholder="继续追问，或补一句自己的观察…"
                      value={followDraft}
                      autoFocus
                      onChange={(event) => setFollowDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                          event.preventDefault()
                          void submitFollow(thread)
                        }
                      }}
                    />
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <button
                        className="btn btn-sm px-2 fs-1"
                        disabled={followBusy || aiBusy || !followDraft.trim()}
                        onClick={() => void submitFollow(thread)}
                      >
                        记下
                      </button>
                      {aiAvailable && (
                        <>
                          <button
                            className="btn btn-sm px-2 fs-1"
                            disabled={aiBusy || aiHardBlocked || !followDraft.trim()}
                            onClick={() => void submitFollowWithAi(thread, false)}
                          >
                            <Sparkles size={14} /> 问 AI
                          </button>
                          <button
                            className="btn btn-sm btn-ghost px-2 fs-1"
                            disabled={aiBusy || aiHardBlocked || !followDraft.trim()}
                            onClick={() => void submitFollowWithAi(thread, true)}
                          >
                            直接给答案
                          </button>
                        </>
                      )}
                      <button
                        className="btn btn-sm btn-ghost ml-auto px-1.5"
                        onClick={() => {
                          setFollowFor(null)
                          setFollowDraft('')
                        }}
                        title="取消"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="mt-1.5 flex items-center gap-1 fs-1 text-[var(--faint)] hover:text-[var(--text)]"
                    onClick={() => {
                      setFollowFor(thread.root.id)
                      setFollowDraft('')
                    }}
                  >
                    <MessageSquare size={14} /> 追问
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-2">
        {(onDrawingChange || region) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {onDrawingChange && (
              <button
                className={`btn btn-sm px-2 fs-1 ${
                  drawing ? 'border-[var(--accent)] text-[var(--accent-emphasis)]' : ''
                }`}
                onClick={() => onDrawingChange(!drawing)}
                title="在图上拖拽圈出一块区域，提问时带上它"
              >
                <Crop size={14} /> {drawing ? '在图上框选…' : '框选区域'}
              </button>
            )}
            {region ? (
              <span className="flex items-center gap-1 fs-1 text-[var(--accent-text)]">
                已框选一块区域 · {Math.round(region.w * 100)}% × {Math.round(region.h * 100)}%
                <button
                  className="grid h-5 w-5 place-items-center rounded-lg text-[var(--faint)] hover:bg-[var(--panel-2)] hover:text-[var(--text)]"
                  onClick={() => onRegionChange?.(null)}
                  title="清除框选"
                >
                  <X size={14} />
                </button>
              </span>
            ) : (
              !drawing && <span className="fs-1 text-[var(--faint)]">不框就按整张图提问</span>
            )}
          </div>
        )}
        <textarea
          className="input h-[70px] w-full resize-none py-1.5 fs-2 leading-5"
          placeholder={
            mode === 'study'
              ? '从这张图里看到了什么？想学哪一手？'
              : '当时想拍成什么样？哪里没做到？'
          }
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault()
              void submit()
            }
          }}
        />
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="fs-1 text-[var(--faint)]">{modLabel} + Enter 保存</span>
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <button
              className="btn btn-sm px-2 fs-1"
              disabled={busy || aiBusy || !draft.trim()}
              onClick={() => void submit()}
            >
              <Send size={14} /> {busy ? '保存中…' : '记下来'}
            </button>
            {aiAvailable && (
              <>
                <button
                  className="btn btn-sm px-2 fs-1"
                  disabled={aiBusy || aiHardBlocked || !draft.trim()}
                  onClick={() => void submitWithAi(false)}
                  title={
                    aiHardBlocked ? '今日外部 AI 额度已用完' : '让老师先反问，最多两轮'
                  }
                >
                  {rootThinking ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {rootThinking ? '老师思考中…' : 'AI 反问'}
                </button>
                <button
                  className="btn btn-sm btn-ghost px-2 fs-1"
                  disabled={aiBusy || aiHardBlocked || !draft.trim()}
                  onClick={() => void submitWithAi(true)}
                  title={aiHardBlocked ? '今日外部 AI 额度已用完' : '跳过反问，直接给答案'}
                >
                  直接告诉我
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="fs-1 leading-4 text-[var(--faint)]">
        {aiAvailable
          ? '手工记的和 AI 回的，都记在这条笔记下面。'
          : '现在写的是纯文字笔记，不依赖大模型。'}
      </div>
    </div>
  )
}
