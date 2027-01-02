import { Camera, Check, Image as ImageIcon, Monitor, Moon, Sun } from 'lucide-react'
import type { AppUseCase, ThemeMode } from '@shared/types'
import type { MessageKey } from '@shared/i18n'
import { findSkin, SKINS, type SkinId } from '@shared/skins'
import { THUMB_QUALITY_OPTIONS, type ThumbQualityPref } from '@shared/thumbs'
import { useI18n } from '../../hooks/useI18n'
import type { useAppearanceSettings } from './useAppearanceSettings'
import LanguageSection from './LanguageSection'
import { Collapsible, Note, PanelIntro, Section } from './shared'

const THEME_OPTIONS: Array<{ value: ThemeMode; labelKey: MessageKey; hintKey: MessageKey; Icon: typeof Monitor }> = [
  { value: 'system', labelKey: 'settings.appearance.theme.system.label', hintKey: 'settings.appearance.theme.system.hint', Icon: Monitor },
  { value: 'dark', labelKey: 'settings.appearance.theme.dark.label', hintKey: 'settings.appearance.theme.dark.hint', Icon: Moon },
  { value: 'light', labelKey: 'settings.appearance.theme.light.label', hintKey: 'settings.appearance.theme.light.hint', Icon: Sun }
]

const USE_CASE_OPTIONS: Array<{ value: AppUseCase; labelKey: MessageKey; hintKey: MessageKey; Icon: typeof Monitor }> = [
  { value: 'manage', labelKey: 'settings.appearance.usecase.manage.label', hintKey: 'settings.appearance.usecase.manage.hint', Icon: ImageIcon },
  { value: 'pro', labelKey: 'settings.appearance.usecase.pro.label', hintKey: 'settings.appearance.usecase.pro.hint', Icon: Camera }
]

interface AppearancePanelProps {
  theme: ThemeMode
  skin: SkinId
  useCase: AppUseCase
  thumbQuality: ThumbQualityPref
  onUseCase: (value: AppUseCase) => void
  onThumbQuality: (pref: ThumbQualityPref) => void
  settings: ReturnType<typeof useAppearanceSettings>
}

export function AppearancePanel({
  theme,
  skin,
  useCase,
  thumbQuality,
  onUseCase,
  onThumbQuality,
  settings
}: AppearancePanelProps) {
  const { saving, skinSaving, pick, pickSkin } = settings
  const activeSkin = findSkin(skin)
  const { t } = useI18n()

  return (
    <>
      <PanelIntro>{t('settings.appearance.purpose')}</PanelIntro>

      <Section title={t('settings.appearance.themeSection')}>
        <div className="grid grid-cols-3 gap-1.5">
          {THEME_OPTIONS.map(({ value, labelKey, hintKey, Icon }) => {
            const active = theme === value
            return (
              <button
                key={value}
                type="button"
                className={`rounded-2xl border px-2.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]'
                }`}
                disabled={saving}
                onClick={() => void pick(value)}
              >
                <div className="flex items-center gap-1.5">
                  <Icon size={14} color={active ? 'var(--accent-emphasis)' : 'var(--muted)'} />
                  <span className={`fs-2 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}>
                    {t(labelKey)}
                  </span>
                </div>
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
        <Note>{t('settings.appearance.themeDesc')}</Note>
      </Section>

      <LanguageSection />

      <Section
        title={t('settings.appearance.skinSection')}
        hint={t('settings.appearance.skinCurrent', { name: t(activeSkin.nameKey) })}
      >
        <div className="grid grid-cols-3 gap-2">
          {SKINS.map((item) => {
            const active = item.id === skin
            return (
              <button
                key={item.id}
                type="button"
                className={`rounded-2xl border p-2 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]'
                }`}
                disabled={skinSaving}
                onClick={() => void pickSkin(item.id)}
              >
                <div className="flex gap-1.5">
                  {item.swatches.map((color) => (
                    <span
                      key={color}
                      className="h-7 flex-1 rounded-lg border border-white/10"
                      style={{ background: color }}
                    />
                  ))}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  <span
                    className={`fs-2 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}
                  >
                    {t(item.nameKey)}
                  </span>
                  {active && <Check size={14} color="var(--accent-emphasis)" />}
                </div>
                <div
                  className={`mt-0.5 fs-1 leading-4 ${
                    active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                  }`}
                >
                  {t(item.hintKey)}
                </div>
              </button>
            )
          })}
        </div>
        <Note>{t('settings.appearance.skinDesc')}</Note>
      </Section>

      <Section title={t('settings.appearance.thumbSection')}>
        <div className="space-y-1.5">
          {THUMB_QUALITY_OPTIONS.map((item) => {
            const active = item.id === thumbQuality
            return (
              <button
                key={item.id}
                type="button"
                className={`w-full flex items-start gap-2 rounded-2xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]'
                }`}
                onClick={() => onThumbQuality(item.id)}
              >
                <ImageIcon
                  size={14}
                  className="mt-0.5 shrink-0"
                  color={active ? 'var(--accent-emphasis)' : 'var(--muted)'}
                />
                <div className="min-w-0 flex-1">
                  <span
                    className={`fs-2 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}
                  >
                    {t(item.labelKey)}
                  </span>
                  <div
                    className={`mt-0.5 fs-1 leading-4 ${
                      active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                    }`}
                  >
                    {t(item.hintKey)}
                  </div>
                </div>
                {active && (
                  <Check size={14} color="var(--accent-emphasis)" className="mt-0.5 shrink-0" />
                )}
              </button>
            )
          })}
        </div>
        <Note>{t('settings.appearance.thumbDesc')}</Note>
      </Section>

      <Section title={t('settings.appearance.usecaseSection')}>
        <div className="grid grid-cols-2 gap-1.5">
          {USE_CASE_OPTIONS.map(({ value, labelKey, hintKey, Icon }) => {
            const active = useCase === value
            return (
              <button
                key={value}
                type="button"
                className={`rounded-2xl border px-2.5 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]'
                }`}
                onClick={() => onUseCase(value)}
              >
                <div className="flex items-center gap-1.5">
                  <Icon size={14} color={active ? 'var(--accent-emphasis)' : 'var(--muted)'} />
                  <span className={`fs-2 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}>
                    {t(labelKey)}
                  </span>
                </div>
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
        <Note>{t('settings.appearance.usecaseDesc')}</Note>
      </Section>

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">
            {t('settings.appearance.thumbDetailTitle')}
          </div>
          <Note className="mt-1">{t('settings.appearance.thumbDetail')}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">
            {t('settings.appearance.usecaseDetailTitle')}
          </div>
          <Note className="mt-1">{t('settings.appearance.usecaseDetail')}</Note>
        </div>
      </Collapsible>
    </>
  )
}
