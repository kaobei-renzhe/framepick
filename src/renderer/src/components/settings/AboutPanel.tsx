import { useEffect, useState } from 'react'
import { FileText, FolderOpen, RefreshCw } from 'lucide-react'
import type { MessageKey } from '@shared/i18n'
import type { LibraryStorage, UpdateStatus } from '@shared/types'
import { useI18n } from '../../hooks/useI18n'
import Progress from '../Progress'
import { Button, IconButton } from '../ui'
import type { useAboutSettings } from './useAboutSettings'
import { Card, Collapsible, Note, PanelIntro, Section } from './shared'
import { metricsLines } from './metricsView'

/** 关于页的更新状态文案；null 表示这次不用提示 */
function updateHintText(
  status: UpdateStatus | null,
  t: (key: MessageKey, params?: Record<string, string | number>) => string
): string | null {
  if (!status) return null
  switch (status.state) {
    case 'idle':
      return null
    case 'disabled':
      return status.message ?? t('settings.about.updateDisabled')
    case 'checking':
      return t('settings.about.updateChecking')
    case 'available':
      return t('settings.about.updateAvailable', { version: status.version ?? '' })
    case 'downloading':
      return t('settings.about.updateDownloading', { percent: status.percent ?? 0 })
    case 'downloaded':
      return t('settings.about.updateDownloaded', { version: status.version ?? '' })
    case 'latest':
      return t('settings.about.updateLatest')
    case 'error':
      return t('settings.about.updateError')
  }
}

function PathRow({
  label,
  path,
  emptyHint,
  onOpen
}: {
  label: string
  path: string | null
  emptyHint?: string
  onOpen: (path: string) => void
}) {
  const { t } = useI18n()
  return (
    <div className="flex items-start gap-2 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="fs-2 text-[var(--faint)]">{label}</div>
        <div className="break-all fs-2 leading-[1.55] text-[var(--text)] select-text">
          {path ?? emptyHint ?? t('settings.about.pathUnavailable')}
        </div>
      </div>
      {path && (
        <IconButton
          size="sm"
          aria-label={t('settings.about.openFolder')}
          title={t('settings.about.openFolder')}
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
  const { t, locale } = useI18n()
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

  const updateHint = updateHintText(update, t)

  return (
    <>
      <PanelIntro>{t('settings.about.purpose')}</PanelIntro>

      <Section title={t('settings.about.versionSection')}>
        <Card className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="fs-3 font-bold">{t('app.name')}</span>
            <span className="fs-2 text-[var(--faint)]">
              {appInfo
                ? t('settings.about.version', { version: appInfo.version })
                : t('settings.about.loadingVersion')}
            </span>
            {updateEnabled &&
              (update?.state === 'downloaded' ? (
                <Button
                  size="sm"
                  className="ml-auto px-2"
                  icon={<RefreshCw size={14} />}
                  onClick={() => void window.api.updateInstall()}
                >
                  {t('settings.about.restartInstall')}
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="ml-auto px-2"
                  onClick={() => void checkUpdate()}
                  disabled={update?.state === 'checking' || update?.state === 'downloading'}
                  title={t('settings.about.checkUpdateTitle')}
                  icon={
                    <RefreshCw
                      size={14}
                      className={update?.state === 'checking' ? 'animate-spin' : ''}
                    />
                  }
                >
                  {update?.state === 'checking'
                    ? t('settings.about.checking')
                    : t('settings.about.checkUpdate')}
                </Button>
              ))}
          </div>
          {updateEnabled && updateHint && <Note>{updateHint}</Note>}
          {updateEnabled && update?.state === 'downloading' && (
            <Progress
              value={Math.min(100, Math.max(0, update.percent ?? 0))}
              label={t('settings.about.updateProgress')}
              trackClassName="h-1 overflow-hidden rounded-lg bg-[var(--border)]"
              barClassName="h-full rounded-lg bg-[var(--accent)] transition-[width]"
            />
          )}
        </Card>
      </Section>

      <Section title={t('settings.about.diagSection')}>
        <Card className="space-y-2">
          <Note>{t('settings.about.diagDesc')}</Note>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              className="px-2"
              icon={<FileText size={14} />}
              disabled={diagBusy}
              onClick={() => void exportDiagnosticLog()}
            >
              {diagBusy ? t('settings.about.exporting') : t('settings.about.exportDiag')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="px-2"
              icon={<FolderOpen size={14} />}
              onClick={() => void openDiagnosticLogDir()}
            >
              {t('settings.about.openLogDir')}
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

      <Section title={t('settings.about.metricsTitle')}>
        <Card className="space-y-2">
          <Note>{t('settings.about.metricsDesc')}</Note>
          {metrics === null ? (
            <div className="fs-2 text-[var(--muted)]">{t('settings.about.metricsLoading')}</div>
          ) : (
            <div className="space-y-1">
              {metricsLines(metrics, locale).map((line) => (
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
              {t('settings.about.metricsExportJson')}
            </Button>
            <Button
              size="sm"
              className="px-2"
              icon={<FileText size={14} />}
              disabled={metricsBusy}
              onClick={() => void exportMetrics('csv')}
            >
              {t('settings.about.metricsExportCsv')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="px-2"
              disabled={metricsBusy}
              onClick={handleClear}
            >
              {confirmClear
                ? t('settings.about.metricsClearConfirm')
                : t('settings.about.metricsClear')}
            </Button>
          </div>
          <Note>{t('settings.about.metricsTip')}</Note>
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

      <Note>{t('settings.about.uninstallNote')}</Note>

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">{t('settings.about.dataDirTitle')}</div>
          <Card className="mt-1.5 py-0 divide-y divide-[var(--border)]">
            <PathRow
              label={t('settings.about.dirLibrary')}
              path={storage?.library ?? null}
              emptyHint={t('settings.about.dirLibraryEmpty')}
              onOpen={(path) => void openDir(path)}
            />
            {storage && storage.indexDir !== storage.library && (
              <PathRow
                label={t('settings.about.dirIndex')}
                path={storage.indexDir}
                onOpen={(path) => void openDir(path)}
              />
            )}
            <PathRow
              label={t('settings.about.dirAppSettings')}
              path={appInfo?.userData ?? null}
              emptyHint={t('settings.about.loadingDir')}
              onOpen={(path) => void openDir(path)}
            />
            <PathRow
              label={t('settings.about.dirAiModels')}
              path={appInfo?.modelsDir ?? null}
              emptyHint={t('settings.about.loadingDir')}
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
