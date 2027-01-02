import { Download, Upload } from 'lucide-react'
import { useI18n } from '../../hooks/useI18n'
import { Button, FieldRow } from '../ui'
import type { useConfigTransfer } from './useConfigTransfer'
import { Card, Note, Section } from './shared'

interface StorageDataSectionProps {
  transfer: ReturnType<typeof useConfigTransfer>
  onOpenAutoBackup: () => void
}

/** 数据管理与备份恢复：自动备份入口 + 从关于页整组迁入的配置导出 / 导入 */
export function StorageDataSection({ transfer, onOpenAutoBackup }: StorageDataSectionProps) {
  const { t } = useI18n()
  const {
    transferMsg,
    transferError,
    transferBusy,
    needReload,
    exportConfig,
    importConfig
  } = transfer

  return (
    <Section title={t('settings.storage.dataSection')}>
      <Card className="space-y-3">
        <FieldRow title={t('settings.storage.autoBackup')} description={t('settings.storage.autoBackupDesc')}>
          <Button size="sm" className="px-2" onClick={onOpenAutoBackup}>
            {t('settings.storage.autoBackupSettings')}
          </Button>
        </FieldRow>

        <div className="space-y-2 border-t border-[var(--border)] pt-2">
          <Note>{t('settings.storage.configDesc')}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<Download size={14} />}
              onClick={() => void exportConfig()}
              disabled={transferBusy !== null}
            >
              {transferBusy === 'export'
                ? t('settings.storage.exporting')
                : t('settings.storage.exportConfig')}
            </Button>
            <Button
              size="sm"
              className="px-2"
              icon={<Upload size={14} />}
              onClick={() => void importConfig()}
              disabled={transferBusy !== null}
            >
              {transferBusy === 'import'
                ? t('settings.storage.importing')
                : t('settings.storage.importConfig')}
            </Button>
            {needReload && (
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                onClick={() => window.location.reload()}
              >
                {t('settings.storage.reloadUi')}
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

        <Note>{t('settings.storage.backupBoundary')}</Note>
      </Card>
    </Section>
  )
}
