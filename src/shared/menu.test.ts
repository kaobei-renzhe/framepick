import { describe, expect, it } from 'vitest'
import { translate } from './i18n'
import { EDIT_COMMANDS, MENU_SECTIONS } from './menu'

describe('MENU_SECTIONS', () => {
  it('keeps section ids and resolves every label key in both locales', () => {
    expect(MENU_SECTIONS.map((section) => section.id)).toEqual(['file', 'settings', 'help'])
    for (const locale of ['zh-CN', 'en-US'] as const) {
      for (const section of MENU_SECTIONS) {
        expect(translate(locale, section.labelKey).trim().length).toBeGreaterThan(0)
        for (const entry of section.items) {
          if (entry === '---') continue
          expect(translate(locale, entry.labelKey).trim().length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('keeps item ids, accelerators and edit commands unchanged', () => {
    const items = MENU_SECTIONS.flatMap((section) => section.items).filter((entry) => entry !== '---')
    expect(items.map((entry) => entry.id)).toEqual([
      'import.files',
      'import.folder',
      'library.switch',
      'app.quit',
      'settings.open.appearance',
      'settings.open.llm',
      'settings.open.semantic',
      'settings.open.storage',
      'app.about',
      'app.help'
    ])
    expect(items.find((entry) => entry.id === 'import.files')?.accelerator).toBe('CmdOrCtrl+O')
    expect(items.find((entry) => entry.id === 'settings.open.appearance')?.accelerator).toBe(
      'CmdOrCtrl+,'
    )
    expect(EDIT_COMMANDS).toEqual({
      'edit.undo': 'undo',
      'edit.redo': 'redo',
      'edit.cut': 'cut',
      'edit.copy': 'copy',
      'edit.paste': 'paste',
      'edit.selectAll': 'selectAll'
    })
  })
})
