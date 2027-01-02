import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, FolderOpen, ImagePlus, Palette, X } from 'lucide-react'
import type { PickExportFormat, PickExportProgress, PickExportResult, PickWatermarkStyle, PickbookLocale } from '@shared/types'
import { PICK_WATERMARK_DEFAULT, PICK_WATERMARK_POSITIONS, normalizePickWatermark } from '@shared/pick'
import { useModalFocus } from '../hooks/useModalFocus'
import { explainError } from '../lib/errorHint'
import ExportFormatPicker from '../features/pickbook/ExportFormatPicker'
import ExportResultPanel from '../features/pickbook/ExportResultPanel'
import ExportRunPanel from '../features/pickbook/ExportRunPanel'
import { useI18n } from '../hooks/useI18n'
import { isExportCancelled } from '../features/pickbook/view'

interface PickExportDialogProps {
  itemIds: number[]
  defaultTitle: string
  /** 已有草稿单：生成后写回这一单，不新建记录 */
  sessionId?: number
  defaultClient?: string
  onClose: () => void
  onExported: (result: PickExportResult) => void
}

function today(): string {
  const d = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}


export default function PickExportDialog({
  itemIds,
  defaultTitle,
  sessionId,
  defaultClient,
  onClose,
  onExported
}: PickExportDialogProps) {
  const { t } = useI18n()
  const modalRef = useModalFocus<HTMLDivElement>()
  const [title, setTitle] = useState(defaultTitle)
  const [client, setClient] = useState(defaultClient ?? '')
  const [watermark, setWatermark] = useState('')
  const [watermarkTouched, setWatermarkTouched] = useState(false)
  const [maxEdge, setMaxEdge] = useState(1200)
  const [style, setStyle] = useState<PickWatermarkStyle>(PICK_WATERMARK_DEFAULT)
  const [styleOpen, setStyleOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState<PickExportProgress | null>(null)
  const [result, setResult] = useState<PickExportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [format, setFormat] = useState<PickExportFormat>('html')
  const [lang, setLang] = useState<PickbookLocale>('zh')
  const [cancelling, setCancelling] = useState(false)
  const [cancelledNotice, setCancelledNotice] = useState(false)

  const date = useMemo(today, [])
  const autoWatermark = useMemo(
    () => [client.trim(), date].filter(Boolean).join(' · '),
    [client, date]
  )
  const watermarkValue = watermarkTouched ? watermark : autoWatermark
  const positionLabel =
    PICK_WATERMARK_POSITIONS.find((item) => item.id === style.position)?.label ?? '右下角'
  const logoName = style.logo ? style.logo.split(/[\\/]/).pop() ?? style.logo : ''
  const patchStyle = (next: Partial<PickWatermarkStyle>): void =>
    setStyle((prev) => normalizePickWatermark({ ...prev, ...next }))

  const chooseLogo = async (): Promise<void> => {
    const path = await window.api.pickPickLogo()
    if (path) patchStyle({ logo: path })
  }

  useEffect(() => {
    void window.api.pickDefaults().then((defaults) => {
      // 用户在配置读回来之前已经敲了字就保留用户输入
      setClient((prev) => prev || defaults.lastClient)
      setStyle(defaults.watermarkStyle)
    })
  }, [])

  useEffect(() => window.api.onPickProgress(setProgress), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !exporting) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [exporting, onClose])

  const run = async (): Promise<void> => {
    if (exporting || !title.trim() || itemIds.length === 0) return
    setExporting(true)
    setProgress(null)
    setError(null)
    setResult(null)
    setCancelledNotice(false)
    try {
      const payload = {
        itemIds,
        title: title.trim(),
        client: client.trim(),
        watermark: watermarkValue.trim(),
        maxEdge,
        watermarkStyle: style,
        format,
        lang
      }
      const exported = sessionId
        ? await window.api.pickExportSession(sessionId, payload)
        : await window.api.pickExport(payload)
      if (exported) {
        setResult(exported)
        onExported(exported)
      }
    } catch (err) {
      if (isExportCancelled(err)) setCancelledNotice(true)
      else setError(explainError(err))
    } finally {
      setExporting(false)
      setProgress(null)
      setCancelling(false)
    }
  }

  const cancelExport = (): void => {
    if (cancelling) return
    setCancelling(true)
    void window.api.pickExportCancel()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={exporting ? undefined : onClose}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pick-export-title"
        tabIndex={-1}
        className="w-[540px] max-h-[86vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[46px] shrink-0 px-4 flex items-center gap-2 border-b border-[var(--border)]">
          <FolderOpen size={16} color="var(--accent-emphasis)" />
          <span id="pick-export-title" className="fs-4 font-bold">
            {format === 'pdf' ? t('flow.pickbook.dialogTitlePdf') : t('flow.pickbook.dialogTitleHtml')}
          </span>
          <span className="fs-2 text-[var(--faint)]">已选 {itemIds.length} 张</span>
          <button
            className="btn btn-sm btn-ghost px-1.5 ml-auto"
            onClick={onClose}
            disabled={exporting}
            title="关闭（Esc）"
            aria-label="关闭"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {result ? (
            <ExportResultPanel result={result} />
          ) : (
            <>
              <ExportFormatPicker
                format={format}
                lang={lang}
                count={itemIds.length}
                disabled={exporting}
                onFormatChange={setFormat}
                onLangChange={setLang}
              />
              <label className="block fs-2 text-[var(--muted)] mb-1">标题（对方打开时看到）</label>
              <input
                className="input w-full"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：小林 · 老门东街拍"
              />

              <div className="mt-3 flex gap-3">
                <div className="flex-1">
                  <label className="block fs-2 text-[var(--muted)] mb-1">发给谁（可选）</label>
                  <input
                    className="input w-full"
                    value={client}
                    onChange={(event) => setClient(event.target.value)}
                    placeholder="例如：王女士"
                  />
                </div>
                <div className="w-[132px]">
                  <label className="block fs-2 text-[var(--muted)] mb-1">照片长边</label>
                  <select
                    className="input w-full"
                    value={maxEdge}
                    onChange={(event) => setMaxEdge(Number(event.target.value))}
                  >
                    <option value={800}>800 · 更小</option>
                    <option value={1200}>1200 · 默认</option>
                    <option value={1600}>1600 · 更清晰</option>
                  </select>
                </div>
              </div>

              <label className="mt-3 block fs-2 text-[var(--muted)] mb-1">
                水印（会烘焙进像素，去不掉）
              </label>
              <input
                className="input w-full"
                value={watermarkValue}
                onChange={(event) => {
                  setWatermarkTouched(true)
                  setWatermark(event.target.value)
                }}
                placeholder="名字 · 日期"
              />

              <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)]">
                <button
                  className="w-full h-9 px-3 flex items-center gap-2 text-left fs-2"
                  onClick={() => setStyleOpen((open) => !open)}
                  disabled={exporting}
                >
                  <Palette size={14} className="text-[var(--accent-emphasis)]" />
                  <span>水印样式</span>
                  <span className="text-[var(--faint)]">
                    {positionLabel} · {Math.round(style.opacity * 100)}%
                    {style.logo ? ' · 含 logo' : ''}
                  </span>
                  {styleOpen ? (
                    <ChevronUp size={14} className="ml-auto" />
                  ) : (
                    <ChevronDown size={14} className="ml-auto" />
                  )}
                </button>
                {styleOpen && (
                  <div className="px-3 pb-3 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-[44px] fs-2 text-[var(--muted)]">位置</span>
                      <select
                        className="input h-7 flex-1 fs-2"
                        value={style.position}
                        onChange={(event) =>
                          patchStyle({
                            position: event.target.value as PickWatermarkStyle['position']
                          })
                        }
                        disabled={exporting}
                      >
                        {PICK_WATERMARK_POSITIONS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-[44px] fs-2 text-[var(--muted)]">透明度</span>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={Math.round(style.opacity * 100)}
                        onChange={(event) => patchStyle({ opacity: Number(event.target.value) / 100 })}
                        className="flex-1 accent-[var(--accent)]"
                        disabled={exporting}
                      />
                      <span className="w-9 text-right fs-1 tabular-nums text-[var(--faint)]">
                        {Math.round(style.opacity * 100)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-[44px] fs-2 text-[var(--muted)]">字号</span>
                      <input
                        type="range"
                        min={1.4}
                        max={5}
                        step={0.1}
                        value={Number((style.fontScale * 100).toFixed(1))}
                        onChange={(event) =>
                          patchStyle({ fontScale: Number(event.target.value) / 100 })
                        }
                        className="flex-1 accent-[var(--accent)]"
                        disabled={exporting}
                      />
                      <span className="w-9 text-right fs-1 tabular-nums text-[var(--faint)]">
                        {(style.fontScale * 100).toFixed(1)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-[44px] fs-2 text-[var(--muted)]">Logo</span>
                      {style.logo ? (
                        <>
                          <span
                            className="flex-1 truncate fs-2 text-[var(--text)]"
                            title={style.logo}
                          >
                            {logoName}
                          </span>
                          <button
                            className="btn btn-sm btn-ghost px-1.5"
                            onClick={() => patchStyle({ logo: null })}
                            disabled={exporting}
                            title="去掉 logo"
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn btn-sm px-2"
                          onClick={() => void chooseLogo()}
                          disabled={exporting}
                        >
                          <ImagePlus size={14} /> 选择照片
                        </button>
                      )}
                    </div>

                    {style.logo && (
                      <div className="flex items-center gap-2">
                        <span className="w-[44px] fs-2 text-[var(--muted)]">大小</span>
                        <input
                          type="range"
                          min={8}
                          max={35}
                          step={1}
                          value={Math.round(style.logoScale * 100)}
                          onChange={(event) =>
                            patchStyle({ logoScale: Number(event.target.value) / 100 })
                          }
                          className="flex-1 accent-[var(--accent)]"
                          disabled={exporting}
                        />
                        <span className="w-9 text-right fs-1 tabular-nums text-[var(--faint)]">
                          {Math.round(style.logoScale * 100)}%
                        </span>
                      </div>
                    )}

                    <div className="fs-1 leading-4 text-[var(--faint)]">
                      logo 会和文字叠成一块放在所选位置，建议用透明 PNG。
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-3 fs-1 leading-5 text-[var(--faint)]">
                导出带水印的压缩图，不含拍摄参数；单个 HTML，断网也能打开。
              </p>

              {exporting && (
                <ExportRunPanel
                  format={format}
                  progress={progress}
                  cancelling={cancelling}
                  onCancel={cancelExport}
                />
              )}

              {cancelledNotice && (
                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2 fs-2 leading-5 text-[var(--muted)]">
                  {t('flow.pickbook.cancelled')}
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

        <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border)] flex items-center gap-2">
          <span className="fs-1 text-[var(--faint)]">
            {result ? '对方回传后，在「选片交付」里点「粘贴反馈」' : '导出过程中别关窗口'}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {result ? (
              <>
                <button className="btn btn-sm px-2.5" onClick={() => void window.api.showInFolder(result.path)}>
                  <FolderOpen size={14} /> 打开所在文件夹
                </button>
                <button className="btn btn-sm px-2.5" onClick={onClose}>
                  完成
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-sm btn-ghost px-2.5" onClick={onClose} disabled={exporting}>
                  取消
                </button>
                <button
                  className="btn btn-sm px-2.5"
                  disabled={exporting || !title.trim() || itemIds.length === 0}
                  onClick={() => void run()}
                >
                  {exporting
                    ? t('flow.pickbook.submitBusy')
                    : format === 'pdf'
                      ? t('flow.pickbook.submitPdf')
                      : t('flow.pickbook.submitHtml')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
