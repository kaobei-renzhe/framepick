# Change 提案 · localize-settings-data-pages（批次 6-E · i18n 设置域三段：语义搜图页 + 存储位置页 + 关于页 + `copy.ts` 清空 + 截图场景 23 / 24 / 25 与 18 英文化）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P1 设置域**最后一段**。6-C 已把「设置壳 + 外观页」迁完并立下设置域范式（`settings.<页>.<camelCase>`、`copy.ts` 按组迁出、数据表 `…Key: MessageKey`、设置页稳定钩子 `data-settings-tab` / `#settings-close`）；6-D 已迁完「大模型页 + AI 助手接入页」（`llmText.ts` 按能力 id 映射字典、`llmHint` / `agentConnection` 带默认 `locale = getLocale()`）。本篇沿用同一范式迁**语义搜图页**（3 组件 + 2 hooks + 嵌入模型元数据映射）、**存储位置页**（2 组件 + 3 hooks + `THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'`）、**关于页**（`AboutPanel` + `metricsView.ts` + `useAboutSettings`），把 `copy.ts` 剩余 47 个中文导出清零并**删除文件**（`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`），并给设置页补 3 个截图场景（`23-settings-semantic` / `24-settings-storage` / `25-settings-about`）与 `18-about-metrics` 英文化。
> **批次 6 拆法（现行 8 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ 6-B `localize-welcome-onboarding` ✅（`c6be410`）→ 6-C `localize-settings-shell-appearance` ✅（`22ecf03`）→ 6-D `localize-settings-ai-pages` ✅（`6efb32e`）→ **6-E `localize-settings-data-pages`（本篇）** → 6-F `localize-shell-chrome` → 6-G `localize-main-flows` → 6-H `localize-content-data`（含主进程 `legacyModel()` 的 `'默认模型'` / `'自定义'`、`LLM_MODEL_PRESETS`、标签 / AI 提示词 / 清单模板 / XMP / 预设数据中文默认值）→ 6-I `i18n-acceptance`。**批次 6 全部完成（6-I）前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-D 归档后 HEAD（**`6efb32e`**）；工作区干净；测试 **98 文件 / 722 用例**；中文截图 **22 场景** + 英文基线 **6 场景**（01 / 05 / 08 / 19 / 21 / 22）；`check:i18n` 基线 **268 文件 / 4,406 行**、字典 **339 key**（`zh-CN.ts` 343 / `en-US.ts` 347 非空）；非测试源码 **306** 文件、快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **设置域最后一块拼图**：6-D 之后设置六页只剩「语义搜图 / 存储位置 / 关于」三页未迁。这三页的 `copy.ts` 导出占剩余 47 个中文行的全部（SEMANTIC 12 + STORAGE 9 + ABOUT 26），三个 panel + 两个 section 组件 + 7 个 hooks 也有大量内联中文与模板消息（约 150 行）。迁完本篇，**设置域 100% 双语**，`copy.ts` 清零删文件。
- **主进程数据仍是中文，渲染层按 id / key 映射（同 6-D `llmText.ts` 做法）**：
  - `src/main/clip/models.ts` 的 `EMBEDDING_MODELS`（`note` / `zhStrength` / `speed` / `bestFor` 为中文）经 `listEmbeddingModels()` 返回 `EmbeddingModelInfo`；渲染层新增 `settings/semanticText.ts` 四张 `Record<EmbeddingModelId, MessageKey>` 映射表按模型 id 取字典，**不改主进程**。不映射的话英文「语义搜图」页会残留「中文原生、体积小… / 强 / 快 / 中文物体 / 场景」等中文。
  - `THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'` 改为 `labelKey: MessageKey`（`settings.storage.limit.*` 5 个 key，与 6-C `THUMB_QUALITY_OPTIONS` 的 `labelKey` 写法一致），`useStorageSettings.limitLabel` 与 `StoragePanel` 下拉改 `t(labelKey)`。
  - `metricsView.ts` 是纯函数模块（非组件）：`metricsLines(report, locale: Locale = getLocale())`，内部 `translate(locale, 'settings.about.metrics*')`；默认 `getLocale()` 让既有 9 条用例与 `AboutPanel` 调用 0 diff，另加英文用例。
- **`copy.ts` 清零删文件**：47 个中文导出迁完后只剩 `AGENT_ERROR_CODES`（8 个错误码字符串，非文案）。按「文案集中存放」的立身之本，`AGENT_ERROR_CODES` 迁到已有 `AGENT_ERROR_KEYS` 的 `agentConnection.ts`，`AgentPanel.tsx` 仅改 1 行 import，然后删除 `copy.ts`（`src` 中 `from './copy'` 的 settings 引用归零）。
- **字典必须分片（架构守卫 350 行上限）**：`zh-CN.ts`（343 非空）/ `en-US.ts`（347 非空）已逼近 R3「非快照文件非空行 ≤350」上限，6-E 再 +254 key 必然超限；守卫不得放宽（不改脚本 / 不新增快照条目）。本篇把字典拆成「入口 + 领域分片」：`src/shared/i18n/zh/{common,settings-ai,settings-data}.ts` 与 `en/{common,settings-ai,settings-data}.ts`（各 ≤350 非空），`zh-CN.ts` / `en-US.ts` 保留原路径与导出（`zhCN` / `MessageKey` / `enUS`），改为 `{ ...part } as const` 组合 + **`.ts` 后缀相对导入**；`tsconfig.json` 增 `"allowImportingTsExtensions": true`（`noEmit: true` 下合法；已在仓库实探：Node 22 原生 `import()`、`tsc --noEmit`、Vitest/Vite 均能解析 `.ts` 后缀导入，`as const` 展开保留字面量 key / 值类型）。`zh-CN.ts` 的「无任何 import」不变式收紧为「只 import 同目录 `zh/*.ts` 纯数据分片（分片无任何 import）」；`index.ts` / `i18n.test.ts` / `check-i18n.mjs` / `check-screenshots.mjs` 的导入路径与加载方式全部不变（`check-i18n.mjs` 0 改动，字典目录本就被 I3 扫描排除）；后续 6-F/G/H 新增 key 继续加新分片文件，单文件永不超 350。
- **视觉证据补齐三页 + 18 英文化**：目前 05 只覆盖外观 tab，18 只覆盖关于页底部；语义 / 存储 / 关于三页的顶部没有场景。本篇新增 `23-settings-semantic`（语义搜图页顶部）、`24-settings-storage`（存储位置页**滚到底**）、`25-settings-about`（关于页顶部），并给 `18-about-metrics` 加英文基线 → 中文 22 → **25 场景**、英文 6 → **10 场景**（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）。
  - **存储页顶部为什么不截**：`图库目录` 显示 `storage.library`，截图运行目录是 `.smoke/visual-<ISO 时间戳>/userData/Library`（每次运行都变）→ 顶部像素不可能稳定。沿用 18 的「等布局稳定 → 连滚三帧到底 → 断言最大滚动位」做法只截尾部（数据管理与备份恢复区 + 折叠的高级设置 + 写入 .xmp 尾部，全部静态文案），并在场景 `state` 里写明。
- **中文一个字都不能变**：字典 zh 值逐字复制现有字面量 / `copy.ts` 常量 / 主进程 `EMBEDDING_MODELS` 字段（JSX 折行按渲染结果合并为空格）→ 中文既有 22 场景 0 差异，新增 23 / 24 / 25 首录中文基线。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（343 → ≈14 非空） | 改为入口文件：`import { zhCommon } from './zh/common.ts'` + `zhSettingsAi` + `zhSettingsData`；`export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData } as const`；`export type MessageKey = keyof typeof zhCN`；注释改为「只 import 同目录 `zh/*` 分片」；原 339 key 逐字搬入分片（§3.2 代码） |
| **新增** `src/shared/i18n/zh/common.ts`（≈127）/ `zh/settings-ai.ts`（≈218）/ `zh/settings-data.ts`（≈257） | 纯数据分片（无任何 import）：`zhCommon`（现有 6-A/B/C 124 key）/ `zhSettingsAi`（现有 6-D 215 key）/ `zhSettingsData`（本篇新增 254 key，按 §3.1 A–N 顺序）；均 `export const … = { … } as const`；既有 339 key 值与相对顺序 0 改动 |
| `src/shared/i18n/en-US.ts`（347 → ≈14 非空） | 改为入口文件：`import type { MessageKey } from './zh-CN'` + `import { enCommon } from './en/common.ts'` + `enSettingsAi` + `enSettingsData`；`export const enUS: Record<MessageKey, string> = { ...enCommon, ...enSettingsAi, ...enSettingsData }` |
| **新增** `src/shared/i18n/en/common.ts`（≈133）/ `en/settings-ai.ts`（≈218）/ `en/settings-data.ts`（≈257） | 英文分片（无任何 import）：`enCommon` / `enSettingsAi` / `enSettingsData`，键序与 zh 分片一一对应；en 新增 254 key 按 §3.1 表 en 列逐字写入 `en/settings-data.ts` |
| `tsconfig.json`（+1 行） | `compilerOptions` 在 `"noEmit": true` 后新增 `"allowImportingTsExtensions": true`（`.ts` 后缀相对导入所需，仅此 1 行） |
| **新增** `src/renderer/src/components/settings/semanticText.ts`（≈28 非空） | `import type { EmbeddingModelId } from '@shared/types'` + `import type { MessageKey } from '@shared/i18n'`；四张表：`MODEL_NOTE_KEY` / `MODEL_ZH_STRENGTH_KEY` / `MODEL_SPEED_KEY` / `MODEL_BEST_FOR_KEY`，均为 `Record<EmbeddingModelId, MessageKey>`，每张 2 项（`'chinese-clip'` → `settings.semantic.model.chineseClip.*`，`siglip2` → `settings.semantic.model.siglip2.*`）；key 全为字面量（I2 需要）；无中文 |
| `SemanticPanel.tsx`（205 → ≤240） | `const { t } = useI18n()`；删除 `./copy` import，改引 `semanticText.ts` 四张表；`PanelIntro` → `purpose`；Section `modelSection`；徽标 `badgeActive` / `badgeNotDownloaded`；体积与维度 `t('settings.semantic.modelMeta', { size: formatBytes(model.bytes), dim: model.dim })`；模型说明 `t(MODEL_NOTE_KEY[model.id])`；取舍标签三行改为 `[[t('settings.semantic.metaZh'), t(MODEL_ZH_STRENGTH_KEY[model.id])], [t('settings.semantic.metaSpeed'), t(MODEL_SPEED_KEY[model.id])], [t('settings.semantic.metaBestFor'), t(MODEL_BEST_FOR_KEY[model.id])]]`（渲染结构 `{key} {value}` 不变）；`indexedCount`（`{ indexed, total }`）；按钮 `useThisModel` / `downloading` · `downloadAndUse`；加载 `loading`；人像段：`portraitSection` + 徽标 `badgeReady` / `badgeNotImported` + hint `portraitHint` + `processing` · `chooseFile` + `remove` + `portraitFileMeta`；自动索引段：`autoIndexSection` / `autoIndexLabel` / `autoIndexDesc`（原 `SEMANTIC_AUTO_INDEX_DESC`）/ `autoIndexToggleOff` · `autoIndexToggleOn`；Collapsible 四块标题 `modelDetailTitle` / `portraitScopeTitle` / `autoIndexDetailTitle` / `categoryDetailTitle` 与说明 `modelDetail` / `portraitScope` / `portraitSourceNote`（**JSX 折行合并为单空格**，见 §3.1 核对）/ `autoIndexDetail` / `categoryDetail`；`modelMsg` / `portraitMsg` 原样渲染 hook 返回值 |
| `SemanticCategoriesSection.tsx`（147 → ≤170） | `const { t } = useI18n()`；Section `categorySection`；hint 改 `const count = tagCategories ? `${tagCategories.length} / ${TAG_CATEGORY_LIMIT}` : '…'` → `t('settings.semantic.categoryHint', { count })`；说明 `categoryDesc`；加载 `loading`；输入框 `aria-label` `categoryNameAria`（两处）；按钮 `save` / `cancel` / `rename` / `delete` / `add`；删除按钮 `title` `categoryKeepOneTitle` / `categoryDeleteTitle`；placeholder `t('settings.semantic.categoryPlaceholder', { max: TAG_CATEGORY_NAME_LIMIT })`；新增按钮 `title` `t('settings.semantic.categoryLimitTitle', { max: TAG_CATEGORY_LIMIT })` / `categoryAddTitle` |
| `SemanticScopeSection.tsx`（95 → ≤120） | `const { t } = useI18n()`；Section `scopeSection`；星级 chip 首项 `label: t('settings.semantic.scopeAllPhotos')`；Notes `scopeDesc` / `scopeVisibleDesc`；汇总行改单条 `t('settings.semantic.scopeSummary', { count, rating, folders })`：`count = scoreCounts ? t('settings.semantic.scopeCount', { matched, total }) : t('settings.semantic.loading')`、`rating = scoreMinRating ? t('settings.semantic.scopeRatingAtLeast', { n: scoreMinRating }) : t('settings.semantic.scopeRatingAny')`、`folders = (scopeFolders ?? []).length > 0 ? t('settings.semantic.scopeFolderCount', { count: (scopeFolders ?? []).length }) : t('settings.semantic.scopeFolderAll')`（zh 渲染 = `当前有 12 / 24 张在范围内（星级：≥ 3 星；文件夹：2 个）`，见 §3.1 核对）；`scopeFolderSection`；`scopeAllFolders`；folder chip `title={t('settings.semantic.folderChipTitle', { name: folder.name, count: folder.count })}`；空态 `scopeNoFolders`；`scopeFolderDesc` |
| `useSemanticModels.ts`（143 → ≤170） | `const { t } = useI18n()`；`switchModel`：`status.total > status.indexed ? t('settings.semantic.msgSwitchedRebuild', { label, n: status.total - status.indexed }) : t('settings.semantic.msgSwitchedReady', { label })`、catch `t('settings.semantic.msgSwitchFailed', { message: explainError(error) })`；`downloadAndSwitchModel`：成功 `t('settings.semantic.msgDownloadedSwitched', { label: model.label })`、catch `t('settings.semantic.msgDownloadFailed', { message: explainError(error) })`；`useExistingModel` confirm：`t('settings.semantic.confirmSwitchTitle', { label: model.label })` + `t('settings.semantic.confirmSwitchBody')`；`importPortraitModel` 成功 `t('settings.semantic.portraitImported')`；`removePortraitModel` confirm：`t('settings.semantic.confirmRemovePortraitTitle')` + `t('settings.semantic.confirmRemovePortraitBody')`，成功 `t('settings.semantic.portraitRemoved')`；`explainError(error)` 透传路径不变 |
| `useSemanticCategories.ts`（106 → ≤125） | `const { t } = useI18n()`；`removeCategory` confirm：`t('settings.semantic.confirmRemoveCategoryTitle', { name })`，正文 `count > 0 ? t('settings.semantic.confirmRemoveCategoryBodyCount', { name, count }) : t('settings.semantic.confirmRemoveCategoryBody')`；成功消息 `result.removed > 0 ? t('settings.semantic.categoryRemovedWithCount', { name, removed: result.removed }) : t('settings.semantic.categoryRemoved', { name })` |
| `StoragePanel.tsx`（257 → ≤295） | `const { t } = useI18n()`；删除 `./copy` import；`limitOptions = THUMB_CACHE_LIMIT_OPTIONS.map((option) => ({ value: String(option.value), label: t(option.labelKey) }))`；`PanelIntro` → `purpose`；Section `locationSection`；加载 `loading`（storage / xmp 两处）；目录标签 `libraryDirLabel` / `indexDirLabel`；按钮 `moving` · `changeLocation`（`title` `changeLocationTitle`）/ `resetLocation`；`indexDesc`；Section `thumbSection`；`thumbCounting`；三档 `tierLow` / `tierMid` / `tierHigh`（数组三元组 `{ label: t(...), data }`）；`thumbCount`（`{ count: data.count }`）；FieldRow `title` + Select `aria-label` `highLimitLabel`、Select `title` `highLimitTitle`；按钮 `clearing` · `clearHighThumbs`（`title` `clearHighTitle`）/ `rebuildAll`（`title` `rebuildAllTitle`）；`thumbDesc`；Section 标题 JSX `<FileText size={14} /> {t('settings.storage.xmpSection')}`（**图标后空格保留**）；SwitchRow `xmpEnableLabel` / `xmpDesc` / `toggleTitle` `xmpToggleOff` · `xmpToggleOn`；第二条 `xmpIgnoreLabel` / `xmpIgnoreDesc` / `toggleTitle` `xmpPromptRestore`（on 时）· `xmpPromptIgnore`（off 时）；按钮 `exportAllXmp`（`title` `exportAllXmpTitle`）/ `checkExternal`（`title` `checkExternalTitle`）；短注 `xmpImportNote`；进度行 `xmpProgress.phase === 'write' ? t('settings.storage.xmpProgressWriting') : t('settings.storage.xmpProgressChecking')`；Progress `label` `xmpProgressLabel`；Collapsible 标题 `thumbDetailTitle` / `xmpDetailTitle` 与说明 `thumbDetail` / `xmpDetail`；`AutoBackupDialog` `onSaved` → `saved.enabled ? t('settings.storage.autoBackupEnabled', { days: saved.intervalDays, keep: saved.keep }) : t('settings.storage.autoBackupDisabled')` |
| `StorageDataSection.tsx`（78 → ≤95） | `const { t } = useI18n()`；删除 `./copy` import；Section `dataSection`；FieldRow `title` `autoBackup` + `description` `autoBackupDesc`；按钮 `autoBackupSettings`；`configDesc`；按钮 `transferBusy === 'export' ? t('settings.storage.exporting') : t('settings.storage.exportConfig')` / `transferBusy === 'import' ? t('settings.storage.importing') : t('settings.storage.importConfig')` / `reloadUi`；`backupBoundary` |
| `useStorageSettings.ts`（122 → ≤155） | `const { t } = useI18n()`；`limitLabel(mb)`：`const option = THUMB_CACHE_LIMIT_OPTIONS.find((item) => item.value === mb); return option ? t(option.labelKey) : `${mb} MB``；`changeLimit`：`result.freed > 0 ? t('settings.storage.msgLimitSetFreed', { label: limitLabel(result.limit), size: formatBytes(result.freed) }) : t('settings.storage.msgLimitSet', { label: limitLabel(result.limit) })`、catch `t('settings.storage.msgLimitFailed')`；`clearThumbs` confirm：`t('settings.storage.confirmClearAllTitle')` + `t('settings.storage.confirmClearAllBody')`，消息 `result.removed > 0 ? t('settings.storage.msgThumbsCleared', { count: result.removed, size: formatBytes(result.freed) }) : t('settings.storage.msgThumbsEmpty')`、catch `t('settings.storage.msgThumbsFailed')`；`moveIndex`：`!result.ok` → `result.message ?? t('settings.storage.msgMoveFailed')`；成功 detail = `[result.files ? t('settings.storage.moveDetailFiles', { count: result.files }) : '', result.cleaned === false ? t('settings.storage.moveDetailStale') : ''].filter(Boolean).join(t('settings.storage.detailSeparator'))`，消息 `detail ? t('settings.storage.msgMovedWithDetail', { detail }) : t('settings.storage.msgMoved')`；catch `t('settings.storage.msgMoveFailedWithReason', { message: explainError(error) })` |
| `useXmpSettings.ts`（96 → ≤145） | `const { t } = useI18n()`；`changeXmp`：`patch.enabled === false ? t('settings.storage.msgXmpDisabled') : patch.enabled === true ? t('settings.storage.msgXmpEnabled') : t('settings.storage.msgSettingsSaved')`、catch `t('settings.storage.msgXmpSaveFailed')`；`exportAllXmp` confirm：`t('settings.storage.confirmExportXmpTitle')` + `t('settings.storage.confirmExportXmpBody')`；成功：`skipped = result.skipped ? t('settings.storage.msgXmpExportSkipped', { count: result.skipped }) : ''`、`failed = result.failed ? t('settings.storage.msgXmpExportPartFailed', { count: result.failed }) : ''`，`t('settings.storage.msgXmpExported', { written: result.written, skipped, failed })`；catch `t('settings.storage.msgXmpExportFailedWithReason', { message: explainError(error) })`；`checkXmp`：`ignored` → `t('settings.storage.msgXmpIgnored')`；无冲突 → `t('settings.storage.msgXmpChecked', { scanned: result.scanned })`；有冲突 confirm `t('settings.storage.confirmXmpImportTitle', { count: result.conflicts.length })` + `t('settings.storage.confirmXmpImportBody')`；不导入 → `t('settings.storage.msgXmpSkippedImport', { count: result.conflicts.length })`；导入 → `failed = imported.failed ? t('settings.storage.msgXmpImportPartFailed', { count: imported.failed }) : ''`，`t('settings.storage.msgXmpImported', { imported: imported.imported, failed })`；catch `t('settings.storage.msgXmpCheckFailed', { message: explainError(error) })` |
| `useConfigTransfer.ts`（62 → ≤90） | `const { t } = useI18n()`；`exportConfig`：成功 `t('settings.storage.msgConfigExported', { gear: result.gear, path: result.path })`、catch `t('settings.storage.msgConfigExportFailed', { message: explainError(error) })`；`importConfig`：`skipped = result.skipped.length ? t('settings.storage.configSkipped', { count: result.skipped.length }) : ''`、`key = result.needsKey ? t('settings.storage.configNeedsKey') : ''`，消息 `t('settings.storage.msgConfigImported', { imported: result.imported, gear: result.gear, skipped, key })`、catch `t('settings.storage.msgConfigImportFailed', { message: explainError(error) })` |
| `AboutPanel.tsx`（295 → ≤335） | `const { t, locale } = useI18n()`；`import type { MessageKey } from '@shared/i18n'`；删除 `./copy` import；`updateHintText(status: UpdateStatus \| null, t: (key: MessageKey, params?: Record<string, string \| number>) => string): string \| null`：`disabled` → `status.message ?? t('settings.about.updateDisabled')`、`checking` → `updateChecking`、`available` → `t('settings.about.updateAvailable', { version: status.version ?? '' })`、`downloading` → `t('settings.about.updateDownloading', { percent: status.percent ?? 0 })`、`downloaded` → `t('settings.about.updateDownloaded', { version: status.version ?? '' })`、`latest` → `updateLatest`、`error` → `updateError`；组件内 `const updateHint = updateHintText(update, t)`，`{updateEnabled && updateHint && <Note>{updateHint}</Note>}`；`PathRow` 内 `const { t } = useI18n()`，删除 `emptyHint = '暂不可用'` 默认值 → `emptyHint?: string`，渲染 `{path ?? emptyHint ?? t('settings.about.pathUnavailable')}`，`aria-label` / `title` → `t('settings.about.openFolder')`；`PanelIntro` → `purpose`；Section `versionSection`；品牌 `{t('app.name')}`；版本 `appInfo ? t('settings.about.version', { version: appInfo.version }) : t('settings.about.loadingVersion')`；按钮 `restartInstall` / `update?.state === 'checking' ? t('settings.about.checking') : t('settings.about.checkUpdate')`（`title` `checkUpdateTitle`）；Progress `label` `updateProgress`；Section `diagSection` + `diagDesc`；按钮 `diagBusy ? t('settings.about.exporting') : t('settings.about.exportDiag')` / `openLogDir`；统计段 `metricsTitle` / `metricsDesc` / `metricsLoading` / `metricsLines(metrics, locale)` / 按钮 `metricsExportJson` · `metricsExportCsv` / `confirmClear ? t('settings.about.metricsClearConfirm') : t('settings.about.metricsClear')` / `metricsTip`；`uninstallNote`；Collapsible `dataDirTitle` + PathRow 标签 `dirLibrary`（emptyHint `dirLibraryEmpty`）/ `dirIndex` / `dirAppSettings`（emptyHint `loadingDir`）/ `dirAiModels`（emptyHint `loadingDir`） |
| `metricsView.ts`（53 → ≤80） | 删除 `./copy` import；`import { translate, type Locale } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`replyMark(value, locale)` → `translate(locale, 'settings.about.metricsPending' / 'metricsYes' / 'metricsNo')`；`replyRate` null → `translate(locale, 'settings.about.metricsReplyNone')`；`export function metricsLines(report: MetricsReport, locale: Locale = getLocale()): MetricsLine[]`：launches（`metricsLaunches` `{ total, activeDays, d1, d7 }`）/ startup（空 → `metricsStartupEmpty`，否则 `metricsStartup` `{ firstMs, medianMs }`）/ imports（`metricsImports` `{ started: t(started ? metricsStarted : metricsNotStarted), completed: t(completed ? metricsCompleted : metricsNotCompleted), itemsAdded }`）/ cull（`metricsCull` `{ started, completed }`）/ pickbook（`metricsPickbook` `{ exports, replyRate }`）/ palette（`metricsPalette` `{ opened, executed }`）；文件仍无裸中文（原用例继续断言） |
| `useAboutSettings.ts`（140 → ≤165） | `const { t } = useI18n()`；删除 `./copy` import；`openDir` catch `t('settings.about.msgOpenDirFailed', { path, message: explainError(error) })`；`exportDiagnosticLog` 成功 `t('settings.about.msgDiagExported', { path: result.path, size: formatBytes(result.bytes) })`、catch `t('settings.about.msgExportFailed', { message: explainError(error) })`；`openDiagnosticLogDir` catch `t('settings.about.msgOpenLogDirFailed', { message: explainError(error) })`；`exportMetrics`：`t('settings.about.metricsExported', { path: result.path, size: formatBytes(result.bytes) })` / `t('settings.about.metricsExportFailed', { message: explainError(error) })`；`resetMetrics`：`t('settings.about.metricsCleared')` / `t('settings.about.metricsClearFailed', { message: explainError(error) })` |
| `src/shared/thumbs.ts`（83 → ≤88） | `THUMB_CACHE_LIMIT_OPTIONS` 改 `Array<{ value: number; labelKey: MessageKey }>`（5 项：`0` → `settings.storage.limit.unlimited`、`1024` → `limit.1gb`、`2048` → `limit.2gb`、`5120` → `limit.5gb`、`10240` → `limit.10gb`）；数值、顺序、`THUMB_CACHE_LIMIT_DEFAULT = 2048` 不变；`THUMB_QUALITY_OPTIONS` 等其余 0 改动 |
| `src/renderer/src/components/settings/copy.ts`（71 → **删除**） | 47 个中文导出全部迁入字典（§3.1）；`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`；文件删除 |
| `agentConnection.ts`（75 → ≤90） | 仅新增导出 `AGENT_ERROR_CODES`（8 个 code 字符串，值 / 顺序与 `copy.ts` 逐字一致，`as const`）；`AGENT_ERROR_KEYS` / `agentErrorKey` / `deriveAgentConnection` / `explainAgentError` / `findLastSuccess` / `formatClock` 原样不动 |
| `AgentPanel.tsx`（232 → 232） | **仅 import 改动**：`AGENT_ERROR_CODES` 合并进第 8 行 `import { AGENT_ERROR_CODES, agentErrorKey, deriveAgentConnection } from './agentConnection'`，删除第 10 行 `import { AGENT_ERROR_CODES } from './copy'`；其余 0 改动 |
| `i18n.test.ts`（115 非空） | key 数量断言 339 → **593** |
| `settingsCopy.test.ts`（74 非空 / 中文行 34） | 删除 `import * as copy from './copy'`；`AGENT_ERROR_CODES` 改从 `./agentConnection` 导入；第 3 个用例：`portraitCopy = `${translate('zh-CN', 'settings.semantic.portraitDesc')}${translate('zh-CN', 'settings.semantic.portraitScope')}``、`translate('zh-CN', 'settings.semantic.categoryDetail')`、`translate('zh-CN', 'settings.about.uninstallNote')`；第 4 个用例：`ABOUT_METRICS_*` 改 `translate('zh-CN', 'settings.about.metricsDesc' / 'metricsLoading' / 'metricsExportJson' / 'metricsExportCsv' / 'metricsClear' / 'metricsClearConfirm' / 'metricsCleared')` 与 `translate('zh-CN', 'settings.about.metricsExported', { path: '/tmp/a.json', size: '1 KB' })`；其余用例 0 改动；**改写后中文行 ≤ 34（不得上涨）** |
| `metricsView.test.ts`（124 非空 / 中文行 31） | 既有 9 条用例 **0 改动**（默认 `locale = getLocale()` = `'zh-CN'`）；源码扫描用例名 `（文案全部来自 copy.ts）` → `（文案全部来自字典）`（断言不变）；**+1 英文用例**（§3.6，无裸中文）；中文行 31 → 31 |
| `src/shared/thumbs.test.ts`（83 → ≤100 / 中文行 12） | 既有用例 0 改动；**+1 英文用例** `thumb cache limit option keys resolve in both locales`（逐项 `translate('zh-CN', labelKey)` / `translate('en-US', labelKey)` 非空；`value === 0` 时 en 为 `Unlimited` 且 zh ≠ en；GB 档 zh = en）；中文行保持 12 |
| **新增** `src/renderer/src/components/settings/semanticText.test.ts`（≈35 非空，2 用例，英文用例名与断言、无裸中文） | 见 §3.6 |
| `scripts/check-screenshots.mjs`（1684 → ≤1770 非空） | 新增 `tpl(key, params)` 模板插值助手；`SCENES` 末尾追加 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`（均 `en: true`），`18-about-metrics` 加 `en: true` 并微调 `state` 文案（见 §3.4）；流程在 05 之后、18 之前插入 23 → 24 → 25；18 的 `waitFor` 由中文硬编码改字典模板 + `[data-metrics-line]` 逐行 JSON 比对（见 §3.4） |
| `tests/visual/baseline/` | 新增 `23-settings-semantic.png`、`24-settings-storage.png`、`25-settings-about.png`（分别单场景 `--update --scene <id>` 生成，**不重录旧 22 张**）；`manifest.json` 变 **25 场景**（18 的 `state` 文本更新，PNG 0 diff） |
| `tests/visual/baseline-en/` | `npm run update:screenshots:en` 生成 **10 场景**：`01-welcome` / `05-settings` / `08-onboarding-steps` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about`（`manifest.json` 10 条，`locale: "en-US"`）；01 / 05 / 08 / 19 / 21 / 22 重录后应与 6-D 基线 0 差异（如亚像素微差按 6-D 观察记录） |
| `scripts/i18n-baseline.json` | `--update` 下调（只降）：移出 **15** 个文件（`settings/copy.ts` 47（文件删除）+ `shared/thumbs.ts` 1 + 13 个设置文件 176），`settingsCopy.test.ts` 34 → ≤34，`metricsView.test.ts` 31 → 31，`thumbs.test.ts` 12 → 12，新增文件 0 中文不进基线 → 预期 **约 253 文件 / 约 4,18x 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁移**设置域以外的任何内容：`App.tsx`（2431）/ `TitleBar` / `Sidebar` / `Toolbar` / `Gallery` / `Lightbox` / `DetailPanel` / 各业务 feature 的 `copy.ts` / 6-F `shared/menu.ts` 等 0 diff。
- **不改 `src/main/**`**：`EMBEDDING_MODELS` 的 `label` / `note` / `zhStrength` / `speed` / `bestFor`（`note` 等仍为中文数据，渲染层按 id 映射字典）；`shared/types.ts` 的 `EmbeddingModelInfo` / `EmbeddingModelId` 不动；`shared/llm.ts` / `shared/skins.ts` 不动；`shared/thumbs.ts` 只改 `THUMB_CACHE_LIMIT_OPTIONS` 的 `label` → `labelKey`。
- **不改 6-C / 6-D 已迁文件**：`SettingsDialog.tsx` / `settings/shared.tsx` / `LanguageSection.tsx` / `AppearancePanel.tsx` / `useAppearanceSettings.ts` / `Llm*`（7 组件）/ `llmText.ts` / `lib/llmHint.ts` / `AgentAuditSection.tsx` / `useLlmSettings.ts` / `useLlmUsage.ts` / `useAgentAccess.ts` / `useAiScope.ts` / `llmDraft.ts` / `types.ts` / `components/ui/*` / `lib/format.ts` / `lib/errorHint.ts` / `lib/i18n.ts` / `hooks/useI18n.ts` 0 diff；`agentConnection.ts` 除新增 `AGENT_ERROR_CODES` 导出外 0 改动；`AgentPanel.tsx` 仅 1 行 import 改动（`AGENT_ERROR_CODES` 来源）。
- **不改** `package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README` / 零新依赖 / 不新增 IPC / 不改 config 键 / `lunaris:*` 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；`tsconfig.json` 只允许新增 `"allowImportingTsExtensions": true` 1 行；`scripts/check-i18n.mjs` 0 改动（动态 `import` 入口文件照常加载 593 key）；守卫脚本（`check-architecture.mjs` / `check-i18n.mjs` / `check-screenshots.mjs` 的加载逻辑）与 `architecture-baseline.json` 不放宽 / 不改。
- **不重录**旧 22 张中文基线 PNG（含 18）；**不重录** `13-pick-export-pdf` 既有日期差异；英文 01 / 05 / 08 / 19 / 21 / 22 重录后应与 6-D 基线 0 差异（微差按 6-D 观察口径记录，不重录其它）。
- 不改 `i18n-baseline.json` 规则 / 白名单；不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 254 个 key（总 593）

> **落在哪个文件**：既有 339 key 从 `zh-CN.ts` / `en-US.ts` 逐字搬入领域分片（值 / 相对顺序 0 改动，只搬家不改字）：`zh/common.ts` + `en/common.ts`（6-A/B/C 124 key）、`zh/settings-ai.ts` + `en/settings-ai.ts`（6-D 215 key）；本篇新增 254 key 按 A–N 顺序写入 **`zh/settings-data.ts` / `en/settings-data.ts`**（下表组内顺序即分片内顺序）。入口 `zh-CN.ts` / `en-US.ts` 只做 `{ ...part } as const` 组合与 `MessageKey` / `Record<MessageKey, string>` 导出（见 §3.2、§3.3）。

> `zh-CN` 列**必须与现有源码字面量 / `copy.ts` 常量 / 主进程 `EMBEDDING_MODELS` 字段逐字一致**（`…`、`：`、`「」`、`·`、`——`、全角括号、`≥` 都不能差）→ 中文既有 22 场景 0 差异。en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点；占位符（`{count}` / `{size}` / `{label}` / `{message}` / `{name}` / `{path}` / `{skipped}` / `{failed}` 等，逐条以表为准）zh / en 同集合。凡 `{count}` / `{n}` 可能为 1 的英文名词一律用 `photo(s)` / `file(s)` / `day(s)` / `backup(s)` 等写法（6-D 热修口径）；计数型统计行用 `Key: value` 结构，回避单复数。

**A. `settings.semantic.*` · 文案（原 `copy.ts` 的 `SEMANTIC_*` 12 个常量）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.purpose` | `管理本机语义模型、人像检测与自动归类范围。` | `Manage on-device semantic models, portrait detection and auto-categorization scope.` |
| `settings.semantic.modelDesc` | `语义搜图与找相似用本机模型完成，照片不上传。` | `Semantic search and similar-photo lookup run on a local model; photos are never uploaded.` |
| `settings.semantic.modelDetail` | `换模型不会删旧索引，但要重建后才能搜图和分类。SigLIP 2 的中文分类实测更弱，建议先小范围对比。` | `Switching models keeps the old index, but a new index is needed before searching and categorizing. In our tests SigLIP 2 categorizes Chinese prompts less accurately; compare on a small set first.` |
| `settings.semantic.portraitDesc` | `不导入也能用人像工作台：跑过一次「自动归类」后，会按「人像」类目做粗筛；导入专用检测模型后判断更精确。` | `The portrait workspace works even without an import: once auto-tagging has run, it pre-filters by the "Portrait" category; importing the dedicated model makes detection more precise.` |
| `settings.semantic.portraitScope` | `人像检测只筛选并使用 person（人像）类结果，不做 person 之外的其他类别识别；即使模型权重支持更多类别，也不会扩展产品功能范围，上传其他模型同样只取 person 类结果。` | `Portrait detection only filters and uses the person class. It does not recognize any class other than person; even if a model supports more classes, the feature scope stays the same, and other imported models also use only the person class.` |
| `settings.semantic.autoIndexDesc` | `空闲且插电后自动开始，你一操作就暂停。` | `Starts automatically when idle and plugged in; pauses as soon as you start working.` |
| `settings.semantic.autoIndexDetail` | `插电且空闲 2 分钟后开始，每批 16 张，只占 2 个 CPU 线程；手动点侧栏「语义搜图」会一次跑完剩余的，随时可以停。` | `Starts after 2 minutes idle while plugged in, 16 photos per batch, using only 2 CPU threads. Clicking "Semantic search" in the sidebar runs the rest in one pass, and you can stop it anytime.` |
| `settings.semantic.categoryDesc` | `管理自动归类使用的摄影分类。` | `Manage the photography categories used for auto-tagging.` |
| `settings.semantic.categoryDetail` | `类目按图库隔离，上限 30 个、名称最多 12 字；改名会同步已有标注；删除只删配置与自动关联，手动打的同名标签保留；至少要保留一个类目。` | `Categories are stored per library: up to 30, names up to 12 characters. Renaming updates existing auto-tags; deleting removes only the config and auto-tag associations while manual tags with the same name stay; at least one category must remain.` |
| `settings.semantic.scopeDesc` | `只处理达到这个星级的照片，没标星的算不达标；选「全部照片」就不限星级。` | `Only photos at or above this rating are processed; unrated photos do not qualify. Choose "All photos" for no rating limit.` |
| `settings.semantic.scopeFolderDesc` | `不选就是所有文件夹；选了以后，只有这些文件夹里的照片能用到 AI。` | `With none selected, all folders are included; once selected, only photos in those folders can use AI.` |
| `settings.semantic.scopeVisibleDesc` | `范围内的照片才会出现 AI 按钮；已有的评分和笔记照常能看。` | `AI buttons appear only on photos in scope; existing scores and notes remain visible as usual.` |

**B. `SemanticPanel`（29）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.modelSection` | `语义模型` | `Semantic models` |
| `settings.semantic.badgeActive` | `使用中` | `In use` |
| `settings.semantic.badgeNotDownloaded` | `未下载` | `Not downloaded` |
| `settings.semantic.modelMeta` | `{size} · {dim} 维` | `{size} · {dim} dimensions` |
| `settings.semantic.metaZh` | `中文` | `Chinese` |
| `settings.semantic.metaSpeed` | `速度` | `Speed` |
| `settings.semantic.metaBestFor` | `适合` | `Best for` |
| `settings.semantic.indexedCount` | `已索引 {indexed}/{total}` | `Indexed {indexed}/{total}` |
| `settings.semantic.useThisModel` | `切换使用` | `Use this model` |
| `settings.semantic.downloading` | `下载中…` | `Downloading…` |
| `settings.semantic.downloadAndUse` | `下载并使用` | `Download and use` |
| `settings.semantic.loading` | `正在读取…` | `Loading…` |
| `settings.semantic.portraitSection` | `人像检测模型` | `Portrait detection model` |
| `settings.semantic.badgeReady` | `已就绪` | `Ready` |
| `settings.semantic.badgeNotImported` | `未导入` | `Not imported` |
| `settings.semantic.portraitHint` | `可选 · 约 43 MB` | `Optional · about 43 MB` |
| `settings.semantic.processing` | `处理中…` | `Working…` |
| `settings.semantic.chooseFile` | `选择文件` | `Choose file` |
| `settings.semantic.remove` | `移除` | `Remove` |
| `settings.semantic.portraitFileMeta` | `.onnx · 43,102,531 字节` | `.onnx · 43,102,531 bytes` |
| `settings.semantic.autoIndexSection` | `自动索引` | `Auto indexing` |
| `settings.semantic.autoIndexLabel` | `空闲时自动建立索引` | `Build index automatically while idle` |
| `settings.semantic.autoIndexToggleOff` | `关闭空闲时自动建立索引` | `Turn off idle auto indexing` |
| `settings.semantic.autoIndexToggleOn` | `开启空闲时自动建立索引` | `Turn on idle auto indexing` |
| `settings.semantic.modelDetailTitle` | `语义模型细节` | `Semantic model details` |
| `settings.semantic.portraitScopeTitle` | `人像检测范围与模型来源` | `Portrait detection scope and model source` |
| `settings.semantic.portraitSourceNote` | `需要的话可以从 Xenova/detr-resnet-50 的 onnx/model_quantized.onnx 获取，放到本机任意位置后在这里选择即可。` | `If needed, download onnx/model_quantized.onnx from Xenova/detr-resnet-50, put it anywhere on this computer, and choose it here.` |
| `settings.semantic.autoIndexDetailTitle` | `自动索引细节` | `Auto indexing details` |
| `settings.semantic.categoryDetailTitle` | `分类类目细节` | `Category details` |

**C. 嵌入模型元数据（`semanticText.ts` 映射，8）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.model.chineseClip.note` | `中文原生、体积小；语义检索稳，零样本分类一般` | `Native Chinese model, small download; reliable semantic search, average zero-shot classification` |
| `settings.semantic.model.chineseClip.zhStrength` | `强` | `Strong` |
| `settings.semantic.model.chineseClip.speed` | `快` | `Fast` |
| `settings.semantic.model.chineseClip.bestFor` | `中文物体 / 场景` | `Chinese objects / scenes` |
| `settings.semantic.model.siglip2.note` | `多语言，通用基准更强；本地图库实测中文类目弱于 Chinese-CLIP，建议只做对比` | `Multilingual, stronger on general benchmarks; on local libraries its Chinese categories are weaker than Chinese-CLIP, so use it for comparison only` |
| `settings.semantic.model.siglip2.zhStrength` | `弱` | `Weak` |
| `settings.semantic.model.siglip2.speed` | `中` | `Medium` |
| `settings.semantic.model.siglip2.bestFor` | `多语言 / 零样本分类` | `Multilingual / zero-shot classification` |

**D. `SemanticCategoriesSection`（13）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.categorySection` | `分类类目` | `Categories` |
| `settings.semantic.categoryHint` | `{count} · 按当前图库保存` | `{count} · saved per library` |
| `settings.semantic.categoryNameAria` | `新类目名` | `New category name` |
| `settings.semantic.save` | `保存` | `Save` |
| `settings.semantic.cancel` | `取消` | `Cancel` |
| `settings.semantic.rename` | `改名` | `Rename` |
| `settings.semantic.delete` | `删除` | `Delete` |
| `settings.semantic.categoryKeepOneTitle` | `至少要保留一个类目` | `Keep at least one category` |
| `settings.semantic.categoryDeleteTitle` | `删除类目` | `Delete category` |
| `settings.semantic.categoryPlaceholder` | `新类目名（最多 {max} 字）` | `New category name (up to {max} characters)` |
| `settings.semantic.categoryLimitTitle` | `最多 {max} 个类目` | `Up to {max} categories` |
| `settings.semantic.categoryAddTitle` | `新增类目` | `Add category` |
| `settings.semantic.add` | `新增` | `Add` |

**E. `SemanticScopeSection`（12）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.scopeSection` | `AI 作用的照片` | `Photos AI applies to` |
| `settings.semantic.scopeAllPhotos` | `全部照片` | `All photos` |
| `settings.semantic.scopeSummary` | `当前有 {count}在范围内（星级：{rating}；文件夹：{folders}）` | `{count} in scope (rating: {rating}; folders: {folders})` |
| `settings.semantic.scopeCount` | `{matched} / {total} 张` | `{matched} / {total} photos` |
| `settings.semantic.scopeRatingAtLeast` | `≥ {n} 星` | `≥ {n} stars` |
| `settings.semantic.scopeRatingAny` | `不限` | `Any` |
| `settings.semantic.scopeFolderCount` | `{count} 个` | `{count} selected` |
| `settings.semantic.scopeFolderAll` | `全部` | `All` |
| `settings.semantic.scopeFolderSection` | `文件夹范围` | `Folder scope` |
| `settings.semantic.scopeAllFolders` | `全部文件夹` | `All folders` |
| `settings.semantic.folderChipTitle` | `{name} · {count} 张` | `{name} · {count} photo(s)` |
| `settings.semantic.scopeNoFolders` | `还没有文件夹。先在左侧新建文件夹，就能在这里限定范围` | `No folders yet. Create one in the sidebar to limit the scope here.` |

**F. `useSemanticModels`（11）+ `useSemanticCategories`（5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.msgSwitchedRebuild` | `已切换到 {label}：旧模型索引保留，随时能切回；新模型还有 {n} 张需要重建索引，点侧栏「语义搜图」或开启「闲时自动建立」慢慢跑。` | `Switched to {label}: the old model index is kept, so you can switch back anytime. Photos still to index with the new model: {n} — click "Semantic search" in the sidebar or turn on idle auto indexing to run it in the background.` |
| `settings.semantic.msgSwitchedReady` | `已切换到 {label}：旧模型索引保留，新模型的索引已就绪。` | `Switched to {label}: the old model index is kept, and the new model index is ready.` |
| `settings.semantic.msgSwitchFailed` | `切换失败：{message}` | `Switch failed: {message}` |
| `settings.semantic.msgDownloadedSwitched` | `已下载并切换到 {label}；旧模型索引保留。点侧栏「语义搜图」或等「闲时自动建立」跑完新索引后就能用` | `Downloaded and switched to {label}. The old model index is kept. Click "Semantic search" in the sidebar or wait for idle auto indexing to finish the new index.` |
| `settings.semantic.msgDownloadFailed` | `下载失败：{message}` | `Download failed: {message}` |
| `settings.semantic.confirmSwitchTitle` | `切换到 {label}？` | `Switch to {label}?` |
| `settings.semantic.confirmSwitchBody` | `旧模型的索引会保留，但新模型需要重新建立索引才能用于搜图与自动归类。` | `The old model index is kept, but the new model needs a fresh index before it can be used for semantic search and auto-categorization.` |
| `settings.semantic.portraitImported` | `已导入，人像检测立即生效` | `Imported — portrait detection is active now` |
| `settings.semantic.confirmRemovePortraitTitle` | `移除人像检测模型？` | `Remove the portrait detection model?` |
| `settings.semantic.confirmRemovePortraitBody` | `移除后会回到自动归类的降级筛选，已有人工判定与自动归类标签不受影响。` | `After removal, portrait filtering falls back to auto-categorization tags. Existing manual decisions and auto-tag labels are not affected.` |
| `settings.semantic.portraitRemoved` | `已移除，人像工作台回到自动归类筛选` | `Removed. The portrait workspace falls back to auto-categorization filtering.` |
| `settings.semantic.confirmRemoveCategoryTitle` | `删除类目「{name}」？` | `Delete category "{name}"?` |
| `settings.semantic.confirmRemoveCategoryBodyCount` | `「{name}」下有 {count} 张自动标注照片，删除后它们会变成未分类；手动打的同名标签会保留。自动标注数据仍保留在库里。` | `Auto-tagged photos under "{name}": {count}. Deleting it makes them uncategorized; manual tags with the same name are kept. Auto-tag data stays in the library.` |
| `settings.semantic.confirmRemoveCategoryBody` | `删除后这个类目会从列表里消失；手动打的同名标签会保留。` | `The category disappears from the list; manual tags with the same name are kept.` |
| `settings.semantic.categoryRemovedWithCount` | `已删除「{name}」，{removed} 张自动标注照片显示为未分类` | `Deleted "{name}"; auto-tagged photos now uncategorized: {removed}` |
| `settings.semantic.categoryRemoved` | `已删除「{name}」` | `Deleted "{name}"` |

**G. `settings.storage.*` · 文案（原 `copy.ts` 的 `STORAGE_*` 9 个常量）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.purpose` | `管理索引与缓存位置、照片信息写入和备份恢复。` | `Manage index and cache locations, photo metadata writing, and backup and restore.` |
| `settings.storage.indexDesc` | `只移动索引和缩略图，原图不动；索引大时要等一会儿，期间不要关闭程序。` | `Only the index and thumbnails move; originals stay put. A large index takes a while — do not close the app meanwhile.` |
| `settings.storage.thumbDesc` | `高清档按需生成，清掉最划算；超过上限会自动淘汰最久没看的。原图始终不动。` | `High-res thumbnails are generated on demand, so clearing them saves the most; when over the limit the least recently viewed ones are evicted automatically. Originals are never touched.` |
| `settings.storage.thumbDetail` | `低 260px / 中 720px / 高 1440px 三档：清理高清缓存只删 1440px 档，日常浏览不受影响；全部重建会把三档全删，之后按需重新生成，首次浏览会重新生成缓存；任何清理都不动原图。` | `Three tiers: low 260px, medium 720px, high 1440px. Clearing the high-res cache removes only the 1440px tier, so everyday browsing is unaffected. Rebuilding all deletes all three tiers; they are regenerated on demand, and the first view regenerates the cache. No cleanup ever touches originals.` |
| `settings.storage.xmpDesc` | `把星级、旗标、标签、短备注写到原图旁边的 .xmp；只写人的判断，不写 AI 评分。默认关闭。` | `Writes ratings, flags, tags and short notes to an .xmp file next to the original; only human decisions are written, never AI scores. Off by default.` |
| `settings.storage.xmpDetail` | `开启后导入新照片会读取同名 XMP；已有 .xmp 文件在关闭开关后不会删除。` | `When on, importing new photos reads matching XMP files; existing .xmp files are not deleted after turning the switch off.` |
| `settings.storage.autoBackupDesc` | `自动备份只打包图库数据文件（标签、评分、备注、文件夹、堆叠），不含原图与缩略图，体积很小。` | `Auto backup packages only the library data files (tags, ratings, notes, folders, stacks), without originals or thumbnails, so it is very small.` |
| `settings.storage.configDesc` | `备份主题、布局、缩略图偏好、AI 能力开关与设备清单。API Key、图库路径和照片不会写进文件。` | `Backs up theme, layout, thumbnail preference, AI feature switches and the device list. API keys, library paths and photos are never written to the file.` |
| `settings.storage.backupBoundary` | `图库 zip 备份与从备份恢复仍在侧栏维护菜单里，设置页不重复放；XMP 导出见上方「写入照片信息」组。` | `Library zip backup and restore from backup remain in the sidebar maintenance menu, so they are not repeated here; XMP export is in the "Write photo info" group above.` |

**H. `StoragePanel`（41）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.locationSection` | `图库目录与索引缓存` | `Library folder and index cache` |
| `settings.storage.loading` | `正在读取…` | `Loading…` |
| `settings.storage.libraryDirLabel` | `图库目录（原图所在）` | `Library folder (where originals live)` |
| `settings.storage.indexDirLabel` | `索引与缓存（图库的数据文件、缩略图、预览）` | `Index and cache (library data files, thumbnails, previews)` |
| `settings.storage.changeLocation` | `更改位置…` | `Change location…` |
| `settings.storage.moving` | `移动中…` | `Moving…` |
| `settings.storage.changeLocationTitle` | `把图库的数据文件和缩略图缓存搬到别的文件夹，原图不动` | `Move the library data files and thumbnail cache to another folder; originals stay put` |
| `settings.storage.resetLocation` | `放回图库目录` | `Move back to library folder` |
| `settings.storage.thumbSection` | `缩略图缓存` | `Thumbnail cache` |
| `settings.storage.thumbCounting` | `统计中…` | `Counting…` |
| `settings.storage.tierLow` | `低 260px` | `Low 260px` |
| `settings.storage.tierMid` | `中 720px` | `Medium 720px` |
| `settings.storage.tierHigh` | `高 1440px` | `High 1440px` |
| `settings.storage.thumbCount` | `{count} 张` | `{count} photo(s)` |
| `settings.storage.highLimitLabel` | `高清上限` | `High-res limit` |
| `settings.storage.highLimitTitle` | `超过上限时自动删最久没看的高清图` | `When over the limit, automatically delete the least recently viewed high-res images` |
| `settings.storage.clearing` | `清理中…` | `Clearing…` |
| `settings.storage.clearHighThumbs` | `清理高清缓存` | `Clear high-res cache` |
| `settings.storage.clearHighTitle` | `只删 1440px 那档，日常浏览不受影响` | `Deletes only the 1440px tier; everyday browsing is unaffected` |
| `settings.storage.rebuildAll` | `全部重建` | `Rebuild all` |
| `settings.storage.rebuildAllTitle` | `三档全删，之后按需重新生成` | `Deletes all three tiers; they are regenerated on demand` |
| `settings.storage.xmpSection` | `写入照片信息（.xmp）` | `Write photo info (.xmp)` |
| `settings.storage.xmpEnableLabel` | `启用写入 .xmp` | `Enable .xmp writing` |
| `settings.storage.xmpToggleOff` | `停止写入 .xmp` | `Stop writing .xmp` |
| `settings.storage.xmpToggleOn` | `开始写入 .xmp` | `Start writing .xmp` |
| `settings.storage.xmpIgnoreLabel` | `忽略外部修改` | `Ignore external changes` |
| `settings.storage.xmpIgnoreDesc` | `Lightroom 等软件改过 .xmp 时不再提示导入，拾帧保持自己的判断。` | `When other software such as Lightroom changes .xmp files, stop prompting to import; Framepick keeps its own decisions.` |
| `settings.storage.xmpPromptRestore` | `恢复外部修改提示` | `Restore external-change prompts` |
| `settings.storage.xmpPromptIgnore` | `忽略外部修改` | `Ignore external changes` |
| `settings.storage.exportAllXmp` | `导出全部 XMP` | `Export all XMP` |
| `settings.storage.exportAllXmpTitle` | `为所有照片生成 .xmp，用于迁移到 Lightroom 等软件` | `Generate .xmp files for all photos, for migrating to Lightroom and similar software` |
| `settings.storage.checkExternal` | `检查外部修改` | `Check external changes` |
| `settings.storage.checkExternalTitle` | `检查照片信息有没有被别的软件改过` | `Check whether photo info was changed by other software` |
| `settings.storage.xmpImportNote` | `开启后导入新照片会读取同名 XMP` | `When on, importing new photos reads matching XMP files` |
| `settings.storage.xmpProgressWriting` | `正在写 XMP` | `Writing XMP` |
| `settings.storage.xmpProgressChecking` | `正在检查外部修改` | `Checking external changes` |
| `settings.storage.xmpProgressLabel` | `写入 XMP 进度` | `XMP writing progress` |
| `settings.storage.thumbDetailTitle` | `缩略图缓存细节` | `Thumbnail cache details` |
| `settings.storage.xmpDetailTitle` | `写入 .xmp 细节` | `.xmp writing details` |
| `settings.storage.autoBackupEnabled` | `自动备份已开启 · 每 {days} 天 · 保留 {keep} 份` | `Auto backup on · interval {days} day(s) · retain {keep} backup(s)` |
| `settings.storage.autoBackupDisabled` | `自动备份已关闭` | `Auto backup off` |

**I. `StorageDataSection`（8）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.dataSection` | `数据管理与备份恢复` | `Data management and backup` |
| `settings.storage.autoBackup` | `自动备份` | `Auto backup` |
| `settings.storage.autoBackupSettings` | `自动备份设置` | `Auto backup settings` |
| `settings.storage.exporting` | `导出中…` | `Exporting…` |
| `settings.storage.exportConfig` | `导出配置` | `Export config` |
| `settings.storage.importing` | `导入中…` | `Importing…` |
| `settings.storage.importConfig` | `导入配置` | `Import config` |
| `settings.storage.reloadUi` | `重新载入界面` | `Reload interface` |

**J. `THUMB_CACHE_LIMIT_OPTIONS`（`shared/thumbs.ts`，5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.limit.unlimited` | `不限` | `Unlimited` |
| `settings.storage.limit.1gb` | `1 GB` | `1 GB` |
| `settings.storage.limit.2gb` | `2 GB` | `2 GB` |
| `settings.storage.limit.5gb` | `5 GB` | `5 GB` |
| `settings.storage.limit.10gb` | `10 GB` | `10 GB` |

**K. `useStorageSettings`（15）+ `useXmpSettings`（18）+ `useConfigTransfer`（6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.msgLimitSetFreed` | `上限已设为 {label}，顺带清理了 {size}` | `Limit set to {label}; freed {size} along the way` |
| `settings.storage.msgLimitSet` | `上限已设为 {label}` | `Limit set to {label}` |
| `settings.storage.msgLimitFailed` | `设置上限失败，稍后再试` | `Failed to set the limit, try again later` |
| `settings.storage.confirmClearAllTitle` | `删除全部缩略图缓存？` | `Delete all thumbnail cache?` |
| `settings.storage.confirmClearAllBody` | `低 / 中 / 高三档都会被删掉，之后按需重新生成。图库很大时首次浏览会明显变慢，原图不受影响。` | `Low, medium and high tiers are all deleted and regenerated on demand. Browsing a large library for the first time will be noticeably slower; originals are not affected.` |
| `settings.storage.msgThumbsCleared` | `已清理 {count} 个文件，释放 {size}` | `Cleared {count} file(s), freed {size}` |
| `settings.storage.msgThumbsEmpty` | `没有需要清理的文件` | `No files needed clearing` |
| `settings.storage.msgThumbsFailed` | `清理失败，稍后再试` | `Cleanup failed, try again later` |
| `settings.storage.msgMoveFailed` | `移动失败` | `Move failed` |
| `settings.storage.msgMoveFailedWithReason` | `移动失败：{message}` | `Move failed: {message}` |
| `settings.storage.moveDetailFiles` | `{count} 个文件` | `{count} file(s)` |
| `settings.storage.moveDetailStale` | `旧文件没清理干净，可手动删除` | `Old files were not fully cleaned up and can be deleted manually` |
| `settings.storage.detailSeparator` | `，` | `, ` |
| `settings.storage.msgMoved` | `已移动到新位置` | `Moved to the new location` |
| `settings.storage.msgMovedWithDetail` | `已移动到新位置（{detail}）` | `Moved to the new location ({detail})` |
| `settings.storage.msgXmpDisabled` | `已关闭，已有 .xmp 文件不会删除` | `Turned off; existing .xmp files are not deleted` |
| `settings.storage.msgXmpEnabled` | `已开启，之后改星级/旗标/标签会自动写入` | `Turned on; rating, flag and tag changes will be written automatically from now on` |
| `settings.storage.msgSettingsSaved` | `设置已保存` | `Settings saved` |
| `settings.storage.msgXmpSaveFailed` | `保存 XMP 设置失败` | `Failed to save XMP settings` |
| `settings.storage.confirmExportXmpTitle` | `为所有照片写入 .xmp 文件？` | `Write .xmp files for all photos?` |
| `settings.storage.confirmExportXmpBody` | `会在原图旁边生成 .xmp 文件，不改原图；RAW + JPEG 配对只写 RAW。图库很大时需要等一会儿。` | `Generates .xmp files next to the originals without changing them; for RAW + JPEG pairs only the RAW file is written. A large library may take a while.` |
| `settings.storage.msgXmpExported` | `已写 {written} 张{skipped}{failed}` | `Wrote {written} photo(s){skipped}{failed}` |
| `settings.storage.msgXmpExportSkipped` | ` · 跳过 {count} 张` | ` · skipped {count}` |
| `settings.storage.msgXmpExportPartFailed` | ` · 失败 {count} 张（多为只读盘）` | ` · failed {count} (usually read-only drives)` |
| `settings.storage.msgXmpExportFailedWithReason` | `导出 XMP 失败：{message}` | `XMP export failed: {message}` |
| `settings.storage.msgXmpIgnored` | `已设置忽略外部修改，不再检查` | `External changes are set to be ignored, so nothing is checked` |
| `settings.storage.msgXmpChecked` | `检查了 {scanned} 张，没有发现外部修改` | `Checked {scanned} photo(s); no external changes found` |
| `settings.storage.confirmXmpImportTitle` | `发现 {count} 张在别的软件里改过，要导入吗？` | `{count} photo(s) changed in other software. Import them?` |
| `settings.storage.confirmXmpImportBody` | `会覆盖星级、旗标、备注，标签只增不减；不导入就保持拾帧现在的判断。` | `Ratings, flags and notes are overwritten, and tags are only added. Skip to keep the current Framepick values.` |
| `settings.storage.msgXmpSkippedImport` | `发现 {count} 张外部修改，已跳过` | `Found {count} external changes, skipped` |
| `settings.storage.msgXmpImported` | `已导入 {imported} 张{failed}` | `Imported {imported} photo(s){failed}` |
| `settings.storage.msgXmpImportPartFailed` | ` · {count} 张失败` | ` · {count} failed` |
| `settings.storage.msgXmpCheckFailed` | `检查外部修改失败：{message}` | `Failed to check external changes: {message}` |
| `settings.storage.msgConfigExported` | `已导出全部偏好与 {gear} 台设备：{path}` | `Exported all preferences and {gear} devices: {path}` |
| `settings.storage.msgConfigExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.storage.configSkipped` | `；跳过 {count} 项（图库路径或无效设备）` | `; skipped {count} items (library path or invalid devices)` |
| `settings.storage.configNeedsKey` | `。API Key 不随配置导出，请到「大模型」里重新填写` | `. API keys are not exported; enter them again in AI models` |
| `settings.storage.msgConfigImported` | `已导入 {imported} 项偏好、{gear} 台设备{skipped}{key}。主题与布局需要重新载入界面后生效。` | `Imported {imported} preferences and {gear} devices{skipped}{key}. Theme and layout take effect after reloading the interface.` |
| `settings.storage.msgConfigImportFailed` | `导入失败：{message}` | `Import failed: {message}` |

**L. `settings.about.*` · 文案（原 `copy.ts` 的 `ABOUT_*` 26 个常量 + 导入状态 4 个子 key）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.purpose` | `查看版本更新、数据目录与诊断日志。` | `View version updates, data folders and diagnostic logs.` |
| `settings.about.diagDesc` | `出问题时把这份压缩包发给开发者，里面是脱敏的运行日志；不含照片、图库路径、API Key 与数据库文件。` | `When something goes wrong, send this archive to the developer. It contains sanitized runtime logs, without photos, library paths, API keys or database files.` |
| `settings.about.uninstallNote` | `卸载拾帧不会删除以上任何文件。整理成果（标签、分类、笔记、评分）保存在图库索引里，备份图库目录就等于备份了全部整理结果。` | `Uninstalling Framepick does not delete any of the files above. Your work (tags, categories, notes, ratings) lives in the library index, so backing up the library folder backs up everything you organized.` |
| `settings.about.metricsTitle` | `本地使用统计` | `Local usage stats` |
| `settings.about.metricsDesc` | `以下数字只保存在这台电脑的 metrics.json，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容。` | `These numbers are stored only in metrics.json on this computer and are never uploaded; exported reports contain only aggregate numbers, without photos, file names, paths, accounts or session content.` |
| `settings.about.metricsLoading` | `正在读取本地统计…` | `Reading local stats…` |
| `settings.about.metricsExportJson` | `导出 JSON…` | `Export JSON…` |
| `settings.about.metricsExportCsv` | `导出 CSV…` | `Export CSV…` |
| `settings.about.metricsClear` | `清空统计` | `Clear stats` |
| `settings.about.metricsClearConfirm` | `确认清空？` | `Confirm clear?` |
| `settings.about.metricsExported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `settings.about.metricsExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.about.metricsCleared` | `已清空本地统计` | `Local stats cleared` |
| `settings.about.metricsClearFailed` | `清空失败：{message}` | `Clear failed: {message}` |
| `settings.about.metricsTip` | `点「导出」才会写出文件；导出的 JSON / CSV 只含汇总数字与版本 / 平台信息，不含会话编号或日期。` | `Nothing is written until you click Export; exported JSON / CSV files contain only summary numbers and version / platform info, without session IDs or dates.` |
| `settings.about.metricsLaunches` | `启动 {total} 次 · 使用 {activeDays} 天 · 回访 D1 {d1} · D7 {d7}` | `Launches {total} · active days {activeDays} · D1 return {d1} · D7 {d7}` |
| `settings.about.metricsYes` | `是` | `Yes` |
| `settings.about.metricsNo` | `否` | `No` |
| `settings.about.metricsPending` | `待观察` | `Pending` |
| `settings.about.metricsStartupEmpty` | `启动耗时：尚未记录` | `Startup: not recorded yet` |
| `settings.about.metricsStartup` | `启动耗时：首次 {firstMs} ms · 中位 {medianMs} ms` | `Startup: first {firstMs} ms · median {medianMs} ms` |
| `settings.about.metricsImports` | `首次导入：{started} · {completed}（累计导入 {itemsAdded} 张）` | `First import: {started} · {completed} ({itemsAdded} photos in total)` |
| `settings.about.metricsCull` | `挑片分析：开始 {started} 次 · 完成 {completed} 次` | `Culling · started: {started} · completed: {completed}` |
| `settings.about.metricsPickbook` | `选片册：生成 {exports} 次 · 回传率 {replyRate}` | `Pickbook · generated: {exports} · reply rate {replyRate}` |
| `settings.about.metricsReplyNone` | `暂无` | `None yet` |
| `settings.about.metricsPalette` | `命令面板：打开 {opened} 次 · 执行 {executed} 次` | `Command palette · opened: {opened} · executed: {executed}` |
| `settings.about.metricsStarted` | `已开始` | `Started` |
| `settings.about.metricsNotStarted` | `未开始` | `Not started` |
| `settings.about.metricsCompleted` | `已完成` | `Completed` |
| `settings.about.metricsNotCompleted` | `未完成` | `Not completed` |

**M. `AboutPanel`（28）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.versionSection` | `版本与更新` | `Version and updates` |
| `settings.about.version` | `版本 {version}` | `Version {version}` |
| `settings.about.loadingVersion` | `读取版本中…` | `Reading version…` |
| `settings.about.restartInstall` | `重启安装` | `Restart and install` |
| `settings.about.checkUpdateTitle` | `检查有没有新版本` | `Check for a new version` |
| `settings.about.checking` | `检查中…` | `Checking…` |
| `settings.about.checkUpdate` | `检查更新` | `Check for updates` |
| `settings.about.updateProgress` | `更新包下载进度` | `Update download progress` |
| `settings.about.updateDisabled` | `没有配置更新地址` | `No update URL configured` |
| `settings.about.updateChecking` | `正在检查更新…` | `Checking for updates…` |
| `settings.about.updateAvailable` | `发现新版本 {version}，开始下载…` | `New version {version} found, downloading…` |
| `settings.about.updateDownloading` | `正在下载新版本 {percent}%` | `Downloading new version {percent}%` |
| `settings.about.updateDownloaded` | `新版本 {version} 已下载，重启后生效` | `New version {version} downloaded; restart to apply` |
| `settings.about.updateLatest` | `已是最新版本` | `You are on the latest version` |
| `settings.about.updateError` | `检查更新失败，稍后再试` | `Update check failed, try again later` |
| `settings.about.diagSection` | `诊断日志` | `Diagnostic logs` |
| `settings.about.exporting` | `导出中…` | `Exporting…` |
| `settings.about.exportDiag` | `导出诊断日志` | `Export diagnostic log` |
| `settings.about.openLogDir` | `打开日志目录` | `Open log folder` |
| `settings.about.dataDirTitle` | `数据目录` | `Data folders` |
| `settings.about.pathUnavailable` | `暂不可用` | `Unavailable` |
| `settings.about.openFolder` | `打开这个目录` | `Open this folder` |
| `settings.about.dirLibrary` | `图库目录` | `Library folder` |
| `settings.about.dirLibraryEmpty` | `先打开一个图库` | `Open a library first` |
| `settings.about.dirIndex` | `索引与缩略图` | `Index and thumbnails` |
| `settings.about.dirAppSettings` | `应用设置` | `App settings` |
| `settings.about.loadingDir` | `正在读取…` | `Loading…` |
| `settings.about.dirAiModels` | `AI 模型` | `AI models` |

**N. `useAboutSettings`（4）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.msgOpenDirFailed` | `打不开 {path}：{message}` | `Cannot open {path}: {message}` |
| `settings.about.msgDiagExported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `settings.about.msgExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.about.msgOpenLogDirFailed` | `打开日志目录失败：{message}` | `Failed to open the log folder: {message}` |

- 核对：既有 339 key 从入口文件逐字搬入 `common` / `settings-ai` 分片（值 / 相对顺序 0 改动）；新增 254 个 → 共 **593 key**；zh / en 一一对应；占位符 zh / en 同集合；en 无 CJK、无撇号、无中文标点；zh / en 同为语言中立的字面量（`1 GB` / `2 GB` / `5 GB` / `10 GB`、`Chinese-CLIP` / `SigLIP 2`、`API Key`、`.xmp`、`.onnx`、`ONNX` 等）；模型元数据 zh 与 `src/main/clip/models.ts` 的 `EMBEDDING_MODELS` 逐字一致（chinese-clip：`中文原生、体积小；语义检索稳，零样本分类一般` / `强` / `快` / `中文物体 / 场景`；siglip2：`多语言，通用基准更强；本地图库实测中文类目弱于 Chinese-CLIP，建议只做对比` / `弱` / `中` / `多语言 / 零样本分类`）。
- 三处 JSX 折行 / 空白核对（zh 必须等于**渲染结果**）：
  - `settings.semantic.scopeSummary` zh = `当前有 {count}在范围内（星级：{rating}；文件夹：{folders}）`——`{count}` 后**无空格**（原 JSX 在表达式后换行，JSX 折行修剪后不产生空格），拼出来是 `当前有 12 / 24 张在范围内（星级：不限；文件夹：全部）`；
  - `settings.semantic.portraitSourceNote` zh = `需要的话可以从 Xenova/detr-resnet-50 的 onnx/model_quantized.onnx 获取，放到本机任意位置后在这里选择即可。`——原 JSX 在 `.onnx` 后换行，折行合并为**一个空格**；
  - `settings.storage.xmpSection` zh = `写入照片信息（.xmp）`——原 JSX `<FileText size={14} /> 写入照片信息（.xmp）` 图标后有一个空格，新写法 `<FileText size={14} /> {t(...)}` 保留该空格（文本内容不变）。
- 新 key 全部追加在 `zh/settings-data.ts` / `en/settings-data.ts` 末尾（A–N 顺序）；分片文件只含 `export const … = { … } as const`（无任何 import / 运行时代码）；`zh-CN.ts` 入口只 import 同目录 `zh/*.ts` 分片并 `as const` 组合导出 `zhCN` 与 `MessageKey`；`en-US.ts` 入口只做类型 import + 三片组合 `Record<MessageKey, string>`。

### 3.2 组件 / 函数改造（只换文案来源，DOM 结构与视觉不变）

- **字典分片（`src/shared/i18n/`）**：
  - 新增 `zh/common.ts`（`export const zhCommon = { … } as const`，6-A/B/C 124 key）、`zh/settings-ai.ts`（`export const zhSettingsAi = { … } as const`，6-D 215 key）、`zh/settings-data.ts`（`export const zhSettingsData = { … } as const`，本篇 254 key）；`en/common.ts`（`enCommon`）/ `en/settings-ai.ts`（`enSettingsAi`）/ `en/settings-data.ts`（`enSettingsData`）键序与 zh 分片一一对应；分片文件**无任何 import、无运行时代码**。
  - `zh-CN.ts`（入口，≈14 非空）：
    ```ts
    import { zhCommon } from './zh/common.ts'
    import { zhSettingsAi } from './zh/settings-ai.ts'
    import { zhSettingsData } from './zh/settings-data.ts'

    // 中文界面字典：MessageKey 的唯一来源；只 import 同目录 zh/* 纯数据分片（分片无任何 import）
    export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData } as const

    export type MessageKey = keyof typeof zhCN
    ```
  - `en-US.ts`（入口，≈14 非空）：
    ```ts
    import type { MessageKey } from './zh-CN'
    import { enCommon } from './en/common.ts'
    import { enSettingsAi } from './en/settings-ai.ts'
    import { enSettingsData } from './en/settings-data.ts'

    export const enUS: Record<MessageKey, string> = {
      ...enCommon,
      ...enSettingsAi,
      ...enSettingsData
    }
    ```
  - 导入**必须带 `.ts` 后缀**（Node 22 原生 `import()` 解析；`tsconfig.json` 增 `"allowImportingTsExtensions": true`）；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式**全部不变**；`check-i18n.mjs` 的 I3 扫描排除 `src/shared/i18n/` 目录 → 分片不进裸中文基线；`as const` 展开保留字面量 key / 值类型（已实探：`MessageKey` 仍为 593 个字面量 key 的联合，`t('typo')` 照样 typecheck 报错）；en 缺 key 由 `enUS: Record<MessageKey, string>` 拦截，多 key / 跨分片重复由 I1（zh / en key 集合一致）与 `i18n.test.ts` 的精确 key 数（593）兜底（重复会少 key → 用例失败）。
  - 后续 6-F/G/H 新增 key 时继续新增分片文件并在入口展开（单文件始终 ≤350）。
- **`semanticText.ts`（新）**：
  ```ts
  import type { EmbeddingModelId } from '@shared/types'
  import type { MessageKey } from '@shared/i18n'

  export const MODEL_NOTE_KEY: Record<EmbeddingModelId, MessageKey> = {
    'chinese-clip': 'settings.semantic.model.chineseClip.note',
    siglip2: 'settings.semantic.model.siglip2.note'
  }
  export const MODEL_ZH_STRENGTH_KEY: Record<EmbeddingModelId, MessageKey> = {
    'chinese-clip': 'settings.semantic.model.chineseClip.zhStrength',
    siglip2: 'settings.semantic.model.siglip2.zhStrength'
  }
  export const MODEL_SPEED_KEY: Record<EmbeddingModelId, MessageKey> = {
    'chinese-clip': 'settings.semantic.model.chineseClip.speed',
    siglip2: 'settings.semantic.model.siglip2.speed'
  }
  export const MODEL_BEST_FOR_KEY: Record<EmbeddingModelId, MessageKey> = {
    'chinese-clip': 'settings.semantic.model.chineseClip.bestFor',
    siglip2: 'settings.semantic.model.siglip2.bestFor'
  }
  ```
- **`thumbs.ts`**：
  ```ts
  export const THUMB_CACHE_LIMIT_OPTIONS: Array<{ value: number; labelKey: MessageKey }> = [
    { value: 0, labelKey: 'settings.storage.limit.unlimited' },
    { value: 1024, labelKey: 'settings.storage.limit.1gb' },
    { value: 2048, labelKey: 'settings.storage.limit.2gb' },
    { value: 5120, labelKey: 'settings.storage.limit.5gb' },
    { value: 10240, labelKey: 'settings.storage.limit.10gb' }
  ]
  ```
  `StoragePanel` / `useStorageSettings` 必须已不再访问 `.label`（typecheck 会兜底）。
- **`metricsView.ts`**：`metricsLines(report: MetricsReport, locale: Locale = getLocale())`；`replyMark(value: boolean | null, locale: Locale)`；文件内**不得出现裸中文字面量**（`metricsView.test.ts` 最后一条用例继续扫描源码）。
- **组件改造通用要求**：`import { useI18n } from '../../hooks/useI18n'`、`const { t } = useI18n()`（`AboutPanel` 取 `{ t, locale }`）；DOM 结构 / 类名 / 交互 / `aria-label` / `title` / `placeholder` 位置不变，只把文案换成 `t('…')` / `t(key, params)`；`useAiScope.ts`、`useAppearanceSettings.ts` 0 diff。
- **`AboutPanel.tsx`**：`updateHintText(status, t)` 为模块级纯函数（`t` 签名 `(key: MessageKey, params?: Record<string, string | number>) => string`），`idle` 仍返回 `null`；`disabled` 仍优先 `status.message`；`PathRow` 改在组件内取 `t`，默认 `emptyHint` 改为 `emptyHint ?? t('settings.about.pathUnavailable')`。
- **`copy.ts` 删除与 `AGENT_ERROR_CODES` 迁移**：
  - `agentConnection.ts` 新增导出（数值 / 顺序逐字不变，`as const`）：
    ```ts
    /** 设置页错误码对照表（原在 copy.ts；AgentPanel 错误码块与 settingsCopy 测试用） */
    export const AGENT_ERROR_CODES = [
      'disabled', 'forbidden', 'unknown_tool', 'invalid_params',
      'not_found', 'timeout', 'internal', 'confirm_denied'
    ] as const
    ```
  - `AgentPanel.tsx` 只改 import：`import { AGENT_ERROR_CODES, agentErrorKey, deriveAgentConnection } from './agentConnection'`（删除 `import { AGENT_ERROR_CODES } from './copy'`）；
  - `git rm src/renderer/src/components/settings/copy.ts`；`grep -rn "from './copy'" src/renderer/src/components/settings` 必须为 0 命中（其他目录的 feature `copy.ts` 不受影响）。

### 3.3 快照与边界

- 快照 29 条**不上调**（本批不涉及任何快照文件）；非测试源码 **306 → 312 文件**（+6 个字典分片 `zh/*` × 3 + `en/*` × 3、+`semanticText.ts`、−`copy.ts`；`semanticText.test.ts` 属测试不计；字典分片在 `src/shared/i18n/` 下，不进裸中文基线）。
- 行数上限（非空）：`zh-CN.ts` ≤20 / `en-US.ts` ≤20 / `zh/common.ts` ≤135 / `zh/settings-ai.ts` ≤225 / `zh/settings-data.ts` ≤265 / `en/common.ts` ≤140 / `en/settings-ai.ts` ≤225 / `en/settings-data.ts` ≤265 / `semanticText.ts` ≤40 / `SemanticPanel.tsx` ≤240 / `SemanticCategoriesSection.tsx` ≤170 / `SemanticScopeSection.tsx` ≤120 / `useSemanticModels.ts` ≤170 / `useSemanticCategories.ts` ≤125 / `StoragePanel.tsx` ≤295 / `StorageDataSection.tsx` ≤95 / `useStorageSettings.ts` ≤155 / `useXmpSettings.ts` ≤145 / `useConfigTransfer.ts` ≤90 / `AboutPanel.tsx` ≤335 / `metricsView.ts` ≤80 / `useAboutSettings.ts` ≤165 / `thumbs.ts` ≤88 / `agentConnection.ts` ≤90 / `AgentPanel.tsx` 保持 232 / `metricsView.test.ts` ≤155 / `settingsCopy.test.ts` ≤85 / `thumbs.test.ts` ≤100 / `semanticText.test.ts` ≤40 / `check-screenshots.mjs` ≤1770；全部 ≤350（字典分片与入口同样 ≤350；`check-screenshots.mjs` 非源码不计）。
- **0 diff 清单**：`App.tsx`（2431）/ `TitleBar` / `Sidebar` / `Toolbar` / `Gallery` / `Lightbox` / `SettingsDialog.tsx` / `settings/shared.tsx` / `LanguageSection.tsx` / `AppearancePanel.tsx` / `useAppearanceSettings.ts` / `Llm*` × 7 / `llmText.ts` / `lib/llmHint.ts` / `AgentAuditSection.tsx` / `useLlmSettings.ts` / `useLlmUsage.ts` / `useAgentAccess.ts` / `useAiScope.ts` / `llmDraft.ts` / `settings/types.ts` / `shared/llm.ts` / `shared/skins.ts` / `components/ui/*` / `src/main/**` / `lib/format.ts` / `lib/errorHint.ts` / `lib/i18n.ts` / `hooks/useI18n.ts` / `shared/menu.ts` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README`；`CURRENT_SCHEMA = 12`。
- 例外（允许且仅允许）：`AgentPanel.tsx` import 行（1 行）；`agentConnection.ts` 新增 `AGENT_ERROR_CODES` 导出；`shared/thumbs.ts` 仅 `THUMB_CACHE_LIMIT_OPTIONS`；`zh-CN.ts` / `en-US.ts` 改为入口组合（原「无任何 import」改为只 import 同目录分片）；新增 6 个字典分片与 `semanticText.ts`；`tsconfig.json` 仅新增 `"allowImportingTsExtensions": true` 1 行。
- 中文基线 `tests/visual/baseline/` 现有 22 张 PNG 0 diff（含 18）。

### 3.4 截图机制：新增 `23-settings-semantic` · `24-settings-storage` · `25-settings-about` 与 `18` 英文化

- **`tpl` 助手**（放在 `DICT` / `WRITE_ITEM_TEXTS` 之后，`js` 附近）：
  ```js
  /** 用当前语言的字典拼模板（{name} 占位符逐个替换） */
  const tpl = (key, params = {}) =>
    Object.entries(params).reduce(
      (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
      DICT[key]
    )
  ```
- **`SCENES`**：`18-about-metrics` 加 `en: true`，`state` 的 `05-settings 截完后切到「关于」tab，断言 6 行 [data-metrics-line]：…` 一段改为 `25-settings-about 后滚到底，逐行比对 6 条 [data-metrics-line]（字典模板 + 种子值）+ 导出 JSON… / 导出 CSV… / 清空统计三个按钮`（其余种子描述不动）；数组末尾追加三条（均 `en: true`）：
  - `23-settings-semantic`：`description: '设置弹层 · 语义搜图页（语义模型 / 人像检测模型）'`；`state` 写明「05-settings 后切「语义搜图」tab 并滚到顶部 → 语义模型 2 张卡片（Chinese-CLIP 使用中 · 512 维 · 中文 强 / 速度 快 / 适合 中文物体 / 场景 · 已索引 0/24；SigLIP 2 未下载 · 768 维 · 中文 弱 / 速度 中 / 适合 多语言 / 零样本分类 · 已索引 0/24 · 下载并使用）+ 人像检测模型（未导入 · 可选 · 约 43 MB · 选择文件 + .onnx · 43,102,531 字节）+ 视口底部可见的自动索引标题；模型说明 / 取舍标签 / 人像说明为字典文案」，**以实拍 PNG 为准微调**（若自动索引标题未露出则删去该分句）。
  - `24-settings-storage`：`description: '设置弹层 · 存储位置页（滚到底：写入 .xmp 尾部 / 数据管理与备份恢复 / 高级设置折叠）'`；`state`：`23-settings-semantic 后 → 切「存储位置」tab → 等存储 / 缩略图 / XMP / 数据管理数据读回并稳定 → 连滚三帧到底并断言最大滚动位（顶部「图库目录」含 .smoke/visual-<时间戳> 运行期路径，不纳入像素基线）→ 写入 .xmp 尾部（忽略外部修改 / 导出全部 XMP / 检查外部修改 / 短注）+ 数据管理与备份恢复（自动备份 / 自动备份设置 / 导出配置 / 导入配置 / 边界说明）+ 折叠的高级设置`，**以实拍 PNG 为准微调**。
  - `25-settings-about`：`description: '设置弹层 · 关于页顶部（版本与更新 / 诊断日志 / 本地使用统计开头）'`；`state`：`24-settings-storage 后 → 切「关于」tab 并滚到顶部 → 拾帧 / 版本 0.10.1（开发态 app.isPackaged=false 无更新按钮）/ 诊断日志（说明 + 导出诊断日志 / 打开日志目录）/ 本地使用统计（说明 + 6 行统计开头）；随后滚到底截取 18-about-metrics`，**以实拍 PNG 为准微调**。
  - `EN_SCENE_IDS` 自动变为 `{01, 05, 08, 18, 19, 21, 22, 23, 24, 25}`（10 个）。
- **流程改动（05 截图后 → 原 18 之前插入；原 18 的「切 about tab」并入 25/18 段）**：
  1. **23**：`[data-settings-tab="semantic"]` 点击 + scroller `scrollTop = 0`；`waitFor`：`text.includes(DICT['settings.semantic.modelSection']) && text.includes(DICT['settings.semantic.portraitSection']) && text.includes(tpl('settings.semantic.indexedCount', { indexed: 0, total: 24 }))`（等 `listEmbeddingModels` 读回）→ `waitStableText(cdp, 400, 6000)` → 鼠标移到 (VIEWPORT.width / 2, 8) → `settle(cdp, 300)` → `shouldCapture('23-settings-semantic')` 截图。
  2. **24**：`[data-settings-tab="storage"]` 点击 + `scrollTop = 0`；`waitFor`：`text.includes(DICT['settings.storage.changeLocation']) && text.includes(DICT['settings.storage.highLimitLabel']) && text.includes(DICT['settings.storage.xmpEnableLabel']) && text.includes(DICT['settings.storage.dataSection'])`（storage / thumbStats / xmp 三组数据都读回）→ `waitStableText(cdp, 400, 6000)` → 与 18 相同的「连滚三帧 `scrollTop = scrollHeight` + 断言 `Math.abs(scrollTop + clientHeight - scrollHeight) <= 1`」→ 鼠标移到顶部 → `settle(cdp, 300)` → `shouldCapture('24-settings-storage')` 截图。
  3. **25 / 18**：`[data-settings-tab="about"]` 点击 + `scrollTop = 0`；`waitFor` `!!document.querySelector('[data-metrics-line="launches"]')`；脚本侧算好 6 行期望：
     ```js
     const metricLines = [
       tpl('settings.about.metricsLaunches', { total: 12, activeDays: 4, d1: DICT['settings.about.metricsYes'], d7: DICT['settings.about.metricsYes'] }),
       tpl('settings.about.metricsStartup', { firstMs: 900, medianMs: 900 }),
       tpl('settings.about.metricsImports', { started: DICT['settings.about.metricsStarted'], completed: DICT['settings.about.metricsCompleted'], itemsAdded: 24 }),
       tpl('settings.about.metricsCull', { started: 2, completed: 1 }),
       tpl('settings.about.metricsPickbook', { exports: 3, replyRate: '33%' }),
       tpl('settings.about.metricsPalette', { opened: 7, executed: 4 })
     ]
     ```
     `waitFor`：`(() => { const lines = [...document.querySelectorAll('[data-metrics-line]')].map((el) => el.textContent.trim()); const text = document.body.innerText; return lines.length === 6 && JSON.stringify(lines) === ${js(JSON.stringify(metricLines))} && text.includes(${js(DICT['settings.about.versionSection'])}) && text.includes(${js(DICT['settings.about.diagSection'])}) })()`；→ `waitStableText(cdp, 300, 4000)` → 鼠标移到顶部 → `settle(cdp, 300)` → `shouldCapture('25-settings-about')` 截图；随后**保留现有 18 的「等布局稳定 → 三帧滚到底 → 断言最大滚动位 → 鼠标顶部 → settle → 截图」**（`shouldCapture('18-about-metrics')`）。
  4. 其后 21 → 22 → 19 流程不变。
- **23 场景前置条件（必须核对，不满足就停下报告，不得录制基线）**：`23-settings-semantic` 的状态取决于仓库内开发用模型目录 `models/chinese-clip`（`.gitignore` 忽略、不入库）：`resolveModelDir('chinese-clip')` 依次检查 env / userData / 旧 appData 目录，最后命中 `join(app.getAppPath(), 'models', 'chinese-clip')` → 需 `model_quantized.onnx` = 190,842,404 字节、`vocab.txt` = 109,540 字节齐全。满足时页面：Chinese-CLIP `使用中`（无「未下载」徽标、无按钮）· `已索引 0/24`；SigLIP 2 `未下载` · `下载并使用`。**若该目录缺失 / 大小不符**：chinese-clip 会变成 `未下载` + `下载并使用` → 画面不同，施工方必须停止并报告（不要用缺模型的机器录 23 基线）。
- **中文新基线**：`node scripts/check-screenshots.mjs --update --scene 23-settings-semantic`、`--scene 24-settings-storage`、`--scene 25-settings-about`（分别单场景生成 3 张 PNG；`manifest.json` 自动变 25 条；**不重录 01–22**）；随后 `npm run check:screenshots` → **25 场景 0 差异**（旧 22 张 PNG 0 diff；`13` 允许既有日期差异）。
- **英文基线**：`npm run update:screenshots:en` → `baseline-en/` **10 场景**（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 + `manifest.json` `locale: "en-US"`）；`npm run check:screenshots:en` → **10 场景 0 差异**。人工复核要点：
  - `23-settings-semantic.png`：`Settings`、tab 英文（`Semantic search` 激活）；`Semantic models`；Chinese-CLIP 卡：`In use`、`… · 512 dimensions`、英文说明（`Native Chinese model, small download; …`）、标签 `Chinese Strong` / `Speed Fast` / `Best for Chinese objects / scenes`、`Indexed 0/24`；SigLIP 2 卡：`Not downloaded`、`… · 768 dimensions`、英文说明、`Chinese Weak` / `Speed Medium` / `Best for Multilingual / zero-shot classification`、`Download and use`；人像段 `Portrait detection model` / `Not imported` / `Optional · about 43 MB` / 英文说明 / `Choose file` / `.onnx · 43,102,531 bytes`；**无残留中文、无横向溢出**。
  - `24-settings-storage.png`：不得出现 `.smoke/visual-` 路径（顶部已滚出视口）；可见区应为英文：写入 .xmp 尾部（`Ignore external changes` 等按实际可见）+ `Data management and backup`（`Auto backup` / 说明 / `Auto backup settings` / 说明 / `Export config` / `Import config` / 边界说明）+ `Advanced settings`；无残留中文。
  - `25-settings-about.png`：`Version and updates` / `Framepick` / `Version 0.10.1` / `Diagnostic logs` / 英文说明 / `Export diagnostic log` / `Open log folder` / `Local usage stats` / 说明 / 英文 6 行统计（`Launches 12 · active days 4 · D1 return Yes · D7 return Yes` / `Startup: first 900 ms · median 900 ms` / `First import: Started · Completed (24 photos in total)` / `Culling · started: 2 · completed: 1` / `Pickbook · generated: 3 · reply rate 33%` / `Command palette · opened: 7 · executed: 4`）；无残留中文。
  - `18-about-metrics.png`：关于页底部，英文 6 行统计 + `Export JSON…` / `Export CSV…` / `Clear stats` + 英文卸载提示。
  - 背景侧栏 / 顶栏仍中文属预期（6-F）。
  - 英文变长若撑破容器：优先微调 en 译文措辞（zh 不动），并同步 `en-US.ts` + §3.1 表备注。
- **维护注记（写入归档观察）**：`25-settings-about` 顶部显示 `版本 0.10.1`（来自 `package.json` version）——未来发版 bump 版本号后该场景需用 `--update --scene 25-settings-about` 重录；`23-settings-semantic` 依赖仓库开发模型目录 `models/chinese-clip` 存在（见上）；`24` 的底部对齐在环境间若出现与 18 同类的已知环境差异，按 18 口径记录、以本机基线为准。

### 3.5 `check:i18n` 基线下调

- 末尾 `node scripts/check-i18n.mjs --update`：移出 **15** 个文件（`settings/copy.ts` 47（已删除）+ `shared/thumbs.ts` 1 + `SemanticPanel` 26 + `SemanticCategoriesSection` 14 + `SemanticScopeSection` 9 + `StoragePanel` 38 + `StorageDataSection` 6 + `AboutPanel` 28 + `useSemanticModels` 11 + `useSemanticCategories` 5 + `useStorageSettings` 13 + `useXmpSettings` 16 + `useConfigTransfer` 6 + `useAboutSettings` 4 → 共 224 行）；`settingsCopy.test.ts` 34 → ≤34；`metricsView.test.ts` 31 → 31；`thumbs.test.ts` 12 → 12；新文件（`semanticText.ts` / `semanticText.test.ts` / `metricsView.ts` / 字典分片 `zh/*` · `en/*`）0 中文不进基线（`src/shared/i18n/` 目录被 I3 扫描排除）→ 预期 **约 253 文件 / 约 4,182 行**（以实际为准；`git diff` 只应删除 / 变小）。
- 新测试（`metricsView.test.ts` 英文用例、`thumbs.test.ts` 英文用例、`semanticText.test.ts`）用英文用例名与英文断言，**不得给基线内文件增加裸中文行**；`settingsCopy.test.ts` 改写后中文行 **≤ 34**（不得上涨）。
- `npm run check:i18n`（I1 593/593、I2 0、I3 未超）+ `node scripts/check-i18n.mjs --self-test` 通过。

### 3.6 测试矩阵（文件 98 → 99；用例 722 → ≥726）

| 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/i18n.test.ts` | key 数 339 → **593**（导入路径 `./zh-CN` / `./en-US` 不变；其余 0 改动） |
| `settingsCopy.test.ts` | 按 §② 表改写（`translate('zh-CN', …)` / `metricsExported` 模板 / `AGENT_ERROR_CODES` 从 `./agentConnection` 导入）；5 个用例数量不变；中文行 ≤34 |
| `metricsView.test.ts` | 既有 9 条 0 改动；源码扫描用例名改 `（文案全部来自字典）`；**+1 英文用例** `localizes metrics lines for en-US`：`metricsLines(baseReport(), 'en-US').map((l) => l.text)` 等于 6 行英文（`Launches 12 · active days 4 · D1 return Yes · D7 return Yes` / `Startup: first 900 ms · median 900 ms` / `First import: Started · Completed (24 photos in total)` / `Culling · started: 2 · completed: 1` / `Pickbook · generated: 3 · reply rate 33%` / `Command palette · opened: 7 · executed: 4`）；再把 `returnedD1/D7 = null`、`startup = { firstMs: null, lastMs: null, medianMs: null, samples: 0 }`、`imports = { started: 0, completed: 0, firstStarted: false, firstCompleted: false, itemsAdded: 0 }`、`pickbook.replyRate = null` 后等于 6 行英文（`… D1 return Pending · D7 return Pending` / `Startup: not recorded yet` / `First import: Not started · Not completed (0 photos in total)` / `…` / `Pickbook · generated: 3 · reply rate None yet` / `…`）；无裸中文 |
| `src/shared/thumbs.test.ts` | **+1 英文用例** `thumb cache limit option keys resolve in both locales`：遍历 `THUMB_CACHE_LIMIT_OPTIONS`，`translate('zh-CN', o.labelKey)` / `translate('en-US', o.labelKey)` 非空；`o.value === 0` 时 en === `Unlimited` 且 zh ≠ en；其余档 zh === en；中文行保持 12 |
| **新增** `src/renderer/src/components/settings/semanticText.test.ts`（2 用例、英文用例名、无裸中文） | `import { translate } from '@shared/i18n'` + `import { MODEL_BEST_FOR_KEY, MODEL_NOTE_KEY, MODEL_SPEED_KEY, MODEL_ZH_STRENGTH_KEY } from './semanticText'`；用例 1 `resolves every model metadata key in both locales`：四张表 × 每个 id，zh / en 非空且 zh ≠ en；用例 2 `gives the two models distinct strength, speed and best-for labels`：`translate('en-US', MODEL_ZH_STRENGTH_KEY['chinese-clip']) !== translate('en-US', MODEL_ZH_STRENGTH_KEY.siglip2)`、SPEED / BEST_FOR 同理，且 `MODEL_NOTE_KEY['chinese-clip'] !== MODEL_NOTE_KEY.siglip2` |
| `agentConnection.test.ts` | 0 改动（不引用 `AGENT_ERROR_CODES`；中文行保持 17） |

- 完成条件：`npm test` 全过、**99 文件 / ≥726 用例**（报实际）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典与分片**：`src/shared/i18n/` 拆为入口 `zh-CN.ts` / `en-US.ts`（只 import 同目录分片，`.ts` 后缀）+ `zh/{common,settings-ai,settings-data}.ts` + `en/{common,settings-ai,settings-data}.ts`（分片无 import、均 ≤350 非空）；`zh-CN.ts` 仍导出 `zhCN`（`as const`）与 `MessageKey`，`en-US.ts` 仍 `Record<MessageKey, string>`；既有 339 key 逐字搬入分片（值 / 相对顺序 0 改动）；新增 254 key 写入 `settings-data` 分片并与 §3.1 表逐字一致（总 593）；zh 值 = 现有字面量 / `copy.ts` 常量 / 主进程 `EMBEDDING_MODELS` 字段（含三处 JSX 折行 / 空格核对）；zh / en 占位符同集合；en 无 CJK、无撇号、无中文标点；`tsconfig.json` 仅 +`"allowImportingTsExtensions": true`；`i18n.test.ts` key 数 593；`node -e "import('./src/shared/i18n/zh-CN.ts')"` 读出 593 key。
2. **语义搜图页**：`SemanticPanel` / `SemanticCategoriesSection` / `SemanticScopeSection` 全部文案走 `t()`（含 `semanticText.ts` 四张映射表、`modelMeta` / `indexedCount` / `categoryHint` / `scopeSummary` / `folderChipTitle` 模板）；`useSemanticModels` / `useSemanticCategories` 全部消息走 `t()`；DOM / 类名 / 交互 / aria 位置不变；行数在 §3.3 上限内。
3. **存储位置页**：`StoragePanel` / `StorageDataSection` 全部文案走 `t()`；`useStorageSettings` / `useXmpSettings` / `useConfigTransfer` 全部消息走 `t()`（含 `msgMovedWithDetail` / `detailSeparator` / `msgXmpExported` 的 `{skipped}{failed}` / `msgConfigImported` 的 `{skipped}{key}`）；`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`（5 个 `settings.storage.limit.*`），`limitLabel` / `limitOptions` 走 `t(labelKey)`；DOM / 类名不变；行数在限内。
4. **关于页**：`AboutPanel` 全部文案走 `t()`（`updateHintText(status, t)` 8 分支、`PathRow` 默认空态走 `t()`、品牌 `t('app.name')`、`metricsLines(metrics, locale)`）；`metricsView.ts` 的 `metricsLines(report, locale = getLocale())` 走 6 行模板 + `metricsYes/No/Pending/Started/NotStarted/Completed/NotCompleted/ReplyNone`，无裸中文；`useAboutSettings` 4 条消息 + 统计导出 / 清空消息走 `t()`；行数在限内。
5. **`copy.ts` 清零**：`src/renderer/src/components/settings/copy.ts` 已删除；`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`（8 个 code 值 / 顺序一致，`as const`）；`AgentPanel.tsx` 仅 import 行改动；settings 目录内无 `from './copy'` 残留；`agentConnection.ts` 其余内容 0 改动。
6. **测试**：`i18n.test` 593；`settingsCopy.test` 改写后全过且中文行 ≤34；`metricsView.test` 既有 9 条 0 改动 + 1 英文用例；`thumbs.test` +1 英文用例；新增 `semanticText.test.ts` 2 用例；`npm test` **99 文件 / ≥726 用例**全过（报实际）。
7. **截图机制**：`check-screenshots.mjs` 新增 `tpl`；`SCENES` 新增 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`（`en: true`）、`18-about-metrics` 加 `en: true`；流程 05 → 23 → 24 → 25 → 18 → 21 → 22 → 19；18 等待条件改字典模板 + `[data-metrics-line]` 逐行 JSON 比对；`--locale en --scene 18-about-metrics|23-settings-semantic|24-settings-storage|25-settings-about` 合法。
8. **中文基线 25 场景**：新增 `tests/visual/baseline/23-settings-semantic.png` / `24-settings-storage.png` / `25-settings-about.png`（分别单场景 `--update --scene` 生成，旧 22 张 PNG 0 diff）；`manifest.json` 25 条；`npm run check:screenshots` **25 场景 0 差异**（`13` 允许既有日期差异）。
9. **英文基线 10 场景**：`baseline-en/` 含 `01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25` 十张 PNG + `manifest.json`（10 条，`locale: "en-US"`）；`npm run check:screenshots:en` **10 场景 0 差异**；人工复核 18 / 23 / 24 / 25：语义搜图页（模型说明 / 取舍标签 / 人像段）、存储位置页尾部（数据管理与备份恢复；**不得出现运行期路径**）、关于页顶部（版本 / 诊断 / 统计 6 行英文）英文完整、无残留中文、无横向溢出；背景侧栏 / 顶栏中文属预期；01 / 05 / 08 / 19 / 21 / 22 重录后 0 差异或按 6-D 观察口径记录微差。
10. **守卫与行数**：`npm run check:i18n` 通过（I1 **593/593**、I2 0、I3 未超；基线经 `--update` 只降，报实际文件 / 行数，预期约 253 文件 / 约 4,182 行）；`--self-test` 通过；`check:architecture` 绿（**312** 非测试文件、快照 29 不上调、字典分片与入口全部 ≤350）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
11. **边界与交付**：§3.3 的 0 diff 清单全部成立（例外仅 `AgentPanel.tsx` import、`agentConnection.ts` 新增导出、`shared/thumbs.ts` 限额选项、字典入口改为分片组合 + 6 个分片、`tsconfig.json` +1 行）；零新依赖（`package*.json` 无 diff）；`check-i18n.mjs` 0 diff；`CURRENT_SCHEMA = 12`；交付说明含 commit hash、文件、行数前后、测试数（99 / ?）、中文 25 场景与新基线字节（23 / 24 / 25 PNG）、英文 10 场景与人工复核结论、`i18n-baseline.json` 前后（268/4406 → ?）、走查记录（`--locale en` 实机截图 23 / 24 / 25 / 18 = 英文三页真机证据；中文 25 场景 0 差异）；一个 commit（「批次 6-E」）；不建 tag、不 push、不归档。
12. **观察如实上报**：`25-settings-about` 版本号随 `package.json`（未来 bump 需重录）；`23` 依赖仓库开发模型目录 `models/chinese-clip`（文件大小核对结果写入交付说明）；`24` 若出现环境差异 / 视口实际可见区与描述不符，按实拍修正 `state` 并在交付说明记录；`src/main/clip/models.ts` 的 `EMBEDDING_MODELS` 中文数据保留（渲染层映射）、`src/main/llm/config.ts` 的 `'默认模型'` 等主进程数据层中文留 6-H（6-D 观察延续）。

---

## ⑤ 与宪章的对应

- I 边界透明：设置域三页只迁文案来源（`t()`），不改结构 / 交互；`src/main/**`、`shared/llm.ts`、`shared/types.ts`、6-C / 6-D 已迁文件、业务域 copy 全部 0 diff；`copy.ts` 清零删文件、`AGENT_ERROR_CODES` 迁 `agentConnection.ts`；`EMBEDDING_MODELS` 中文数据保留并在验收 / 归档如实记录。
- II 用户数据：不改图库 / 索引 / `config.json` / `lunaris:*`；`THUMB_CACHE_LIMIT_OPTIONS` 数值与顺序不变（`0` / `1024` / `2048` / `5120` / `10240`，默认 2048）；`EMBEDDING_MODELS` 的 `label` / `tag` / `files` 等数据字段不动。
- III 迁移：不改 schema（12）；无 DB 迁移；既有配置原样可读。
- IV 验证：字典 593 key（入口 + 6 分片，各 ≤350，Node 原生 `import()` / `tsc` / `build` 可解析）+ `semanticText.test` 2 用例 + `metricsView` / `thumbs` 英文用例 + `settingsCopy` 口径断言 + 中文 25 场景 0 差异 + 英文 10 场景基线（含 18/23/24/25 人工复核）+ `check:i18n` 基线只降 + `metricsLines` 默认 locale 调用点 0 diff。
- V 本地优先：零依赖、零网络变化；英文截图仍仅本地必跑。
