import type { MessageKey } from './i18n'

export type MenuSectionId = 'file' | 'settings' | 'help'

export interface MenuAction {
  id: string
  labelKey: MessageKey
  accelerator?: string
}

export type MenuEntry = MenuAction | '---'

export interface MenuSection {
  id: MenuSectionId
  labelKey: MessageKey
  items: MenuEntry[]
}

/**
 * 菜单唯一来源：原生菜单与 Windows 窗内下拉都从这里渲染。
 * 导入与图库归「文件」，设置各分段归「设置」，离线帮助归「帮助」。
 * 星级、旗标、全屏、撤销这些都有各自快捷键（useShortcuts / useGlobalKeys），不需要菜单。
 */
export const MENU_SECTIONS: MenuSection[] = [
  {
    id: 'file',
    labelKey: 'shell.menu.file',
    items: [
      { id: 'import.files', labelKey: 'shell.menu.importFiles', accelerator: 'CmdOrCtrl+O' },
      { id: 'import.folder', labelKey: 'shell.menu.importFolder', accelerator: 'CmdOrCtrl+Shift+O' },
      '---',
      { id: 'library.switch', labelKey: 'shell.menu.switchLibrary', accelerator: 'CmdOrCtrl+Shift+L' },
      '---',
      { id: 'app.quit', labelKey: 'shell.menu.quit', accelerator: 'CmdOrCtrl+Q' }
    ]
  },
  {
    id: 'settings',
    labelKey: 'shell.menu.settings',
    items: [
      { id: 'settings.open.appearance', labelKey: 'shell.menu.appearance', accelerator: 'CmdOrCtrl+,' },
      { id: 'settings.open.llm', labelKey: 'shell.menu.llm' },
      { id: 'settings.open.semantic', labelKey: 'shell.menu.semantic' },
      { id: 'settings.open.storage', labelKey: 'shell.menu.storage' },
      '---',
      { id: 'app.about', labelKey: 'shell.menu.about' }
    ]
  },
  {
    id: 'help',
    labelKey: 'shell.menu.help',
    items: [{ id: 'app.help', labelKey: 'shell.menu.userGuide' }]
  }
]

/** Windows 窗内菜单的编辑动作：走 document.execCommand，不占用原生 role */
export const EDIT_COMMANDS: Record<string, string> = {
  'edit.undo': 'undo',
  'edit.redo': 'redo',
  'edit.cut': 'cut',
  'edit.copy': 'copy',
  'edit.paste': 'paste',
  'edit.selectAll': 'selectAll'
}
