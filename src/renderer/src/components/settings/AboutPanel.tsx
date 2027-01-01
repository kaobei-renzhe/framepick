import { useEffect, useState } from 'react'
import { FileText, FolderOpen, RefreshCw } from 'lucide-react'
import type { LibraryStorage, UpdateStatus } from '@shared/types'
import Progress from '../Progress'
import { Button, IconButton } from '../ui'
import type { useAboutSettings } from './useAboutSettings'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import { metricsLines } from './metricsView'
import {
  ABOUT_DIAG_DESC,
  ABOUT_METRICS_CLEAR,
  ABOUT_METRICS_CLEAR_CONFIRM,
  ABOUT_METRICS_DESC,
  ABOUT_METRICS_EXPORT_CSV,
  ABOUT_METRICS_EXPORT_JSON,
  ABOUT_METRICS_LOADING,
  ABOUT_METRICS_TIP,
  ABOUT_METRICS_TITLE,
  ABOUT_PURPOSE,
  ABOUT_UNINSTALL_NOTE
} from './copy'

/** 关于页的更新状态文案；null 表示这次不用提示 */
function updateHintText(status: UpdateStatus | null): string | null {
  if (!status) return null
  switch (status.state) {
    case 'idle':
      return null
    case 'disabled':
      return status.message ?? '没有配置更新地址'
    case 'checking':
      return '正在检查更新…'
    case 'available':
      return `发现新版本 ${status.version ?? ''}，开始下载…`
    case 'downloading':
      return `正在下载新版本 ${status.percent ?? 0}%`
    case 'downloaded':
      return `新版本 ${status.version ?? ''} 已下载，重启后生效`
    case 'latest':
      return '已是最新版本'
    case 'error':
      return '检查更新失败，稍后再试'
  }
}

function PathRow({
  label,
  path,
  emptyHint = '暂不可用',
  onOpen
}: {
  label: string
  path: string | null
  emptyHint?: string
  onOpen: (path: string) => void
}) {
  return (
    <div className="flex items-start gap-2 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="fs-2 text-[var(--faint)]">{label}</div>
        <div className="break-all fs-2 leading-[1.55] text-[var(--text)] select-text">
          {path ?? emptyHint}
        </div>
      </div>
      {path && (
        <IconButton
          size="sm"
          aria-label="打开这个目录"
          title="打开这个目录"
          className="shrink-0"
          onClick={() => onOpen(path)}
        >
          <FolderOpen size={14} />
        </IconButton>
      )}
    </div>
  )
}

interface AboutPanelProps {
  state: ReturnType<typeof useAboutSettings>
  /** 图库目录与索引位置：沿用存储位置页已拉取的快照，不重复触发 IPC */
  storage: LibraryStorage | null
}

/** 关于页：版本更新 + 诊断日志 + 本地统计 + 卸载提示；数据目录收进高级设置 */
export function AboutPanel({ state, storage }: AboutPanelProps) {
  const {
    appInfo,
    update,
    updateEnabled,
    openError,
    diagMsg,
    diagError,
    diagBusy,
    checkUpdate,
    openDir,
    exportDiagnosticLog,
    openDiagnosticLogDir,
    metrics,
    metricsMsg,
    metricsError,
    metricsBusy,
    exportMetrics,
    resetMetrics
  } = state
  const [confirmClear, setConfirmClear] = useState(false)

  // 两段式清空：首击后 4 秒未再点就自动复原，避免误清空
  useEffect(() => {
    if (!confirmClear) return
    const timer = window.setTimeout(() => setConfirmClear(false), 4000)
    return () => window.clearTimeout(timer)
  }, [confirmClear])

  const handleClear = (): void => {
    if (metricsBusy) return
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    setConfirmClear(false)
    void resetMetrics()
  }

  return (
    <>
      <PanelIntro>{ABOUT_PURPOSE}</PanelIntro>

      <Section title="版本与更新">
        <Card className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="fs-3 font-bold">拾帧</span>
            <span className="fs-2 text-[var(--faint)]">
              {appInfo ? `版本 ${appInfo.version}` : '读取版本中…'}
            </span>
            {updateEnabled &&
              (update?.state === 'downloaded' ? (
                <Button
                  size="sm"
                  className="ml-auto px-2"
                  icon={<RefreshCw size={14} />}
                  onClick={() => void window.api.updateInstall()}
                >
                  重启安装
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="ml-auto px-2"
                  onClick={() => void checkUpdate()}
                  disabled={update?.state === 'checking' || update?.state === 'downloading'}
                  title="检查有没有新版本"
                  icon={
                    <RefreshCw
                      size={14}
                      className={update?.state === 'checking' ? 'animate-spin' : ''}
                    />
                  }
                >
                  {update?.state === 'checking' ? '检查中…' : '检查更新'}
                </Button>
              ))}
          </div>
          {updateEnabled && updateHintText(update) && <Note>{updateHintText(update)}</Note>}
          {updateEnabled && update?.state === 'downloading' && (
            <Progress
              value={Math.min(100, Math.max(0, update.percent ?? 0))}
              label="更新包下载进度"
              trackClassName="h-1 overflow-hidden rounded-lg bg-[var(--border)]"
              barClassName="h-full rounded-lg bg-[var(--accent)] transition-[width]"
            />
          )}
        </Card>
      </Section>

      <Section title="诊断日志">
        <Card className="space-y-2">
          <Note>{ABOUT_DIAG_DESC}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<FileText size={14} />}
              disabled={diagBusy}
              onClick={() => void exportDiagnosticLog()}
            >
              {diagBusy ? '导出中…' : '导出诊断日志'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="px-2"
              icon={<FolderOpen size={14} />}
              onClick={() => void openDiagnosticLogDir()}
            >
              打开日志目录
            </Button>
          </div>
          {diagMsg && (
            <div
              className="break-all fs-2 leading-[1.55] select-text"
              style={{ color: diagError ? 'var(--danger-text)' : 'var(--accent-text)' }}
            >
              {diagMsg}
            </div>
          )}
        </Card>
      </Section>

      <Section title={ABOUT_METRICS_TITLE}>
        <Card className="space-y-2">
          <Note>{ABOUT_METRICS_DESC}</Note>
          {metrics === null ? (
            <div className="fs-2 text-[var(--muted)]">{ABOUT_METRICS_LOADING}</div>
          ) : (
            <div className="space-y-1">
              {metricsLines(metrics).map((line) => (
                <div key={line.key} data-metrics-line={line.key} className="fs-2 text-[var(--text)]">
                  {line.text}
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<FileText size={14} />}
              disabled={metricsBusy}
              onClick={() => void exportMetrics('json')}
            >
              {ABOUT_METRICS_EXPORT_JSON}
            </Button>
            <Button
              size="sm"
              className="px-2"
              icon={<FileText size={14} />}
              disabled={metricsBusy}
              onClick={() => void exportMetrics('csv')}
            >
              {ABOUT_METRICS_EXPORT_CSV}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="px-2"
              disabled={metricsBusy}
              onClick={handleClear}
            >
              {confirmClear ? ABOUT_METRICS_CLEAR_CONFIRM : ABOUT_METRICS_CLEAR}
            </Button>
          </div>
          <Note>{ABOUT_METRICS_TIP}</Note>
          {metricsMsg && (
            <div
              className="break-all fs-2 leading-[1.55] select-text"
              style={{ color: metricsError ? 'var(--danger-text)' : 'var(--accent-text)' }}
            >
              {metricsMsg}
            </div>
          )}
        </Card>
      </Section>

      <Note>{ABOUT_UNINSTALL_NOTE}</Note>

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">数据目录</div>
          <Card className="mt-1.5 py-0 divide-y divide-[var(--border)]">
            <PathRow
              label="图库目录"
              path={storage?.library ?? null}
              emptyHint="先打开一个图库"
              onOpen={(path) => void openDir(path)}
            />
            {storage && storage.indexDir !== storage.library && (
              <PathRow
                label="索引与缩略图"
                path={storage.indexDir}
                onOpen={(path) => void openDir(path)}
              />
            )}
            <PathRow
              label="应用设置"
              path={appInfo?.userData ?? null}
              emptyHint="正在读取…"
              onOpen={(path) => void openDir(path)}
            />
            <PathRow
              label="AI 模型"
              path={appInfo?.modelsDir ?? null}
              emptyHint="正在读取…"
              onOpen={(path) => void openDir(path)}
            />
          </Card>
          {openError && (
            <div className="mt-1.5 fs-2 leading-[1.55] text-[var(--danger-text)] select-text">
              {openError}
            </div>
          )}
        </div>
      </Collapsible>
    </>
  )
}
