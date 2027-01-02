import { BrowserWindow, Menu, app, type MenuItemConstructorOptions } from 'electron'
import { translate, type Locale } from '../shared/i18n'
import { MENU_SECTIONS } from '../shared/menu'

/**
 * 平台差异只在这里出现一次。
 * 业务代码一律 import 这里的常量，不要再散落 process.platform。
 */
export const platformName = process.platform
export const isMac = platformName === 'darwin'
export const isWindows = platformName === 'win32'

/** 界面文案里的修饰键：mac 用 ⌘ / ⌥，其余用 Ctrl / Alt */
export const modLabel = isMac ? '⌘' : 'Ctrl'
export const altLabel = isMac ? '⌥' : 'Alt'

function sendMenuAction(id: string): void {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  win?.webContents.send('menu:action', id)
}

const ROLE_BY_ID: Record<string, MenuItemConstructorOptions['role']> = {
  'app.quit': 'quit'
}

/**
 * 菜单唯一来源：Windows 与 macOS 都安装同一份模板。
 * Windows 保留 autoHideMenuBar: true，原生菜单不可见但加速键仍生效；
 * 绝不能 setApplicationMenu(null)，否则 Ctrl+Z/C/V 会失去加速键来源。
 * 顶级是「文件 / 设置 / 帮助」；mac 额外挂 app 菜单与一个不可见的「编辑」撑住 role。
 */
export function installAppMenu(locale: Locale): void {
  /**
   * macOS 的 ⌘C / ⌘V / ⌘A / ⌘Z 只能由菜单 role 提供加速键：
   * 菜单可以不可见，但不能不存在，否则复制粘贴会真的失效。
   */
  const editMenu: MenuItemConstructorOptions = {
    label: translate(locale, 'shell.menu.edit'),
    visible: false,
    submenu: [
      { role: 'undo', label: translate(locale, 'shell.menu.undo') },
      { role: 'redo', label: translate(locale, 'shell.menu.redo') },
      { type: 'separator' },
      { role: 'cut', label: translate(locale, 'shell.menu.cut') },
      { role: 'copy', label: translate(locale, 'shell.menu.copy') },
      { role: 'paste', label: translate(locale, 'shell.menu.paste') },
      { role: 'selectAll', label: translate(locale, 'shell.menu.selectAll') }
    ]
  }
  const sections = MENU_SECTIONS.map((section) => ({
    label: translate(locale, section.labelKey),
    submenu: section.items.map((entry) => {
      if (entry === '---') return { type: 'separator' as const }
      const label = translate(locale, entry.labelKey)
      const role = ROLE_BY_ID[entry.id]
      if (role) return { role, label, accelerator: entry.accelerator }
      return { label, accelerator: entry.accelerator, click: () => sendMenuAction(entry.id) }
    })
  }))
  const template = [
    ...(isMac ? [{ role: 'appMenu' as const }, editMenu] : []),
    ...sections
  ] as MenuItemConstructorOptions[]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

/** 数据目录的用户可读说明，用于「关于」页 */
export function dataDirHint(): string {
  const name = app.getName()
  return isMac ? `~/Library/Application Support/${name}` : `%APPDATA%\\${name}`
}
