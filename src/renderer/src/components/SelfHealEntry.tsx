import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import SelfHealDialog, { type HealMode } from './SelfHealDialog'

interface SelfHealEntryProps {
  kind: 'notice' | 'corrupt'
  libraryDir: string | null
  onRecovered: (dir: string) => void
}

/** 欢迎页自愈入口：index-missing 的按钮组 / 索引损坏卡片，点击打开同一向导 */
export default function SelfHealEntry({ kind, libraryDir, onRecovered }: SelfHealEntryProps) {
  const [mode, setMode] = useState<HealMode | null>(null)

  return (
    <>
      {kind === 'notice' ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-sm px-2" onClick={() => setMode('backup')}>
            从备份恢复…
          </button>
          <button type="button" className="btn btn-sm px-2" onClick={() => setMode('rebuild')}>
            用 XMP 重建索引…
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-[var(--danger-text)]/40 bg-[var(--panel-2)] px-3 py-2.5 text-left fs-2 leading-5">
          <div className="flex items-center gap-1.5 font-bold text-[var(--danger-text)]">
            <AlertTriangle size={14} /> 图库索引已损坏
          </div>
          <div className="mt-1 text-[var(--muted)]">
            原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。
          </div>
          <button type="button" className="btn btn-sm mt-2 px-2" onClick={() => setMode('backup')}>
            修复索引…
          </button>
        </div>
      )}
      {mode && (
        <SelfHealDialog
          libraryDir={libraryDir}
          defaultMode={mode}
          context={kind === 'corrupt' ? 'corrupt' : 'missing'}
          onClose={() => setMode(null)}
          onRecovered={(dir) => {
            setMode(null)
            onRecovered(dir)
          }}
        />
      )}
    </>
  )
}
