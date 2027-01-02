import { useEffect, useState } from 'react'
import { FolderOpen, HardDriveDownload, Loader2, X } from 'lucide-react'
import type { FinalsCollision, FinalsExportMode, FinalsExportProgress, FinalsExportResult, FinalsNaming, PickWatermarkStyle } from '@shared/types'
import {
  PICK_WATERMARK_DEFAULT,
  PICK_WATERMARK_POSITIONS,
  normalizePickWatermark
} from '@shared/pick'
import { useModalFocus } from '../hooks/useModalFocus'
import { useI18n } from '../hooks/useI18n'
import type { MessageKey } from '@shared/i18n'
import { explainError } from '../lib/errorHint'
import Progress from './Progress'
import FinalsResultPanel from '../features/delivery/FinalsResultPanel'

interface FinalsExportDialogProps {
  itemIds: number[]
  onClose: () => void
  onExported: (result: FinalsExportResult) => void
}

const POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey> = { southeast: 'flow.finals.posSoutheast', southwest: 'flow.finals.posSouthwest', northeast: 'flow.finals.posNortheast', northwest: 'flow.finals.posNorthwest', center: 'flow.finals.posCenter' }

const EDGES: Array<{ value: string; labelKey: MessageKey }> = [
  { value: 'origin', labelKey: 'flow.finals.edge.origin' },
  { value: '2560', labelKey: 'flow.finals.edge.2560' },
  { value: '2048', labelKey: 'flow.finals.edge.2048' },
  { value: '1600', labelKey: 'flow.finals.edge.1600' },
  { value: '1200', labelKey: 'flow.finals.edge.1200' }
]


export default function FinalsExportDialog({
  itemIds,
  onClose,
  onExported
}: FinalsExportDialogProps) {
  const { t } = useI18n()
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
    mode === 'jpeg' ? '.jpg' : mode === 'png' ? '.png' : mode === 'webp' ? '.webp' : t('flow.finals.extOriginal')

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
          <span id="finals-export-title" className="fs-4 font-bold">{t('flow.finals.title')}</span>
          <span className="fs-2 text-[var(--faint)]">{t('flow.finals.selected', { count: itemIds.length })}</span>
          <button
            className="btn btn-sm btn-ghost ml-auto px-1.5"
            onClick={onClose}
            disabled={running}
            title={t('flow.finals.closeTitle')}
            aria-label={t('flow.finals.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {result ? (
            <FinalsResultPanel result={result} />
          ) : (
            <>
              <div className="flex items-center gap-1">
                <span className="w-[52px] fs-2 text-[var(--muted)]">{t('flow.finals.modeLabel')}</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'jpeg', label: 'JPEG' },
                      { id: 'png', label: 'PNG' },
                      { id: 'webp', label: 'WebP' },
                      { id: 'copy', labelKey: 'flow.finals.modeCopy' }
                    ] as Array<{ id: FinalsExportMode; label?: string; labelKey?: MessageKey }>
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
                      {entry.labelKey ? t(entry.labelKey) : entry.label}
                    </button>
                  ))}
                </div>
                <span className="ml-auto fs-1 leading-4 text-[var(--faint)]">
                  {mode === 'copy'
                    ? t('flow.finals.copyNote')
                    : keepMetadata
                      ? t('flow.finals.reencodeKeep')
                      : t('flow.finals.reencodeStrip')}
                </span>
              </div>

              {mode !== 'copy' && (
                <div className="mt-3 flex items-center gap-2">
                  <span className="w-[52px] fs-2 text-[var(--muted)]">{t('flow.finals.edgeLabel')}</span>
                  <select
                    className="input h-7 w-[130px] fs-2"
                    value={edge}
                    onChange={(event) => setEdge(event.target.value)}
                    disabled={running}
                  >
                    {EDGES.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {t(entry.labelKey)}
                      </option>
                    ))}
                  </select>
                  {(mode === 'jpeg' || mode === 'webp') && (
                    <>
                      <span className="ml-2 fs-2 text-[var(--muted)]">{t('flow.finals.qualityLabel')}</span>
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
                    <span className="ml-2 fs-1 text-[var(--faint)]">{t('flow.finals.losslessNote')}</span>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <span className="w-[52px] fs-2 text-[var(--muted)]">{t('flow.finals.namingLabel')}</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'original', labelKey: 'flow.finals.namingOriginal' },
                      { id: 'prefix', labelKey: 'flow.finals.namingPrefix' }
                    ] as Array<{ id: FinalsNaming; labelKey: MessageKey }>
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
                      {t(entry.labelKey)}
                    </button>
                  ))}
                </div>
                {naming === 'prefix' && (
                  <input
                    className="input h-7 flex-1 fs-2"
                    value={prefix}
                    onChange={(event) => setPrefix(event.target.value)}
                    placeholder={t('flow.finals.prefixPlaceholder')}
                    disabled={running}
                  />
                )}
              </div>
              {naming === 'prefix' && (
                <div className="mt-1 pl-[60px] fs-1 text-[var(--faint)]">
                  {t('flow.finals.prefixExample', { prefix: prefix.trim() || 'export', ext: extHint })}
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
                  <span className="fs-2 text-[var(--text)]">{t('flow.finals.keepMetadataLabel')}</span>
                  <span className="ml-auto fs-1 text-[var(--faint)]">
                    {t('flow.finals.keepMetadataHint')}
                  </span>
                </label>
              )}

              <div className="mt-3 flex items-center gap-2">
                <span className="w-[52px] fs-2 text-[var(--muted)]">{t('flow.finals.collisionLabel')}</span>
                <div className="flex rounded-lg border border-[var(--border)] p-0.5">
                  {(
                    [
                      { id: 'rename', labelKey: 'flow.finals.collisionRename' },
                      { id: 'skip', labelKey: 'flow.finals.collisionSkip' }
                    ] as Array<{ id: FinalsCollision; labelKey: MessageKey }>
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
                      {t(entry.labelKey)}
                    </button>
                  ))}
                </div>
                <span className="ml-auto fs-1 text-[var(--faint)]">
                  {collision === 'rename' ? t('flow.finals.collisionNoteRename') : t('flow.finals.collisionNoteSkip')}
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
                    <span className="fs-2 text-[var(--text)]">{t('flow.finals.watermarkLabel')}</span>
                    <span className="ml-auto fs-1 text-[var(--faint)]">{t('flow.finals.watermarkHint')}</span>
                  </label>

                  {watermarkOn && (
                    <div className="mt-2 space-y-2">
                      <input
                        className="input h-7 w-full fs-2"
                        value={watermark}
                        onChange={(event) => setWatermark(event.target.value)}
                        placeholder={t('flow.finals.watermarkPlaceholder')}
                        disabled={running}
                      />
                      <div className="flex items-center gap-2">
                        <span className="w-[36px] fs-1 text-[var(--muted)]">{t('flow.finals.positionLabel')}</span>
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
                              {t(POSITION_LABEL_KEY[item.id])}
                            </option>
                          ))}
                        </select>
                        <span className="fs-1 text-[var(--muted)]">{t('flow.finals.opacityLabel')}</span>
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
                {t('flow.finals.footerIntro')}
                {collision === 'rename' ? t('flow.finals.footerRename') : t('flow.finals.footerSkip')}
                {mode === 'copy'
                  ? ''
                  : keepMetadata
                    ? t('flow.finals.footerKeepMeta')
                    : t('flow.finals.footerStripMeta')}
              </p>

              {running && (
                <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2.5">
                  <div className="flex items-center justify-between fs-2 text-[var(--muted)]">
                    <span className="flex items-center gap-1.5">
                      <Loader2 size={14} className="animate-spin" />
                      {t('flow.finals.running')}
                    </span>
                    <span className="tabular-nums">
                      {progress ? `${progress.done}/${progress.total}` : t('flow.finals.preparing')}
                    </span>
                  </div>
                  <Progress
                    value={
                      progress && progress.total
                        ? Math.round((progress.done / progress.total) * 100)
                        : 0
                    }
                    label={t('flow.finals.progressLabel')}
                    className="mt-2"
                  />
                  <div className="mt-1.5 truncate fs-1 text-[var(--faint)]">
                    {progress?.current ?? t('flow.finals.preparing')}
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
            {result ? t('flow.finals.resultTip') : t('flow.finals.busyTip')}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {result ? (
              <>
                <button
                  className="btn btn-sm px-2.5"
                  onClick={() => void window.api.showInFolder(result.dir)}
                >
                  <FolderOpen size={14} /> {t('flow.finals.openFolder')}
                </button>
                <button className="btn btn-sm px-2.5" onClick={onClose}>
                  {t('flow.finals.done')}
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-sm btn-ghost px-2.5"
                  onClick={onClose}
                  disabled={running}
                >
                  {t('flow.finals.cancel')}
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
                  {running ? t('flow.finals.exporting') : t('flow.finals.submit')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
