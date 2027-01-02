// 中文界面字典：MessageKey 的唯一来源，不得有任何运行时 import
export const zhCN = {
  'settings.language.title': '语言',
  'settings.language.desc':
    '切换后立即生效，下次启动沿用这次选择。English 界面仍在逐步完善中。',
  'settings.language.system.label': '跟随系统',
  'settings.language.system.hint': '系统是中文就显示中文，其它语言显示 English',
  'settings.language.zh.label': '中文',
  'settings.language.zh.hint': '始终显示简体中文',
  'settings.language.en.label': 'English',
  'settings.language.en.hint': '始终显示英文（逐步完善中）'
} as const

export type MessageKey = keyof typeof zhCN
