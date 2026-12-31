import { ArrowLeft, SlidersHorizontal } from 'lucide-react'

interface CullModePlaceholderProps {
  onBack: () => void
}

/** 3-A 的挑片台占位：只说明心智与下一步，不放任何假分析按钮 */
export default function CullModePlaceholder({ onBack }: CullModePlaceholderProps) {
  return (
    <div className="flex-1 min-h-0 border-t border-[var(--border)] bg-[var(--bg)] grid place-items-center">
      <div className="max-w-[420px] text-center">
        <SlidersHorizontal
          size={28}
          strokeWidth={1.5}
          className="mx-auto mb-3 text-[var(--faint)]"
        />
        <h1 className="fs-5 font-bold text-[var(--text)]">挑片台</h1>
        <p className="mt-2 fs-3 text-[var(--muted)]">把上千张原片挑成值得交付的几百张</p>
        <p className="mt-1.5 fs-2 leading-5 text-[var(--faint)]">
          导入照片后，这里会出现挑片建议
        </p>
        <button type="button" className="btn mt-5 px-3" onClick={onBack}>
          <ArrowLeft size={14} /> 回到图库
        </button>
      </div>
    </div>
  )
}
