# Delta 规格 · i18n（localize-cull-and-import）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-G2 · i18n 主链路第二批）。字典 1292 → **1416 key**（新增 124：`flow-cull` 分片 56 + `flow-import` 分片 68），**新增 2 对纯数据分片** `zh|en/flow-cull.ts`・`zh|en/flow-import.ts`（各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；挑片台 6 文件（61 中文行）+ 导入 4 文件（68 中文行）CJK 行归零，`cullView.ts` 4 函数加 `locale: Locale = getLocale()` 默认参数，`CULL_EMPTY_TEXT` 删除；截图脚本 3 处选择器 / 断言本地化 + 英文基线 18 → **21 场景**；`check:i18n` 基线 232 文件 / 3,523 行 → **222 文件 / 3,394 行**。

---

## ADDED Requirements

### Requirement: 字典分片第四批（`flow-cull` / `flow-import` 两对纯数据分片）

- **结构**：`src/shared/i18n/zh/{flow-cull,flow-import}.ts`（`export const zhFlowCull / zhFlowImport = { … } as const`，56 / 68 key，按 proposal §3.1 两张表顺序）与 `en/{flow-cull,flow-import}.ts`（`enFlowCull` / `enFlowImport`，普通对象字面量，键序一一对应）；分片文件**无任何 import、无运行时代码**；既有 1292 key 与 12 对旧分片 0 改动。
- **入口**：`zh-CN.ts` 新增 2 个 `.ts` 后缀 import 并在 `zhCN` 尾部 spread（`...zhFlowCull, ...zhFlowImport`，非空 15 → 17）；`en-US.ts` 同样加 2 个 import 与 2 行 spread（28 → 32）；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式不变。
- **上限**：2 对分片各 ≤170 非空（`flow-cull` 59 / `flow-import` 71 非空；R3 350 上限不放宽）；不动 `flow-projects`（161 非空，已近上限）。
- **范围**：非测试源码 324 → **328**（+4 分片文件；测试文件数不变）。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`
- **THEN** `Object.keys(zhCN).length === 1416`、`Object.keys(enUS).length === 1416`，key 集合一致；`zhCN['flow.cull.title'] === '挑片台'`、`enUS['flow.cull.title'] === 'Cull'`；`zhCN['flow.import.dialogTitle'] === '导入照片'`、`enUS['flow.import.dialogTitle'] === 'Import photos'`
- **WHEN** `npm run check:architecture` / `npm run build`
- **THEN** 入口与 4 个新分片均 ≤170 非空，非测试源码 328，快照 29 不变，`.ts` 后缀分片导入在 electron-vite 的 bundle 中可解析

### Requirement: 字典第八批 key（挑片台 + 导入 124 key）

- 全量以 proposal §3.1 两张表为准：`flow.cull.*` 56（`badge.*` 4 / `report.*` 4 / `progress.*` 2 / `flag.*` 3 / `compare.*` 9 / `reportCard.*` 4 / `notify.*` 7 + 单键 `emptyText` / `flagActionTitle` / `loading` / `cancel` / `backToLibrary` / `title` / `startAnalyze` / `exitTitle` / `exit` / `ratingLabel` / `starTitle` / `compareTitle` / `compareDisabledTitle` / `compare` / `reanalyzing` / `reanalyze` / `experimentalTitle` / `experimental` / `dismissTitle` / `dismiss` / `noPhotos` / `notInGroup`）；`flow.import.*` 68（`status.*` 13 / `progress.*` 3 / `stat.*` 5 / `summary.*` 6 / `resume.*` 8 / `notify.*` 18 + 单键 `dialogTitle` / `close` / `desc` / `recursiveLabel` / `recursiveHint` / `skipDuplicatesLabel` / `skipDuplicatesHint` / `optionsRemembered` / `archiveNote` / `cancel` / `pickFiles` / `pickFolder`）。
- 硬性口径：zh 值 = 迁移前源码字面量逐字（含 `…` `：` `「」` `·` `——` `（` `）` `←/→` `★`）；占位符 zh / en 同集合；en 无 CJK、无撇号、无中文标点；计数名词 `(s)` 写法（`photo(s)` / `group(s)` / `file(s)` / `folder(s)` / `star(s)`）。
- 四处特殊口径：① `flow.cull.badge.similarGroup` / `burstGroup` 为两条完整模板 `相似组 · 共 {count} 张` / `连拍组 · 共 {count} 张`（旧三元模板拆分，调用方按 `group.kind` 选 key）；② `flow.cull.flagActionTitle` zh `{label}（{hint}）` / en `{label} ({hint})`；③ `flow.cull.progress.analyzingCount` zh `正在分析… {done}/{total}`；`flow.import.notify.syncDone` zh `刷新完成 · {parts}{roots}`（`parts` 7 段 `' · '` 连接、`roots` 拼 ` · ` 前缀）；④ `flow.import.summary.switchedFolder` zh ` · 已切换到导入的文件夹` / en ` · Switched to the imported folder`（以 ` · ` 开头，不得 trim）。
- 复用（同值不同 key 不合并）：`flow.cull.cancel`（CullWorkspace ×2 + CullReportCard）；`flow.cull.reanalyze`（CullWorkspace ×2 + CullReportCard）；`flow.cull.badge.keep`（`suggestionBadges` + CullCompare 推荐角标）；`flow.cull.flag.keep` / `flag.reject`（workspace 动作条 + 底栏 + CullCompare）；`flow.import.close`（ImportDialog 关闭 aria + ImportStatusCard 关闭 title）；与 `dialog.cancel` / `common.close` 同值并存。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'flow.cull.report.headline', { total: 24 })` / `translate('en-US', 'flow.cull.report.headline', { total: 24 })`
- **THEN** `这 24 张里：` / `Out of 24:`
- **WHEN** `translate('zh-CN', 'flow.cull.badge.similarGroup', { count: 5 })` / `translate('en-US', 'flow.cull.badge.similarGroup', { count: 5 })`
- **THEN** `相似组 · 共 5 张` / `Similar · 5 photo(s)`
- **WHEN** `translate('zh-CN', 'flow.cull.flagActionTitle', { label: '保留', hint: 'P' })` / `translate('en-US', 'flow.import.status.fileCount', { count: 3 })`
- **THEN** `保留（P）` / `3 file(s)`
- **WHEN** `translate('zh-CN', 'flow.import.summary.switchedFolder')` / `translate('en-US', 'flow.import.summary.switchedFolder')`
- **THEN** 以 ` · ` 开头（` · 已切换到导入的文件夹` / ` · Switched to the imported folder`）

### Requirement: 挑片台 view 纯函数 `locale` 默认参数与 `CULL_EMPTY_TEXT` 删除（`features/cull/cullView.ts`）

- 去导出常量 `CULL_EMPTY_TEXT`（全仓 0 引用，`CullWorkspace` 改 `t('flow.cull.emptyText')`）；加 `import { translate, type Locale } from '@shared/i18n'` 与 `import { getLocale } from '../../lib/i18n'`；非空 ≤85。
- `suggestionBadges(item, groups, experimental, locale: Locale = getLocale())`：`blur` → `flow.cull.badge.blur`；`suggested && keepItemId === item.id` → `flow.cull.badge.keep`；其余 → `group.kind === 'similar' ? 'flow.cull.badge.similarGroup' : 'flow.cull.badge.burstGroup'` 传 `{ count: group.memberIds.length }`；`Set` 去重不变。
- `reportHeadline(total, locale = getLocale())` → `flow.cull.report.headline` `{ total }`；`reportItems(report, experimental, locale = getLocale())` → `report.similar` / `report.keep` /（experimental）`report.blur` / `report.burst`（`{ count: … }`，顺序与条件不变）；`progressLabel(progress, locale = getLocale())` → 空 / `total <= 0` → `progress.analyzing`，否则 `progress.analyzingCount` `{ done, total }`。
- `navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变；`cullView.test.ts` 既有 5 用例 0 改动 + 1 英文用例（无中文行，中文行 20 持平）。

#### Scenario: 默认 zh 0 diff，显式 en 全英文

- **WHEN** `suggestionBadges(item(1, [{ kind: 'similar', groupId: 1, suggested: true }]), groups, true)`（不传 `locale`，当前 zh-CN）
- **THEN** `['建议保留']`；`reportHeadline(500)` → `这 500 张里：`；`progressLabel({ phase: 'quality', done: 120, total: 500 })` → `正在分析… 120/500`
- **WHEN** `reportHeadline(24, 'en-US')` / `reportItems(report, true, 'en-US')` / `progressLabel({ phase: 'quality', done: 12, total: 24 }, 'en-US')`
- **THEN** `Out of 24:` / `['Similar: 1 group(s)', 'Suggested keeps: 2', 'Likely blurry: 1', 'Burst: 1 group(s)']` / `Analyzing… 12/24`

### Requirement: 挑片台 / 导入 hooks 与组件迁移（6 文件 + 3 组件 + hook）

- **挑片台组件**：`CullWorkspace`（≤365）`FLAG_ACTIONS` 改 `labelKey: MessageKey`（`flow.cull.flag.{keep,reject,clear}`）+ `flagActionTitle` 模板，22 处 `t()`（含 `emptyText` / `cancel` ×2 / `backToLibrary` ×2 / `title` ×2 / `reanalyze` ×2 / `starTitle` `{ value }` 等），`progressLabel(cull.progress, locale)` / `suggestionBadges(current, groups, cull.experimental, locale)`；`CullCompare`（≤160）9 个 `compare.*` key + 复用 `badge.keep` / `flag.*` + `suggestionBadges(item, [group], experimental, locale)`；`CullReportCard`（≤72）4 个 `reportCard.*` key（`closeTitle` 同给 `title` 与 `aria-label`）+ 复用 `cancel` / `reanalyze` + `progressLabel` / `reportHeadline` / `reportItems` 传 `locale`。
- **挑片台 hooks**：`useCull`（≤262）内 `const { t } = useI18n()`，7 条 `notifyRef.current(...)` → `flow.cull.notify.*`（`{ message: explainError(error) }` / `{ count: others.length }`），`analyze` / `dismiss` / `setRating` / `setFlag` / `adoptGroup` 依赖补 `t`；`useCullKeys`（≤92）用 `translate(getLocale(), 'flow.cull.notInGroup')`（事件发生时取当前 locale，`useEffect(..., [])` 与 `latest` ref 结构不变，不加 `useI18n`）。
- **导入**：`useImport`（≤262）内 `const { t } = useI18n()`（`./useI18n`），18 个 `flow.import.notify.*` key（`retryDone` / `retryDonePartial` 按 `result.failed` 二选一；`syncLibrary` 的 `parts` 7 段 + `notes` 2 条 + `roots` 拼接 + `syncDone` `{ parts, roots }`），`startImport` / `discardPendingImport` / `retryFailedImports` / `syncLibrary` 依赖补 `t`；`ImportDialog`（≤150）12 个 `flow.import.*` key；`ImportStatusCard`（≤200）30 个新 key + 复用 `flow.import.close`（运行中 title 5 分支 / 进度 label 3 分支 / 统计 / 暂停继续 / 总结 title 4 分支 + 4 `Stat` / 扫描行 / 错误块）；`ResumeImportCard`（≤60）8 个 `resume.*` key（`multiPaths` `{ name, count }` / `progress` `{ done, total }`）。三者均 `const { t } = useI18n()`（`../hooks/useI18n`）；`App.tsx` 0 diff。

#### Scenario: 中文默认态挑片台 / 导入一字不变

- **WHEN** 中文默认态进入挑片台（未分析 / 已分析 / 对比视图）与打开导入弹窗
- **THEN** `挑片台` / `导入照片并开始分析后，这里会出现挑片建议` / `开始分析` / `回到图库` / `正在读取挑片数据…` / `退出挑片台（Esc）` / `保留` `淘汰` `清除` / `星级` / `对比` / `重新分析` / `实验` / `忽略建议` / `没有照片` / `相似组对比` / `连拍组对比` / `共 4 张` / `返回单张` / `建议保留` / `未评级` / `选这张` / `采纳推荐` / `←/→ 选高亮 · Enter 采纳 · Space / Esc 返回单张` / `关闭后不显示疑似模糊计数与角标` / `进入挑片台` / `关闭报告卡` 与迁移前逐字一致；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动
- **WHEN** 中文默认态查看导入进度卡 / 上次未完成卡 / 提示 toast
- **THEN** `正在扫描文件夹…` / `正在导入照片` / `导入已暂停` / `正在准备…` / `已导入` `跳过重复` `失败` / `剩余 N 个文件` / `暂停` `继续` / `取消导入` / `可以在后台继续操作` / `导入完成` / `成功导入` `找回` / `共扫描 N 个文件` / `上次导入未完成` / `继续导入` `忽略` 等与旧版逐字一致

#### Scenario: 切换 English 后挑片台 / 导入英文

- **WHEN** `--locale en` 进入挑片台空态（场景 09）
- **THEN** 标题 `Cull`、空态 `Cull suggestions will appear here after you import photos and start analysis`、按钮 `Start analysis` / `Back to library`
- **WHEN** `--locale en` 图库报告卡（场景 11）
- **THEN** `Out of 24:`、`Similar: 1 group(s) · Suggested keeps: 2 · Likely blurry: 1 · Burst: 1 group(s)`、`Experimental: likely blurry`、`Open cull`、`Re-analyze`、关闭 `aria-label`: `Close report card`
- **WHEN** `--locale en` 对比视图（场景 12）
- **THEN** `Similar group comparison`、`4 photo(s) in all`、`Back to single view`、`Suggested keep`、`Unrated`、`Pick this`、`Adopt suggestion`、`←/→ highlight · Enter adopt · Space / Esc back to single view`

### Requirement: 截图脚本选择器 / 断言本地化 + 英文基线 21 场景

- `scripts/check-screenshots.mjs`（1818 → ≤1835 非空）：3 处改 `DICT[...]` / `tpl(...)`（proposal §3.4 表）：L1354 `DICT['flow.cull.emptyText']`、L1420 `tpl('flow.cull.report.headline', { total: 24 })`、L1429 `DICT['flow.cull.reportCard.enter']`；`SCENES` 给 `09-cull-placeholder` / `11-cull-report` / `12-cull-compare` 各加 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 21 个；未迁选择器（`'图库还是空的'` / `'粘贴反馈'` / `'解析'` / `'适应窗口'` / `'下一张'` / `'关闭'` / fixture 数据等）保持原样。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json` 不重录、0 diff）。
- 英文基线：**只单场景补 3 张**（`--update --locale en --scene 09-cull-placeholder` / `11-cull-report` / `12-cull-compare`）→ `tests/visual/baseline-en/` **21 张 PNG**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 21 条（`locale: "en-US"`）；旧 18 张 PNG **0 diff**；`check:screenshots:en` 21 场景 0 差异；新增 3 张人工复核无残留中文 UI（fixture 数据除外）、无溢出。

#### Scenario: 英文全流程与 21 场景

- **WHEN** 单场景 `--update --locale en` 补 3 张后 `npm run check:screenshots:en`
- **THEN** 21 场景 0 差异；旧 18 张英文基线 PNG 0 diff；`09` 挑片台空态、`11` 报告卡、`12` 对比视图界面文案全英文；`npm run check:screenshots`（中文）26 场景 0 差异且中文基线 0 改动

---

## MODIFIED Requirements

### Requirement: 类型化字典（1292 key → 1416 key；入口 + 14 分片）

- 原：1292 key；入口 `zh-CN.ts` 15 / `en-US.ts` 28 非空 + `zh|en` 十二分片；非测试源码 324。
- 新：**1416 key**（追加 6-G2 124）；入口 17 / 32 非空 + `zh|en` 十四分片（新 2 对 `flow-cull` 56 / `flow-import` 68，均 ≤170 非空）；既有 1292 key 0 改动；`i18n.test.ts` key 数 1416；非测试源码 328。

### Requirement: `check:i18n` 基线下调（232 文件 / 3,523 行 → 222 文件 / 3,394 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 **10** 个文件 / **129** 行（`features/cull/CullWorkspace.tsx` 26、`CullCompare.tsx` 10、`cullView.ts` 10、`CullReportCard.tsx` 7、`useCull.ts` 7、`useCullKeys.ts` 1；`hooks/useImport.ts` 17、`components/ImportDialog.tsx` 12、`ImportStatusCard.tsx` 31、`ResumeImportCard.tsx` 8）；`cullView.test.ts` 中文行 20 持平；4 个新分片不进基线；以实际为准（预期精确 **222 文件 / 3,394 行**）。

### Requirement: i18n 域硬约束（追加 6-G2 条）

- **只迁挑片台 + 导入**：`features/cull/{cullView.ts,cullView.test.ts,CullWorkspace.tsx,CullCompare.tsx,CullReportCard.tsx,useCull.ts,useCullKeys.ts}`、`hooks/useImport.ts`、`components/{ImportDialog.tsx,ImportStatusCard.tsx,ResumeImportCard.tsx}`、`scripts/check-screenshots.mjs`（3 处 + 3 个 `en: true`）+ 字典入口 / 4 新分片 + 基线；6-A–6-G1 已迁文件、6-G3 / 6-G4 / 6-H 范围、`App.tsx`、`CullFilmstrip.tsx`、`cullPrefs.ts`、`shared/i18n/{index,intl}.ts`、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`architecture-baseline.json`、`scripts/check-ui-guards.mjs`、`package*.json`、`tsconfig.json`、`build*.yml` 0 diff。
- **分片第四批**：R3 350 上限不放宽；2 对新分片无 import、各 ≤170 非空；入口 `.ts` 后缀导入；既有 1292 key 逐字不动。
- **不迁**：`App.tsx`、`CullFilmstrip.tsx`、`cullPrefs.ts`、6-G3 / 6-G4 / 6-H 范围；`main/**` / `shared/*` 其余 / `preload/**`；`09` / `11` / `12` 之外的英文场景不重录。
- **快照只降不涨**：快照 29 条不上调；行数上限按 proposal §3.3（`CullWorkspace` ≤365 / `CullCompare` ≤160 / `CullReportCard` ≤72 / `cullView` ≤85 / `useCull` ≤262 / `useCullKeys` ≤92 / `useImport` ≤262 / `ImportDialog` ≤150 / `ImportStatusCard` ≤200 / `ResumeImportCard` ≤60 / `check-screenshots.mjs` ≤1835）。
- **默认参数 / 字面量映射 / 前导空格**：`cullView.ts` 4 函数默认 `locale = getLocale()`（既有调用与测试 0 diff）；`CULL_EMPTY_TEXT` 删除且 0 引用；`FLAG_ACTIONS` 改 `labelKey: MessageKey` 字面量映射（I2）；`flow.import.summary.switchedFolder` 值以 ` · ` 开头不得 trim；`flow.cull.progress.analyzingCount` 与 `flow.import.notify.syncDone` 的 `{current}` / `{parts}{roots}` 拼接口径不得丢。
- **英文基线 21 场景**；中文 26 张 PNG 与 `manifest.json` 0 diff；旧 18 张英文 PNG 0 diff；fixture 文件名等数据保持原样。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 2 对分片（`flow-cull` 56 / `flow-import` 68，无 import、≤170 非空）+ 入口 spread；`zhCN` / `enUS` 均 1416 key；既有 1292 key 0 改动；新增 124 与 proposal §3.1 两张表逐字一致（含 4 处特殊口径与前导空格）；zh / en 占位符一致；en 无 CJK / 撇号；`i18n.test.ts` 1416。
- [ ] 10 个源文件 CJK 行归零；`CULL_EMPTY_TEXT` 全仓 0 引用；`cullView.ts` 4 函数默认 locale 参数 + 纯逻辑 4 函数不变；`FLAG_ACTIONS` 改 `labelKey`；hooks 依赖补 `t`；`useCullKeys` 用 `translate(getLocale(), …)`；`App.tsx` 0 diff。
- [ ] `cullView.test.ts` 既有 5 用例 0 改动 + 1 英文用例（无新增中文行）；`npm test` 101 文件 / 737 用例。
- [ ] 截图脚本 3 处本地化 + 3 个 `en: true`（`description` / `state` 0 改动），`EN_SCENE_IDS` 21 个；中文 26 场景 0 差异且中文基线 0 改动；英文 21 场景（3 张单场景生成 + 旧 18 张 0 diff + 0 差异 + 新增 3 张人工复核）。
- [ ] `check:i18n` 基线只降（222 文件 / 3,394 行）+ `--self-test`；`check:architecture`（328 文件、快照 29 不上调、新分片 ≤170）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
