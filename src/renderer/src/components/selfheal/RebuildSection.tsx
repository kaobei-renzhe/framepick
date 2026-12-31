import { useEffect, useState } from 'react'
import type { HealProgress, HealRebuildReport } from '@shared/types'
import { explainError } from '../../lib/errorHint'

const PHASE_TEXT: Record<HealProgress['phase'], string> = {
  backup: '从备份恢复',
  scan: '正在扫描照片',
  xmp: '正在读取并恢复 XMP',
  done: '完成'
}

interface RebuildSectionProps {
  libraryDir: string | null
  onRecovered: (dir: string) => void
  onBusyChange: (busy: boolean) => void
}

/** 用 XMP 重建索引：选文件夹 → 进度 → 报告 → 进入图库 */
export default function RebuildSection({
  libraryDir,
  onRecovered,
  onBusyChange
}: RebuildSectionProps) {
  const [rebuildDir, setRebuildDir] = useState(libraryDir ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<HealProgress | null>(null)
  const [report, setReport] = useState<HealRebuildReport | null>(null)

  useEffect(() => {
    onBusyChange(busy !== null)
  }, [busy, onBusyChange])

  useEffect(() => window.api.onHealProgress(setProgress), [])

  const pickFolder = async (): Promise<void> => {
    setBusy('pick')
    setError(null)
    try {
      const picked = await window.api.healPick('folder', rebuildDir || undefined)
      if (picked) setRebuildDir(picked)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const rebuildIndex = async (): Promise<void> => {
    if (!rebuildDir) {
      setError('请先选择图库文件夹')
      return
    }
    setBusy('rebuild')
    setError(null)
    setProgress(null)
    setReport(null)
    try {
      setReport(await window.api.healRebuild({ libraryDir: rebuildDir }))
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const enterLibrary = async (): Promise<void> => {
    if (!rebuildDir) return
    setBusy('enter')
    setError(null)
    try {
      await window.api.openLibrary(rebuildDir)
      onRecovered(rebuildDir)
    } catch (err) {
      setError(explainError(err))
      setBusy(null)
    }
  }

  return (
    <div className="space-y-2">
      <div className="fs-2 leading-[1.55] text-[var(--faint)]">
        扫描图库文件夹里的原图并建立新索引；存在同名 .xmp 时会恢复星级、旗标、标签、备注与参考片。原图与 XMP 全程只读，不会被修改。AI 评分与建议、语义索引和缩略图不会恢复（缩略图按需重新生成）。
      </div>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2">
        <div className="fs-1 text-[var(--faint)]">将扫描的图库文件夹</div>
        <div className="break-all fs-2 text-[var(--text)] select-text">
          {rebuildDir || '尚未选择文件夹'}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="btn btn-sm btn-ghost px-2"
          disabled={busy !== null}
          onClick={() => void pickFolder()}
        >
          选择文件夹…
        </button>
        <button
          type="button"
          className="btn btn-sm btn-primary ml-auto px-2"
          disabled={busy !== null || !rebuildDir}
          onClick={() => void rebuildIndex()}
        >
          {busy === 'rebuild' ? '正在重建…' : '开始重建'}
        </button>
      </div>
      {(busy === 'rebuild' || progress) && !report && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-2 text-[var(--muted)]">
          {progress ? PHASE_TEXT[progress.phase] : '准备开始…'}
          {progress && progress.total > 0 ? ` · ${progress.done}/${progress.total}` : ''}
        </div>
      )}
      {report && (
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2">
          <div className="fs-3 font-bold">重建完成</div>
          <div className="grid grid-cols-2 gap-1 fs-2 text-[var(--muted)]">
            <span>扫描照片：{report.scanned} 张</span>
            <span>找到 XMP：{report.xmpFound} 张</span>
            <span>已恢复：{report.xmpApplied} 张</span>
            <span>失败：{report.xmpFailed} 张</span>
          </div>
          <div className="fs-1 text-[var(--faint)]">
            AI 评分与建议、语义索引和缩略图不会恢复。
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              className="btn btn-sm btn-primary px-2"
              disabled={busy !== null}
              onClick={() => void enterLibrary()}
            >
              进入图库
            </button>
          </div>
        </div>
      )}
      {error && <div className="fs-2 leading-[1.55] text-[var(--danger-text)]">{error}</div>}
    </div>
  )
}
