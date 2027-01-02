import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import SelfHealDialog, { type HealMode } from './SelfHealDialog'
import { useI18n } from '../hooks/useI18n'

interface SelfHealEntryProps {
  kind: 'notice' | 'corrupt'
  libraryDir: string | null
  onRecovered: (dir: string) => void
}

/** 欢迎页自愈入口：index-missing 的按钮组 / 索引损坏卡片，点击打开同一向导 */
export default function SelfHealEntry({ kind, libraryDir, onRecovered }: SelfHealEntryProps) {
  const [mode, setMode] = useState<HealMode | null>(null)
  const { t } = useI18n()

  return (
    <>
      {kind === 'notice' ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-sm px-2" onClick={() => setMode('backup')}>
            {t('welcome.heal.restoreBackup')}
          </button>
          <button type="button" className="btn btn-sm px-2" onClick={() => setMode('rebuild')}>
            {t('welcome.heal.rebuildFromXmp')}
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-[var(--danger-text)]/40 bg-[var(--panel-2)] px-3 py-2.5 text-left fs-2 leading-5">
          <div className="flex items-center gap-1.5 font-bold text-[var(--danger-text)]">
            <AlertTriangle size={14} /> {t('welcome.heal.corruptTitle')}
          </div>
          <div className="mt-1 text-[var(--muted)]">{t('welcome.heal.corruptBody')}</div>
          <button type="button" className="btn btn-sm mt-2 px-2" onClick={() => setMode('backup')}>
            {t('welcome.heal.repair')}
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
