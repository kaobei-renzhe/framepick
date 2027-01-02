import { useEffect, useState } from 'react'
import type { PickSessionSummary } from '@shared/types'
import PickDelivery from '../../components/PickDelivery'
import PickImportDialog from '../../components/PickImportDialog'
import PickExportDialog from '../../components/PickExportDialog'
import FinalsExportDialog from '../../components/FinalsExportDialog'
import { folderName } from '../../lib/format'
import { pickExportNotice } from '../pickbook/view'
import ProjectList from '../projects/ProjectList'
import ProjectDetail from '../projects/ProjectDetail'
import { useProjects } from '../projects/useProjects'
import { useI18n } from '../../hooks/useI18n'

interface DeliverModeProps {
  hasLibrary: boolean
  /** 回到图库模式（也用于无图库空态的去图库） */
  onBack: () => void
  /** 去图库重新选一批照片 */
  onPickNew: () => void
  /** 回图库只看这一单 */
  onViewSession: (sessionId: number) => void
  /** 删除选片单后通知外面清理关联筛选并刷新统计 */
  onSessionDeleted: (sessionId: number) => void
  onNotify: (text: string) => void
  /** 通知外面刷新图库（回传可能改了 XMP 等） */
  onBump: () => void
  /** 交付内弹层打开时通知 App 挡住全局快捷键 */
  onModalChange?: (open: boolean) => void
}

type DeliverTab = 'projects' | 'sessions'

/**
 * 交付模式：默认「项目」子页签；「选片单」保留既有 PickDelivery 与三个弹层，
 * 只在这里合并弹层开关与切换页签，避免 App 继续膨胀。
 */
export default function DeliverMode({
  hasLibrary,
  onBack,
  onPickNew,
  onViewSession,
  onSessionDeleted,
  onNotify,
  onBump,
  onModalChange
}: DeliverModeProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<DeliverTab>('projects')
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)
  const [importOpen, setImportOpen] = useState(false)
  const [importSessionId, setImportSessionId] = useState<number | null>(null)
  const [exportDraft, setExportDraft] = useState<{
    session: PickSessionSummary
    itemIds: number[]
  } | null>(null)
  const [finalsIds, setFinalsIds] = useState<number[] | null>(null)
  const projects = useProjects(onNotify)
  const refreshProjects = projects.refresh

  const modalOpen =
    importOpen || exportDraft !== null || finalsIds !== null || projectDialogOpen
  useEffect(() => {
    onModalChange?.(modalOpen)
    return () => {
      if (modalOpen) onModalChange?.(false)
    }
  }, [modalOpen, onModalChange])

  useEffect(() => {
    if (tab === 'projects' && activeProjectId === null) void refreshProjects()
  }, [tab, activeProjectId, refreshProjects])

  if (!hasLibrary) {
    return (
      <div className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center">
        <div className="max-w-[420px] text-center">
          <div className="fs-4 text-[var(--text)]">{t('flow.projects.noLibraryTitle')}</div>
          <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
            {t('flow.projects.noLibraryBody')}
          </div>
          <button type="button" className="btn mt-4 px-3" onClick={onBack}>
            {t('flow.projects.backToLibrary')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 top-9 z-30 flex flex-col bg-[var(--bg)]">
        <div
          className="flex h-[44px] shrink-0 items-center gap-1.5 border-b border-[var(--border)] bg-[var(--panel)] px-4"
          role="group"
          aria-label={t('flow.projects.tabsLabel')}
        >
          {(['projects', 'sessions'] as const).map((id) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                data-deliver-tab={id}
                aria-pressed={active}
                onClick={() => setTab(id)}
                className={`btn btn-sm px-3 ${
                  active
                    ? 'border-[var(--accent)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                    : 'btn-ghost text-[var(--muted)]'
                }`}
              >
                {id === 'projects' ? t('flow.projects.tabProjects') : t('flow.projects.tabSessions')}
              </button>
            )
          })}
        </div>
        <div className="relative min-h-0 flex-1">
          {tab === 'projects' ? (
            activeProjectId === null ? (
              <ProjectList
                controller={projects}
                onOpenProject={setActiveProjectId}
                onGoLibrary={onBack}
                onModalOpenChange={setProjectDialogOpen}
                onNotify={onNotify}
              />
            ) : (
              <ProjectDetail
                projectId={activeProjectId}
                controller={projects}
                onBack={() => {
                  setActiveProjectId(null)
                  void refreshProjects()
                }}
                onNotify={onNotify}
                onModalOpenChange={setProjectDialogOpen}
              />
            )
          ) : (
            <PickDelivery
              refreshTick={refreshTick}
              onBack={onBack}
              onPickNew={onPickNew}
              onOpenImport={(sessionId) => {
                setImportSessionId(sessionId)
                setImportOpen(true)
              }}
              onViewSession={onViewSession}
              onExportFinals={(itemIds) => setFinalsIds(itemIds)}
              onExportDraft={(session, itemIds) => setExportDraft({ session, itemIds })}
              onDeleted={(sessionId) => {
                setRefreshTick((value) => value + 1)
                onSessionDeleted(sessionId)
              }}
            />
          )}
        </div>
      </div>

      {importOpen && (
        <PickImportDialog
          initialSessionId={importSessionId}
          onClose={() => setImportOpen(false)}
          onApplied={(result) => {
            setImportOpen(false)
            setImportSessionId(null)
            setRefreshTick((value) => value + 1)
            onNotify(
              t('flow.deliver.applied', {
                count: result.keep + result.fix,
                fix: result.fix,
                parts: [
                  result.unmatched.length ? t('flow.deliver.partUnmatched', { count: result.unmatched.length }) : '',
                  result.replyCount > 1 ? t('flow.deliver.partReplyTimes', { count: result.replyCount }) : '',
                  result.paired && result.paired > 0 ? t('flow.deliver.partPaired', { count: result.paired }) : '',
                  result.fixQueue && result.fixQueue.total > 0 ? t('flow.deliver.partFixQueue', { count: result.fixQueue.total }) : ''
                ].join('')
              })
            )
            onBump()
          }}
        />
      )}

      {exportDraft && (
        <PickExportDialog
          itemIds={exportDraft.itemIds}
          defaultTitle={exportDraft.session.title}
          sessionId={exportDraft.session.id}
          defaultClient={exportDraft.session.client}
          onClose={() => setExportDraft(null)}
          onExported={(result) => {
            onNotify(pickExportNotice(result))
            setRefreshTick((value) => value + 1)
            onBump()
          }}
        />
      )}

      {finalsIds && (
        <FinalsExportDialog
          itemIds={finalsIds}
          onClose={() => setFinalsIds(null)}
          onExported={(result) => {
            onNotify(
              t('flow.deliver.exported', {
                count: result.count,
                folder: folderName(result.dir),
                failed: result.failed.length ? t('flow.deliver.exportFailed', { count: result.failed.length }) : ''
              })
            )
          }}
        />
      )}
    </>
  )
}
