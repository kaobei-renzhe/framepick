import { useState } from 'react'
import { FileText } from 'lucide-react'
import { THUMB_CACHE_LIMIT_DEFAULT, THUMB_CACHE_LIMIT_OPTIONS } from '@shared/thumbs'
import { formatBytes } from '../../lib/format'
import { useI18n } from '../../hooks/useI18n'
import AutoBackupDialog from '../AutoBackupDialog'
import Progress from '../Progress'
import { Button, FieldRow, Select, SwitchRow } from '../ui'
import type { useStorageSettings } from './useStorageSettings'
import type { useXmpSettings } from './useXmpSettings'
import type { useConfigTransfer } from './useConfigTransfer'
import { StorageDataSection } from './StorageDataSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'

interface StoragePanelProps {
  settings: ReturnType<typeof useStorageSettings>
  xmpState: ReturnType<typeof useXmpSettings>
  transfer: ReturnType<typeof useConfigTransfer>
  onNotify?: (text: string) => void
}

/** 存储位置页：四组主区（索引 / 缩略图 / XMP / 数据管理与备份恢复）+ 默认折叠细节 */
export function StoragePanel({ settings, xmpState, transfer, onNotify }: StoragePanelProps) {
  const { t } = useI18n()
  const [autoBackupOpen, setAutoBackupOpen] = useState(false)
  const {
    storage,
    indexBusy,
    indexMsg,
    thumbStats,
    thumbBusy,
    thumbMsg,
    thumbLimit,
    limitBusy,
    changeLimit,
    clearThumbs,
    moveIndex
  } = settings
  const { xmp, xmpBusy, xmpMsg, xmpProgress, changeXmp, exportAllXmp, checkXmp } = xmpState

  const limitOptions = THUMB_CACHE_LIMIT_OPTIONS.map((option) => ({
    value: String(option.value),
    label: t(option.labelKey)
  }))

  return (
    <>
      <PanelIntro>{t('settings.storage.purpose')}</PanelIntro>

      <Section title={t('settings.storage.locationSection')}>
        {!storage ? (
          <Note>{t('settings.storage.loading')}</Note>
        ) : (
          <Card className="space-y-2">
            <div>
              <div className="fs-2 text-[var(--faint)]">{t('settings.storage.libraryDirLabel')}</div>
              <div className="break-all fs-2 leading-[1.55] text-[var(--text)] select-text">
                {storage.library}
              </div>
            </div>
            <div>
              <div className="fs-2 text-[var(--faint)]">{t('settings.storage.indexDirLabel')}</div>
              <div className="break-all fs-2 leading-[1.55] text-[var(--text)] select-text">
                {storage.indexDir}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                className="px-2"
                disabled={indexBusy}
                onClick={() => void moveIndex(undefined)}
                title={t('settings.storage.changeLocationTitle')}
              >
                {indexBusy ? t('settings.storage.moving') : t('settings.storage.changeLocation')}
              </Button>
              {storage.indexDir !== storage.library && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={indexBusy}
                  onClick={() => void moveIndex(null)}
                >
                  {t('settings.storage.resetLocation')}
                </Button>
              )}
            </div>
            <Note>{t('settings.storage.indexDesc')}</Note>
            {indexMsg && <Note tone="accent">{indexMsg}</Note>}
          </Card>
        )}
      </Section>

      <Section title={t('settings.storage.thumbSection')}>
        <Card className="space-y-2">
          {!thumbStats ? (
            <Note>{t('settings.storage.thumbCounting')}</Note>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: t('settings.storage.tierLow'), data: thumbStats.low },
                  { label: t('settings.storage.tierMid'), data: thumbStats.mid },
                  { label: t('settings.storage.tierHigh'), data: thumbStats.high }
                ].map(({ label, data }) => (
                  <div key={label}>
                    <div className="fs-1 text-[var(--faint)]">{label}</div>
                    <div className="fs-2 text-[var(--text)] tabular-nums">
                      {formatBytes(data.bytes)}
                    </div>
                    <div className="fs-1 text-[var(--faint)] tabular-nums">
                      {t('settings.storage.thumbCount', { count: data.count })}
                    </div>
                  </div>
                ))}
              </div>
              <FieldRow title={t('settings.storage.highLimitLabel')} align="center">
                <Select
                  className="w-[104px]"
                  aria-label={t('settings.storage.highLimitLabel')}
                  value={String(thumbLimit ?? THUMB_CACHE_LIMIT_DEFAULT)}
                  onChange={(value) => void changeLimit(Number(value))}
                  disabled={limitBusy || thumbLimit === null}
                  title={t('settings.storage.highLimitTitle')}
                  options={limitOptions}
                />
              </FieldRow>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  className="px-2"
                  disabled={thumbBusy || thumbStats.high.count === 0}
                  onClick={() => void clearThumbs('high')}
                  title={t('settings.storage.clearHighTitle')}
                >
                  {thumbBusy ? t('settings.storage.clearing') : t('settings.storage.clearHighThumbs')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={thumbBusy}
                  onClick={() => void clearThumbs('all')}
                  title={t('settings.storage.rebuildAllTitle')}
                >
                  {t('settings.storage.rebuildAll')}
                </Button>
              </div>
              <Note>{t('settings.storage.thumbDesc')}</Note>
              {thumbMsg && <Note tone="accent">{thumbMsg}</Note>}
            </>
          )}
        </Card>
      </Section>

      <Section
        title={
          <span className="flex items-center gap-1.5">
            <FileText size={14} /> {t('settings.storage.xmpSection')}
          </span>
        }
      >
        {!xmp ? (
          <Note>{t('settings.storage.loading')}</Note>
        ) : (
          <Card className="space-y-2">
            <SwitchRow
              label={t('settings.storage.xmpEnableLabel')}
              description={t('settings.storage.xmpDesc')}
              checked={xmp.enabled}
              onChange={(next) => void changeXmp({ enabled: next })}
              toggleTitle={
                xmp.enabled
                  ? t('settings.storage.xmpToggleOff')
                  : t('settings.storage.xmpToggleOn')
              }
            />
            <div className="border-t border-[var(--border)] pt-2">
              <SwitchRow
                label={t('settings.storage.xmpIgnoreLabel')}
                description={t('settings.storage.xmpIgnoreDesc')}
                checked={xmp.ignoreExternal}
                disabled={!xmp.enabled}
                onChange={(next) => void changeXmp({ ignoreExternal: next })}
                toggleTitle={
                  xmp.ignoreExternal
                    ? t('settings.storage.xmpPromptRestore')
                    : t('settings.storage.xmpPromptIgnore')
                }
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-2">
              <Button
                size="sm"
                className="px-2"
                disabled={xmpBusy}
                onClick={() => void exportAllXmp()}
                title={t('settings.storage.exportAllXmpTitle')}
              >
                {t('settings.storage.exportAllXmp')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={xmpBusy || !xmp.enabled}
                onClick={() => void checkXmp()}
                title={t('settings.storage.checkExternalTitle')}
              >
                {t('settings.storage.checkExternal')}
              </Button>
              <Note>{t('settings.storage.xmpImportNote')}</Note>
            </div>
            {xmpProgress && (
              <div>
                <div className="flex items-center justify-between fs-1 text-[var(--faint)]">
                  <span>
                    {xmpProgress.phase === 'write'
                      ? t('settings.storage.xmpProgressWriting')
                      : t('settings.storage.xmpProgressChecking')}
                  </span>
                  <span className="tabular-nums">
                    {xmpProgress.done}/{xmpProgress.total}
                  </span>
                </div>
                <Progress
                  value={
                    xmpProgress.total
                      ? Math.round((xmpProgress.done / xmpProgress.total) * 100)
                      : 0
                  }
                  label={t('settings.storage.xmpProgressLabel')}
                  className="mt-1"
                />
                <div className="mt-1 truncate fs-1 text-[var(--faint)]">
                  {xmpProgress.current}
                </div>
              </div>
            )}
            {xmpMsg && <Note tone="accent">{xmpMsg}</Note>}
          </Card>
        )}
      </Section>

      <StorageDataSection transfer={transfer} onOpenAutoBackup={() => setAutoBackupOpen(true)} />

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.storage.thumbDetailTitle')}</div>
          <Note className="mt-1">{t('settings.storage.thumbDetail')}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.storage.xmpDetailTitle')}</div>
          <Note className="mt-1">{t('settings.storage.xmpDetail')}</Note>
        </div>
      </Collapsible>

      {autoBackupOpen && (
        <AutoBackupDialog
          onClose={() => setAutoBackupOpen(false)}
          onSaved={(saved) => {
            onNotify?.(
              saved.enabled
                ? t('settings.storage.autoBackupEnabled', {
                    days: saved.intervalDays,
                    keep: saved.keep
                  })
                : t('settings.storage.autoBackupDisabled')
            )
          }}
        />
      )}
    </>
  )
}
