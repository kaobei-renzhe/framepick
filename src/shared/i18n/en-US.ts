import type { MessageKey } from './zh-CN'
import { enCommon } from './en/common.ts'
import { enSettingsAi } from './en/settings-ai.ts'
import { enSettingsData } from './en/settings-data.ts'
import { enShell } from './en/shell.ts'
import { enSidebar } from './en/sidebar.ts'
import { enToolbar } from './en/toolbar.ts'
import { enDialogs } from './en/dialogs.ts'
import { enFlowProjects } from './en/flow-projects.ts'
import { enFlowDelivery } from './en/flow-delivery.ts'
import { enFlowPickbook } from './en/flow-pickbook.ts'
import { enFlowCrash } from './en/flow-crash.ts'
import { enFlowAgent } from './en/flow-agent.ts'
import { enFlowCull } from './en/flow-cull.ts'
import { enFlowImport } from './en/flow-import.ts'
import { enFlowPick } from './en/flow-pick.ts'
import { enFlowExport } from './en/flow-export.ts'

// Record<MessageKey, string> 让缺 key / 多 key / 拼错 key 在 typecheck 直接报错
export const enUS: Record<MessageKey, string> = {
  ...enCommon,
  ...enSettingsAi,
  ...enSettingsData,
  ...enShell,
  ...enSidebar,
  ...enToolbar,
  ...enDialogs,
  ...enFlowProjects,
  ...enFlowDelivery,
  ...enFlowPickbook,
  ...enFlowCrash,
  ...enFlowAgent,
  ...enFlowCull,
  ...enFlowImport,
  ...enFlowPick,
  ...enFlowExport
}
