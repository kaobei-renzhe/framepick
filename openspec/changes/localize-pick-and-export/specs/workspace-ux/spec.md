# Delta 规格 · workspace-ux（localize-pick-and-export）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-G3 · i18n 主链路第三批）。选片交付（`PickDelivery.tsx` 79 行）、回传导入（`PickImportDialog.tsx` 34 行）、浏览页导出弹窗自身（`PickExportDialog.tsx` 28 行）、成品导出（`FinalsExportDialog.tsx` 47 行）、草稿照片管理（`DraftPhotoPicker.tsx` 21 行）、交付模式自身 notify（`DeliverMode.tsx` 7 行）文案改由字典 `t()` / `translate(locale, …)` 提供（**中文视觉一字不变**）；两导出弹窗水印位置改 `POSITION_LABEL_KEY` 字面量映射；新增 2 个英文场景（13 / 16），英文基线 21 → **23 场景**；中文 26 场景 0 差异（不重录）。

---

## ADDED Requirements

### Requirement: 选片交付与回传导入 i18n 化（批次 6-G3）

- **`components/PickDelivery.tsx`**（600 → ≤600 非空；快照 600 不涨）：`STATE_LABEL` → `STATE_LABEL_KEY: Record<SessionState, MessageKey>`（`flow.pick.state.{draft,sent,done}`）；`daysAgo(timestamp, locale: Locale = getLocale())`（`flow.pick.today` / `daysAgo`）与 `listTimestamp(session, locale: Locale = getLocale())`（`flow.pick.time.{reply,sent,updated}`）走 `translate(locale, …)`；`ActionBadge` 内 `useI18n()`；主组件 `const { t, locale } = useI18n()`；`groups` useMemo 改 `labelKey` + `hint: t('flow.pick.group.*')`（依赖 `[sessions, t]`）；`window.api.confirm(t('flow.pick.confirmDeleteTitle'), t('flow.pick.confirmDeleteBody'))`；74 key 全量替换：header（`返回图库` / `选片交付` / `正在读取…` / `共 N 单` / `去图库选片`）、列表行（`未填称呼` / `N 张` / `✓ 要 N` `修 N` `待 N` / 时间行 / `回传 …` `发出 …` `更新 …` / 短码）、空态（`还没有选片单` + `emptyBody` 含中间 1 空格）、详情（`文件夹` / `管理照片` / `编辑` / `删除` / `看这一单` 及各自 title、`标题` / `发给谁` / `可留空` / `保存中…` / `保存` / `取消`）、流程线 5 步（`这批照片` / `浏览页` / `已生成` `未生成` / `打开位置` / `生成浏览页` / `发出` / `还没发出` / `回传` / `发出后才能收反馈` / `要 N · 要修 N` / `等对方回传` / `更新反馈` `粘贴反馈` / `导出成品` / `N 张可导出` / `还没有可导出的照片` 及 title）、统计行（`✓ 要 N` `要修 N` `不要 N` `待定 N` / `水印：…`）、`对方备注：`（en 尾随空格）/ 未回传提示 / `读取照片…`；DOM / 类名 / `data-*` / 交互 / 层级不变；lucide import 压缩抵消新增行。
- **`components/PickImportDialog.tsx`**（243 → ≤245）：删除 `SAMPLE`（改 `flow.pickimport.sample` 单行 `\n` 模板）；`const { t } = useI18n()`；28 key 全量替换（标题 `导入浏览页结果` / 关闭 `关闭（Esc）` + `关闭` / `正在读取选片单…` / 空态 / `这是哪一单` / option 行 / `这一单共 N 张，上次回传于 …。重新导入会覆盖上一次结果。` 与无回传版本 / `粘贴对方发回来的文字` / `解析中…` `解析` / 格式提示 / 预览卡 `✓ 要的 N 张` `要修 N 张` `不要 N 张` `其余照片保持未处理` / `同时挂到原片与成片：额外 N 张` / `补修队列 N 张原片（要修 a · 成片加选反查 b）` / `对方备注：…` / `N 个编号对不上：…（可能对方手改过，确认后再导入）` / footer 说明 / `取消` / `写入中…` `确认导入`）；`aria-labelledby` / Esc / 禁用条件不变。
- **`components/DraftPhotoPicker.tsx`**（360 → ≤360；快照 360 不涨）：合并 react import + 压 JSDoc 抵消；`const { t } = useI18n()`；23 key 全量替换（`至少保留一张照片` / `管理这单的照片` / `{title} · 已选 N 张` / 关闭 / `已在这单` / 操作提示 / 空态 / `{name}（拖动可调整顺序）` / `移出这单` / `拖到这里放到最后` / `从图库添加` / 搜索 aria + placeholder / `默认显示最近 120 张；图库很大时用搜索找。` / `读取图库…` / 无匹配 / 无候选 / `加入这单：{name}` / footer 说明 / `取消` / `保存中…` / `保存（N 张）`）；`SearchInput` 收已译 props；拖拽 / 顺序 / 禁用逻辑不变。
- **`features/shell/DeliverMode.tsx`**（202 → ≤225）：已有 `useI18n()`；`onApplied` → `t('flow.deliver.applied', { count: result.keep + result.fix, fix: result.fix, parts: [4 条件片段].join('') })`（片段 `partUnmatched` / `partReplyTimes` / `partPaired` / `partFixQueue` 均带前导 ` · `）；`onExported` → `t('flow.deliver.exported', { count, folder: folderName(result.dir), failed: result.failed.length ? t('flow.deliver.exportFailed', { count: result.failed.length }) : '' })`；`pickExportNotice(result)` 与 6 处 `flow.projects.*` 不动。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `features/pickbook/*` / `features/projects/*` / `features/delivery/*` / `features/cull/*` / `hooks/useImport.ts` / `Import*` / `Portrait*` / `Gallery` / `DetailPanel` / `Lightbox` / `src/main/**` / `src/shared/pick.ts`。

#### Scenario: 中文默认态选片交付 / 回传 / 草稿照片一字不变

- **WHEN** 中文默认态查看选片交付列表 / 详情 / 流程线 / 删除确认 / 编辑表单，打开回传导入弹窗、草稿照片管理弹窗，触发回传与成品导出 toast
- **THEN** 全部文案与迁移前逐字一致（含 `在图库中选好照片后创建选片单，这一单会出现在这里。 回传结果后，也能在这条线上直接导出成品。` 的 1 个空格、`回传 还没收到`、`补修队列 1 张原片（要修 1 · 成片加选反查 0）`、SAMPLE 示例全文、`浏览页已选 4 张（要修 1 张） · 2 个编号对不上 …`、`已导出 2 张到 <目录>（1 张失败）`）；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动
- **WHEN** 中文默认态 `daysAgo` / `listTimestamp` 不传 `locale`
- **THEN** 返回旧中文（`今天` / `N 天前` / `回传 …` `发出 …` `更新 …`）

#### Scenario: 切换 English 后选片交付 / 回传英文

- **WHEN** `--locale en` 打开选片交付「选片单」子页签（场景 16 背景）
- **THEN** `Client delivery` / `Back to library` / `Pick from library` / 状态 `Draft` `Sent` `Done` / `No name` / `Code …` / `✓ Keep N` `Retouch N` `Pending N` / 流程线 `These photos` `Client page` `Sent` `Reply` `Export finals` / `Paste reply` / `Export finals` 等
- **WHEN** `--locale en` 打开 `Import pickbook reply` 弹窗并解析 `要：1、3-4；要修：5；不要：6`
- **THEN** `Which pick list`、`Parse`、`✓ Keep: 3`、`Retouch: 1`、`Reject: 1`、`Also linked to original and retouched: 3 extra`、`Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)`、`Cancel`、`Confirm import`

### Requirement: 导出两弹窗 i18n 化（批次 6-G3）

- **`components/PickExportDialog.tsx`**（391 → ≤394；快照 394）：`import type { MessageKey } from '@shared/i18n'`；模块级 `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>`（`flow.pickexport.pos{Southeast,Southwest,Northeast,Northwest,Center}`）；`positionLabel = t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`（原 `PICK_WATERMARK_POSITIONS.find(...)?.label ?? '右下角'` 删除）；option 文本 `{t(POSITION_LABEL_KEY[item.id])}`（仍迭代 `PICK_WATERMARK_POSITIONS` 的 id）；33 key 全量替换：`已选 N 张` / `关闭（Esc）` + `关闭` / `标题（对方打开时看到）` + `例如：小林 · 老门东街拍` / `发给谁（可选）` + `例如：王女士` / `照片长边` + `800 · 更小` `1200 · 默认` `1600 · 更清晰` / `水印（会烘焙进像素，去不掉）` + `名字 · 日期` / `水印样式` / ` · 含 logo` / `位置` / `透明度` / `字号` / `去掉 logo` / `选择照片` / `大小` / `logo 会和文字叠成一块放在所选位置，建议用透明 PNG。` / `导出带水印的压缩图，不含拍摄参数；单个 HTML，断网也能打开。` / `对方回传后，在「选片交付」里点「粘贴反馈」` / `导出过程中别关窗口` / `打开所在文件夹` / `完成` / `取消`；既有 6 处 `flow.pickbook.*` 与 `const { t } = useI18n()` 保留；DOM / 类名 / 交互不变。
- **`components/FinalsExportDialog.tsx`**（440 → ≤440；快照 440 不涨）：压缩 `@shared/types` type import 抵消新增行；`const { t } = useI18n()`；`EDGES` 改 `labelKey: MessageKey`（`flow.finals.edge.{origin,2560,2048,1600,1200}`）；`POSITION_LABEL_KEY`（`flow.finals.pos*`）；mode 数组 copy 项改 `labelKey: 'flow.finals.modeCopy'`（JPEG / PNG / WebP 保留 `label`）；naming / collision 数组全改 `labelKey`；`extHint` 末段 `t('flow.finals.extOriginal')`；`prefixExample` 传 `{ prefix: prefix.trim() || 'export', ext: extHint }`；55 key 全量替换（`导出成品` / `已选 N 张` / 关闭 / `方式` `原件复制` / 复制与重编码三说明 / `尺寸` `质量` `无损，不设质量` / `命名` `原名` `前缀序号` + 占位 + 输出示例 / `保留拍摄信息（EXIF/GPS）` + `关闭时只留 sRGB 色彩配置` / `同名` `自动加序号` `跳过` + 两条说明 / `加水印` + `烘焙进像素，去不掉` + 占位 + `位置` `透明度` / 底部说明 5 段（前导空格归属 §3.1 特殊口径 5）/ `正在导出` / `正在准备…` ×2 / `成品导出进度` / `要发出去就直接开文件夹` / `导出过程中别关窗口` / `打开文件夹` `完成` `取消` / `导出中…` `选择文件夹并导出`）；DOM / 类名 / 交互不变。

#### Scenario: 中文默认态导出弹窗一字不变，English 下全英文

- **WHEN** 中文默认态打开浏览页导出弹窗 / 成品导出弹窗（含展开水印样式、切到命名前缀 / 同名 / 水印 / 导出中 / 结果态）
- **THEN** 所有文案与迁移前逐字一致（`位置` 下拉仍为 `右下角 / 左下角 / 右上角 / 左上角 / 居中`；底部说明仍为 `导出到所选文件夹；同名会自动加 -2、-3。 重新编码时保留 EXIF/GPS。` 等）；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动
- **WHEN** `--locale en` 打开导出弹窗（场景 13）
- **THEN** `Create pickbook PDF`、`2 photo(s) selected`、`Title (shown when the client opens it)`、`Long edge`、`800 · Smaller` / `1200 · Default` / `1600 · Sharper`、`Watermark (baked into pixels; cannot be removed)`、`Watermark style`、`Bottom right · 85%`、`Do not close the window while exporting`、`Cancel`
- **WHEN** `--locale en` 打开成品导出弹窗
- **THEN** `Export finals`、`Mode`、`Copy originals`、`Original size`、`Long edge 2560`、`Quality`、`Naming` / `Original name` / `Prefix + number`、`Keep shooting info (EXIF/GPS)`、`Name conflict` / `Auto-number` / `Skip`、`Add watermark`、`Position` / `Opacity`、`Bottom right` 等、`Choose folder and export`、`Exporting…`

### Requirement: 截图场景 13 / 16 加入英文基线（6-G3）

- `scripts/check-screenshots.mjs`：`SCENES` 的 `13-pick-export-pdf` / `16-reply-preview` 各加 `en: true`（`description` / `state` 0 改动）；5 个替换点改 `DICT[...]` / `tpl(...)`（proposal §3.4 表：L941 `flow.pickexport.cancel`；L1657 / L1661 `flow.pick.pasteReply`；L1677 `flow.pickimport.parse`；L1684 `flow.pickimport.{keepCount,fixCount,rejectCount,pairedNote,fixQueueNote}` 五段断言）；不迁选择器保持原样（`'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` / 16 场景输入文本 / fixture 数据等）。
- 英文基线：**只单场景补 2 张**（不重录旧 21 张）→ `tests/visual/baseline-en/` **23 张 PNG**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 23 条（`locale: "en-US"`）；旧 21 张 PNG 0 diff。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json`；不重录）。
- 人工复核新增 2 张：无残留中文 UI（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；英文撑破优先微调 en 译文（zh 不动）。

### Requirement: 选片交付 / 导出 i18n 迁移 UI 约束（硬约束 36）

36. 选片交付 / 导出 i18n 迁移（批次 6-G3）：只换文案来源（`t()` / `translate(locale, …)`）不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；行数上限 `PickDelivery.tsx` ≤600（快照只降不涨）/ `PickImportDialog.tsx` ≤245 / `PickExportDialog.tsx` ≤394（快照只降不涨）/ `FinalsExportDialog.tsx` ≤440（快照只降不涨）/ `DraftPhotoPicker.tsx` ≤360（快照只降不涨）/ `DeliverMode.tsx` ≤225 / `check-screenshots.mjs` ≤1830 / 新分片 `zh|en/flow-pick.ts` ≤140 / `flow-export.ts` ≤95 / `zh-CN.ts` 19 / `en-US.ts` 36（目标 135 / 91 / 19 / 36 / 1823）；`SAMPLE` 已删除且 0 引用；`STATE_LABEL` → `STATE_LABEL_KEY`（`flow.pick.state.{draft,sent,done}`）；`daysAgo` / `listTimestamp` 加 `locale: Locale = getLocale()` 默认参数；`POSITION_LABEL_KEY`（`flow.pickexport.pos*` / `flow.finals.pos*`）替代两弹窗对 `PICK_WATERMARK_POSITIONS[].label` 的读取；`EDGES` / naming / collision / mode（copy）改 `labelKey: MessageKey` 字面量映射；7 处特殊口径（`flow.pick.emptyBody` 中间 1 空格、`flow.pick.meta.replyNone`、`flow.pickimport.fixQueueNote`、`flow.pick.clientNoteLabel` en 尾随空格、`flow.finals.footer*` 前导空格、前导 ` · ` 值、`flow.pickimport.sample` 单行 `\n`）保留；`DeliverMode` 的两条 notify 与旧模板逐字一致；`App.tsx` / `shared/pick.ts` / `features/pickbook/*` / `features/projects/*` / `features/delivery/*` / `features/cull/*` / `hooks/useImport.ts` / `Import*` / 未迁 6-G4 / 6-H 文件 0 diff；中文 26 张 PNG + `manifest.json` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26，23 场景；旧 21 张 0 diff）；`check:i18n` 基线只降（216 文件 / 3,178 行）；`CURRENT_SCHEMA = 12`。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 26 场景 / 英文 23 场景）

- 中文基线：`tests/visual/baseline/` **26 场景**，本 change **0 改动**（不重录、0 差异；`13-pick-export-pdf` 允许既有日期差异）。
- 英文基线：`tests/visual/baseline-en/` **23 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 23 条（`locale: "en-US"`）；本篇新增 `13-pick-export-pdf.png` / `16-reply-preview.png`，旧 21 张 PNG 0 diff。
- 脚本跨语言定位：5 个替换点改 `DICT[...]` / `tpl(...)`（13 取消按钮；16 粘贴反馈 ×2 / 解析 / 5 段预览断言）；`图库还是空的`（02）、灯箱 / 详情面板（04）等待文本仍为中文（对应界面为 6-G4 范围）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `PickDelivery` / `PickImportDialog` / `PickExportDialog` / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode` 6 文件全部 `t()` / `translate(locale, …)`；`SAMPLE` 全仓 0 引用；`STATE_LABEL_KEY` / `POSITION_LABEL_KEY` / `EDGES` / naming / collision / mode（copy）字面量映射落位；`App.tsx` / `shared/pick.ts` 0 diff。
- [ ] 6 个源文件行数在 proposal §3.3 上限内（4 个快照文件不上调）；`npm test` 101 文件 / 737 用例。
- [ ] 中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动；英文 23 场景（2 张单场景新增 + 旧 21 张 0 diff + `check:screenshots:en` 0 差异）；新增 2 张人工复核无残留中文 UI（fixture 数据除外）/ 无溢出。
- [ ] `typecheck` / `test`（101 文件 / 737 用例）/ 守卫 / `check:i18n`（1636 key、基线 216 文件 / 3,178 行）/ `check:architecture`（332 非测试文件、快照 29 不上调）/ `build` 全绿。
