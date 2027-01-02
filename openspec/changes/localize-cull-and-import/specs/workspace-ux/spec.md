# Delta 规格 · workspace-ux（localize-cull-and-import）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-G2 · i18n 主链路第二批）。挑片台（`features/cull/*` 6 文件 61 行）与导入流程（`useImport` + `ImportDialog` / `ImportStatusCard` / `ResumeImportCard` 68 行）文案改由字典 `t()` / `translate(locale, …)` 提供（**中文视觉一字不变**）；`cullView.ts` 4 函数加 `locale` 默认参数；`CULL_EMPTY_TEXT` 删除；新增 3 个英文场景（09 / 11 / 12），英文基线 18 → **21 场景**；中文 26 场景 0 差异（不重录）。

---

## ADDED Requirements

### Requirement: 挑片台 i18n 化（批次 6-G2）

- **纯函数模块 `cullView.ts`**（66 → ≤85）：删除 `CULL_EMPTY_TEXT`（改 `flow.cull.emptyText`）；`suggestionBadges(item, groups, experimental, locale: Locale = getLocale())` / `reportHeadline(total, locale?)` / `reportItems(report, experimental, locale?)` / `progressLabel(progress, locale?)` 走 `translate(locale, 'flow.cull.*', { … })`；`navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变；既有 5 用例 0 diff。
- **`CullWorkspace.tsx`**（336 → ≤365；`const { t, locale } = useI18n()`）：`FLAG_ACTIONS` 改 `Array<{ flag; labelKey: MessageKey; hint }>`（`flow.cull.flag.{keep,reject,clear}`）；动作条 `label = t(action.labelKey)`、`key={action.labelKey}`、`title={t('flow.cull.flagActionTitle', { label, hint: action.hint })}`；加载态 `正在读取挑片数据…` / 分析中 `progressLabel(cull.progress, locale)` + `取消` + `回到图库`；空态 `挑片台` + `t('flow.cull.emptyText')` + `开始分析` + `回到图库`；header `退出挑片台（Esc）` / `退出` / `挑片台` / `星级` / `{value} 星` / 对比 `title` 两分支 / `对比` / `重新分析中` / `关闭（取消）` / `重新分析`（title + aria）/ `实验标记：疑似模糊` / `实验`；角标区 `suggestionBadges(current, groups, cull.experimental, locale)` + `推翻这张照片上的 AI 建议（重分析后仍隐藏）` + `忽略建议`；主区 `没有照片`；底栏 flag `保留` / `淘汰`。DOM / 类名 / 定时器 / 键位不变。
- **`CullCompare.tsx`**（140 → ≤160；`const { t, locale } = useI18n()`）：`相似组对比` / `连拍组对比` / `共 {count} 张` / `返回单张` / `照片已不可用` / 推荐角标复用 `flow.cull.badge.keep` / `未评级` / flag 复用 `flow.cull.flag.*` / `选这张` / `采纳推荐` / `←/→ 选高亮 · Enter 采纳 · Space / Esc 返回单张`；`suggestionBadges(item, [group], experimental, locale)`。
- **`CullReportCard.tsx`**（63 → ≤72；`const { t, locale } = useI18n()`）：`progressLabel(cull.progress, locale)` / `reportHeadline(report?.total ?? 0, locale)` / `reportItems(report, cull.experimental, locale).join(' · ')`；`关闭后不显示疑似模糊计数与角标` / `实验：疑似模糊` / `进入挑片台` / `重新分析`（复用）/ `关闭报告卡`（`title` 与 `aria-label` 同 key）；分析中 `取消`（复用）。
- **`useCull.ts`**（237 → ≤262）：hook 内 `const { t } = useI18n()`；7 条 notify（`先打开一个图库再开始分析` / `分析失败：` / `推翻建议失败：` / `评分失败：` / `标记失败：` / `已采纳建议：保留 1 张，淘汰 {count} 张` / `采纳失败：`）；`analyze` / `dismiss` / `setRating` / `setFlag` / `adoptGroup` 的 `useCallback` 依赖补 `t`；乐观更新 / 防抖 / `showCard` 逻辑不变。
- **`useCullKeys.ts`**（88 → ≤92）：`onHint('这张不在分组里')` → `onHint(translate(getLocale(), 'flow.cull.notInGroup'))`（`useEffect(..., [])` 与 `latest` ref 结构不变）。
- **未迁移（0 diff）**：`CullFilmstrip.tsx`（44）/ `cullPrefs.ts`（18）/ `App.tsx` / 6-G3 / 6-G4 / 6-H 范围。

#### Scenario: 中文默认态挑片台一字不变

- **WHEN** 中文默认态进入挑片台（空态 / 已分析单张 / 对比视图）与报告卡
- **THEN** 所有文案（`挑片台` / `导入照片并开始分析后，这里会出现挑片建议` / `开始分析` / `回到图库` / `保留` `淘汰` `清除` / `星级` / `对比` / `重新分析` / `实验` / `忽略建议` / `没有照片` / `相似组对比` / `连拍组对比` / `共 4 张` / `返回单张` / `建议保留` / `未评级` / `选这张` / `采纳推荐` / `←/→ 选高亮 · Enter 采纳 · Space / Esc 返回单张` / `这 24 张里：` / `相似 1 组` / `建议保留 2 张` / `疑似模糊 1 张` / `连拍 1 组` / `进入挑片台` / `关闭报告卡` 等）与迁移前逐字一致；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动
- **WHEN** 中文默认态 `suggestionBadges` / `reportHeadline` / `reportItems` / `progressLabel` 不传 `locale`
- **THEN** 返回中文旧文案（默认 `getLocale()`）

#### Scenario: 切换 English 后挑片台英文

- **WHEN** `--locale en` 打开挑片台空态（场景 09）
- **THEN** `Cull`、`Cull suggestions will appear here after you import photos and start analysis`、`Start analysis`、`Back to library`
- **WHEN** `--locale en` 图库报告卡（场景 11）
- **THEN** `Out of 24:`、`Similar: 1 group(s) · Suggested keeps: 2 · Likely blurry: 1 · Burst: 1 group(s)`、`Experimental: likely blurry`、`Open cull`、`Re-analyze`、关闭按钮 `aria-label`: `Close report card`
- **WHEN** `--locale en` 对比视图（场景 12）
- **THEN** `Similar group comparison`、`4 photo(s) in all`、`Back to single view`、`Suggested keep`、`Unrated`、`Pick this`、`Adopt suggestion`、`←/→ highlight · Enter adopt · Space / Esc back to single view`

### Requirement: 导入流程 i18n 化（批次 6-G2）

- **`useImport.ts`**（224 → ≤262）：hook 内 `const { t } = useI18n()`（`./useI18n`）；18 个 `flow.import.notify.*` key：`导入失败：{message}` / `已忽略上次未完成的导入` / `没有待重试的异常文件` / `重试完成：修好 {recovered} 张` 与 `重试完成：修好 {recovered} 张，仍失败 {failed} 张`（按 `result.failed` 二选一）/ `重试失败：{message}` / `正在导入，等当前任务结束再刷新` / 刷新 parts 7 段（`扫描` `新增` `丢失` `恢复` `接回` `刷新` `失败` + `{count}`）/ `{count} 个源目录所在磁盘未连接，插回后会自动恢复` / `{count} 个源目录已不在原位，可用「重新定位」接回` / `刷新完成 · {parts}{roots}` / `刷新失败：{message}`；`startImport` / `discardPendingImport` / `retryFailedImports` / `syncLibrary` 依赖补 `t`；状态机 / 返回值不变。
- **`ImportDialog.tsx`**（136 → ≤150；`const { t } = useI18n()`）：`导入照片`（`#import-title`）、关闭按钮 `aria-label` `关闭`、说明 `选一个文件夹，拾帧会扫描并导入里面的照片。`、`包含子文件夹` + `递归扫描所有层级，不用一张张挑`、`跳过重复照片` + `按文件内容比对，已经收过的同一张照片不会重复导入`、`这些选项会自动记住，下次导入沿用上次的设置。`、`按原文件夹归档；坏掉的文件会单独标记，不影响其它照片。`、`取消` / `选择照片` / `选择文件夹`；`Toggle` 仍收已译 `label` / `hint`；`useModalFocus` / Esc 不变。
- **`ImportStatusCard.tsx`**（164 → ≤200；`const { t } = useI18n()`）：运行中 title 5 分支（`导入已暂停` / `正在恢复备份` / `正在刷新图库` / `正在扫描文件夹…` / `正在导入照片`）、计数 `{count} 个文件`、Progress label 3 分支（`恢复备份进度` / `刷新图库进度` / `导入进度`）、`已导入` / `跳过重复` / `失败`、`正在准备…`（2 处）、`剩余 {count} 个文件`、`继续` / `暂停` / `取消导入` / `可以在后台继续操作`；总结 title 4 分支（`导入已取消` / `刷新完成` / `恢复完成` / `导入完成`）+ 关闭 title `关闭`、4 个 Stat（`成功导入` / `跳过重复` / `失败` / `找回`）、`共扫描 {count} 个文件` + ` · 已切换到导入的文件夹`（条件追加）、错误块（`以下文件无法读取，已标记为异常` / `还有 {count} 个未列出` / `重试这 {count} 张` / `查看这 {count} 张`）；DOM / 结构 / `data-*` 不变。
- **`ResumeImportCard.tsx`**（48 → ≤60；`const { t } = useI18n()`）：`{name} 等 {count} 个位置`（多路径）/ `上次导入未完成` / `忽略这次未完成的导入`（title）/ `上次进度 {done}/{total}` / `上次还在扫描阶段` / `继续导入` / `忽略` / `继续时会跳过已经导入的照片，只处理剩下的文件。`；`folderName(...)` 不变。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `PickDelivery` / `PickImportDialog` / `PickExportDialog` / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode` 自身 notify（6-G3）；`Gallery` / `DetailPanel` 等（6-G4）；`src/main/**`。

#### Scenario: 中文默认态导入界面一字不变

- **WHEN** 中文默认态打开导入弹窗、查看导入进度卡 / 结果卡 / 上次未完成卡
- **THEN** 全部文案（`导入照片` / `选一个文件夹，拾帧会扫描并导入里面的照片。` / `包含子文件夹` / `跳过重复照片` / `选择照片` / `选择文件夹` / `正在导入照片` / `已导入` `跳过重复` `失败` / `正在准备…` / `剩余 N 个文件` / `暂停` `继续` / `取消导入` / `可以在后台继续操作` / `导入完成` / `成功导入` `找回` / `共扫描 N 个文件` / `以下文件无法读取，已标记为异常` / `上次导入未完成` / `继续导入` `忽略` / `继续时会跳过已经导入的照片，只处理剩下的文件。` 等）与迁移前逐字一致；toast 文案（`导入失败：…` / `已忽略上次未完成的导入` / `重试完成：修好 N 张…` / `刷新完成 · 扫描 … ` 等）逐字一致
- **WHEN** 中文默认态触发 `syncLibrary`（刷新图库）
- **THEN** toast 形如 `刷新完成 · 扫描 24 · 新增 0 · 丢失 0 · 恢复 0 · 刷新 24`（`接回` / `失败` 仅在 >0 时出现；`offlineRoots` / `missingRoots` 非空时以 ` · ` 追加）

#### Scenario: 切换 English 后导入界面英文

- **WHEN** `--locale en` 打开导入弹窗
- **THEN** 标题 `Import photos`、关闭 `aria-label`: `Close`、说明 `Choose a folder and Framepick scans it and imports the photos inside.`、`Include subfolders` / `Scans every level recursively; no need to pick photo by photo`、`Skip duplicate photos` / `Compares file contents, so photos already in the library are not imported again`、`These options are remembered and reused on the next import.`、`Photos are grouped by their original folder; broken files are flagged separately and do not affect the others.`、`Cancel` / `Choose photos` / `Choose folder`
- **WHEN** `--locale en` 导入进度卡 / 结果卡 / 上次未完成卡
- **THEN** `Importing photos` / `Scanning folder…` / `Import paused` / `Restoring backup` / `Refreshing library`、`3 file(s)`、`Import progress` / `Library refresh progress` / `Restore progress`、`Imported` `Duplicates skipped` `Failed`、`Preparing…`、`12 file(s) left`、`Resume` / `Pause` / `Cancel import` / `You can keep working in the background`、`Import complete` / `Import cancelled` / `Refresh complete` / `Restore complete`、`Imported` / `Relinked`、`Scanned 24 file(s) in all`、`Last import was not finished` / `Resume import` / `Ignore`

### Requirement: 截图场景 09 / 11 / 12 加入英文基线（6-G2）

- `scripts/check-screenshots.mjs`：`SCENES` 的 `09-cull-placeholder` / `11-cull-report` / `12-cull-compare` 各加 `en: true`（`description` / `state` 0 改动）；3 处中文选择器 / 断言改 `DICT[...]` / `tpl(...)`（proposal §3.4 表：`flow.cull.emptyText`、`tpl('flow.cull.report.headline', { total: 24 })`、`flow.cull.reportCard.enter`）；不迁选择器保持原样（`'图库还是空的'` / `'粘贴反馈'` / `'解析'` / `'适应窗口'` / `'下一张'` / `'关闭'` / fixture 数据等）。
- 英文基线：**只单场景补 3 张**（不重录旧 18 张）→ `tests/visual/baseline-en/` **21 张 PNG**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 21 条（`locale: "en-US"`）；旧 18 张 PNG 0 diff。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json`；不重录）。
- 人工复核新增 3 张：无残留中文 UI（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；英文撑破优先微调 en 译文（zh 不动）。

### Requirement: 挑片台 / 导入 i18n 迁移 UI 约束（硬约束 35）

35. 挑片台 / 导入 i18n 迁移（批次 6-G2）：只换文案来源（`t()` / `translate(locale, …)`）不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；行数上限 `cullView.ts` ≤85 / `CullWorkspace.tsx` ≤365 / `CullCompare.tsx` ≤160 / `CullReportCard.tsx` ≤72 / `useCull.ts` ≤262 / `useCullKeys.ts` ≤92 / `cullView.test.ts` ≤120 / `useImport.ts` ≤262 / `ImportDialog.tsx` ≤150 / `ImportStatusCard.tsx` ≤200 / `ResumeImportCard.tsx` ≤60 / `check-screenshots.mjs` ≤1835 / 新分片 `zh|en/flow-cull.ts` ≤70 / `flow-import.ts` ≤85 / `zh-CN.ts` 17 / `en-US.ts` 32；`CULL_EMPTY_TEXT` 已删除且 0 引用；`cullView.ts` 4 函数 `locale: Locale = getLocale()` 默认参数 + 纯逻辑 4 函数不变；`CullWorkspace` 的 `FLAG_ACTIONS` 改 `labelKey: MessageKey` 字面量映射；`useCull` / `useImport` 用 `useI18n()` 且相关 `useCallback` 依赖补 `t`；`useCullKeys` 用 `translate(getLocale(), 'flow.cull.notInGroup')`；`flow.import.summary.switchedFolder` 以 ` · ` 开头不得 trim；`flow.cull.progress.analyzingCount` 与 `flow.import.notify.syncDone` 的 `{current}`-style / `{parts}{roots}` 拼接口径保留；`App.tsx` / `CullFilmstrip` / `cullPrefs` / 未迁 6-G3 / 6-G4 / 6-H 文件 0 diff；中文 26 张 PNG + `manifest.json` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26，21 场景；旧 18 张 0 diff）；`check:i18n` 基线只降（222 文件 / 3,394 行）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 26 场景 / 英文 21 场景）

- 中文基线：`tests/visual/baseline/` **26 场景**，本 change **0 改动**（不重录、0 差异；`13-pick-export-pdf` 允许既有日期差异）。
- 英文基线：`tests/visual/baseline-en/` **21 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 21 条（`locale: "en-US"`）；本篇新增 `09-cull-placeholder.png` / `11-cull-report.png` / `12-cull-compare.png`，旧 18 张 PNG 0 diff。
- 脚本跨语言定位：3 处挑片台选择器 / 断言改 `DICT[...]` / `tpl(...)`；`图库还是空的`（02）、`粘贴反馈` / `解析`（16）、灯箱 / 详情面板（04）、`13` / `16` 场景等待文本仍为中文（对应界面为 6-G3 / 6-G4 范围）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `features/cull/*`（6 文件）+ `hooks/useImport` + 3 个导入组件全部 `t()` / `translate(locale, …)`；`CULL_EMPTY_TEXT` 全仓 0 引用；`CullWorkspace` `FLAG_ACTIONS` 改 `labelKey`；`useCull` / `useImport` 依赖补 `t`；`useCullKeys` 用 `translate(getLocale(), …)`；`App.tsx` 0 diff。
- [ ] `cullView.test.ts` 既有 5 用例 0 改动 + 1 英文用例；`npm test` 101 文件 / 737 用例。
- [ ] 中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动；英文 21 场景（3 张单场景新增 + 旧 18 张 0 diff + `check:screenshots:en` 0 差异）；新增 3 张人工复核无残留中文 UI（fixture 数据除外）/ 无溢出。
- [ ] `typecheck` / `test`（101 文件 / 737 用例）/ 守卫 / `check:i18n`（1416 key、基线 222 文件 / 3,394 行）/ `check:architecture`（328 非测试文件、快照 29 不上调）/ `build` 全绿。
