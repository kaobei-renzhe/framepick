import { useEffect, useState } from 'react'
import { Check, FolderOpen, HardDriveDownload, Loader2, X } from 'lucide-react'
import type {
  FinalsCollision,
  FinalsExportMode,
  FinalsExportProgress,
  FinalsExportResult,
  FinalsNaming,
  PickWatermarkStyle
} from '@shared/types'
import {
  PICK_WATERMARK_DEFAULT,
  PICK_WATERMARK_POSITIONS,
  normalizePickWatermark
} from '@shared/pick'
import { formatBytes } from '../lib/format'
import { useModalFocus } from '../hooks/useModalFocus'
import { explainError } from '../lib/errorHint'

interface FinalsExportDialogProps {
  itemIds: number[]
  onClose: () => void
  onExported: (result: FinalsExportResult) => void
}

const EDGES: Array<{ value: string; label: string }> = [
  { value: 'origin', label: '原尺寸' },
  { value: '2560', label: '长边 2560' },
  { value: '2048', label: '长边 2048' },
  { value: '1600', label: '长边 1600' },
  { value: '1200', label: '长边 1200' }
]


export default function FinalsExportDialog({
  itemIds,
  onClose,
  onExported
}: FinalsExportDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [mode, setMode] = useState<FinalsExportMode>('jpeg')
  const [edge, setEdge] = useState('origin')
  const [quality, setQuality] = useState(90)
  const [naming, setNaming] = useState<FinalsNaming>('original')
  const [prefix, setPrefix] = useState('')
  const [watermarkOn, setWatermarkOn] = useState(false)
  const [watermark, setWatermark] = useState('')
  const [style, setStyle] = useState<PickWatermarkStyle>(PICK_WATERMARK_DEFAULT)
  const [keepMetadata, setKeepMetadata] = useState(false)
  const [collision, setCollision] = useState<FinalsCollision>('rename')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<FinalsExportProgress | null>(null)
  const [result, setResult] = useState<FinalsExportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void window.api.finalsDefaults().then((defaults) => {
      setMode(defaults.mode)
      setEdge(defaults.maxEdge ? String(defaults.maxEdge) : 'origin')
      setQuality(defaults.quality)
      setNaming(defaults.naming)
      setPrefix(defaults.prefix)
      setStyle(defaults.watermarkStyle)
      setWatermark(defaults.watermark)
      setWatermarkOn(Boolean(defaults.watermark))
      setKeepMetadata(defaults.keepMetadata)
      setCollision(defaults.collision)
    })
  }, [])

  useEffect(() => window.api.onFinalsProgress(setProgress), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !running) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, onClose])

  const patchStyle = (next: Partial<PickWatermarkStyle>): void =>
    setStyle((prev) => normalizePickWatermark({ ...prev, ...next }))

  /** 前缀命名提示里展示的扩展名；原件复制保留各自的原扩展名 */
  const extHint =
    mode === 'jpeg' ? '.jpg' : mode === 'png' ? '.png' : mode === 'webp' ? '.webp' : '（原扩展名）'

  const run = async (): Promise<void> => {
    if (running || itemIds.length === 0) return
    setRunning(true)
    setProgress(null)
    setError(null)
    setResult(null)
    try {
      const exported = await window.api.finalsExport({
        itemIds,
        mode,
        maxEdge: mode !== 'copy' && edge !== 'origin' ? Number(edge) : null,
        quality,
        naming,
        prefix,
        watermark: mode !== 'copy' && watermarkOn ? watermark.trim() : '',
        watermarkStyle: style,
        keepMetadata,
        collision
      })
      if (exported) {
        setResult(exported)
        onExported(exported)
      }
    } catch (err) {
      setError(explainError(err))
    } finally {
      setRunning(false)
      setProgress(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] "
      onClick={running ? undefined : onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="finals-export-title"
        tabIndex={-1}
        className="flex max-h-[86vh] w-[520px] flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[46px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4">
          <HardDriveDownload size={16} color="var(--accent-emphasis)" />
          <span id="finals-export-title" className="fs-4 font-bold">导出成品</span>
          <span className="fs-2 text-[var(--faint)]">已选 {itemIds.length} 张</span>
          <button
            className="btn btn-sm btn-ghost ml-auto px-1.5"
            onClick={onClose}
            disabled={running}
            title="关闭（Esc）"
            aria-label="关闭"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {result ? (
            <div>
              <div className="flex items-start gap-2 rounded-2xl border border-[var(--success)]/40 bg-[var(--panel-2)] px-3 py-3">
                <Check size={16} className="mt-0.5 shrink-0 text-[var(--success)]" />
                <div className="min-w-0">
                  <div className="fs-3 text-[var(--text)]">
                    {result.count > 0
                      ? `已导出 ${result.count} 张 · ${formatBytes(result.bytes)}`
                      : '没有导出新文件'}
                    {result.renamed > 0 && ` · ${result.renamed} 张重名已加序号`}
                    {result.skipped > 0 && ` · ${result.skipped} 张重名已跳过`}
                  </div>
                  <div className="mt-1 break-all fs-1 leading-4 text-[var(--faint)]">
                    {result.dir}
                  </div>
                </div>
              </div>

              {result.failed.length > 0 && (
                <div className="mt-3 rounded-2xl border border-[var(--warn)]/40 bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="fs-2 text-[var(--warn)]">
                    {result.failed.length} 张没能导出
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {result.failed.slice(0, 5).map((item) => (
                      <div key={item.id} className="truncate fs-1 text-[var(--faint)]">
                        {item.name} · {item.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1">
                <span className="w-[52px] fs-2 text-[var(--muted)]">方式</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'jpeg', label: 'JPEG' },
                      { id: 'png', label: 'PNG' },
                      { id: 'webp', label: 'WebP' },
                      { id: 'copy', label: '原件复制' }
                    ] as Array<{ id: FinalsExportMode; label: string }>
                  ).map((entry) => (
                    <button
                      key={entry.id}
                      className={`h-6 rounded-lg px-2 fs-2 transition-colors ${
                        mode === entry.id
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--faint)] hover:text-[var(--text)]'
                      }`}
                      onClick={() => setMode(entry.id)}
                      disabled={running}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
                <span className="ml-auto fs-1 leading-4 text-[var(--faint)]">
                  {mode === 'copy'
                    ? '原样复制，保留 RAW 与 EXIF'
                    : keepMetadata
                      ? '重新编码，保留拍摄信息'
                      : '重新编码，去掉 EXIF/GPS'}
                </span>
              </div>

              {mode !== 'copy' && (
                <div className="mt-3 flex items-center gap-2">
                  <span className="w-[52px] fs-2 text-[var(--muted)]">尺寸</span>
                  <select
                    className="input h-7 w-[130px] fs-2"
                    value={edge}
                    onChange={(event) => setEdge(event.target.value)}
                    disabled={running}
                  >
                    {EDGES.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                  {(mode === 'jpeg' || mode === 'webp') && (
                    <>
                      <span className="ml-2 fs-2 text-[var(--muted)]">质量</span>
                      <select
                        className="input h-7 w-[72px] fs-2"
                        value={quality}
                        onChange={(event) => setQuality(Number(event.target.value))}
                        disabled={running}
                      >
                        {[80, 85, 90, 95].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  {mode === 'png' && (
                    <span className="ml-2 fs-1 text-[var(--faint)]">无损，不设质量</span>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <span className="w-[52px] fs-2 text-[var(--muted)]">命名</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'original', label: '原名' },
                      { id: 'prefix', label: '前缀序号' }
                    ] as Array<{ id: FinalsNaming; label: string }>
                  ).map((entry) => (
                    <button
                      key={entry.id}
                      className={`h-6 rounded-lg px-2 fs-2 transition-colors ${
                        naming === entry.id
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--faint)] hover:text-[var(--text)]'
                      }`}
                      onClick={() => setNaming(entry.id)}
                      disabled={running}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
                {naming === 'prefix' && (
                  <input
                    className="input h-7 flex-1 fs-2"
                    value={prefix}
                    onChange={(event) => setPrefix(event.target.value)}
                    placeholder="例如：小林-街拍"
                    disabled={running}
                  />
                )}
              </div>
              {naming === 'prefix' && (
                <div className="mt-1 pl-[60px] fs-1 text-[var(--faint)]">
                  输出如 {prefix.trim() || 'export'}-001{extHint}
                </div>
              )}

              {mode !== 'copy' && (
                <label className="mt-3 flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                    checked={keepMetadata}
                    onChange={(event) => setKeepMetadata(event.target.checked)}
                    disabled={running}
                  />
                  <span className="fs-2 text-[var(--text)]">保留拍摄信息（EXIF/GPS）</span>
                  <span className="ml-auto fs-1 text-[var(--faint)]">
                    关闭时只留 sRGB 色彩配置
                  </span>
                </label>
              )}

              <div className="mt-3 flex items-center gap-2">
                <span className="w-[52px] fs-2 text-[var(--muted)]">同名</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'rename', label: '自动加序号' },
                      { id: 'skip', label: '跳过' }
                    ] as Array<{ id: FinalsCollision; label: string }>
                  ).map((entry) => (
                    <button
                      key={entry.id}
                      className={`h-6 rounded-lg px-2 fs-2 transition-colors ${
                        collision === entry.id
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'text-[var(--faint)] hover:text-[var(--text)]'
                      }`}
                      onClick={() => setCollision(entry.id)}
                      disabled={running}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
                <span className="ml-auto fs-1 text-[var(--faint)]">
                  {collision === 'rename' ? '不覆盖已有文件' : '已有同名时不再写新文件'}
                </span>
              </div>

              {mode !== 'copy' && (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                      checked={watermarkOn}
                      onChange={(event) => setWatermarkOn(event.target.checked)}
                      disabled={running}
                    />
                    <span className="fs-2 text-[var(--text)]">加水印</span>
                    <span className="ml-auto fs-1 text-[var(--faint)]">烘焙进像素，去不掉</span>
                  </label>

                  {watermarkOn && (
                    <div className="mt-2 space-y-2">
                      <input
                        className="input h-7 w-full fs-2"
                        value={watermark}
                        onChange={(event) => setWatermark(event.target.value)}
                        placeholder="水印文字，例如：银月影像"
                        disabled={running}
                      />
                      <div className="flex items-center gap-2">
                        <span className="w-[36px] fs-1 text-[var(--muted)]">位置</span>
                        <select
                          className="input h-7 flex-1 fs-2"
                          value={style.position}
                          onChange={(event) =>
                            patchStyle({
                              position: event.target.value as PickWatermarkStyle['position']
                            })
                          }
                          disabled={running}
                        >
                          {PICK_WATERMARK_POSITIONS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        <span className="fs-1 text-[var(--muted)]">透明度</span>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          step={5}
                          value={Math.round(style.opacity * 100)}
                          onChange={(event) =>
                            patchStyle({ opacity: Number(event.target.value) / 100 })
                          }
                          className="w-[86px] accent-[var(--accent)]"
                          disabled={running}
                        />
                        <span className="w-8 text-right fs-1 tabular-nums text-[var(--faint)]">
                          {Math.round(style.opacity * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <p className="mt-3 fs-1 leading-5 text-[var(--faint)]">
                导出到所选文件夹；
                {collision === 'rename' ? '同名会自动加 -2、-3。' : '同名会直接跳过。'}
                {mode === 'copy'
                  ? ''
                  : keepMetadata
                    ? ' 重新编码时保留 EXIF/GPS。'
                    : ' 重新编码会去掉 EXIF/GPS。'}
              </p>

              {running && (
                <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="flex items-center justify-between fs-2 text-[var(--muted)]">
                    <span className="flex items-center gap-1.5">
                      <Loader2 size={14} className="animate-spin" />
                      正在导出
                    </span>
                    <span className="tabular-nums">
                      {progress ? `${progress.done}/${progress.total}` : '正在准备…'}
                    </span>
                  </div>
                  <div className="mt-2 h-[4px] overflow-hidden rounded-full bg-[var(--panel-3)]">
                    <div
                      className="h-full bg-[var(--accent)] transition-[width] duration-200"
                      style={{
                        width: `${
                          progress && progress.total
                            ? Math.round((progress.done / progress.total) * 100)
                            : 0
                        }%`
                      }}
                    />
                  </div>
                  <div className="mt-1.5 truncate fs-1 text-[var(--faint)]">
                    {progress?.current ?? '正在准备…'}
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 fs-2 leading-5 text-[var(--danger-text)]">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-[var(--border)] px-4 py-2.5">
          <span className="fs-1 text-[var(--faint)]">
            {result ? '要发出去就直接开文件夹' : '导出过程中别关窗口'}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {result ? (
              <>
                <button
                  className="btn btn-sm px-2.5"
                  onClick={() => void window.api.showInFolder(result.dir)}
                >
                  <FolderOpen size={14} /> 打开文件夹
                </button>
                <button className="btn btn-sm px-2.5" onClick={onClose}>
                  完成
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-sm btn-ghost px-2.5"
                  onClick={onClose}
                  disabled={running}
                >
                  取消
                </button>
                <button
                  className="btn btn-sm px-2.5"
                  disabled={
                    running ||
                    itemIds.length === 0 ||
                    (mode !== 'copy' && watermarkOn && !watermark.trim()) ||
                    (naming === 'prefix' && !prefix.trim())
                  }
                  onClick={() => void run()}
                >
                  {running ? '导出中…' : '选择文件夹并导出'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
