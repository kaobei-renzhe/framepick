# Change 提案 · localize-cull-and-import（批次 6-G2 · i18n 主链路第二批：挑片台 `features/cull/*` 6 文件 61 行 + 导入 `useImport` / 3 组件 68 行 → 124 key / 2 对新增 `flow-cull`・`flow-import` 分片 + 英文基线 18 → 21 场景）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P2 主链路第二段（6-G 拆细：6-G1 已完成，6-G2 按主人 2027-01-02 指令「先挑片台 cull 61 导入 68」收窄为本篇）。6-G1 已迁：项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature `copy.ts` 清零（266 key，5 对 `flow-*` 分片）。本篇把**挑片台（`features/cull/*` 6 文件 61 中文行）** 与**导入流程（`hooks/useImport.ts` 17 + `components/{ImportDialog,ImportStatusCard,ResumeImportCard}.tsx` 12 / 31 / 8 = 68 中文行）** 的裸中文全部迁入字典（56 + 68 = **124 key**，2 对新分片 `zh|en/flow-cull.ts`・`zh|en/flow-import.ts`），挑片台 3 个截图场景（09 / 11 / 12）加入英文基线（18 → **21 场景**）；中文 26 场景 0 差异（不重录）。
> **6-G 拆法（2027-01-02 更新）**：**6-G1 `localize-feature-copies` ✅（`eb11ff7` / `dd09a00` / `21fe5d5`）** → **6-G2 `localize-cull-and-import`（本篇）** → 6-G3（拟）`localize-pick-and-export`（`PickDelivery` 79 / `PickImportDialog` 34 / `PickExportDialog` 自身 28 / `FinalsExportDialog` 47 / `DraftPhotoPicker` 21 / `DeliverMode` 自身 7 ≈ 216 行 / 6 文件；完工后 `13` / `16` 可进英文基线）→ 6-G4（拟）`localize-workspace-ui`（`App.tsx` 153 / `PortraitWorkspace` 81 / `PortraitReview` 17 / `PortraitStatusCard` 6 / `Lightbox` 36 / `Gallery` 15 / `DetailPanel` 2 / inspector 5 件 132 / `EquipmentDialog` 94 / `GearSearch` 27 / 其余业务弹窗约 166 / `hooks/useShortcuts` 2 / `lib/{format 11,aiQuota 5,aiCost 2,aiScope 2,urlImport 1}` / `dev/KitGallery` 65 / `settings/useLlmSettings` 1，约 825 行，可能再拆 a/b）→ 6-H `localize-content-data`（主进程 851 + shared 21 + 其余测试）→ 6-I `i18n-acceptance`。**6-I 前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-G1 归档后 HEAD（**`21fe5d5`**）；工作区干净；测试 **101 文件 / 736 用例**；中文截图 **26 场景** + 英文基线 **18 场景**（01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **232 文件 / 3,523 行**；字典 **1292 key**（入口 `zh-CN.ts` 15 非空 / `en-US.ts` 28 非空 + `zh|en` 十二分片：`common` 127/131、`settings-ai` 218/218、`settings-data` 257/257、`shell` 156/156、`sidebar` 114/114、`toolbar` 123/123、`dialogs` 52/52、`flow-projects` 161/161、`flow-delivery` 55/55、`flow-pickbook` 39/39、`flow-crash` 15/15、`flow-agent` 11/11）；非测试源码 **324** 文件、快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **挑片台 6 文件 61 行 + 导入 4 文件 68 行，共 129 中文行集中在这两处**：`features/cull/{CullWorkspace 26,CullCompare 10,cullView 10,CullReportCard 7,useCull 7,useCullKeys 1}`（`CullFilmstrip` / `cullPrefs` 0 中文）与 `hooks/useImport.ts 17` + `components/ImportDialog.tsx 12` / `ImportStatusCard.tsx 31` / `ResumeImportCard.tsx 8`。迁完 10 个文件 CJK 行全部归零，`check:i18n` 基线 232 / 3,523 → **222 文件 / 3,394 行**（−10 文件 / −129 行）。
- **124 key 拆 2 对纯数据分片（各 ≤170 非空）**：`zh|en/flow-cull.ts`（**56**：`flow.cull.*`，含 `badge.*` 4 / `report.*` 4 / `progress.*` 2 / `flag.*` 3 / `compare.*` 9 / `reportCard.*` 4 / `notify.*` 7）与 `zh|en/flow-import.ts`（**68**：`flow.import.*`，含 `status.*` 13 / `progress.*` 3 / `stat.*` 5 / `summary.*` 6 / `resume.*` 8 / `notify.*` 18）；入口 `zh-CN.ts` 15 → **17** / `en-US.ts` 28 → **32**；字典 1292 → **1416 key**。`flow-*` 分片体量：`flow-cull` 59 非空 / `flow-import` 71 非空（均 ≤170；不动已近上限的 `flow-projects` 161）。
- **`cullView.ts` 加 `locale: Locale = getLocale()` 默认参数（第 4 个先例纯函数模块）**：`suggestionBadges(item, groups, experimental, locale?)` / `reportHeadline(total, locale?)` / `reportItems(report, experimental, locale?)` / `progressLabel(progress, locale?)` 走 `translate(locale, 'flow.cull.*', { … })`；导出常量 `CULL_EMPTY_TEXT`（10 行中唯一的非函数文案）删除、改 `flow.cull.emptyText` 由 `CullWorkspace` 的 `t()` 取；`navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变；`cullView.test.ts` 既有 5 用例（中文断言）**0 diff** + 1 个英文用例。
- **3 个 hooks 的文案**：`useCull` 7 条 notify（无图库 / 分析失败 / 推翻建议失败 / 评分失败 / 标记失败 / 已采纳建议 `{count}` / 采纳失败）→ `const { t } = useI18n()` + 用到 `t` 的 `useCallback` 依赖补 `t`；`useImport` 17 行 18 key（导入失败 / 忽略上次 / 重试三条 + `retryDonePartial` 拆分 / 导入中 / 刷新 parts 7 段 + 离线目录 + 缺失目录 + `syncDone` 模板 `{parts}{roots}` / 刷新失败）→ 同样 `useI18n()` + 依赖补 `t`；`useCullKeys` 唯一 toast「这张不在分组里」在 `keydown` 事件里取 `translate(getLocale(), 'flow.cull.notInGroup')`（事件发生时的当前语言；`useEffect([])` 闭包结构不变，不引订阅重渲）。
- **6 个组件**：`CullWorkspace`（FLAG_ACTIONS 改 `labelKey` 映射 + `flagActionTitle` `{label}（{hint}）` 模板 + 23 处文案）/ `CullCompare`（9 key + 复用 `badge.keep` 与 `flag.*`）/ `CullReportCard`（4 key + 复用 `cancel` / `reanalyze`）/ `ImportDialog`（12 key）/ `ImportStatusCard`（30 key + 复用 `flow.import.close`：运行中文案 5 分支、进度 label 3 分支、统计 4 项、总结文案 4 分支 + 错误块）/ `ResumeImportCard`（8 key）；`App.tsx` 只传回调与数据、**0 diff**。
- **截图脚本 3 处选择器本地化 + 3 个场景加英文**：`--locale en` 整条流程会跑 09 / 11 / 12，挑片台英文化后原中文字面量等待会失败 → L1354 `'导入照片并开始分析后，这里会出现挑片建议'` → `DICT['flow.cull.emptyText']`；L1420 `'这 24 张里：'` → `tpl('flow.cull.report.headline', { total: 24 })`；L1429 `'进入挑片台'` → `DICT['flow.cull.reportCard.enter']`；`SCENES` 的 `09-cull-placeholder` / `11-cull-report` / `12-cull-compare` 加 `en: true`（`description` / `state` 0 改动）→ 英文基线 **18 → 21 场景**（旧 18 张不重录、只单场景补 3 张，避免无谓字节变化）。
- **中文一个字都不能变**：字典 zh 值逐字来自现有源码（模板改占位符：`这 {total} 张里：`、`相似组 · 共 {count} 张`、`{value} 星`、`{label}（{hint}）`、`{name} 等 {count} 个位置` 等）→ 中文 26 场景 0 差异（不重录）；`flow.cull.progress.analyzingCount` 与 `flow.import.notify.syncDone` 的条件尾段沿用 6-G1 的「调用方拼 ` · ` 前缀 / `{parts}{roots}`」口径。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh/flow-cull.ts`（≈59 非空）/ `zh/flow-import.ts`（≈71 非空） | 纯数据分片（无任何 import / 运行时代码）：`zhFlowCull`（56 key）/ `zhFlowImport`（68 key），按 §3.1 两张表逐字写入（`export const … = { … } as const`，键序同表） |
| **新增** `src/shared/i18n/en/flow-cull.ts`（≈59）/ `en/flow-import.ts`（≈71） | 英文分片（无任何 import）：`enFlowCull` / `enFlowImport`，键序与 zh 一一对应，值按表 en 列逐字写入（普通对象字面量，无 `as const`） |
| `src/shared/i18n/zh-CN.ts`（15 → 17 非空） | 新增 2 个 `.ts` 后缀 import（`./zh/flow-cull.ts` / `./zh/flow-import.ts`）；`zhCN` 尾部追加 `...zhFlowCull, ...zhFlowImport`；既有 1292 key 0 改动 |
| `src/shared/i18n/en-US.ts`（28 → 32 非空） | 同上 2 个 en 分片 import 与 2 行 spread；`Record<MessageKey, string>` 不变 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数断言 `1292` → **`1416`**（其余 0 改动） |
| `src/renderer/src/features/cull/cullView.ts`（66 → ≤85） | 加 `translate, type Locale` + `getLocale` import；**删除** `export const CULL_EMPTY_TEXT`；4 个带文案函数加 `locale: Locale = getLocale()` 末参（§3.2 A）；`navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变 |
| `src/renderer/src/features/cull/CullWorkspace.tsx`（336 → ≤365） | `const { t, locale } = useI18n()`；`import type { MessageKey }`；`FLAG_ACTIONS` 改 `labelKey: MessageKey`（`flow.cull.flag.{keep,reject,clear}`）+ `flagActionTitle` 模板；22 处文案 `t()`（含 `loading` / `cancel` / `backToLibrary` / `title` / `startAnalyze` / `exitTitle` / `exit` / `ratingLabel` / `starTitle` / `compareTitle` / `compareDisabledTitle` / `compare` / `reanalyzing` / `reanalyze` / `experimentalTitle` / `experimental` / `dismissTitle` / `dismiss` / `noPhotos`）；`CULL_EMPTY_TEXT` → `t('flow.cull.emptyText')`；`progressLabel(cull.progress, locale)` / `suggestionBadges(current, groups, cull.experimental, locale)`；flag 行 `flag.keep` / `flag.reject` |
| `src/renderer/src/features/cull/CullCompare.tsx`（140 → ≤160） | `const { t, locale } = useI18n()`；`compare.titleSimilar` / `titleBurst` / `count`（`{ count: group.memberIds.length }`）/ `back` / `unavailable` / `unrated` / `pick` / `adopt` / `hint`；推荐角标复用 `t('flow.cull.badge.keep')`；flag 复用 `flow.cull.flag.{keep,reject}`；`suggestionBadges(item, [group], experimental, locale)` |
| `src/renderer/src/features/cull/CullReportCard.tsx`（63 → ≤72） | `const { t, locale } = useI18n()`；`reportCard.{experimentalTitle,experimental,enter,closeTitle}`（`closeTitle` 同时给 `title` 与 `aria-label`）；复用 `flow.cull.cancel` / `flow.cull.reanalyze`；`progressLabel(cull.progress, locale)` / `reportHeadline(report?.total ?? 0, locale)` / `reportItems(report, cull.experimental, locale)` |
| `src/renderer/src/features/cull/useCull.ts`（237 → ≤262） | hook 内 `const { t } = useI18n()`；7 条 `notifyRef.current(...)` → `t('flow.cull.notify.*', { message } / { count: others.length })`（`analyze` / `dismiss` / `setRating` / `setFlag` / `adoptGroup` 的 `useCallback` 依赖补 `t`） |
| `src/renderer/src/features/cull/useCullKeys.ts`（88 → ≤92） | `import { translate } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`onHint('这张不在分组里')` → `onHint(translate(getLocale(), 'flow.cull.notInGroup'))`（`useEffect([])` 与 `latest` ref 结构不变） |
| `src/renderer/src/hooks/useImport.ts`（224 → ≤262） | hook 内 `const { t } = useI18n()`（`./useI18n`）；18 个 `flow.import.notify.*` key（§3.2 E：`retryDone` / `retryDonePartial` 按 `result.failed` 二选一；`syncLibrary` 的 `parts` 7 段 + `notes` 2 条 + `roots` 拼接 + `syncDone` `{ parts, roots }`）；`startImport` / `discardPendingImport` / `retryFailedImports` / `syncLibrary` 的 `useCallback` 依赖补 `t` |
| `src/renderer/src/components/ImportDialog.tsx`（136 → ≤150） | `const { t } = useI18n()`（`../hooks/useI18n`）；12 个 `flow.import.*` key（标题 / 关闭 aria / 说明 / 两个开关 label + hint / 选项记忆 / 归档说明 / 取消 / 选择照片 / 选择文件夹） |
| `src/renderer/src/components/ImportStatusCard.tsx`（164 → ≤200） | `const { t } = useI18n()`；30 个新 key + 复用 `flow.import.close`（§3.2 F：运行中 title 5 分支 / 进度 label 3 分支 / 统计 `stat.*` / `status.preparing` 两处 / `remainingFiles` / 暂停继续 / 取消导入 / 后台提示 / 总结 title 4 分支 / `stat.{importedOk,skipped,failed,relinked}` / `summary.{scanned,switchedFolder,errorsTitle,moreErrors,retryFailed,viewFailed}`） |
| `src/renderer/src/components/ResumeImportCard.tsx`（48 → ≤60） | `const { t } = useI18n()`；8 个 `flow.import.resume.*` key（`multiPaths` `{ name, count }` / `title` / `discardTitle` / `progress` `{ done, total }` / `scanning` / `resume` / `discard` / `note`）；`folderName(...)` 不变 |
| `src/renderer/src/features/cull/cullView.test.ts`（99 → ≤120；中文行 20 持平） | 既有 5 用例 0 改动；**+1 英文用例**（§3.5，无中文行） |
| `scripts/check-screenshots.mjs`（1818 → ≤1835 非空） | 3 处选择器 / 断言改 `DICT` / `tpl`（§3.4）；`SCENES` 给 `09-cull-placeholder` / `11-cull-report` / `12-cull-compare` 各加 `en: true`；`description` / `state` 0 改动；其余流程 0 改动 |
| `tests/visual/baseline/` | **0 改动**（中文 26 场景 0 差异，不重录） |
| `tests/visual/baseline-en/` | 新增 `09-cull-placeholder.png` / `11-cull-report.png` / `12-cull-compare.png`（单场景 `--update --locale en --scene <id>` 生成）；`manifest.json` 18 → **21 条**；旧 18 张 PNG **0 diff**（不重录） |
| `scripts/i18n-baseline.json` | `--update` 只降：移出 **10** 个文件 / **129** 行（`features/cull/CullWorkspace.tsx` 26、`CullCompare.tsx` 10、`cullView.ts` 10、`CullReportCard.tsx` 7、`useCull.ts` 7、`useCullKeys.ts` 1；`hooks/useImport.ts` 17、`components/ImportDialog.tsx` 12、`ImportStatusCard.tsx` 31、`ResumeImportCard.tsx` 8）→ **222 文件 / 3,394 行**（以实际为准；`cullView.test.ts` 中文行 20 持平） |

**明确不做（硬边界）**：

- **不迁 6-G3 / 6-G4 / 6-H 范围**：`PickDelivery.tsx`（79）/ `PickImportDialog.tsx`（34）/ `PickExportDialog.tsx` 自身 28 行 / `FinalsExportDialog.tsx`（47）/ `DraftPhotoPicker.tsx`（21）/ `DeliverMode.tsx` 自身 7 行；`App.tsx`（153）/ `PortraitWorkspace`（81）/ `PortraitReview`（17）/ `PortraitStatusCard`（6）/ `Lightbox`（36）/ `Gallery`（15）/ `DetailPanel`（2）/ `components/inspector/*`（132）/ `EquipmentDialog`（94）/ `GearSearch`（27）/ `AutoTagDialog`（28）/ `SmartFilterDialog`（28）/ `AdviceDialog`（18）/ `AutoBackupDialog`（21）/ `SelfHealDialog`（21）/ `RebuildSection`（18）/ `RelocateDialog`（20）/ `DuplicatesDialog`（8）/ `AiDataNotice`（4）/ `hooks/useShortcuts`（2）/ `lib/{format,errorHint,aiQuota,aiCost,aiScope,urlImport}`（27）/ `dev/KitGallery`（65）/ `settings/useLlmSettings`（1）0 diff；`src/main/**`（851）/ `src/shared/*` 其余 / `src/preload/**` 0 diff。
- **不改 6-A–6-G1 已迁文件**：`settings/**`、`Welcome`、`TitleBar` / `ModeTabs` / `HelpDialog` / `Sidebar` / `Toolbar` / `LibrarySwitcher` / `paletteItems` / `CommandPalette` / `AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill` / `shared/menu.ts` / `lib/{errorHint,i18n,llmHint}.ts` / `ui/*` / `features/projects/*` / `features/delivery/*` / `features/pickbook/*` / `features/reliability/*` / `features/agent/*` / `components/PickExportDialog.tsx` / `shared/i18n/zh|en/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs,flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent}.ts` 0 diff。
- **不改** `shared/i18n/{index,intl}.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `scripts/check-ui-guards.mjs` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / README / 零新依赖 / 不新增 IPC / 不改 config 键 / `lunaris:*` 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；字典入口不新增依赖、分片无 import。
- **快照 29 条不上调**（本篇 10 个源文件均不在 29 条快照内，无快照上限压力；新分片 ≤170 非空）。
- **不重录**中文 26 张 PNG / `manifest.json`；不重录英文旧 18 张（只单场景补 3 张）；`13-pick-export-pdf` 允许既有日期差异。
- **英文基线只新增 3 个场景**（导入 UI 无截图场景，不新增；`02` / `03` 等仍中文属 6-G4）；英文截图中 fixture 数据（文件名 `img-*.jpg` / `vshot-*.jpg` 等）保持原样。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 124 个 key（总 1416）

> **落点**：既有 1292 key 一字不动；新增 124 key 写入 2 对纯数据分片：`zh|en/flow-cull.ts`（**56**：`flow.cull.*`）、`zh|en/flow-import.ts`（**68**：`flow.import.*`）；每片 ≤170 非空（59 / 71 非空）；入口 `zh-CN.ts`（15 → 17）/ `en-US.ts`（28 → 32）只加 2 个 `.ts` 后缀 import + spread。

> 硬性口径：**zh 列必须与现有源码字面量逐字一致**（`…` `：` `「」` `·` `——` `（` `）` `←/→` `★` 都不能差）→ 中文 26 场景 0 差异；en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点（`…` `·` `—` `←/→` 为语言中立符号可用）；占位符 zh / en 同集合（`{count}` `{total}` `{done}` `{value}` `{label}` `{hint}` `{name}` `{message}` `{parts}` `{roots}` `{recovered}` `{failed}`）；可能为 1 的计数名词用 `(s)` 写法（`photo(s)` / `group(s)` / `file(s)` / `folder(s)` / `star(s)`）。

- 命名：`flow.cull.<组>.<camelCase>`（`badge.*` / `report.*` / `progress.*` / `flag.*` / `compare.*` / `reportCard.*` / `notify.*` + 单键 `emptyText` / `flagActionTitle` / `loading` / `cancel` / `backToLibrary` / `title` / `startAnalyze` / `exitTitle` / `exit` / `ratingLabel` / `starTitle` / `compareTitle` / `compareDisabledTitle` / `compare` / `reanalyzing` / `reanalyze` / `experimentalTitle` / `experimental` / `dismissTitle` / `dismiss` / `noPhotos` / `notInGroup`）；`flow.import.<组>.<camelCase>`（`status.*` / `progress.*` / `stat.*` / `summary.*` / `resume.*` / `notify.*` + 单键 `dialogTitle` / `close` / `desc` / `recursiveLabel` / `recursiveHint` / `skipDuplicatesLabel` / `skipDuplicatesHint` / `optionsRemembered` / `archiveNote` / `cancel` / `pickFiles` / `pickFolder`）。
- **四处特殊口径（必须逐字照做）**：
  1. `flow.cull.badge.similarGroup` / `burstGroup`：模板 `相似组 · 共 {count} 张` / `连拍组 · 共 {count} 张`（旧模板 `` `${kind === 'similar' ? '相似组' : '连拍组'} · 共 ${memberIds.length} 张` `` 拆成两条完整模板，`suggestionBadges` 按 `group.kind` 二选一传 `{ count: group.memberIds.length }`，**不得**在调用方拼 `相似组` / `连拍组`）；
  2. `flow.cull.flagActionTitle`：zh `{label}（{hint}）` / en `{label} ({hint})`（旧模板 `` `${action.label}（${action.hint}）` ``），`label` 传已译的 `t(action.labelKey)`；
  3. `flow.cull.progress.analyzingCount`：zh `正在分析… {done}/{total}`（`…` 后 1 个空格）与 `analyzing`（`正在分析…`）分两条；`flow.import.notify.syncDone`：zh `刷新完成 · {parts}{roots}` / en `Refresh complete · {parts}{roots}`（`parts` = 已译 7 段以 `' · '` 连接；`roots` = `notes.length ? \` · ${notes.join(' · ')}\` : ''`，调用方拼接与 6-G1 `importProgress` 同款）；
  4. 前导空格值：`flow.import.summary.switchedFolder` zh ` · 已切换到导入的文件夹` / en ` · Switched to the imported folder`（**以 1 个空格 + `·` + 1 个空格开头**，拼在 `summary.scanned` 之后；不得 trim）。
- 复用（同值不同 key 不合并）：`flow.cull.cancel`（`取消`）供 CullWorkspace ×2 + CullReportCard；`flow.cull.reanalyze`（`重新分析`）供 CullWorkspace（title + aria 2 处）+ CullReportCard；`flow.cull.badge.keep`（`建议保留`）供 `suggestionBadges` + CullCompare 推荐角标；`flow.cull.flag.keep` / `flag.reject`（`保留` / `淘汰`）供 workspace 动作条 + workspace 底栏 + CullCompare 底栏；`flow.import.close`（`关闭`）供 ImportDialog 关闭 aria 与 ImportStatusCard 关闭 title。与既有 `dialog.cancel` / `common.close` 同值并存，不合并。
- 字面量 key 映射（I2 要求完整 key 字面量出现在非测试源码里，**禁止**拼接 key）：`CullWorkspace.tsx` 的 `FLAG_ACTIONS` 改 `Array<{ flag: number; labelKey: MessageKey; hint: string }>`（`flow.cull.flag.keep` / `flag.reject` / `flag.clear` 三个字面量）。
- 复数 / 单复数：`flow.cull.starTitle` en `{value} star(s)`；`flow.import.status.fileCount` en `{count} file(s)`；`flow.import.summary.scanned` en `Scanned {count} file(s) in all`；`flow.cull.report.similar` en `Similar: {count} group(s)`；`flow.cull.badge.*` en `{count} photo(s)`；`flow.cull.compare.count` en `{count} photo(s) in all`；`flow.import.notify.offlineRoots` / `missingRoots` en `{count} source folder(s)`。

#### flow-cull 分片（flow.cull.*，56）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.cull.emptyText` | `导入照片并开始分析后，这里会出现挑片建议` | `Cull suggestions will appear here after you import photos and start analysis` |
| `flow.cull.badge.blur` | `疑似模糊` | `Likely blurry` |
| `flow.cull.badge.keep` | `建议保留` | `Suggested keep` |
| `flow.cull.badge.similarGroup` | `相似组 · 共 {count} 张` | `Similar · {count} photo(s)` |
| `flow.cull.badge.burstGroup` | `连拍组 · 共 {count} 张` | `Burst · {count} photo(s)` |
| `flow.cull.report.headline` | `这 {total} 张里：` | `Out of {total}:` |
| `flow.cull.report.similar` | `相似 {count} 组` | `Similar: {count} group(s)` |
| `flow.cull.report.keep` | `建议保留 {count} 张` | `Suggested keeps: {count}` |
| `flow.cull.report.blur` | `疑似模糊 {count} 张` | `Likely blurry: {count}` |
| `flow.cull.report.burst` | `连拍 {count} 组` | `Burst: {count} group(s)` |
| `flow.cull.progress.analyzing` | `正在分析…` | `Analyzing…` |
| `flow.cull.progress.analyzingCount` | `正在分析… {done}/{total}` | `Analyzing… {done}/{total}` |
| `flow.cull.flag.keep` | `保留` | `Keep` |
| `flow.cull.flag.reject` | `淘汰` | `Reject` |
| `flow.cull.flag.clear` | `清除` | `Clear` |
| `flow.cull.flagActionTitle` | `{label}（{hint}）` | `{label} ({hint})` |
| `flow.cull.loading` | `正在读取挑片数据…` | `Loading cull data…` |
| `flow.cull.cancel` | `取消` | `Cancel` |
| `flow.cull.backToLibrary` | `回到图库` | `Back to library` |
| `flow.cull.title` | `挑片台` | `Cull` |
| `flow.cull.startAnalyze` | `开始分析` | `Start analysis` |
| `flow.cull.exitTitle` | `退出挑片台（Esc）` | `Exit cull (Esc)` |
| `flow.cull.exit` | `退出` | `Exit` |
| `flow.cull.ratingLabel` | `星级` | `Rating` |
| `flow.cull.starTitle` | `{value} 星` | `{value} star(s)` |
| `flow.cull.compareTitle` | `对比同组照片（Space）` | `Compare photos in this group (Space)` |
| `flow.cull.compareDisabledTitle` | `这张不在分组里（Space）` | `This photo is not in a group (Space)` |
| `flow.cull.compare` | `对比` | `Compare` |
| `flow.cull.reanalyzing` | `重新分析中` | `Re-analyzing` |
| `flow.cull.reanalyze` | `重新分析` | `Re-analyze` |
| `flow.cull.experimentalTitle` | `实验标记：疑似模糊` | `Experimental flag: likely blurry` |
| `flow.cull.experimental` | `实验` | `Experimental` |
| `flow.cull.dismissTitle` | `推翻这张照片上的 AI 建议（重分析后仍隐藏）` | `Dismiss the AI suggestion for this photo (stays hidden after re-analysis)` |
| `flow.cull.dismiss` | `忽略建议` | `Dismiss suggestion` |
| `flow.cull.noPhotos` | `没有照片` | `No photos` |
| `flow.cull.reportCard.experimentalTitle` | `关闭后不显示疑似模糊计数与角标` | `When off, likely-blurry counts and badges are hidden` |
| `flow.cull.reportCard.experimental` | `实验：疑似模糊` | `Experimental: likely blurry` |
| `flow.cull.reportCard.enter` | `进入挑片台` | `Open cull` |
| `flow.cull.reportCard.closeTitle` | `关闭报告卡` | `Close report card` |
| `flow.cull.compare.titleSimilar` | `相似组对比` | `Similar group comparison` |
| `flow.cull.compare.titleBurst` | `连拍组对比` | `Burst group comparison` |
| `flow.cull.compare.count` | `共 {count} 张` | `{count} photo(s) in all` |
| `flow.cull.compare.back` | `返回单张` | `Back to single view` |
| `flow.cull.compare.unavailable` | `照片已不可用` | `Photo is no longer available` |
| `flow.cull.compare.unrated` | `未评级` | `Unrated` |
| `flow.cull.compare.pick` | `选这张` | `Pick this` |
| `flow.cull.compare.adopt` | `采纳推荐` | `Adopt suggestion` |
| `flow.cull.compare.hint` | `←/→ 选高亮 · Enter 采纳 · Space / Esc 返回单张` | `←/→ highlight · Enter adopt · Space / Esc back to single view` |
| `flow.cull.notify.noLibrary` | `先打开一个图库再开始分析` | `Open a library before starting analysis` |
| `flow.cull.notify.analyzeFailed` | `分析失败：{message}` | `Analysis failed: {message}` |
| `flow.cull.notify.dismissFailed` | `推翻建议失败：{message}` | `Failed to dismiss suggestion: {message}` |
| `flow.cull.notify.ratingFailed` | `评分失败：{message}` | `Rating failed: {message}` |
| `flow.cull.notify.flagFailed` | `标记失败：{message}` | `Flag failed: {message}` |
| `flow.cull.notify.adopted` | `已采纳建议：保留 1 张，淘汰 {count} 张` | `Suggestion adopted: 1 kept, {count} rejected` |
| `flow.cull.notify.adoptFailed` | `采纳失败：{message}` | `Adopt failed: {message}` |
| `flow.cull.notInGroup` | `这张不在分组里` | `This photo is not in a group` |

#### flow-import 分片（flow.import.*，68）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.import.dialogTitle` | `导入照片` | `Import photos` |
| `flow.import.close` | `关闭` | `Close` |
| `flow.import.desc` | `选一个文件夹，拾帧会扫描并导入里面的照片。` | `Choose a folder and Framepick scans it and imports the photos inside.` |
| `flow.import.recursiveLabel` | `包含子文件夹` | `Include subfolders` |
| `flow.import.recursiveHint` | `递归扫描所有层级，不用一张张挑` | `Scans every level recursively; no need to pick photo by photo` |
| `flow.import.skipDuplicatesLabel` | `跳过重复照片` | `Skip duplicate photos` |
| `flow.import.skipDuplicatesHint` | `按文件内容比对，已经收过的同一张照片不会重复导入` | `Compares file contents, so photos already in the library are not imported again` |
| `flow.import.optionsRemembered` | `这些选项会自动记住，下次导入沿用上次的设置。` | `These options are remembered and reused on the next import.` |
| `flow.import.archiveNote` | `按原文件夹归档；坏掉的文件会单独标记，不影响其它照片。` | `Photos are grouped by their original folder; broken files are flagged separately and do not affect the others.` |
| `flow.import.cancel` | `取消` | `Cancel` |
| `flow.import.pickFiles` | `选择照片` | `Choose photos` |
| `flow.import.pickFolder` | `选择文件夹` | `Choose folder` |
| `flow.import.status.pausedTitle` | `导入已暂停` | `Import paused` |
| `flow.import.status.restoreTitle` | `正在恢复备份` | `Restoring backup` |
| `flow.import.status.scanningTitle` | `正在扫描文件夹…` | `Scanning folder…` |
| `flow.import.status.syncTitle` | `正在刷新图库` | `Refreshing library` |
| `flow.import.status.importTitle` | `正在导入照片` | `Importing photos` |
| `flow.import.status.fileCount` | `{count} 个文件` | `{count} file(s)` |
| `flow.import.progress.restore` | `恢复备份进度` | `Restore progress` |
| `flow.import.progress.sync` | `刷新图库进度` | `Library refresh progress` |
| `flow.import.progress.import` | `导入进度` | `Import progress` |
| `flow.import.stat.added` | `已导入` | `Imported` |
| `flow.import.stat.skipped` | `跳过重复` | `Duplicates skipped` |
| `flow.import.stat.failed` | `失败` | `Failed` |
| `flow.import.status.preparing` | `正在准备…` | `Preparing…` |
| `flow.import.status.remainingFiles` | `剩余 {count} 个文件` | `{count} file(s) left` |
| `flow.import.status.resume` | `继续` | `Resume` |
| `flow.import.status.pause` | `暂停` | `Pause` |
| `flow.import.status.cancelImport` | `取消导入` | `Cancel import` |
| `flow.import.status.backgroundNote` | `可以在后台继续操作` | `You can keep working in the background` |
| `flow.import.status.cancelledTitle` | `导入已取消` | `Import cancelled` |
| `flow.import.status.syncDone` | `刷新完成` | `Refresh complete` |
| `flow.import.status.restoreDone` | `恢复完成` | `Restore complete` |
| `flow.import.status.importDone` | `导入完成` | `Import complete` |
| `flow.import.stat.importedOk` | `成功导入` | `Imported` |
| `flow.import.stat.relinked` | `找回` | `Relinked` |
| `flow.import.summary.scanned` | `共扫描 {count} 个文件` | `Scanned {count} file(s) in all` |
| `flow.import.summary.switchedFolder` | ` · 已切换到导入的文件夹` | ` · Switched to the imported folder` |
| `flow.import.summary.errorsTitle` | `以下文件无法读取，已标记为异常` | `These files could not be read and were flagged as errors` |
| `flow.import.summary.moreErrors` | `还有 {count} 个未列出` | `{count} more not listed` |
| `flow.import.summary.retryFailed` | `重试这 {count} 张` | `Retry these {count}` |
| `flow.import.summary.viewFailed` | `查看这 {count} 张` | `View these {count}` |
| `flow.import.resume.multiPaths` | `{name} 等 {count} 个位置` | `{name} and others ({count} locations)` |
| `flow.import.resume.title` | `上次导入未完成` | `Last import was not finished` |
| `flow.import.resume.discardTitle` | `忽略这次未完成的导入` | `Ignore this unfinished import` |
| `flow.import.resume.progress` | `上次进度 {done}/{total}` | `Last progress {done}/{total}` |
| `flow.import.resume.scanning` | `上次还在扫描阶段` | `Was still scanning last time` |
| `flow.import.resume.resume` | `继续导入` | `Resume import` |
| `flow.import.resume.discard` | `忽略` | `Ignore` |
| `flow.import.resume.note` | `继续时会跳过已经导入的照片，只处理剩下的文件。` | `Resuming skips photos already imported and processes only the rest.` |
| `flow.import.notify.failed` | `导入失败：{message}` | `Import failed: {message}` |
| `flow.import.notify.discarded` | `已忽略上次未完成的导入` | `Ignored the unfinished import` |
| `flow.import.notify.noRetry` | `没有待重试的异常文件` | `No failed files to retry` |
| `flow.import.notify.retryDone` | `重试完成：修好 {recovered} 张` | `Retry complete: {recovered} recovered` |
| `flow.import.notify.retryDonePartial` | `重试完成：修好 {recovered} 张，仍失败 {failed} 张` | `Retry complete: {recovered} recovered, {failed} still failing` |
| `flow.import.notify.retryFailed` | `重试失败：{message}` | `Retry failed: {message}` |
| `flow.import.notify.importRunning` | `正在导入，等当前任务结束再刷新` | `Import in progress; refresh after the current job finishes` |
| `flow.import.notify.partScanned` | `扫描 {count}` | `Scanned {count}` |
| `flow.import.notify.partAdded` | `新增 {count}` | `Added {count}` |
| `flow.import.notify.partMissing` | `丢失 {count}` | `Missing {count}` |
| `flow.import.notify.partRestored` | `恢复 {count}` | `Restored {count}` |
| `flow.import.notify.partRelinked` | `接回 {count}` | `Relinked {count}` |
| `flow.import.notify.partRefreshed` | `刷新 {count}` | `Refreshed {count}` |
| `flow.import.notify.partFailed` | `失败 {count}` | `Failed {count}` |
| `flow.import.notify.offlineRoots` | `{count} 个源目录所在磁盘未连接，插回后会自动恢复` | `{count} source folder(s) are on a disconnected drive; reconnect it to recover automatically` |
| `flow.import.notify.missingRoots` | `{count} 个源目录已不在原位，可用「重新定位」接回` | `{count} source folder(s) are no longer in place; use "Relocate" to reconnect them` |
| `flow.import.notify.syncDone` | `刷新完成 · {parts}{roots}` | `Refresh complete · {parts}{roots}` |
| `flow.import.notify.syncFailed` | `刷新失败：{message}` | `Refresh failed: {message}` |

### 3.2 逐文件落地口径

**A. `features/cull/cullView.ts`（66 → ≤85 非空）**

- 顶部：`import { translate, type Locale } from '@shared/i18n'`、`import { getLocale } from '../../lib/i18n'`；**删除** `export const CULL_EMPTY_TEXT = '…'`（全仓唯一引用是 `CullWorkspace.tsx`，见 B）。
- `suggestionBadges(item, groups, experimental, locale: Locale = getLocale())`：`blur` → `translate(locale, 'flow.cull.badge.blur')`；`suggested && keepItemId === item.id` → `translate(locale, 'flow.cull.badge.keep')`；其余 → `translate(locale, group.kind === 'similar' ? 'flow.cull.badge.similarGroup' : 'flow.cull.badge.burstGroup', { count: group.memberIds.length })`；`new Set` 去重不变。
- `reportHeadline(total, locale = getLocale())` → `translate(locale, 'flow.cull.report.headline', { total })`。
- `reportItems(report, experimental, locale = getLocale())` → `[translate(locale, 'flow.cull.report.similar', { count: report.similar.groups }), translate(locale, 'flow.cull.report.keep', { count: report.suggestedKeeps })]`；`experimental` 时 push `translate(locale, 'flow.cull.report.blur', { count: report.blur.count })`；push `translate(locale, 'flow.cull.report.burst', { count: report.burst.groups })`；顺序不变。
- `progressLabel(progress, locale = getLocale())`：`!progress || progress.total <= 0` → `translate(locale, 'flow.cull.progress.analyzing')`；否则 `translate(locale, 'flow.cull.progress.analyzingCount', { done: progress.done, total: progress.total })`。
- `navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变；`cullView.test.ts` 既有导入列表去掉 `CULL_EMPTY_TEXT` 之外的 0 改动（原本未导入 `CULL_EMPTY_TEXT`）。

**B. `features/cull/CullWorkspace.tsx`（336 → ≤365）**：`import { useI18n } from '../../hooks/useI18n'` + `import type { MessageKey } from '@shared/i18n'`；组件内 `const { t, locale } = useI18n()`；`FLAG_ACTIONS: Array<{ flag: number; labelKey: MessageKey; hint: string }>`（3 个字面量 key）；渲染：
- 动作条：`const label = t(action.labelKey)`；`key={action.labelKey}`；`title={t('flow.cull.flagActionTitle', { label, hint: action.hint })}`；`{label}`；
- 空态 / 加载 / 分析中：`t('flow.cull.loading')`、`t('flow.cull.cancel')`（×2）、`t('flow.cull.backToLibrary')`（×2）、`t('flow.cull.title')`（h1 与 header 各 1）、`t('flow.cull.startAnalyze')`、`t('flow.cull.emptyText')`（替换 `CULL_EMPTY_TEXT`）、`progressLabel(cull.progress, locale)`；
- header：`t('flow.cull.exitTitle')`（title）、`t('flow.cull.exit')`、`t('flow.cull.ratingLabel')`、`title={t('flow.cull.starTitle', { value })}`、`title={currentGroup ? t('flow.cull.compareTitle') : t('flow.cull.compareDisabledTitle')}`、`t('flow.cull.compare')`、`t('flow.cull.reanalyzing')`、`t('flow.cull.reanalyze')`（title + aria-label 2 处）、`title={t('flow.cull.experimentalTitle')}`、`t('flow.cull.experimental')`；
- 角标区：`suggestionBadges(current, groups, cull.experimental, locale)`；`t('flow.cull.dismissTitle')`、`t('flow.cull.dismiss')`；
- 主区：`t('flow.cull.noPhotos')`；底栏 flag → `current.flag > 0 ? t('flow.cull.flag.keep') : t('flow.cull.flag.reject')`。
- `data-*` / 类名 / 定时器 / 键位逻辑不变；`CULL_EMPTY_TEXT` 引用删除后 `grep -rn CULL_EMPTY_TEXT src` 0 命中。

**C. `features/cull/CullCompare.tsx`（140 → ≤160）**：`const { t, locale } = useI18n()`；标题 `group.kind === 'similar' ? t('flow.cull.compare.titleSimilar') : t('flow.cull.compare.titleBurst')`；`t('flow.cull.compare.count', { count: group.memberIds.length })`；`t('flow.cull.compare.back')`；`t('flow.cull.compare.unavailable')`；推荐角标 `t('flow.cull.badge.keep')`；`item?.rating ? \`★ ${item.rating}\` : t('flow.cull.compare.unrated')`；flag → `t('flow.cull.flag.keep')` / `t('flow.cull.flag.reject')`；`t('flow.cull.compare.pick')`；`t('flow.cull.compare.adopt')`；`t('flow.cull.compare.hint')`；`suggestionBadges(item, [group], experimental, locale)`。

**D. `features/cull/CullReportCard.tsx`（63 → ≤72）**：`const { t, locale } = useI18n()`；分析中：`progressLabel(cull.progress, locale)`、`t('flow.cull.cancel')`；报告态：`reportHeadline(report?.total ?? 0, locale)`、`reportItems(report, cull.experimental, locale).join(' · ')`、`title={t('flow.cull.reportCard.experimentalTitle')}`、`t('flow.cull.reportCard.experimental')`、`t('flow.cull.reportCard.enter')`、`t('flow.cull.reanalyze')`、`t('flow.cull.reportCard.closeTitle')`（`title` 与 `aria-label` 同 key）。

**E. 三个 hooks**：
- `useCull.ts`（237 → ≤262）：`import { useI18n } from '../../hooks/useI18n'`；hook 内 `const { t } = useI18n()`；7 处 `notifyRef.current(...)`：`t('flow.cull.notify.noLibrary')`；`t('flow.cull.notify.analyzeFailed', { message: explainError(error) })`；`t('flow.cull.notify.dismissFailed', { message: explainError(error) })`；`t('flow.cull.notify.ratingFailed', { message: explainError(error) })`；`t('flow.cull.notify.flagFailed', { message: explainError(error) })`；`t('flow.cull.notify.adopted', { count: others.length })`；`t('flow.cull.notify.adoptFailed', { message: explainError(error) })`；`analyze` → `[library, t]`、`dismiss` → `[refresh, t]`、`setRating` / `setFlag` / `adoptGroup` 依赖数组各补 `t`（其余依赖不变）；乐观更新 / 防抖 / `showCard` 逻辑不变。
- `useImport.ts`（224 → ≤262）：`import { useI18n } from './useI18n'`；hook 内 `const { t } = useI18n()`；`startImport` catch → `t('flow.import.notify.failed', { message: explainError(error) })`（依赖补 `t`）；`discardPendingImport` → `t('flow.import.notify.discarded')`（依赖 `[notify, t]`）；`retryFailedImports`：`total === 0` → `t('flow.import.notify.noRetry')`；成功 → `result.failed ? t('flow.import.notify.retryDonePartial', { recovered: result.recovered, failed: result.failed }) : t('flow.import.notify.retryDone', { recovered: result.recovered })`；catch → `t('flow.import.notify.retryFailed', { message: explainError(error) })`（依赖补 `t`）；`syncLibrary`：`importRunning` → `t('flow.import.notify.importRunning')`；`parts` = `[t('flow.import.notify.partScanned', { count: result.scanned }), t('flow.import.notify.partAdded', { count: result.added }), t('flow.import.notify.partMissing', { count: result.missing }), t('flow.import.notify.partRestored', { count: result.restored }), ...(result.relinked > 0 ? [t('flow.import.notify.partRelinked', { count: result.relinked })] : []), t('flow.import.notify.partRefreshed', { count: result.refreshed })]`；`result.failed > 0` 时 `parts.push(t('flow.import.notify.partFailed', { count: result.failed }))`；`notes`：`offlineRoots.length > 0` → `t('flow.import.notify.offlineRoots', { count: result.offlineRoots.length })`，`missingRoots.length > 0` → `t('flow.import.notify.missingRoots', { count: result.missingRoots.length })`；`roots = notes.length ? \` · ${notes.join(' · ')}\` : ''`；`notify(t('flow.import.notify.syncDone', { parts: parts.join(' · '), roots }))`；catch → `t('flow.import.notify.syncFailed', { message: explainError(error) })`（依赖补 `t`）；其余状态机不变。
- `useCullKeys.ts`（88 → ≤92）：`import { translate } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`o.onHint('这张不在分组里')` → `o.onHint(translate(getLocale(), 'flow.cull.notInGroup'))`；`useEffect(..., [])` 与 `latest` ref 不变（**不**在 hook 内加 `useI18n`）。

**F. 导入三组件**：
- `ImportDialog.tsx`（136 → ≤150）：`import { useI18n } from '../hooks/useI18n'`；`const { t } = useI18n()`；12 处 `t('flow.import.*')`：`dialogTitle`（`#import-title` 文本）、`close`（关闭按钮 `aria-label`）、`desc`、`recursiveLabel` / `recursiveHint`、`skipDuplicatesLabel` / `skipDuplicatesHint`、`optionsRemembered`、`archiveNote`、`cancel`、`pickFiles`、`pickFolder`；`Toggle` 组件的 `label` / `hint` 仍由父级传已译字符串（组件内不改）。
- `ImportStatusCard.tsx`（164 → ≤200）：`const { t } = useI18n()`；运行中：
  - `title` 5 分支：`isImport && progress?.paused` → `t('flow.import.status.pausedTitle')`；`mode === 'restore'` → `restoreTitle`；`mode === 'sync'` → `scanning ? t('flow.import.status.scanningTitle') : t('flow.import.status.syncTitle')`；否则 `scanning ? t('flow.import.status.scanningTitle') : t('flow.import.status.importTitle')`；
  - 右上计数：`scanning ? t('flow.import.status.fileCount', { count: progress?.total ?? 0 }) : \`${done}/${total}\``；
  - `Progress label`：`mode === 'restore' ? t('flow.import.progress.restore') : mode === 'sync' ? t('flow.import.progress.sync') : t('flow.import.progress.import')`；
  - `Stat` label：`t('flow.import.stat.added')` / `t('flow.import.stat.skipped')` / `t('flow.import.stat.failed')`；
  - 当前文件：`{progress?.current || t('flow.import.status.preparing')}`；剩余行：`t('flow.import.status.remainingFiles', { count: progress?.remaining ?? 0 })`；
  - 暂停 / 继续：`progress?.paused ? t('flow.import.status.resume') : t('flow.import.status.pause')`；`t('flow.import.status.cancelImport')`；`t('flow.import.status.backgroundNote')`；
  - 总结：title `summary.cancelled ? t('flow.import.status.cancelledTitle') : mode === 'sync' ? t('flow.import.status.syncDone') : mode === 'restore' ? t('flow.import.status.restoreDone') : t('flow.import.status.importDone')`；关闭按钮 `title={t('flow.import.close')}`；4 个 `Stat`：`t('flow.import.stat.importedOk')` / `skipped` / `failed` / `t('flow.import.stat.relinked')`；
  - 扫描行：`{t('flow.import.summary.scanned', { count: summary.scanned })}{summary.roots.length === 1 ? t('flow.import.summary.switchedFolder') : ''}`；
  - 错误块：`t('flow.import.summary.errorsTitle')`；`summary.failed > summary.errors.length` → `t('flow.import.summary.moreErrors', { count: summary.failed - summary.errors.length })`；按钮 `t('flow.import.summary.retryFailed', { count: summary.failed })` / `t('flow.import.summary.viewFailed', { count: summary.failed })`。
- `ResumeImportCard.tsx`（48 → ≤60）：`const { t } = useI18n()`；`label = pending.paths.length > 1 ? t('flow.import.resume.multiPaths', { name: folderName(pending.paths[0]), count: pending.paths.length }) : folderName(pending.paths[0])`；`t('flow.import.resume.title')`；`title={t('flow.import.resume.discardTitle')}`；`pending.total > 0 ? t('flow.import.resume.progress', { done: Math.min(pending.done, pending.total), total: pending.total }) : t('flow.import.resume.scanning')`；`t('flow.import.resume.resume')`；`t('flow.import.resume.discard')`；`t('flow.import.resume.note')`。

### 3.3 行数上限（非空行）

| 文件 | 上限 | 文件 | 上限 |
| --- | --- | --- | --- |
| `zh/flow-cull.ts` / `en/flow-cull.ts` | 各 ≤70（键 56 + 3 行 ≈ 59） | `zh/flow-import.ts` / `en/flow-import.ts` | 各 ≤85（键 68 + 3 行 ≈ 71） |
| `zh-CN.ts` / `en-US.ts` | 17 / 32 | `i18n.test.ts` | 115（行数不变） |
| `features/cull/cullView.ts` | ≤85 | `features/cull/CullWorkspace.tsx` | ≤365 |
| `features/cull/CullCompare.tsx` | ≤160 | `features/cull/CullReportCard.tsx` | ≤72 |
| `features/cull/useCull.ts` | ≤262 | `features/cull/useCullKeys.ts` | ≤92 |
| `features/cull/cullView.test.ts` | ≤120 | `hooks/useImport.ts` | ≤262 |
| `components/ImportDialog.tsx` | ≤150 | `components/ImportStatusCard.tsx` | ≤200 |
| `components/ResumeImportCard.tsx` | ≤60 | `scripts/check-screenshots.mjs` | ≤1835 |

快照 29 条不上调；以上 10 个源文件均不在快照内；非测试源码 **324 → 328**（+4 分片文件）；测试 101 文件 / **737 用例**。

### 3.4 截图脚本与视觉基线（英文 18 → 21 场景）

**脚本 `scripts/check-screenshots.mjs` 选择器 / 断言本地化（3 处，行号为 6-G1 后当前值）**：

| 行（约） | 现文案 | 改为 | 所属 key |
| --- | --- | --- | --- |
| L1354 | `document.body.innerText.includes('导入照片并开始分析后，这里会出现挑片建议')` | `document.body.innerText.includes(${js(DICT['flow.cull.emptyText'])})` | `flow.cull.emptyText` |
| L1420 | `document.body.innerText.includes('这 24 张里：')` | `document.body.innerText.includes(${js(tpl('flow.cull.report.headline', { total: 24 }))})` | `flow.cull.report.headline` |
| L1429 | `b.textContent.includes('进入挑片台')` | `b.textContent.includes(${js(DICT['flow.cull.reportCard.enter'])})` | `flow.cull.reportCard.enter` |

- **不改**：`'图库还是空的'`（L867，Gallery 空态，6-G4）、`'粘贴反馈'` / `'解析'`（6-G3）、`'适应窗口'` / `'下一张'` / `'关闭'`（4-Lightbox / DetailPanel，6-G4）、`'这 24 张里：'` 之外的其余等待（`'冬日街拍'` 等 fixture 数据、`data-*` 钩子）；其余流程 0 改动。
- **`SCENES`**：给 `09-cull-placeholder`、`11-cull-report`、`12-cull-compare` 三个场景对象各加 1 行 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 自动变为 **21** 个：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26。
- **中文基线**：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json` 不重录、0 diff；`npm run check:screenshots` 26 场景 0 差异，`13` 允许既有日期差异）。
- **英文基线**：**只单场景补 3 张**（不重录旧 18 张）——
  - `node scripts/check-screenshots.mjs --update --locale en --scene 09-cull-placeholder`
  - `node scripts/check-screenshots.mjs --update --locale en --scene 11-cull-report`
  - `node scripts/check-screenshots.mjs --update --locale en --scene 12-cull-compare`
  → 新增 `baseline-en/09-cull-placeholder.png` / `11-cull-report.png` / `12-cull-compare.png`；`manifest.json` 21 条（`locale: "en-US"`）；旧 18 张 PNG **0 diff**；
  - 随后 `npm run check:screenshots:en` → **21 场景 0 差异**（旧 18 张必须仍 0 差异）。
- **人工复核（新增 3 张）**：
  - `09-cull-placeholder`：`Cull` 标题 + `Cull suggestions will appear here after you import photos and start analysis` + `Start analysis` / `Back to library`；顶栏英文；无残留中文（除 fixture 数据）；
  - `11-cull-report`：报告卡 `Out of 24:` + `Similar: 1 group(s) · Suggested keeps: 2 · Likely blurry: 1 · Burst: 1 group(s)` + `Experimental: likely blurry` + `Open cull` / `Re-analyze` + 关闭按钮；背景图库与工具栏 / 侧栏英文；无残留中文 UI（图库卡片下方若有隐藏 aria / title 不算可见 UI；如出现可见中文属 6-G4 范围须记录）；
  - `12-cull-compare`：`Similar group comparison` + `4 photo(s) in all` + `Back to single view`；卡片徽标 `Suggested keep` / `Similar · 4 photo(s)`（与建议角标一致）；`Unrated` 等；`Pick this` / `Adopt suggestion` / `←/→ highlight · Enter adopt · Space / Esc back to single view`；无残留中文 UI、无横向滚动 / 裁切 / 重叠；若英文撑破（长标题 / 提示行 / 按钮）优先微调 en 译文（zh 不动）同步分片后重录这 3 张。

### 3.5 测试改动

- `src/shared/i18n/i18n.test.ts`：`toHaveLength(1292)` → `toHaveLength(1416)`。
- `features/cull/cullView.test.ts`（+1 用例，**无中文行**；既有 5 用例 0 改动）：`describe('cullView English', () => { it('returns English cull text when locale is en-US', () => { … }) })`：
  - `suggestionBadges(item(1, [{ kind: 'similar', groupId: 1, suggested: true }]), [similarGroup, burstGroup], true, 'en-US')` → `['Suggested keep']`
  - `suggestionBadges(item(3, [{ kind: 'similar', groupId: 1, suggested: false }]), [similarGroup, burstGroup], true, 'en-US')` → `['Similar · 5 photo(s)']`
  - `suggestionBadges(item(6, [{ kind: 'burst', groupId: 2, suggested: false }]), [similarGroup, burstGroup], true, 'en-US')` → `['Burst · 2 photo(s)']`
  - `suggestionBadges(item(4, [{ kind: 'blur' }]), [similarGroup], true, 'en-US')` → `['Likely blurry']`
  - `reportHeadline(24, 'en-US')` → `'Out of 24:'`
  - `reportItems({ analyzedAt: 1, total: 24, similar: { groups: 1, items: 4 }, burst: { groups: 1 }, blur: { count: 1 }, suggestedKeeps: 2 }, true, 'en-US')` → `['Similar: 1 group(s)', 'Suggested keeps: 2', 'Likely blurry: 1', 'Burst: 1 group(s)']`；`reportItems(…, false, 'en-US')` → `['Similar: 1 group(s)', 'Suggested keeps: 2', 'Burst: 1 group(s)']`
  - `progressLabel(null, 'en-US')` → `'Analyzing…'`；`progressLabel({ phase: 'quality', done: 12, total: 24 }, 'en-US')` → `'Analyzing… 12/24'`
- 不新增测试文件（保持 101 文件）；用例 736 → **737**；`cullView.test.ts` 中文行 20 持平。

---

## ④ 验收清单（施工交付 + 验收核对）

- [ ] 2 对分片（`flow-cull` 56 / `flow-import` 68；无 import、各 ≤170 非空）+ 入口 `zh-CN.ts` 17 非空 / `en-US.ts` 32 非空；`Object.keys(zhCN).length === 1416` 且 `enUS` key 集合一致；旧 1292 key 0 改动；新增 124 与 §3.1 两张表逐字一致（含 4 处特殊口径与前导空格）；zh / en 占位符一致；en 无 CJK / 撇号；`i18n.test.ts` 1416。
- [ ] 10 个源文件 CJK 行归零：`CullWorkspace` / `CullCompare` / `CullReportCard` / `cullView` / `useCull` / `useCullKeys` / `useImport` / `ImportDialog` / `ImportStatusCard` / `ResumeImportCard`；`CULL_EMPTY_TEXT` 全仓 0 引用（`grep -rn "CULL_EMPTY_TEXT" src`）。
- [ ] `cullView.ts` 4 个带文案函数加 `locale: Locale = getLocale()` 末参（`suggestionBadges` 第 4 参）；纯逻辑 4 函数不变；`FLAG_ACTIONS` 改 `labelKey: MessageKey` 字面量映射；hooks 依赖补 `t`（`useCull` 5 处 callback / `useImport` 4 处 callback）；`useCullKeys` 用 `translate(getLocale(), 'flow.cull.notInGroup')`；`App.tsx` 0 diff；DOM / 类名 / `data-*` / 交互不变。
- [ ] `cullView.test.ts` 既有 5 用例 0 改动 + 1 英文用例（无新增中文行）；`npm test` 101 文件 / **737** 用例；`typecheck` 通过。
- [ ] `check-screenshots.mjs` 3 处选择器 / 断言本地化 + 3 个场景 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 21 个；脚本非空 ≤1835。
- [ ] 中文 `npm run check:screenshots` → **26 场景 0 差异**，`tests/visual/baseline/` 0 改动（含 `manifest.json`）；`13` 允许既有日期差异。
- [ ] 英文 3 张单场景生成（`--update --locale en --scene …`）→ `baseline-en/` **21 张 PNG + manifest 21 条**，旧 18 张 PNG **0 diff**；`npm run check:screenshots:en` → **21 场景 0 差异**；人工复核新增 3 张无残留中文 UI、无溢出 / 裁切 / 重叠。
- [ ] `node scripts/check-i18n.mjs --update`：`scripts/i18n-baseline.json` 只降（移出 10 文件 / 129 行 → **222 文件 / 3,394 行**）；`npm run check:i18n` 与 `--self-test` 通过。
- [ ] `check:architecture`：非测试源码 **328** 文件（+4 分片）、快照 29 不变、新分片 ≤170、所有文件在 §3.3 上限内；`check:contrast` / `check:ui-guards` / `check:icon` 通过；`npm run build` 通过。
- [ ] 未迁文件 0 diff（§② 硬边界清单：App / 6-G3 / 6-G4 / 6-H 范围 / 6-A–6-G1 已迁 / `main/**` / `shared/*` 其余 / `scripts/check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）。
- [ ] 交付说明：commit hash、文件清单、行数前后（含 2 对分片非空）、`npm test` 文件 / 用例数、`i18n-baseline.json` 前后、英文新增 3 张字节与人工复核结论、`cullView` / `useCull` / `useImport` 等行数前后；**一个 commit**（「批次 6-G2」）；不建 `v*` tag、不 push、不归档。
