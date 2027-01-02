import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, CheckCheck, Download, FolderOpen, Images, Loader2, Pencil, Send, Trash2, Upload } from 'lucide-react'
import type { PickSessionItem, PickSessionSummary } from '@shared/types'
import { formatDate, thumbUrl } from '../lib/format'
import DraftPhotoPicker from './DraftPhotoPicker'
import { explainError } from '../lib/errorHint'
import { translate, type Locale, type MessageKey } from '@shared/i18n'
import { getLocale } from '../lib/i18n'
import { useI18n } from '../hooks/useI18n'

interface PickDeliveryProps {
  onBack: () => void
  /** 打开粘贴反馈弹窗，并预选这一单 */
  onOpenImport: (sessionId: number) => void
  /** 回主图库只看这一单客户选中的照片 */
  onViewSession: (sessionId: number) => void
  /** 删除记录后通知外面刷新统计与筛选 */
  onDeleted: (sessionId: number) => void
  /** 用这一单「要 + 要修」的照片打开导出成品 */
  onExportFinals: (itemIds: number[]) => void
  /** 草稿单：生成选片页（写回同一单） */
  onExportDraft: (session: PickSessionSummary, itemIds: number[]) => void
  /** 回主图库重新选一批照片 */
  onPickNew: () => void
  /** 回传或删除后递增，用来重新拉会话 */
  refreshTick: number
}

type SessionState = 'draft' | 'sent' | 'done'

function stateOf(session: PickSessionSummary): SessionState {
  if (session.receivedAt) return 'done'
  if (session.sentAt) return 'sent'
  return 'draft'
}

const STATE_LABEL_KEY: Record<SessionState, MessageKey> = { draft: 'flow.pick.state.draft', sent: 'flow.pick.state.sent', done: 'flow.pick.state.done' }

function pad3(value: number): string {
  return String(value).padStart(3, '0')
}

function daysAgo(timestamp: number, locale: Locale = getLocale()): string {
  const days = Math.floor((Date.now() - timestamp) / 86_400_000)
  return days <= 0 ? translate(locale, 'flow.pick.today') : translate(locale, 'flow.pick.daysAgo', { days })
}

/** 列表显示的时间和排序用的时间是同一个，避免"看着旧却排最前" */
function listTimestamp(session: PickSessionSummary, locale: Locale = getLocale()): string {
  if (session.receivedAt) return translate(locale, 'flow.pick.time.reply', { date: formatDate(session.receivedAt) })
  if (session.sentAt) return translate(locale, 'flow.pick.time.sent', { date: formatDate(session.sentAt) })
  return translate(locale, 'flow.pick.time.updated', { date: formatDate(session.updatedAt) })
}

function ActionBadge({ action }: { action: PickSessionItem['action'] }) {
  const { t } = useI18n()
  if (action === 'keep') {
    return <span className="rounded-lg bg-[var(--accent)] px-1.5 py-0.5 fs-1 text-[var(--on-accent)]">{t('flow.pick.action.keep')}</span>
  }
  if (action === 'fix') {
    return <span className="rounded-lg bg-[var(--panel-3)] px-1.5 py-0.5 fs-1 text-[var(--text)]">{t('flow.pick.action.fix')}</span>
  }
  if (action === 'reject') {
    return <span className="rounded-lg bg-[var(--panel-3)] px-1.5 py-0.5 fs-1 text-[var(--faint)]">{t('flow.pick.action.reject')}</span>
  }
  return <span className="rounded-lg bg-[var(--panel-3)] px-1.5 py-0.5 fs-1 text-[var(--faint)]">{t('flow.pick.action.pending')}</span>
}

/** 流程线上的一个节点：编号 + 当前状态 + 可选操作 */
function FlowStep({
  index,
  title,
  value,
  tone,
  action
}: {
  index: number
  title: string
  value: string
  tone: 'done' | 'active' | 'idle'
  action?: ReactNode
}) {
  const toneClass =
    tone === 'done'
      ? 'border-[var(--success-border)] bg-[var(--success-soft)]'
      : tone === 'active'
        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
        : 'border-[var(--border)] bg-[var(--panel-2)]'
  return (
    <div className={`min-w-[148px] flex-1 rounded-2xl border px-3 py-2 ${toneClass}`}>
      <div className="flex items-center gap-1.5 fs-1 text-[var(--faint)]">
        <span className="grid h-4 w-4 place-items-center rounded-full bg-[var(--panel-3)] fs-1 tabular-nums">
          {index}
        </span>
        {title}
      </div>
      <div className="mt-1 fs-2 text-[var(--text)]">{value}</div>
      {action && <div className="mt-1.5">{action}</div>}
    </div>
  )
}

export default function PickDelivery({
  onBack, onOpenImport, onViewSession, onDeleted, onExportFinals, onExportDraft, onPickNew, refreshTick
}: PickDeliveryProps) {
  const { t, locale } = useI18n()
  const [sessions, setSessions] = useState<PickSessionSummary[] | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [items, setItems] = useState<PickSessionItem[]>([])
  const [loadingItems, setLoadingItems] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** 草稿单轻量编辑：只改标题和客户 */
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftClient, setDraftClient] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  /** 草稿照片集编辑弹层 */
  const [photoOpen, setPhotoOpen] = useState(false)

  // 每次回传 / 删除后 refreshTick 递增，重新拉一次会话状态
  useEffect(() => {
    let cancelled = false
    window.api
      .listPickSessions()
      .then((list) => {
        if (cancelled) return
        setSessions(list)
        setSelectedId((current) =>
          current && list.some((session) => session.id === current) ? current : (list[0]?.id ?? null)
        )
      })
      .catch((err) => {
        if (cancelled) return
        setSessions([])
        setError(String(explainError(err) ?? err))
      })
    return () => {
      cancelled = true
    }
  }, [refreshTick])

  useEffect(() => {
    if (!selectedId) {
      setItems([])
      return
    }
    let cancelled = false
    setLoadingItems(true)
    window.api
      .listPickSessionItems(selectedId)
      .then((list) => {
        if (!cancelled) setItems(list)
      })
      .catch((err) => {
        if (!cancelled) setError(String(explainError(err) ?? err))
      })
      .finally(() => {
        if (!cancelled) setLoadingItems(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedId, refreshTick])

  const groups = useMemo(() => {
    const list = sessions ?? []
    return [
      {
        key: 'draft' as const,
        labelKey: STATE_LABEL_KEY.draft,
        hint: t('flow.pick.group.draftHint'),
        items: list.filter((session) => stateOf(session) === 'draft')
      },
      {
        key: 'sent' as const,
        labelKey: STATE_LABEL_KEY.sent,
        hint: t('flow.pick.group.sentHint'),
        items: list.filter((session) => stateOf(session) === 'sent')
      },
      {
        key: 'done' as const,
        labelKey: STATE_LABEL_KEY.done,
        hint: t('flow.pick.group.doneHint'),
        items: list.filter((session) => stateOf(session) === 'done')
      }
    ]
  }, [sessions, t])

  const selected = sessions?.find((session) => session.id === selectedId) ?? null
  const selectedState = selected ? stateOf(selected) : null
  const pickedIds = items
    .filter((item) => item.action === 'keep' || item.action === 'fix')
    .map((item) => item.itemId)

  // 切换单据时退出编辑，避免把上一单的标题带到下一单
  useEffect(() => {
    setEditing(false)
    setPhotoOpen(false)
  }, [selectedId])

  const startEdit = (): void => {
    if (!selected) return
    setDraftTitle(selected.title)
    setDraftClient(selected.client)
    setError(null)
    setEditing(true)
  }

  const saveDraftEdit = async (): Promise<void> => {
    if (!selected || !draftTitle.trim() || savingEdit) return
    setSavingEdit(true)
    try {
      const updated = await window.api.pickUpdateSession(selected.id, {
        title: draftTitle.trim(),
        client: draftClient.trim()
      })
      setSessions((prev) =>
        prev ? prev.map((session) => (session.id === updated.id ? updated : session)) : prev
      )
      setEditing(false)
      setError(null)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setSavingEdit(false)
    }
  }

  const remove = async (): Promise<void> => {
    if (!selected) return
    const ok = await window.api.confirm(
      t('flow.pick.confirmDeleteTitle'),
      t('flow.pick.confirmDeleteBody')
    )
    if (!ok) return
    await window.api.deletePickSession(selected.id)
    const rest = (sessions ?? []).filter((session) => session.id !== selected.id)
    setSessions(rest)
    setSelectedId(rest[0]?.id ?? null)
    onDeleted(selected.id)
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[var(--bg)]">
      <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4">
        <button className="btn btn-ghost px-2" onClick={onBack} title={t('flow.pick.back')}>
          <ArrowLeft size={14} /> {t('flow.pick.back')}
        </button>
        <div className="fs-4 font-bold">{t('flow.pick.title')}</div>
        <span className="fs-2 text-[var(--faint)]">
          {sessions === null ? t('flow.pick.loading') : t('flow.pick.count', { count: sessions.length })}
        </span>
        <button className="btn btn-primary ml-auto px-3" onClick={onPickNew}>
          <Images size={14} /> {t('flow.pick.goPick')}
        </button>
      </header>

      {error && (
        <div className="shrink-0 border-b border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2 fs-2 text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <aside className="w-[272px] shrink-0 overflow-y-auto border-r border-[var(--border)] bg-[var(--panel)]">
          {sessions === null ? (
            <div className="flex items-center gap-2 px-3 py-4 fs-2 text-[var(--muted)]">
              <Loader2 size={14} className="animate-spin" /> {t('flow.pick.loading')}
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.key}>
                <div className="flex items-center gap-2 px-3 pb-1 pt-3 fs-1 font-normal text-[var(--faint)]">
                  {t(group.labelKey)}
                  <span className="ml-auto tabular-nums">{group.items.length}</span>
                </div>
                {group.items.length === 0 ? (
                  <div className="px-3 pb-2 fs-1 leading-4 text-[var(--faint)]">
                    {group.hint}
                  </div>
                ) : (
                  group.items.map((session) => {
                    const active = session.id === selectedId
                    return (
                      <button
                        key={session.id}
                        className={`w-full border-b border-[var(--border)] px-3 py-2.5 text-left transition-colors ${
                          active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--panel-2)]'
                        }`}
                        onClick={() => setSelectedId(session.id)}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="truncate fs-2 text-[var(--text)]">{session.title}</span>
                          {session.receivedAt && (
                            <CheckCheck size={14} className="shrink-0 text-[var(--success)]" />
                          )}
                        </div>
                        <div className="mt-0.5 truncate fs-1 text-[var(--faint)]">
                          {session.client || t('flow.pick.noClient')} · {t('flow.pick.photoCount', { count: session.photoCount })} ·{' '}
                          {listTimestamp(session, locale)}
                        </div>
                        <div className="mt-1 flex items-center gap-2 fs-1 tabular-nums">
                          <span className="text-[var(--success)]">{t('flow.pick.stat.keep', { count: session.keep })}</span>
                          <span className="text-[var(--warn)]">{t('flow.pick.rowStat.fix', { count: session.fix })}</span>
                          <span className="text-[var(--faint)]">{t('flow.pick.rowStat.pending', { count: session.pending })}</span>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            ))
          )}
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto p-5">
          {!selected ? (
            <div className="grid h-full place-items-center">
              <div className="max-w-[360px] text-center">
                <Send size={28} className="mx-auto mb-3 text-[var(--faint)]" />
                <div className="fs-4 text-[var(--text)]">{t('flow.pick.emptyTitle')}</div>
                <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
                  {t('flow.pick.emptyBody')}
                </div>
                <button className="btn btn-primary mt-4 px-3" onClick={onPickNew}>
                  <Images size={14} /> {t('flow.pick.goPick')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="truncate fs-5 text-[var(--text)]">{selected.title}</h1>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 fs-1 ${
                        selectedState === 'done'
                          ? 'bg-[var(--success-soft)] text-[var(--success)]'
                          : selectedState === 'sent'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-emphasis)]'
                            : 'bg-[var(--panel-3)] text-[var(--faint)]'
                      }`}
                    >
                      {selectedState ? t(STATE_LABEL_KEY[selectedState]) : ''}
                    </span>
                  </div>
                  <div className="mt-1 fs-2 text-[var(--muted)]">
                    {selected.client || t('flow.pick.noClient')} · {t('flow.pick.photoCount', { count: selected.photoCount })} · {t('flow.pick.token', { token: selected.token })}
                  </div>
                  <div className="mt-1 fs-1 text-[var(--faint)]">
                    {selected.sentAt
                      ? t('flow.pick.meta.exported', { date: formatDate(selected.sentAt) })
                      : t('flow.pick.time.updated', { date: formatDate(selected.updatedAt) })}{' '}
                    · {selected.receivedAt ? t('flow.pick.time.reply', { date: formatDate(selected.receivedAt) }) : t('flow.pick.meta.replyNone')}
                    {selected.replyCount > 1 ? t('flow.pick.meta.replyTimes', { count: selected.replyCount }) : ''}
                  </div>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  {selected.filePath && (
                    <button
                      className="btn btn-sm btn-ghost px-2"
                      onClick={() => void window.api.showInFolder(selected.filePath as string)}
                      title={selected.filePath}
                    >
                      <FolderOpen size={14} /> {t('flow.pick.folder')}
                    </button>
                  )}
                  {selectedState === 'draft' && (
                    <button
                      className="btn btn-sm px-2"
                      onClick={() => setPhotoOpen(true)}
                      title={t('flow.pick.managePhotosTitle')}
                    >
                      <Images size={14} /> {t('flow.pick.managePhotos')}
                    </button>
                  )}
                  {selectedState === 'draft' && !editing && (
                    <button
                      className="btn btn-sm px-2"
                      onClick={startEdit}
                      title={t('flow.pick.editTitle')}
                    >
                      <Pencil size={14} /> {t('flow.pick.edit')}
                    </button>
                  )}
                  <button
                    className="btn btn-sm btn-ghost btn-danger px-2"
                    onClick={() => void remove()}
                    title={t('flow.pick.deleteButtonTitle')}
                  >
                    <Trash2 size={14} /> {t('flow.pick.delete')}
                  </button>
                  <button
                    className="btn btn-sm px-2"
                    disabled={pickedIds.length === 0}
                    onClick={() => onViewSession(selected.id)}
                    title={t('flow.pick.viewSessionTitle')}
                  >
                    <Images size={14} /> {t('flow.pick.viewSession')}
                  </button>
                </div>
              </div>

              {editing && selectedState === 'draft' && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <label className="min-w-[240px] flex-1">
                    <span className="fs-1 text-[var(--faint)]">{t('flow.pick.fieldTitle')}</span>
                    <input
                      autoFocus
                      className="input mt-1 h-7 w-full fs-2"
                      maxLength={80}
                      value={draftTitle}
                      onChange={(event) => setDraftTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void saveDraftEdit()
                        if (event.key === 'Escape') setEditing(false)
                      }}
                    />
                  </label>
                  <label className="w-[180px]">
                    <span className="fs-1 text-[var(--faint)]">{t('flow.pick.fieldClient')}</span>
                    <input
                      className="input mt-1 h-7 w-full fs-2"
                      placeholder={t('flow.pick.clientPlaceholder')}
                      maxLength={40}
                      value={draftClient}
                      onChange={(event) => setDraftClient(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void saveDraftEdit()
                        if (event.key === 'Escape') setEditing(false)
                      }}
                    />
                  </label>
                  <button
                    className="btn btn-sm btn-primary px-2.5"
                    disabled={savingEdit || !draftTitle.trim()}
                    onClick={() => void saveDraftEdit()}
                  >
                    {savingEdit ? t('flow.pick.saving') : t('flow.pick.save')}
                  </button>
                  <button
                    className="btn btn-sm btn-ghost px-2.5"
                    onClick={() => setEditing(false)}
                  >
                    {t('flow.pick.cancel')}
                  </button>
                </div>
              )}

              {/* 一条线走完：这批 → 选片页 → 发出 → 反馈 → 成品 */}
              <div className="mt-4 flex flex-wrap items-stretch gap-2">
                <FlowStep
                  index={1}
                  title={t('flow.pick.step.batch')}
                  value={t('flow.pick.photoCount', { count: selected.photoCount })}
                  tone="done"
                />
                <FlowStep
                  index={2}
                  title={t('flow.pick.step.pickbook')}
                  value={selected.filePath ? t('flow.pick.generated') : t('flow.pick.notGenerated')}
                  tone={selected.filePath ? 'done' : 'active'}
                  action={
                    selected.filePath ? (
                      <button
                        className="btn btn-sm px-2 fs-1"
                        onClick={() => void window.api.showInFolder(selected.filePath as string)}
                      >
                        <FolderOpen size={14} /> {t('flow.pick.openLocation')}
                      </button>
                    ) : (
                      <button
                        className="btn btn-sm px-2 fs-1"
                        disabled={items.length === 0}
                        onClick={() =>
                          onExportDraft(
                            selected,
                            items.map((item) => item.itemId)
                          )
                        }
                        title={t('flow.pick.generatePickbookTitle')}
                      >
                        <Send size={14} /> {t('flow.pick.generatePickbook')}
                      </button>
                    )
                  }
                />
                <FlowStep
                  index={3}
                  title={t('flow.pick.step.send')}
                  value={selected.sentAt ? daysAgo(selected.sentAt, locale) : t('flow.pick.notSent')}
                  tone={selected.sentAt ? 'done' : 'idle'}
                />
                <FlowStep
                  index={4}
                  title={t('flow.pick.step.reply')}
                  value={
                    selectedState === 'draft'
                      ? t('flow.pick.replyLocked')
                      : selected.receivedAt
                        ? t('flow.pick.replyCounts', { keep: selected.keep, fix: selected.fix })
                        : t('flow.pick.waitingReply')
                  }
                  tone={
                    selected.receivedAt ? 'done' : selectedState === 'draft' ? 'idle' : 'active'
                  }
                  action={
                    selectedState === 'draft' ? undefined : (
                      <button
                        className="btn btn-sm px-2 fs-1"
                        onClick={() => onOpenImport(selected.id)}
                      >
                        <Upload size={14} /> {selected.receivedAt ? t('flow.pick.updateReply') : t('flow.pick.pasteReply')}
                      </button>
                    )
                  }
                />
                <FlowStep
                  index={5}
                  title={t('flow.pick.exportFinals')}
                  value={pickedIds.length ? t('flow.pick.exportable', { count: pickedIds.length }) : t('flow.pick.nothingExportable')}
                  tone={pickedIds.length ? 'active' : 'idle'}
                  action={
                    <button
                      className="btn btn-sm px-2 fs-1"
                      disabled={pickedIds.length === 0}
                      onClick={() => onExportFinals(pickedIds)}
                      title={t('flow.pick.exportFinalsTitle')}
                    >
                      <Download size={14} /> {t('flow.pick.exportFinals')}
                    </button>
                  }
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 fs-2">
                <span className="text-[var(--success)]">{t('flow.pick.stat.keep', { count: selected.keep })}</span>
                <span className="text-[var(--warn)]">{t('flow.pick.stat.fix', { count: selected.fix })}</span>
                <span className="text-[var(--faint)]">{t('flow.pick.stat.reject', { count: selected.reject })}</span>
                <span className="text-[var(--faint)]">{t('flow.pick.stat.pending', { count: selected.pending })}</span>
                {selected.watermark && (
                  <span className="truncate fs-1 text-[var(--faint)]">
                    {t('flow.pick.watermark', { text: selected.watermark })}
                  </span>
                )}
              </div>

              {selected.clientNote && (
                <div className="mt-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 fs-2 leading-5 whitespace-pre-wrap text-[var(--text)]">
                  <span className="fs-1 text-[var(--muted)]">{t('flow.pick.clientNoteLabel')}</span>
                  {selected.clientNote}
                </div>
              )}

              {!selected.receivedAt && (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2 fs-2 text-[var(--muted)]">
                  {t('flow.pick.notRepliedHint')}
                </div>
              )}

              <div className="mt-4">
                {loadingItems ? (
                  <div className="flex items-center gap-2 py-6 fs-2 text-[var(--muted)]">
                    <Loader2 size={14} className="animate-spin" /> {t('flow.pick.loadingPhotos')}
                  </div>
                ) : (
                  <div className="grid grid-cols-6 gap-2">
                    {items.map((item) => (
                      <div
                        key={item.seq}
                        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel-2)]"
                        title={`${pad3(item.seq)} · ${item.name}`}
                      >
                        <div className="relative aspect-square bg-[var(--panel-3)]">
                          <img
                            src={thumbUrl(item.itemId, 'low')}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                          <span className="absolute left-1 top-1 rounded-lg bg-black/55 px-1 py-0.5 fs-1 tabular-nums text-white">
                            {pad3(item.seq)}
                          </span>
                          <span className="absolute bottom-1 right-1">
                            <ActionBadge action={item.action} />
                          </span>
                        </div>
                        <div className="truncate px-1.5 py-1 fs-1 text-[var(--faint)]">
                          {item.name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {photoOpen && selected && (
        <DraftPhotoPicker
          session={selected}
          currentItems={items}
          onClose={() => setPhotoOpen(false)}
          onSaved={(updated) => {
            setSessions((prev) =>
              prev ? prev.map((session) => (session.id === updated.id ? updated : session)) : prev
            )
            void window.api.listPickSessionItems(updated.id).then(setItems)
          }}
        />
      )}
    </div>
  )
}
