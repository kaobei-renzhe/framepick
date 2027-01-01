import type { CSSProperties } from 'react'
import TitleBar from '../../components/TitleBar'
import { isMac } from '../../lib/platform'
import { CommandPaletteButton, ModeTabs } from './ModeTabs'
import UpdatePill from '../update/UpdatePill'
import AgentConfirmHost from '../agent/AgentConfirmHost'
import CrashGuide from '../reliability/CrashGuide'
import type { ShellMode } from './useShellMode'

interface TitleBarWithModesProps {
  libraryName: string
  onMenuAction: (id: string) => void
  onSwitch: () => void
  mode: ShellMode
  onModeChange: (mode: ShellMode) => void
  onOpenPalette: () => void
}

const noDrag = { WebkitAppRegion: 'no-drag' } as CSSProperties

/**
 * 既有 TitleBar 不动：在它上面叠一层不挡拖拽的模式段与命令面板入口。
 * 叠层 z-50 盖住 TitleBar 的 z-40，pointer-events-none 保证菜单与拖拽区照常可用。
 */
export default function TitleBarWithModes({
  libraryName,
  onMenuAction,
  onSwitch,
  mode,
  onModeChange,
  onOpenPalette
}: TitleBarWithModesProps) {
  return (
    <div className="relative shrink-0">
      <TitleBar libraryName={libraryName} onMenuAction={onMenuAction} onSwitch={onSwitch} />
      <div className="pointer-events-none absolute inset-0 z-50 flex items-center">
        <div
          className={`pointer-events-auto absolute ${isMac ? 'left-[420px]' : 'left-[220px]'}`}
          style={noDrag}
        >
          <ModeTabs mode={mode} onChange={onModeChange} />
        </div>
        <div
          className={`pointer-events-auto absolute ${isMac ? 'right-3' : 'right-[156px]'} flex items-center gap-2`}
          style={noDrag}
        >
          <UpdatePill />
          <CommandPaletteButton onOpen={onOpenPalette} />
        </div>
      </div>
      <AgentConfirmHost />
      <CrashGuide />
    </div>
  )
}
