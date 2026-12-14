import { History, Upload, X } from 'lucide-react'
import type { PendingImport } from '@shared/types'
import { folderName } from '../lib/format'

interface ResumeImportCardProps {
  pending: PendingImport
  onResume: () => void
  onDiscard: () => void
}

export default function ResumeImportCard({ pending, onResume, onDiscard }: ResumeImportCardProps) {
  const label =
    pending.paths.length > 1
      ? `${folderName(pending.paths[0])} 等 ${pending.paths.length} 个位置`
      : folderName(pending.paths[0])

  return (
    <div className="absolute bottom-4 right-4 z-40 w-[344px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-[var(--shadow-3)]">
      <div className="flex items-center gap-2">
        <History size={14} className="text-[var(--accent-emphasis)]" />
        <span className="fs-3 text-[var(--text)]">上次导入未完成</span>
        <button
          className="btn btn-sm btn-ghost px-1.5 ml-auto"
          onClick={onDiscard}
          title="忽略这次未完成的导入"
        >
          <X size={14} />
        </button>
      </div>

      <div className="mt-1.5 fs-2 text-[var(--text)] truncate" title={pending.paths.join('\n')}>
        {label}
      </div>
      <div className="mt-1 fs-2 text-[var(--faint)] tabular-nums">
        {pending.total > 0
          ? `上次进度 ${Math.min(pending.done, pending.total)}/${pending.total}`
          : '上次还在扫描阶段'}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <button className="btn btn-sm btn-primary px-3" onClick={onResume}>
          <Upload size={14} /> 继续导入
        </button>
        <button className="btn btn-sm btn-ghost px-2" onClick={onDiscard}>
          忽略
        </button>
      </div>

      <div className="mt-1.5 fs-1 text-[var(--faint)] leading-4">
        继续时会跳过已经导入的照片，只处理剩下的文件。
      </div>
    </div>
  )
}
