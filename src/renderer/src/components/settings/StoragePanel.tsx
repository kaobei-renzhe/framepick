import { useState } from 'react'
import { FileText } from 'lucide-react'
import { THUMB_CACHE_LIMIT_DEFAULT, THUMB_CACHE_LIMIT_OPTIONS } from '@shared/thumbs'
import { formatBytes } from '../../lib/format'
import AutoBackupDialog from '../AutoBackupDialog'
import Progress from '../Progress'
import { Button, FieldRow, Select, SwitchRow } from '../ui'
import type { useStorageSettings } from './useStorageSettings'
import type { useXmpSettings } from './useXmpSettings'
import type { useConfigTransfer } from './useConfigTransfer'
import { StorageDataSection } from './StorageDataSection'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import {
  STORAGE_INDEX_DESC,
  STORAGE_PURPOSE,
  STORAGE_THUMB_DESC,
  STORAGE_THUMB_DETAIL,
  STORAGE_XMP_DESC,
  STORAGE_XMP_DETAIL
} from './copy'

interface StoragePanelProps {
  settings: ReturnType<typeof useStorageSettings>
  xmpState: ReturnType<typeof useXmpSettings>
  transfer: ReturnType<typeof useConfigTransfer>
  onNotify?: (text: string) => void
}

/** 存储位置页：四组主区（索引 / 缩略图 / XMP / 数据管理与备份恢复）+ 默认折叠细节 */
export function StoragePanel({ settings, xmpState, transfer, onNotify }: StoragePanelProps) {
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
    label: option.label
  }))

  return (
    <>
      <PanelIntro>{STORAGE_PURPOSE}</PanelIntro>

      <Section title="图库目录与索引缓存">
        {!storage ? (
          <Note>正在读取…</Note>
        ) : (
          <Card className="space-y-2">
            <div>
              <div className="fs-2 text-[var(--faint)]">图库目录（原图所在）</div>
              <div className="break-all fs-2 leading-[1.55] text-[var(--text)] select-text">
                {storage.library}
              </div>
            </div>
            <div>
              <div className="fs-2 text-[var(--faint)]">
                索引与缓存（图库的数据文件、缩略图、预览）
              </div>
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
                title="把图库的数据文件和缩略图缓存搬到别的文件夹，原图不动"
              >
                {indexBusy ? '移动中…' : '更改位置…'}
              </Button>
              {storage.indexDir !== storage.library && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={indexBusy}
                  onClick={() => void moveIndex(null)}
                >
                  放回图库目录
                </Button>
              )}
            </div>
            <Note>{STORAGE_INDEX_DESC}</Note>
            {indexMsg && <Note tone="accent">{indexMsg}</Note>}
          </Card>
        )}
      </Section>

      <Section title="缩略图缓存">
        <Card className="space-y-2">
          {!thumbStats ? (
            <Note>统计中…</Note>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: '低 260px', data: thumbStats.low },
                  { label: '中 720px', data: thumbStats.mid },
                  { label: '高 1440px', data: thumbStats.high }
                ].map(({ label, data }) => (
                  <div key={label}>
                    <div className="fs-1 text-[var(--faint)]">{label}</div>
                    <div className="fs-2 text-[var(--text)] tabular-nums">
                      {formatBytes(data.bytes)}
                    </div>
                    <div className="fs-1 text-[var(--faint)] tabular-nums">{data.count} 张</div>
                  </div>
                ))}
              </div>
              <FieldRow title="高清上限" align="center">
                <Select
                  className="w-[104px]"
                  aria-label="高清上限"
                  value={String(thumbLimit ?? THUMB_CACHE_LIMIT_DEFAULT)}
                  onChange={(value) => void changeLimit(Number(value))}
                  disabled={limitBusy || thumbLimit === null}
                  title="超过上限时自动删最久没看的高清图"
                  options={limitOptions}
                />
              </FieldRow>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  className="px-2"
                  disabled={thumbBusy || thumbStats.high.count === 0}
                  onClick={() => void clearThumbs('high')}
                  title="只删 1440px 那档，日常浏览不受影响"
                >
                  {thumbBusy ? '清理中…' : '清理高清缓存'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="px-2"
                  disabled={thumbBusy}
                  onClick={() => void clearThumbs('all')}
                  title="三档全删，之后按需重新生成"
                >
                  全部重建
                </Button>
              </div>
              <Note>{STORAGE_THUMB_DESC}</Note>
              {thumbMsg && <Note tone="accent">{thumbMsg}</Note>}
            </>
          )}
        </Card>
      </Section>

      <Section
        title={
          <span className="flex items-center gap-1.5">
            <FileText size={14} /> 写入照片信息（.xmp）
          </span>
        }
      >
        {!xmp ? (
          <Note>正在读取…</Note>
        ) : (
          <Card className="space-y-2">
            <SwitchRow
              label="启用写入 .xmp"
              description={STORAGE_XMP_DESC}
              checked={xmp.enabled}
              onChange={(next) => void changeXmp({ enabled: next })}
              toggleTitle={xmp.enabled ? '停止写入 .xmp' : '开始写入 .xmp'}
            />
            <div className="border-t border-[var(--border)] pt-2">
              <SwitchRow
                label="忽略外部修改"
                description="Lightroom 等软件改过 .xmp 时不再提示导入，拾帧保持自己的判断。"
                checked={xmp.ignoreExternal}
                disabled={!xmp.enabled}
                onChange={(next) => void changeXmp({ ignoreExternal: next })}
                toggleTitle={xmp.ignoreExternal ? '恢复外部修改提示' : '忽略外部修改'}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-2">
              <Button
                size="sm"
                className="px-2"
                disabled={xmpBusy}
                onClick={() => void exportAllXmp()}
                title="为所有照片生成 .xmp，用于迁移到 Lightroom 等软件"
              >
                导出全部 XMP
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="px-2"
                disabled={xmpBusy || !xmp.enabled}
                onClick={() => void checkXmp()}
                title="检查照片信息有没有被别的软件改过"
              >
                检查外部修改
              </Button>
              <Note>开启后导入新照片会读取同名 XMP</Note>
            </div>
            {xmpProgress && (
              <div>
                <div className="flex items-center justify-between fs-1 text-[var(--faint)]">
                  <span>{xmpProgress.phase === 'write' ? '正在写 XMP' : '正在检查外部修改'}</span>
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
                  label="写入 XMP 进度"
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
          <div className="fs-2 text-[var(--text)]">缩略图缓存细节</div>
          <Note className="mt-1">{STORAGE_THUMB_DETAIL}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">写入 .xmp 细节</div>
          <Note className="mt-1">{STORAGE_XMP_DETAIL}</Note>
        </div>
      </Collapsible>

      {autoBackupOpen && (
        <AutoBackupDialog
          onClose={() => setAutoBackupOpen(false)}
          onSaved={(saved) => {
            onNotify?.(
              saved.enabled
                ? `自动备份已开启 · 每 ${saved.intervalDays} 天 · 保留 ${saved.keep} 份`
                : '自动备份已关闭'
            )
          }}
        />
      )}
    </>
  )
}
