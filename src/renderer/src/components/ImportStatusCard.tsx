import { AlertTriangle, CheckCircle2, Pause, Play, Upload, X } from 'lucide-react'
import type { ImportProgress, ImportResult } from '@shared/types'

interface ImportStatusCardProps {
  progress: ImportProgress | null
  running: boolean
  result: ImportResult | null
  /** 进度来源：刷新图库与恢复备份不渲染暂停/取消 */
  mode?: 'import' | 'sync' | 'restore'
  onPause: () => void
  onResume: () => void
  onCancel: () => void
  onDismiss: () => void
  onRetryErrors: () => void
  onViewErrors: () => void
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl bg-[var(--panel-2)] border border-[var(--border)] px-2 py-1.5">
      <div className="fs-1 text-[var(--faint)]">{label}</div>
      <div className={`fs-4 tabular-nums ${tone ?? 'text-[var(--text)]'}`}>{value}</div>
    </div>
  )
}

export default function ImportStatusCard({
  progress,
  running,
  result,
  mode = 'import',
  onPause,
  onResume,
  onCancel,
  onDismiss,
  onRetryErrors,
  onViewErrors
}: ImportStatusCardProps) {
  if (!running && !result) return null

  if (running) {
    const total = progress?.total ?? 0
    const done = progress?.done ?? 0
    const scanning = !progress || progress.phase === 'scanning'
    const percent = total > 0 ? Math.round((done / total) * 100) : 0
    const isImport = mode === 'import'
    const title =
      isImport && progress?.paused
        ? '导入已暂停'
        : mode === 'restore'
          ? '正在恢复备份'
          : mode === 'sync'
            ? scanning
              ? '正在扫描文件夹…'
              : '正在刷新图库'
            : scanning
              ? '正在扫描文件夹…'
              : '正在导入照片'

    return (
      <div className="absolute bottom-4 right-4 z-40 w-[360px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
        <div className="flex items-center gap-2 fs-2">
          <Upload size={14} className="text-[var(--accent-emphasis)]" />
          <span className="text-[var(--text)]">{title}</span>
          <span className="ml-auto tabular-nums text-[var(--muted)]">
            {scanning ? `${progress?.total ?? 0} 个文件` : `${done}/${total}`}
          </span>
        </div>

        <div className="mt-2 h-[4px] rounded-full bg-[var(--panel-3)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-200"
            style={{ width: `${percent}%` }}
          />
        </div>

        {!scanning && (
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <Stat label="已导入" value={progress?.added ?? 0} tone="text-[var(--success)]" />
            <Stat label="跳过重复" value={progress?.skipped ?? 0} />
            <Stat label="失败" value={progress?.failed ?? 0} tone="text-[var(--danger-text)]" />
          </div>
        )}

        <div className="mt-2 fs-2 text-[var(--muted)] truncate" title={progress?.current ?? ''}>
          {progress?.current || '正在准备…'}
        </div>

        {!scanning && (
          <div className="mt-1 fs-2 text-[var(--faint)] tabular-nums">
            剩余 {progress?.remaining ?? 0} 个文件
          </div>
        )}

        {isImport && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              className="btn btn-sm px-2"
              onClick={progress?.paused ? onResume : onPause}
            >
              {progress?.paused ? <Play size={14} /> : <Pause size={14} />}
              {progress?.paused ? '继续' : '暂停'}
            </button>
            <button className="btn btn-sm btn-ghost btn-danger px-2" onClick={onCancel}>
              取消导入
            </button>
            <span className="ml-auto fs-1 text-[var(--faint)]">可以在后台继续操作</span>
          </div>
        )}
      </div>
    )
  }

  const summary = result as ImportResult
  return (
    <div className="absolute bottom-4 right-4 z-40 w-[380px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
      <div className="flex items-center gap-2">
        {summary.cancelled ? (
          <AlertTriangle size={14} className="text-amber-300" />
        ) : (
          <CheckCircle2 size={14} className="text-[var(--success)]" />
        )}
        <span className="fs-3 text-[var(--text)]">
          {summary.cancelled
            ? '导入已取消'
            : mode === 'sync'
              ? '刷新完成'
              : mode === 'restore'
                ? '恢复完成'
                : '导入完成'}
        </span>
        <button className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onDismiss} title="关闭">
          <X size={14} />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
        <Stat label="成功导入" value={summary.added} tone="text-[var(--success)]" />
        <Stat label="跳过重复" value={summary.skipped} />
        <Stat label="失败" value={summary.failed} tone="text-[var(--danger-text)]" />
        <Stat label="找回" value={summary.relinked} />
      </div>

      <div className="mt-2 fs-2 text-[var(--faint)]">
        共扫描 {summary.scanned} 个文件
        {summary.roots.length === 1 ? ' · 已切换到导入的文件夹' : ''}
      </div>

      {summary.errors.length > 0 && (
        <div className="mt-2 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2 py-1.5">
          <div className="fs-1 text-[var(--danger-text)] mb-1">
            以下文件无法读取，已标记为异常
          </div>
          <div className="max-h-[92px] overflow-y-auto space-y-0.5">
            {summary.errors.map((error) => (
              <div key={error.path} className="fs-1 text-[var(--danger-text)] truncate select-text">
                {error.name} · {error.message}
              </div>
            ))}
          </div>
          {summary.failed > summary.errors.length && (
            <div className="fs-1 text-[var(--faint)] mt-0.5">
              还有 {summary.failed - summary.errors.length} 个未列出
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-1.5">
            <button className="btn btn-sm px-2" onClick={onRetryErrors}>
              重试这 {summary.failed} 张
            </button>
            <button className="btn btn-sm btn-ghost px-2" onClick={onViewErrors}>
              查看这 {summary.failed} 张
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
