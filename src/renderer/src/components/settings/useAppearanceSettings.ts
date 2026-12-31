import { useState } from 'react'
import type { ThemeMode } from '@shared/types'
import type { SkinId } from '@shared/skins'

interface AppearanceParams {
  theme: ThemeMode
  onChange: (mode: ThemeMode) => void
  skin: SkinId
  onSkin: (id: SkinId) => void
}

/** 外观页的保存逻辑沿用原实现：主题 / 皮肤各一份忙碌态，写回走既有 IPC */
export function useAppearanceSettings({ theme, onChange, skin, onSkin }: AppearanceParams) {
  const [saving, setSaving] = useState(false)
  const [skinSaving, setSkinSaving] = useState(false)

  const pick = async (mode: ThemeMode): Promise<void> => {
    if (mode === theme || saving) return
    setSaving(true)
    try {
      onChange(await window.api.saveTheme(mode))
    } finally {
      setSaving(false)
    }
  }

  const pickSkin = async (id: SkinId): Promise<void> => {
    if (id === skin || skinSaving) return
    setSkinSaving(true)
    onSkin(id)
    try {
      onSkin(await window.api.saveSkin(id))
    } finally {
      setSkinSaving(false)
    }
  }

  return { saving, skinSaving, pick, pickSkin }
}
