import { useEffect, useState } from 'react'
import { FolderOpen, ImagePlus, Upload, X } from 'lucide-react'
import type { ImportOptions } from '@shared/types'
import { useModalFocus } from '../hooks/useModalFocus'

interface ImportDialogProps {
  options: ImportOptions
  onOptions: (options: ImportOptions) => void
  onPickFolder: () => Promise<void>
  onPickFiles: () => Promise<void>
  onClose: () => void
}

function Toggle({
  label,
  hint,
  checked,
  onChange
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0">
        <div className="fs-3">{label}</div>
        <div className="fs-2 text-[var(--faint)] mt-0.5 leading-4">{hint}</div>
      </div>
      <button
        className={`ml-auto mt-0.5 w-[38px] h-[21px] rounded-full relative shrink-0 transition-colors ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
        }`}
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        type="button"
      >
        <span
          className={`absolute top-[2px] w-[17px] h-[17px] rounded-full bg-white transition-all ${
            checked ? 'left-[19px]' : 'left-[2px]'
          }`}
        />
      </button>
    </div>
  )
}

export default function ImportDialog({
  options,
  onOptions,
  onPickFolder,
  onPickFiles,
  onClose
}: ImportDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [busy, setBusy] = useState<'folder' | 'files' | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && busy === null) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const start = async (kind: 'folder' | 'files'): Promise<void> => {
    setBusy(kind)
    try {
      if (kind === 'folder') await onPickFolder()
      else await onPickFiles()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={onClose}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        tabIndex={-1}
        className="w-[500px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[48px] px-4 flex items-center gap-2 border-b border-[var(--border)]">
          <Upload size={16} color="var(--accent-emphasis)" />
          <span id="import-title" className="fs-4 font-bold">导入照片</span>
          <button type="button" aria-label="关闭" className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="fs-2 text-[var(--muted)] leading-5">
            选一个文件夹，拾帧会扫描并导入里面的照片。
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-3 space-y-3">
            <Toggle
              label="包含子文件夹"
              hint="递归扫描所有层级，不用一张张挑"
              checked={options.recursive}
              onChange={(recursive) => onOptions({ ...options, recursive })}
            />
            <Toggle
              label="跳过重复照片"
              hint="按文件内容比对，已经收过的同一张照片不会重复导入"
              checked={options.skipDuplicates}
              onChange={(skipDuplicates) => onOptions({ ...options, skipDuplicates })}
            />
          </div>

          <div className="fs-2 text-[var(--faint)]">
            这些选项会自动记住，下次导入沿用上次的设置。
          </div>

          <div className="rounded-2xl border border-[var(--border)] px-3 py-2.5 fs-2 text-[var(--faint)] leading-4">
            按原文件夹归档；坏掉的文件会单独标记，不影响其它照片。
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[var(--border)] flex justify-end gap-2">
          <button className="btn btn-sm px-3" onClick={onClose}>
            取消
          </button>
          <button
            className="btn btn-sm px-3"
            onClick={() => void start('files')}
            disabled={busy !== null}
          >
            <ImagePlus size={14} /> 选择照片
          </button>
          <button
            className="btn btn-sm btn-primary px-4"
            onClick={() => void start('folder')}
            disabled={busy !== null}
          >
            <FolderOpen size={14} /> 选择文件夹
          </button>
        </div>
      </div>
    </div>
  )
}
