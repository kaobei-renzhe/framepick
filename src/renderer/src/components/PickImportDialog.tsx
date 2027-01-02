import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, ClipboardPaste, Loader2, X } from 'lucide-react'
import type { PickApplyResult, PickReplyPreview, PickSessionSummary } from '@shared/types'
import { formatDate } from '../lib/format'
import { useModalFocus } from '../hooks/useModalFocus'
import { useI18n } from '../hooks/useI18n'
import { explainError } from '../lib/errorHint'

interface PickImportDialogProps {
  /** 从选片记录打开时预选那一单 */
  initialSessionId?: number | null
  onClose: () => void
  onApplied: (result: PickApplyResult, sessionId: number) => void
}


export default function PickImportDialog({
  initialSessionId,
  onClose,
  onApplied
}: PickImportDialogProps) {
  const { t } = useI18n()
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
          <span id="pick-import-title" className="fs-4 font-bold">{t('flow.pickimport.title')}</span>
          <button className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onClose} title={t('flow.pickimport.closeTitle')} aria-label={t('flow.pickimport.close')}>
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {sessions === null ? (
            <div className="flex items-center gap-2 py-6 fs-2 text-[var(--muted)]">
              <Loader2 size={14} className="animate-spin" /> {t('flow.pickimport.loading')}
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center fs-2 text-[var(--faint)]">
              {t('flow.pickimport.empty')}
            </div>
          ) : (
            <>
              <label className="block fs-2 text-[var(--muted)] mb-1">{t('flow.pickimport.sessionLabel')}</label>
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
                    {item.title} · {item.client || t('flow.pickimport.noClient')} · {t('flow.pickimport.photoCount', { count: item.photoCount })} · {formatDate(item.createdAt)}
                    {item.receivedAt ? t('flow.pickimport.repliedSuffix') : ''}
                  </option>
                ))}
              </select>

              {session && (
                <div className="mt-1.5 fs-1 text-[var(--faint)]">
                  {session.receivedAt
                    ? t('flow.pickimport.sessionInfo', { count: session.photoCount, date: formatDate(session.receivedAt) })
                    : t('flow.pickimport.sessionInfoNoReply', { count: session.photoCount })}
                </div>
              )}

              <label className="mt-3 block fs-2 text-[var(--muted)] mb-1">{t('flow.pickimport.pasteLabel')}</label>
              <textarea
                className="input w-full h-[150px] py-2 resize-none font-mono fs-2 leading-5"
                placeholder={t('flow.pickimport.sample')}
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
                  {phase === 'parsing' ? t('flow.pickimport.parsing') : t('flow.pickimport.parse')}
                </button>
                <span className="fs-1 text-[var(--faint)]">
                  {t('flow.pickimport.formatHint')}
                </span>
              </div>

              {preview && (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 fs-2">
                    <span className="text-[var(--success)]">{t('flow.pickimport.keepCount', { count: keepCount })}</span>
                    <span className="text-[var(--warn)]">{t('flow.pickimport.fixCount', { count: fixCount })}</span>
                    {rejectCount > 0 || preview.rejectRest ? (
                      <span className="text-[var(--muted)]">{t('flow.pickimport.rejectCount', { count: rejectCount })}</span>
                    ) : (
                      <span className="text-[var(--muted)]">{t('flow.pickimport.restUntouched')}</span>
                    )}
                  </div>
                  {preview.paired && preview.paired > 0 && (
                    <div className="mt-1 fs-1 text-[var(--muted)]">
                      {t('flow.pickimport.pairedNote', { count: preview.paired })}
                    </div>
                  )}
                  {preview.fixQueue && preview.fixQueue.total > 0 && (
                    <div className="mt-1 fs-1 text-[var(--muted)]">
                      {t('flow.pickimport.fixQueueNote', { total: preview.fixQueue.total, fix: preview.fixQueue.fix, keepRetouched: preview.fixQueue.keepRetouched })}
                    </div>
                  )}
                  {preview.note && (
                    <div className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-1.5 fs-2 leading-5 text-[var(--text)] whitespace-pre-wrap">
                      {t('flow.pickimport.clientNote', { note: preview.note })}
                    </div>
                  )}
                  {preview.unmatched.length > 0 && (
                    <div className="mt-1.5 flex items-start gap-1.5 fs-1 leading-4 text-[var(--warn)]">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                      <span>
                        {t('flow.pickimport.unmatched', { count: preview.unmatched.length, list: preview.unmatched.join(', ') })}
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
            {t('flow.pickimport.footerNote')}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button className="btn btn-sm btn-ghost px-2.5" onClick={onClose}>
              {t('flow.pickimport.cancel')}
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
              {phase === 'applying' ? t('flow.pickimport.applying') : t('flow.pickimport.apply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
