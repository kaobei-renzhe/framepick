# Change 提案 · localize-settings-ai-pages（批次 6-D · i18n 设置域二段：大模型页 + AI 助手接入页 + 能力标题 / 错误提示 / `llmHint` + 设置页新增 2 个截图场景）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P1 设置域第二段。6-C 已把「设置壳 + 外观页」迁完并立下设置域范式（`settings.<页>.<camelCase>`、`copy.ts` 按组迁出、数据表 `…Key: MessageKey`、设置页稳定钩子 `data-settings-tab` / `#settings-close`）。本篇沿用同一范式迁**大模型页**与 **AI 助手接入页**（含 7 个 `Llm*` 子组件、`AgentPanel` / `AgentAuditSection`、3 个 hooks、`agentConnection.ts`、`lib/llmHint.ts`、`copy.ts` 的 `LLM_*` / `AGENT_*` 两组），并给设置页补 2 个中文 / 英文截图场景（`21-settings-llm` / `22-settings-agent`）。
> **批次 6 拆法（现行 8 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ 6-B `localize-welcome-onboarding` ✅（`c6be410`）→ 6-C `localize-settings-shell-appearance` ✅（`22ecf03`）→ **6-D `localize-settings-ai-pages`（本篇）** → 6-E `localize-settings-data-pages`（语义搜图 + 存储位置 + 关于：`settings.semantic.*` / `settings.storage.*` / `settings.about.*`、`SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 组、`metricsView.ts`、三页组件与 hooks、`THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'`）→ 6-F `localize-shell-chrome` → 6-G `localize-main-flows` → 6-H `localize-content-data` → 6-I `i18n-acceptance`。**批次 6 全部完成（6-I）前不发版。**
> 基线：`feat/pc-local` @ 6-C 归档后 HEAD（**`22ecf03`**）；工作区干净；测试 **97 文件 / 719 用例**；中文截图 **20 场景** + 英文基线 **3 场景**（01 / 05 / 08）；`check:i18n` 基线 **281 文件 / 4,611 行**、字典 **124 key**（`zh-CN.ts` 128 / `en-US.ts` 139 非空）；快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **设置域的大头在 AI 两页**：大模型页（7 个组件 + 2 个 hooks + `llmHint`）与 AI 助手接入页（2 个组件 + `agentConnection` + 1 个 hook）是设置里交互最密、文案最多的两页；`copy.ts` 剩下的 102 行中文里这两组占 **57 行**（LLM 21 + AGENT 36）。迁完这两页，设置域只剩 6-E 的「语义搜图 / 存储位置 / 关于」。
- **能力标题与错误提示必须成对处理**：`llm.capabilities[].title` 来自主进程（中文：「照片质量评分 / 后期优化建议 / 智能筛选 / 读片对话 / AI 分类（自定义模型）」）——渲染层要按 `capability.id` 映射字典 key（新增 `settings/llmText.ts` 两个映射表），否则英文界面里能力行标题会残留中文；`llmHint.ts` 9 条错误提示、`agentConnection.ts` 的状态行 / 8 条错误码人话、`useLlmSettings` / `useLlmUsage` / `useAgentAccess` 的运行时消息都要走 `t()` / `translate(locale, key)`。
- **设置页需要新增视觉证据**：目前 05 只覆盖外观 tab；本篇新增 `21-settings-llm`（大模型页顶部）与 `22-settings-agent`（AI 助手接入页顶部）两个场景，并把既有 `19-agent-write-confirm`（写权限二次确认弹窗）纳入英文基线——中文 20 → **22 场景**、英文 3 → **6 场景**（01 / 05 / 08 / 19 / 21 / 22）。
- **中文一个字都不能变**：zh 字典值逐字复制现有字面量 / `copy.ts` 常量 / 主进程能力标题 → 中文 20 场景（含新增 21 / 22 首录）与 19 中文 PNG 0 差异。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（128 → ≈343 非空）+ `en-US.ts`（139 → ≈354） | 新增 **215 个 key**（总 **339**）：`llm.hint.*`（9）、`settings.llm.*`（131 = 能力标题/短描述 10 + 7 组件 105 + 2 hooks 13 + 错误消息 3）、`settings.agent.*`（75 = copy 组 42 + agentConnection 5 + AgentPanel 19 + AgentAuditSection 3 + useAgentAccess 6）——全文见 §3.1 表；**zh 值与现有字面量 / `copy.ts` 常量逐字一致** |
| **新增** `src/renderer/src/components/settings/llmText.ts`（≈22 非空） | `CAPABILITY_TITLE_KEY: Record<LlmCapabilityId, MessageKey>`（5 个 `settings.llm.capability.{quality,advice,smartFilter,socratic,autoTag}.title`）与 `CAPABILITY_SHORT_KEY`（同 id 的 `.short`）；供 `LlmCapabilitiesSection`（标题 / 短描述）、`LlmAdvancedSection`（缓存明细行标题）、`useLlmSettings`（删模型确认里的「正在使用它的功能」）使用 |
| `src/renderer/src/components/settings/LlmPanel.tsx`（61 → ≤75 非空） | `useI18n()`；`PanelIntro` → `settings.llm.purpose`；Section 标题 `serviceSection`、hint `keyEncrypted` / `keyEncryptionUnavailable`；`读取配置中…` → `loadingConfig`（两处）；`SwitchRow` label `enableLabel`、description `mainSwitchDesc`、toggleTitle `toggleOff` / `toggleOn`；`encryptionBlocked` 红提示；`Card title={t('settings.llm.mainSwitchTip')}` |
| `LlmModelsSection.tsx`（165 → ≤185） | `useI18n()`；空态 `noModels`；徽标 `badgeDefault` / `visionOk` / `visionUnavailable` / `localUnmetered` / `externalMetered` / `noKeyNeeded` / `keySaved` / `keyMissing`；按钮 `testing` / `test`（`title=testTitle`）/ `setDefault` / `edit` / `delete` / `addModel`；`modelNameEmpty`；`externalHttpsWarn`；测试结果 `t('settings.llm.testResult', { message: test.message, ms: test.latencyMs })`（`✓ ` 字面量保留） |
| `LlmModelForm.tsx`（226 → ≤245） | `useI18n()`；`PRESET_OPTIONS` 首项 `自定义` → `t('settings.llm.custom')`；厂商 / 协议行 → `t('settings.llm.vendorProtocol', { vendor: form.vendor \|\| t('settings.llm.custom'), protocol: form.provider === 'anthropic' ? 'Anthropic' : t('settings.llm.protocolOpenai') })`；字段 label / placeholder（`presetLabel` / `displayNameLabel` / `displayNamePlaceholder` / `modelNameLabel` / `modelNamePlaceholder` / `baseUrlLabel` / `timeoutLabel` / `temperature*` / `maxTokens*` / `visionCheck` / `jsonModeCheck`）；API Key 区（`API Key` 保留字面量）placeholder `keySavedPlaceholder`（`{ hint }`）/ `keyPastePlaceholder`；按钮 `save` / `clear` / `cancel` / `saveModel`；三处 Note `localNoKeyNote`（两处同 key）/ `keyAfterSaveNote` |
| `LlmCapabilitiesSection.tsx`（90 → ≤115） | `useI18n()`；Section `routeSection`；Note `routeNote`；`routeOptions`：首项 `跟随默认` → `t('settings.llm.followDefault')`，模型项 → `t('settings.llm.routeOption', { name: model.name, locality: model.locality === 'local' ? t('settings.llm.localityLocal') : t('settings.llm.localityExternal'), suffix: model.vision ? '' : t('settings.llm.routeNoVision') })`；能力标题 `t(CAPABILITY_TITLE_KEY[capability.id])`、短描述 `t(CAPABILITY_SHORT_KEY[capability.id])`；`maxItems` 后缀 `t('settings.llm.maxItemsSuffix', { n: capability.maxItems })`；`autoTagRouteTip` title；状态行 `t('settings.llm.currentRoute', { name: capability.modelName, locality: capability.modelLocality === 'local' ? t('settings.llm.routeLocal') : t('settings.llm.routeExternal') })` + `!keyReady ? t('settings.llm.routeKeyMissing') : ''`；`visionBlocked`（`{ name }`）；`aria-label={t('settings.llm.routeAria', { name: title })}`；开关 title `capabilityOff` / `capabilityOn` |
| `LlmAdvancedSection.tsx`（113 → ≤140） | `useI18n()`；标题 `dataDestTitle` / `quotaSection` / `cacheDetailTitle`；3 条数据去向 `dataDest.local` / `dataDest.autoTag` / `dataDest.llm`；会外发 / 只在本机两段（`dataOutLabel` span + `dataOutBody`、`dataLocalLabel` span + `t('settings.llm.dataLocalBody', { note: t('settings.llm.chainLocalNote') })`）；3 个 Field label + aria-label（`softPerBatchLabel` / `softDailyLabel` / `hardDailyLabel`）；`loadingUsage`（两处）；`quotaNote`；缓存行 `t('settings.llm.cacheRow', { title: cap ? t(CAPABILITY_TITLE_KEY[cap.id]) : row.capabilityId, entries: row.entries, hits: row.hits })`；`cacheEmpty` / `loadingCache` / `cacheNote`；`chainNote`；`lastCall`（`{ status: ok ? t('settings.llm.callOk') : t('settings.llm.callFailed'), ms: latencyMs }`） |
| `LlmUsageSummary.tsx`（64 → ≤78） | `useI18n()`；`usageSection`；hint `circuitOpen`；`usedToday`；`usedOf`（`{ used, hard }`）；Progress label `usageProgress`；按钮 `resetUsage`；`loadingUsage` |
| `LlmCacheSummary.tsx`（41 → ≤55） | `useI18n()`；`cacheSection`；hint `cacheSaved`（`{ n }`）；`cacheLine`（`{ entries, hits }`）；`clearing` / `clearCache`；`loadingCache` |
| `AgentPanel.tsx`（227 → ≤255） | `useI18n()`；`PanelIntro` → `purpose`；`pageTitle` / `intro`（来自原 `AGENT_PAGE_TITLE` / `AGENT_INTRO`）；`readingStatus` / `loading`；状态行 `connection.text`（由 `deriveAgentConnection(..., locale)` 给出）；`enableLabel` / `enableDesc` / `writeLabel` / `writeDesc` / `writeOffNotice`；toggleTitle `toggleEnableOff` / `toggleEnableOn` / `toggleWriteToReadonly` / `toggleWriteOn`；`boundary`；`clientsSection`；客户端入口改 `CLIENTS: ReadonlyArray<{ nameKey: MessageKey; textKey: MessageKey }>`（8 个 key，替代 `AGENT_CLIENTS`）；折叠内 `snippetTitle` / `snippetNote` / `snippetGenerating` / `copied` / `copySnippet` / `loopbackNote` / 四个前缀 `oldKeyPrefix` / `localPrefix` / `portTokenPrefix` / `switchMachinePrefix` + `oldKeyNote` / `localNote` / `portTokenNote` / `switchMachineNote`；`errorCodesNote`；错误码 tooltip `t(agentErrorKey(code))`；写确认 Modal 的 `writeConfirmTitle` / `writeConfirmBody` / `writeConfirmCancel` / `writeConfirmOk`；6 项写能力改 `WRITE_ITEMS: readonly MessageKey[]`（`writeItem.tags/rating/flag/folder/note/smartFolder`）；`emptyAudit` 传给 `AgentAuditSection` |
| `AgentAuditSection.tsx`（88 → ≤105） | `useI18n()`（取 `{ t, locale }`）；Section `recentSection`；`loading`；空态 `t('settings.agent.emptyAudit')`（原 `AGENT_EMPTY_AUDIT`）；状态 `auditOk` / `auditFail`；`explainAgentError(entry.error, locale)`；tooltip 的 `'调用失败'` → `t('settings.agent.callFailed')`；按钮 `t('settings.agent.auditExport')` |
| `agentConnection.ts`（49 → ≤75） | `import { translate, type Locale, type MessageKey } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`deriveAgentConnection(enabled, library, audit, locale: Locale = getLocale())` 内部 `translate(locale, 'settings.agent.connDisabled' / 'connNoLibrary' / 'connReadyIdle' / 'connReadyLast'({ time, tool }))`（zh 与旧文案逐字一致）；`explainAgentError(error, locale = getLocale())` 用 `AGENT_ERROR_KEYS` 映射 `settings.agent.error.*`、未知回退 `settings.agent.callFailed`；**导出 `agentErrorKey(code: string): MessageKey`**（`AGENT_ERROR_KEYS[code] ?? 'settings.agent.callFailed'`）供 AgentPanel tooltip 用；`findLastSuccess` / `formatClock` 不动 |
| `useLlmSettings.ts`（180 → ≤210） | `const { t } = useI18n()`（hook 内）；消息改 `t()`：`modelNameRequired`、confirm 标题 `deleteModelTitle`（`{ name }`）+ 正文 `deleteModelBody`（`{ names }`，`names = usedBy.map(id/title).join(t('settings.llm.listSeparator'))`，`usedBy` 用 `CAPABILITY_TITLE_KEY` 本地化）、`modelUpdated` / `modelAdded` / `modelDeleted` / `defaultSet` / `keySavedMsg` / `keyClearedMsg`；**`vendor: llmForm.vendor.trim() \|\| '自定义'` 保留中文兜底（存入数据的默认厂商名，不随界面语言变）→ 本文件基线剩这 1 行** |
| `useLlmUsage.ts`（58 → ≤70） | `const { t } = useI18n()`；`cacheCleared`（`{ n }`）/ `cacheAlreadyEmpty` / `cacheClearFailed` |
| `useAgentAccess.ts`（115 → ≤140） | `const { t } = useI18n()`；`msgDisabled` / `msgEnabledWrite` / `msgEnabledReadonly` / `saveFailed`（`{ message }`）/ `notifyCopied` / `notifyCopyFailed`（`{ message }`）；`AGENT_AUDIT_EXPORTED` / `AGENT_AUDIT_EXPORT_FAILED` 改 `t('settings.agent.auditExported', { path, size, count })` / `t('settings.agent.auditExportFailed', { message })` |
| `src/renderer/src/lib/llmHint.ts`（16 → ≤32） | `import { translate, type Locale, type MessageKey } from '@shared/i18n'` + `import { getLocale } from './i18n'`；`HINTS` → `HINT_KEYS: Partial<Record<LlmErrorCode, MessageKey>>`（9 个 `llm.hint.*`）；`llmHint(code: LlmErrorCode, message: string, locale: Locale = getLocale()): string` → `translate(locale, HINT_KEYS[code])` 或回退 `message`（**4 个调用点 `App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog` 0 diff**） |
| `src/renderer/src/components/settings/copy.ts`（155 → ≤105） | 删 **38 个导出**：LLM 组 15 个（`LLM_MAIN_SWITCH_DESC` … `LLM_CHAIN_LOCAL_NOTE`，含 `LLM_CAPABILITY_SHORT` / `LLM_DATA_DESTINATIONS`）与 AGENT 组 23 个（`AGENT_PAGE_TITLE` … `AGENT_ERROR_LABELS`，含 `AGENT_CLIENTS` / `AGENT_WRITE_CONFIRM_LIST` / `AGENT_AUDIT_EXPORTED` / `AGENT_AUDIT_EXPORT_FAILED`）；**保留 `AGENT_ERROR_CODES`（8 个 code 字符串，非文案）与 `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 组（逐字不动）** |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数量断言 124 → **339** |
| `settingsCopy.test.ts`（83 非空 / 45 中文行） | 改写 LLM / AGENT 断言：`import { translate } from '@shared/i18n'`，`copy.LLM_*` / `copy.AGENT_*` 换 `translate('zh-CN', 'key')`；能力 5 条 short 改 `for (const id of LLM_CAPABILITY_IDS) translate('zh-CN', CAPABILITY_SHORT_KEY[id])`；`AGENT_CLIENTS` 名称 / `AGENT_WRITE_CONFIRM_LIST` 6 项改 key 数组映射；`AGENT_ERROR_LABELS` 改 `agentErrorKey(code)` + `translate`；`copy.SEMANTIC_*` / `copy.ABOUT_*` 断言不动（6-E）；**改写后中文行 ≤ 45（不得上涨）** |
| `agentConnection.test.ts`（71 非空 / 17 中文行） | 既有用例 **0 改动**（默认 locale = `getLocale()` = `'zh-CN'`，断言不变）；**+1 用例**（英文用例名、无裸中文）：`deriveAgentConnection(false, null, null, 'en-US').text` / `deriveAgentConnection(true, '/tmp/lib', null, 'en-US').text` / `explainAgentError('forbidden: write disabled', 'en-US')` 为英文文案 |
| **新增** `src/renderer/src/lib/llmHint.test.ts`（2 用例、英文用例名、无裸中文） | `llmHint('auth', 'raw', 'zh-CN')` / `('en-US')` 取字典提示且不相等；未知 code 回退原始 `message`；`cancelled` 双语各一条（或 2 用例覆盖 9 code 循环） |
| `scripts/check-screenshots.mjs`（1617 → ≤1700 非空） | `SCENES` 末尾新增 `21-settings-llm`、`22-settings-agent`（均 `en: true`），`19-agent-write-confirm` 加 `en: true`；18 截图后（切 tab 前）插入 21 / 22 流程：切 `[data-settings-tab="llm"]`（`scrollTop = 0`）→ 等 `DICT['settings.llm.enableLabel']` → `waitStableText` + `settle` → 截 21 → 切 `[data-settings-tab="agent"]`（`scrollTop = 0`）→ 等 `DICT['settings.agent.pageTitle']` 与 `DICT['settings.agent.enableLabel']` → 截 22 → 进入 19（原「切 agent tab」步骤删除，其余保留）；**19 步骤中的所有中文文本定位改 `DICT[...]`**：`toggleEnableOn` / `toggleEnableOff` / `toggleWriteOn` / `writeConfirmTitle` / `writeConfirmOk` / `writeConfirmCancel` / 6 个 `writeItem.*` / `writeConfirmBody`（子串断言改整段 `DICT['settings.agent.writeConfirmBody']` 或其中英文片段）；`DICT` 已存在（6-B） |
| `tests/visual/baseline/` | 新增 `21-settings-llm.png`、`22-settings-agent.png`（`--update --scene 21-settings-llm` / `--scene 22-settings-agent` 分别生成，**不重录其它 20 张**）；`manifest.json` 变 **22 场景**（20 张旧 PNG 0 diff；19 PNG 0 diff） |
| `tests/visual/baseline-en/` | `npm run update:screenshots:en` 生成 **6 场景**：`01-welcome` / `05-settings` / `08-onboarding-steps` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent`（`manifest.json` 6 条，`locale: "en-US"`；01 / 05 / 08 重录后应与 6-C 基线 0 差异或字节相同） |
| `scripts/i18n-baseline.json` | `--update` 下调（只降）：移出 13 个文件（`LlmAdvancedSection` 17 / `LlmCacheSummary` 5 / `LlmCapabilitiesSection` 13 / `LlmModelForm` 24 / `LlmModelsSection` 13 / `LlmPanel` 9 / `LlmUsageSummary` 7 / `AgentPanel` 17 / `AgentAuditSection` 4 / `agentConnection.ts` 5 / `useLlmUsage` 2 / `useAgentAccess` 6 / `lib/llmHint.ts` 9），`useLlmSettings.ts` 9 → 1（−8），`settings/copy.ts` 102 → ≈45（−57），`settingsCopy.test.ts` 45 → ≤45，`agentConnection.test.ts` 17 → 17（新增用例无中文行）→ 预期 **约 267 文件 / 约 4,415 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁移**其余三页：`SemanticPanel` / `SemanticCategoriesSection` / `SemanticScopeSection` / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `useSemanticModels` / `useSemanticCategories` / `useAiScope` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings` / `useAppearanceSettings` / `copy.ts` 的 `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 组 + `AGENT_ERROR_CODES`；`LanguageSection.tsx` / `AppearancePanel.tsx` / `settings/shared.tsx` / `SettingsDialog.tsx` / `skins.ts` / `thumbs.ts` 0 diff。
- **不迁 `shared/llm.ts`（0 diff）**：`LLM_MODEL_PRESETS` 的 `label` / `vendor`（`通义千问` / `智谱 GLM` / `Ollama（本地）` 等）属**数据与品牌名**（添加模型时 `name` / `vendor` 直接取自预设并落盘），保留原样到 P3 内容数据阶段再议；`isLocalBaseUrl` / 类型 / `LLM_CAPABILITY_IDS` 等不动。
- **不改** `App.tsx`（2431）/ `AdviceDialog` / `StudyTab` / `SmartFilterDialog`（`llmHint` 默认 `getLocale()`，调用点不改）/ `src/main/**`（主进程能力 `title` 仍中文，渲染层按 id 映射字典）/ `components/ui/*`（`SwitchRow` / `Modal` / `Select` 不改）；不新增 IPC / 不改 config / `lunaris:*` 键。
- 中文基线 20 张旧 PNG 0 diff（含 19）；**不**重录 01–20 中文基线；英文基线 01 / 05 / 08 重录后应与 6-C 一致（如字节不同但 0 差异可接受，以 check 结果为准）。
- 不改 `i18n-baseline.json` 规则 / 白名单；不新增依赖（`package*.json` 无 diff）；不改 `CURRENT_SCHEMA`（12）/ `productName` / appId / `build.yml` / `build-mac.yml` / README。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典新增 215 个 key（总 339）

> `zh-CN` 列**必须与现有源码字面量 / `copy.ts` 常量 / 主进程能力标题逐字一致**（`…`、`：`、`「」`、`·`、`——`、`「」`、全角括号都不能差；emoji 用原字符 `☁️` / `🖥`）→ 中文 20 场景 0 差异。en 列无 CJK、**无撇号**；占位符 `{name}` / `{n}` / `{path}` / `{size}` / `{count}` / `{message}` / `{hint}` / `{vendor}` / `{protocol}` / `{entry}`（见各表）zh / en 一致。

**A. `llm.hint.*`（9，`lib/llmHint.ts`）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `llm.hint.not_configured` | `还没启用大模型或没填 API Key，去「设置 → 大模型」配一下` | `No model is enabled or no API key is set. Configure one in Settings → AI models.` |
| `llm.hint.auth` | `API Key 无效或没有权限，去设置里换一把` | `The API key is invalid or lacks permission. Replace it in Settings.` |
| `llm.hint.rate_limit` | `服务商限流了，等一会儿再试` | `The provider is rate-limiting requests. Try again in a moment.` |
| `llm.hint.timeout` | `这次等太久了，可以调大超时或换个小一点的模型` | `This took too long. Increase the timeout or pick a smaller model.` |
| `llm.hint.network` | `网络不通，检查代理或接口地址` | `Network unreachable. Check the proxy or the endpoint URL.` |
| `llm.hint.bad_request` | `请求被服务商拒绝了，可能是这个模型不支持看图` | `The provider rejected the request. This model may not support vision.` |
| `llm.hint.bad_response` | `模型返回的内容格式不对，再试一次通常就好` | `The model returned malformed content. Trying again usually works.` |
| `llm.hint.cancelled` | `这次调用被取消了` | `This call was cancelled.` |
| `llm.hint.quota_exceeded` | `今日 AI 额度已用完，明天自动恢复；也可在「设置 → 大模型 → 用量与限额」调高上限` | `The AI quota for today is used up and resets tomorrow. You can also raise the limit in Settings → AI models → Usage and limits.` |

**B. 能力标题与短描述（10，`llmText.ts` 映射）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.capability.quality.title` | `照片质量评分` | `Photo quality score` |
| `settings.llm.capability.advice.title` | `后期优化建议` | `Editing suggestions` |
| `settings.llm.capability.smartFilter.title` | `智能筛选` | `Smart filter` |
| `settings.llm.capability.socratic.title` | `读片对话` | `Photo Q&A` |
| `settings.llm.capability.autoTag.title` | `AI 分类（自定义模型）` | `AI tagging (custom model)` |
| `settings.llm.capability.quality.short` | `给构图、曝光、色彩、清晰度打分并写一句总评。` | `Scores composition, exposure, color and sharpness, with a one-line overall comment.` |
| `settings.llm.capability.advice.short` | `针对一张照片给出修图方向、参数调整和风格参考。` | `Suggests editing directions, parameter tweaks and style references for a photo.` |
| `settings.llm.capability.smartFilter.short` | `用一句话描述想挑什么图，AI 从一批里选出来并说明理由。` | `Describe what you want in one sentence; AI picks matching photos from a batch and explains why.` |
| `settings.llm.capability.socratic.short` | `对着照片提问，AI 先反问引导，最多两轮再讲解。` | `Ask about a photo; AI leads with counter-questions for up to two rounds, then explains.` |
| `settings.llm.capability.autoTag.short` | `让当前模型判断照片属于哪个类目；默认分类仍走本机零样本。` | `Lets the current model assign a category; default tagging still uses local zero-shot.` |

**C. `LlmPanel`（11）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.purpose` | `给拾帧内部的 AI 能力配置模型服务；默认关闭，只有你点 AI 按钮才会调用。` | `Configure model services for built-in AI. Off by default; only used when you click an AI button.` |
| `settings.llm.serviceSection` | `模型服务` | `Model services` |
| `settings.llm.keyEncrypted` | `密钥由系统加密保存` | `Keys are encrypted by the system` |
| `settings.llm.keyEncryptionUnavailable` | `系统加密不可用` | `System encryption unavailable` |
| `settings.llm.loadingConfig` | `读取配置中…` | `Loading configuration…` |
| `settings.llm.enableLabel` | `启用 AI 能力（本机或自定义模型）` | `Enable AI features (local or custom models)` |
| `settings.llm.mainSwitchDesc` | `默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。` | `Off by default. When off, no AI buttons appear in the library and nothing connects to the network; when on, calls happen only when you click an AI button.` |
| `settings.llm.mainSwitchTip` | `本机模型不联网，外部模型才会发送图片。` | `Local models stay offline; only external models send photos.` |
| `settings.llm.toggleOff` | `关闭大模型能力` | `Turn off AI features` |
| `settings.llm.toggleOn` | `开启大模型能力` | `Turn on AI features` |
| `settings.llm.encryptionBlocked` | `系统加密不可用，已拒绝保存明文密钥；请先在系统里启用凭据保护。` | `System encryption is unavailable, so plaintext keys were refused. Enable credential protection in your system first.` |

**D. `LlmModelsSection`（19）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.noModels` | `还没有模型，点下面的「添加模型」加一个。` | `No models yet. Click "Add model" below to add one.` |
| `settings.llm.badgeDefault` | `默认` | `Default` |
| `settings.llm.visionOk` | `视觉 ✓` | `Vision ✓` |
| `settings.llm.visionUnavailable` | `视觉不可用` | `No vision` |
| `settings.llm.localUnmetered` | `本机 · 不计额度` | `Local · unmetered` |
| `settings.llm.externalMetered` | `外部 · 计入额度` | `External · metered` |
| `settings.llm.noKeyNeeded` | `无需 Key` | `No key needed` |
| `settings.llm.keySaved` | `已存 Key` | `Key saved` |
| `settings.llm.keyMissing` | `未存 Key` | `No key` |
| `settings.llm.testing` | `测试中…` | `Testing…` |
| `settings.llm.test` | `测试` | `Test` |
| `settings.llm.testTitle` | `先测文本，再发一张 32×32 照片确认能不能看图` | `Tests text first, then sends a 32×32 photo to check vision` |
| `settings.llm.setDefault` | `设为默认` | `Set as default` |
| `settings.llm.edit` | `编辑` | `Edit` |
| `settings.llm.delete` | `删除` | `Delete` |
| `settings.llm.modelNameEmpty` | `未填模型名` | `No model name` |
| `settings.llm.externalHttpsWarn` | `外部模型必须使用 https；http 只允许本机回环地址。` | `External models must use https; http is allowed only for local loopback addresses.` |
| `settings.llm.testResult` | `{message}（{ms} ms）` | `{message} ({ms} ms)` |
| `settings.llm.addModel` | `+ 添加模型` | `+ Add model` |

**E. `LlmModelForm`（26）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.custom` | `自定义` | `Custom` |
| `settings.llm.vendorProtocol` | `厂商：{vendor} · 协议：{protocol}` | `Vendor: {vendor} · Protocol: {protocol}` |
| `settings.llm.protocolOpenai` | `OpenAI 兼容` | `OpenAI-compatible` |
| `settings.llm.presetLabel` | `厂商预设` | `Vendor preset` |
| `settings.llm.displayNameLabel` | `显示名称` | `Display name` |
| `settings.llm.displayNamePlaceholder` | `例如 DeepSeek V3` | `e.g. DeepSeek V3` |
| `settings.llm.modelNameLabel` | `模型名` | `Model name` |
| `settings.llm.modelNamePlaceholder` | `例如 gpt-4o-mini / qwen-vl-max` | `e.g. gpt-4o-mini / qwen-vl-max` |
| `settings.llm.baseUrlLabel` | `接口地址` | `Endpoint URL` |
| `settings.llm.timeoutLabel` | `超时（秒）` | `Timeout (seconds)` |
| `settings.llm.temperatureLabel` | `回答灵活度（留空用推荐值）` | `Response flexibility (blank uses recommended)` |
| `settings.llm.temperatureDesc` | `越低越稳定，越高越有变化；评分与后期建议这类场景建议保持较低灵活度。` | `Lower is more consistent, higher is more varied; scoring and editing advice work best at lower flexibility.` |
| `settings.llm.temperaturePlaceholder` | `评分 0.2 / 研读 0.65` | `Scoring 0.2 / Study 0.65` |
| `settings.llm.maxTokensLabel` | `单次回答长度上限（留空用推荐值）` | `Max response length (blank uses recommended)` |
| `settings.llm.maxTokensDesc` | `限制模型一次最多生成多少内容；不是照片数量，也不是固定生成字数。` | `Caps how much a model generates in one reply; it is not a photo count or a fixed word count.` |
| `settings.llm.maxTokensPlaceholder` | `评分 400 / 建议 800` | `Scoring 400 / Advice 800` |
| `settings.llm.visionCheck` | `能看图` | `Can view images` |
| `settings.llm.jsonModeCheck` | `支持 JSON 模式` | `Supports JSON mode` |
| `settings.llm.keySavedPlaceholder` | `已保存 {hint}` | `Saved {hint}` |
| `settings.llm.keyPastePlaceholder` | `粘贴 API Key` | `Paste API key` |
| `settings.llm.save` | `保存` | `Save` |
| `settings.llm.clear` | `清除` | `Clear` |
| `settings.llm.localNoKeyNote` | `本机模型不需要 API Key；照片不会离开本机。` | `Local models do not need an API key; photos never leave this computer.` |
| `settings.llm.keyAfterSaveNote` | `保存模型后，可在编辑表单里粘贴 API Key。` | `After saving the model, you can paste its API key in the edit form.` |
| `settings.llm.cancel` | `取消` | `Cancel` |
| `settings.llm.saveModel` | `保存模型` | `Save model` |

**F. `LlmCapabilitiesSection`（17）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.routeSection` | `功能分配` | `Feature routing` |
| `settings.llm.routeNote` | `默认全部跟随默认模型；可以给单个功能换成本机或外部模型。看不了图的模型会被标出来。` | `Everything follows the default model by default; individual features can use a local or external model. Models that cannot view images are marked.` |
| `settings.llm.followDefault` | `跟随默认` | `Follow default` |
| `settings.llm.routeOption` | `{name}（{locality}）{suffix}` | `{name} ({locality}){suffix}` |
| `settings.llm.localityLocal` | `本机` | `Local` |
| `settings.llm.localityExternal` | `外部` | `External` |
| `settings.llm.routeNoVision` | ` · 无视觉` | ` · no vision` |
| `settings.llm.maxItemsSuffix` | ` · 一次最多 {n} 张` | ` · up to {n} photos at a time` |
| `settings.llm.autoTagRouteTip` | `这里的路由只影响自定义模型分类；默认分类仍走本机零样本。` | `This routing only affects custom-model tagging; default tagging still uses local zero-shot.` |
| `settings.llm.currentRoute` | `当前：{name} · {locality}` | `Current: {name} · {locality}` |
| `settings.llm.routeLocal` | `本机，不计额度` | `local, unmetered` |
| `settings.llm.routeExternal` | `外部，计入额度` | `external, metered` |
| `settings.llm.routeKeyMissing` | ` · 未存 Key` | ` · no key` |
| `settings.llm.visionBlocked` | `「{name}」看不了图，这个功能会不可用` | `"{name}" cannot view images, so this feature is unavailable` |
| `settings.llm.routeAria` | `{name} 路由` | `{name} routing` |
| `settings.llm.capabilityOff` | `关闭这个能力` | `Turn off this feature` |
| `settings.llm.capabilityOn` | `开启这个能力` | `Turn on this feature` |

**G. `LlmAdvancedSection`（24）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.dataDestTitle` | `能力与数据去向` | `Features and data destinations` |
| `settings.llm.dataDest.local` | `语义搜图 / 找相似、人像识别：本机运行，不上传。` | `Semantic search / similar photos, portrait detection: runs locally, nothing uploaded.` |
| `settings.llm.dataDest.autoTag` | `自动归类：默认本机零样本；自定义模型会上传图片，最多 12 张。` | `Auto-categorization: local zero-shot by default; custom models upload up to 12 photos.` |
| `settings.llm.dataDest.llm` | `评分 / 建议 / 筛选 / 研读：跟随上面的模型分配；本机不上传，外部会计入额度。` | `Scoring / advice / filter / study: follows the model routing above; local never uploads, external counts toward the quota.` |
| `settings.llm.dataOutLabel` | `☁️ 会外发` | `☁️ Sent out` |
| `settings.llm.dataOutBody` | `：上面这四项能力会把你配置的服务商调用起来，图片会发给该服务商。` | `: these four features call the provider you configured, and photos are sent to that provider.` |
| `settings.llm.dataLocalLabel` | `🖥 只在本机` | `🖥 Local only` |
| `settings.llm.dataLocalBody` | `：{note}` | `: {note}` |
| `settings.llm.chainLocalNote` | `语义搜图、自动归类与人像识别用的是本地模型，照片不会离开这台电脑。` | `Semantic search, auto-categorization and portrait detection use local models; photos never leave this computer.` |
| `settings.llm.quotaSection` | `用量阈值` | `Usage thresholds` |
| `settings.llm.softPerBatchLabel` | `单次提醒（张）` | `Per-batch warning (photos)` |
| `settings.llm.softDailyLabel` | `今日提醒（张）` | `Daily warning (photos)` |
| `settings.llm.hardDailyLabel` | `今日上限（张）` | `Daily limit (photos)` |
| `settings.llm.loadingUsage` | `正在读取用量…` | `Loading usage…` |
| `settings.llm.quotaNote` | `只统计外部服务调用；本机语义搜图、分类、人像识别与本机部署的模型不计入。达到今日上限后，需等到明天 0 点或点「重置今日用量」。` | `Counts external provider calls only; local semantic search, categorization, portrait detection and self-hosted models are not counted. Once the daily limit is reached, wait until midnight or click "Reset usage today".` |
| `settings.llm.cacheDetailTitle` | `各能力缓存明细` | `Cache details by feature` |
| `settings.llm.cacheRow` | `{title} · {entries} 条 / 命中 {hits} 次` | `{title} · {entries} entries / {hits} hits` |
| `settings.llm.cacheEmpty` | `暂无各能力缓存明细。` | `No per-feature cache entries yet.` |
| `settings.llm.loadingCache` | `正在读取缓存…` | `Loading cache…` |
| `settings.llm.cacheNote` | `同一张照片重复评分、生成建议会复用上次结果，不重复扣费。修改照片或切换模型后自动失效。加到批量评分时按整批组合匹配，换一批照片会重新请求。` | `Repeated scoring or advice on the same photo reuses the cached result without extra charges. Editing the photo or switching models invalidates it. Batch scoring matches the whole batch; a different batch triggers a new request.` |
| `settings.llm.chainNote` | `支持 OpenAI 兼容接口与 Anthropic。请求在主进程发出，界面拿不到密钥和原图。` | `Works with OpenAI-compatible endpoints and Anthropic. Requests are sent from the main process; the interface never sees keys or originals.` |
| `settings.llm.lastCall` | `上次调用：{status} · {ms} ms` | `Last call: {status} · {ms} ms` |
| `settings.llm.callOk` | `成功` | `Succeeded` |
| `settings.llm.callFailed` | `失败` | `Failed` |

**H. `LlmUsageSummary`（6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.usageSection` | `用量与限额` | `Usage and limits` |
| `settings.llm.circuitOpen` | `已熔断，稍后自动恢复` | `Paused after failures — resumes automatically` |
| `settings.llm.usedToday` | `今日已用` | `Used today` |
| `settings.llm.usedOf` | `{used} / {hard} 张` | `{used} / {hard} photos` |
| `settings.llm.usageProgress` | `今日 AI 用量` | `AI usage today` |
| `settings.llm.resetUsage` | `重置今日用量` | `Reset usage today` |

**I. `LlmCacheSummary`（5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.cacheSection` | `结果缓存` | `Result cache` |
| `settings.llm.cacheSaved` | `命中省下 {n} 次调用` | `{n} calls saved by cache hits` |
| `settings.llm.cacheLine` | `已缓存 {entries} 条 · 命中 {hits} 次` | `Cached: {entries} entries · {hits} hits` |
| `settings.llm.clearing` | `清理中…` | `Clearing…` |
| `settings.llm.clearCache` | `清除缓存` | `Clear cache` |

**J. `useLlmSettings`（10）+ `useLlmUsage`（3）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.modelNameRequired` | `模型名称不能为空` | `Model name cannot be empty` |
| `settings.llm.deleteModelTitle` | `删除模型「{name}」？` | `Delete model "{name}"?` |
| `settings.llm.deleteModelBody` | `这些功能正在使用它：{names}。删除后会回退到默认模型。` | `These features use it: {names}. After deletion they fall back to the default model.` |
| `settings.llm.listSeparator` | `、` | `, ` |
| `settings.llm.modelUpdated` | `模型已更新` | `Model updated` |
| `settings.llm.modelAdded` | `模型已添加` | `Model added` |
| `settings.llm.modelDeleted` | `已删除模型` | `Model deleted` |
| `settings.llm.defaultSet` | `已设为默认模型` | `Set as default model` |
| `settings.llm.keySavedMsg` | `API Key 已保存` | `API key saved` |
| `settings.llm.keyClearedMsg` | `已清除 API Key` | `API key cleared` |
| `settings.llm.cacheCleared` | `已清理 {n} 条` | `Cleared {n} entries` |
| `settings.llm.cacheAlreadyEmpty` | `缓存本来就是空的` | `The cache was already empty` |
| `settings.llm.cacheClearFailed` | `清理失败，请稍后再试` | `Failed to clear, try again later` |

**K. `settings.agent.*` · 文案组（42）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.agent.pageTitle` | `让 AI 助手管理图库` | `Let AI assistants manage your library` |
| `settings.agent.intro` | `这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。` | `This page lets AI assistants like Trae, WorkBuddy and Codex search and organize your library. Note: this is separate from the "AI models" settings page — that page configures models for the built-in AI of Framepick; this page only controls what external assistants can access in your library.` |
| `settings.agent.enableLabel` | `允许外部助手连接拾帧` | `Allow external assistants to connect to Framepick` |
| `settings.agent.enableDesc` | `打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。` | `When on, MCP-capable assistants can search and view your library; when off, nothing listens for connections. A library must be open in Framepick for the connection to work.` |
| `settings.agent.writeLabel` | `允许整理照片信息` | `Allow organizing photo info` |
| `settings.agent.writeDesc` | `允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。` | `Lets assistants change ratings, flags, tags, folder membership, notes and smart folders. These changes are recorded only in the library index; original files on disk are never touched, and they cannot be undone with the undo key.` |
| `settings.agent.writeOffNotice` | `当前仅可查看和搜索；整理类操作会被拒绝。` | `Currently view and search only; organizing actions will be rejected.` |
| `settings.agent.boundary` | `共 13 个工具：7 个只读 + 6 个整理。只改图库索引（星级、旗标、标签、文件夹归属、备注、智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈，每次调用记入审计。不提供导入、同步、删除、导出、文件读写与大模型调用。` | `13 tools in total: 7 read-only + 6 organizing. Only the library index changes (ratings, flags, tags, folder membership, notes, smart folders); originals on disk are untouched, XMP is not written, nothing enters the undo stack, and every call is audited. No import, sync, delete, export, file I/O or model calls.` |
| `settings.agent.emptyAudit` | `还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。` | `No assistant calls yet. Once connected, the last 20 calls will show up here.` |
| `settings.agent.client.trae.name` | `Trae` | `Trae` |
| `settings.agent.client.trae.text` | `在 Trae 的 MCP / 工具配置中粘贴高级设置里的配置片段，保存后重启连接。` | `Paste the snippet from Advanced settings into the MCP / tools configuration of Trae, save and restart the connection.` |
| `settings.agent.client.workbuddy.name` | `WorkBuddy` | `WorkBuddy` |
| `settings.agent.client.workbuddy.text` | `在 WorkBuddy 的 MCP 配置中粘贴同一段配置片段，保存后重启连接。` | `Paste the same snippet into the MCP configuration of WorkBuddy, save and restart the connection.` |
| `settings.agent.client.codex.name` | `Codex` | `Codex` |
| `settings.agent.client.codex.text` | `按 Codex 自身的配置格式接入；本页片段可作为参数来源，格式需要转换。` | `Connect using the configuration format of Codex itself; the snippet on this page can serve as the source of parameters, but the format needs converting.` |
| `settings.agent.client.other.name` | `其他支持 MCP 的客户端` | `Other MCP-capable clients` |
| `settings.agent.client.other.text` | `均可使用同一段片段；要求客户端能以 ELECTRON_RUN_AS_NODE=1 启动桥进程（片段内已带该环境变量）。` | `The same snippet works for all of them; the client must be able to start the bridge process with ELECTRON_RUN_AS_NODE=1 (the snippet already includes this variable).` |
| `settings.agent.oldKeyNote` | `0.10.0 以前的旧配置（键名 cunzhao）需要重新复制一次片段；0.10.0 起配置键名为 framepick。` | `Configurations older than 0.10.0 (key name cunzhao) need the snippet copied again; since 0.10.0 the config key is framepick.` |
| `settings.agent.localNote` | `连接只在这台电脑内部通信，不经过互联网；关闭开关后不再监听任何连接。` | `The connection stays inside this computer and never goes over the internet; turning the switch off stops listening entirely.` |
| `settings.agent.portTokenNote` | `端口与 token 每次启动都会重新生成，客户端配置不用改；token 不显示在界面上。` | `The port and token are regenerated on every launch; client configuration needs no changes. The token is never shown in the interface.` |
| `settings.agent.switchMachineNote` | `片段里包含本机应用安装路径；把配置复制到另一台电脑前，需要在那台电脑上重新打开本页复制片段，路径不能照抄。` | `The snippet contains the app install path on this computer; before copying the config to another computer, open this page there and copy the snippet again — the path cannot be reused.` |
| `settings.agent.writeConfirmTitle` | `允许 AI 助手整理照片信息？` | `Allow AI assistants to organize photo info?` |
| `settings.agent.writeConfirmBody` | `开启后外部 AI 助手可以修改 6 类图库信息。只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计。移除标签 / 覆盖备注 / 保存或覆盖智能文件夹这类破坏性操作还会每次在应用内单独确认。` | `When on, external AI assistants can change 6 kinds of library info. Only the library index changes; originals on disk are untouched, XMP is not written, nothing enters the undo stack, and every call is audited. Destructive actions such as removing tags, overwriting notes, or saving/overwriting smart folders are confirmed separately in the app every time.` |
| `settings.agent.writeItem.tags` | `标签` | `Tags` |
| `settings.agent.writeItem.rating` | `星级` | `Rating` |
| `settings.agent.writeItem.flag` | `旗标` | `Flag` |
| `settings.agent.writeItem.folder` | `文件夹归属` | `Folder membership` |
| `settings.agent.writeItem.note` | `备注` | `Note` |
| `settings.agent.writeItem.smartFolder` | `智能文件夹` | `Smart folder` |
| `settings.agent.writeConfirmCancel` | `取消` | `Cancel` |
| `settings.agent.writeConfirmOk` | `确认开启` | `Turn on` |
| `settings.agent.auditExport` | `导出审计日志…` | `Export audit log…` |
| `settings.agent.auditExported` | `已导出到 {path}（{size} · {count} 条）` | `Exported to {path} ({size} · {count} entries)` |
| `settings.agent.auditExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.agent.error.disabled` | `接入总开关没有开启` | `The access switch is off` |
| `settings.agent.error.forbidden` | `整理权限没有开启，只读模式下写操作会被拒绝` | `Organizing permission is off; write actions are rejected in read-only mode` |
| `settings.agent.error.unknown_tool` | `客户端请求了不存在的工具` | `The client requested a tool that does not exist` |
| `settings.agent.error.invalid_params` | `参数不符合工具要求` | `Parameters do not match the tool requirements` |
| `settings.agent.error.not_found` | `找不到对应的照片、标签或文件夹` | `Photo, tag or folder not found` |
| `settings.agent.error.timeout` | `工具执行超时` | `The tool timed out` |
| `settings.agent.error.internal` | `拾帧内部处理出错` | `Internal Framepick error` |
| `settings.agent.error.confirm_denied` | `破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）` | `The destructive action was not confirmed in the app (denied, timed out or no window open)` |

**L. `settings.agent.*` · 其余（33 = agentConnection 5 + AgentPanel 19 + AgentAuditSection 3 + useAgentAccess 6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.agent.connDisabled` | `未开放外部连接` | `External connections are off` |
| `settings.agent.connNoLibrary` | `已开启，但需要先打开一个图库` | `On, but a library needs to be open first` |
| `settings.agent.connReadyIdle` | `本机连接已就绪 · 还没有调用记录` | `Local connection ready · no calls yet` |
| `settings.agent.connReadyLast` | `本机连接已就绪 · 最近一次成功调用：{time} {tool}` | `Local connection ready · last successful call: {time} {tool}` |
| `settings.agent.callFailed` | `调用失败` | `Call failed` |
| `settings.agent.purpose` | `控制外部 AI 助手连接拾帧图库的开关、权限与接入方式。` | `Controls switches, permissions and setup for external AI assistants connecting to your library.` |
| `settings.agent.readingStatus` | `正在读取连接状态…` | `Reading connection status…` |
| `settings.agent.loading` | `正在读取…` | `Loading…` |
| `settings.agent.toggleEnableOff` | `关闭 AI 助手接入` | `Turn off assistant access` |
| `settings.agent.toggleEnableOn` | `开启 AI 助手接入` | `Turn on assistant access` |
| `settings.agent.toggleWriteToReadonly` | `改为只读` | `Switch to read-only` |
| `settings.agent.toggleWriteOn` | `允许整理照片信息（会改图库索引）` | `Allow organizing photo info (changes the library index)` |
| `settings.agent.clientsSection` | `客户端入口` | `Client setup` |
| `settings.agent.snippetTitle` | `MCP 配置片段` | `MCP configuration snippet` |
| `settings.agent.snippetNote` | `把这段 JSON 粘贴到支持 MCP 的客户端配置里。网关端口与 token 每次启动都会重新生成，客户端配置不用改。` | `Paste this JSON into the configuration of an MCP-capable client. The gateway port and token are regenerated on every launch; the client config needs no changes.` |
| `settings.agent.snippetGenerating` | `正在生成配置…` | `Generating configuration…` |
| `settings.agent.copied` | `已复制` | `Copied` |
| `settings.agent.copySnippet` | `复制配置` | `Copy snippet` |
| `settings.agent.loopbackNote` | `只在本机回环通信（127.0.0.1），不经过网络` | `Loopback only (127.0.0.1) — never goes over the network` |
| `settings.agent.oldKeyPrefix` | `旧配置提示：` | `Legacy config: ` |
| `settings.agent.localPrefix` | `本机通信：` | `Local traffic: ` |
| `settings.agent.portTokenPrefix` | `端口与 token：` | `Port and token: ` |
| `settings.agent.switchMachinePrefix` | `换机说明：` | `Moving computers: ` |
| `settings.agent.errorCodesNote` | `审计与连接错误会显示成人话；原始错误码保留在这里备查：` | `Audit and connection errors are shown in plain language; the raw error codes are kept here for reference:` |
| `settings.agent.recentSection` | `最近调用` | `Recent calls` |
| `settings.agent.auditOk` | `成功` | `OK` |
| `settings.agent.auditFail` | `失败` | `Failed` |
| `settings.agent.msgDisabled` | `已关闭 AI 助手接入，本机网关已停止监听` | `Assistant access turned off; the local gateway stopped listening` |
| `settings.agent.msgEnabledWrite` | `已开启 AI 助手接入（允许整理照片信息）` | `Assistant access turned on (organizing photo info allowed)` |
| `settings.agent.msgEnabledReadonly` | `已开启 AI 助手接入（只读）：写工具会被拒绝` | `Assistant access turned on (read-only): write tools will be rejected` |
| `settings.agent.saveFailed` | `保存失败：{message}` | `Save failed: {message}` |
| `settings.agent.notifyCopied` | `已复制 MCP 配置片段` | `MCP configuration snippet copied` |
| `settings.agent.notifyCopyFailed` | `复制失败：{message}` | `Copy failed: {message}` |

- 核对：既有 124 key 不动；新增 215 个 → 共 **339 key**；zh / en 一一对应；占位符 zh / en 同集合；en 无 CJK、无撇号（引号用 `"…"`）；`settings.agent.client.*.name` 三个品牌名 zh = en（`Trae` / `WorkBuddy` / `Codex`）；`settings.llm.capability.*.title` 的 zh 必须与主进程 `src/main/llm/capabilities/*.ts` 的 `title` 逐字一致（`照片质量评分` / `后期优化建议` / `智能筛选` / `读片对话` / `AI 分类（自定义模型）`）；`settings.llm.dataOutLabel` / `dataLocalLabel` 的 zh 用现有 emoji 原字符（`☁️ 会外发` / `🖥 只在本机`）。
- 新 key 全部追加在现有 124 行之后（既有 key 内容与顺序不动）；`zh-CN.ts` 仍无任何 import。

### 3.2 组件 / 函数改造（只换文案来源，DOM 结构与视觉不变）

- **`llmText.ts`（新）**：
  ```ts
  import type { LlmCapabilityId } from '@shared/llm'
  import type { MessageKey } from '@shared/i18n'
  export const CAPABILITY_TITLE_KEY: Record<LlmCapabilityId, MessageKey> = { 'photo.quality': 'settings.llm.capability.quality.title', 'photo.advice': 'settings.llm.capability.advice.title', 'photo.smartFilter': 'settings.llm.capability.smartFilter.title', 'photo.socratic': 'settings.llm.capability.socratic.title', 'photo.autoTag': 'settings.llm.capability.autoTag.title' }
  export const CAPABILITY_SHORT_KEY: Record<LlmCapabilityId, MessageKey> = { 'photo.quality': 'settings.llm.capability.quality.short', … }
  ```
- **`LlmPanel.tsx` / `LlmModelsSection.tsx` / `LlmModelForm.tsx` / `LlmCapabilitiesSection.tsx` / `LlmAdvancedSection.tsx` / `LlmUsageSummary.tsx` / `LlmCacheSummary.tsx`**：按 §② 表把每处中文换 `t('…')` / `t(key, params)`；`import { useI18n } from '../../hooks/useI18n'` + `import type { MessageKey } from '@shared/i18n'`（按需）；`const { t } = useI18n()`；DOM 结构 / 类名 / 交互 / aria 属性位置不变（`aria-label` 文本走 `t()`）。
  - `LlmCapabilitiesSection`：能力标题 `t(CAPABILITY_TITLE_KEY[capability.id])`（`const title = t(...)` 复用给正文 / `aria-label`）；短描述 `t(CAPABILITY_SHORT_KEY[capability.id])`；
  - `LlmAdvancedSection`：缓存行 `cap` 不存在时回退 `row.capabilityId`（原样）；两条 Note 的 span 颜色类不变（`text-[var(--danger-text)]` / `text-[var(--accent-text)]`）。
- **`AgentPanel.tsx`**：`const { t, locale } = useI18n()`；`CLIENTS: ReadonlyArray<{ nameKey: MessageKey; textKey: MessageKey }>` 4 项（trae / workbuddy / codex / other）与 `WRITE_ITEMS: readonly MessageKey[]`（6 项）在组件文件内定义为字面量常量；`connection = deriveAgentConnection(agentAccess?.enabled ?? false, library, agentAudit, locale)`；错误码块 `title={t(agentErrorKey(code))}`；四个 Note 前缀 span（`text-[var(--text)]` 类不变）→ `{t('settings.agent.oldKeyPrefix')}` 等；其余按 §②。
- **`AgentAuditSection.tsx`**：`const { t, locale } = useI18n()`；`explainAgentError(entry.error, locale)`；tooltip `human ?? t('settings.agent.callFailed')`。
- **`agentConnection.ts`**：`import { translate, type Locale, type MessageKey } from '@shared/i18n'`；`import { getLocale } from '../../lib/i18n'`；`AGENT_ERROR_KEYS: Record<string, MessageKey>` 8 项（字面量）；`export function agentErrorKey(code: string): MessageKey { return AGENT_ERROR_KEYS[code] ?? 'settings.agent.callFailed' }`；`deriveAgentConnection(enabled, library, audit, locale: Locale = getLocale())`；`explainAgentError(error: string | undefined, locale: Locale = getLocale()): string | null`（`!error` → `null`；`code = error.split(/[:：\s]/)[0]` 不变；返回 `translate(locale, agentErrorKey(code))` —— 注意未知 code 的兜底是 `settings.agent.callFailed`（`调用失败` / `Call failed`），与原逻辑一致）。
- **`useLlmSettings.ts` / `useLlmUsage.ts` / `useAgentAccess.ts`**：`const { t } = useI18n()`；消息改 `t(...)`；`useLlmSettings` 的 `vendor: llmForm.vendor.trim() || '自定义'` 保留（数据兜底）；`useLlmSettings.removeModel` 的 `usedBy` 映射 `t(CAPABILITY_TITLE_KEY[entry.id])`、`join(t('settings.llm.listSeparator'))`；`useAgentAccess` 的 `copyAgentSnippet` 的 `onNotify?.(t('settings.agent.notifyCopied'))` 与 catch `t('settings.agent.notifyCopyFailed', { message: explainError(error) })`；审计导出 `t('settings.agent.auditExported', { path, size, count })` / `t('settings.agent.auditExportFailed', { message: explainError(error) })`。
- **`lib/llmHint.ts`**：`HINT_KEYS: Partial<Record<LlmErrorCode, MessageKey>>` 9 项；`export function llmHint(code: LlmErrorCode, message: string, locale: Locale = getLocale()): string { const key = HINT_KEYS[code]; return key ? translate(locale, key) : message }`；4 个调用点不改。
- **`copy.ts`**：删除 38 个导出（见 §②）；`AGENT_ERROR_CODES` 与 `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 原样保留。

### 3.3 快照与边界

- 快照 29 条**不上调**（本批不涉及任何快照文件）。
- 行数上限（非空）：§② 表「→ ≤N」为准（`LlmPanel` ≤75 / `LlmModelsSection` ≤185 / `LlmModelForm` ≤245 / `LlmCapabilitiesSection` ≤115 / `LlmAdvancedSection` ≤140 / `LlmUsageSummary` ≤78 / `LlmCacheSummary` ≤55 / `AgentPanel` ≤255 / `AgentAuditSection` ≤105 / `agentConnection.ts` ≤75 / `useLlmSettings` ≤210 / `useLlmUsage` ≤70 / `useAgentAccess` ≤140 / `lib/llmHint.ts` ≤32 / `copy.ts` ≤105 / `settingsCopy.test.ts` ≤85 / `check-screenshots.mjs` ≤1700 / `zh-CN.ts` ≤350 / `en-US.ts` ≤370 / `llmText.ts` ≤30 / `llmHint.test.ts` ≤40）；全部 < 350（除 `zh-CN` / `en-US` 字典与脚本非源码）。
- **0 diff 清单**：`App.tsx`（2431）/ `AdviceDialog.tsx` / `StudyTab.tsx` / `SmartFilterDialog.tsx` / `SettingsDialog.tsx` / `settings/shared.tsx` / `settings/LanguageSection.tsx` / `settings/AppearancePanel.tsx` / `settings/Semantic*` × 3 / `settings/Storage*` × 2 / `settings/AboutPanel.tsx` / `settings/metricsView.ts` / `useSemanticModels` / `useSemanticCategories` / `useAiScope` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings` / `useAppearanceSettings` / `shared/llm.ts` / `shared/skins.ts` / `shared/thumbs.ts` / `components/ui/*` / `src/main/**` / `lib/format.ts` / `lib/errorHint.ts` / `platform.ts` / `shared/menu.ts` / `package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README` / `CURRENT_SCHEMA = 12`。
- 中文基线 `tests/visual/baseline/` 现有 20 张 PNG 0 diff。

### 3.4 截图机制：新增 `21-settings-llm` · `22-settings-agent` 与 `19` 英文化

- **`SCENES`**：在 `20-crash-recovery` 之后追加两条（`en: true`）：
  - `21-settings-llm`：`description: '设置弹层 · 大模型页（默认无模型状态）'`；`state: '18-about-metrics 后（设置弹层仍开着）→ 切「大模型」tab 并滚到顶部 → 关闭的 AI 总开关 + 空模型提示 + 5 条功能分配（英文/中文能力标题与短描述）+ 用量与限额（今日已用 0 / hardDaily 张）+ 结果缓存（0 条）+ 收起的高级设置'`；
  - `22-settings-agent`：`description: '设置弹层 · AI 助手接入页（未开放连接状态）'`；`state: '21-settings-llm 后 → 切「AI 助手接入」tab 并滚到顶部 → 标题 / 说明 / 连接状态行（未开放外部连接）+ 两个开关（关）+ 边界说明 + 客户端入口 4 项 + 高级设置折叠 + 最近调用空态'`；
  - `19-agent-write-confirm` 加 `en: true`（原 description / state 不变）。
  - `EN_SCENE_IDS` 自动变为 `{01, 05, 08, 19, 21, 22}`（6 个）。
- **流程改动（脚本 18 截图后 → 19 之前）**：
  1. `[data-settings-tab="llm"]` 点击 + `.flex-1.min-w-0.overflow-y-auto` `scrollTop = 0`；
  2. `waitFor` `document.body.innerText.includes(${js(DICT['settings.llm.enableLabel'])})`（等 `llmStatus` 读回、总开关出现）→ `waitStableText(cdp, 400, 6000)` → `settle(cdp, 300)` → `if (shouldCapture('21-settings-llm')) captured.set('21-settings-llm', await screenshot(cdp, '21-settings-llm'))`；
  3. `[data-settings-tab="agent"]` 点击 + `scrollTop = 0`；`waitFor` `includes(DICT['settings.agent.pageTitle'])` 且 `includes(DICT['settings.agent.enableLabel'])`（等 `agentAccess` 读回）→ `waitStableText` + `settle` → 截 `22-settings-agent`；
  4. 19：**删掉原「切 agent tab」步骤**（当前已在 agent tab），其余步骤保留，但所有中文文本定位改字典：
     - `开启 AI 助手接入` → `${js(DICT['settings.agent.toggleEnableOn'])}`（两处）
     - `关闭 AI 助手接入` → `DICT['settings.agent.toggleEnableOff']`
     - `允许整理照片信息（会改图库索引）` → `DICT['settings.agent.toggleWriteOn']`（三处）
     - 弹窗断言：`允许 AI 助手整理照片信息？` → `DICT['settings.agent.writeConfirmTitle']`；`确认开启` → `DICT['settings.agent.writeConfirmOk']`；6 类写能力 → `['tags','rating','flag','folder','note','smartFolder'].map(k => DICT[\`settings.agent.writeItem.${k}\`])`（或显式 6 个 `DICT['settings.agent.writeItem.xxx']`）；`不动磁盘原图、不写 XMP、不进撤销栈` → 改为 `text.includes(DICT['settings.agent.writeConfirmBody'])`（整段正文在弹窗中显示）；
     - `取消` 按钮点击 → `${js(DICT['settings.agent.writeConfirmCancel'])}`；
     - 取消后断言 `!text.includes(DICT['settings.agent.writeConfirmTitle'])`。
  - 其余（18 关于页中文断言、打开设置的菜单项 `设置`、`启动 12 次 …` 等）属 6-E / 6-F 未迁区域，**不改**。
- **中文新基线**：`node scripts/check-screenshots.mjs --update --scene 21-settings-llm` 与 `--update --scene 22-settings-agent`（分别生成两张 PNG；`manifest.json` 自动变 22 条；**不重录 01–20**）；随后 `npm run check:screenshots` → **22 场景 0 差异**（19 中文 0 差异；`13` 既有日期差异）。
- **英文基线**：`npm run update:screenshots:en` → `baseline-en/` 6 场景（`01 / 05 / 08 / 19 / 21 / 22` + `manifest.json` `locale: "en-US"`）；`npm run check:screenshots:en` → **6 场景 0 差异**。人工复核要点：
  - `21-settings-llm.png`：标题 `Settings`、左侧 6 tab 英文（`AI models` 激活）；`Model services` 段（`Keys are encrypted by the system` / `Enable AI features (local or custom models)` / 说明 / 空模型提示 `No models yet. …`）；`Feature routing` 5 行能力（英文标题 `Photo quality score` / `Editing suggestions` / `Smart filter` / `Photo Q&A` / `AI tagging (custom model)` + 短描述 + `Follow default` 下拉 + 开关）；`Usage and limits`（`Used today` / `0 / 100 photos` / `Reset usage today`）；`Result cache`（`Cached: 0 entries · 0 hits`）；底部 `Advanced settings` 折叠；**能力标题 / 短描述必须是英文（不得残留中文）**；无横向溢出。
  - `22-settings-agent.png`：`Let AI assistants manage your library` / 英文 intro / 状态行 `External connections are off` / 两开关英文（`Allow external assistants to connect to Framepick` / `Allow organizing photo info`）/ `13 tools in total: …` / `Client setup` 4 项英文 / `Advanced settings`；`Recent calls` 区域（若视口内）英文空态；无残留中文。
  - `19-agent-write-confirm.png`：英文写确认弹窗（`Allow AI assistants to organize photo info?` / 6 项 `Tags` `Rating` `Flag` `Folder membership` `Note` `Smart folder` / `Turn on` / `Cancel`）+ 背景英文 Agent 页。
  - 背景侧栏 / 顶栏 / 关于页仍中文属预期（6-E / 6-F）。
  - 英文变长若撑破容器：优先微调 en 译文措辞（zh 不动）。

### 3.5 `check:i18n` 基线下调

- 末尾 `node scripts/check-i18n.mjs --update`：移出 13 个清零文件（Llm 7 + AgentPanel + AgentAuditSection + agentConnection.ts + useLlmUsage + useAgentAccess + lib/llmHint.ts 共 131 行）；`useLlmSettings.ts` 9 → 1；`copy.ts` 102 → ≈45；`settingsCopy.test.ts` ≤45；`agentConnection.test.ts` 17 → 17；`llmText.ts` / `llmHint.test.ts` 0 中文不进基线 → 预期 **约 267 文件 / 约 4,415 行**（以实际为准；`git diff` 只应删除 / 变小）。
- 新测试（`llmHint.test.ts`、`agentConnection.test.ts` 新用例）用英文用例名与英文断言，**不得给基线内文件增加裸中文行**；`settingsCopy.test.ts` 改写后中文行 **≤ 45**（不得上涨）。
- `npm run check:i18n`（I1 339/339、I2 0、I3 未超）+ `--self-test` 通过。

### 3.6 测试矩阵（文件 97 → 98；用例 719 → ≥722）

| 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/i18n.test.ts` | key 数 124 → **339**（其余 0 改动） |
| `settingsCopy.test.ts` | LLM / AGENT 断言改写（`translate('zh-CN', key)` / `CAPABILITY_TITLE_KEY` / `CAPABILITY_SHORT_KEY` / `agentErrorKey`）；`SEMANTIC_*` / `ABOUT_*` 断言不动；5 个用例数量不变；中文行 ≤45 |
| `agentConnection.test.ts` | 既有 0 改动；**+1 用例** `localizes connection text and error hints to English`（`deriveAgentConnection(false, null, null, 'en-US').text` = `External connections are off`；`deriveAgentConnection(true, '/tmp/lib', null, 'en-US').text` = `Local connection ready · no calls yet`；`explainAgentError('forbidden: write disabled', 'en-US')` 含 `read-only`；`explainAgentError('weird: x', 'en-US')` = `Call failed`） |
| **新增** `src/renderer/src/lib/llmHint.test.ts`（2 用例） | `it('returns localized hints for known codes', …)`：`llmHint('auth', 'raw', 'zh-CN')` 含 `API Key`、`llmHint('auth', 'raw', 'en-US')` 含 `API key` 且两者不等；`it('falls back to the original message for unknown codes', …)`：`llmHint('unknown', 'raw message', 'en-US') === 'raw message'`（英文用例名、无裸中文） |

- 完成条件：`npm test` 全过、**98 文件 / ≥722 用例**（报实际）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典**：`zh-CN.ts` / `en-US.ts` 新增 215 key 与 §3.1 表逐字一致（总 339）；zh 值 = 现有字面量 / `copy.ts` 常量 / 主进程能力标题；zh / en 占位符同集合；en 无 CJK、无撇号；`i18n.test.ts` key 数 339。
2. **大模型页 7 组件**：`LlmPanel` / `LlmModelsSection` / `LlmModelForm` / `LlmCapabilitiesSection` / `LlmAdvancedSection` / `LlmUsageSummary` / `LlmCacheSummary` 全部文案走 `t()`（含能力标题 / 短描述用 `llmText.ts` 映射、`routeOption` / `currentRoute` / `maxItemsSuffix` / `testResult` / `cacheRow` / `lastCall` / `dataLocalBody` 模板）；DOM / 类名 / 交互 / aria 位置不变；行数在 §3.3 上限内。
3. **AI 助手接入页**：`AgentPanel` / `AgentAuditSection` 全部文案走 `t()`（`CLIENTS` 8 key、`WRITE_ITEMS` 6 key、错误码 tooltip `agentErrorKey`）；`agentConnection.ts` 的 `deriveAgentConnection` / `explainAgentError` 接收 `locale`（默认 `getLocale()`）、新增 `agentErrorKey`；DOM / 类名不变；行数在限内。
4. **hooks**：`useLlmSettings` / `useLlmUsage` / `useAgentAccess` 消息走 `t()`（含 `deleteModelTitle` / `deleteModelBody` 的 `{ name }` / `{ names }` 与 `listSeparator`、审计导出 / 失败的 `{ path, size, count }` / `{ message }`）；`useLlmSettings` 的 `'自定义'` vendor 数据兜底保留（基线剩 1 行）；hooks 内先 `const { t } = useI18n()`。
5. **`lib/llmHint.ts`**：`llmHint(code, message, locale = getLocale())` 走 `llm.hint.*` 9 key、未知 code 回退 `message`；4 个调用点（`App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog`）0 diff。
6. **`copy.ts`**：只删 38 个 LLM / AGENT 导出；`AGENT_ERROR_CODES` + `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字不动；`semantic` / `about` 测试断言保持通过。
7. **测试**：`i18n.test` 339；`settingsCopy.test` 改写后全过且中文行 ≤45；`agentConnection.test` +1；新增 `llmHint.test.ts` 2 用例；`npm test` **98 文件 / ≥722 用例**全过（报实际）。
8. **截图机制**：`SCENES` 新增 `21-settings-llm` / `22-settings-agent`（`en: true`）、`19` 加 `en: true`；18 后插入 21 / 22 流程（切 tab + `scrollTop = 0` + 字典等待 + `waitStableText` + `settle`）；19 的切 tab 步骤删除、全部中文定位改 `DICT[...]`；`--locale en --scene 19-agent-write-confirm|21-settings-llm|22-settings-agent` 合法。
9. **英文基线 6 场景**：`baseline-en/` 含 `01 / 05 / 08 / 19 / 21 / 22` 六张 PNG + `manifest.json`（6 条，`locale: "en-US"`）；`npm run check:screenshots:en` **6 场景 0 差异**；人工复核 `21` / `22` / `19`：大模型页与 AI 助手接入页英文完整（能力标题英文、无残留中文、无横向溢出）、写确认弹窗英文；背景侧栏 / 顶栏中文属预期。
10. **中文基线 22 场景**：新增 `tests/visual/baseline/21-settings-llm.png` / `22-settings-agent.png`（单场景 `--update --scene` 生成，旧 20 张 0 diff）；`manifest.json` 22 条；`npm run check:screenshots` **22 场景 0 差异**（19 中文 0 差异；`13` 允许既有日期差异）。
11. **守卫与行数**：`npm run check:i18n` 通过（I1 **339/339**、I2 0、I3 未超；基线经 `--update` 只降，报实际文件 / 行数，预期约 267 文件 / 约 4,415 行）；`--self-test` 通过；`check:architecture` 绿（305 非测试文件、快照 29 不上调）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
12. **边界与交付**：§3.3 的 0 diff 清单全部成立（含 `shared/llm.ts`、`App.tsx`、`SettingsDialog.tsx`、`components/ui/*`、`src/main/**`）；零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA = 12`；交付说明含 commit hash、文件、行数前后、测试数（98 / ?）、中文 22 场景与新基线字节、英文 6 场景与人工复核结论、`i18n-baseline.json` 前后（281/4611 → ?）、走查记录；一个 commit（「批次 6-D」）；不建 tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：设置域只迁「大模型 + AI 助手接入」两页；语义 / 存储 / 关于三页、`copy.ts` 其余组与 `shared/llm.ts` 预设不动并在验收 / 归档如实记录。
- II 用户数据：不改图库 / 索引 / `config.json` / `lunaris:*`；`vendor` 数据兜底 `'自定义'` 不随语言变；`LLM_MODEL_PRESETS` 数据与品牌名保留。
- III 迁移：不改 schema（12）；无 DB 迁移；既有配置原样可读。
- IV 验证：字典 339 key + 新增 `llmHint.test` / `agentConnection` 英文用例 + `settingsCopy` 口径断言 + 中文 22 场景 0 差异 + 英文 6 场景基线（含 21/22/19 人工复核）+ `check:i18n` 基线只降 + `llmHint` 默认 locale 调用点 0 diff。
- V 本地优先：零依赖、零网络变化；英文截图仍仅本地必跑。
