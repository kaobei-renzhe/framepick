# 施工单 · localize-feature-copies（批次 6-G1 · i18n 主链路第一批：项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature `copy.ts` 清零 + 英文基线 12 → 18 场景）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 验收清单）、`tasks.md` 与 2 份 delta（`i18n` / `workspace-ux`）；写入前先读现状：`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/shared/i18n/zh|en/*.ts`、`src/renderer/src/features/projects/{copy.ts,projectView.ts,projectView.test.ts,NewProjectDialog.tsx,ProjectList.tsx,ProjectDetail.tsx,ProjectDialogs.tsx,ProjectHeaderActions.tsx,ProjectPhotoGrid.tsx,PairingPage.tsx,PairingCandidates.tsx,PairingPairedList.tsx,RetouchedBackfillDialog.tsx,usePairing.ts,useProjects.ts}`、`src/renderer/src/features/shell/DeliverMode.tsx`、`src/renderer/src/features/delivery/{copy.ts,view.ts,view.test.ts,BundleResultPanel.tsx,FinalsResultPanel.tsx,ProjectDeliverDialog.tsx}`、`src/renderer/src/features/pickbook/{copy.ts,view.ts,view.test.ts,ExportFormatPicker.tsx,ExportResultPanel.tsx,ExportRunPanel.tsx}`、`src/renderer/src/features/reliability/{copy.ts,CrashGuide.tsx}`、`src/renderer/src/features/agent/{copy.ts,AgentConfirmHost.tsx}`、`src/renderer/src/components/PickExportDialog.tsx`、`scripts/check-screenshots.mjs`（`SCENES` L100–290、崩溃 L790–824、项目空态 L1260–1268 / L1368–1375、13 L913–936、14/15 L1510–1602、17 L1710–1746）、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`（`NEW_FILE_LIMIT = 350` / `checkRatchet`）。
> 基线：HEAD = **`cb5f4c3`**（6-F 归档后）；工作区干净。实际：字典 1026 key（`zh-CN.ts` 10 非空 / `en-US.ts` 18 非空 + `zh|en` 七分片：`common` 127/131、`settings-ai` 218/218、`settings-data` 257/257、`shell` 156/156、`sidebar` 114/114、`toolbar` 123/123、`dialogs` 52/52）；`features/projects/copy.ts` 180 非空（中文行 157）/ `delivery/copy.ts` 60（49）/ `pickbook/copy.ts` 40（35）/ `reliability/copy.ts` 14（12）/ `agent/copy.ts` 12（8）；`projectView.ts` 135 / `projectView.test.ts` 189 / `NewProjectDialog.tsx` 333 / `ProjectDetail.tsx` 315 / `PairingPage.tsx` 230 / `usePairing.ts` 206 / `useProjects.ts` 177 / `DeliverMode.tsx` 201 / `delivery/view.ts` 55 / `ProjectDeliverDialog.tsx` 260 / `BundleResultPanel.tsx` 60 / `FinalsResultPanel.tsx` 65 / `delivery/view.test.ts` 133 / `pickbook/view.ts` 46 / `ExportFormatPicker.tsx` 94 / `ExportResultPanel.tsx` 53 / `ExportRunPanel.tsx` 57 / `pickbook/view.test.ts` 77 / `CrashGuide.tsx` 94 / `AgentConfirmHost.tsx` 46 / `PickExportDialog.tsx` **394（快照上限）** / `check-screenshots.mjs` 1812 非空（1873 行） / `i18n.test.ts` 115；非测试源码 **319** 文件、快照 29；测试 **101 文件 / 733 用例**；中文截图 **26 场景** + 英文基线 **12 场景**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **237 文件 / 3,784 行**；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与 `copy.ts` 现有文案逐字一致 → 中文 26 场景 0 差异，不重录）；新增 266 key 写 5 对纯数据分片（158 / 52 / 36 / 12 / 8，各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；3 个 view 模块加 `locale: Locale = getLocale()` 默认参数（既有测试 0 diff）；25 个消费文件改 `t()`；删 5 个 `copy.ts`；**`PickExportDialog.tsx` ≤394 只降不涨**；英文基线 12 → **18 场景**（+06 / 10 / 14 / 15 / 17 / 20）；不迁 6-G2 / 6-G3 / 6-H 范围；新测试英文无裸中文；零新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`cb5f4c3`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对：
  - 5 个 `copy.ts` 的导出符号与引用点：`grep -rn "PROJECTS_COPY\|DELIVERY_COPY\|PICKBOOK_UI_COPY\|CRASH_GUIDE_COPY\|AGENT_CONFIRM_COPY" src | wc -l`（预期 25 个文件 + 5 个 copy.ts 自身；`src/renderer/src/components/PickExportDialog.tsx` 6 处只来自 `PICKBOOK_UI_COPY`；测试文件 0 引用）；
  - `PickExportDialog.tsx` 当前非空 394（`node scripts/check-architecture.mjs` 应绿）；`@shared/pick` 的 5 行 import 与 `import { PICKBOOK_UI_COPY } …` 行位置（L4–L14）；
  - `projectView.ts` 中 4 处字面量映射的取值：`FLOW_KEYS`（4）/ `CHIP_IDS`（4）/ `sourceBadges`（5）/ 其余；`DELIVERY_COPY.originalSize` 当前**无直接引用**（只在 `edgeLabel` 里写死 `'原尺寸'`）——按 proposal §3.1 特殊口径 3 由 `edgeLabel(null)` 分支消费；
  - `importProgress` 旧模板逐字：`正在导入 ${done} / ${total}${current ? \` · ${current}\` : ''}`；`edgeLabel` 旧逻辑：`edge === null ? '原尺寸' : \`长边 ${edge}\``；`pairingConfidence` 为 `${Math.round(confidence * 100)}%`；
  - `useProjects.ts` 的 `refresh` 在 `useCallback(async () => {…}, [])` 内用 `PROJECTS_COPY.listError(explainError(err))`；`usePairing.ts` 6 处 `PROJECTS_COPY.*` 均在 `useCallback` 内；
  - `check-screenshots.mjs` 15 处中文选择器 / 断言行号（proposal §3.4 表）；`EN_SCENE_IDS` 由 `SCENES.filter(s => s.en)` 自动派生；
  - 不改代码；把核对结果写入交付说明。

## ① 字典分片与扩字典

- [ ] **T2 · 新增 5 对分片 + 扩字典（新增 266 key，总 1292 key）**：按 proposal §3.1 五张表逐字写入：
  1. **zh 分片（无任何 import、无运行时代码）**：
     - `src/shared/i18n/zh/flow-projects.ts`（`export const zhFlowProjects = { … } as const`，158 key，顺序同表）；
     - `zh/flow-delivery.ts`（`zhFlowDelivery`，52）；`zh/flow-pickbook.ts`（`zhFlowPickbook`，36）；`zh/flow-crash.ts`（`zhFlowCrash`，12）；`zh/flow-agent.ts`（`zhFlowAgent`，8）；
     - 逐字口径：`…` `：` `「」` `·` `——` `（` `×` `≤` 与所有标点不得差；`flow.delivery.renamedSuffix` / `skippedSuffix` 的 zh 值**以 1 个空格开头**；`flow.pickbook.noticeFailed` zh 以 `（` 开头；`flow.projects.statsLine` 四占位、`flow.projects.importProgress` 的 `{current}`、`flow.delivery.edgeLabel` 只有 `长边 {edge}` 无 null 分支。
  2. **en 分片**：`src/shared/i18n/en/flow-projects.ts`（`enFlowProjects`，普通对象字面量无 `as const`）/ `en/flow-delivery.ts` / `en/flow-pickbook.ts` / `en/flow-crash.ts` / `en/flow-agent.ts`，键序与 zh 一一对应，值按表 en 列逐字写入；en 无 CJK、**无撇号**、无中文标点（`…` `·` `×` `≤` `—` 可用）；`renamedSuffix` / `skippedSuffix` 以 1 个空格开头，`noticeFailed` 以 1 个空格开头；
  3. **入口**：`zh-CN.ts` 加 5 个 `.ts` 后缀 import（`./zh/flow-projects.ts` … `./zh/flow-agent.ts`）并在 `zhCN` 尾部 spread（`...zhFlowProjects, ...zhFlowDelivery, ...zhFlowPickbook, ...zhFlowCrash, ...zhFlowAgent`，非空 10 → 15）；`en-US.ts` 同样加 5 个 import 与 5 行 spread（非空 18 → 28）；既有 1026 key 与 7 对旧分片 0 改动；
  4. **测试**：`src/shared/i18n/i18n.test.ts` 的 `toHaveLength(1026)` → `toHaveLength(1292)`；
  5. 自检：`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1292；`node scripts/check-i18n.mjs` 的 I1 为 1292/1292（I2 在 T3–T7 代码未全部落位前会报未使用 key，属预期，T7 完成后应归零；I3 仍按旧基线通过）；`npx tsc --noEmit` 通过。

## ② 纯函数 view 模块（先改，组件才引用得到）

- [ ] **T3 · `features/projects/projectView.ts`（≤185）**：按 proposal §3.2 A：
  - 去 `import { PROJECTS_COPY } from './copy'`；加 `import { translate, type Locale, type MessageKey } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；
  - 4 张字面量映射：`STEP_LABEL_KEY`（4）、`CHIP_LABEL_KEY`（4）、`CHIP_EMPTY_KEY`（4）、`SOURCE_BADGE_KEY`（5）；
  - 14 个带文案函数加 `locale: Locale = getLocale()` 末参并改 `translate(locale, 'flow.projects.*', { … })`（§3.2 A 逐函数映射；`importProgressText` 的 `current: progress.current ? \` · ${progress.current}\` : ''`；`backfillSummaryLines` 6 条 key 与「跳过 0 不追加」逻辑不变；`sourceBadgeText` 未命中回退 `flow.projects.sourceBadges.pending`）；
  - `confidenceText(confidence)` 改直接算 `${Math.round(confidence * 100)}%`（**签名不变**）；`canCreateProject` / `canSubmitEdit` / `importPercent` / `canBackfill` 不变；
  - `projectView.test.ts` 既有用例 0 改动（T8 再加英文用例）。
- [ ] **T4 · `features/delivery/view.ts`（≤95）+ `features/pickbook/view.ts`（≤72）**：
  - delivery：`MODE_LABEL_KEY`（4）；`modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` 加 `locale` 末参；内部 `edgeLabel(edge, locale)` 按 §3.2 E（null → `flow.delivery.originalSize`，否则 `flow.delivery.edgeLabel` `{ edge }`）；`settingsSummary` 的 parts 顺序 / `' · '` 连接 / png 不 push 质量 / copy 短路不变；纯逻辑 4 函数不变；
  - pickbook：`progressText` / `resultSummary` / `pickExportNotice` 加 `locale` 末参（§3.2 G；`noticeFailed` `{ count }`；`pages` 兜底 `?? 1` 不变）；`isExportCancelled` / `exportPercent` / `shouldSuggestSplit` 不变；`SPLIT_SUGGEST_COUNT` / `SPLIT_SUGGEST_BYTES` 不变；
  - 两份 view 测试既有用例 0 改动。

## ③ 消费组件 / hooks（25 文件）

- [ ] **T5 · 项目域 12 个组件 + 2 个 hook**：按 proposal §3.2 B / C，逐个文件 `const { t, locale } = useI18n()`（hooks 用 `const { t } = useI18n()`）并替换全部 `PROJECTS_COPY.*`；调用带文案 view 函数传 `locale`（`nameError` / `importProgressText` / `projectStatsLine` / `projectFlowSteps` / `projectChips` / `projectPhotoEmptyText` / `ungroupedHintText` / `backfillSummaryLines` / `sourceBadgeText` / `candidateClueText` / `multiBadgeText` / `existingRetouchedBadge` / `pairProgressText`）；`confidenceText` / `importPercent` / `canBackfill` / `canSubmitEdit` / `canCreateProject` 不传 locale；行数按 §3.2 B 表；`useProjects.refresh` / `usePairing` 的 `useCallback` 依赖补 `t`；`grep -rn "PROJECTS_COPY" src` 在项目域归零。
- [ ] **T6 · 交付 / 选片册 / 崩溃引导 / 助手确认 / 外壳引用（13 文件）**：按 proposal §3.2 D / F / H / I / J：
  - `shell/DeliverMode.tsx`：6 处 `PROJECTS_COPY.*` → `t('flow.projects.*')`；自身 7 行 `notify` 不动；`pickExportNotice(result)` 调用点不动；
  - `delivery/ProjectDeliverDialog.tsx` / `BundleResultPanel.tsx` / `FinalsResultPanel.tsx`：全部 `DELIVERY_COPY.*` → `t('flow.delivery.*', { … })`；`settingsSummary(defaults, locale)` / `scopeLabel(…, locale)` / `bundleScopeLine(result, locale)` / `verifyLine(result, locale)` / `finalsFileDims(file, locale)`；
  - `pickbook/ExportFormatPicker.tsx` / `ExportResultPanel.tsx` / `ExportRunPanel.tsx`：全部 `PICKBOOK_UI_COPY.*` → `t('flow.pickbook.*', { … })`；`progressText(progress, locale)` / `resultSummary(result, locale)`；
  - `reliability/CrashGuide.tsx`：12 处 → `t('flow.crash.*', { path, size } / { message })`；
  - `agent/AgentConfirmHost.tsx`：`ACTION_LABEL_KEY`（3 字面量 key）+ 7 处 → `t('flow.agent.*')`；
  - `components/PickExportDialog.tsx`（**≤394 只降不涨**）：按 proposal §3.2 K（import 同行替换 + `const { t } = useI18n()` + 合并 `@shared/pick` import 5 行→1 行 → 预计 391；6 处 `t('flow.pickbook.{dialogTitlePdf,dialogTitleHtml,cancelled,submitBusy,submitPdf,submitHtml}')`；其余 28 行自有中文 0 diff）；
  - 5 个 `copy.ts` 用 `git rm` 删除；`grep -rn "PROJECTS_COPY\|DELIVERY_COPY\|PICKBOOK_UI_COPY\|CRASH_GUIDE_COPY\|AGENT_CONFIRM_COPY" src` 0 命中；`npm run check:architecture` 确认 `PickExportDialog.tsx` ≤394。

## ④ 测试

- [ ] **T7 · 测试改动**：按 proposal §3.5：
  - `i18n.test.ts`：1026 → **1292**（T2 已改，核对）；
  - `projectView.test.ts`：+1 英文用例 `returns English labels and text when locale is en-US`（9 组断言，无中文行；中文行 62 持平）；
  - `delivery/view.test.ts`：+1 英文用例 `returns English delivery labels when locale is en-US`（输入只用 ASCII，如 `watermark: ' Moon '`；中文行 31 持平）；
  - `pickbook/view.test.ts`：+1 英文用例 `returns English export text when locale is en-US`（中文行 21 持平）；
  - 既有用例 0 改动；不新增测试文件。

## ⑤ 截图脚本、基线、回归与交付

- [ ] **T8 · 改 `scripts/check-screenshots.mjs`（1812 → ≤1840 非空）**：按 proposal §3.4 表 15 处改 `DICT[...]` / `tpl(...)`（崩溃引导 5 处、13 标题 1 处、项目空态 2 组、14 详情 7 项、15 配对 4 项、17 打包 4 项）；`SCENES` 给 `06-pick-delivery` / `10-deliver-empty` / `14-project-detail` / `15-pairing` / `17-delivery-bundle` / `20-crash-recovery` 各加 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 18 个；§3.4「不改」清单保持原样（`'取消'` / `'粘贴反馈'` / `'解析'` / `'图库还是空的'` / `'适应窗口'` / `'下一张'` / `button[title="关闭"]` / `'这 24 张里：'` / `'进入挑片台'` / `'导入照片并开始分析后，这里会出现挑片建议'` / `'冬日街拍'` / `'冬日街拍选片'`）。
- [ ] **T9 · 生成 / 复核基线 + 下调 `check:i18n` 基线**：
  - **中文**：不重录，`npm run check:screenshots` → **26 场景 0 差异**（`13-pick-export-pdf` 允许既有日期差异）；`git diff HEAD -- tests/visual/baseline/` 应为空；
  - **英文**：`npm run update:screenshots:en` → `tests/visual/baseline-en/` **18 张 PNG + `manifest.json` 18 条（`locale: "en-US"`）**；逐张人工复核新增 6 张（proposal §3.4 人工复核要点：06 / 10 / 14 / 15 / 17 / 20 无残留中文（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；14 / 15 的项目名 / 客户名 / 文件名保持中文属预期）；若英文撑破，优先微调 en 译文并同步分片（zh 不动）后重录；
  - `npm run check:screenshots:en` → **18 场景 0 差异**；
  - 代码 / 测试全部落定后 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` 只降（移出 5 文件 / 261 行 → **232 文件 / 3,523 行**；其余文件持平）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T10 · 全套回归 + 交付**：
  - `typecheck` / `test`（101 文件 ≥736）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**324** 非测试文件、快照 29 不上调、5 对新分片均 ≤170、`PickExportDialog` ≤394、所有文件在 proposal §3.3 上限内）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 逐项确认 0 diff 清单（proposal §② 硬边界：未迁文件、`src/main/**`、`src/shared/*` 其余、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`architecture-baseline.json`、`check-ui-guards.mjs`、`package*.json`、`tsconfig.json`、`build*.yml`）；
  - 交付说明：commit hash、文件清单、行数前后（含 5 对分片各自非空）、测试数（101 / ?）、英文 18 场景与新 6 张字节、人工复核结论、`i18n-baseline.json` 前后、`PickExportDialog.tsx` 非空前后；走查记录（`--locale en` 实机场景 06 / 14 / 15 / 17 / 20 英文渲染 + 13 / 16 仍旧中文属预期）；**一个 commit**（「批次 6-G1」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 只迁本篇列出的文件：字典入口 + 10 个新分片、`i18n.test.ts`、5 个 `features/*/copy.ts`（删除）、`features/projects/{projectView.ts,projectView.test.ts}` + 10 个 projects 组件 + `usePairing.ts` / `useProjects.ts`、`features/shell/DeliverMode.tsx`、`features/delivery/{view.ts,view.test.ts,BundleResultPanel.tsx,FinalsResultPanel.tsx,ProjectDeliverDialog.tsx}`、`features/pickbook/{view.ts,view.test.ts,ExportFormatPicker.tsx,ExportResultPanel.tsx,ExportRunPanel.tsx}`、`features/reliability/CrashGuide.tsx`、`features/agent/AgentConfirmHost.tsx`、`components/PickExportDialog.tsx`（仅 6 处 + hook + import 合并）、`scripts/check-screenshots.mjs`（仅 15 处选择器 / 断言 + 6 个 `en: true`）、`tests/visual/baseline-en/`、`scripts/i18n-baseline.json`。
- 不迁 6-G2 / 6-G3 / 6-H 范围（proposal §② 硬边界清单）；`DeliverMode.tsx` 自身 7 行 notify、`PickExportDialog.tsx` 自身 28 行、`13` / `16` 场景英文基线不动；`src/main/**` / `src/shared/*` 其余 / `src/preload/**` 0 diff。
- 分片：只允许新增 `zh|en/flow-{projects,delivery,pickbook,crash,agent}.ts` 5 对 + 入口 import / spread；分片内不得有 import / 函数 / 运行时代码；`.ts` 后缀导入；不改架构守卫 350 上限、不改 `architecture-baseline.json`、不改 `check-i18n.mjs` / `check-screenshots.mjs` 的加载 / 构建 / 比较逻辑。
- 快照 29 条不上调；`PickExportDialog.tsx` ≤394；其余行数在 proposal §3.3 上限内。
- 新代码 / 新测试无裸中文（新增英文用例名 + 英文断言、输入只用 ASCII）；3 个 view 测试中文行 ≤62 / 31 / 21；`check:i18n` 基线只降不涨。
- 中文 26 张基线 PNG 与 `manifest.json` 0 diff（不重录）；英文基线只含 `en: true` 场景（18 张：01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；fixture 内容数据（项目名 / 客户名 / 文件名 / 错误摘要）保持中文。
- 不改 `lunaris:*` 键 / 6-A–6-F 已定 key / 不引 `i18next`；零新依赖 / 不改 `package.json` / `package-lock.json` / `tsconfig.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
