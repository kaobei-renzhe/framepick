# Delta 规格 · workspace-ux（localize-settings-ai-pages）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-D · i18n 设置域二段）。大模型页（7 组件 + 2 hooks）与 AI 助手接入页（2 组件 + `agentConnection` + 1 hook）文案改由字典 `t()` 提供（**中文视觉一字不变**）；`copy.ts` 的 `LLM_*` / `AGENT_*` 两组迁出；`lib/llmHint.ts` 9 条双语；新增中文 / 英文设置页截图场景 `21-settings-llm` / `22-settings-agent`，`19-agent-write-confirm` 加入英文基线。

---

## ADDED Requirements

### Requirement: 大模型页与 AI 助手接入页 i18n 化（批次 6-D）

- **大模型页 7 组件**（全部 `const { t } = useI18n()`；DOM / 类名 / 交互不变；上限见 `i18n` 域 proposal §3.3）：
  - `LlmPanel.tsx`（61 → ≤75）：`purpose` / `serviceSection`（hint `keyEncrypted` / `keyEncryptionUnavailable`）/ `loadingConfig` ×2 / `enableLabel` / `mainSwitchDesc` / `mainSwitchTip` / `toggleOff` / `toggleOn` / `encryptionBlocked`；
  - `LlmModelsSection.tsx`（165 → ≤185）：`noModels` / 徽标 `badgeDefault` · `visionOk` · `visionUnavailable` · `localUnmetered` · `externalMetered` · `noKeyNeeded` · `keySaved` · `keyMissing` / 按钮 `testing` · `test`（`testTitle`）· `setDefault` · `edit` · `delete` · `addModel` / `modelNameEmpty` / `externalHttpsWarn` / `testResult`（`{ message, ms }`，`✓ ` 字面量保留）；
  - `LlmModelForm.tsx`（226 → ≤245）：`custom`（预设首项）、`vendorProtocol`（`{ vendor, protocol }`；`protocolOpenai`；`Anthropic` 字面量保留）、`presetLabel` / `displayNameLabel` · `displayNamePlaceholder` / `modelNameLabel` · `modelNamePlaceholder` / `baseUrlLabel` / `timeoutLabel` / `temperatureLabel` · `temperatureDesc` · `temperaturePlaceholder` / `maxTokensLabel` · `maxTokensDesc` · `maxTokensPlaceholder` / `visionCheck` / `jsonModeCheck` / `keySavedPlaceholder`（`{ hint }`）· `keyPastePlaceholder` / `save` · `clear` / `localNoKeyNote` ×2 / `keyAfterSaveNote` / `cancel` · `saveModel`；`API Key` 字面量保留；
  - `LlmCapabilitiesSection.tsx`（90 → ≤115）：`routeSection` / `routeNote` / `followDefault` / `routeOption`（`{ name, locality, suffix }`；`localityLocal` · `localityExternal`；`routeNoVision`）/ 能力标题 `t(CAPABILITY_TITLE_KEY[id])`、短描述 `t(CAPABILITY_SHORT_KEY[id])` / `maxItemsSuffix`（`{ n }`）/ `autoTagRouteTip` / `currentRoute`（`{ name, locality }`；`routeLocal` · `routeExternal`）+ `routeKeyMissing` / `visionBlocked`（`{ name }`）/ `routeAria`（`{ name }`）/ `capabilityOff` · `capabilityOn`；
  - `LlmAdvancedSection.tsx`（113 → ≤140）：`dataDestTitle` / `dataDest.local` · `.autoTag` · `.llm` / `dataOutLabel` + `dataOutBody` / `dataLocalLabel` + `dataLocalBody`（`{ note: t('settings.llm.chainLocalNote') }`）/ `quotaSection` / `softPerBatchLabel` · `softDailyLabel` · `hardDailyLabel` / `loadingUsage` ×2 / `quotaNote` / `cacheDetailTitle` / `cacheRow`（`{ title, entries, hits }`；`title` 取 `CAPABILITY_TITLE_KEY`，缺省回退 `row.capabilityId`）/ `cacheEmpty` / `loadingCache` / `cacheNote` / `chainNote` / `lastCall`（`{ status, ms }`；`callOk` · `callFailed`）；颜色 span（danger / accent）与结构不变；
  - `LlmUsageSummary.tsx`（64 → ≤78）：`usageSection` / `circuitOpen` / `usedToday` / `usedOf`（`{ used, hard }`）/ `usageProgress` / `resetUsage` / `loadingUsage`；
  - `LlmCacheSummary.tsx`（41 → ≤55）：`cacheSection` / `cacheSaved`（`{ n }`）/ `cacheLine`（`{ entries, hits }`）/ `clearing` / `clearCache` / `loadingCache`。
- **大模型 hooks**：`useLlmSettings.ts`（180 → ≤210）`const { t } = useI18n()`：`modelNameRequired` / `deleteModelTitle`（`{ name }`）+ `deleteModelBody`（`{ names }`；`usedBy` 用 `CAPABILITY_TITLE_KEY` 本地化、`join(t('settings.llm.listSeparator'))`）/ `modelUpdated` / `modelAdded` / `modelDeleted` / `defaultSet` / `keySavedMsg` / `keyClearedMsg`；**`'自定义'` vendor 数据兜底保留**；`useLlmUsage.ts`（58 → ≤70）：`cacheCleared`（`{ n }`）/ `cacheAlreadyEmpty` / `cacheClearFailed`。
- **AI 助手接入页**：`AgentPanel.tsx`（227 → ≤255）`const { t, locale } = useI18n()`；`CLIENTS` 4 项（`nameKey` / `textKey`，8 key）与 `WRITE_ITEMS` 6 项（`writeItem.*`）；`deriveAgentConnection(..., locale)`；`purpose` / `pageTitle` / `intro` / `readingStatus` / `loading` / `enableLabel` · `enableDesc` / `writeLabel` · `writeDesc` · `writeOffNotice` / `toggleEnableOff` · `toggleEnableOn` · `toggleWriteToReadonly` · `toggleWriteOn` / `boundary` / `clientsSection` / `snippetTitle` · `snippetNote` · `snippetGenerating` · `copied` · `copySnippet` · `loopbackNote` / 四个前缀 `oldKeyPrefix` · `localPrefix` · `portTokenPrefix` · `switchMachinePrefix` + `oldKeyNote` · `localNote` · `portTokenNote` · `switchMachineNote` / `errorCodesNote` / 错误码 tooltip `t(agentErrorKey(code))` / 写确认 Modal `writeConfirmTitle` · `writeConfirmBody` · `writeConfirmCancel` · `writeConfirmOk`；`AgentAuditSection.tsx`（88 → ≤105）：`recentSection` / `loading` / `emptyAudit` / `auditOk` · `auditFail` / `explainAgentError(entry.error, locale)` / `human ?? t('settings.agent.callFailed')` / `auditExport`。
- **`agentConnection.ts`**（49 → ≤75）：`AGENT_ERROR_KEYS` 8 项 + `agentErrorKey(code): MessageKey`；`deriveAgentConnection(enabled, library, audit, locale: Locale = getLocale())`；`explainAgentError(error, locale = getLocale())`；`findLastSuccess` / `formatClock` 不动。
- **`useAgentAccess.ts`**（115 → ≤140）：`const { t } = useI18n()`；`msgDisabled` / `msgEnabledWrite` / `msgEnabledReadonly` / `saveFailed`（`{ message }`）/ `notifyCopied` / `notifyCopyFailed`（`{ message }`）/ `auditExported`（`{ path, size, count }`）/ `auditExportFailed`（`{ message }`）。
- **`lib/llmHint.ts`**（16 → ≤32）：`llmHint(code, message, locale: Locale = getLocale())` → `llm.hint.*` 9 key，未知回退 `message`；`App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog` 0 diff。
- **`copy.ts`**（155 → ≤105）：只删 38 个 LLM / AGENT 导出；`AGENT_ERROR_CODES` + `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字不动。
- **`llmText.ts`**（新，≈22）：`CAPABILITY_TITLE_KEY` / `CAPABILITY_SHORT_KEY`（5 + 5）。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `AdviceDialog` / `StudyTab` / `SmartFilterDialog` / `SettingsDialog.tsx` / `settings/shared.tsx` / `LanguageSection.tsx` / `AppearancePanel.tsx` / `Semantic*` × 3 / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `useSemanticModels` / `useSemanticCategories` / `useAiScope` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings` / `useAppearanceSettings` / `shared/llm.ts` / `shared/skins.ts` / `shared/thumbs.ts` / `components/ui/*` / `src/main/**`。
- 字典 339 key 与命名见 `i18n` 域；切 `English` 后大模型页与 AI 助手接入页全部内容（含能力标题 / 短描述、状态行、模板消息）为英文，背景侧栏 / 顶栏 / 关于页仍中文（预期，6-E / 6-F）。

#### Scenario: 切换语言后大模型页与 AI 助手接入页

- **WHEN** 中文默认态打开设置 → 大模型 tab / AI 助手接入 tab
- **THEN** 两页文字、按钮、徽标、能力标题与短描述、状态行与切前逐字一致（中文 20 场景 0 差异 + 新增 21 / 22 首录中文基线）
- **WHEN** 设置为 `English` 后打开大模型 tab
- **THEN** `Model services` / `Enable AI features (local or custom models)` / `Feature routing`（5 行 `Photo quality score` · `Editing suggestions` · `Smart filter` · `Photo Q&A` · `AI tagging (custom model)` + 英文短描述 + `Follow default`）/ `Usage and limits`（`Used today` · `0 / 100 photos` · `Reset usage today`）/ `Result cache`（`Cached: 0 entries · 0 hits`）/ `Advanced settings`；无残留中文
- **WHEN** 设置为 `English` 后打开 AI 助手接入 tab
- **THEN** `Let AI assistants manage your library` / 英文 intro / `External connections are off` / `Allow external assistants to connect to Framepick` / `Allow organizing photo info` / `13 tools in total: …` / `Client setup` 4 项英文 / `Advanced settings`；写确认弹窗英文（`Allow AI assistants to organize photo info?` · 6 项英文 · `Turn on` / `Cancel`）

### Requirement: 新增截图场景 `21-settings-llm` / `22-settings-agent` 与 `19` 英文化（6-D）

- `SCENES` 末尾新增 `21-settings-llm`（大模型页顶部：关闭的 AI 总开关 + 空模型提示 + 5 条功能分配 + 用量与限额 + 结果缓存 + 折叠高级设置）与 `22-settings-agent`（AI 助手接入页顶部：标题 / 说明 / 连接状态行 `未开放外部连接` + 两开关关 + 边界 + 客户端入口 4 项 + 折叠 + 最近调用空态），均 `en: true`；`19-agent-write-confirm` 加 `en: true`。
- 流程：18 截图后插入 `[data-settings-tab="llm"]`（`scrollTop = 0`）→ 等 `DICT['settings.llm.enableLabel']` → `waitStableText` + `settle` → 截 21 → `[data-settings-tab="agent"]`（`scrollTop = 0`）→ 等 `DICT['settings.agent.pageTitle']` + `DICT['settings.agent.enableLabel']` → 截 22 → 19（删原「切 agent tab」步骤）；19 的中文定位全部改 `DICT[...]`（`toggleEnableOn` / `toggleEnableOff` / `toggleWriteOn` / `writeConfirmTitle` / `writeConfirmOk` / `writeConfirmCancel` / 6 个 `writeItem.*` / `writeConfirmBody` 整段）。
- 中文基线：`--update --scene 21-settings-llm` 与 `--update --scene 22-settings-agent` 分别生成 2 张新 PNG（`manifest.json` 22 条）；**旧 20 张 PNG（含 19）0 diff**；`check:screenshots` **22 场景 0 差异**。
- 英文基线：`update:screenshots:en` → 6 场景（01 / 05 / 08 / 19 / 21 / 22）+ `manifest.json` 6 条。

### Requirement: 设置 AI 页 i18n 迁移 UI 约束（硬约束 31）

31. 大模型与 AI 助手接入页 i18n 迁移（批次 6-D）：只换文案来源（`t()`）不改 DOM 结构 / 类名 / 交互；行数上限 `LlmPanel` ≤75 / `LlmModelsSection` ≤185 / `LlmModelForm` ≤245 / `LlmCapabilitiesSection` ≤115 / `LlmAdvancedSection` ≤140 / `LlmUsageSummary` ≤78 / `LlmCacheSummary` ≤55 / `AgentPanel` ≤255 / `AgentAuditSection` ≤105 / `agentConnection.ts` ≤75 / `useLlmSettings` ≤210 / `useLlmUsage` ≤70 / `useAgentAccess` ≤140 / `lib/llmHint.ts` ≤32 / `copy.ts` ≤105 / `llmText.ts` ≤30；能力标题用 `llmText.ts` 映射（不改 `src/main/**`）；`deriveAgentConnection` / `explainAgentError` / `llmHint` 的 `locale` 默认 `getLocale()`（调用点 0 diff）；`agentErrorKey` 唯一错误码映射；`copy.ts` 只删 38 个 LLM / AGENT 导出；`shared/llm.ts`（预设数据 / 品牌名）0 diff；`useLlmSettings` 的 `'自定义'` vendor 数据兜底保留；`settingsCopy.test.ts` 改写后中文行 ≤45；未迁三页 + hooks + `App.tsx` + `SettingsDialog` + `ui/*` + `src/main/**` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 08 / 19 / 21 / 22）；旧中文 20 张 PNG 0 diff；`check:i18n` 基线只降（约 267 文件 / 约 4,415 行）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 22 场景 / 英文 6 场景）

- 中文基线：`tests/visual/baseline/` **22 场景**（新增 `21-settings-llm.png`、`22-settings-agent.png`；01–20 不变）；`manifest.json` 22 条。
- 英文基线：`tests/visual/baseline-en/` **6 场景**（`01-welcome` / `05-settings` / `08-onboarding-steps` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent`）+ `manifest.json` 6 条（`locale: "en-US"`）。
- 脚本跨语言定位：19 的中文文本全部改 `DICT[...]`（`settings.agent.toggleEnableOn` / `toggleEnableOff` / `toggleWriteOn` / `writeConfirmTitle` / `writeConfirmOk` / `writeConfirmCancel` / `writeItem.*` / `writeConfirmBody`）；21 / 22 等待文本取 `DICT['settings.llm.enableLabel']` / `DICT['settings.agent.pageTitle']` / `DICT['settings.agent.enableLabel']`。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 大模型页 7 组件 + 2 hooks / AI 助手接入页 2 组件 + `agentConnection` + `useAgentAccess` / `lib/llmHint.ts` 全部文案 `t()`（0 裸中文，`useLlmSettings` 剩 `'自定义'` 1 行）；`llmText.ts` 两映射表；`copy.ts` 仅删 38 个导出；`settingsCopy.test.ts` 改写后全过且中文行 ≤45。
- [ ] `llmHint.test.ts` 2 用例、`agentConnection.test.ts` +1 全过；`i18n.test.ts` 339。
- [ ] 中文 22 场景：新增 21 / 22 各单场景生成，旧 20 张 PNG 0 diff；`check:screenshots` 22 场景 0 差异。
- [ ] 英文 6 场景：`baseline-en/` 01 / 05 / 08 / 19 / 21 / 22 + manifest 6 条；人工复核 19 / 21 / 22（英文能力标题 / 无残留中文 / 无溢出）；`check:screenshots:en` 6 场景 0 差异。
- [ ] `typecheck` / `test`（98 文件 ≥722）/ 守卫 / `check:i18n`（339/339、基线只降）/ `build` 全绿。
