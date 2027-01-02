# Delta 规格 · workspace-ux（localize-settings-data-pages）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-E · i18n 设置域三段）。语义搜图页（3 组件 + 2 hooks）、存储位置页（2 组件 + 3 hooks）、关于页（1 组件 + `metricsView.ts` + 1 hook）文案改由字典 `t()` 提供（**中文视觉一字不变**）；`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`；`copy.ts` 清零删除（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）；新增中文 / 英文设置页截图场景 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`，`18-about-metrics` 加入英文基线。

---

## ADDED Requirements

### Requirement: 语义搜图页 / 存储位置页 / 关于页 i18n 化（批次 6-E）

- **语义搜图页**（全部 `const { t } = useI18n()`；DOM / 类名 / 交互不变；上限见 `i18n` 域 proposal §3.3）：
  - `SemanticPanel.tsx`（205 → ≤240）：`purpose` / `modelSection` / `badgeActive` · `badgeNotDownloaded` / `modelMeta`（`{ size, dim }`）/ 模型说明 `t(MODEL_NOTE_KEY[model.id])` / 三标签 `metaZh` · `metaSpeed` · `metaBestFor` + `t(MODEL_ZH_STRENGTH_KEY[model.id])` · `t(MODEL_SPEED_KEY[model.id])` · `t(MODEL_BEST_FOR_KEY[model.id])` / `indexedCount`（`{ indexed, total }`）/ `useThisModel` / `downloading` · `downloadAndUse` / `loading` / `portraitSection` / `badgeReady` · `badgeNotImported` / `portraitHint` / `processing` · `chooseFile` / `remove` / `portraitFileMeta` / `autoIndexSection` / `autoIndexLabel` · `autoIndexDesc` · `autoIndexToggleOff` · `autoIndexToggleOn` / Collapsible `modelDetailTitle` · `portraitScopeTitle` · `autoIndexDetailTitle` · `categoryDetailTitle` 与 `modelDetail` · `portraitScope` · `portraitSourceNote` · `autoIndexDetail` · `categoryDetail`；
  - `SemanticCategoriesSection.tsx`（147 → ≤170）：`categorySection` / `categoryHint`（`{ count }`：`len / limit` 或 `…`）/ `categoryDesc` / `loading` / `categoryNameAria` ×2 / `save` · `cancel` / `rename` / `delete` / `categoryKeepOneTitle` · `categoryDeleteTitle` / `categoryPlaceholder`（`{ max }`）/ `categoryLimitTitle`（`{ max }`）· `categoryAddTitle` / `add`；
  - `SemanticScopeSection.tsx`（95 → ≤120）：`scopeSection` / `scopeAllPhotos` / `scopeDesc` · `scopeVisibleDesc` / 汇总 `scopeSummary`（`{ count, rating, folders }`；`count` 取 `scopeCount`（`{ matched, total }`）或 `loading`；`rating` 取 `scopeRatingAtLeast`（`{ n }`）或 `scopeRatingAny`；`folders` 取 `scopeFolderCount`（`{ count }`）或 `scopeFolderAll`）/ `scopeFolderSection` / `scopeAllFolders` / `folderChipTitle`（`{ name, count }`）/ `scopeNoFolders` / `scopeFolderDesc`；
  - `useSemanticModels.ts`（143 → ≤170）：`msgSwitchedRebuild`（`{ label, n }`）/ `msgSwitchedReady`（`{ label }`）/ `msgSwitchFailed`（`{ message }`）/ `msgDownloadedSwitched`（`{ label }`）/ `msgDownloadFailed`（`{ message }`）/ `confirmSwitchTitle`（`{ label }`）+ `confirmSwitchBody` / `portraitImported` / `confirmRemovePortraitTitle` + `confirmRemovePortraitBody` / `portraitRemoved`；
  - `useSemanticCategories.ts`（106 → ≤125）：`confirmRemoveCategoryTitle`（`{ name }`）/ `confirmRemoveCategoryBodyCount`（`{ name, count }`）· `confirmRemoveCategoryBody` / `categoryRemovedWithCount`（`{ name, removed }`）· `categoryRemoved`（`{ name }`）；
  - `semanticText.ts`（新，≈28）：四张 `Record<EmbeddingModelId, MessageKey>` 映射表。
- **存储位置页**（全部 `const { t } = useI18n()`）：
  - `StoragePanel.tsx`（257 → ≤295）：`limitOptions` 取 `t(option.labelKey)`；`purpose` / `locationSection` / `loading` ×2 / `libraryDirLabel` · `indexDirLabel` / `moving` · `changeLocation` · `changeLocationTitle` / `resetLocation` / `indexDesc` / `thumbSection` / `thumbCounting` / `tierLow` · `tierMid` · `tierHigh` / `thumbCount`（`{ count }`）/ `highLimitLabel`（FieldRow title + Select aria-label）· `highLimitTitle` / `clearing` · `clearHighThumbs` · `clearHighTitle` / `rebuildAll` · `rebuildAllTitle` / `thumbDesc` / `xmpSection`（`<FileText size={14} /> {t(...)}` 空格保留）/ `xmpEnableLabel` · `xmpDesc` · `xmpToggleOff` · `xmpToggleOn` / `xmpIgnoreLabel` · `xmpIgnoreDesc` · `xmpPromptRestore` · `xmpPromptIgnore` / `exportAllXmp` · `exportAllXmpTitle` / `checkExternal` · `checkExternalTitle` / `xmpImportNote` / `xmpProgressWriting` · `xmpProgressChecking` / `xmpProgressLabel` / `thumbDetailTitle` · `xmpDetailTitle` + `thumbDetail` · `xmpDetail` / `onSaved` → `autoBackupEnabled`（`{ days, keep }`）· `autoBackupDisabled`；
  - `StorageDataSection.tsx`（78 → ≤95）：`dataSection` / `autoBackup` · `autoBackupDesc` / `autoBackupSettings` / `configDesc` / `exporting` · `exportConfig` / `importing` · `importConfig` / `reloadUi` / `backupBoundary`；
  - `useStorageSettings.ts`（122 → ≤155）：`limitLabel` 走 `t(option.labelKey)`；`msgLimitSetFreed`（`{ label, size }`）· `msgLimitSet`（`{ label }`）· `msgLimitFailed` / `confirmClearAllTitle` · `confirmClearAllBody` / `msgThumbsCleared`（`{ count, size }`）· `msgThumbsEmpty` · `msgThumbsFailed` / `msgMoveFailed` · `msgMoveFailedWithReason`（`{ message }`）/ `moveDetailFiles`（`{ count }`）· `moveDetailStale` · `detailSeparator` / `msgMoved` · `msgMovedWithDetail`（`{ detail }`）；
  - `useXmpSettings.ts`（96 → ≤145）：`msgXmpDisabled` · `msgXmpEnabled` · `msgSettingsSaved` · `msgXmpSaveFailed` / `confirmExportXmpTitle` · `confirmExportXmpBody` / `msgXmpExported`（`{ written, skipped, failed }`）· `msgXmpExportSkipped`（`{ count }`）· `msgXmpExportPartFailed`（`{ count }`）· `msgXmpExportFailedWithReason`（`{ message }`）/ `msgXmpIgnored` · `msgXmpChecked`（`{ scanned }`）/ `confirmXmpImportTitle`（`{ count }`）· `confirmXmpImportBody` / `msgXmpSkippedImport`（`{ count }`）/ `msgXmpImported`（`{ imported, failed }`）· `msgXmpImportPartFailed`（`{ count }`）· `msgXmpCheckFailed`（`{ message }`）；
  - `useConfigTransfer.ts`（62 → ≤90）：`msgConfigExported`（`{ gear, path }`）· `msgConfigExportFailed`（`{ message }`）/ `configSkipped`（`{ count }`）· `configNeedsKey` · `msgConfigImported`（`{ imported, gear, skipped, key }`）· `msgConfigImportFailed`（`{ message }`）；
  - `shared/thumbs.ts`（83 → ≤88）：`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`（5 key）。
- **关于页**：
  - `AboutPanel.tsx`（295 → ≤335）：`const { t, locale } = useI18n()`；`updateHintText(status, t)` 8 分支（`updateDisabled` / `updateChecking` / `updateAvailable` `{ version }` / `updateDownloading` `{ percent }` / `updateDownloaded` `{ version }` / `updateLatest` / `updateError`；`disabled` 仍优先 `status.message`、`idle` → `null`）；`PathRow` 内取 `t`，默认空态 `emptyHint ?? t('settings.about.pathUnavailable')`、`aria-label` / `title` `openFolder`；`purpose` / `versionSection` / `{t('app.name')}` / `version`（`{ version }`）· `loadingVersion` / `restartInstall` / `checkUpdateTitle` / `checking` · `checkUpdate` / `updateProgress` / `diagSection` · `diagDesc` / `exporting` · `exportDiag` / `openLogDir` / `metricsTitle` · `metricsDesc` · `metricsLoading` / `metricsLines(metrics, locale)` / `metricsExportJson` · `metricsExportCsv` · `metricsClearConfirm` · `metricsClear` / `metricsTip` / `uninstallNote` / `dataDirTitle` / `dirLibrary`（`dirLibraryEmpty`）· `dirIndex` · `dirAppSettings`（`loadingDir`）· `dirAiModels`（`loadingDir`）；
  - `metricsView.ts`（53 → ≤80）：`metricsLines(report, locale = getLocale())` + `replyMark(value, locale)` + 6 行模板；
  - `useAboutSettings.ts`（140 → ≤165）：`msgOpenDirFailed`（`{ path, message }`）/ `msgDiagExported`（`{ path, size }`）· `msgExportFailed`（`{ message }`）/ `msgOpenLogDirFailed`（`{ message }`）/ `metricsExported`（`{ path, size }`）· `metricsExportFailed`（`{ message }`）· `metricsCleared` · `metricsClearFailed`（`{ message }`）。
- **`copy.ts` 清零删除**：`src/renderer/src/components/settings/copy.ts` 删除；`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`（`as const`，8 个 code 值 / 顺序不变）；`AgentPanel.tsx` 仅 import 1 行改动（`AGENT_ERROR_CODES` 并入 `./agentConnection` 导入）；settings 目录内 `from './copy'` 0 命中。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `TitleBar` / `Sidebar` / `Toolbar` / `Gallery` / `Lightbox` / `SettingsDialog.tsx` / `settings/shared.tsx` / `LanguageSection.tsx` / `AppearancePanel.tsx` / `useAppearanceSettings.ts` / `Llm*` × 7 / `llmText.ts` / `lib/llmHint.ts` / `AgentAuditSection.tsx` / `useLlmSettings.ts` / `useLlmUsage.ts` / `useAgentAccess.ts` / `useAiScope.ts` / `llmDraft.ts` / `settings/types.ts` / `shared/llm.ts` / `shared/skins.ts` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `components/ui/*` / `src/main/**`（`EMBEDDING_MODELS` 中文数据保留）。
- 字典 593 key 与命名见 `i18n` 域；切 `English` 后三页全部内容（模型说明 / 取舍标签 / 人像段 / 分类 / 范围 / 存储 / XMP / 数据管理 / 关于与 6 行统计）为英文，背景侧栏 / 顶栏仍中文（预期，6-F）。

#### Scenario: 切换语言后三页

- **WHEN** 中文默认态打开设置 → 语义搜图 / 存储位置 / 关于 tab
- **THEN** 三页文字、按钮、徽标、模型说明与取舍标签、范围汇总、限档与备份文案、关于页统计与版本与切前逐字一致（中文既有 22 场景 0 差异 + 新增 23 / 24 / 25 首录中文基线）
- **WHEN** 设置为 `English` 后打开语义搜图 tab
- **THEN** `Semantic models` / `In use` / `Not downloaded` / `… · 512 dimensions` / 英文模型说明 / `Chinese Strong` `Speed Fast` `Best for Chinese objects / scenes` / `Indexed 0/24` / `Download and use` / `Portrait detection model`（`Not imported` · `Optional · about 43 MB` · `Choose file` · `.onnx · 43,102,531 bytes`）；无残留中文
- **WHEN** 设置为 `English` 后打开存储位置 tab 并滚到底
- **THEN** 可见区为英文：写入 .xmp 尾部（`Ignore external changes` 等）+ `Data management and backup`（`Auto backup` / 英文说明 / `Auto backup settings` / `Export config` / `Import config` / 英文边界说明）+ `Advanced settings`；无运行期路径、无残留中文
- **WHEN** 设置为 `English` 后打开关于 tab
- **THEN** `Version and updates` / `Framepick` / `Version 0.10.1` / `Diagnostic logs`（英文说明 + `Export diagnostic log` / `Open log folder`）/ `Local usage stats`（英文说明 + 6 行英文统计）；`18-about-metrics` 底部英文 6 行 + `Export JSON…` / `Export CSV…` / `Clear stats` + 英文卸载提示

### Requirement: 新增截图场景 `23-settings-semantic` / `24-settings-storage` / `25-settings-about` 与 `18` 英文化（6-E）

- 脚本新增 `tpl(key, params)`（用当前语言 `DICT` 替换 `{name}` 占位符）；`SCENES` 末尾追加三条（均 `en: true`）：`23-settings-semantic`（语义搜图页顶部：`Chinese-CLIP 使用中` + `SigLIP 2 未下载 · 下载并使用` + 人像段 + 视口底部可见的自动索引标题；实际以 PNG 微调 `state`）、`24-settings-storage`（滚到底：写入 .xmp 尾部 / 数据管理与备份恢复 / 高级设置折叠）、`25-settings-about`（关于页顶部：`拾帧` + `版本 0.10.1` + 诊断日志 + 本地使用统计开头）；`18-about-metrics` 加 `en: true` 并把 `state` 的 05→关于 描述改为 `25-settings-about 后滚到底，逐行比对 6 条 [data-metrics-line]（字典模板 + 种子值）+ 导出 JSON… / 导出 CSV… / 清空统计三个按钮`。
- 流程：05 截图后插入 23（`[data-settings-tab="semantic"]` + `scrollTop = 0`；等 `semantic.modelSection` + `semantic.portraitSection` + `tpl('settings.semantic.indexedCount', { indexed: 0, total: 24 })`；`waitStableText` + `settle`）→ 24（`[data-settings-tab="storage"]` + `scrollTop = 0`；等 `storage.changeLocation` + `storage.highLimitLabel` + `storage.xmpEnableLabel` + `storage.dataSection`；`waitStableText`；连滚三帧到底 + 断言最大滚动位；`mouseMoved` 顶部 + `settle`）→ 25 / 18（`[data-settings-tab="about"]` + `scrollTop = 0`；等 `[data-metrics-line="launches"]`；按 `tpl` 计算 6 行期望并用 `JSON.stringify` 与 DOM 6 行 `textContent.trim()` 比对，且正文含 `about.versionSection` + `about.diagSection`；`waitStableText` + `settle` → 截 25 → 保留原 18 的三帧滚到底 / 断言 / 截图）→ 21 → 22 → 19 不变。
- 前置条件：23 依赖仓库开发模型目录 `models/chinese-clip`（`model_quantized.onnx` 190,842,404 B、`vocab.txt` 109,540 B，`.gitignore` 忽略）；缺失 / 大小不符时停止并报告、不得录 23 基线；24 顶部含 `.smoke/visual-<时间戳>` 运行期路径不入基线；25 开发态无更新按钮、显示 `版本 0.10.1`（bump 后需单场景重录，记观察）。
- 中文基线：`--update --scene 23-settings-semantic` / `24-settings-storage` / `25-settings-about` 分别生成 3 张新 PNG（`manifest.json` 25 条）；**旧 22 张 PNG（含 18）0 diff**；`check:screenshots` **25 场景 0 差异**。
- 英文基线：`update:screenshots:en` → **10 场景**（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）+ `manifest.json` 10 条。

### Requirement: 设置数据页 i18n 迁移 UI 约束（硬约束 32）

32. 语义搜图 / 存储位置 / 关于三页 i18n 迁移（批次 6-E）：只换文案来源（`t()`）不改 DOM 结构 / 类名 / 交互；行数上限 `SemanticPanel` ≤240 / `SemanticCategoriesSection` ≤170 / `SemanticScopeSection` ≤120 / `useSemanticModels` ≤170 / `useSemanticCategories` ≤125 / `StoragePanel` ≤295 / `StorageDataSection` ≤95 / `useStorageSettings` ≤155 / `useXmpSettings` ≤145 / `useConfigTransfer` ≤90 / `AboutPanel` ≤335 / `metricsView` ≤80 / `useAboutSettings` ≤165 / `thumbs.ts` ≤88 / `agentConnection.ts` ≤90 / `AgentPanel.tsx` 保持 232 / `semanticText.ts` ≤40 / `metricsView.test.ts` ≤155 / `settingsCopy.test.ts` ≤85 / `thumbs.test.ts` ≤100 / `semanticText.test.ts` ≤40 / 字典入口 `zh-CN.ts` · `en-US.ts` ≤20 与 6 个分片 `zh/{common,settings-ai,settings-data}.ts` · `en/*` 各 ≤350（R3 350 上限不放宽、分片无任何 import、入口 `.ts` 后缀导入、`tsconfig.json` 仅 +`allowImportingTsExtensions`）；模型元数据按模型 id 经 `semanticText.ts` 映射（不改 `src/main/**`）；`metricsLines(report, locale = getLocale())` 默认参数；`copy.ts` 删除、`AGENT_ERROR_CODES` 迁 `agentConnection.ts`、`AgentPanel.tsx` 仅 import；`settingsCopy.test.ts` 改写后中文行 ≤34；`thumbs.test.ts` 保持 12；`metricsView.test.ts` 保持 31；未迁文件 + `shared/llm.ts` + `shared/skins.ts` + `ui/*` + `src/main/**` + `shared/i18n/index.ts` + `scripts/check-i18n.mjs` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）；旧中文 22 张 PNG 0 diff；`check:i18n` 基线只降（约 253 文件 / 约 4,18x 行）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 25 场景 / 英文 10 场景）

- 中文基线：`tests/visual/baseline/` **25 场景**（新增 `23-settings-semantic.png`、`24-settings-storage.png`、`25-settings-about.png`；01–22 不变，含 18）；`manifest.json` 25 条（18 的 `state` 文本更新，PNG 0 diff）。
- 英文基线：`tests/visual/baseline-en/` **10 场景**（`01-welcome` / `05-settings` / `08-onboarding-steps` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about`）+ `manifest.json` 10 条（`locale: "en-US"`）。
- 脚本跨语言定位：新增 `tpl(key, params)`；18 的等待条件改 `tpl(...)` 计算 6 行 + `[data-metrics-line]` 逐行 `JSON.stringify` 比对 + `DICT['settings.about.versionSection']` / `diagSection`；23 / 24 / 25 等待文本取 `DICT['settings.semantic.modelSection']` / `portraitSection`、`DICT['settings.storage.changeLocation']` / `highLimitLabel` / `xmpEnableLabel` / `dataSection`、`DICT['settings.about.versionSection']` / `diagSection`。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 语义搜图页 3 组件 + 2 hooks + `semanticText.ts` / 存储位置页 2 组件 + 3 hooks + `thumbs.ts` / 关于页 `AboutPanel` + `metricsView.ts` + `useAboutSettings` 全部文案 `t()`（0 裸中文）；`copy.ts` 已删除且 `from './copy'` 0 命中；`AGENT_ERROR_CODES` 在 `agentConnection.ts`、`AgentPanel.tsx` 仅 import；`settingsCopy.test.ts` 改写后全过且中文行 ≤34。
- [ ] `semanticText.test.ts` 2 用例、`metricsView.test.ts` +1、`thumbs.test.ts` +1 全过；`i18n.test.ts` 593。
- [ ] 中文 25 场景：新增 23 / 24 / 25 各单场景生成，旧 22 张 PNG 0 diff；`check:screenshots` 25 场景 0 差异。
- [ ] 英文 10 场景：`baseline-en/` 01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 + manifest 10 条；人工复核 18 / 23 / 24 / 25（英文完整 / 无残留中文 / 无溢出 / 24 无运行期路径）；`check:screenshots:en` 10 场景 0 差异。
- [ ] `typecheck` / `test`（99 文件 ≥726）/ 守卫 / `check:i18n`（593/593、基线只降）/ `build` 全绿。
