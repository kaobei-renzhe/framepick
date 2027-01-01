import { useCallback, useMemo, useState } from 'react'
import type { ShellMode } from './useShellMode'
import type { PaletteBaseContext } from '../palette/paletteItems'

export interface CommandPaletteDeps {
  mod: string
  hasLibrary: boolean
  setMode: (mode: ShellMode) => void
  openSettings: () => void
  openImport: () => void
  refreshLibrary: () => void
  switchLibrary: () => void
  backupLibrary: () => void
  exportCsv: () => void
  openAutoBackup: () => void
  openEquipment: () => void
  openHelp: () => void
  searchPhotos: (query: string) => void
}

export interface CommandPaletteController {
  open: boolean
  openPalette: () => void
  closePalette: () => void
  context: PaletteBaseContext
}

/** 命令面板接线：开关状态 + 把 App 现有能力收成 palette 的纯数据 context（无图库时只留模式项） */
export function useCommandPalette(deps: CommandPaletteDeps): CommandPaletteController {
  const [open, setOpen] = useState(false)
  const openPalette = useCallback((): void => {
    setOpen(true)
    void window.api.metricsEvent('palette:open').catch(() => undefined)
  }, [])
  const closePalette = useCallback((): void => setOpen(false), [])

  const context = useMemo<PaletteBaseContext>(() => {
    const base: PaletteBaseContext = { mod: deps.mod, setMode: deps.setMode }
    if (!deps.hasLibrary) return base
    return {
      ...base,
      openSettings: deps.openSettings,
      openImport: deps.openImport,
      refreshLibrary: deps.refreshLibrary,
      switchLibrary: deps.switchLibrary,
      backupLibrary: deps.backupLibrary,
      exportCsv: deps.exportCsv,
      openAutoBackup: deps.openAutoBackup,
      openEquipment: deps.openEquipment,
      openHelp: deps.openHelp,
      searchPhotos: deps.searchPhotos
    }
  }, [
    deps.mod,
    deps.hasLibrary,
    deps.setMode,
    deps.openSettings,
    deps.openImport,
    deps.refreshLibrary,
    deps.switchLibrary,
    deps.backupLibrary,
    deps.exportCsv,
    deps.openAutoBackup,
    deps.openEquipment,
    deps.openHelp,
    deps.searchPhotos
  ])

  return { open, openPalette, closePalette, context }
}
