# 施工单 · localize-cull-and-import（批次 6-G2 · i18n 主链路第二批：挑片台 `features/cull/*` 6 文件 61 行 + 导入 `useImport` / 3 组件 68 行 → 124 key / 2 对新分片 + 英文基线 18 → 21 场景）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 验收清单）、`tasks.md` 与 2 份 delta（`i18n` / `workspace-ux`）；写入前先读现状：`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/shared/i18n/zh|en/flow-*.ts`（6-G1 样例）、`src/renderer/src/features/cull/{cullView.ts,cullView.test.ts,CullWorkspace.tsx,CullCompare.tsx,CullReportCard.tsx,CullFilmstrip.tsx,cullPrefs.ts,useCull.ts,useCullKeys.ts}`、`src/renderer/src/hooks/useImport.ts`、`src/renderer/src/components/{ImportDialog.tsx,ImportStatusCard.tsx,ResumeImportCard.tsx}`、`scripts/check-screenshots.mjs`（`SCENES` L100–290、场景 09 L1348–1360、11/12 L1416–1458）、`src/renderer/src/App.tsx`（仅核对导入组件调用点，勿改）、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`（`NEW_FILE_LIMIT = 350`）。
> 基线：HEAD = **`21fe5d5`**（6-G1 归档后）；工作区干净。实际：字典 1292 key（`zh-CN.ts` 15 非空 / `en-US.ts` 28 非空 + `zh|en` 十二分片，其中 `flow-projects` 161 / `flow-delivery` 55 / `flow-pickbook` 39 / `flow-crash` 15 / `flow-agent` 11 非空）；cull 非空：`CullWorkspace.tsx` 336（中文行 26）/ `CullCompare.tsx` 140（10）/ `cullView.ts` 66（10）/ `CullReportCard.tsx` 63（7）/ `useCull.ts` 237（7）/ `useCullKeys.ts` 88（1）/ `cullView.test.ts` 99（20）；导入非空：`hooks/useImport.ts` 224（17）/ `ImportDialog.tsx` 136（12）/ `ImportStatusCard.tsx` 164（31）/ `ResumeImportCard.tsx` 48（8）；`scripts/check-screenshots.mjs` 1818 非空（1878 行）；非测试源码 **324** 文件、快照 29；测试 **101 文件 / 736 用例**；中文截图 **26 场景** + 英文基线 **18 场景**（01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **232 文件 / 3,523 行**；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有源码字面量逐字一致 → 中文 26 场景 0 差异，不重录）；新增 124 key 写 2 对纯数据分片（`flow-cull` 56 / `flow-import` 68，各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；`cullView.ts` 4 函数加 `locale: Locale = getLocale()` 默认参数（既有测试 0 diff）；10 个源文件 CJK 行归零；`CULL_EMPTY_TEXT` 删除；`App.tsx` 0 diff；英文基线只单场景补 3 张（09 / 11 / 12）→ 21 场景，旧 18 张不重录；不迁 6-G3 / 6-G4 / 6-H 范围；零新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`21fe5d5`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对：
  - `CULL_EMPTY_TEXT` 全仓只被 `CullWorkspace.tsx` 引用（`grep -rn "CULL_EMPTY_TEXT" src scripts` 核对；`cullView.test.ts` / 脚本均未引用）；
  - `cullView.ts` 4 个带文案函数当前签名与调用点：`suggestionBadges(item, groups, experimental)`（CullWorkspace / CullCompare 调用 + cullView.test 3 处）、`reportHeadline(total)` / `reportItems(report, experimental)`（CullReportCard + test）、`progressLabel(progress)`（CullReportCard + CullWorkspace + test）；
  - `FLAG_ACTIONS` 在 `CullWorkspace.tsx` 顶部（3 项：`保留 / 淘汰 / 清除`，hint `P / X / U`），渲染处 `title={\`${action.label}（${action.hint}）\`}` 与 `key={action.label}`；
  - `useCull.ts` 7 处 `notifyRef.current(...)` 所在函数与 `useCallback` 依赖（`analyze [library]`、`dismiss [refresh]`、`setRating [applyOptimistic, scheduleChanged]`、`setFlag [applyOptimistic, scheduleChanged]`、`adoptGroup [applyOptimistic, scheduleChanged]`）；`useImport.ts` 4 处 `notify(...)` 所在 callback 依赖（`startImport [importOptions, notify, bump, setFilter]`、`discardPendingImport [notify]`、`retryFailedImports [notify, bump, setFilter]`、`syncLibrary [importRunning, notify, bump]`）；
  - `useCullKeys.ts` 的 `useEffect(..., [])` 闭包读 `latest.current`，`onHint('这张不在分组里')` 在 Space 键分支（不改结构，只换文案表达式）；
  - 导入组件在 `App.tsx` 的调用点只传数据与回调（`<ResumeImportCard pending … />` / `<ImportStatusCard progress running result mode … />` / `<ImportDialog options onOptions onPickFolder onPickFiles onClose />`）——**App.tsx 0 diff**；
  - `scripts/check-screenshots.mjs` 3 处中文：L1354 `'导入照片并开始分析后，这里会出现挑片建议'`、L1420 `'这 24 张里：'`、L1429 `button` 文本含 `'进入挑片台'`；`SCENES` 09 / 11 / 12 现状（无 `en` 字段）；
  - 不改代码；把核对结果写入交付说明。

## ① 字典分片与扩字典

- [ ] **T2 · 新增 2 对分片 + 扩字典（新增 124 key，总 1416 key）**：按 proposal §3.1 两张表逐字写入：
  1. **zh 分片（无任何 import、无运行时代码）**：`src/shared/i18n/zh/flow-cull.ts`（`export const zhFlowCull = { … } as const`，56 key，顺序同表）；`zh/flow-import.ts`（`zhFlowImport`，68 key）；逐字口径：`…` `：` `「」` `·` `——` `（` `）` `←/→` `★` 不得差；`flow.import.summary.switchedFolder` zh 以 ` · `（空格 + 间隔号 + 空格）**开头**；`flow.cull.badge.similarGroup` / `burstGroup` 为 `相似组 · 共 {count} 张` / `连拍组 · 共 {count} 张`；`flow.cull.flagActionTitle` zh `{label}（{hint}）`。
  2. **en 分片**：`src/shared/i18n/en/flow-cull.ts`（`enFlowCull`，普通对象字面量无 `as const`）/ `en/flow-import.ts`（`enFlowImport`），键序与 zh 一一对应，值按表 en 列逐字写入；en 无 CJK、**无撇号**、无中文标点；`summary.switchedFolder` en 以 ` · ` 开头；`flagActionTitle` en `{label} ({hint})`；计数名词 `(s)` 写法原样保留。
  3. **入口**：`zh-CN.ts` 加 2 个 `.ts` 后缀 import（`./zh/flow-cull.ts` / `./zh/flow-import.ts`）并在 `zhCN` 尾部 spread（`...zhFlowCull, ...zhFlowImport`，非空 15 → 17）；`en-US.ts` 同样加 2 个 import 与 2 行 spread（28 → 32）；既有 1292 key 与旧 12 对分片 0 改动；
  4. **测试**：`src/shared/i18n/i18n.test.ts` 的 `toHaveLength(1292)` → `toHaveLength(1416)`；
  5. 自检：`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1416；`node scripts/check-i18n.mjs` 的 I1 为 1416/1416（I2 在 T3–T6 代码未全部落位前会报未使用 key，属预期，T6 完成后应归零；I3 仍按旧基线通过）；`npx tsc --noEmit` 通过。

## ② 挑片台（`features/cull/*`）

- [ ] **T3 · `cullView.ts`（≤85）+ `cullView.test.ts`（≤120）**：
  - `cullView.ts`：加 `import { translate, type Locale } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；**删除** `export const CULL_EMPTY_TEXT = '…'`；
  - `suggestionBadges(item, groups, experimental, locale: Locale = getLocale())`：`blur` → `flow.cull.badge.blur`；`suggested && keepItemId === item.id` → `flow.cull.badge.keep`；其余 → `group.kind === 'similar' ? 'flow.cull.badge.similarGroup' : 'flow.cull.badge.burstGroup'` 传 `{ count: group.memberIds.length }`；
  - `reportHeadline(total, locale = getLocale())` → `flow.cull.report.headline` `{ total }`；`reportItems(report, experimental, locale = getLocale())` → `report.similar` / `report.keep` /（experimental）`report.blur` / `report.burst`（`{ count: … }`，顺序与条件不变）；
  - `progressLabel(progress, locale = getLocale())` → 空 / `total <= 0` → `progress.analyzing`；否则 `progress.analyzingCount` `{ done, total }`；
  - `navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变；
  - `cullView.test.ts`：既有 5 用例 0 改动；+1 英文用例（按 proposal §3.5 的 8 组断言，无中文行；中文行 20 持平）。
- [ ] **T4 · `CullWorkspace.tsx`（≤365）+ `CullCompare.tsx`（≤160）+ `CullReportCard.tsx`（≤72）**：按 proposal §3.2 B / C / D：
  - 三个组件均 `const { t, locale } = useI18n()`（`import { useI18n } from '../../hooks/useI18n'`）；`CullWorkspace` 另加 `import type { MessageKey } from '@shared/i18n'`；
  - `CullWorkspace`：`FLAG_ACTIONS` 改 `labelKey: MessageKey`（`flow.cull.flag.{keep,reject,clear}`）；动作条 `const label = t(action.labelKey)`、`key={action.labelKey}`、`title={t('flow.cull.flagActionTitle', { label, hint: action.hint })}`；其余 19 个 key（§3.2 B 清单，含 `cancel` ×2 / `backToLibrary` ×2 / `title` ×2 / `reanalyze` ×2）；`CULL_EMPTY_TEXT` → `t('flow.cull.emptyText')`（并删除 import）；`progressLabel(cull.progress, locale)`；`suggestionBadges(current, groups, cull.experimental, locale)`；底栏 flag → `t('flow.cull.flag.keep')` / `t('flow.cull.flag.reject')`；
  - `CullCompare`：9 个 `flow.cull.compare.*` key + 复用 `flow.cull.badge.keep` / `flow.cull.flag.{keep,reject}`；`suggestionBadges(item, [group], experimental, locale)`；`★ ${item.rating}` 模板保留；
  - `CullReportCard`：`flow.cull.reportCard.{experimentalTitle,experimental,enter,closeTitle}`（`closeTitle` 同时给 `title` 与 `aria-label`）+ 复用 `flow.cull.cancel` / `flow.cull.reanalyze`；`progressLabel(cull.progress, locale)` / `reportHeadline(report?.total ?? 0, locale)` / `reportItems(report, cull.experimental, locale)`；
  - `data-*` / 类名 / 交互 / 层级不变；改完 `grep -rn "CULL_EMPTY_TEXT" src` 0 命中。
- [ ] **T5 · `useCull.ts`（≤262）+ `useCullKeys.ts`（≤92）**：
  - `useCull.ts`：`import { useI18n } from '../../hooks/useI18n'`；hook 内 `const { t } = useI18n()`；7 处 `notifyRef.current(...)` → `flow.cull.notify.{noLibrary,analyzeFailed,dismissFailed,ratingFailed,flagFailed,adopted,adoptFailed}`（`{ message: explainError(error) }` / `{ count: others.length }`）；`analyze` → `[library, t]`、`dismiss` → `[refresh, t]`、`setRating` / `setFlag` / `adoptGroup` 依赖补 `t`；
  - `useCullKeys.ts`：加 `import { translate } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`o.onHint('这张不在分组里')` → `o.onHint(translate(getLocale(), 'flow.cull.notInGroup'))`；`useEffect(..., [])` / `latest` ref 结构不变（**不**加 `useI18n`）。

## ③ 导入（hook + 3 组件）

- [ ] **T6 · `hooks/useImport.ts`（≤262）+ `ImportDialog.tsx`（≤150）+ `ImportStatusCard.tsx`（≤200）+ `ResumeImportCard.tsx`（≤60）**：按 proposal §3.2 E / F：
  - `useImport.ts`：`import { useI18n } from './useI18n'`；hook 内 `const { t } = useI18n()`；18 个 `flow.import.notify.*` key（`failed`；`discarded`；`noRetry` + `retryDone` / `retryDonePartial`（按 `result.failed` 二选一）；`retryFailed`；`importRunning`；`parts` 7 段 `partScanned` / `partAdded` / `partMissing` / `partRestored` / `partRelinked`（`relinked > 0` 才 push）/ `partRefreshed` + `partFailed`（`failed > 0`）；`offlineRoots` / `missingRoots`；`syncDone` `{ parts: parts.join(' · '), roots }`（`roots = notes.length ? \` · ${notes.join(' · ')}\` : ''`）；`syncFailed`）；`startImport` / `discardPendingImport` / `retryFailedImports` / `syncLibrary` 依赖补 `t`；状态机 / 返回值不变；
  - `ImportDialog.tsx`：`const { t } = useI18n()`（`../hooks/useI18n`）；12 个 key（§3.2 F：`dialogTitle` / `close` / `desc` / `recursiveLabel` / `recursiveHint` / `skipDuplicatesLabel` / `skipDuplicatesHint` / `optionsRemembered` / `archiveNote` / `cancel` / `pickFiles` / `pickFolder`）；`Toggle` 仍收已译 `label` / `hint` props；
  - `ImportStatusCard.tsx`：`const { t } = useI18n()`；按 §3.2 F 的 6 组替换（运行中 title 5 分支 / 进度 label 3 分支 / 统计与暂停行 / 总结 title 4 分支 + 4 个 `Stat` / 扫描行 `{ scanned }` + `switchedFolder` / 错误块 4 处）；复用 `flow.import.close`；`Stat` 组件仍收已译 `label`；
  - `ResumeImportCard.tsx`：`const { t } = useI18n()`；8 个 `flow.import.resume.*` key（`multiPaths` `{ name: folderName(pending.paths[0]), count: pending.paths.length }`；`progress` `{ done: Math.min(pending.done, pending.total), total: pending.total }`）；
  - 导入 4 文件 CJK 行归零；`App.tsx` 0 diff。

## ④ 截图脚本、基线、回归与交付

- [ ] **T7 · 改 `scripts/check-screenshots.mjs`（1818 → ≤1835 非空）**：3 处改 `DICT` / `tpl`（proposal §3.4 表：L1354 `DICT['flow.cull.emptyText']`、L1420 `tpl('flow.cull.report.headline', { total: 24 })`、L1429 `DICT['flow.cull.reportCard.enter']`）；`SCENES` 给 `09-cull-placeholder` / `11-cull-report` / `12-cull-compare` 各加 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 21 个；§3.4「不改」清单保持原样（`'图库还是空的'` / `'粘贴反馈'` / `'解析'` / `'适应窗口'` / `'下一张'` / `'关闭'` / fixture 数据等）。
- [ ] **T8 · 生成 / 复核基线 + 下调 `check:i18n` 基线**：
  - **中文**：不重录，`npm run check:screenshots` → **26 场景 0 差异**（`13-pick-export-pdf` 允许既有日期差异）；`git diff HEAD -- tests/visual/baseline/` 应为空；
  - **英文**：只单场景补 3 张（不重录旧 18 张）：`node scripts/check-screenshots.mjs --update --locale en --scene 09-cull-placeholder`、`… --scene 11-cull-report`、`… --scene 12-cull-compare` → `tests/visual/baseline-en/` 新增 3 张 PNG + `manifest.json` 21 条（`locale: "en-US"`）；`git status tests/visual/baseline-en/` 旧 18 张 PNG 不得改动；人工复核 3 张（proposal §3.4 人工复核要点：无残留中文 UI（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；若英文撑破（长标题 / 提示行 / 按钮）优先微调 en 译文并同步分片（zh 不动）后重录该场景）；
  - `npm run check:screenshots:en` → **21 场景 0 差异**（旧 18 张 0 差异）；
  - 代码 / 测试全部落定后 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` 只降（移出 10 文件 / 129 行 → **222 文件 / 3,394 行**；`cullView.test.ts` 20 持平）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T9 · 全套回归 + 交付**：
  - `typecheck` / `test`（101 文件 ≥737）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**328** 非测试文件、快照 29 不上调、2 对新分片 ≤170、所有文件在 proposal §3.3 上限内）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 逐项确认 0 diff 清单（proposal §② 硬边界：App / 6-G3 / 6-G4 / 6-H 范围 / 6-A–6-G1 已迁 / `main/**` / `shared/*` 其余 / `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）；
  - 交付说明：commit hash、文件清单、行数前后（含 2 对分片各自非空）、测试数（101 / ?）、英文新增 3 张字节 + manifest 大小 + 人工复核结论、`i18n-baseline.json` 前后、关键文件行数前后；走查记录（`--locale en` 实机场景 09 / 11 / 12 英文渲染）；**一个 commit**（「批次 6-G2」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 只迁本篇列出的文件：字典入口 + 4 个新分片、`i18n.test.ts`、`features/cull/{cullView.ts,cullView.test.ts,CullWorkspace.tsx,CullCompare.tsx,CullReportCard.tsx,useCull.ts,useCullKeys.ts}`、`hooks/useImport.ts`、`components/{ImportDialog.tsx,ImportStatusCard.tsx,ResumeImportCard.tsx}`、`scripts/check-screenshots.mjs`（仅 3 处 + 3 个 `en: true`）、`tests/visual/baseline-en/`（3 张新图 + manifest）、`scripts/i18n-baseline.json`。
- 不迁 6-G3 / 6-G4 / 6-H 范围（proposal §② 硬边界清单）；`App.tsx` / `CullFilmstrip.tsx` / `cullPrefs.ts` / `Gallery.tsx` / `DetailPanel.tsx` / `Pick*` / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode` / `Portrait*` / `inspector/*` / `EquipmentDialog` / `GearSearch` / 其余弹窗 / `useShortcuts` / `lib/*` / `dev/KitGallery` / `settings/useLlmSettings` / `src/main/**` / `src/shared/*` 其余 / `src/preload/**` 0 diff。
- 分片：只允许新增 `zh|en/flow-cull.ts`、`zh|en/flow-import.ts` 2 对 + 入口 import / spread；分片内不得有 import / 函数 / 运行时代码；`.ts` 后缀导入；不改架构守卫 350 上限、不改 `architecture-baseline.json`、不改 `check-i18n.mjs` / `check-screenshots.mjs` 的加载 / 构建 / 比较逻辑。
- 快照 29 条不上调；所有文件行数在 proposal §3.3 上限内。
- 新代码 / 新测试无裸中文（新增英文用例名 + 英文断言）；`cullView.test.ts` 中文行 ≤20；`check:i18n` 基线只降不涨。
- 中文 26 张基线 PNG + `manifest.json` 0 diff（不重录）；英文基线只含 `en: true` 场景（21 张：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26），旧 18 张 PNG 0 diff；fixture 文件名等数据保持原样。
- 不改 `lunaris:*` 键 / 6-A–6-G1 已定 key / 不引 `i18next`；零新依赖 / 不改 `package.json` / `package-lock.json` / `tsconfig.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
