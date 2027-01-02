# Delta 规格 · i18n（localize-pick-and-export）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-G3 · i18n 主链路第三批）。字典 1416 → **1636 key**（新增 220：`flow-pick` 分片 132 + `flow-export` 分片 88），**新增 2 对纯数据分片** `zh|en/flow-pick.ts`・`zh|en/flow-export.ts`（各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；选片交付主链路 6 文件（216 中文行）CJK 行归零，`PickDelivery.tsx` 的 `daysAgo` / `listTimestamp` 加 `locale: Locale = getLocale()` 默认参数、`STATE_LABEL` → `STATE_LABEL_KEY`，`PickImportDialog.tsx` 删除 `SAMPLE` 常量，两导出弹窗水印位置改 `POSITION_LABEL_KEY` 字面量映射（不读 `shared/pick.ts` 的 `.label`）；截图脚本 5 个替换点本地化 + 英文基线 21 → **23 场景**；`check:i18n` 基线 222 文件 / 3,394 行 → **216 文件 / 3,178 行**。

---

## ADDED Requirements

### Requirement: 字典分片第五批（`flow-pick` / `flow-export` 两对纯数据分片）

- **结构**：`src/shared/i18n/zh/{flow-pick,flow-export}.ts`（`export const zhFlowPick / zhFlowExport = { … } as const`，132 / 88 key，按 proposal §3.1 六张表顺序：`flow-pick` = `flow.pick.*` 74 → `flow.pickimport.*` 28 → `flow.draft.*` 23 → `flow.deliver.*` 7；`flow-export` = `flow.pickexport.*` 33 → `flow.finals.*` 55）与 `en/{flow-pick,flow-export}.ts`（`enFlowPick` / `enFlowExport`，普通对象字面量，键序一一对应）；分片文件**无任何 import、无运行时代码**；既有 1416 key 与 14 对旧分片 0 改动。
- **入口**：`zh-CN.ts` 新增 2 个 `.ts` 后缀 import 并在 `zhCN` 行尾 spread（`...zhFlowPick, ...zhFlowExport`，非空 17 → 19）；`en-US.ts` 同样加 2 个 import 与 2 行 spread（`...enFlowPick,` / `...enFlowExport`，非空 32 → 36）；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式不变。
- **上限**：2 对分片各 ≤170 非空（`flow-pick` 135 / `flow-export` 91 非空；R3 350 上限不放宽）；不动 `flow-projects`（161 非空，已近上限）。
- **范围**：非测试源码 328 → **332**（+4 分片文件；测试文件数不变）。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`
- **THEN** `Object.keys(zhCN).length === 1636`、`Object.keys(enUS).length === 1636`，key 集合一致；`zhCN['flow.pick.title'] === '选片交付'`、`enUS['flow.pick.title'] === 'Client delivery'`；`zhCN['flow.finals.title'] === '导出成品'`、`enUS['flow.finals.title'] === 'Export finals'`
- **WHEN** `npm run check:architecture` / `npm run build`
- **THEN** 入口与 4 个新分片均 ≤170 非空，非测试源码 332，快照 29 不变，`.ts` 后缀分片导入在 electron-vite 的 bundle 中可解析

### Requirement: 字典第九批 key（选片交付主链路 220 key）

- 全量以 proposal §3.1 六张表为准：`flow.pick.*` 74（`state.*` 3 / `time.*` 3 / `action.*` 4 / `group.*` 3 / `stat.*` 4 / `rowStat.*` 2 / `meta.*` 3 / `step.*` 3 + 单键 49）；`flow.pickimport.*` 28；`flow.draft.*` 23；`flow.deliver.*` 7；`flow.pickexport.*` 33（含水印位置 5）；`flow.finals.*` 55（含 `edge.*` 5 + 水印位置 5）。
- 硬性口径：zh 值 = 迁移前源码字面量逐字（含 `…` `：` `？` `「」` `·` `；` `（` `）` `✓` `×`）；占位符 zh / en 同集合（18 个：`{count}` `{date}` `{days}` `{ext}` `{failed}` `{fix}` `{folder}` `{keep}` `{keepRetouched}` `{list}` `{name}` `{note}` `{parts}` `{prefix}` `{text}` `{title}` `{token}` `{total}`）；en 无 CJK、无撇号、无中文标点；计数名词 `(s)` 写法（`day(s)` / `photo(s)` / `pick list(s)` / `time(s)` / `original(s)` / `number(s)`）。
- **七处特殊口径**：① `flow.pick.emptyBody` zh 在 `。` 与 `回` 之间含 1 个 ASCII 空格（原 JSX 折行合并）；② `flow.pick.meta.replyNone` zh `回传 还没收到` / en `Reply not received yet`；③ `flow.pickimport.fixQueueNote` zh `反查 {keepRetouched}` 含 1 空格（原 JSX `{' '}`）；④ `flow.pick.clientNoteLabel` en `Client note: ` 尾随 1 个空格（zh `对方备注：` 无）；⑤ `flow.finals.footerRename` / `footerSkip` zh 无前导空格、en 以 1 个空格开头，`footerKeepMeta` / `footerStripMeta` zh / en 均以 1 个空格开头；⑥ 前导 ` · ` 值：`flow.pick.meta.replyTimes` / `flow.pickimport.repliedSuffix` / `flow.pickexport.styleLogo` / `flow.deliver.part{Unmatched,ReplyTimes,Paired,FixQueue}`（zh / en 均以 ` · ` 开头不得 trim）；⑦ `flow.pickimport.sample` 为带 `\n` 转义的单行字符串字面量（zh 原样复刻原 `SAMPLE` 模板全文，en 为英文选片册口径示例）。
- 复用（同值不同 key 不合并）：`flow.pick.stat.keep`（列表行 + 详情统计）、`flow.pick.time.updated` / `time.reply`（`listTimestamp` + 详情行）、`flow.pick.photoCount`（列表行 + 详情 + 流程线）、`flow.pick.exportFinals`（步骤标题 + 按钮）、`flow.pick.loading`（header + 侧栏）、`flow.finals.preparing`（两处）；与既有 `dialog.cancel` / `common.close` / `flow.projects.*` / `flow.pickbook.*` 同值并存。
- 字面量 key 映射（I2）：`STATE_LABEL_KEY`（`flow.pick.state.{draft,sent,done}`）；`POSITION_LABEL_KEY`（`flow.pickexport.pos*` / `flow.finals.pos*` 各 5 个字面量）；`EDGES` 改 `labelKey: MessageKey`（`flow.finals.edge.{origin,2560,2048,1600,1200}`）；mode / naming / collision 选项 `labelKey: MessageKey`（`modeCopy` / `namingOriginal` / `namingPrefix` / `collisionRename` / `collisionSkip`；JPEG / PNG / WebP 技术名不建 key）；`daysAgo` / `listTimestamp` 用 `translate(locale, 'flow.pick.*', …)` 字面量。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'flow.pick.emptyBody')` / `translate('en-US', 'flow.pick.emptyBody')`
- **THEN** zh 含 `。 回传`（1 个 ASCII 空格），en 无 CJK / 无撇号
- **WHEN** `translate('zh-CN', 'flow.pickimport.fixQueueNote', { total: 1, fix: 1, keepRetouched: 0 })` / `translate('en-US', 'flow.pickimport.fixQueueNote', { total: 1, fix: 1, keepRetouched: 0 })`
- **THEN** `补修队列 1 张原片（要修 1 · 成片加选反查 0）` / `Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)`
- **WHEN** `translate('zh-CN', 'flow.pick.meta.replyNone')` / `translate('en-US', 'flow.pick.meta.replyNone')` / `translate('zh-CN', 'flow.deliver.partUnmatched', { count: 2 })`
- **THEN** `回传 还没收到` / `Reply not received yet` / ` · 2 个编号对不上`（前导 ` · `）
- **WHEN** `translate('en-US', 'flow.pick.clientNoteLabel')` / `translate('en-US', 'flow.deliver.exportFailed', { count: 1 })` / `translate('en-US', 'flow.finals.footerRename')`
- **THEN** 分别以 1 个尾随 / 前导 / 前导空格为边界（`Client note: ` / ` (1 failed)` / ` Same names get -2 and -3 appended automatically.`）

### Requirement: 选片交付主链路组件与纯函数迁移（6 文件）

- **`PickDelivery.tsx`**（600 → ≤600）：`STATE_LABEL` → `STATE_LABEL_KEY: Record<SessionState, MessageKey>`；`daysAgo(timestamp, locale: Locale = getLocale())` 与 `listTimestamp(session, locale: Locale = getLocale())` 走 `translate(locale, 'flow.pick.*', { … })`；`ActionBadge` 与主组件各自 `useI18n()`（主组件 `const { t, locale } = useI18n()`）；`groups` 改 `labelKey` + `hint: t('flow.pick.group.*')`（依赖 `[sessions, t]`）；`window.api.confirm(t('flow.pick.confirmDeleteTitle'), t('flow.pick.confirmDeleteBody'))`；74 key 全量替换（含 L310 / L334–335 / L361 / L364–368 / L504 的拼接口径）；lucide import 压缩抵消行数。
- **`PickImportDialog.tsx`**（243 → ≤245）：删除 `SAMPLE`；`const { t } = useI18n()`；28 key 全量替换（`placeholder={t('flow.pickimport.sample')}`；说明段按 `session.receivedAt` 二选一 `sessionInfo` / `sessionInfoNoReply`；`fixQueueNote` 传 `{ total, fix, keepRetouched }`；`unmatched` 传 `{ count, list }`）。
- **`PickExportDialog.tsx`**（391 → ≤394）：`import type { MessageKey } from '@shared/i18n'`；`POSITION_LABEL_KEY`（5 个字面量）；`positionLabel = t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`；option 文本 `{t(POSITION_LABEL_KEY[item.id])}`；33 key 全量替换；既有 6 处 `flow.pickbook.*` 不动。
- **`FinalsExportDialog.tsx`**（440 → ≤440）：压缩 `@shared/types` type import 抵消新增行；`EDGES` / naming / collision / mode（copy）改 `labelKey`；`POSITION_LABEL_KEY`（`flow.finals.pos*`）；`extHint` 末段 `t('flow.finals.extOriginal')`；`prefixExample` 传 `{ prefix, ext }`；footer 5 key 按 §3.1 口径拼接；55 key 全量替换。
- **`DraftPhotoPicker.tsx`**（360 → ≤360）：合并 react import + 压 JSDoc 抵消；`const { t } = useI18n()`；`setError(t('flow.draft.keepOne'))`；23 key 全量替换；`SearchInput` 收已译 `ariaLabel` / `placeholder`；拖拽逻辑不变。
- **`DeliverMode.tsx`**（202 → ≤225）：已有 `useI18n()`；`onApplied` → `t('flow.deliver.applied', { count: result.keep + result.fix, fix: result.fix, parts: [4 条件片段].join('') })`；`onExported` → `t('flow.deliver.exported', { count, folder: folderName(result.dir), failed: result.failed.length ? t('flow.deliver.exportFailed', { count }) : '' })`；`pickExportNotice(result)` 与 6 处 `flow.projects.*` 不动；`App.tsx` 0 diff。

#### Scenario: 中文默认态选片交付 / 导出 / 回传一字不变

- **WHEN** 中文默认态进入「选片交付」查看选片单列表 / 详情 / 流程线 / 删除确认 / 编辑表单 / 统计行
- **THEN** 全部文案（`待交付` `已发出` `已完成` / `返回图库` / `选片交付` / `共 N 单` / `去图库选片` / `未填称呼` / `短码 …` / `✓ 要 N` `修 N` `待 N` / `回传 …` `发出 …` `更新 …` / `导出 …` ` · 回传 …` ` · 已回传 N 次` / `这批照片` `浏览页` `发出` `回传` `导出成品` / `发出后才能收反馈` `要 N · 要修 N` `等对方回传` / `更新反馈` `粘贴反馈` / `水印：…` `对方备注：` / `对方还没回传。收到文字后点「粘贴反馈」，粘进来就会自动按编号打标。` / 空态两句含中间 1 个空格 等）与迁移前逐字一致；`daysAgo` / `listTimestamp` 不传 `locale` 时返回旧中文
- **WHEN** 中文默认态打开回传导入 / 浏览页导出 / 成品导出 / 草稿照片管理弹窗与交付模式 toast
- **THEN** 全部文案与迁移前逐字一致（含 `SAMPLE` 示例全文、`补修队列 …（要修 … · 成片加选反查 …）`、`导出到所选文件夹；同名会自动加 -2、-3。 重新编码时保留 EXIF/GPS。`、toast `浏览页已选 4 张（要修 1 张） · 2 个编号对不上 · 第 2 次回传 · 同时挂到原片与成片 3 张 · 补修队列 1 张` / `已导出 2 张到 <目录>（1 张失败）`）；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动

#### Scenario: 切换 English 后选片交付 / 导出英文

- **WHEN** `--locale en` 打开导出弹窗（场景 13）
- **THEN** `Create pickbook PDF`、`2 photo(s) selected`、`Title (shown when the client opens it)`、`Long edge`、`800 · Smaller` / `1200 · Default` / `1600 · Sharper`、`Watermark (baked into pixels; cannot be removed)`、`Watermark style`、`Bottom right · 85%`、`Do not close the window while exporting`、`Cancel`
- **WHEN** `--locale en` 选片交付 + 回传解析预览（场景 16）
- **THEN** 背景 `Client delivery` / `Back to library` / `Pick from library` / `Paste reply` / `Reply` / `Export finals` 等；弹窗 `Import pickbook reply`、`Which pick list`、`Parse`、`✓ Keep: 3`、`Retouch: 1`、`Reject: 1`、`Also linked to original and retouched: 3 extra`、`Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)`、`Cancel`、`Confirm import`

### Requirement: 截图脚本选择器 / 断言本地化 + 英文基线 23 场景

- `scripts/check-screenshots.mjs`（1821 → ≤1830 非空）：5 个替换点改 `DICT[...]` / `tpl(...)`（proposal §3.4 表）：L941 `DICT['flow.pickexport.cancel']`；L1657 / L1661 `DICT['flow.pick.pasteReply']`；L1677 `DICT['flow.pickimport.parse']`；L1684 五个 `tpl('flow.pickimport.{keepCount,fixCount,rejectCount,pairedNote,fixQueueNote}', …)` 断言；`SCENES` 给 `13-pick-export-pdf` / `16-reply-preview` 各加 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 23 个；未迁选择器（`'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` / 16 场景输入文本 `'要：1、3-4；要修：5；不要：6'` / fixture 数据等）保持原样。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json` 不重录、0 diff）。
- 英文基线：**只单场景补 2 张**（`--update --locale en --scene 13-pick-export-pdf` / `16-reply-preview`）→ `tests/visual/baseline-en/` **23 张 PNG**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 23 条（`locale: "en-US"`）；旧 21 张 PNG **0 diff**；`check:screenshots:en` 23 场景 0 差异；新增 2 张人工复核无残留中文 UI（fixture 数据除外）、无溢出。

#### Scenario: 英文全流程与 23 场景

- **WHEN** 单场景 `--update --locale en` 补 2 张后 `npm run check:screenshots:en`
- **THEN** 23 场景 0 差异；旧 21 张英文基线 PNG 0 diff；`13` 浏览页导出弹窗、`16` 选片交付 + 回传解析预览界面文案全英文；`npm run check:screenshots`（中文）26 场景 0 差异且中文基线 0 改动

---

## MODIFIED Requirements

### Requirement: 类型化字典（1416 key → 1636 key；入口 + 16 分片）

- 原：1416 key；入口 `zh-CN.ts` 17 / `en-US.ts` 32 非空 + `zh|en` 十四分片；非测试源码 328。
- 新：**1636 key**（追加 6-G3 220）；入口 19 / 36 非空 + `zh|en` 十六分片（新 2 对 `flow-pick` 132 / `flow-export` 88，均 ≤170 非空）；既有 1416 key 0 改动；`i18n.test.ts` key 数 1636；非测试源码 332。

### Requirement: `check:i18n` 基线下调（222 文件 / 3,394 行 → 216 文件 / 3,178 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 **6** 个文件 / **216** 行（`components/PickDelivery.tsx` 79、`PickImportDialog.tsx` 34、`PickExportDialog.tsx` 28、`FinalsExportDialog.tsx` 47、`DraftPhotoPicker.tsx` 21、`features/shell/DeliverMode.tsx` 7）；4 个新分片不进基线；以实际为准（预期精确 **216 文件 / 3,178 行**）。

### Requirement: i18n 域硬约束（追加 6-G3 条）

- **只迁选片交付主链路**：`components/{PickDelivery.tsx,PickImportDialog.tsx,PickExportDialog.tsx,FinalsExportDialog.tsx,DraftPhotoPicker.tsx}`、`features/shell/DeliverMode.tsx`、`scripts/check-screenshots.mjs`（5 个替换点 + 2 个 `en: true`）+ 字典入口 / 4 新分片 + 基线；6-A–6-G2 已迁文件、6-G4 / 6-H 范围、`App.tsx`、`src/shared/pick.ts`、`shared/i18n/{index,intl}.ts`、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`architecture-baseline.json`、`scripts/check-ui-guards.mjs`、`package*.json`、`tsconfig.json`、`build*.yml` 0 diff。
- **分片第五批**：R3 350 上限不放宽；2 对新分片无 import、各 ≤170 非空；入口 `.ts` 后缀导入；既有 1416 key 逐字不动。
- **不迁**：`App.tsx`、`features/pickbook/*`、`features/projects/*`、`features/delivery/*`、`features/cull/*`、`hooks/useImport.ts`、`Import*` / `ResumeImportCard`、6-G4 / 6-H 范围；`main/**`（含 `pickReply.ts` / `pickbook/copy.ts`）/ `shared/pick.ts` 与 `shared/*` 其余 / `preload/**`；`13` / `16` 之外的英文场景不重录。
- **快照只降不涨**：快照 29 条不上调；行数上限按 proposal §3.3（`PickDelivery` ≤600 / `PickImportDialog` ≤245 / `PickExportDialog` ≤394 / `FinalsExportDialog` ≤440 / `DraftPhotoPicker` ≤360 / `DeliverMode` ≤225 / `check-screenshots.mjs` ≤1830）。
- **默认参数 / 字面量映射 / 前导尾随空格**：`PickDelivery.tsx` 的 `daysAgo` / `listTimestamp` 默认 `locale = getLocale()`；`STATE_LABEL_KEY` / `POSITION_LABEL_KEY` / `EDGES` / naming / collision / mode（copy）改 `labelKey: MessageKey` 字面量映射（I2）；`SAMPLE` 删除且 `PickImportDialog` 0 引用；7 处特殊口径（`flow.pick.emptyBody` 中间空格、`flow.pick.meta.replyNone`、`flow.pickimport.fixQueueNote`、`flow.pick.clientNoteLabel` en 尾随空格、`flow.finals.footer*` 前导空格、前导 ` · ` 值、`flow.pickimport.sample` 单行 `\n`）不得 trim / 改写。
- **英文基线 23 场景**；中文 26 张 PNG 与 `manifest.json` 0 diff；旧 21 张英文 PNG 0 diff；fixture 数据（`冬日街拍选片` / 回传输入文本等）保持原样。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 2 对分片（`flow-pick` 132 / `flow-export` 88，无 import、≤170 非空）+ 入口 spread；`zhCN` / `enUS` 均 1636 key；既有 1416 key 0 改动；新增 220 与 proposal §3.1 六张表逐字一致（含 7 处特殊口径与前导 / 尾随空格）；zh / en 占位符一致；en 无 CJK / 撇号 / 中文标点；`i18n.test.ts` 1636。
- [ ] 6 个源文件 CJK 行归零；`SAMPLE` / 旧 `STATE_LABEL` 全仓 0 引用；`daysAgo` / `listTimestamp` 默认 locale 参数；`STATE_LABEL_KEY` / `POSITION_LABEL_KEY` / `EDGES` / naming / collision / mode（copy）字面量映射；`DeliverMode` parts 拼接与旧 toast 一致；`App.tsx` / `shared/pick.ts` 0 diff。
- [ ] `npm test` 101 文件 / 737 用例；`i18n.test.ts` 仅 key 数改动（1636）。
- [ ] 截图脚本 5 个替换点本地化 + 2 个 `en: true`（`description` / `state` 0 改动），`EN_SCENE_IDS` 23 个；中文 26 场景 0 差异且中文基线 0 改动；英文 23 场景（2 张单场景生成 + 旧 21 张 0 diff + 0 差异 + 新增 2 张人工复核）。
- [ ] `check:i18n` 基线只降（216 文件 / 3,178 行）+ `--self-test`；`check:architecture`（332 文件、快照 29 不上调、新分片 ≤170）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
