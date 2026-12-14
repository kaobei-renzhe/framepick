import { useEffect, useRef } from 'react'
import { Send, Tags, X } from 'lucide-react'

interface FirstImportHintProps {
  count: number
  onTag: () => void
  onSend: () => void
  /** 显式关闭（点 ×）：写入已读标记 */
  onClose: () => void
  /** 30 秒自动收起：不写标记，下次首导仍可出现 */
  onAutoHide: () => void
}

/** 首次成功导入后的一次性引导条；30 秒后自动收起（不记已读） */
export default function FirstImportHint({
  count,
  onTag,
  onSend,
  onClose,
  onAutoHide
}: FirstImportHintProps) {
  const autoHideRef = useRef(onAutoHide)
  autoHideRef.current = onAutoHide

  useEffect(() => {
    const timer = window.setTimeout(() => autoHideRef.current(), 30000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="fixed bottom-4 left-1/2 z-40 flex w-[560px] max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2.5 shadow-[var(--shadow-3)]">
      <span className="min-w-0 fs-2 leading-5 text-[var(--text)]">
        导进来了 {count} 张。要不要顺手打个标签，或者发给对方？
      </span>
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button className="btn btn-sm px-2" onClick={onTag}>
          <Tags size={14} /> 打标签
        </button>
        <button className="btn btn-sm px-2" onClick={onSend}>
          <Send size={14} /> 发给对方
        </button>
        <button
          className="btn btn-sm btn-ghost px-1.5"
          onClick={onClose}
          title="知道了"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
