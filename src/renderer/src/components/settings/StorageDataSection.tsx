import { Download, Upload } from 'lucide-react'
import { Button, FieldRow } from '../ui'
import type { useConfigTransfer } from './useConfigTransfer'
import { Card, Note, Section } from './shared'
import {
  STORAGE_AUTO_BACKUP_DESC,
  STORAGE_BACKUP_BOUNDARY,
  STORAGE_CONFIG_DESC
} from './copy'

interface StorageDataSectionProps {
  transfer: ReturnType<typeof useConfigTransfer>
  onOpenAutoBackup: () => void
}

/** 数据管理与备份恢复：自动备份入口 + 从关于页整组迁入的配置导出 / 导入 */
export function StorageDataSection({ transfer, onOpenAutoBackup }: StorageDataSectionProps) {
  const {
    transferMsg,
    transferError,
    transferBusy,
    needReload,
    exportConfig,
    importConfig
  } = transfer

  return (
    <Section title="数据管理与备份恢复">
      <Card className="space-y-3">
        <FieldRow title="自动备份" description={STORAGE_AUTO_BACKUP_DESC}>
          <Button size="sm" className="px-2" onClick={onOpenAutoBackup}>
            自动备份设置
          </Button>
        </FieldRow>

        <div className="space-y-2 border-t border-[var(--border)] pt-2">
          <Note>{STORAGE_CONFIG_DESC}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<Download size={14} />}
              onClick={() => void exportConfig()}
              disabled={transferBusy !== null}
            >
              {transferBusy === 'export' ? '导出中…' : '导出配置'}
            </Button>
            <Button
              size="sm"
              className="px-2"
              icon={<Upload size={14} />}
              onClick={() => void importConfig()}
              disabled={transferBusy !== null}
            >
              {transferBusy === 'import' ? '导入中…' : '导入配置'}
            </Button>
            {needReload && (
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                onClick={() => window.location.reload()}
              >
                重新载入界面
              </Button>
            )}
          </div>
          {transferMsg && (
            <div
              className={`break-all fs-2 leading-[1.55] select-text ${
                transferError ? 'text-[var(--danger-text)]' : 'text-[var(--accent-text)]'
              }`}
            >
              {transferMsg}
            </div>
          )}
        </div>

        <Note>{STORAGE_BACKUP_BOUNDARY}</Note>
      </Card>
    </Section>
  )
}
