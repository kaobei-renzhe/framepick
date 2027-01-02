# Delta 规格 · i18n（localize-settings-ai-pages）

> 变更类型：MODIFIED + ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-D · i18n 设置域二段）。字典 124 → **339 key**（新增 215：`llm.hint.*` 9 + `settings.llm.*` 131 + `settings.agent.*` 75）；能力标题 / 短描述按 capability id 映射字典（新增 `settings/llmText.ts`）；`lib/llmHint.ts` 9 条 + `agentConnection.ts` 状态行 / 错误码人话 + 3 个 hooks 消息双语；`copy.ts` 的 `LLM_*` / `AGENT_*` 两组迁出（删 38 个导出，`AGENT_ERROR_CODES` 与其余组保留）；`check:i18n` 基线下调（281 文件 / 4,611 行 → 约 267 / 约 4,415，以实际为准）；英文基线 3 → **6 场景**（+`19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent`）。

---

## ADDED Requirements

### Requirement: 字典第四批 key（大模型页 + AI 助手接入页 + `llmHint`）

- `zh-CN.ts` / `en-US.ts` 新增 **215** 个 key（总 **339**），全文以 proposal §3.1 表为准（A `llm.hint.*` 9 / B 能力标题短描述 10 / C `LlmPanel` 11 / D `LlmModelsSection` 19 / E `LlmModelForm` 26 / F `LlmCapabilitiesSection` 17 / G `LlmAdvancedSection` 24 / H `LlmUsageSummary` 6 / I `LlmCacheSummary` 5 / J hooks 13 / K `settings.agent.*` 42 / L 其余 33）。
- 硬性口径：**zh 值必须与现有源码字面量 / `copy.ts` 常量 / 主进程能力 `title` 逐字一致**（`照片质量评分` / `后期优化建议` / `智能筛选` / `读片对话` / `AI 分类（自定义模型）`；`☁️ 会外发` / `🖥 只在本机` 用原 emoji 字符；`snippetNote` 的渲染文本按 JSX 折行合并为空格）；占位符（`{name}` / `{n}` / `{used}` / `{hard}` / `{entries}` / `{hits}` / `{title}` / `{message}` / `{ms}` / `{status}` / `{size}` / `{count}` / `{path}` / `{hint}` / `{vendor}` / `{protocol}` / `{locality}` / `{suffix}` / `{time}` / `{tool}` / `{note}` / `{names}`）zh / en 同集合；en 无 CJK、**无撇号**（引号 `"…"`）；`settings.agent.client.{trae,workbuddy,codex}.name` 品牌名 zh = en；既有 124 key 内容与顺序不动。
- 命名：`llm.hint.<code>`（渲染层通用错误提示，非设置页域）；`settings.llm.*`（`capability.<id>.{title,short}` / `dataDest.<id>` / `route*` / `cache*` 等）；`settings.agent.*`（`client.<id>.{name,text}` / `writeItem.<id>` / `error.<code>` / `conn*` 等）。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'settings.llm.temperatureLabel')` / `translate('en-US', 'settings.llm.temperatureLabel')`
- **THEN** `回答灵活度（留空用推荐值）` / `Response flexibility (blank uses recommended)`
- **WHEN** `translate('en-US', 'settings.agent.auditExported', { path: '/tmp/a.jsonl', size: '2 KB', count: 3 })`
- **THEN** `Exported to /tmp/a.jsonl (2 KB · 3 entries)`

### Requirement: 能力标题 / 短描述映射（`src/renderer/src/components/settings/llmText.ts`）

- 主进程 `llm.capabilities[].title` 仍为中文（不改 `src/main/**`）；渲染层新增 `llmText.ts`：
  - `CAPABILITY_TITLE_KEY: Record<LlmCapabilityId, MessageKey>` → `settings.llm.capability.{quality,advice,smartFilter,socratic,autoTag}.title`（zh 与主进程 `title` 逐字一致）；
  - `CAPABILITY_SHORT_KEY` → 同 id 的 `.short`（zh = 原 `copy.ts` 的 `LLM_CAPABILITY_SHORT` 5 条）。
- 消费：`LlmCapabilitiesSection`（标题 + 短描述 + `routeAria` 的 `{name}`）、`LlmAdvancedSection`（缓存行 `title`，`cap` 缺省回退 `row.capabilityId`）、`useLlmSettings`（删模型确认 `usedBy` 的 `{names}`）。

#### Scenario: 英文界面能力行

- **WHEN** `--locale en` 打开设置 → 大模型 tab
- **THEN** 5 行能力标题为 `Photo quality score` / `Editing suggestions` / `Smart filter` / `Photo Q&A` / `AI tagging (custom model)`，短描述为英文（无残留中文）

### Requirement: `llmHint` 与 `agentConnection` 双语

- `lib/llmHint.ts`：`llmHint(code, message, locale: Locale = getLocale())` → `HINT_KEYS` 9 个 `llm.hint.*` 的 `translate(locale, key)`；未知 code 回退原始 `message`；4 个调用点（`App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog`）不改（默认 `getLocale()`）。
- `agentConnection.ts`：`deriveAgentConnection(enabled, library, audit, locale: Locale = getLocale())` → `connDisabled` / `connNoLibrary` / `connReadyIdle` / `connReadyLast`（`{ time, tool }`）；`explainAgentError(error, locale = getLocale())` → `AGENT_ERROR_KEYS`（8 个 `settings.agent.error.*`）→ `translate`，未知回退 `settings.agent.callFailed`；新增导出 `agentErrorKey(code: string): MessageKey`（AgentPanel 错误码 tooltip 用 `t(agentErrorKey(code))`）；`findLastSuccess` / `formatClock` 不动；默认 locale = `'zh-CN'`（vitest 下 `getLocale()` 默认值）→ 既有 `agentConnection.test.ts` 0 改动。
- 新增 `llmHint.test.ts`（2 用例）；`agentConnection.test.ts` +1 英文用例。

#### Scenario: 英文错误提示

- **WHEN** `llmHint('auth', 'raw', 'en-US')` / `llmHint('unknown', 'raw message', 'en-US')`
- **THEN** 英文提示（含 `API key`）/ 原样 `raw message`
- **WHEN** `deriveAgentConnection(false, null, null, 'en-US').text`
- **THEN** `External connections are off`

### Requirement: 英文基线扩到 6 场景（+19 / 21 / 22）

- `tests/visual/baseline-en/` 新增 `19-agent-write-confirm.png`（英文写确认弹窗 + 背景英文 Agent 页）、`21-settings-llm.png`（大模型页顶部）、`22-settings-agent.png`（AI 助手接入页顶部）；`manifest.json` 6 条（`01-welcome` / `05-settings` / `08-onboarding-steps` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent`，`locale: "en-US"`）。
- 人工复核 19 / 21 / 22：大模型页与 AI 助手接入页英文完整（能力标题 / 短描述 / 错误码 tooltip 均英文，无残留中文）、无横向溢出；背景侧栏 / 顶栏中文属预期（6-F）。

#### Scenario: 6 场景英文基线通过

- **WHEN** `npm run update:screenshots:en` 并人工复核 19 / 21 / 22 后 `npm run check:screenshots:en`
- **THEN** 6 场景 0 差异；`npm run check:screenshots`（中文）22 场景 0 差异且旧 20 张 PNG（含 19）0 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（124 key → 339 key）

- 原：124 key（6-A 8 + 6-B 61 + 6-C 55）。
- 新：**339 key**（追加 6-D 215）；`zh-CN.ts` 128 → ≈343 非空 / `en-US.ts` 139 → ≈354 非空；`i18n.test.ts` key 数 339。

### Requirement: `check:i18n` 基线下调（281 文件 / 4,611 行 → 约 267 / 约 4,415）

- `node scripts/check-i18n.mjs --update` 只降：移出 13 个清零文件（`Llm*` × 7、`AgentPanel`、`AgentAuditSection`、`agentConnection.ts`、`useLlmUsage`、`useAgentAccess`、`lib/llmHint.ts`，共 131 行）；`useLlmSettings.ts` 9 → 1（`'自定义'` vendor 数据兜底）；`settings/copy.ts` 102 → ≈45（删 LLM 组 21 行 + AGENT 组 36 行）；`settingsCopy.test.ts` 改写后 ≤45；`agentConnection.test.ts` 17 → 17（新增英文用例无中文行）；`llmText.ts` / `llmHint.test.ts` 0 中文不进基线；以实际为准。

### Requirement: i18n 域硬约束（追加 6-D 条）

- **只迁大模型页 + AI 助手接入页 + `llmHint` / `agentConnection` / 3 hooks**：语义 / 存储 / 关于三页与 hooks、`App.tsx`、`AdviceDialog` / `StudyTab` / `SmartFilterDialog`、`SettingsDialog` / 外观 / 壳、`ui/*`、`src/main/**` 0 diff。
- **`copy.ts` 只删 38 个 LLM / AGENT 导出**（`AGENT_ERROR_CODES` + `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字保留）；`settingsCopy.test.ts` 改写但中文行 ≤45。
- **`shared/llm.ts` 0 diff**：`LLM_MODEL_PRESETS` 的 `label` / `vendor`（数据与品牌名）保留到 P3；`useLlmSettings` 的 `'自定义'` vendor 数据兜底不随语言变。
- **渲染层映射能力标题**（`llmText.ts`）而不是改主进程 `title`；`llmHint` / `agentConnection` 用 `locale: Locale = getLocale()` 默认参数保持调用点 0 diff。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 字典 339 key（新增 215 与 §3.1 逐字一致、占位符一致、en 无 CJK 无撇号）；新增 key 都被非测试源码使用（I2 = 0）。
- [ ] `llmText.ts` 两映射表 5+5；`llmHint` / `agentConnection` 默认 `getLocale()`；`llmHint.test.ts` 2 用例、`agentConnection.test.ts` +1 全过。
- [ ] `copy.ts` 仅删 38 个 LLM / AGENT 导出；`AGENT_ERROR_CODES` + 其余组逐字不动；`settingsCopy.test.ts` 改写后全过且中文行 ≤45。
- [ ] `check:i18n` 基线经 `--update` 只降（报实际文件 / 行数）；`check:i18n` 与 `--self-test` 通过。
- [ ] 中文 22 场景（新增 21 / 22 各单场景 `--update --scene` 生成；旧 20 张 PNG 0 diff）；英文 6 场景（+19 / 21 / 22）人工复核 + `check:screenshots:en` 0 差异。
- [ ] `typecheck` / `test`（98 文件 ≥722）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上调）/ `check:i18n` / `build` 全绿。
