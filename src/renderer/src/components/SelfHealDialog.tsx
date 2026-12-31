import { useEffect, useState } from 'react'
import { Wrench, X } from 'lucide-react'
import type { HealBackupInfo } from '@shared/types'
import { useModalFocus } from '../hooks/useModalFocus'
import { explainError } from '../lib/errorHint'
import { formatBytes } from '../lib/format'
import RebuildSection from './selfheal/RebuildSection'

export type HealMode = 'backup' | 'rebuild' | 'reset'
export type HealContext = 'corrupt' | 'missing' | 'manual'

interface SelfHealDialogProps {
  /** 要修复的图库目录（原图目录）；索引损坏 / 丢失 / 手动修复都用它 */
  libraryDir: string | null
  defaultMode?: HealMode
  context?: HealContext
  onClose: () => void
  onRecovered: (dir: string) => void
}

const MODES: Array<{ id: HealMode; label: string }> = [
  { id: 'backup', label: '从备份恢复' },
  { id: 'rebuild', label: '用 XMP 重建' },
  { id: 'reset', label: '新建空库' }
]

const CONTEXT_TEXT: Record<HealContext, string> = {
  corrupt: '图库索引已损坏。原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。',
  missing: '图库索引丢失了。原图都还在——可以从备份恢复，或用原图和 XMP 重建。',
  manual: '修复图库索引。原图与 XMP 全程只读，不会被修改。'
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function formatTime(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

function baseName(filePath: string): string {
  return filePath.split(/[\\/]/).filter(Boolean).pop() ?? filePath
}

export default function SelfHealDialog({
  libraryDir,
  defaultMode = 'backup',
  context = 'manual',
  onClose,
  onRecovered
}: SelfHealDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [mode, setMode] = useState<HealMode>(defaultMode)
  const [backups, setBackups] = useState<HealBackupInfo[] | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [selectedZip, setSelectedZip] = useState('')
  const [rebuildDir, setRebuildDir] = useState(libraryDir ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [childBusy, setChildBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const modalBusy = busy !== null || childBusy
  const targetDir = libraryDir ?? rebuildDir

  useEffect(() => {
    let alive = true
    void window.api
      .healBackups()
      .then((list) => {
        if (!alive) return
        setBackups(list)
        setSelectedZip((current) => current || list[0]?.path || '')
      })
      .catch((err) => {
        if (!alive) return
        setBackups([])
        setBackupError(explainError(err))
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !modalBusy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalBusy, onClose])

  const pickBackup = async (): Promise<void> => {
    setBusy('pick')
    setError(null)
    try {
      const picked = await window.api.healPick('backup')
      if (picked) setSelectedZip(picked)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const restoreIndex = async (): Promise<void> => {
    if (!selectedZip) return
    if (!targetDir) {
      setError('找不到要恢复的图库目录')
      return
    }
    setBusy('restore')
    setError(null)
    try {
      await window.api.healRestore({ zipPath: selectedZip, libraryDir: targetDir })
      await window.api.openLibrary(targetDir)
      onRecovered(targetDir)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const resetLibrary = async (): Promise<void> => {
    if (!targetDir) {
      setError('找不到图库目录')
      return
    }
    const ok = await window.api.confirm(
      '保留损坏文件并新建空库？',
      '旧索引文件会改名保留为 .corrupt-…，照片不会被移动或删除。新建后可以点「刷新图库」重新收进照片，但标签、评分、备注等元数据不会自动恢复。'
    )
    if (!ok) return
    setBusy('reset')
    setError(null)
    try {
      await window.api.healReset({ libraryDir: targetDir })
      await window.api.openLibrary(targetDir)
      onRecovered(targetDir)
    } catch (err) {
      setError(explainError(err))
    } finally {
      setBusy(null)
    }
  }

  const externalZip = selectedZip && !(backups ?? []).some((item) => item.path === selectedZip)

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)]"
      onClick={() => {
        if (!modalBusy) onClose()
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="selfheal-title"
        tabIndex={-1}
        className="flex max-h-[86vh] w-[620px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[48px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4">
          <Wrench size={16} color="var(--accent-emphasis)" />
          <span id="selfheal-title" className="fs-4 font-bold">
            修复图库索引
          </span>
          <button
            type="button"
            aria-label="关闭"
            className="btn btn-sm btn-ghost ml-auto px-1.5"
            disabled={modalBusy}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <div className="fs-2 leading-[1.55] text-[var(--muted)]">{CONTEXT_TEXT[context]}</div>

          <div className="flex flex-wrap gap-1.5">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mode === item.id}
                disabled={modalBusy}
                className={`btn btn-sm px-2.5 ${mode === item.id ? 'btn-primary' : ''}`}
                onClick={() => {
                  setMode(item.id)
                  setError(null)
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {mode === 'backup' && (
            <div className="space-y-2">
              <div className="fs-2 leading-[1.55] text-[var(--faint)]">
                从自动备份或已有的备份 zip 恢复索引；只替换索引文件，照片不会被改动。
              </div>
              {backups === null ? (
                <div className="fs-2 text-[var(--faint)]">正在读取自动备份…</div>
              ) : backups.length === 0 ? (
                <div className="fs-2 text-[var(--faint)]">没有找到自动备份</div>
              ) : (
                <div className="max-h-[180px] space-y-1 overflow-y-auto">
                  {backups.map((backup) => {
                    const active = selectedZip === backup.path
                    return (
                      <button
                        key={backup.path}
                        type="button"
                        aria-pressed={active}
                        className={`w-full rounded-xl border px-2.5 py-2 text-left ${
                          active
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border)] bg-[var(--panel-2)]'
                        }`}
                        onClick={() => setSelectedZip(backup.path)}
                      >
                        <div className="truncate fs-2 text-[var(--text)]">{backup.name}</div>
                        <div className="fs-1 text-[var(--faint)]">
                          {formatTime(backup.mtime)} · {formatBytes(backup.size)}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
              {externalZip && (
                <div className="break-all rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 text-[var(--muted)]">
                  已选择其他备份：{baseName(selectedZip)}
                </div>
              )}
              {backupError && <div className="fs-2 text-[var(--danger-text)]">{backupError}</div>}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className="btn btn-sm px-2"
                  disabled={modalBusy}
                  onClick={() => void pickBackup()}
                >
                  选择其他备份文件…
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary ml-auto px-2"
                  disabled={modalBusy || !selectedZip}
                  onClick={() => void restoreIndex()}
                >
                  {busy === 'restore' ? '正在恢复…' : '恢复索引'}
                </button>
              </div>
            </div>
          )}

          {mode === 'rebuild' && (
            <RebuildSection
              libraryDir={libraryDir}
              onRecovered={(dir) => {
                setRebuildDir(dir)
                onRecovered(dir)
              }}
              onBusyChange={setChildBusy}
            />
          )}

          {mode === 'reset' && (
            <div className="space-y-2">
              <div className="fs-2 leading-[1.55] text-[var(--faint)]">
                没有可用备份、也不打算用 XMP 重建时，可以保留损坏文件并新建一个空库。照片不会被移动或删除，之后可点「刷新图库」重新收进照片；标签、评分、备注等元数据不会恢复。
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="btn btn-sm btn-primary px-2"
                  disabled={modalBusy || !targetDir}
                  onClick={() => void resetLibrary()}
                >
                  {busy === 'reset' ? '正在新建…' : '新建空库'}
                </button>
              </div>
            </div>
          )}

          {error && <div className="fs-2 leading-[1.55] text-[var(--danger-text)]">{error}</div>}
          <div className="fs-1 leading-4 text-[var(--faint)]">
            被替换的旧索引会改名保留为 library.db.corrupt-…，确认不再需要后可自行删除。
          </div>
        </div>
      </div>
    </div>
  )
}
