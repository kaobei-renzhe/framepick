import { useEffect, useState } from 'react'
import type { LanguageSetting, MessageKey } from '@shared/i18n'
import { useI18n } from '../../hooks/useI18n'
import { applyLanguageState } from '../../lib/i18n'
import { Note, Section } from './shared'

const OPTIONS: Array<{
  value: LanguageSetting
  labelKey: MessageKey
  hintKey: MessageKey
}> = [
  {
    value: 'system',
    labelKey: 'settings.language.system.label',
    hintKey: 'settings.language.system.hint'
  },
  {
    value: 'zh-CN',
    labelKey: 'settings.language.zh.label',
    hintKey: 'settings.language.zh.hint'
  },
  {
    value: 'en-US',
    labelKey: 'settings.language.en.label',
    hintKey: 'settings.language.en.hint'
  }
]

export default function LanguageSection() {
  const { t } = useI18n()
  const [setting, setSetting] = useState<LanguageSetting>('system')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let alive = true
    window.api
      .getLanguage()
      .then((state) => {
        if (alive) setSetting(state.setting)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const pick = async (value: LanguageSetting): Promise<void> => {
    if (value === setting || saving) return
    setSaving(true)
    try {
      const state = await window.api.saveLanguage(value)
      setSetting(state.setting)
      applyLanguageState(state)
    } catch {
      /* keep the previous selection */
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title={t('settings.language.title')}>
      <div className="grid grid-cols-3 gap-1.5">
        {OPTIONS.map(({ value, labelKey, hintKey }) => {
          const active = setting === value
          return (
            <button
              key={value}
              type="button"
              data-language-option={value}
              aria-pressed={active}
              disabled={saving}
              className={`rounded-2xl border px-2.5 py-2.5 text-left transition-colors ${
                active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]'
              }`}
              onClick={() => void pick(value)}
            >
              <span
                className={`fs-2 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}
              >
                {t(labelKey)}
              </span>
              <div
                className={`mt-1 fs-1 leading-4 ${
                  active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                }`}
              >
                {t(hintKey)}
              </div>
            </button>
          )
        })}
      </div>
      <Note>{t('settings.language.desc')}</Note>
    </Section>
  )
}
