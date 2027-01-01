import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, ClipboardPaste, Loader2, X } from 'lucide-react'
import type { PickApplyResult, PickReplyPreview, PickSessionSummary } from '@shared/types'
import { formatDate } from '../lib/format'
import { useModalFocus } from '../hooks/useModalFocus'
import { explainError } from '../lib/errorHint'

interface PickImportDialogProps {
  /** 从选片记录打开时预选那一单 */
  initialSessionId?: number | null
  onClose: () => void
  onApplied: (result: PickApplyResult, sessionId: number) => void
}


const SAMPLE = `【选片结果】小林 · 老门东街拍
客户：王女士

要的（3 张）：
001, 002, 015

要修的（1 张）：
008

不要的：其余

备注：
015 能不能再亮一点

或者直接写：
要：1、3-4；要修：5；不要：6`

export default function PickImportDialog({
  initialSessionId,
  onClose,
  onApplied
}: PickImportDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [sessions, setSessions] = useState<PickSessionSummary[] | null>(null)
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [preview, setPreview] = useState<PickReplyPreview | null>(null)
  const [phase, setPhase] = useState<'idle' | 'parsing' | 'applying'>('idle')
  const [error, setError] = useState<string | null>(null)

  const session = useMemo(
    () => sessions?.find((item) => item.id === sessionId) ?? null,
    [sessions, sessionId]
  )

  useEffect(() => {
    void window.api
      .listPickSessions()
      .then((list) => {
        setSessions(list)
        const preferred = initialSessionId
          ? list.find((item) => item.id === initialSessionId)
          : null
        setSessionId(preferred?.id ?? list[0]?.id ?? null)
      })
      .catch((err) => {
        setSessions([])
        setError(explainError(err))
      })
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && phase === 'idle') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, onClose])

  const keepCount = preview?.keep.length ?? 0
  const fixCount = preview?.fix.length ?? 0
  const rejectCount = preview?.reject.length ?? 0

  const parse = async (): Promise<void> => {
    if (!sessionId || !text.trim() || phase !== 'idle') return
    setPhase('parsing')
    setError(null)
    setPreview(null)
    try {
      const result = await window.api.pickReplyPreview(sessionId, text)
      setPreview(result)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setPhase('idle')
    }
  }

  const apply = async (): Promise<void> => {
    if (!sessionId || !preview || phase !== 'idle') return
    setPhase('applying')
    setError(null)
    try {
      const result = await window.api.pickApplyReply(sessionId, preview)
      onApplied(result, sessionId)
    } catch (err) {
      setError(explainError(err))
      setPhase('idle')
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={phase === 'idle' ? onClose : undefined}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pick-import-title"
        tabIndex={-1}
        className="w-[560px] max-h-[86vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[46px] shrink-0 px-4 flex items-center gap-2 border-b border-[var(--border)]">
          <ClipboardPaste size={16} color="var(--accent-emphasis)" />
          <span id="pick-import-title" className="fs-4 font-bold">导入浏览页结果</span>
          <button className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onClose} title="关闭（Esc）" aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {sessions === null ? (
            <div className="flex items-center gap-2 py-6 fs-2 text-[var(--muted)]">
              <Loader2 size={14} className="animate-spin" /> 正在读取选片单…
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center fs-2 text-[var(--faint)]">
              还没有导出过浏览页。先在相册里选中照片，点「生成浏览页」。
            </div>
          ) : (
            <>
              <label className="block fs-2 text-[var(--muted)] mb-1">这是哪一单</label>
              <select
                className="input w-full"
                value={sessionId ?? ''}
                onChange={(event) => {
                  setSessionId(Number(event.target.value) || null)
                  setPreview(null)
                  setError(null)
                }}
              >
                {sessions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} · {item.client || '未填称呼'} · {item.photoCount} 张 ·{' '}
                    {formatDate(item.createdAt)}
                    {item.receivedAt ? ' · 已回传' : ''}
                  </option>
                ))}
              </select>

              {session && (
                <div className="mt-1.5 fs-1 text-[var(--faint)]">
                  这一单共 {session.photoCount} 张
                  {session.receivedAt ? `，上次回传于 ${formatDate(session.receivedAt)}` : '，还没收到回传'}
                  。重新导入会覆盖上一次结果。
                </div>
              )}

              <label className="mt-3 block fs-2 text-[var(--muted)] mb-1">粘贴对方发回来的文字</label>
              <textarea
                className="input w-full h-[150px] py-2 resize-none font-mono fs-2 leading-5"
                placeholder={SAMPLE}
                value={text}
                onChange={(event) => {
                  setText(event.target.value)
                  setPreview(null)
                  setError(null)
                }}
              />

              <div className="mt-2 flex items-center gap-2">
                <button
                  className="btn btn-sm px-2.5"
                  disabled={phase !== 'idle' || !sessionId || !text.trim()}
                  onClick={() => void parse()}
                >
                  {phase === 'parsing' ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  {phase === 'parsing' ? '解析中…' : '解析'}
                </button>
                <span className="fs-1 text-[var(--faint)]">
                  只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认
                </span>
              </div>

              {preview && (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 fs-2">
                    <span className="text-[var(--success)]">✓ 要的 {keepCount} 张</span>
                    <span className="text-[var(--warn)]">要修 {fixCount} 张</span>
                    {rejectCount > 0 || preview.rejectRest ? (
                      <span className="text-[var(--muted)]">不要 {rejectCount} 张</span>
                    ) : (
                      <span className="text-[var(--muted)]">其余照片保持未处理</span>
                    )}
                  </div>
                  {preview.paired && preview.paired > 0 && (
                    <div className="mt-1 fs-1 text-[var(--muted)]">
                      同时挂到原片与成片：额外 {preview.paired} 张
                    </div>
                  )}
                  {preview.fixQueue && preview.fixQueue.total > 0 && (
                    <div className="mt-1 fs-1 text-[var(--muted)]">
                      补修队列 {preview.fixQueue.total} 张原片（要修 {preview.fixQueue.fix} · 成片加选反查{' '}
                      {preview.fixQueue.keepRetouched}）
                    </div>
                  )}
                  {preview.note && (
                    <div className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-1.5 fs-2 leading-5 text-[var(--text)] whitespace-pre-wrap">
                      对方备注：{preview.note}
                    </div>
                  )}
                  {preview.unmatched.length > 0 && (
                    <div className="mt-1.5 flex items-start gap-1.5 fs-1 leading-4 text-[var(--warn)]">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                      <span>
                        {preview.unmatched.length} 个编号对不上：{preview.unmatched.join(', ')}
                        （可能对方手改过，确认后再导入）
                      </span>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="mt-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border)] flex items-center gap-2">
          <span className="fs-1 text-[var(--faint)]">
            回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button className="btn btn-sm btn-ghost px-2.5" onClick={onClose}>
              取消
            </button>
            <button
              className="btn btn-sm px-2.5"
              disabled={
                !preview ||
                phase !== 'idle' ||
                (!preview.keep.length &&
                  !preview.fix.length &&
                  !preview.reject.length &&
                  !preview.rejectRest &&
                  !preview.note.trim())
              }
              onClick={() => void apply()}
            >
              {phase === 'applying' ? '写入中…' : '确认导入'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
