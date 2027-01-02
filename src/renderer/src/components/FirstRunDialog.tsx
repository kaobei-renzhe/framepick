import { Camera, Images } from 'lucide-react'
import type { AppUseCase } from '@shared/types'
import { useModalFocus } from '../hooks/useModalFocus'
import { useI18n } from '../hooks/useI18n'

interface FirstRunDialogProps {
  onChoose: (value: AppUseCase) => void
}

/**
 * 首启二选一：只问一次，决定侧栏先露出哪些功能。
 * 没有跳过按钮，避免每次启动都重复打扰。
 */
export default function FirstRunDialog({ onChoose }: FirstRunDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const { t } = useI18n()
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[var(--overlay)] ">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-run-title"
        tabIndex={-1}
        className="w-[560px] max-w-[92vw] rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-[var(--shadow-3)] outline-none"
      >
        <div id="first-run-title" className="fs-5 font-bold text-[var(--text)]">
          {t('firstRun.title')}
        </div>
        <div className="mt-1.5 fs-2 leading-5 text-[var(--muted)]">{t('firstRun.body')}</div>

        <div className="mt-5 grid gap-3">
          <button
            className="group flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-3.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
            onClick={() => onChoose('manage')}
          >
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-emphasis)]">
              <Images size={18} />
            </span>
            <span className="min-w-0">
              <span className="block fs-3 font-bold text-[var(--text)]">
                {t('firstRun.manage.title')}
              </span>
              <span className="mt-1 block fs-2 leading-5 text-[var(--faint)]">
                {t('firstRun.manage.body')}
              </span>
            </span>
          </button>

          <button
            className="group flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] px-4 py-3.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
            onClick={() => onChoose('pro')}
          >
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-emphasis)]">
              <Camera size={18} />
            </span>
            <span className="min-w-0">
              <span className="block fs-3 font-bold text-[var(--text)]">
                {t('firstRun.pro.title')}
              </span>
              <span className="mt-1 block fs-2 leading-5 text-[var(--faint)]">
                {t('firstRun.pro.body')}
              </span>
            </span>
          </button>
        </div>

        <div className="mt-4 text-center fs-1 text-[var(--faint)]">{t('firstRun.hint')}</div>
      </div>
    </div>
  )
}
