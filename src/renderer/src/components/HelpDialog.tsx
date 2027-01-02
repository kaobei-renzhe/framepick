import { useEffect } from 'react'
import { BookOpen, Keyboard, X } from 'lucide-react'
import type { MessageKey } from '@shared/i18n'
import { modLabel } from '../lib/platform'
import { useI18n } from '../hooks/useI18n'
import { useModalFocus } from '../hooks/useModalFocus'

interface HelpDialogProps {
  onClose: () => void
}

// 内容与 README「常用快捷键」保持一致，改一处记得改另一处
const SHORTCUTS: Array<[MessageKey, MessageKey]> = [
  ['shell.help.sc.arrows.key', 'shell.help.sc.arrows.action'],
  ['shell.help.sc.prevNext.key', 'shell.help.sc.prevNext.action'],
  ['shell.help.sc.open.key', 'shell.help.sc.open.action'],
  ['shell.help.sc.rate.key', 'shell.help.sc.rate.action'],
  ['shell.help.sc.flag.key', 'shell.help.sc.flag.action'],
  ['shell.help.sc.selectAll.key', 'shell.help.sc.selectAll.action'],
  ['shell.help.sc.undo.key', 'shell.help.sc.undo.action'],
  ['shell.help.sc.modes.key', 'shell.help.sc.modes.action'],
  ['shell.help.sc.palette.key', 'shell.help.sc.palette.action'],
  ['shell.help.sc.search.key', 'shell.help.sc.search.action'],
  ['shell.help.sc.settings.key', 'shell.help.sc.settings.action'],
  ['shell.help.sc.refresh.key', 'shell.help.sc.refresh.action'],
  ['shell.help.sc.fullscreen.key', 'shell.help.sc.fullscreen.action'],
  ['shell.help.sc.remove.key', 'shell.help.sc.remove.action'],
  ['shell.help.sc.close.key', 'shell.help.sc.close.action'],
  ['shell.help.sc.cullRate.key', 'shell.help.sc.cullRate.action'],
  ['shell.help.sc.cullFlag.key', 'shell.help.sc.cullFlag.action'],
  ['shell.help.sc.cullNav.key', 'shell.help.sc.cullNav.action'],
  ['shell.help.sc.cullCompare.key', 'shell.help.sc.cullCompare.action']
]

const FAQS: Array<[MessageKey, MessageKey]> = [
  ['shell.help.faq.remove.q', 'shell.help.faq.remove.a'],
  ['shell.help.faq.upload.q', 'shell.help.faq.upload.a'],
  ['shell.help.faq.raw.q', 'shell.help.faq.raw.a'],
  ['shell.help.faq.index.q', 'shell.help.faq.index.a'],
  ['shell.help.faq.logs.q', 'shell.help.faq.logs.a']
]

// 仓库已更名为 framepick，GitHub 地址即当前仓库地址
const DOC_URL = 'https://github.com/kaobei-renzhe/framepick'

export default function HelpDialog({ onClose }: HelpDialogProps) {
  const { t } = useI18n()
  const modalRef = useModalFocus<HTMLDivElement>()
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] " onClick={onClose}>
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        tabIndex={-1}
        className="w-[620px] max-h-[84vh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[46px] shrink-0 px-4 flex items-center gap-2 border-b border-[var(--border)]">
          <BookOpen size={16} color="var(--accent-emphasis)" />
          <span id="help-title" className="fs-4 font-bold">{t('shell.help.title')}</span>
          <button type="button" className="btn btn-sm btn-ghost px-1.5 ml-auto" onClick={onClose} title={t('common.closeEsc')} aria-label={t('common.close')}>
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <section>
            <h3 className="fs-2 font-medium text-[var(--text)]">{t('shell.help.quickStart')}</h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5 fs-2 leading-5 text-[var(--muted)]">
              <li>{t('shell.help.quickStart1')}</li>
              <li>{t('shell.help.quickStart2')}</li>
              <li>{t('shell.help.quickStart3')}</li>
            </ol>
          </section>

          <section>
            <h3 className="flex items-center gap-1.5 fs-2 font-medium text-[var(--text)]">
              <Keyboard size={14} className="text-[var(--faint)]" /> {t('shell.help.shortcutsSection')}
            </h3>
            <div className="mt-1.5 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 fs-2 leading-5">
              {SHORTCUTS.map(([keyKey, actionKey]) => (
                <div key={keyKey} className="contents">
                  <span className="text-[var(--muted)]">{t(keyKey, { mod: modLabel })}</span>
                  <span className="text-[var(--faint)]">{t(actionKey)}</span>
                </div>
              ))}
            </div>
            <p className="mt-1.5 fs-1 leading-4 text-[var(--faint)]">{t('shell.help.notes')}</p>
          </section>

          <section>
            <h3 className="fs-2 font-medium text-[var(--text)]">{t('shell.help.faq')}</h3>
            <div className="mt-1.5 space-y-2">
              {FAQS.map(([qKey, aKey]) => (
                <div key={qKey}>
                  <div className="fs-2 leading-5 text-[var(--text)]">{t(qKey)}</div>
                  <div className="fs-1 leading-4 text-[var(--faint)]">{t(aKey)}</div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="shrink-0 px-4 py-2.5 border-t border-[var(--border)] flex items-center gap-2">
          <button
            className="fs-1 text-[var(--accent-text)] hover:underline"
            onClick={() => void window.api.openExternal(DOC_URL)}
          >
            {t('shell.help.openDocs')}
          </button>
          <button className="btn btn-sm btn-ghost ml-auto px-2" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}
