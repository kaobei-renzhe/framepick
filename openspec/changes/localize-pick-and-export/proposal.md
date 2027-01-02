# Change 提案 · localize-pick-and-export（批次 6-G3 · i18n 主链路第三批：选片交付 `PickDelivery` 79 + 回传导入 `PickImportDialog` 34 + 浏览页导出 `PickExportDialog` 自身 28 + 成品导出 `FinalsExportDialog` 47 + 草稿照片 `DraftPhotoPicker` 21 + `DeliverMode` 自身 7 = 216 行 / 6 文件 → 220 key / 2 对新增 `flow-pick`・`flow-export` 分片 + 英文基线 21 → 23 场景）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P2 主链路第三段（6-G 拆细：6-G1 / 6-G2 已完成，本篇按主人 2027-01-02 指令「开工 6-G3，四件套一起拆」编写）。6-G1 已迁：项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature `copy.ts` 清零（266 key，5 对 `flow-*` 分片）。6-G2 已迁：挑片台 `features/cull/*` 6 文件 61 行 + 导入 `useImport` / 3 组件 68 行（124 key，2 对 `flow-cull`・`flow-import` 分片；英文基线 18 → 21 场景）。本篇把**选片交付主链路**（`components/PickDelivery.tsx` 79 / `PickImportDialog.tsx` 34 / `PickExportDialog.tsx` 自身 28 / `FinalsExportDialog.tsx` 47 / `DraftPhotoPicker.tsx` 21 / `features/shell/DeliverMode.tsx` 自身 7 = **216 中文行**）的裸中文全部迁入字典（74 + 28 + 23 + 7 + 33 + 55 = **220 key**，2 对新分片 `zh|en/flow-pick.ts`・`zh|en/flow-export.ts`），`13-pick-export-pdf` / `16-reply-preview` 加入英文基线（21 → **23 场景**）；中文 26 场景 0 差异（不重录）。
> **6-G 拆法（2027-01-02 更新）**：**6-G1 `localize-feature-copies` ✅（`eb11ff7` / `dd09a00` / `21fe5d5`）** → **6-G2 `localize-cull-and-import` ✅（`9e60f9c` / `d36b4bb` / `0324740`）** → **6-G3 `localize-pick-and-export`（本篇）** → 6-G4（拟）`localize-workspace-ui`（`App.tsx` 153 / `PortraitWorkspace` 81 / `PortraitReview` 17 / `PortraitStatusCard` 6 / `Lightbox` 36 / `Gallery` 15 / `DetailPanel` 2 / inspector 5 件 132 / `EquipmentDialog` 94 / `GearSearch` 27 / 其余业务弹窗约 166 / `hooks/useShortcuts` 2 / `lib/{format 11,aiQuota 5,aiCost 2,aiScope 2,urlImport 1}` / `dev/KitGallery` 65 / `settings/useLlmSettings` 1，约 825 行，可能再拆 a/b）→ 6-H `localize-content-data`（主进程 851 + shared 21 + 其余测试）→ 6-I `i18n-acceptance`。**6-I 前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-G2 归档后 HEAD（**`0324740`**）；工作区干净；测试 **101 文件 / 737 用例**；中文截图 **26 场景** + 英文基线 **21 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **222 文件 / 3,394 行**；字典 **1416 key**（入口 `zh-CN.ts` 17 非空 / `en-US.ts` 32 非空 + `zh|en` 十四分片：`common` 127/131、`settings-ai` 218/218、`settings-data` 257/257、`shell` 156/156、`sidebar` 114/114、`toolbar` 123/123、`dialogs` 52/52、`flow-projects` 161/161、`flow-delivery` 55/55、`flow-pickbook` 39/39、`flow-crash` 15/15、`flow-agent` 11/11、`flow-cull` 59/59、`flow-import` 71/71）；非测试源码 **328** 文件、快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **选片交付主链路 6 文件 216 中文行集中在这里**：`components/PickDelivery.tsx` 79（选片交付列表 / 详情 / 流程线 / 编辑 / 删除确认 / 统计 / 回传提示）、`PickImportDialog.tsx` 34（回传解析弹窗，含 `SAMPLE` 多行示例 16 行）、`PickExportDialog.tsx` 自身 28（浏览页导出弹窗，已迁的 6 处 `flow.pickbook.*` 不计）、`FinalsExportDialog.tsx` 47（成品导出弹窗全部文案）、`DraftPhotoPicker.tsx` 21（草稿照片集管理弹层）、`features/shell/DeliverMode.tsx` 自身 7（两条 notify 的模板字符串；6-G1 已迁的 6 处 `flow.projects.*` 不计）。迁完 6 个文件 CJK 行全部归零，`check:i18n` 基线 222 / 3,394 → **216 文件 / 3,178 行**（−6 文件 / −216 行）。
- **220 key 拆 2 对纯数据分片（各 ≤170 非空）**：
  - `zh|en/flow-pick.ts`（**132**）：`flow.pick.*` 74（PickDelivery：`state.*` 3 / `time.*` 3 / `action.*` 4 / `group.*` 3 / `stat.*` 4 / `rowStat.*` 2 / `meta.*` 3 / `step.*` 3 + 单键 `today` / `daysAgo` / `confirmDeleteTitle` / `confirmDeleteBody` / `back` / `title` / `loading` / `count` / `goPick` / `emptyTitle` / `emptyBody` / `noClient` / `photoCount` / `token` / `folder` / `managePhotos` / `managePhotosTitle` / `edit` / `editTitle` / `delete` / `deleteButtonTitle` / `viewSession` / `viewSessionTitle` / `fieldTitle` / `fieldClient` / `clientPlaceholder` / `saving` / `save` / `cancel` / `generated` / `notGenerated` / `openLocation` / `generatePickbook` / `generatePickbookTitle` / `notSent` / `replyLocked` / `replyCounts` / `waitingReply` / `updateReply` / `pasteReply` / `exportFinals` / `exportable` / `nothingExportable` / `exportFinalsTitle` / `watermark` / `clientNoteLabel` / `notRepliedHint` / `loadingPhotos`）+ `flow.pickimport.*` 28 + `flow.draft.*` 23 + `flow.deliver.*` 7；
  - `zh|en/flow-export.ts`（**88**）：`flow.pickexport.*` 33（含水印位置 5）+ `flow.finals.*` 55（含尺寸边缘 5 + 水印位置 5）。
  - 入口 `zh-CN.ts` 17 → **19** / `en-US.ts` 32 → **36**；字典 1416 → **1636 key**；2 对新分片非空 135 / 91（均 ≤170；不动已近上限的 `flow-projects` 161）。
- **术语统一（沿用 6-G1 既有英文口径）**：选片单 = `pick list`（`flow.projects.tabSessions` 既有）；选片交付 = `Client delivery`（`flow.pickbook.resultTip` 既有）；浏览页 = `client page`（`flow.pickbook.*` 既有）；要 / 要修 / 不要 = `Keep / Retouch / Reject`（与 `src/main/pickbook/copy.ts` 英文选片册 howto `"Keep: 3, 7, 12; Retouch: 5; Reject: 2"` 一致）；回传 = `reply`；短码 = `Code`；`去图库选片` = `Pick from library`（`flow.projects.sourceLibrary` 既有）。
- **水印位置标签数据化（不动 shared）**：`PICK_WATERMARK_POSITIONS[].label` 在 `src/shared/pick.ts` 仍是中文（shared 归 6-H）。两个导出弹窗继续用 `PICK_WATERMARK_POSITIONS` 迭代 `id`，但显示文本改由各自分片的字面量映射 `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>`（PickExportDialog：`flow.pickexport.pos{Southeast,Southwest,Northeast,Northwest,Center}` 5 key；FinalsExportDialog：`flow.finals.pos*` 5 key）取 `t(...)`；PickExportDialog L62–63 原本读 `PICK_WATERMARK_POSITIONS.find(...)?.label ?? '右下角'` 的兜底改为 `t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`（zh 仍是 `右下角`）；`PICK_WATERMARK_POSITIONS` 的 `.label` 字段自此无 UI 读取（保留给 6-H 清理，记入观察）。
- **PickDelivery 的 2 个模块级纯函数加 `locale` 默认参数**：`daysAgo(timestamp, locale: Locale = getLocale())`（今天 / `{days} 天前`）与 `listTimestamp(session, locale: Locale = getLocale())`（`回传/发出/更新 {date}`）走 `translate(locale, 'flow.pick.*', { … })`；`STATE_LABEL` 改 `STATE_LABEL_KEY: Record<SessionState, MessageKey>` 字面量映射；`ActionBadge` 组件内 `useI18n()`；组件内 `const { t, locale } = useI18n()`，调用点传 `locale`。`listTimestamp` 与 `daysAgo` 的默认参数让不传 `locale` 的旧调用/测试仍按当前语言。
- **PickImportDialog 的 `SAMPLE` 多行示例进字典**：`SAMPLE` 常量删除（16 行含 9 个中文行 + 多行排版），改 `flow.pickimport.sample` 单条 key（zh 用 `\n` 逐字复刻原模板；en 按英文选片册口径给对应示例 `[Pick results] ... Keep: 1, 3-4; Retouch: 5; Reject: 6`），`placeholder={t('flow.pickimport.sample')}`。
- **DeliverMode 自身 7 行 = 7 key（条件尾段沿用 6-G1/6-G2 的「前导 ` · ` 片段拼接」口径）**：`flow.deliver.applied` 模板 `浏览页已选 {count} 张（要修 {fix} 张）{parts}`；`parts` = 4 条带前导 ` · ` 的条件片段（`partUnmatched` / `partReplyTimes` / `partPaired` / `partFixQueue`）数组 `.filter(Boolean).join('')`；`exported` 模板 `已导出 {count} 张到 {folder}{failed}` + `exportFailed`（zh `（{count} 张失败）` 无前导空格 / en ` ({count} failed)` 以 1 个空格开头）。
- **中文一个字都不能变**：字典 zh 值逐字来自现有源码（模板只把插值改 `{name}` 占位符）；**特殊口径**：① `flow.pick.emptyBody` zh 含 1 个 ASCII 空格（原 JSX L334–335 两行文本被 JSX 折行合并成 `…这里。 回传结果后…`）；② `flow.pick.meta.replyNone` zh `回传 还没收到`（`回传` + 1 空格 + `还没收到`，原 JSX `· 回传 {receivedAt ? … : '还没收到'}`）；③ `flow.pickimport.fixQueueNote` zh 模板 `反查 {keepRetouched}` 中的空格对应原 JSX `反查{' '}`；④ `flow.pick.clientNoteLabel` en `Client note: ` 尾随 1 个空格（原 JSX 标签 span 后紧接备注文本）；⑤ `flow.finals.footerRename` / `footerSkip` zh 无前导空格、en 以 1 个空格开头；`footerKeepMeta` / `footerStripMeta` zh / en 均以 1 个空格开头；⑥ 前导 ` · ` 值：`flow.pick.meta.replyTimes`、`flow.pickimport.repliedSuffix`、`flow.pickexport.styleLogo`、`flow.deliver.part*` 4 条（zh / en 均以 ` · ` 开头，不得 trim）。
- **快照行数预算（4 个快照文件，只降不涨）**：`PickDelivery.tsx` 600（上限 600，零余量）、`FinalsExportDialog.tsx` 440（上限 440，零余量）、`DraftPhotoPicker.tsx` 360（上限 360，零余量）、`PickExportDialog.tsx` 391（上限 394，余 3 行）。施工必须用合并 import / 压缩注释 / 单行映射表抵消新增行（细则见 §3.3）；`PickDelivery.tsx` 的 lucide import 块（L2–13，12 非空行）压成 1 行即腾出 11 行，空间充裕。
- **截图脚本 4 行 / 5 个替换点本地化 + 2 个场景加英文**：`--locale en` 整条流程会跑 13 / 16，原中文字面量等待会在英文化后失败 → 13 场景「取消」按钮、16 场景「粘贴反馈」×2 / 「解析」按钮 / 5 段预览断言改 `DICT[...]` / `tpl(...)`；`SCENES` 的 `13-pick-export-pdf` / `16-reply-preview` 各加 `en: true`（`description` / `state` 0 改动）→ 英文基线 **21 → 23 场景**（旧 21 张不重录、只单场景补 2 张）；16 场景输入文本 `要：1、3-4；要修：5；不要：6` 与 fixture 数据（`冬日街拍选片` 等）保持原样（数据，不是 UI 选择器）。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh/flow-pick.ts`（135 非空）/ `zh/flow-export.ts`（91 非空） | 纯数据分片（无任何 import / 运行时代码）：`zhFlowPick`（132 key）/ `zhFlowExport`（88 key），按 §3.1 六张表逐字写入（`export const … = { … } as const`，键序同表） |
| **新增** `src/shared/i18n/en/flow-pick.ts`（135）/ `en/flow-export.ts`（91） | 英文分片（无任何 import）：`enFlowPick` / `enFlowExport`，键序与 zh 一一对应，值按表 en 列逐字写入（普通对象字面量，无 `as const`） |
| `src/shared/i18n/zh-CN.ts`（17 → 19 非空） | 新增 2 个 `.ts` 后缀 import（`./zh/flow-pick.ts` / `./zh/flow-export.ts`）；`zhCN` 行尾追加 `...zhFlowPick, ...zhFlowExport`；既有 1416 key 0 改动 |
| `src/shared/i18n/en-US.ts`（32 → 36 非空） | 同上 2 个 en 分片 import + 2 行 spread（`...enFlowPick,` / `...enFlowExport`）；`Record<MessageKey, string>` 不变 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数断言 `1416` → **`1636`**（其余 0 改动） |
| `src/renderer/src/components/PickDelivery.tsx`（600 → **≤600**） | 加 `@shared/i18n`（`translate, type Locale, type MessageKey`）/ `lib/i18n`（`getLocale`）/ `hooks/useI18n` import；`STATE_LABEL` → `STATE_LABEL_KEY`；`daysAgo` / `listTimestamp` 加 `locale: Locale = getLocale()` 末参；`ActionBadge` 内 `useI18n()`；组件内 `const { t, locale } = useI18n()`；74 key 全量替换（§3.2 A）；压缩 lucide import 折行抵消 |
| `src/renderer/src/components/PickImportDialog.tsx`（243 → **≤245**） | 删除 `SAMPLE` 常量；`const { t } = useI18n()`；28 key 全量替换（§3.2 B） |
| `src/renderer/src/components/PickExportDialog.tsx`（391 → **≤394**） | 加 `import type { MessageKey } from '@shared/i18n'`；`POSITION_LABEL_KEY` 映射；`const { t } = useI18n()` 已有；33 key 全量替换（§3.2 C）；保持 ≤394（可合并/单行映射抵消） |
| `src/renderer/src/components/FinalsExportDialog.tsx`（440 → **≤440**） | 加 `useI18n` / `MessageKey` import；压缩 `@shared/types` type import 折行；`EDGES` 改 `labelKey: MessageKey`；`POSITION_LABEL_KEY`；`const { t } = useI18n()`；55 key 全量替换（§3.2 D） |
| `src/renderer/src/components/DraftPhotoPicker.tsx`（360 → **≤360**） | 加 `useI18n` import；合并 react 两行 import / 压缩顶部 JSDoc 抵消；`const { t } = useI18n()`；23 key 全量替换（§3.2 E） |
| `src/renderer/src/features/shell/DeliverMode.tsx`（202 → **≤225**） | 已有 `const { t } = useI18n()`；替换两处 notify 模板（`flow.deliver.applied` + parts 4 段 / `exported` + `exportFailed`，§3.2 F）；其余 0 改动 |
| `scripts/check-screenshots.mjs`（1821 → **≤1830 非空**） | 5 个替换点改 `DICT` / `tpl`（§3.4：L941 / L1657 / L1661 / L1677 / L1684）；`SCENES` 给 `13-pick-export-pdf` / `16-reply-preview` 各加 `en: true`；`description` / `state` 0 改动；其余流程 0 改动 |
| `tests/visual/baseline/` | **0 改动**（中文 26 场景 0 差异，不重录） |
| `tests/visual/baseline-en/` | 新增 `13-pick-export-pdf.png` / `16-reply-preview.png`（单场景 `--update --locale en --scene <id>` 生成）；`manifest.json` 21 → **23 条**；旧 21 张 PNG **0 diff**（不重录） |
| `scripts/i18n-baseline.json` | `--update` 只降：移出 **6** 个文件 / **216** 行（`components/PickDelivery.tsx` 79、`PickImportDialog.tsx` 34、`PickExportDialog.tsx` 28、`FinalsExportDialog.tsx` 47、`DraftPhotoPicker.tsx` 21、`features/shell/DeliverMode.tsx` 7）→ **216 文件 / 3,178 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁 6-G4 / 6-H 范围**：`App.tsx`（153）/ `PortraitWorkspace`（81）/ `PortraitReview`（17）/ `PortraitStatusCard`（6）/ `Lightbox`（36）/ `Gallery`（15）/ `DetailPanel`（2）/ `components/inspector/*`（132）/ `EquipmentDialog`（94）/ `GearSearch`（27）/ `AutoTagDialog`（28）/ `SmartFilterDialog`（28）/ `AdviceDialog`（18）/ `AutoBackupDialog`（21）/ `SelfHealDialog`（21）/ `RebuildSection`（18）/ `RelocateDialog`（20）/ `DuplicatesDialog`（8）/ `AiDataNotice`（4）/ `hooks/useShortcuts`（2）/ `lib/{format,errorHint,aiQuota,aiCost,aiScope,urlImport}`（27）/ `dev/KitGallery`（65）/ `settings/useLlmSettings`（1）0 diff；`src/main/**`（851，含 `pickReply.ts` / `pickbook/copy.ts`）/ `src/shared/*` 其余（含 `src/shared/pick.ts`）/ `src/preload/**` 0 diff。
- **不改 6-A–6-G2 已迁文件**：`settings/**`、`Welcome`、`TitleBar` / `ModeTabs` / `HelpDialog` / `Sidebar` / `Toolbar` / `LibrarySwitcher` / `paletteItems` / `CommandPalette` / `AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill` / `shared/menu.ts` / `lib/{errorHint,i18n,llmHint}.ts` / `ui/*` / `features/projects/*` / `features/delivery/*` / `features/pickbook/*`（`ExportFormatPicker` / `ExportResultPanel` / `ExportRunPanel` / `view.ts`）/ `features/reliability/*` / `features/agent/*` / `features/cull/*` / `hooks/useImport.ts` / `components/{ImportDialog,ImportStatusCard,ResumeImportCard}*.tsx` / `shared/i18n/zh|en/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs,flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent,flow-cull,flow-import}.ts` 0 diff。
- **不改** `shared/i18n/{index,intl}.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `scripts/check-ui-guards.mjs` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / README / 零新依赖 / 不新增 IPC / 不改 config 键 / `lunaris:*` 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；字典入口不新增依赖、分片无 import。
- **快照 29 条不上调**（`PickDelivery` 600 / `FinalsExportDialog` 440 / `DraftPhotoPicker` 360 / `PickExportDialog` 394 均不得上调，按 §3.3 抵消新增行）；新分片 ≤170 非空。
- **不重录**中文 26 张 PNG / `manifest.json`；不重录英文旧 21 张（只单场景补 2 张）；`13-pick-export-pdf` 允许既有日期差异。
- **英文基线只新增 2 个场景**（13 / 16）；英文截图中 fixture 数据（`冬日街拍选片`、`img-*.jpg`、回传输入文本 `要：1、3-4；要修：5；不要：6` 等）保持原样。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 220 个 key（总 1636）

> **落点**：既有 1416 key 一字不动；新增 220 key 写入 2 对纯数据分片：`zh|en/flow-pick.ts`（**132**：`flow.pick.*` 74 / `flow.pickimport.*` 28 / `flow.draft.*` 23 / `flow.deliver.*` 7）、`zh|en/flow-export.ts`（**88**：`flow.pickexport.*` 33 / `flow.finals.*` 55）；每片 ≤170 非空（135 / 91 非空）；入口 `zh-CN.ts`（17 → 19）/ `en-US.ts`（32 → 36）只加 2 个 `.ts` 后缀 import + spread。

> 硬性口径：**zh 列必须与现有源码字面量逐字一致**（`…` `：` `？` `「」` `·` `；` `（` `）` `✓` `×` 都不能差）→ 中文 26 场景 0 差异；en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点（`…` `·` `—` `←/→` `✓` `≤` 为语言中立符号可用）；占位符 zh / en 同集合（`{days}` `{date}` `{count}` `{keep}` `{fix}` `{text}` `{token}` `{title}` `{name}` `{parts}` `{total}` `{keepRetouched}` `{note}` `{list}` `{prefix}` `{ext}` `{folder}` `{failed}`）；可能为 1 的计数名词用 `(s)` 写法（`day(s)` / `photo(s)` / `pick list(s)` / `time(s)` / `original(s)` / `number(s)`）。

- 命名：`flow.pick.<组>.<camelCase>`（`state.*` / `time.*` / `action.*` / `group.*` / `stat.*` / `rowStat.*` / `meta.*` / `step.*` + 单键，见 §3.1 表）；`flow.pickimport.*` / `flow.draft.*` / `flow.deliver.*` / `flow.pickexport.*` / `flow.finals.*` 扁平 camelCase（`flow.finals.edge.{origin,2560,2048,1600,1200}` 数字键段照写）。
- **七处特殊口径（必须逐字照做）**：
  1. `flow.pick.emptyBody` zh `在图库中选好照片后创建选片单，这一单会出现在这里。 回传结果后，也能在这条线上直接导出成品。`——`。` 与 `回` 之间**恰好 1 个 ASCII 空格**（原 JSX L334–335 两行文本被 JSX 折行合并）；不得改成两行或去掉空格；
  2. `flow.pick.meta.replyNone` zh `回传 还没收到` / en `Reply not received yet`（`回传` 后 1 空格；在 JSX 中写 `· {selected.receivedAt ? t('flow.pick.time.reply', { date: formatDate(selected.receivedAt) }) : t('flow.pick.meta.replyNone')}`，渲染结果与旧 `· 回传 {… ? date : '还没收到'}` 逐字一致）；
  3. `flow.pickimport.fixQueueNote` zh `补修队列 {total} 张原片（要修 {fix} · 成片加选反查 {keepRetouched}）`——`反查` 与 `{keepRetouched}` 之间恰好 1 个空格（对应原 JSX `反查{' '}` + 表达式）；en `Fix queue: {total} original(s) (retouch {fix} · retouched keep mapped back {keepRetouched})`；
  4. `flow.pick.clientNoteLabel` zh `对方备注：`（全角冒号、无尾随空格）/ en `Client note: `（**尾随 1 个空格**，因为 JSX 里 span 后紧接 `{selected.clientNote}`；不得 trim）；
  5. `flow.finals.footerRename` zh `同名会自动加 -2、-3。` / en ` Same names get -2 and -3 appended automatically.`（**en 以 1 个空格开头、zh 无**）；`flow.finals.footerSkip` zh `同名会直接跳过。` / en ` Duplicate names are skipped.`（同上）；`flow.finals.footerKeepMeta` zh ` 重新编码时保留 EXIF/GPS。` / en ` Re-encoding keeps EXIF/GPS.`（**zh / en 均以 1 个空格开头**）；`flow.finals.footerStripMeta` zh ` 重新编码会去掉 EXIF/GPS。` / en ` Re-encoding strips EXIF/GPS.`（同上）；
  6. 前导 ` · ` 值（**zh / en 均以 1 空格 + `·` + 1 空格开头，不得 trim**）：`flow.pick.meta.replyTimes`（` · 已回传 {count} 次` / ` · Replied {count} time(s)`）、`flow.pickimport.repliedSuffix`（` · 已回传` / ` · replied`）、`flow.pickexport.styleLogo`（` · 含 logo` / ` · with logo`）、`flow.deliver.partUnmatched` / `partReplyTimes` / `partPaired` / `partFixQueue`（见 §3.1 表）；
  7. `flow.pickimport.sample`：**单条 key、值为带 `\n` 转义的单行字符串字面量**（源码物理上 1 行，zh 原样复刻原 `SAMPLE` 模板全文：`【选片结果】小林 · 老门东街拍\n客户：王女士\n\n要的（3 张）：\n001, 002, 015\n\n要修的（1 张）：\n008\n\n不要的：其余\n\n备注：\n015 能不能再亮一点\n\n或者直接写：\n要：1、3-4；要修：5；不要：6`；en 见 §3.1 表，同为 1 行 `\n` 转义）；`SAMPLE` 常量删除。
- 复用（同值不同 key 不合并）：`flow.pick.stat.keep`（`✓ 要 {count}`）供列表行 L314 与详情统计 L550 两处；`flow.pick.time.updated`（`更新 {date}`）供 `listTimestamp` 与详情 L366；`flow.pick.time.reply`（`回传 {date}`）供 `listTimestamp` 与详情 L367；`flow.pick.photoCount`（`{count} 张`）供列表行 L310、详情 L361、流程线步骤 1 L468；`flow.pick.exportFinals`（`导出成品`）供流程线步骤 5 标题 L533 与按钮 L543；`flow.pick.loading`（`正在读取…`）供 header L262 与侧栏 L279；`flow.finals.preparing`（`正在准备…`）供 L390 与 L403；`flow.finals.busyTip` / `flow.pickexport.busyTip` 各自独立（zh 同值 `导出过程中别关窗口`）。与既有 `dialog.cancel` / `common.close` / `flow.projects.*` / `flow.pickbook.*` 同值并存，不合并、不复用旧 key。
- 字面量 key 映射（I2 要求完整 key 字面量出现在非测试源码里，**禁止**拼接 key）：`PickDelivery.tsx` 的 `STATE_LABEL_KEY: Record<SessionState, MessageKey>`（`flow.pick.state.{draft,sent,done}`）；`PickExportDialog.tsx` / `FinalsExportDialog.tsx` 各自的 `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>`（5 个 `flow.pickexport.pos*` / `flow.finals.pos*` 字面量）；`FinalsExportDialog.tsx` 的 `EDGES` 改 `Array<{ value: string; labelKey: MessageKey }>`（`flow.finals.edge.{origin,2560,2048,1600,1200}`）；mode / naming / collision 选项数组改 `labelKey: MessageKey`（`flow.finals.modeCopy` / `namingOriginal` / `namingPrefix` / `collisionRename` / `collisionSkip`；JPEG / PNG / WebP 技术名不建 key、保留字面量 `label`）；`daysAgo` / `listTimestamp` 使用 `translate(locale, 'flow.pick.*', …)` 字面量。
- 复数 / 单复数：`flow.pick.daysAgo` en `{days} day(s) ago`；`flow.pick.count` en `{count} pick list(s)`；`flow.pickimport.fixQueueNote` en `{total} original(s)`；`flow.pickimport.unmatched` en `{count} unmatched number(s)`；`flow.draft.save` en `Save ({count} photo(s))`。

#### flow-pick 分片 · flow.pick.*（PickDelivery，74）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pick.state.draft` | `待交付` | `Draft` |
| `flow.pick.state.sent` | `已发出` | `Sent` |
| `flow.pick.state.done` | `已完成` | `Done` |
| `flow.pick.today` | `今天` | `Today` |
| `flow.pick.daysAgo` | `{days} 天前` | `{days} day(s) ago` |
| `flow.pick.time.reply` | `回传 {date}` | `Replied {date}` |
| `flow.pick.time.sent` | `发出 {date}` | `Sent {date}` |
| `flow.pick.time.updated` | `更新 {date}` | `Updated {date}` |
| `flow.pick.action.keep` | `✓ 要` | `✓ Keep` |
| `flow.pick.action.fix` | `要修` | `Retouch` |
| `flow.pick.action.reject` | `不要` | `Reject` |
| `flow.pick.action.pending` | `待定` | `Pending` |
| `flow.pick.group.draftHint` | `主图库选中照片后点「生成浏览页」` | `Select photos in the library, then click "Create client page"` |
| `flow.pick.group.sentHint` | `暂无等待回传的单` | `No pick lists waiting for a reply` |
| `flow.pick.group.doneHint` | `回传后会自动归到这里` | `Moved here automatically after a reply` |
| `flow.pick.confirmDeleteTitle` | `删除这条选片单？` | `Delete this pick list?` |
| `flow.pick.confirmDeleteBody` | `只删除记录和对方的选择，不会删除照片、文件夹或你自己的旗标。` | `Deletes only the record and the client reply; photos, folders and your own flags stay.` |
| `flow.pick.back` | `返回图库` | `Back to library` |
| `flow.pick.title` | `选片交付` | `Client delivery` |
| `flow.pick.loading` | `正在读取…` | `Loading…` |
| `flow.pick.count` | `共 {count} 单` | `{count} pick list(s)` |
| `flow.pick.goPick` | `去图库选片` | `Pick from library` |
| `flow.pick.emptyTitle` | `还没有选片单` | `No pick lists yet` |
| `flow.pick.emptyBody` | `在图库中选好照片后创建选片单，这一单会出现在这里。 回传结果后，也能在这条线上直接导出成品。` | `Pick photos in the library to create a pick list; it will show up here. After the client replies, you can also export finals directly on this line.` |
| `flow.pick.noClient` | `未填称呼` | `No name` |
| `flow.pick.photoCount` | `{count} 张` | `{count} photo(s)` |
| `flow.pick.token` | `短码 {token}` | `Code {token}` |
| `flow.pick.stat.keep` | `✓ 要 {count}` | `✓ Keep {count}` |
| `flow.pick.rowStat.fix` | `修 {count}` | `Retouch {count}` |
| `flow.pick.rowStat.pending` | `待 {count}` | `Pending {count}` |
| `flow.pick.stat.fix` | `要修 {count}` | `Retouch {count}` |
| `flow.pick.stat.reject` | `不要 {count}` | `Reject {count}` |
| `flow.pick.stat.pending` | `待定 {count}` | `Pending {count}` |
| `flow.pick.meta.exported` | `导出 {date}` | `Exported {date}` |
| `flow.pick.meta.replyNone` | `回传 还没收到` | `Reply not received yet` |
| `flow.pick.meta.replyTimes` | ` · 已回传 {count} 次` | ` · Replied {count} time(s)` |
| `flow.pick.folder` | `文件夹` | `Folder` |
| `flow.pick.managePhotos` | `管理照片` | `Manage photos` |
| `flow.pick.managePhotosTitle` | `从图库添加照片，或把照片移出这一单` | `Add photos from the library, or remove photos from this pick list` |
| `flow.pick.edit` | `编辑` | `Edit` |
| `flow.pick.editTitle` | `改标题和称呼` | `Edit title and client` |
| `flow.pick.delete` | `删除` | `Delete` |
| `flow.pick.deleteButtonTitle` | `只删除这单记录，不动照片` | `Deletes only this pick list record, not the photos` |
| `flow.pick.viewSession` | `看这一单` | `View this pick list` |
| `flow.pick.viewSessionTitle` | `回到主图库，只看这一单要的 + 要修的` | `Back to the library; shows only keep + retouch photos of this pick list` |
| `flow.pick.fieldTitle` | `标题` | `Title` |
| `flow.pick.fieldClient` | `发给谁` | `For whom` |
| `flow.pick.clientPlaceholder` | `可留空` | `Optional` |
| `flow.pick.saving` | `保存中…` | `Saving…` |
| `flow.pick.save` | `保存` | `Save` |
| `flow.pick.cancel` | `取消` | `Cancel` |
| `flow.pick.step.batch` | `这批照片` | `These photos` |
| `flow.pick.step.pickbook` | `浏览页` | `Client page` |
| `flow.pick.generated` | `已生成` | `Created` |
| `flow.pick.notGenerated` | `未生成` | `Not created` |
| `flow.pick.openLocation` | `打开位置` | `Open location` |
| `flow.pick.generatePickbook` | `生成浏览页` | `Create client page` |
| `flow.pick.generatePickbookTitle` | `给这单生成能直接打开的浏览页` | `Create a directly openable client page for this pick list` |
| `flow.pick.step.send` | `发出` | `Sent` |
| `flow.pick.notSent` | `还没发出` | `Not sent yet` |
| `flow.pick.step.reply` | `回传` | `Reply` |
| `flow.pick.replyLocked` | `发出后才能收反馈` | `Available after sending` |
| `flow.pick.replyCounts` | `要 {keep} · 要修 {fix}` | `Keep {keep} · Retouch {fix}` |
| `flow.pick.waitingReply` | `等对方回传` | `Waiting for the client reply` |
| `flow.pick.updateReply` | `更新反馈` | `Update reply` |
| `flow.pick.pasteReply` | `粘贴反馈` | `Paste reply` |
| `flow.pick.exportFinals` | `导出成品` | `Export finals` |
| `flow.pick.exportable` | `{count} 张可导出` | `{count} ready to export` |
| `flow.pick.nothingExportable` | `还没有可导出的照片` | `No photos to export yet` |
| `flow.pick.exportFinalsTitle` | `把要的 + 要修的照片按尺寸/质量导出` | `Export keep + retouch photos by size and quality` |
| `flow.pick.watermark` | `水印：{text}` | `Watermark: {text}` |
| `flow.pick.clientNoteLabel` | `对方备注：` | `Client note: ` |
| `flow.pick.notRepliedHint` | `对方还没回传。收到文字后点「粘贴反馈」，粘进来就会自动按编号打标。` | `No reply yet. When you get the text, click "Paste reply"; pasting it marks photos by number automatically.` |
| `flow.pick.loadingPhotos` | `读取照片…` | `Loading photos…` |

#### flow-pick 分片 · flow.pickimport.*（PickImportDialog，28）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pickimport.title` | `导入浏览页结果` | `Import pickbook reply` |
| `flow.pickimport.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.pickimport.close` | `关闭` | `Close` |
| `flow.pickimport.loading` | `正在读取选片单…` | `Loading pick lists…` |
| `flow.pickimport.empty` | `还没有导出过浏览页。先在相册里选中照片，点「生成浏览页」。` | `No client page has been exported yet. Select photos in the library and click "Create client page" first.` |
| `flow.pickimport.sessionLabel` | `这是哪一单` | `Which pick list` |
| `flow.pickimport.noClient` | `未填称呼` | `No name` |
| `flow.pickimport.photoCount` | `{count} 张` | `{count} photo(s)` |
| `flow.pickimport.repliedSuffix` | ` · 已回传` | ` · replied` |
| `flow.pickimport.sessionInfo` | `这一单共 {count} 张，上次回传于 {date}。重新导入会覆盖上一次结果。` | `This pick list has {count} photo(s); last reply on {date}. Re-importing replaces the previous result.` |
| `flow.pickimport.sessionInfoNoReply` | `这一单共 {count} 张，还没收到回传。重新导入会覆盖上一次结果。` | `This pick list has {count} photo(s); no reply yet. Re-importing replaces the previous result.` |
| `flow.pickimport.pasteLabel` | `粘贴对方发回来的文字` | `Paste the text sent back by the client` |
| `flow.pickimport.sample` | `【选片结果】小林 · 老门东街拍\n客户：王女士\n\n要的（3 张）：\n001, 002, 015\n\n要修的（1 张）：\n008\n\n不要的：其余\n\n备注：\n015 能不能再亮一点\n\n或者直接写：\n要：1、3-4；要修：5；不要：6` | `[Pick results] Lin · Laomendong street shoot\nClient: Ms. Wang\n\nKeep (3):\n001, 002, 015\n\nRetouch (1):\n008\n\nReject: the rest\n\nNote:\n015 could be a bit brighter\n\nOr simply write:\nKeep: 1, 3-4; Retouch: 5; Reject: 6` |
| `flow.pickimport.parsing` | `解析中…` | `Parsing…` |
| `flow.pickimport.parse` | `解析` | `Parse` |
| `flow.pickimport.formatHint` | `只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认` | `Numbers only: commas, spaces, newlines and ranges like 3-7 all work; Keep / Retouch / Reject are recognized` |
| `flow.pickimport.keepCount` | `✓ 要的 {count} 张` | `✓ Keep: {count}` |
| `flow.pickimport.fixCount` | `要修 {count} 张` | `Retouch: {count}` |
| `flow.pickimport.rejectCount` | `不要 {count} 张` | `Reject: {count}` |
| `flow.pickimport.restUntouched` | `其余照片保持未处理` | `The rest stay untouched` |
| `flow.pickimport.pairedNote` | `同时挂到原片与成片：额外 {count} 张` | `Also linked to original and retouched: {count} extra` |
| `flow.pickimport.fixQueueNote` | `补修队列 {total} 张原片（要修 {fix} · 成片加选反查 {keepRetouched}）` | `Fix queue: {total} original(s) (retouch {fix} · retouched keep mapped back {keepRetouched})` |
| `flow.pickimport.clientNote` | `对方备注：{note}` | `Client note: {note}` |
| `flow.pickimport.unmatched` | `{count} 个编号对不上：{list}（可能对方手改过，确认后再导入）` | `{count} unmatched number(s): {list} (the client may have edited by hand; confirm before importing)` |
| `flow.pickimport.footerNote` | `回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）` | `The reply is written to both original and retouched flags (Keep = keep · Reject = reject · Retouch = clear)` |
| `flow.pickimport.cancel` | `取消` | `Cancel` |
| `flow.pickimport.applying` | `写入中…` | `Writing…` |
| `flow.pickimport.apply` | `确认导入` | `Confirm import` |

#### flow-pick 分片 · flow.draft.*（DraftPhotoPicker，23）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.draft.keepOne` | `至少保留一张照片` | `Keep at least one photo` |
| `flow.draft.title` | `管理这单的照片` | `Manage photos in this pick list` |
| `flow.draft.selected` | `{title} · 已选 {count} 张` | `{title} · {count} selected` |
| `flow.draft.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.draft.close` | `关闭` | `Close` |
| `flow.draft.inSession` | `已在这单` | `In this pick list` |
| `flow.draft.tip` | `点右上角 × 移出；拖动缩略图调整顺序；保存后按这里的顺序重新编号` | `Click × at the top right to remove; drag thumbnails to reorder; saving renumbers photos in this order` |
| `flow.draft.empty` | `这一单还没有照片，从下面挑几张` | `No photos in this pick list yet; pick some below` |
| `flow.draft.dragTitle` | `{name}（拖动可调整顺序）` | `{name} (drag to reorder)` |
| `flow.draft.remove` | `移出这单` | `Remove from pick list` |
| `flow.draft.dropEnd` | `拖到这里放到最后` | `Drop here to move to the end` |
| `flow.draft.addFromLibrary` | `从图库添加` | `Add from library` |
| `flow.draft.searchAria` | `搜索照片` | `Search photos` |
| `flow.draft.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search filename, tags, notes…` |
| `flow.draft.recentHint` | `默认显示最近 {count} 张；图库很大时用搜索找。` | `Shows the latest {count} by default; use search for a large library.` |
| `flow.draft.loading` | `读取图库…` | `Loading library…` |
| `flow.draft.noMatches` | `没有更多匹配的照片` | `No more matching photos` |
| `flow.draft.noCandidates` | `图库里暂时没有可添加的照片` | `No photos available to add right now` |
| `flow.draft.addTitle` | `加入这单：{name}` | `Add to pick list: {name}` |
| `flow.draft.footerNote` | `只改这一单的照片，不动图库；已发出的单不能改。` | `Only changes the photos in this pick list, not the library; sent pick lists cannot be edited.` |
| `flow.draft.cancel` | `取消` | `Cancel` |
| `flow.draft.saving` | `保存中…` | `Saving…` |
| `flow.draft.save` | `保存（{count} 张）` | `Save ({count} photo(s))` |

#### flow-pick 分片 · flow.deliver.*（DeliverMode 自身，7）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.deliver.applied` | `浏览页已选 {count} 张（要修 {fix} 张）{parts}` | `Pickbook reply: {count} photo(s) selected ({fix} to retouch){parts}` |
| `flow.deliver.partUnmatched` | ` · {count} 个编号对不上` | ` · {count} unmatched number(s)` |
| `flow.deliver.partReplyTimes` | ` · 第 {count} 次回传` | ` · reply #{count}` |
| `flow.deliver.partPaired` | ` · 同时挂到原片与成片 {count} 张` | ` · also linked to original and retouched: {count}` |
| `flow.deliver.partFixQueue` | ` · 补修队列 {count} 张` | ` · fix queue: {count} photo(s)` |
| `flow.deliver.exported` | `已导出 {count} 张到 {folder}{failed}` | `Exported {count} photo(s) to {folder}{failed}` |
| `flow.deliver.exportFailed` | `（{count} 张失败）` | ` ({count} failed)` |

#### flow-export 分片 · flow.pickexport.*（PickExportDialog 自身，33）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pickexport.posSoutheast` | `右下角` | `Bottom right` |
| `flow.pickexport.posSouthwest` | `左下角` | `Bottom left` |
| `flow.pickexport.posNortheast` | `右上角` | `Top right` |
| `flow.pickexport.posNorthwest` | `左上角` | `Top left` |
| `flow.pickexport.posCenter` | `居中` | `Center` |
| `flow.pickexport.selected` | `已选 {count} 张` | `{count} photo(s) selected` |
| `flow.pickexport.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.pickexport.close` | `关闭` | `Close` |
| `flow.pickexport.fieldTitle` | `标题（对方打开时看到）` | `Title (shown when the client opens it)` |
| `flow.pickexport.titlePlaceholder` | `例如：小林 · 老门东街拍` | `e.g. Lin · Laomendong street shoot` |
| `flow.pickexport.fieldClient` | `发给谁（可选）` | `For whom (optional)` |
| `flow.pickexport.clientPlaceholder` | `例如：王女士` | `e.g. Ms. Wang` |
| `flow.pickexport.maxEdgeLabel` | `照片长边` | `Long edge` |
| `flow.pickexport.opt800` | `800 · 更小` | `800 · Smaller` |
| `flow.pickexport.opt1200` | `1200 · 默认` | `1200 · Default` |
| `flow.pickexport.opt1600` | `1600 · 更清晰` | `1600 · Sharper` |
| `flow.pickexport.watermarkLabel` | `水印（会烘焙进像素，去不掉）` | `Watermark (baked into pixels; cannot be removed)` |
| `flow.pickexport.watermarkPlaceholder` | `名字 · 日期` | `Name · date` |
| `flow.pickexport.styleLabel` | `水印样式` | `Watermark style` |
| `flow.pickexport.styleLogo` | ` · 含 logo` | ` · with logo` |
| `flow.pickexport.stylePosition` | `位置` | `Position` |
| `flow.pickexport.opacityLabel` | `透明度` | `Opacity` |
| `flow.pickexport.fontSizeLabel` | `字号` | `Font size` |
| `flow.pickexport.removeLogoTitle` | `去掉 logo` | `Remove logo` |
| `flow.pickexport.chooseLogo` | `选择照片` | `Choose photo` |
| `flow.pickexport.sizeLabel` | `大小` | `Size` |
| `flow.pickexport.logoHint` | `logo 会和文字叠成一块放在所选位置，建议用透明 PNG。` | `The logo is placed together with the text at the chosen position; a transparent PNG is recommended.` |
| `flow.pickexport.note` | `导出带水印的压缩图，不含拍摄参数；单个 HTML，断网也能打开。` | `Exports watermarked compressed images without shooting metadata; a single HTML file that opens offline.` |
| `flow.pickexport.resultTip` | `对方回传后，在「选片交付」里点「粘贴反馈」` | `After the client replies, click "Paste reply" in "Client delivery"` |
| `flow.pickexport.busyTip` | `导出过程中别关窗口` | `Do not close the window while exporting` |
| `flow.pickexport.openFolder` | `打开所在文件夹` | `Open containing folder` |
| `flow.pickexport.done` | `完成` | `Done` |
| `flow.pickexport.cancel` | `取消` | `Cancel` |

#### flow-export 分片 · flow.finals.*（FinalsExportDialog，55）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.finals.edge.origin` | `原尺寸` | `Original size` |
| `flow.finals.edge.2560` | `长边 2560` | `Long edge 2560` |
| `flow.finals.edge.2048` | `长边 2048` | `Long edge 2048` |
| `flow.finals.edge.1600` | `长边 1600` | `Long edge 1600` |
| `flow.finals.edge.1200` | `长边 1200` | `Long edge 1200` |
| `flow.finals.extOriginal` | `（原扩展名）` | `(original extension)` |
| `flow.finals.title` | `导出成品` | `Export finals` |
| `flow.finals.selected` | `已选 {count} 张` | `{count} photo(s) selected` |
| `flow.finals.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.finals.close` | `关闭` | `Close` |
| `flow.finals.modeLabel` | `方式` | `Mode` |
| `flow.finals.modeCopy` | `原件复制` | `Copy originals` |
| `flow.finals.copyNote` | `原样复制，保留 RAW 与 EXIF` | `Copied as-is; keeps RAW and EXIF` |
| `flow.finals.reencodeKeep` | `重新编码，保留拍摄信息` | `Re-encode; keep shooting info` |
| `flow.finals.reencodeStrip` | `重新编码，去掉 EXIF/GPS` | `Re-encode; strip EXIF/GPS` |
| `flow.finals.edgeLabel` | `尺寸` | `Size` |
| `flow.finals.qualityLabel` | `质量` | `Quality` |
| `flow.finals.losslessNote` | `无损，不设质量` | `Lossless; no quality setting` |
| `flow.finals.namingLabel` | `命名` | `Naming` |
| `flow.finals.namingOriginal` | `原名` | `Original name` |
| `flow.finals.namingPrefix` | `前缀序号` | `Prefix + number` |
| `flow.finals.prefixPlaceholder` | `例如：小林-街拍` | `e.g. Lin-street` |
| `flow.finals.prefixExample` | `输出如 {prefix}-001{ext}` | `Output like {prefix}-001{ext}` |
| `flow.finals.keepMetadataLabel` | `保留拍摄信息（EXIF/GPS）` | `Keep shooting info (EXIF/GPS)` |
| `flow.finals.keepMetadataHint` | `关闭时只留 sRGB 色彩配置` | `When off, only the sRGB color profile is kept` |
| `flow.finals.collisionLabel` | `同名` | `Name conflict` |
| `flow.finals.collisionRename` | `自动加序号` | `Auto-number` |
| `flow.finals.collisionSkip` | `跳过` | `Skip` |
| `flow.finals.collisionNoteRename` | `不覆盖已有文件` | `Never overwrites existing files` |
| `flow.finals.collisionNoteSkip` | `已有同名时不再写新文件` | `Does not write new files when a name already exists` |
| `flow.finals.watermarkLabel` | `加水印` | `Add watermark` |
| `flow.finals.watermarkHint` | `烘焙进像素，去不掉` | `Baked into pixels; cannot be removed` |
| `flow.finals.watermarkPlaceholder` | `水印文字，例如：银月影像` | `Watermark text, e.g. Silver Moon Photo` |
| `flow.finals.positionLabel` | `位置` | `Position` |
| `flow.finals.opacityLabel` | `透明度` | `Opacity` |
| `flow.finals.posSoutheast` | `右下角` | `Bottom right` |
| `flow.finals.posSouthwest` | `左下角` | `Bottom left` |
| `flow.finals.posNortheast` | `右上角` | `Top right` |
| `flow.finals.posNorthwest` | `左上角` | `Top left` |
| `flow.finals.posCenter` | `居中` | `Center` |
| `flow.finals.footerIntro` | `导出到所选文件夹；` | `Exported to the chosen folder;` |
| `flow.finals.footerRename` | `同名会自动加 -2、-3。` | ` Same names get -2 and -3 appended automatically.` |
| `flow.finals.footerSkip` | `同名会直接跳过。` | ` Duplicate names are skipped.` |
| `flow.finals.footerKeepMeta` | ` 重新编码时保留 EXIF/GPS。` | ` Re-encoding keeps EXIF/GPS.` |
| `flow.finals.footerStripMeta` | ` 重新编码会去掉 EXIF/GPS。` | ` Re-encoding strips EXIF/GPS.` |
| `flow.finals.running` | `正在导出` | `Exporting` |
| `flow.finals.preparing` | `正在准备…` | `Preparing…` |
| `flow.finals.progressLabel` | `成品导出进度` | `Finals export progress` |
| `flow.finals.resultTip` | `要发出去就直接开文件夹` | `Ready to send? Open the folder` |
| `flow.finals.busyTip` | `导出过程中别关窗口` | `Do not close the window while exporting` |
| `flow.finals.openFolder` | `打开文件夹` | `Open folder` |
| `flow.finals.done` | `完成` | `Done` |
| `flow.finals.cancel` | `取消` | `Cancel` |
| `flow.finals.exporting` | `导出中…` | `Exporting…` |
| `flow.finals.submit` | `选择文件夹并导出` | `Choose folder and export` |

### 3.2 逐文件落地口径

**A. `components/PickDelivery.tsx`（600 → ≤600 非空；快照 600 零余量）**

- import 调整：`import { translate, type Locale, type MessageKey } from '@shared/i18n'`、`import { getLocale } from '../lib/i18n'`、`import { useI18n } from '../hooks/useI18n'`（+3 行）；**必须**把 lucide 多行 import（L2–13，12 非空行）压成 1 行（如 `import { ArrowLeft, CheckCheck, Download, FolderOpen, Images, Loader2, Pencil, Send, Trash2, Upload } from 'lucide-react'`）抵消（−11 行）；其余 import 不动。
- 模块级：
  - `const STATE_LABEL_KEY: Record<SessionState, MessageKey> = { draft: 'flow.pick.state.draft', sent: 'flow.pick.state.sent', done: 'flow.pick.state.done' }`（删除旧 `STATE_LABEL`）；
  - `daysAgo(timestamp: number, locale: Locale = getLocale()): string`：`const days = Math.floor((Date.now() - timestamp) / 86_400_000)` 不变；`return days <= 0 ? translate(locale, 'flow.pick.today') : translate(locale, 'flow.pick.daysAgo', { days })`；
  - `listTimestamp(session: PickSessionSummary, locale: Locale = getLocale()): string`：`receivedAt` → `translate(locale, 'flow.pick.time.reply', { date: formatDate(session.receivedAt) })`；`sentAt` → `translate(locale, 'flow.pick.time.sent', { date: formatDate(session.sentAt) })`；否则 `translate(locale, 'flow.pick.time.updated', { date: formatDate(session.updatedAt) })`。
- `ActionBadge`：函数体内 `const { t } = useI18n()`；4 个分支文案 → `t('flow.pick.action.keep')`（`✓ 要`）/ `t('flow.pick.action.fix')` / `t('flow.pick.action.reject')` / `t('flow.pick.action.pending')`；span 的 className 与文字节点不变。
- 组件体顶部（`useState` 之前）：`const { t, locale } = useI18n()`。
- `groups`（useMemo，L176–198）：每组 `label` → `labelKey: STATE_LABEL_KEY.draft / .sent / .done`、`hint` → `hint: t('flow.pick.group.draftHint')` / `t('flow.pick.group.sentHint')` / `t('flow.pick.group.doneHint')`；`items` 过滤不变；依赖改 `[sessions, t]`；渲染 `{group.label}` → `{t(group.labelKey)}`。
- `remove()`（L240–252）：`window.api.confirm(t('flow.pick.confirmDeleteTitle'), t('flow.pick.confirmDeleteBody'))`。
- header（L257–266）：`title={t('flow.pick.back')}` + `{t('flow.pick.back')}`；`{t('flow.pick.title')}`；`{sessions === null ? t('flow.pick.loading') : t('flow.pick.count', { count: sessions.length })}`；`{t('flow.pick.goPick')}`。
- 侧栏加载（L279）：`{t('flow.pick.loading')}`。
- 列表行（L309–317）：
  - L310–311 → `{session.client || t('flow.pick.noClient')} · {t('flow.pick.photoCount', { count: session.photoCount })} ·{' '}{listTimestamp(session, locale)}`（保留 `{' '}`）；
  - L314 → `{t('flow.pick.stat.keep', { count: session.keep })}`；L315 → `{t('flow.pick.rowStat.fix', { count: session.fix })}`；L316 → `{t('flow.pick.rowStat.pending', { count: session.pending })}`。
- 空态（L332–338）：`{t('flow.pick.emptyTitle')}`；L334–335 两行文本整体换 `{t('flow.pick.emptyBody')}`；按钮 `{t('flow.pick.goPick')}`。
- 详情头部：
  - 状态徽标 L357 → `{selectedState ? t(STATE_LABEL_KEY[selectedState]) : ''}`；
  - L361 → `{selected.client || t('flow.pick.noClient')} · {t('flow.pick.photoCount', { count: selected.photoCount })} · {t('flow.pick.token', { token: selected.token })}`；
  - L364–368 → `{selected.sentAt ? t('flow.pick.meta.exported', { date: formatDate(selected.sentAt) }) : t('flow.pick.time.updated', { date: formatDate(selected.updatedAt) })}{' '}` + `· {selected.receivedAt ? t('flow.pick.time.reply', { date: formatDate(selected.receivedAt) }) : t('flow.pick.meta.replyNone')}` + `{selected.replyCount > 1 ? t('flow.pick.meta.replyTimes', { count: selected.replyCount }) : ''}`（保留 `{' '}` 与 `· ` 间距）。
- 头部按钮（L378 / L385–412）：`{t('flow.pick.folder')}`；`title={t('flow.pick.managePhotosTitle')}` + `{t('flow.pick.managePhotos')}`；`title={t('flow.pick.editTitle')}` + `{t('flow.pick.edit')}`；`title={t('flow.pick.deleteButtonTitle')}` + `{t('flow.pick.delete')}`；`title={t('flow.pick.viewSessionTitle')}` + `{t('flow.pick.viewSession')}`。
- 编辑表单（L420–459）：标签 `{t('flow.pick.fieldTitle')}` / `{t('flow.pick.fieldClient')}`；placeholder `{t('flow.pick.clientPlaceholder')}`；保存按钮 `{savingEdit ? t('flow.pick.saving') : t('flow.pick.save')}`；取消 `{t('flow.pick.cancel')}`。
- 流程线（L465–546）：步骤标题 `t('flow.pick.step.batch')` / `t('flow.pick.step.pickbook')` / `t('flow.pick.step.send')` / `t('flow.pick.step.reply')` / `t('flow.pick.exportFinals')`；值：`t('flow.pick.photoCount', { count: selected.photoCount })`；`selected.filePath ? t('flow.pick.generated') : t('flow.pick.notGenerated')`；`selected.sentAt ? daysAgo(selected.sentAt, locale) : t('flow.pick.notSent')`；`selectedState === 'draft' ? t('flow.pick.replyLocked') : selected.receivedAt ? t('flow.pick.replyCounts', { keep: selected.keep, fix: selected.fix }) : t('flow.pick.waitingReply')`；`pickedIds.length ? t('flow.pick.exportable', { count: pickedIds.length }) : t('flow.pick.nothingExportable')`；按钮 / title：`{t('flow.pick.openLocation')}`、`title={t('flow.pick.generatePickbookTitle')}` + `{t('flow.pick.generatePickbook')}`、回复按钮 `{selected.receivedAt ? t('flow.pick.updateReply') : t('flow.pick.pasteReply')}`、`title={t('flow.pick.exportFinalsTitle')}` + `{t('flow.pick.exportFinals')}`。
- 统计行（L550–558）：`t('flow.pick.stat.keep', { count: selected.keep })` / `t('flow.pick.stat.fix', { count: selected.fix })` / `t('flow.pick.stat.reject', { count: selected.reject })` / `t('flow.pick.stat.pending', { count: selected.pending })`；水印 `{t('flow.pick.watermark', { text: selected.watermark })}`。
- 备注块（L563）：`{t('flow.pick.clientNoteLabel')}` + `{selected.clientNote}`（span / className 不变）；未回传提示 L570 `{t('flow.pick.notRepliedHint')}`；读取照片 L577 `{t('flow.pick.loadingPhotos')}`。
- `FlowStep` 组件、`pad3`、`stateOf`、类名 / `data-*` / 交互 / 层级不变；`DraftPhotoPicker` 调用点不变。

**B. `components/PickImportDialog.tsx`（243 → ≤245 非空）**

- 删除 `const SAMPLE = \`…\``（L16–31）整段；加 `import { useI18n } from '../hooks/useI18n'`；组件内（`useModalFocus` 之后）`const { t } = useI18n()`。
- 标题 / 关闭：`#pick-import-title` 文本 `{t('flow.pickimport.title')}`；关闭按钮 `title={t('flow.pickimport.closeTitle')}` `aria-label={t('flow.pickimport.close')}`。
- 加载 / 空态：`{t('flow.pickimport.loading')}`；`{t('flow.pickimport.empty')}`。
- 选单区：label `{t('flow.pickimport.sessionLabel')}`；`<option>` 内容 → `{item.title} · {item.client || t('flow.pickimport.noClient')} · {t('flow.pickimport.photoCount', { count: item.photoCount })} · {formatDate(item.createdAt)}{item.receivedAt ? t('flow.pickimport.repliedSuffix') : ''}`；下方说明 div（L157–161）整体改为：
  ```jsx
  {session.receivedAt
    ? t('flow.pickimport.sessionInfo', { count: session.photoCount, date: formatDate(session.receivedAt) })
    : t('flow.pickimport.sessionInfoNoReply', { count: session.photoCount })}
  ```
- 粘贴区：label `{t('flow.pickimport.pasteLabel')}`；textarea `placeholder={t('flow.pickimport.sample')}`；按钮 `{phase === 'parsing' ? t('flow.pickimport.parsing') : t('flow.pickimport.parse')}`；提示 `{t('flow.pickimport.formatHint')}`。
- 预览卡（L190–227）：
  - `{t('flow.pickimport.keepCount', { count: keepCount })}`、`{t('flow.pickimport.fixCount', { count: fixCount })}`、`{rejectCount > 0 || preview.rejectRest ? t('flow.pickimport.rejectCount', { count: rejectCount }) : t('flow.pickimport.restUntouched')}`；
  - `{t('flow.pickimport.pairedNote', { count: preview.paired })}`；
  - `{t('flow.pickimport.fixQueueNote', { total: preview.fixQueue.total, fix: preview.fixQueue.fix, keepRetouched: preview.fixQueue.keepRetouched })}`；
  - `{t('flow.pickimport.clientNote', { note: preview.note })}`；
  - 编号对不上：`{t('flow.pickimport.unmatched', { count: preview.unmatched.length, list: preview.unmatched.join(', ') })}`（替代 L221–222 两段文本）。
- 底栏：`{t('flow.pickimport.footerNote')}`；取消 `{t('flow.pickimport.cancel')}`；确认 `{phase === 'applying' ? t('flow.pickimport.applying') : t('flow.pickimport.apply')}`；`aria-labelledby` / Esc / 遮罩 / 禁用条件不变。

**C. `components/PickExportDialog.tsx`（391 → ≤394 非空；快照 394）**

- 加 `import type { MessageKey } from '@shared/i18n'`；模块级（1–3 行内写完，别超行预算）：
  `const POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey> = { southeast: 'flow.pickexport.posSoutheast', southwest: 'flow.pickexport.posSouthwest', northeast: 'flow.pickexport.posNortheast', northwest: 'flow.pickexport.posNorthwest', center: 'flow.pickexport.posCenter' }`；
- L62–63 → `const positionLabel = t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`（替代 `PICK_WATERMARK_POSITIONS.find(...)?.label ?? '右下角'`）；`PICK_WATERMARK_POSITIONS` 仍 import 并用于 `<option>` 迭代（`key={item.id}` `value={item.id}` 不变），option 文本 `{item.label}` → `{t(POSITION_LABEL_KEY[item.id])}`。
- 其余 28 key 全量替换：`selected`（L148）、`closeTitle`（title L153）/ `close`（aria-label L154）、`fieldTitle`（L173）/ `titlePlaceholder`（L178）、`fieldClient`（L183）/ `clientPlaceholder`（L188）、`maxEdgeLabel`（L192）、`opt800` / `opt1200` / `opt1600`（L198–200）、`watermarkLabel`（L206）/ `watermarkPlaceholder`（L215）、`styleLabel`（L225）、`styleLogo`（L228 条件值 `{style.logo ? t('flow.pickexport.styleLogo') : ''}`）、`stylePosition`（L239）、`opacityLabel`（L259）、`fontSizeLabel`（L276）、`removeLogoTitle`（L308）、`chooseLogo`（L319）、`sizeLabel`（L326）、`logoHint`（L346）、`note`（L353）、`resultTip` / `busyTip`（L382 条件）、`openFolder`（L388）、`done`（L391）、`cancel`（L397）。
- 既有 6 处 `flow.pickbook.*`（`dialogTitlePdf/Html` / `cancelled` / `submitBusy/Pdf/Html`）与 `const { t } = useI18n()` 保持不变；DOM / 类名 / 交互不变。

**D. `components/FinalsExportDialog.tsx`（440 → ≤440 非空；快照 440 零余量）**

- 行预算抵消：把 L3–10 的 `@shared/types` type import（8 非空行）合并为 1 行（`import type { FinalsCollision, FinalsExportMode, FinalsExportProgress, FinalsExportResult, FinalsNaming, PickWatermarkStyle } from '@shared/types'`，−7 行）；新增 `import { useI18n } from '../hooks/useI18n'`、`import type { MessageKey } from '@shared/i18n'`（+2）、组件内 `const { t } = useI18n()`（+1）、模块级 `POSITION_LABEL_KEY`（`flow.finals.pos*` 5 个字面量，1–4 行内写完，+1~4）→ 净 −3~0 行，必须 ≤440。
- `EDGES`（L27–33）：改 `Array<{ value: string; labelKey: MessageKey }>`：`origin → 'flow.finals.edge.origin'` / `'2560' → 'flow.finals.edge.2560'` / `'2048' → 'flow.finals.edge.2048'` / `'1600' → 'flow.finals.edge.1600'` / `'1200' → 'flow.finals.edge.1200'`；渲染 `{t(entry.labelKey)}`。
- `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>` = `southeast: 'flow.finals.posSoutheast'` / `southwest: 'flow.finals.posSouthwest'` / `northeast: 'flow.finals.posNortheast'` / `northwest: 'flow.finals.posNorthwest'` / `center: 'flow.finals.posCenter'`；L344–348 option 文本 `{item.label}` → `{t(POSITION_LABEL_KEY[item.id])}`（`PICK_WATERMARK_POSITIONS` 仍 import）。
- mode 选项数组（L158–163）：类型改 `Array<{ id: FinalsExportMode; label?: string; labelKey?: MessageKey }>`，`JPEG / PNG / WebP` 保留 `label` 字面量，copy 项改 `{ id: 'copy', labelKey: 'flow.finals.modeCopy' }`；渲染 `{entry.labelKey ? t(entry.labelKey) : entry.label}`。
- naming 选项（L230–233）改 `labelKey`：`flow.finals.namingOriginal` / `namingPrefix`，类型 `Array<{ id: FinalsNaming; labelKey: MessageKey }>`，渲染 `{t(entry.labelKey)}`；collision 选项（L285–288）改 `labelKey`：`flow.finals.collisionRename` / `collisionSkip`，类型 `Array<{ id: FinalsCollision; labelKey: MessageKey }>`，渲染 `{t(entry.labelKey)}`。
- `extHint`（L86–87）末段 `t('flow.finals.extOriginal')`；其余 50 key 全量替换：`title`（L136）/ `selected`（L137）/ `closeTitle` + `close`（L142–143）/ `modeLabel`（L155）/ `copyNote` / `reencodeKeep` / `reencodeStrip`（L180–184 三分支）/ `edgeLabel`（L190）/ `qualityLabel`（L205）/ `losslessNote`（L221）/ `namingLabel`（L227）/ `prefixPlaceholder`（L254）/ `prefixExample`（L261 → `{t('flow.finals.prefixExample', { prefix: prefix.trim() || 'export', ext: extHint })}`）/ `keepMetadataLabel` + `keepMetadataHint`（L274–276）/ `collisionLabel`（L282）/ `collisionNoteRename` / `collisionNoteSkip`（L305 条件）/ `watermarkLabel`（L319）/ `watermarkHint`（L320）/ `watermarkPlaceholder`（L329）/ `positionLabel`（L333）/ `opacityLabel`（L350）/ 说明段 L372–380（见下）/ `running`（L387）/ `preparing`（L390 与 L403 两处）/ `progressLabel`（L399 `label={t('flow.finals.progressLabel')}`）/ `resultTip` / `busyTip`（L419 条件）/ `openFolder`（L428）/ `done`（L431）/ `cancel`（L441）/ `exporting` / `submit`（L453 条件）。
- 说明段 L372–380：
  ```jsx
  <p className="mt-3 fs-1 leading-5 text-[var(--faint)]">
    {t('flow.finals.footerIntro')}
    {collision === 'rename' ? t('flow.finals.footerRename') : t('flow.finals.footerSkip')}
    {mode === 'copy'
      ? ''
      : keepMetadata
        ? t('flow.finals.footerKeepMeta')
        : t('flow.finals.footerStripMeta')}
  </p>
  ```
  zh 渲染结果必须仍为 `导出到所选文件夹；同名会自动加 -2、-3。 重新编码时保留 EXIF/GPS。` 等（空格归属见 §3.1 特殊口径 5）。

**E. `components/DraftPhotoPicker.tsx`（360 → ≤360 非空；快照 360 零余量）**

- 行预算抵消：把 L1–2 两行 react import 合并为 1 行（`import { useEffect, useMemo, useRef, useState, type DragEvent as ReactDragEvent } from 'react'`，−1）；把 L25–28 的 4 行 JSDoc 注释压成 1 行（−3）；新增 `import { useI18n } from '../hooks/useI18n'`（+1）；组件内 `const { t } = useI18n()`（+1）→ 净 −2 行。
- `save()` L170：`setError(t('flow.draft.keepOne'))`。
- 其余 22 key 全量替换：`title`（L202）/ `selected`（L204 → `{t('flow.draft.selected', { title: session.title, count: picked.size })}`）/ `closeTitle` + `close`（L210–211）/ `inSession`（L226）/ `tip`（L229）/ `empty`（L234）/ `dragTitle`（L256 → `title={t('flow.draft.dragTitle', { name })}`）/ `remove`（L275）/ `dropEnd`（L303）/ `addFromLibrary`（L311）/ `searchAria`（L316）/ `searchPlaceholder`（L317）/ `recentHint`（L323 → `{t('flow.draft.recentHint', { count: PAGE })}`）/ `loading`（L328）/ `noMatches` / `noCandidates`（L332 条件）/ `addTitle`（L341 → `title={t('flow.draft.addTitle', { name: item.name })}`）/ `footerNote`（L366）/ `cancel`（L370）/ `saving` / `save`（L377 → `{saving ? t('flow.draft.saving') : t('flow.draft.save', { count: picked.size })}`）。
- `SearchInput` 仍收已译 `ariaLabel` / `placeholder`；拖拽 / 顺序 / 禁用逻辑不变。

**F. `features/shell/DeliverMode.tsx`（202 → ≤225 非空）**

- 已有 `const { t } = useI18n()`；**不新增 import**。
- `PickImportDialog` 的 `onApplied`（L170–176）改为：
  ```tsx
  onNotify(
    t('flow.deliver.applied', {
      count: result.keep + result.fix,
      fix: result.fix,
      parts: [
        result.unmatched.length ? t('flow.deliver.partUnmatched', { count: result.unmatched.length }) : '',
        result.replyCount > 1 ? t('flow.deliver.partReplyTimes', { count: result.replyCount }) : '',
        result.paired && result.paired > 0 ? t('flow.deliver.partPaired', { count: result.paired }) : '',
        result.fixQueue && result.fixQueue.total > 0 ? t('flow.deliver.partFixQueue', { count: result.fixQueue.total }) : ''
      ].join('')
    })
  )
  ```
  （4 段前导 ` · ` 已内含在 key 值里，顺序与旧模板一致；空片段 `''` 拼接 0 影响）。
- `FinalsExportDialog` 的 `onExported`（L201–207）改为：
  ```tsx
  onNotify(
    t('flow.deliver.exported', {
      count: result.count,
      folder: folderName(result.dir),
      failed: result.failed.length ? t('flow.deliver.exportFailed', { count: result.failed.length }) : ''
    })
  )
  ```
- `pickExportNotice(result)` 调用、其余渲染 / 逻辑不变；`DeliverMode.tsx` 的 6 处 `flow.projects.*` 不动。

### 3.3 行数上限（非空行）

| 文件 | 现状 | 上限 | 备注 |
| --- | --- | --- | --- |
| `zh/flow-pick.ts` / `en/flow-pick.ts` | 新增 | 各 ≤140（键 132 + 3 行 ≈ 135） | 无 import |
| `zh/flow-export.ts` / `en/flow-export.ts` | 新增 | 各 ≤95（键 88 + 3 行 ≈ 91） | 无 import |
| `zh-CN.ts` / `en-US.ts` | 17 / 32 | 19 / 36 | 只加 2 import + spread |
| `i18n.test.ts` | 115 | 115 | 行数不变，仅 `1416` → `1636` |
| `components/PickDelivery.tsx` | 600 | **≤600** | 快照 600 不上调；压缩 lucide import 12 → 1 行抵消 |
| `components/PickImportDialog.tsx` | 243 | ≤245 | 删 `SAMPLE` 16 行后应约 229–232 |
| `components/PickExportDialog.tsx` | 391 | **≤394** | 快照 394；建议 `POSITION_LABEL_KEY` 1–3 行内 |
| `components/FinalsExportDialog.tsx` | 440 | **≤440** | 快照 440 零余量；压缩 type import 8 → 1 行抵消 |
| `components/DraftPhotoPicker.tsx` | 360 | **≤360** | 快照 360 零余量；合并 react import + 压 JSDoc 抵消 |
| `features/shell/DeliverMode.tsx` | 202 | ≤225 | 非快照（默认 350） |
| `scripts/check-screenshots.mjs` | 1821 | ≤1830 | 2 个 `en: true` 后约 1823 |

快照 29 条不上调；以上 6 个源文件均在快照 / 默认上限内；非测试源码 **328 → 332**（+4 分片文件）；测试 101 文件 / **737 用例**（不新增测试文件）。

### 3.4 截图脚本与视觉基线（英文 21 → 23 场景）

**脚本 `scripts/check-screenshots.mjs` 选择器 / 断言本地化（5 个替换点，行号为当前值）**：

| 行 | 现文案（所在 JS 模板字符串内） | 改为 | 所属 key |
| --- | --- | --- | --- |
| L941 | `.find((b) => b.textContent.trim() === '取消')` | `=== ${js(DICT['flow.pickexport.cancel'])}` | `flow.pickexport.cancel` |
| L1657 | `.some((b) => b.textContent.trim() === '粘贴反馈')`（16 场景 `waitFor`） | `=== ${js(DICT['flow.pick.pasteReply'])}` | `flow.pick.pasteReply` |
| L1661 | `.find((b) => b.textContent.trim() === '粘贴反馈')`（点击） | `=== ${js(DICT['flow.pick.pasteReply'])}` | `flow.pick.pasteReply` |
| L1677 | `.find((b) => b.textContent.trim() === '解析')` | `=== ${js(DICT['flow.pickimport.parse'])}` | `flow.pickimport.parse` |
| L1684 | `waitFor` 的预览断言（5 个 `innerText.includes('…')`） | 见下 | `flow.pickimport.{keepCount,fixCount,rejectCount,pairedNote,fixQueueNote}` |

L1684 改法（整条模板表达式替换，保持 `&&` 连接）：
```js
`document.body.innerText.includes(${js(tpl('flow.pickimport.keepCount', { count: 3 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.fixCount', { count: 1 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.rejectCount', { count: 1 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.pairedNote', { count: 3 }))}) && document.body.innerText.includes(${js(tpl('flow.pickimport.fixQueueNote', { total: 1, fix: 1, keepRetouched: 0 }))})`
```
（zh 渲染：`✓ 要的 3 张` / `要修 1 张` / `不要 1 张` / `同时挂到原片与成片：额外 3 张` / `补修队列 1 张原片（要修 1 · 成片加选反查 0）`；en 渲染：`✓ Keep: 3` / `Retouch: 1` / `Reject: 1` / `Also linked to original and retouched: 3 extra` / `Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)`，均为完整文案 `tpl` 生成，`innerText.includes` 命中）。

- **不改**：16 场景输入文本 `'要：1、3-4；要修：5；不要：6'`（数据；`src/main/pickReply.ts` 只解析中文标号，归 6-H）、fixture 数据（`'冬日街拍选片'` / `'冬日街拍'` / 文件名等）；`'图库还是空的'`（Gallery 空态，6-G4）、`'适应窗口'` / `'下一张'` / `'关闭'`（Lightbox / DetailPanel，6-G4）；其余流程 0 改动。
- **`SCENES`**：给 `13-pick-export-pdf`、`16-reply-preview` 两个场景对象各加 1 行 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 自动变为 **23** 个：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26。
- **中文基线**：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json` 不重录、0 diff；`npm run check:screenshots` 26 场景 0 差异，`13` 允许既有日期差异；16 场景界面文案逐字不变 → 0 diff）。
- **英文基线**：**只单场景补 2 张**（不重录旧 21 张）——
  - `node scripts/check-screenshots.mjs --update --locale en --scene 13-pick-export-pdf`
  - `node scripts/check-screenshots.mjs --update --locale en --scene 16-reply-preview`
  → 新增 `baseline-en/13-pick-export-pdf.png` / `16-reply-preview.png`；`manifest.json` 23 条（`locale: "en-US"`）；旧 21 张 PNG **0 diff**；
  - 随后 `npm run check:screenshots:en` → **23 场景 0 差异**（旧 21 张必须仍 0 差异）。
- **人工复核（新增 2 张）**：
  - `13-pick-export-pdf`：`Create pickbook PDF` 标题 + `2 photo(s) selected` + 导出格式 / 选片册语言 / 说明等 6-G1 已英文块 + 本轮新迁字段（`Title (shown when the client opens it)` / `Long edge` / `800 · Smaller` / `1200 · Default` / `1600 · Sharper` / `Watermark (baked into pixels; cannot be removed)` / `Watermark style` / `Bottom right · 85%` / 底部 `Do not close the window while exporting` / `Cancel` / `Create pickbook PDF`）；无残留中文 UI、无溢出 / 裁切 / 重叠；
  - `16-reply-preview`：背景 `PickDelivery`（`Client delivery` / `Back to library` / `Pick from library` / 选片单列表行 / 5 步流程线 / 底部统计与 `Paste reply` 按钮）+ 弹窗 `Import pickbook reply`（`Which pick list` / option 行 / 说明 / 粘贴 textarea 英文 sample 占位 / `Parse` / hint / 预览卡 `✓ Keep: 3` `Retouch: 1` `Reject: 1` `Also linked to original and retouched: 3 extra` `Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)` / footer note / `Cancel` / `Confirm import`）；无残留中文 UI（fixture 数据 `冬日街拍选片` 等除外）、无溢出 / 裁切 / 重叠；若英文撑破（长提示行 / 预览卡 / 流程线）优先微调 en 译文（zh 不动）同步分片后重录这 2 张。

### 3.5 测试改动

- `src/shared/i18n/i18n.test.ts`：`toHaveLength(1416)` → `toHaveLength(1636)`（其余 0 改动）。
- 不新增测试文件（保持 101 文件）；用例 737 不变；无新增中文行。

---

## ④ 验收清单（施工交付 + 验收核对）

- [ ] 2 对分片（`flow-pick` 132 / `flow-export` 88；无 import、各 ≤170 非空）+ 入口 `zh-CN.ts` 19 非空 / `en-US.ts` 36 非空；`Object.keys(zhCN).length === 1636` 且 `enUS` key 集合一致；旧 1416 key 0 改动；新增 220 与 §3.1 六张表逐字一致（含 7 处特殊口径与前导 / 尾随空格）；zh / en 占位符一致；en 无 CJK / 撇号 / 中文标点；`i18n.test.ts` 1636。
- [ ] 6 个源文件 CJK 行归零：`PickDelivery` / `PickImportDialog` / `PickExportDialog` / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode`；`SAMPLE` 常量 0 引用；`PickDelivery` 的 `STATE_LABEL` 已改 `STATE_LABEL_KEY`、`daysAgo` / `listTimestamp` 加 `locale` 默认参数并传 `locale`；`POSITION_LABEL_KEY` 两张字面量映射存在且两弹窗不再读 `PICK_WATERMARK_POSITIONS[].label`；`EDGES` / naming / collision 改 `labelKey`；`DeliverMode` parts 拼接与旧 toast 逐字一致；`App.tsx` 0 diff。
- [ ] `npm test` 101 文件 / **737** 用例；`typecheck` 通过；`i18n.test.ts` 仅 key 数改动。
- [ ] `check-screenshots.mjs` 5 个替换点本地化 + 2 个 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 23 个；脚本非空 ≤1830。
- [ ] 中文 `npm run check:screenshots` → **26 场景 0 差异**，`tests/visual/baseline/` 0 改动（含 `manifest.json`）；`13` 允许既有日期差异。
- [ ] 英文 2 张单场景生成（`--update --locale en --scene 13-pick-export-pdf` / `--scene 16-reply-preview`）→ `baseline-en/` **23 张 PNG + manifest 23 条**，旧 21 张 PNG **0 diff**；`npm run check:screenshots:en` → **23 场景 0 差异**；人工复核新增 2 张无残留中文 UI、无溢出 / 裁切 / 重叠。
- [ ] `node scripts/check-i18n.mjs --update`：`scripts/i18n-baseline.json` 只降（移出 6 文件 / 216 行 → **216 文件 / 3,178 行**）；`npm run check:i18n` 与 `--self-test` 通过。
- [ ] `check:architecture`：非测试源码 **332** 文件（+4 分片）、快照 29 不变、新分片 ≤170、所有文件在 §3.3 上限内；`check:contrast` / `check:ui-guards` / `check:icon` 通过；`npm run build` 通过。
- [ ] 未迁文件 0 diff（§② 硬边界清单：App / 6-G4 / 6-H 范围 / 6-A–6-G2 已迁 / `main/**` / `shared/*` 其余 / `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）。
- [ ] 交付说明：commit hash、文件清单、行数前后（含 2 对分片非空）、`npm test` 文件 / 用例数、`i18n-baseline.json` 前后、英文新增 2 张字节与人工复核结论、6 个文件行数前后；**一个 commit**（「批次 6-G3」）；不建 `v*` tag、不 push、不归档。
- [ ] 观察记录（留 6-H / 6-G4）：`src/shared/pick.ts` 的 `PICK_WATERMARK_POSITIONS[].label` 仍为中文且 UI 已不读（6-H 清理）；`src/main/pickReply.ts` 的 `SECTION_RE` 只认中文分段标签，英文选片册 howto 的 `Keep: / Retouch: / Reject:` 回传暂无法解析（6-G3 仅翻译 `flow.pickimport.sample` 占位，不改解析器；6-H 复核）。
