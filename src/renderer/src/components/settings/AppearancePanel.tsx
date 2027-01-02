import { Camera, Check, Image as ImageIcon, Monitor, Moon, Sun } from 'lucide-react'
import type { AppUseCase, ThemeMode } from '@shared/types'
import { findSkin, SKINS, type SkinId } from '@shared/skins'
import { THUMB_QUALITY_OPTIONS, type ThumbQualityPref } from '@shared/thumbs'
import type { useAppearanceSettings } from './useAppearanceSettings'
import LanguageSection from './LanguageSection'
import { Collapsible, Note, PanelIntro, Section } from './shared'
import {
  APPEARANCE_SKIN_DESC,
  APPEARANCE_THEME_DESC,
  APPEARANCE_THUMB_DESC,
  APPEARANCE_THUMB_DETAIL,
  APPEARANCE_USECASE_DESC,
  APPEARANCE_USECASE_DETAIL
} from './copy'

const THEME_OPTIONS: Array<{
  value: ThemeMode
  label: string
  hint: string
  Icon: typeof Monitor
}> = [
  { value: 'system', label: '跟随系统', hint: '系统换成深色或浅色时，我也跟着变', Icon: Monitor },
  { value: 'dark', label: '深色模式', hint: '深灰背景，夜里看图不刺眼', Icon: Moon },
  { value: 'light', label: '浅色模式', hint: '亮色背景，白天看着更清爽', Icon: Sun }
]

const USE_CASE_OPTIONS: Array<{
  value: AppUseCase
  label: string
  hint: string
  Icon: typeof Monitor
}> = [
  {
    value: 'manage',
    label: '整理照片',
    hint: '导入、搜索、打标签；摄影工作台先收进「更多」',
    Icon: ImageIcon
  },
  { value: 'pro', label: '拍片接单', hint: '人像工作台、选片交付、客户反馈都放出来', Icon: Camera }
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

  return (
    <>
      <PanelIntro>调整拾帧的界面外观与使用方式。</PanelIntro>

      <Section title="主题">
        <div className="grid grid-cols-3 gap-1.5">
          {THEME_OPTIONS.map(({ value, label, hint, Icon }) => {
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
                    {label}
                  </span>
                </div>
                <div
                  className={`mt-1 fs-1 leading-4 ${
                    active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                  }`}
                >
                  {hint}
                </div>
              </button>
            )
          })}
        </div>
        <Note>{APPEARANCE_THEME_DESC}</Note>
      </Section>

      <LanguageSection />

      <Section title="界面风格" hint={`当前：${activeSkin.name}`}>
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
                    {item.name}
                  </span>
                  {active && <Check size={14} color="var(--accent-emphasis)" />}
                </div>
                <div
                  className={`mt-0.5 fs-1 leading-4 ${
                    active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                  }`}
                >
                  {item.hint}
                </div>
              </button>
            )
          })}
        </div>
        <Note>{APPEARANCE_SKIN_DESC}</Note>
      </Section>

      <Section title="照片清晰度">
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
                    {item.label}
                  </span>
                  <div
                    className={`mt-0.5 fs-1 leading-4 ${
                      active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                    }`}
                  >
                    {item.hint}
                  </div>
                </div>
                {active && (
                  <Check size={14} color="var(--accent-emphasis)" className="mt-0.5 shrink-0" />
                )}
              </button>
            )
          })}
        </div>
        <Note>{APPEARANCE_THUMB_DESC}</Note>
      </Section>

      <Section title="使用方式">
        <div className="grid grid-cols-2 gap-1.5">
          {USE_CASE_OPTIONS.map(({ value, label, hint, Icon }) => {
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
                    {label}
                  </span>
                </div>
                <div
                  className={`mt-1 fs-1 leading-4 ${
                    active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                  }`}
                >
                  {hint}
                </div>
              </button>
            )
          })}
        </div>
        <Note>{APPEARANCE_USECASE_DESC}</Note>
      </Section>

      <Collapsible>
        <div>
          <div className="fs-2 text-[var(--text)]">照片清晰度细节</div>
          <Note className="mt-1">{APPEARANCE_THUMB_DETAIL}</Note>
        </div>
        <div>
          <div className="fs-2 text-[var(--text)]">使用方式细节</div>
          <Note className="mt-1">{APPEARANCE_USECASE_DETAIL}</Note>
        </div>
      </Collapsible>
    </>
  )
}
