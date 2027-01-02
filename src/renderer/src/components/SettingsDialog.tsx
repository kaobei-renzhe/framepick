import { useEffect, useState } from 'react'
import {
  Cpu,
  HardDrive,
  Info,
  Monitor,
  Palette,
  Plug,
  Settings as SettingsIcon,
  Sparkles,
  X
} from 'lucide-react'
import type { MessageKey } from '@shared/i18n'
import { useModalFocus } from '../hooks/useModalFocus'
import { useI18n } from '../hooks/useI18n'
import { IconButton } from './ui'
import type { SettingsDialogProps, SettingsTab } from './settings/types'
import { useAppearanceSettings } from './settings/useAppearanceSettings'
import { useLlmSettings } from './settings/useLlmSettings'
import { useLlmUsage } from './settings/useLlmUsage'
import { useAgentAccess } from './settings/useAgentAccess'
import { useSemanticModels } from './settings/useSemanticModels'
import { useSemanticCategories } from './settings/useSemanticCategories'
import { useAiScope } from './settings/useAiScope'
import { useStorageSettings } from './settings/useStorageSettings'
import { useXmpSettings } from './settings/useXmpSettings'
import { useConfigTransfer } from './settings/useConfigTransfer'
import { useAboutSettings } from './settings/useAboutSettings'
import { AppearancePanel } from './settings/AppearancePanel'
import { LlmPanel } from './settings/LlmPanel'
import { AgentPanel } from './settings/AgentPanel'
import { SemanticPanel } from './settings/SemanticPanel'
import { StoragePanel } from './settings/StoragePanel'
import { AboutPanel } from './settings/AboutPanel'

export type { SettingsDialogProps, SettingsTab } from './settings/types'

const TABS: Array<{ id: SettingsTab; labelKey: MessageKey; hintKey: MessageKey; Icon: typeof Monitor }> = [
  { id: 'appearance', labelKey: 'settings.tab.appearance.label', hintKey: 'settings.tab.appearance.hint', Icon: Palette },
  { id: 'llm', labelKey: 'settings.tab.llm.label', hintKey: 'settings.tab.llm.hint', Icon: Sparkles },
  { id: 'agent', labelKey: 'settings.tab.agent.label', hintKey: 'settings.tab.agent.hint', Icon: Plug },
  { id: 'semantic', labelKey: 'settings.tab.semantic.label', hintKey: 'settings.tab.semantic.hint', Icon: Cpu },
  { id: 'storage', labelKey: 'settings.tab.storage.label', hintKey: 'settings.tab.storage.hint', Icon: HardDrive },
  { id: 'about', labelKey: 'settings.tab.about.label', hintKey: 'settings.tab.about.hint', Icon: Info }
]

/** 设置弹层壳：只负责 dialog 容器、左侧六 tab 导航与数据 hook 托管；内容在 settings/ 六个 panel */
export default function SettingsDialog({
  theme,
  onChange,
  skin,
  onSkin,
  useCase,
  onUseCase,
  thumbQuality,
  onThumbQuality,
  folders,
  library,
  onNotify,
  onClose,
  initialTab = 'appearance'
}: SettingsDialogProps) {
  const modalRef = useModalFocus<HTMLDivElement>()
  const [tab, setTab] = useState<SettingsTab>(initialTab)
  const { t } = useI18n()

  // 数据 hook 挂在壳层而不是各 panel：切换 tab 时状态与未保存草稿不丢，数据拉取时机与原实现一致
  const appearance = useAppearanceSettings({ theme, onChange, skin, onSkin })
  const llmState = useLlmSettings()
  const llmUsage = useLlmUsage()
  const agentState = useAgentAccess({ active: tab === 'agent', onNotify })
  const semanticModels = useSemanticModels()
  const semanticCategories = useSemanticCategories({ active: tab === 'semantic', library })
  const aiScope = useAiScope()
  const storageState = useStorageSettings()
  const xmpState = useXmpSettings()
  const transfer = useConfigTransfer()
  const aboutState = useAboutSettings()

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      // 设置内嵌的上层弹层（如自动备份）打开时，Esc 只关它，不连带把设置也关掉
      const panel = document.getElementById('settings-title')?.closest('[role="dialog"]')
      if (panel?.querySelector('[role="dialog"]')) return
      onClose()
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
        aria-labelledby="settings-title"
        tabIndex={-1}
        className="w-[760px] h-[560px] max-h-[86vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-[var(--shadow-3)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[48px] px-4 flex items-center gap-2 border-b border-[var(--border)] shrink-0">
          <SettingsIcon size={16} color="var(--accent-emphasis)" />
          <span id="settings-title" className="fs-4 font-bold">
            {t('settings.title')}
          </span>
          <IconButton
            aria-label={t('settings.close')}
            id="settings-close"
            size="sm"
            className="ml-auto"
            onClick={onClose}
          >
            <X size={16} />
          </IconButton>
        </div>

        <div className="flex-1 min-h-0 flex">
          <nav className="w-[172px] shrink-0 border-r border-[var(--border)] p-2 space-y-1 overflow-y-auto">
            {TABS.map(({ id, labelKey, hintKey, Icon }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  data-settings-tab={id}
                  className={`h-[56px] w-full overflow-hidden text-left rounded-2xl px-2.5 py-2 transition-colors ${
                    active ? 'settings-nav-active' : 'hover:bg-[var(--panel-2)]'
                  }`}
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={14} color={active ? 'var(--accent-emphasis)' : 'var(--muted)'} />
                    <span
                      className={`fs-3 ${active ? 'text-[var(--accent-text)]' : 'text-[var(--text)]'}`}
                    >
                      {t(labelKey)}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 truncate pl-[22px] fs-1 leading-4 ${
                      active ? 'text-[var(--muted)]' : 'text-[var(--faint)]'
                    }`}
                    title={t(hintKey)}
                  >
                    {t(hintKey)}
                  </div>
                </button>
              )
            })}
          </nav>

          <div className="flex-1 min-w-0 overflow-y-auto p-4 space-y-4">
            {tab === 'appearance' && (
              <AppearancePanel
                theme={theme}
                skin={skin}
                useCase={useCase}
                thumbQuality={thumbQuality}
                onUseCase={onUseCase}
                onThumbQuality={onThumbQuality}
                settings={appearance}
              />
            )}
            {tab === 'llm' && <LlmPanel state={llmState} usage={llmUsage} />}
            {tab === 'agent' && <AgentPanel library={library} state={agentState} />}
            {tab === 'semantic' && (
              <SemanticPanel
                folders={folders}
                models={semanticModels}
                categories={semanticCategories}
                scope={aiScope}
              />
            )}
            {tab === 'storage' && (
              <StoragePanel
                settings={storageState}
                xmpState={xmpState}
                transfer={transfer}
                onNotify={onNotify}
              />
            )}
            {tab === 'about' && <AboutPanel state={aboutState} storage={storageState.storage} />}
          </div>
        </div>
      </div>
    </div>
  )
}
