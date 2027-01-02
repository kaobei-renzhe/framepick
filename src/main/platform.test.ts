import { describe, expect, it, vi } from 'vitest'
import { translate, type MessageKey } from '../shared/i18n'

const mocks = vi.hoisted(() => ({
  buildFromTemplate: vi.fn((template: unknown) => template),
  setApplicationMenu: vi.fn<(menu: unknown) => void>()
}))

vi.mock('electron', () => ({
  app: { getName: () => 'Framepick' },
  BrowserWindow: {},
  Menu: { buildFromTemplate: mocks.buildFromTemplate, setApplicationMenu: mocks.setApplicationMenu }
}))

interface MenuItem {
  role?: string
  label?: string
  visible?: boolean
  accelerator?: string
  submenu?: Array<MenuItem | { type: string }>
}

const TOP_KEYS: MessageKey[] = ['shell.menu.file', 'shell.menu.settings', 'shell.menu.help']

async function templateFor(locale: 'zh-CN' | 'en-US'): Promise<MenuItem[]> {
  const { installAppMenu } = await import('./platform')
  installAppMenu(locale)
  return (mocks.setApplicationMenu.mock.calls.at(-1)?.[0] ?? []) as MenuItem[]
}

describe('installAppMenu', () => {
  it('builds localized top-level menus from the shared menu source', async () => {
    const zh = await templateFor('zh-CN')
    const en = await templateFor('en-US')
    expect(zh.map((item) => item.label)).toEqual(TOP_KEYS.map((key) => translate('zh-CN', key)))
    expect(en.map((item) => item.label)).toEqual(TOP_KEYS.map((key) => translate('en-US', key)))
    expect(zh[0].label).not.toBe(en[0].label)
    const file = zh[0].submenu as MenuItem[]
    expect(file[0].label).toBe(translate('zh-CN', 'shell.menu.importFiles'))
    expect(file[0].accelerator).toBe('CmdOrCtrl+O')
    expect(file[file.length - 1].role).toBe('quit')
    expect(file[file.length - 1].label).toBe(translate('zh-CN', 'shell.menu.quit'))
  })

  it('adds the hidden mac edit menu with localized labels on darwin', async () => {
    const original = process.platform
    Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true })
    try {
      vi.resetModules()
      const template = await templateFor('en-US')
      expect(template[0].role).toBe('appMenu')
      const edit = template[1]
      expect(edit.visible).toBe(false)
      expect(edit.label).toBe(translate('en-US', 'shell.menu.edit'))
      const labels = (edit.submenu ?? []).map((item) => {
        const entry = item as { label?: string; type?: string }
        return entry.label ?? entry.type ?? ''
      })
      expect(labels).toEqual([
        translate('en-US', 'shell.menu.undo'),
        translate('en-US', 'shell.menu.redo'),
        'separator',
        translate('en-US', 'shell.menu.cut'),
        translate('en-US', 'shell.menu.copy'),
        translate('en-US', 'shell.menu.paste'),
        translate('en-US', 'shell.menu.selectAll')
      ])
    } finally {
      Object.defineProperty(process, 'platform', { value: original, configurable: true })
      vi.resetModules()
    }
  })
})
