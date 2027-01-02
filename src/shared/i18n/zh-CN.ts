import { zhCommon } from './zh/common.ts'
import { zhSettingsAi } from './zh/settings-ai.ts'
import { zhSettingsData } from './zh/settings-data.ts'

// 中文界面字典：MessageKey 的唯一来源；只 import 同目录 zh/* 纯数据分片（分片无任何 import）
export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData } as const

export type MessageKey = keyof typeof zhCN
