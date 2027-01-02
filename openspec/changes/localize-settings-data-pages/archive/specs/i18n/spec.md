# Delta 规格 · i18n（localize-settings-data-pages）

> 变更类型：MODIFIED + ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-E · i18n 设置域三段）。字典 339 → **593 key**（新增 254：`settings.semantic.*` 90 + `settings.storage.*` 102 + `settings.about.*` 62）；**字典由单文件拆为「入口 + 领域分片」**（`zh/{common,settings-ai,settings-data}.ts` + `en/*`，入口 `.ts` 后缀相对导入，各文件 ≤350 非空——R3 新文件上限）；嵌入模型元数据按模型 id 映射字典（新增 `settings/semanticText.ts`）；`metricsView.ts` 的 `metricsLines(report, locale = getLocale())` 双语；`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`（5 key）；`settings/copy.ts` 剩余 47 个中文导出清零并**删除文件**（`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`）；`check:i18n` 基线下调（268 文件 / 4,406 行 → 约 253 / 约 4,18x，以实际为准）；英文基线 6 → **10 场景**（+`18-about-metrics` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about`）。

---

## ADDED Requirements

### Requirement: 字典分片（入口 + `zh/*` / `en/*` 纯数据分片）

- **为什么**：`zh-CN.ts`（343 非空）/ `en-US.ts`（347 非空）逼近 R3「非快照文件非空行 ≤350」上限；6-E 再 +254 key 必然超限。守卫不放宽（不改 `check-architecture.mjs`、不向 `architecture-baseline.json` 新增字典条目）。
- **结构**：
  - `src/shared/i18n/zh/common.ts`（`export const zhCommon = { … } as const`，既有 6-A/B/C 124 key）、`zh/settings-ai.ts`（`zhSettingsAi`，既有 6-D 215 key）、`zh/settings-data.ts`（`zhSettingsData`，6-E 新增 254 key，§3.1 A–N 顺序）；`en/common.ts`（`enCommon`）/ `en/settings-ai.ts`（`enSettingsAi`）/ `en/settings-data.ts`（`enSettingsData`）键序一一对应；分片文件**无任何 import、无运行时代码**；既有 339 key 值 / 相对顺序 0 改动（只搬家）。
  - `zh-CN.ts`（入口，≈14 非空）：`import { zhCommon } from './zh/common.ts'` + `zhSettingsAi` + `zhSettingsData`；`export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData } as const`；`export type MessageKey = keyof typeof zhCN`。
  - `en-US.ts`（入口，≈14 非空）：`import type { MessageKey } from './zh-CN'` + 3 个 en 分片 `.ts` import；`export const enUS: Record<MessageKey, string> = { ...enCommon, ...enSettingsAi, ...enSettingsData }`。
  - 相对导入**必须带 `.ts` 后缀**（Node 22 原生 `import()` 解析）；`tsconfig.json` 增 `"allowImportingTsExtensions": true`（`noEmit: true` 下合法，仅 1 行）。
- **兼容**：`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式**全部不变**（`check-i18n.mjs` 0 改动：动态 `import` 入口组合出 593 key；I3 扫描排除 `src/shared/i18n/` 目录 → 分片不进裸中文基线）；`as const` 展开保留字面量 key / 值类型（`MessageKey` 仍为 593 个字面量 key 联合，`t('typo')` 仍 typecheck 报错）；en 缺 key 由 `enUS: Record<MessageKey, string>` 拦截，多 key / 跨分片重复由 I1（zh / en key 集合一致）与 `i18n.test.ts` 的精确 key 数（593）兜底。
- **范围**：`zh-CN.ts` 的「无任何 import」不变式改为「只 import 同目录 `zh/*.ts` 纯数据分片（分片无任何 import）」；新增文件 6 个（非测试源码 306 → **312**）；后续 6-F/G/H 新增 key 继续加新分片文件并在入口展开，单文件始终 ≤350。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`（`check-i18n.mjs` 同款加载）
- **THEN** `Object.keys(zhCN).length === 593`、`Object.keys(enUS).length === 593`，key 集合一致；`zhCN['settings.semantic.purpose'] === '管理本机语义模型、人像检测与自动归类范围。'`
- **WHEN** `npm run check:architecture`
- **THEN** 入口与 6 个分片非空行均 ≤350；非测试源码 312 文件、快照 29 不变；零违规
- **WHEN** `npm run build` / `npx vitest run`
- **THEN** `.ts` 后缀分片导入在 electron-vite 打包与 Vitest 下均可解析

### Requirement: 字典第五批 key（语义搜图页 + 存储位置页 + 关于页 + `metricsView` + 限档）

- `zh/settings-data.ts` / `en/settings-data.ts` 新增 **254** 个 key（总 **593**），全文以 proposal §3.1 表为准（A 语义文案 12 / B `SemanticPanel` 29 / C 模型元数据 8 / D `SemanticCategoriesSection` 13 / E `SemanticScopeSection` 12 / F 语义 hooks 16 / G 存储文案 9 / H `StoragePanel` 41 / I `StorageDataSection` 8 / J 限档 5 / K 存储 hooks 39 / L 关于文案 30 / M `AboutPanel` 28 / N `useAboutSettings` 4）；既有 339 key 逐字搬入 `common`（124）/ `settings-ai`（215）分片（值 / 相对顺序 0 改动）。
- 硬性口径：**zh 值必须与现有源码字面量 / `copy.ts` 常量 / 主进程 `EMBEDDING_MODELS` 字段逐字一致**（chinese-clip：`中文原生、体积小；语义检索稳，零样本分类一般` / `强` / `快` / `中文物体 / 场景`；siglip2：`多语言，通用基准更强；本地图库实测中文类目弱于 Chinese-CLIP，建议只做对比` / `弱` / `中` / `多语言 / 零样本分类`）；三处 JSX 空白：`scopeSummary` zh = `当前有 {count}在范围内（星级：{rating}；文件夹：{folders}）`（`{count}` 后无空格）、`portraitSourceNote` zh 的 `.onnx` 后有**一个空格**（折行合并）、`xmpSection` 图标后空格保留在 JSX 里；占位符 zh / en 同集合；en 无 CJK、**无撇号**、无中文标点（引号 `"…"`）；可能为 1 的计数名词用 `photo(s)` / `file(s)` / `day(s)` / `backup(s)`；计数型统计行用 `Key: value` 结构；`settings.storage.limit.{1gb,2gb,5gb,10gb}` zh = en（`1 GB` / `2 GB` / `5 GB` / `10 GB`）；既有 339 key 内容与顺序不动。
- 命名：`settings.semantic.*`（`model.<chineseClip|siglip2>.{note,zhStrength,speed,bestFor}` / `model*` / `portrait*` / `autoIndex*` / `category*` / `scope*` / `msg*` / `confirm*`）；`settings.storage.*`（`limit.*` / `msg*` / `confirm*` / `tier*` / `xmp*` 等）；`settings.about.*`（`metrics*` / `update*` / `dir*` / `msg*` 等）。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'settings.semantic.scopeSummary', { count: '12 / 24 张', rating: '不限', folders: '全部' })`
- **THEN** `当前有 12 / 24 张在范围内（星级：不限；文件夹：全部）`
- **WHEN** `translate('en-US', 'settings.about.metricsLaunches', { total: 12, activeDays: 4, d1: 'Yes', d7: 'Yes' })`
- **THEN** `Launches 12 · active days 4 · D1 return Yes · D7 return Yes`
- **WHEN** `translate('zh-CN', 'settings.storage.limit.unlimited')` / `translate('en-US', 'settings.storage.limit.unlimited')`
- **THEN** `不限` / `Unlimited`

### Requirement: 嵌入模型元数据映射（`src/renderer/src/components/settings/semanticText.ts`）

- 主进程 `EMBEDDING_MODELS` 的 `note` / `zhStrength` / `speed` / `bestFor` 仍为中文数据（不改 `src/main/**`）；渲染层新增 `semanticText.ts`：
  - `MODEL_NOTE_KEY: Record<EmbeddingModelId, MessageKey>` → `settings.semantic.model.{chineseClip,siglip2}.note`；
  - `MODEL_ZH_STRENGTH_KEY` → `.zhStrength`；`MODEL_SPEED_KEY` → `.speed`；`MODEL_BEST_FOR_KEY` → `.bestFor`（均 2 项，key 全为字面量）。
- 消费：`SemanticPanel`（模型说明行 + 三枚取舍标签 `{metaZh} {zhStrength}` / `{metaSpeed} {speed}` / `{metaBestFor} {bestFor}`）；`SemanticPanel` 仍渲染主进程给的 `label`（品牌名 `Chinese-CLIP` / `SigLIP 2`）与 `bytes` / `dim` / `indexed` / `total`。
- 新增 `semanticText.test.ts`（2 用例，英文用例名、无裸中文）。

#### Scenario: 英文语义搜图页模型卡片

- **WHEN** `--locale en` 打开设置 → 语义搜图 tab
- **THEN** Chinese-CLIP 卡：`In use` · `Native Chinese model, small download; reliable semantic search, average zero-shot classification` · `Chinese Strong` / `Speed Fast` / `Best for Chinese objects / scenes`；SigLIP 2 卡：`Not downloaded` · 英文说明 · `Chinese Weak` / `Speed Medium` / `Best for Multilingual / zero-shot classification`；无残留中文

### Requirement: `metricsView` 双语（`src/renderer/src/components/settings/metricsView.ts`）

- `metricsLines(report: MetricsReport, locale: Locale = getLocale()): MetricsLine[]`：默认 `getLocale()`（`zh-CN`）→ 既有 9 条用例与 `AboutPanel` 旧调用 0 改动；`AboutPanel` 显式传 `locale`（`useI18n()`）。
- 6 行模板：`metricsLaunches`（`{ total, activeDays, d1, d7 }`；`d1/d7` = `replyMark(value, locale)` → `metricsPending` / `metricsYes` / `metricsNo`）、`metricsStartupEmpty` / `metricsStartup`（`{ firstMs, medianMs }`）、`metricsImports`（`{ started, completed, itemsAdded }`，`started/completed` 取 `metricsStarted` / `metricsNotStarted` / `metricsCompleted` / `metricsNotCompleted`）、`metricsCull`（`{ started, completed }`）、`metricsPickbook`（`{ exports, replyRate }`；`replyRate` null → `metricsReplyNone`，否则 `Math.round(rate * 100)%`）、`metricsPalette`（`{ opened, executed }`）。
- 文件内无裸中文字面量（既有源码扫描用例继续断言）；`metricsView.test.ts` +1 英文用例。

#### Scenario: 英文本地使用统计 6 行

- **WHEN** `metricsLines(baseReport(), 'en-US')`
- **THEN** `Launches 12 · active days 4 · D1 return Yes · D7 return Yes` / `Startup: first 900 ms · median 900 ms` / `First import: Started · Completed (24 photos in total)` / `Culling · started: 2 · completed: 1` / `Pickbook · generated: 3 · reply rate 33%` / `Command palette · opened: 7 · executed: 4`

### Requirement: `THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`

- `src/shared/thumbs.ts`：`THUMB_CACHE_LIMIT_OPTIONS: Array<{ value: number; labelKey: MessageKey }>`（`0` → `settings.storage.limit.unlimited`、`1024` → `limit.1gb`、`2048` → `limit.2gb`、`5120` → `limit.5gb`、`10240` → `limit.10gb`）；数值 / 顺序 / `THUMB_CACHE_LIMIT_DEFAULT = 2048` 不变。
- `useStorageSettings.limitLabel(mb)` 与 `StoragePanel.limitOptions` 改 `t(option.labelKey)`；`thumbs.test.ts` +1 英文用例；`src/main/thumbs.ts` 与 `settings.ts` 的 `0 = 不限` 注释与逻辑不动。

#### Scenario: 英文限档下拉与消息

- **WHEN** `--locale en` 存储位置页限档消息 `t('settings.storage.msgLimitSet', { label: t('settings.storage.limit.unlimited') })`
- **THEN** `Limit set to Unlimited`（zh 仍 `上限已设为 不限`）

### Requirement: 英文基线扩到 10 场景（+18 / 23 / 24 / 25）

- `tests/visual/baseline-en/` 新增 `18-about-metrics.png`（关于页底部 6 行英文统计 + 英文按钮 + 英文卸载提示）、`23-settings-semantic.png`（语义搜图页顶部）、`24-settings-storage.png`（存储位置页滚到底：数据管理与备份恢复 + 折叠高级设置 + 写入 .xmp 尾部；**不得出现运行期路径**）、`25-settings-about.png`（关于页顶部）；`manifest.json` **10 条**（`01` / `05` / `08` / `18` / `19` / `21` / `22` / `23` / `24` / `25`，`locale: "en-US"`）。
- 人工复核 18 / 23 / 24 / 25：语义搜图页（模型说明 / 取舍标签 / 人像段）、存储位置页尾部、关于页顶部（版本 / 诊断 / 统计 6 行）英文完整、无残留中文、无横向溢出；背景侧栏 / 顶栏中文属预期（6-F）。

#### Scenario: 10 场景英文基线通过

- **WHEN** `npm run update:screenshots:en` 并人工复核 18 / 23 / 24 / 25 后 `npm run check:screenshots:en`
- **THEN** 10 场景 0 差异；`npm run check:screenshots`（中文）25 场景 0 差异且旧 22 张 PNG（含 18）0 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（339 key → 593 key；单文件 → 入口 + 领域分片）

- 原：339 key（6-A 8 + 6-B 61 + 6-C 55 + 6-D 215）；`zh-CN.ts` 343 非空 / `en-US.ts` 347 非空（单文件、`zh-CN.ts` 无任何 import）。
- 新：**593 key**（追加 6-E 254）；`zh-CN.ts`（≈14）+ `zh/{common,settings-ai,settings-data}.ts`（≈127 / ≈218 / ≈257）与 `en-US.ts`（≈14）+ `en/{common,settings-ai,settings-data}.ts`（≈133 / ≈218 / ≈257）；入口只 import 同目录分片（`.ts` 后缀），分片无任何 import；`zh-CN.ts` 仍导出 `zhCN`（`as const`）与 `MessageKey`，`en-US.ts` 仍 `Record<MessageKey, string>`；`tsconfig.json` +`"allowImportingTsExtensions": true`；`i18n.test.ts` key 数 593。

### Requirement: `check:i18n` 基线下调（268 文件 / 4,406 行 → 约 253 / 约 4,18x）

- `node scripts/check-i18n.mjs --update` 只降：移出 **15** 个文件（`settings/copy.ts` 47（已删除）+ `shared/thumbs.ts` 1 + `SemanticPanel` 26 + `SemanticCategoriesSection` 14 + `SemanticScopeSection` 9 + `StoragePanel` 38 + `StorageDataSection` 6 + `AboutPanel` 28 + `useSemanticModels` 11 + `useSemanticCategories` 5 + `useStorageSettings` 13 + `useXmpSettings` 16 + `useConfigTransfer` 6 + `useAboutSettings` 4，共 224 行）；`settingsCopy.test.ts` 34 → ≤34；`metricsView.test.ts` 31 → 31；`thumbs.test.ts` 12 → 12；`semanticText.ts` / `semanticText.test.ts` / `metricsView.ts` 0 中文不进基线；以实际为准。

### Requirement: i18n 域硬约束（追加 6-E 条）

- **只迁语义搜图 / 存储位置 / 关于三页 + 7 hooks + `metricsView.ts` + `thumbs.ts` 限额选项**：`src/main/**`、`shared/llm.ts`、`shared/types.ts`、`shared/skins.ts`、`App.tsx`、`SettingsDialog` / 外观 / 大模型 / AI 助手接入、`ui/*`、`shared/i18n/index.ts`、`shared/i18n/intl.ts`、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`scripts/architecture-baseline.json` 0 diff（例外仅 `AgentPanel.tsx` import 1 行 / `agentConnection.ts` 新增 `AGENT_ERROR_CODES` / `thumbs.ts` 限额选项 / 字典入口改分片组合 + 6 分片 / `tsconfig.json` +1 行）。
- **字典分片**：R3 350 上限不得放宽（不改守卫、不向快照新增字典条目）；入口与 6 分片均 ≤350 非空；分片无 import / 运行时代码；入口 `.ts` 后缀相对导入；既有 339 key 逐字搬家（值 / 顺序 0 改动）；非测试源码 306 → 312。
- **`copy.ts` 清零删文件**：47 个中文导出全部迁入字典；`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`（8 个 code 值 / 顺序逐字不变）；settings 目录 `from './copy'` 0 命中；`agentConnection.ts` 其余 0 改动；`AgentPanel.tsx` 仅 import。
- **主进程数据保留**：`EMBEDDING_MODELS` 的 `note` / `zhStrength` / `speed` / `bestFor` 中文数据保留，渲染层按模型 id 映射字典（`semanticText.ts`，同 6-D `llmText.ts` 法）；`THUMB_CACHE_LIMIT_OPTIONS` 数值与顺序不变。
- **`metricsLines(report, locale = getLocale())`** 默认参数保持旧调用点与既有 9 条用例 0 diff；`metricsView.ts` 无裸中文。
- **`25-settings-about` 显示 `版本 0.10.1`**（随 `package.json`，发版 bump 后需单场景重录，记观察）；**`23-settings-semantic`** 依赖仓库开发模型目录 `models/chinese-clip`（`model_quantized.onnx` 190,842,404 B / `vocab.txt` 109,540 B），缺失不得录基线；**`24-settings-storage`** 只截滚到底的静态尾部（顶部含 `.smoke/visual-<时间戳>` 运行期路径，不入基线）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 字典分片：入口 `zh-CN.ts` / `en-US.ts`（≈14 非空，只 import 同目录分片、`.ts` 后缀）+ `zh/{common,settings-ai,settings-data}.ts` + `en/*`（均 ≤350 非空、无任何 import）；`tsconfig.json` 仅 +`"allowImportingTsExtensions": true`；`node -e "import('./src/shared/i18n/zh-CN.ts')"` 读出 593 key；`shared/i18n/index.ts` / `scripts/check-i18n.mjs` 0 diff；既有 339 key 逐字搬家（值 / 相对顺序 0 改动）。
- [ ] 字典 593 key（新增 254 与 §3.1 逐字一致、占位符一致、en 无 CJK 无撇号无中文标点）；新增 key 都被非测试源码使用（I2 = 0）。
- [ ] `semanticText.ts` 四张映射表（8 key）；`metricsView.ts` 默认 `getLocale()` 且无裸中文；`THUMB_CACHE_LIMIT_OPTIONS` 5 个 `labelKey`；`semanticText.test.ts` 2 用例、`metricsView.test.ts` +1、`thumbs.test.ts` +1 全过。
- [ ] `copy.ts` 已删除；`AGENT_ERROR_CODES` 在 `agentConnection.ts`；`AgentPanel.tsx` 仅 import；`settingsCopy.test.ts` 改写后全过且中文行 ≤34。
- [ ] `check:i18n` 基线经 `--update` 只降（报实际文件 / 行数）；`check:i18n` 与 `--self-test` 通过。
- [ ] 中文 25 场景（新增 23 / 24 / 25 各单场景 `--update --scene` 生成；旧 22 张 PNG 0 diff）；英文 10 场景（+18 / 23 / 24 / 25）人工复核 + `check:screenshots:en` 0 差异。
- [ ] `typecheck` / `test`（99 文件 ≥726）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**312** 文件、快照 29 不上调、入口与分片均 ≤350）/ `check:i18n` / `build` 全绿。
