# Delta 规格 · i18n（localize-feature-copies）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-G1 · i18n 主链路第一批）。字典 1026 → **1292 key**（新增 266：`flow-projects` 158 + `flow-delivery` 52 + `flow-pickbook` 36 + `flow-crash` 12 + `flow-agent` 8），**新增 5 对纯数据分片** `zh|en/flow-{projects,delivery,pickbook,crash,agent}.ts`（各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；5 个 feature `copy.ts` 删除（261 中文行）；3 个 view 模块加 `locale: Locale = getLocale()` 默认参数；截图脚本 15 处选择器 / 断言本地化 + 英文基线 12 → **18 场景**；`check:i18n` 基线 237 文件 / 3,784 行 → **232 文件 / 3,523 行**。

---

## ADDED Requirements

### Requirement: 字典分片第三批（`flow-projects` / `flow-delivery` / `flow-pickbook` / `flow-crash` / `flow-agent` 五对纯数据分片）

- **结构**：`src/shared/i18n/zh/{flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent}.ts`（`export const zhFlowProjects / zhFlowDelivery / zhFlowPickbook / zhFlowCrash / zhFlowAgent = { … } as const`，158 / 52 / 36 / 12 / 8 key，按 proposal §3.1 五张表顺序）与 `en/{flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent}.ts`（`enFlowProjects` / `enFlowDelivery` / `enFlowPickbook` / `enFlowCrash` / `enFlowAgent`，普通对象字面量，键序一一对应）；分片文件**无任何 import、无运行时代码**；既有 1026 key 与 7 对旧分片 0 改动。
- **入口**：`zh-CN.ts` 新增 5 个 `.ts` 后缀 import 并在 `zhCN` 尾部 spread（`...zhFlowProjects, ...zhFlowDelivery, ...zhFlowPickbook, ...zhFlowCrash, ...zhFlowAgent`，非空 10 → 15）；`en-US.ts` 同样加 5 个 import 与 5 行 spread（18 → 28）；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式不变。
- **上限**：5 对分片各 ≤170 非空（`flow-projects` 158 key + 3 行 ≈ 161 为最满一片；R3 350 上限不放宽）。
- **范围**：非测试源码 319 → **324**（−5 个 `copy.ts` +10 个分片；测试文件数不变）。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`
- **THEN** `Object.keys(zhCN).length === 1292`、`Object.keys(enUS).length === 1292`，key 集合一致；`zhCN['flow.projects.listEmptyTitle'] === '还没有项目'`、`enUS['flow.projects.listEmptyTitle'] === 'No projects yet'`；`zhCN['flow.crash.close'] === '知道了'`、`enUS['flow.crash.close'] === 'Got it'`
- **WHEN** `npm run check:architecture` / `npm run build`
- **THEN** 入口与 10 个新分片均 ≤170 非空，非测试源码 324，快照 29 不变，`.ts` 后缀分片导入在 electron-vite 的 bundle 中可解析

### Requirement: 字典第七批 key（主链路 266 key）

- 全量以 proposal §3.1 五张表为准：`flow.projects.*` 158（`steps.*` 4 / `chips.*` 4 / `photosEmpty.*` 4 / `sourceBadges.*` 5 + 其余 141）、`flow.delivery.*` 52（含 `modeLabels.*` 4）、`flow.pickbook.*` 36、`flow.crash.*` 12、`flow.agent.*` 8（含 `actions.*` 3）。
- 硬性口径：zh 值 = 迁移前 `copy.ts` 字面量逐字（含 `…` `：` `「」` `·` `——` `（` `×` `≤`）；占位符 zh / en 同集合；en 无 CJK、无撇号、无中文标点（`…` `·` `×` `≤` `—` 可用）；可能为 1 的计数名词用 `(s)` 写法（`project(s)` / `photo(s)`）。
- 五处特殊口径：① `flow.projects.statsLine` 四占位 `{originals}` `{retouchedOriginals}` `{selected}` `{delivered}`；② `flow.projects.importProgress` 模板 `正在导入 {done} / {total}{current}`，`current` 由 view 拼 ` · ${current}` 或空串；③ `flow.delivery.edgeLabel` 只存 `长边 {edge}`，null 分支用 `flow.delivery.originalSize`；④ `flow.delivery.renamedSuffix` / `skippedSuffix` 值以 1 个空格开头，`flow.pickbook.noticeFailed` 的 en 值以 1 个空格开头（zh 以全角 `（` 开头）；⑤ `pairingConfidence` **不进字典**（`confidenceText` 保留 `%` 计算）。
- 同值不同 key（不合并）：`flow.projects.cancel` / `flow.delivery.cancel` / `flow.pickbook.cancel` 各归各域（与 `dialog.cancel` 并存）；`flow.crash.close`（`知道了`）与 `dialog.gotIt` 同值；`flow.projects.save` 与 `common.save` 同值。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'flow.projects.statsLine', { originals: 5, retouchedOriginals: 3, selected: 2, delivered: 1 })` / `translate('en-US', …)`
- **THEN** `入围 5 · 已修 3 · 已选 2 · 已交付 1` / `Originals 5 · Retouched 3 · Selected 2 · Delivered 1`
- **WHEN** `translate('zh-CN', 'flow.projects.importProgress', { done: 1, total: 4, current: ' · a.jpg' })` / `current: ''`
- **THEN** `正在导入 1 / 4 · a.jpg` / `正在导入 1 / 4`（空时不留空格）
- **WHEN** `translate('en-US', 'flow.delivery.scopeSelectedLabel', { count: 2 })` / `translate('en-US', 'flow.delivery.watermarkLabel', { text: 'Moon' })`
- **THEN** `Client picks · 2` / `Watermark "Moon"`
- **WHEN** `translate('en-US', 'flow.pickbook.noticeFailed', { count: 1 })` / `translate('zh-CN', 'flow.pickbook.noticeFailed', { count: 1 })`
- **THEN** ` (1 failed to read and were skipped)`（前导 1 空格）/ `（1 张读取失败已跳过）`

### Requirement: 项目域 view 纯函数 `locale` 默认参数（`features/projects/projectView.ts`）

- 去 `./copy` import；加 `import { translate, type Locale, type MessageKey } from '@shared/i18n'` 与 `import { getLocale } from '../../lib/i18n'`；4 张**字面量**映射：`STEP_LABEL_KEY`（4）/ `CHIP_LABEL_KEY`（4）/ `CHIP_EMPTY_KEY`（4）/ `SOURCE_BADGE_KEY`（5，未命中回退 `pending`）。
- 14 个带文案函数加 `locale: Locale = getLocale()` 末参并走 `translate(locale, 'flow.projects.*', { … })`：`projectFlowSteps` / `projectChips` / `projectStatsLine`（由 `stats` 拆四参）/ `projectPhotoEmptyText` / `ungroupedHintText` / `nameError` / `importProgressText` / `backfillSummaryLines`（6 条 key、`key` 字段与「跳过 0 不追加」逻辑不变）/ `sourceBadgeText` / `candidateClueText` / `multiBadgeText` / `existingRetouchedBadge` / `pairProgressText`；`confidenceText(confidence)` **签名不变**、直接算 `${Math.round(confidence * 100)}%`；`canCreateProject` / `canSubmitEdit` / `importPercent` / `canBackfill` 不变。非空 ≤185。
- 组件调用带文案 view 函数时传 `useI18n()` 的 `locale`（`ProjectList` / `ProjectDetail` / `NewProjectDialog` / `ProjectDialogs` / `ProjectPhotoGrid` / `PairingPage` / `PairingCandidates` / `PairingPairedList` / `RetouchedBackfillDialog`）；hooks `usePairing` / `useProjects` 内 `const { t } = useI18n()`，用到 `t` 的 `useCallback` 依赖补 `t`。

#### Scenario: 默认 zh 0 diff，显式 en 全英文

- **WHEN** `projectFlowSteps(stats)` / `projectStatsLine(stats)` / `candidateClueText([candidate(1, 'DSC001.jpg', 'basename')])`（不传 `locale`，当前 zh-CN）
- **THEN** 与迁移前逐字一致（`入围` / `入围 5 · 已修 3 · 已选 2 · 已交付 1` / `与原片 DSC001.jpg 同名`）
- **WHEN** `projectStatsLine(stats, 'en-US')` / `candidateClueText([candidate(1, 'DSC001.jpg', 'basename')], 'en-US')` / `importProgressText(importing, 'en-US')`
- **THEN** `Originals 5 · Retouched 3 · Selected 2 · Delivered 1` / `Same name as original DSC001.jpg` / `Importing 1 / 4 · a.jpg`

### Requirement: 交付增强 / 选片册 view 纯函数 `locale` 默认参数（`delivery/view.ts` / `pickbook/view.ts`）

- `delivery/view.ts`（≤95）：`MODE_LABEL_KEY`（4 字面量 key）；`modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` 加 `locale` 末参；内部 `edgeLabel(edge, locale)`（`null` → `flow.delivery.originalSize`，否则 `flow.delivery.edgeLabel` `{ edge }`）；`settingsSummary` 的 parts 顺序 / `' · '` 连接 / png 不 push 质量 / copy 短路不变；`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` 不变。
- `pickbook/view.ts`（≤72）：`progressText` / `resultSummary` / `pickExportNotice` 加 `locale` 末参（`progressRender` `{ done, total }`、`resultPdf` `{ count, size, pages }`、`resultHtml` `{ count, size }`、`noticePdf` / `noticeHtml`、`noticeFailed` `{ count }`；`pages` 兜底 `?? 1` 不变）；`isExportCancelled` / `exportPercent` / `shouldSuggestSplit` 不变。

#### Scenario: 默认 zh 0 diff，显式 en 全英文

- **WHEN** `modeLabel('copy')` / `settingsSummary(defaults({ mode: 'copy', … }))` / `progressText(null)` / `resultSummary(result())`（不传 `locale`）
- **THEN** 与迁移前逐字一致
- **WHEN** `modeLabel('copy', 'en-US')` / `verifyLine({ count: 3, failed: [] }, 'en-US')` / `pickExportNotice(result(), 'en-US')` / `resultSummary(result({ format: 'pdf', pages: 4, count: 30 }), 'en-US')`
- **THEN** `Copy original` / `Read-back after write passed for all 3` / `Client page created · 5 · 1.0 MB` / `Created a pickbook with 30 photos · 1.0 MB · 4 pages`

### Requirement: 截图脚本选择器 / 断言本地化 + 英文基线 18 场景

- `scripts/check-screenshots.mjs`（1812 → ≤1840 非空）：15 处依赖这 5 个模块中文的选择器 / 断言改 `DICT[...]` / `tpl(...)`（proposal §3.4 表：`flow.crash.{title,summaryLabel,exportAction,openLogDir,close}`、`flow.pickbook.dialogTitlePdf`、`flow.projects.{listEmptyTitle,ungroupedTitle,steps.originals,sourceBadges.*,pendingBanner,goPairing,pairingCandidateExisting,pairingProgress,pairingClose,tabProjects}`、`flow.delivery.{scopeSelectedLabel,scopeAllLabel,modeLabels.jpeg,originalSize}`）；`SCENES` 6 个场景加 `en: true`：`06-pick-delivery` / `10-deliver-empty` / `14-project-detail` / `15-pairing` / `17-delivery-bundle` / `20-crash-recovery`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 18 个；不迁范围的中文选择器（`'取消'` / `'粘贴反馈'` / `'解析'` / `'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` / `'这 24 张里：'` / `'进入挑片台'` / `'导入照片并开始分析后，这里会出现挑片建议'` / fixture 数据 `'冬日街拍'` / `'冬日街拍选片'`）保持原样。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json`；不重录、0 diff）。
- 英文基线：`tests/visual/baseline-en/` **18 张 PNG**（01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 18 条（`locale: "en-US"`）；`check:screenshots:en` 18 场景 0 差异；新增 6 张人工复核无残留中文（fixture 数据除外）、无溢出。

#### Scenario: 英文全流程与 18 场景

- **WHEN** `npm run update:screenshots:en` 后 `npm run check:screenshots:en`
- **THEN** 18 场景 0 差异；`06` / `10` 交付模式空态、`14` 项目详情、`15` 配对页、`17` 打包交付弹窗、`20` 崩溃引导弹窗界面文案全英文；`npm run check:screenshots`（中文）26 场景 0 差异且 `tests/visual/baseline/` 0 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（1026 key → 1292 key；入口 + 12 分片）

- 原：1026 key；入口 + `zh|en/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs}.ts` 七分片；非测试源码 319。
- 新：**1292 key**（追加 6-G1 266）；入口 `zh-CN.ts`（15 非空）/ `en-US.ts`（28 非空）+ `zh|en` 十二分片（新 5 对 `flow-projects` 158 / `flow-delivery` 52 / `flow-pickbook` 36 / `flow-crash` 12 / `flow-agent` 8，均 ≤170 非空）；既有 1026 key 0 改动；`i18n.test.ts` key 数 1292；非测试源码 324。

### Requirement: `check:i18n` 基线下调（237 文件 / 3,784 行 → 232 文件 / 3,523 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 **5** 个文件 / **261** 行（`features/projects/copy.ts` 157、`features/delivery/copy.ts` 49、`features/pickbook/copy.ts` 35、`features/reliability/copy.ts` 12、`features/agent/copy.ts` 8，均已删除）；消费组件 / view 本就 0 中文行；3 个 view 测试中文行持平（62 / 31 / 21）、`i18n.test.ts` 0；新分片与非测试新文件不进基线；以实际为准（预期精确 **232 文件 / 3,523 行**）。

### Requirement: i18n 域硬约束（追加 6-G1 条）

- **只迁 5 个 feature 的文案模块**：`features/{projects,delivery,pickbook,reliability,agent}`（`copy.ts` 删除 + 组件 / hooks / view 改 `t()` / `translate`）、`features/shell/DeliverMode.tsx`（仅 6 处 `PROJECTS_COPY` 引用 + useI18n）、`components/PickExportDialog.tsx`（仅 6 处 `PICKBOOK_UI_COPY` 引用 + `useI18n` + import 合并）；6-A–6-F 已迁文件、6-G2 / 6-G3 / 6-H 范围（proposal §② 硬边界）、`shared/i18n/{index,intl}.ts`、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`architecture-baseline.json`、`scripts/check-ui-guards.mjs`、`package*.json`、`tsconfig.json`、`build*.yml` 0 diff。
- **分片第三批**：R3 350 上限不放宽；5 对新分片无 import、各 ≤170 非空；入口 `.ts` 后缀导入；既有 1026 key 逐字不动。
- **不迁**：`DeliverMode.tsx` 自身 7 行 notify；`PickExportDialog.tsx` 自身 28 行；`main/**` / `shared/*` 其余 / `preload/**`；`13-pick-export-pdf` / `16-reply-preview` 英文基线。
- **快照只降不涨**：`PickExportDialog.tsx` ≤394；快照 29 条不上调；其余行数按 proposal §3.3。
- **默认参数 / 字面量映射**：3 个 view 模块带文案函数默认 `locale = getLocale()`（既有调用点与测试 0 diff）；`confidenceText` 不进字典；`pairingConfidence` 保留 `%` 计算；动态下标访问（steps / chips / photosEmpty / sourceBadges / modeLabels / actions）改字面量 `Record<…, MessageKey>`（I2）；`flow.delivery.renamedSuffix` / `skippedSuffix` / `noticeFailed` 的前导空格口径不得丢。
- **英文基线 18 场景**；中文 26 张 PNG 与 `manifest.json` 0 diff；fixture 内容数据（项目名 / 客户名 / 文件名 / 错误摘要）保持中文。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 5 对分片（158 / 52 / 36 / 12 / 8，无 import、≤170 非空）+ 入口 spread；`zhCN` / `enUS` 均 1292 key；既有 1026 key 0 改动；新增 266 与 proposal §3.1 五张表逐字一致（含 5 处特殊口径与前导空格）；zh / en 占位符一致；en 无 CJK / 无撇号；`i18n.test.ts` 1292。
- [ ] 5 个 `copy.ts` 已删除且全仓 0 引用；3 个 view 模块默认 `locale` 参数 + 4 张字面量映射；`confidenceText` 签名不变；25 个消费文件全部 `t()`；`PickExportDialog.tsx` ≤394（自身 28 行 0 diff）；`DeliverMode.tsx` 自身 7 行 0 diff。
- [ ] 3 个 view 测试既有断言 0 改动 + 各 +1 英文用例（无新增中文行）；`npm test` 101 文件 / 736 用例。
- [ ] 截图脚本 15 处本地化 + 6 个 `en: true`（`description` / `state` 0 改动），`EN_SCENE_IDS` 18 个；中文 26 场景 0 差异且中文基线 0 diff；英文 18 场景（`update:screenshots:en` + 0 差异 + 新增 6 张人工复核）。
- [ ] `check:i18n` 基线只降（232 文件 / 3,523 行）+ `--self-test`；`check:architecture`（324 文件、快照 29 不上调、新分片 ≤170、`PickExportDialog` ≤394）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
