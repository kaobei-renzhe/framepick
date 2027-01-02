import { zhCommon } from './zh/common.ts'
import { zhSettingsAi } from './zh/settings-ai.ts'
import { zhSettingsData } from './zh/settings-data.ts'
import { zhShell } from './zh/shell.ts'
import { zhSidebar } from './zh/sidebar.ts'
import { zhToolbar } from './zh/toolbar.ts'
import { zhDialogs } from './zh/dialogs.ts'

// 中文界面字典：MessageKey 的唯一来源；只 import 同目录 zh/* 纯数据分片（分片无任何 import）
export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData, ...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs } as const

export type MessageKey = keyof typeof zhCN
