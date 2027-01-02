# Delta 规格 · workspace-ux（localize-workspace-dialogs）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-G4a · i18n 主链路第四批 a）。业务弹窗 9 件（`AutoTagDialog` 28 / `SmartFilterDialog` 28 / `AutoBackupDialog` 21 / `SelfHealDialog` 21 / `RelocateDialog` 20 / `AdviceDialog` 18 / `selfheal/RebuildSection` 18 / `DuplicatesDialog` 8 / `AiDataNotice` 4）+ 设备 2 件（`EquipmentDialog` 94 / `GearSearch` 27）+ 组件图鉴（`dev/KitGallery` 65）共 12 文件 352 行文案改由字典 `t()` / `translate(locale, …)` 提供（**中文视觉一字不变**）；**无截图场景改动**（中文 26 场景 / 英文 23 场景基线 0 改动）；字典 1636 → **1985 key**（+349，4 对新分片）；`check:i18n` 基线 216 / 3,178 → **204 文件 / 2,826 行**。

---

## ADDED Requirements

### Requirement: 业务弹窗群 i18n 化（批次 6-G4a）

- **AI 工具弹窗（`flow-ai-tools` 分片 83 key）**：
  - `AutoTagDialog.tsx`（275 → **≤290**；`useI18n()`）：24 key——加载态 aria / 标题 `自动归类`、`读取设置…`、说明段 `intro { status }`（`statusReady { model, indexed, total, tagged }` / `statusLoading`，折行空格保留）、`categoriesHint`（`「AI 自动归类（自定义模型，最多 12 张）」`）、`unindexedNote { count }`、`判定阈值` / `thresholdHint`、`categoriesLabel { selected, total }`、进度 `preparing { current }` / `classifying` / `progressLabel`、结果 `resultLine { total, assigned, below }` + `belowThreshold { count }`、`footerNote`、清除确认 `confirmTitle` / `confirmBody`、完成 / 清除 toast `finished { assigned, total }` / `cleared { removed }`、`clear` / `close` / `classifyingBusy` / `start`。
  - `SmartFilterDialog.tsx`（266 → **≤285**；`useI18n()`）：28 key——`quotaKind`（`筛选`，传 `useAiQuotaHint` / `quotaHintForCapability` 第三参）、确认 `confirmTitle` / `confirmBody { count, hint }`、`scopeRating { rating }` / `scopeFolder` / `scopeJoin`、标题 `AI 智能筛选`、`closeTitle` / `close`、`inputAria` / `placeholder`、`viewCount { total, max, loaded, skipped }` + `loadedNote` / `skippedNote { count }`、`runTitle { mod }` / `filtering` / `start`、`noCandidates { scope }` + `scopeNeed { hint }`、`evaluatedBefore { count }` / `evaluatedAfter`（中间保留 `<span className="text-[var(--accent-emphasis)]">{matched.length}</span>`）、`errorsSep`（`.join` 分隔符）、`noMatch` / `noReason`、`footerNote { count, heavy }` + `heavyNote`、`goSettings` / `apply`。
  - `AdviceDialog.tsx`（239 → **≤255**；`toPlainText(advice, locale = getLocale())` + 组件 `useI18n()`）：25 key——`quotaKind`（`建议`，传 `useAiQuotaHint` 第三参）、`toPlainText` 的 `plainTitle { summary }` / `plainDirections` / `plainParameters` / `plainParamLine { name, value, why }` / `plainStyleRefs { refs }` / `styleJoin`、标题 / `closeTitle` / `close`、`idleHint` / `loading`、三段标题 `sectionDirections` / `sectionParameters` / `sectionStyles`、`emptyResult`、`footerDone` / `footerIdle`、`copied` / `copy`、`goSettings`、`quotaHardTitle`、`generate` / `generating` / `regenerate`；`copy()` 调 `toPlainText(advice, locale)`。
  - `AiDataNotice.tsx`（40 → **≤50**；`useI18n()`）：6 key——`localText`、`externalPrefix { line }`、`unknownFallback`、`tagLocal` / `tagExternal` / `tagUnknown`。
- **维护类弹窗（`flow-maintenance` 分片 91 key）**：
  - `AutoBackupDialog.tsx`（172 → **≤185**；`useI18n()`）：21 key——`INTERVALS` 改 `labelKey: MessageKey`（`everyDay` / `every3Days` / `weekly` / `biweekly`）、`title`（aria + 标题）、`loading` / `close`、`enableTitle` / `enableHint`、`intervalLabel`、`keepLabel` / `keepCount { count }`、`locationLabel` / `defaultLocation` / `change` / `restoreDefault`、`lastRun { value }` + `neverRun`、`note`、`cancel` / `save`。
  - `SelfHealDialog.tsx`（282 → **≤295**；`useI18n()` + `MessageKey`）：22 key——`MODES` 改 `labelKey`（`modeBackup` / `modeRebuild` / `resetAction`，`resetAction` 兼作模式选项与操作按钮）、`CONTEXT_TEXT` → `CONTEXT_KEY: Record<HealContext, MessageKey>`（`ctxCorrupt` / `ctxMissing` / `ctxManual`）、`missingRestoreDir` / `missingLibraryDir`、`confirmResetTitle` / `confirmResetBody`、`title` / `close`、`backupIntro` / `loadingBackups` / `noBackups` / `externalBackup { name }` / `chooseBackup` / `restoring` / `restore`、`resetIntro` / `creating`、`oldIndexNote`。
  - `selfheal/RebuildSection.tsx`（133 → **≤145**；`useI18n()` + `MessageKey`）：19 key——`PHASE_TEXT` → `PHASE_KEY: Record<HealProgress['phase'], MessageKey>`（`phaseBackup` / `phaseScan` / `phaseXmp` / `phaseDone`）、`pickFolderFirst`、`intro`、`targetLabel` / `noFolder` / `chooseFolder`、`rebuilding` / `start` / `preparing`、`completeTitle`、`statScanned` / `statXmpFound` / `statXmpApplied` / `statXmpFailed`（各 `{ count }`）、`notRecoveredNote`、`enterLibrary`；` · ${done}/${total}` 非中文拼装保留。
  - `RelocateDialog.tsx`（237 → **≤250**；`useI18n()`）：21 key——`finished { count, failed }` + `failedSuffix { count }`、`title` / `close`、`intro`（`EXIF 拍摄信息` 折行空格）、`scanning` / `pickFolder` / `reuseLast { name }`、`scanned` / `autoMatched` / `mapped` / `pending` / `unmatched` / `conflicts`、`autoSection` / `moreHidden { count }` / `pendingSection` / `noMatch` / `changeFolder`、`applying` / `applyCount { count }`。
  - `DuplicatesDialog.tsx`（105 → **≤115**；`useI18n()`）：8 key——`title` / `summary { groups, total }` / `close` / `comparing` / `empty` / `similarCount { count }` / `removeRest` / `keepPrefix`（尾随空格 `保留 · `）。
- **未迁移（0 diff）**：`App.tsx`、`Gallery` / `Lightbox` / `DetailPanel` / `Portrait*` / `inspector/*` / `hooks/useShortcuts` / `lib/{aiQuota,aiCost,aiScope,format,errorHint,urlImport}.ts` / `settings/useLlmSettings`（6-G4b / 6-H）；`src/main/**` / `shared/*` 其余。

#### Scenario: 中文默认态业务弹窗一字不变

- **WHEN** 中文默认态打开自动归类 / AI 智能筛选 / 后期建议 / 自动备份 / 修复图库索引 / 用 XMP 重建 / 重新定位丢失文件 / 重复照片，并查看 AI 数据去向提示
- **THEN** 全部文案与迁移前逐字一致（含 `自动归类` 说明段的折行空格与 `目前 `、`共 N 张 · 已归类 M 张 · K 张低于阈值`、`当前视图 N 张 · 本次最多看 30 张（从已加载的照片里取前 30 张）`、`需 4 星及以上，且在选中的文件夹里`、`看了 20 张，命中 3 张`、`已接回 3 张 · 失败 1`、`上次自动备份：…`、`保留 · ` 前缀等）；`toPlainText(advice)` 不传 `locale` 时输出旧中文；`check:screenshots` 中文 26 场景 0 差异且基线 0 改动

#### Scenario: English 下业务弹窗全英文（配额行过渡态）

- **WHEN** `--locale en` 打开自动归类 / AI 智能筛选 / 后期建议 / 自动备份 / 修复图库索引 / 重新定位 / 重复照片
- **THEN** 可见文案为英文（`Auto-tag` / `AI smart filter` / `Post-processing advice` / `Auto backup` / `Repair library index` / `Relocate missing files` / `Duplicate photos`）；`toPlainText(advice, 'en-US')` 输出英文分段（`Post-processing advice · …` / `Editing directions:` / `Suggested settings:` / `Style references: …`）
- **WHEN** `--locale en` 查看 AI 弹窗的配额提示行 `hint.line`
- **THEN** `lib/aiQuota.ts` 仍中文（6-G4b 范围）→ 该行中英混排属已知过渡态，6-G4b 迁移后全英文

### Requirement: 设备与器材 i18n 化（批次 6-G4a）

- **`EquipmentDialog.tsx`**（891 → **≤891**，快照零余量；压 lucide import 15 → 1 行抵消；主组件与 `GearForm` 各 `useI18n()`）：`CATEGORY_LABEL` → `CATEGORY_LABEL_KEY: Record<GearCategory, MessageKey>`（`flow.equipment.category.{body,lens,tripod,flash,light,gimbal,other}`），`SENSOR_LABEL` → `SENSOR_LABEL_KEY: Record<string, MessageKey>`（`ff` / `compact`，`apsc` / `m43` 保留字面量）；`specSummary(item: GearSpec, locale: Locale = getLocale())` 走 `translate(locale, 'flow.equipment.spec.{ibis,noIbis,macro,stabilized,payload}')`；88 key 全量替换（`planText` / `kitText` 的 `planTitle { scenario }` / `lineBody` / `lineLens` / `lineItem` / `lineOptional` / `lineWeight { weight }`；方案摘要行 `noBody` / `noLens` / `accessoryCount { count }`；`usageMatched { matched, total }` + `usageUnmatchedNote`；`filterAll { count }` / `shotCount { count }` / `score { score }` / `weightApprox { weight }` / `planName { scenario }`；confirm ×2；GearForm 全字段 / 复选 / 按钮 / placeholder）。
- **`GearSearch.tsx`**（256 → **≤275**；`useI18n()`）：`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` 共用 `flow.equipment.*` 共享 key；`summary(spec, locale: Locale = getLocale())`（`ibis` / `stabilized` → `flow.equipment.spec.stabilized`，`macro` → `spec.macro`，`payload { weight }`）；18 个 `flow.gearSearch.*` key（`titleReplace` / `titleAdd` / `subtitle` / `close` / `searchAria` / `searchPlaceholder` / `filterAll` / `empty` / `emptyHint` / `titleOwned` / `titleAddItem` / `specFallback` / `ownedCount { count }` / `added` / `footerReplace` / `footerAdd` / `manual { suffix }` + `manualName { name }`）。
- **共享 key 组**：`flow.equipment.category.*` 7 / `sensor.*` 2 / `spec.*` 5（`ibis` 机身防抖 / `noIbis` 无防抖 / `macro` 微距 / `stabilized` 防抖 / `payload` 承重 {weight}kg），两文件各自保留字面量映射（I2）；`flow.equipment.category.lens` 兼作 PlanLine 镜头标签、`spec.ibis` / `spec.macro` 兼作表单复选标签。
- **未迁移（0 diff）**：`src/main/gear.ts`（设备目录 / 场景数据）；`src/shared/*` 其余。

#### Scenario: 中文默认态设备界面一字不变，English 全英文

- **WHEN** 中文默认态打开设备与搭配（我的设备 / 场景搭配 / 添加编辑表单 / 器材搜索 / 复制清单 / 存为方案 / 删除确认）
- **THEN** 全部文案与迁移前逐字一致（`specSummary` 输出 `全画幅` / `机身防抖` / `无防抖` / `微距` / `防抖` / `承重 3kg`，`summary` 输出 `防抖` / `微距` / `承重 3kg`；`人像方案 · 拾帧` / `机身：Nikon Zf` / `可选 闪光灯：…` / `总重：约 1.2 kg` / ` + 2 件配件` 等）；`specSummary(item)` / `summary(spec)` 不传 `locale` 时输出旧中文
- **WHEN** `--locale en` 打开设备与搭配 / 器材搜索
- **THEN** `Gear and kits` / `My gear` / `Scenario kits` / `Body` `Lens` `Tripod` `Flash` `Light` `Gimbal` `Other` / `Full frame` / `1-inch` / `In-body stabilization` / `No stabilization` / `Payload 3 kg` / `Search a model; specs fill in automatically` / `Replace model` / `Add gear` / `Fill in manually "Zf"` 等

### Requirement: 开发者组件图鉴 i18n 化（批次 6-G4a）

- **`dev/KitGallery.tsx`**（273 → **≤290**；`useI18n()` + `MessageKey`）：69 个 `flow.kit.*` key；`SELECT_OPTIONS` 改 `Array<{ value: string; labelKey: MessageKey }>`（`selectFollowDefault` / `selectLocal` / `selectExternal`）并在组件内映射为 `selectOptions` 供两处 `<Select>`；`menuIdle` 初值、`menuSelected { label }` 5 处（`menuCopyConfig` / `menuDefault` / `delete` / `menuExportConfig` / `menuImportConfig`）；`Section title/hint`、按钮、IconButton aria、Field / FieldRow / SwitchRow、Select 示例、当前值（`followDefaultInParens`）、演示行、Modal / Toast（`toastCopied` / `toastSaved` / `toastError`）、SearchInput、焦点环段全部 `t()`；`VARIANTS`（`primary` / `ghost` / `danger` / `danger-solid`）与技术 `title`（`Button` / `IconButton` / `Field / FieldRow / SwitchRow` / `Select` / `Menu` / `Modal` / `Toast` / `SearchInput`）保留字面量；DOM / 类名 / 交互不变。

#### Scenario: 中文默认态图鉴一字不变，English 全英文

- **WHEN** 中文默认态打开 `out/renderer/kit.html` 组件图鉴逐段查看
- **THEN** 全部演示文案与迁移前逐字一致（`拾帧 · 组件图鉴` / `深色预览` / `浅色预览` / `4 种变体 × 3 档高度（sm 28 / md 32 / lg 38）+ 禁用态` / `焦点环样例` / `已选择：复制配置` / `尚未选择菜单项` 等）
- **WHEN** `--locale en` 打开组件图鉴
- **THEN** `Framepick · UI kit gallery` / `UI kit 1.0 primitive states; no IPC, no library data.` / `Dark preview` / `Light preview` / `Focus ring example` / `Selected: Copy config` / `No menu item selected yet` 等

### Requirement: 6-G4a i18n 迁移 UI 约束（硬约束 37）

37. 业务弹窗 / 设备 / 组件图鉴 i18n 迁移（批次 6-G4a）：只换文案来源（`t()` / `translate(locale, …)`）不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；行数上限 `EquipmentDialog.tsx` ≤891（快照零余量，压 lucide import 15 → 1 行）/ `GearSearch.tsx` ≤275 / `AutoTagDialog.tsx` ≤290 / `SmartFilterDialog.tsx` ≤285 / `AdviceDialog.tsx` ≤255 / `AiDataNotice.tsx` ≤50 / `AutoBackupDialog.tsx` ≤185 / `SelfHealDialog.tsx` ≤295 / `selfheal/RebuildSection.tsx` ≤145 / `RelocateDialog.tsx` ≤250 / `DuplicatesDialog.tsx` ≤115 / `dev/KitGallery.tsx` ≤290 / 新分片 `zh|en/flow-equipment.ts` ≤115 / `flow-ai-tools.ts` ≤90 / `flow-maintenance.ts` ≤100 / `flow-kit.ts` ≤80 / `zh-CN.ts` 23 / `en-US.ts` 44；`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` / `CONTEXT_KEY` / `PHASE_KEY` / `INTERVALS` labelKey / `SELECT_OPTIONS` labelKey 字面量映射；`specSummary` / `summary` / `toPlainText` 加 `locale: Locale = getLocale()` 默认参数并在调用点传 `locale`；`SmartFilterDialog` / `AdviceDialog` 的 `kind` 参数改 `quotaKind` key（`lib/aiQuota.ts` 不动）；空白口径（折行空格、en 前导空格、`accessoryCount` 前导空格、`keepPrefix` 尾随空格、en 尾随空格 `scopeJoin` / `errorsSep` / `styleJoin`、前导 ` · ` 的 4 条）不得 trim；`App.tsx` / 6-G4b 范围（`Gallery` / `Lightbox` / `DetailPanel` / `Portrait*` / `inspector/*` / `useShortcuts` / `lib/{aiQuota,aiCost,aiScope}`）/ `lib/{format,errorHint,urlImport}` / `settings/useLlmSettings` / `src/main/**` / `shared/*` 其余 0 diff；`scripts/check-screenshots.mjs` / `tests/visual/baseline*` **0 改动**；`check:i18n` 基线只降（204 文件 / 2,826 行）；`CURRENT_SCHEMA = 12`。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 26 场景 / 英文 23 场景；6-G4a 0 改动）

- 中文基线：`tests/visual/baseline/` **26 场景**，本 change **0 改动**（不重录、0 差异；`13-pick-export-pdf` 允许既有日期差异）。
- 英文基线：`tests/visual/baseline-en/` **23 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26），本 change **0 改动**（不重录、0 差异）；本批 12 文件不在任一场景画面内；6-G4b（拟）迁移 `App` / `Gallery` / `Lightbox` / `DetailPanel` / `Portrait*` / `inspector` / `useShortcuts` / `lib/{aiQuota,aiCost,aiScope}` 后再把 `02-empty-library` / `03-gallery` / `04-lightbox` 加英文（26/26）。
- 脚本：`scripts/check-screenshots.mjs`（1823 非空 / 1884 行）0 改动；`SCENES` / `EN_SCENE_IDS`（23 个）不变。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 12 个源文件（`EquipmentDialog` / `GearSearch` / `AutoTagDialog` / `SmartFilterDialog` / `AdviceDialog` / `AiDataNotice` / `AutoBackupDialog` / `SelfHealDialog` / `selfheal/RebuildSection` / `RelocateDialog` / `DuplicatesDialog` / `dev/KitGallery`）全部 `t()` / `translate(locale, …)`；CJK 行归零；字面量映射落位；`specSummary` / `summary` / `toPlainText` 默认 `locale` 参数；`quotaKind` 替换；`App.tsx` / 6-G4b 范围 0 diff。
- [ ] 12 文件行数在 proposal §3.3 上限内（`EquipmentDialog` 891 不涨）；`npm test` 101 文件 / 737 用例；字典 1985 key（+349，4 对分片）；`check:i18n` 基线 204 文件 / 2,826 行。
- [ ] 截图脚本与中英基线 0 改动；中文 26 场景 0 差异、英文 23 场景 0 差异。
- [ ] `typecheck` / `test` / 守卫 / `check:i18n`（含 `--self-test`）/ `check:architecture`（340 非测试文件、快照 29 不上调）/ `build` 全绿。
