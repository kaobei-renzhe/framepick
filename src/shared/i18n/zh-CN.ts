import { zhCommon } from './zh/common.ts'
import { zhSettingsAi } from './zh/settings-ai.ts'
import { zhSettingsData } from './zh/settings-data.ts'
import { zhShell } from './zh/shell.ts'
import { zhSidebar } from './zh/sidebar.ts'
import { zhToolbar } from './zh/toolbar.ts'
import { zhDialogs } from './zh/dialogs.ts'
import { zhFlowProjects } from './zh/flow-projects.ts'
import { zhFlowDelivery } from './zh/flow-delivery.ts'
import { zhFlowPickbook } from './zh/flow-pickbook.ts'
import { zhFlowCrash } from './zh/flow-crash.ts'
import { zhFlowAgent } from './zh/flow-agent.ts'
import { zhFlowCull } from './zh/flow-cull.ts'
import { zhFlowImport } from './zh/flow-import.ts'
import { zhFlowPick } from './zh/flow-pick.ts'
import { zhFlowExport } from './zh/flow-export.ts'

// 中文界面字典：MessageKey 的唯一来源；只 import 同目录 zh/* 纯数据分片（分片无任何 import）
export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData, ...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs, ...zhFlowProjects, ...zhFlowDelivery, ...zhFlowPickbook, ...zhFlowCrash, ...zhFlowAgent, ...zhFlowCull, ...zhFlowImport, ...zhFlowPick, ...zhFlowExport } as const

export type MessageKey = keyof typeof zhCN
