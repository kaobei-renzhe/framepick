import { useEffect, useState } from 'react'
import type { PickSessionSummary } from '@shared/types'
import PickDelivery from '../../components/PickDelivery'
import PickImportDialog from '../../components/PickImportDialog'
import PickExportDialog from '../../components/PickExportDialog'
import FinalsExportDialog from '../../components/FinalsExportDialog'
import { formatBytes, folderName } from '../../lib/format'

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

/**
 * 交付模式：复用既有 PickDelivery 的全部能力，并把只属于交付的
 * 回传粘贴 / 浏览页导出 / 成品导出弹层收在这里，避免 App 继续膨胀。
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
  const [refreshTick, setRefreshTick] = useState(0)
  const [importOpen, setImportOpen] = useState(false)
  const [importSessionId, setImportSessionId] = useState<number | null>(null)
  const [exportDraft, setExportDraft] = useState<{
    session: PickSessionSummary
    itemIds: number[]
  } | null>(null)
  const [finalsIds, setFinalsIds] = useState<number[] | null>(null)

  const modalOpen = importOpen || exportDraft !== null || finalsIds !== null
  useEffect(() => {
    onModalChange?.(modalOpen)
    return () => {
      if (modalOpen) onModalChange?.(false)
    }
  }, [modalOpen, onModalChange])

  if (!hasLibrary) {
    return (
      <div className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center">
        <div className="max-w-[420px] text-center">
          <div className="fs-4 text-[var(--text)]">先在项目里创建选片单</div>
          <div className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
            项目功能随批次 4 上线；先在图库里选好照片，再创建选片单。
          </div>
          <button type="button" className="btn mt-4 px-3" onClick={onBack}>
            回到图库
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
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

      {importOpen && (
        <PickImportDialog
          initialSessionId={importSessionId}
          onClose={() => setImportOpen(false)}
          onApplied={(result) => {
            setImportOpen(false)
            setImportSessionId(null)
            setRefreshTick((value) => value + 1)
            onNotify(
              `浏览页已选 ${result.keep + result.fix} 张（要修 ${result.fix} 张）${
                result.unmatched.length ? ` · ${result.unmatched.length} 个编号对不上` : ''
              }${result.replyCount > 1 ? ` · 第 ${result.replyCount} 次回传` : ''}`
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
            onNotify(
              `已生成浏览页 · ${result.count} 张 · ${formatBytes(result.bytes)}${
                result.failed.length ? `（${result.failed.length} 张读取失败已跳过）` : ''
              }`
            )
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
              `已导出 ${result.count} 张到 ${folderName(result.dir)}${
                result.failed.length ? `（${result.failed.length} 张失败）` : ''
              }`
            )
          }}
        />
      )}
    </>
  )
}
