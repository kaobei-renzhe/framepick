import type { MessageKey } from './zh-CN'
import { enCommon } from './en/common.ts'
import { enSettingsAi } from './en/settings-ai.ts'
import { enSettingsData } from './en/settings-data.ts'

// Record<MessageKey, string> 让缺 key / 多 key / 拼错 key 在 typecheck 直接报错
export const enUS: Record<MessageKey, string> = {
  ...enCommon,
  ...enSettingsAi,
  ...enSettingsData
}
