# 施工单 · localize-pick-and-export（批次 6-G3 · i18n 主链路第三批：选片交付 `PickDelivery` 79 + 回传导入 `PickImportDialog` 34 + 浏览页导出 `PickExportDialog` 自身 28 + 成品导出 `FinalsExportDialog` 47 + 草稿照片 `DraftPhotoPicker` 21 + `DeliverMode` 自身 7 = 216 行 / 6 文件 → 220 key / 2 对新分片 + 英文基线 21 → 23 场景）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 验收清单）、`tasks.md` 与 2 份 delta（`i18n` / `workspace-ux`）；写入前先读现状：`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/shared/i18n/zh|en/{flow-pickbook.ts,flow-cull.ts,flow-import.ts}`（6-G1 / 6-G2 样例）、`src/shared/pick.ts`（`PICK_WATERMARK_POSITIONS` 只读不改）、`src/renderer/src/components/{PickDelivery.tsx,PickImportDialog.tsx,PickExportDialog.tsx,FinalsExportDialog.tsx,DraftPhotoPicker.tsx}`、`src/renderer/src/features/shell/DeliverMode.tsx`、`src/renderer/src/hooks/useI18n.ts`、`src/renderer/src/lib/i18n.ts`、`scripts/check-screenshots.mjs`（`SCENES` L100–300、13 场景 L900–952、16 场景 L1648–1696）、`src/renderer/src/App.tsx`（仅核对调用点，勿改）、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`（`defaultNewFileLimit = 350`、快照只降不涨）。
> 基线：HEAD = **`0324740`**（6-G2 归档后）；工作区干净。实际：字典 1416 key（`zh-CN.ts` 17 非空 / `en-US.ts` 32 非空 + `zh|en` 十四分片，其中 `flow-projects` 161 / `flow-pickbook` 39 / `flow-cull` 59 / `flow-import` 71 非空）；6 文件非空 / 中文行：`PickDelivery.tsx` 600 / 79、`PickImportDialog.tsx` 243 / 34、`PickExportDialog.tsx` 391 / 28、`FinalsExportDialog.tsx` 440 / 47、`DraftPhotoPicker.tsx` 360 / 21、`DeliverMode.tsx` 202 / 7；`scripts/check-screenshots.mjs` 1821 非空（1882 行）；非测试源码 **328** 文件、快照 29 条（`PickDelivery.tsx` 600 / `PickExportDialog.tsx` 394 / `FinalsExportDialog.tsx` 440 / `DraftPhotoPicker.tsx` 360）；测试 **101 文件 / 737 用例**；中文截图 **26 场景** + 英文基线 **21 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **222 文件 / 3,394 行**；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有源码字面量逐字一致 → 中文 26 场景 0 差异，不重录）；新增 220 key 写 2 对纯数据分片（`flow-pick` 132 / `flow-export` 88，各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；`PickDelivery.tsx` 的 `daysAgo` / `listTimestamp` 加 `locale: Locale = getLocale()` 默认参数、`STATE_LABEL` 改 `STATE_LABEL_KEY`；两导出弹窗水印位置改 `POSITION_LABEL_KEY` 字面量映射（不读 `shared/pick.ts` 的 `.label`）；6 个源文件 CJK 行归零；`SAMPLE` 删除；快照 4 文件不涨（`PickDelivery` ≤600 / `FinalsExportDialog` ≤440 / `DraftPhotoPicker` ≤360 / `PickExportDialog` ≤394）；英文基线只单场景补 2 张（13 / 16）→ 23 场景，旧 21 张不重录；不迁 6-G4 / 6-H 范围；零新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`0324740`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对：
  - `SAMPLE` 全仓只被 `PickImportDialog.tsx` 引用（`grep -rn "SAMPLE" src scripts` 核对）；`STATE_LABEL` 只在 `PickDelivery.tsx`；`daysAgo` / `listTimestamp` 只在 `PickDelivery.tsx`（调用点 L504 / L311）；
  - `PICK_WATERMARK_POSITIONS` 消费点只有 `PickExportDialog.tsx`（L63 `find(...)?.label ?? '右下角'` + L250 option `item.label`）与 `FinalsExportDialog.tsx`（L344 option `item.label`）+ `src/shared/pick.ts`（定义，不改）；`PICK_WATERMARK_DEFAULT` 另被 `settings.ts` / 测试使用（不动）；
  - `PickDelivery.tsx` L176–198 `groups`（`label` / `hint`）、L240–252 `remove()` 的 `window.api.confirm(...)`、L364–368 详情时间行（含 `{' '}`）、L334–335 空态两行文本（JSX 折行合并为 1 个空格）、L563 `对方备注：` span 后紧接 `{selected.clientNote}`；
  - `PickImportDialog.tsx` L16–31 `SAMPLE` 模板原文、L149–151 option 行（`·{' '}` 换行）、L157–161 说明段（`{session.receivedAt ? \`，上次回传于 …\` : '，还没收到回传'}` + 下一行 `。重新导入会覆盖上一次结果。`）、L207–210 补修队列（`反查{' '}` 换行）、L220–223 对不上编号（两行文本）；
  - `PickExportDialog.tsx` 已有 `const { t } = useI18n()`（L38）与 6 处 `flow.pickbook.*`（L146 / L367 / L405 / L407 / L408）不动；L62–63 位置兜底 `'右下角'`；
  - `FinalsExportDialog.tsx` L27–33 `EDGES`、L157–163 mode 数组（`JPEG` / `PNG` / `WebP` / `原件复制`）、L229–233 naming 数组、L284–288 collision 数组、L372–380 说明段（`导出到所选文件夹；` + 两个条件片段）、L86–87 `extHint`；
  - `DraftPhotoPicker.tsx` L167–172 `save()` 内 `setError('至少保留一张照片')`、L25–28 JSDoc、L1–2 两行 react import；
  - `DeliverMode.tsx` L47 已有 `const { t } = useI18n()`；L170–176 `onNotify(\`浏览页已选 …\`)`、L202–206 `onNotify(\`已导出 …\`)`；L190 `pickExportNotice(result)` 不动；
  - `scripts/check-screenshots.mjs` 待改 5 处：L941、L1657、L1661、L1677、L1684（均为模板字符串内）；`SCENES` 13（L187–193）/ 16（L210–215）现状无 `en` 字段；16 场景输入文本 `'要：1、3-4；要修：5；不要：6'`（数据，不本地化）；
  - 不改代码；把核对结果写入交付说明。

## ① 字典分片与扩字典

- [ ] **T2 · 新增 2 对分片 + 扩字典（新增 220 key，总 1636 key）**：按 proposal §3.1 六张表逐字写入：
  1. **zh 分片（无任何 import、无运行时代码）**：`src/shared/i18n/zh/flow-pick.ts`（`export const zhFlowPick = { … } as const`，132 key，键序同表：`flow.pick.*` 74 → `flow.pickimport.*` 28 → `flow.draft.*` 23 → `flow.deliver.*` 7）；`zh/flow-export.ts`（`zhFlowExport`，88 key：`flow.pickexport.*` 33 → `flow.finals.*` 55）；逐字口径：`…` `：` `？` `「」` `·` `；` `（` `）` `✓` `×` 不得差；7 处特殊口径（§3.1）：`flow.pick.emptyBody` 句号后 1 个 ASCII 空格、`flow.pick.meta.replyNone` = `回传 还没收到`、`flow.finals.footerKeepMeta` / `footerStripMeta` 以 1 个空格开头、`flow.pickimport.sample` 为带 `\n` 转义的单行字符串、`flow.pick.meta.replyTimes` / `flow.pickimport.repliedSuffix` / `flow.pickexport.styleLogo` / `flow.deliver.part*` 4 条以 ` · ` 开头；
  2. **en 分片**：`src/shared/i18n/en/flow-pick.ts`（`enFlowPick`，普通对象字面量无 `as const`）/ `en/flow-export.ts`（`enFlowExport`），键序与 zh 一一对应，值按表 en 列逐字写入；en 无 CJK、**无撇号**、无中文标点；特殊：`flow.pick.clientNoteLabel` en `Client note: ` 尾随 1 个空格；`flow.deliver.exportFailed` en 以 1 个空格开头；`flow.finals.footerRename` / `footerSkip` en 以 1 个空格开头；`footerKeepMeta` / `footerStripMeta` en 以 1 个空格开头；计数名词 `(s)` 写法原样保留；
  3. **入口**：`zh-CN.ts` 加 2 个 `.ts` 后缀 import（`./zh/flow-pick.ts` / `./zh/flow-export.ts`）并在 `zhCN` 行尾 spread（`...zhFlowPick, ...zhFlowExport`，非空 17 → 19）；`en-US.ts` 同样加 2 个 import 与 2 行 spread（`...enFlowPick,` / `...enFlowExport`，32 → 36）；既有 1416 key 与旧 14 对分片 0 改动；
  4. **测试**：`src/shared/i18n/i18n.test.ts` 的 `toHaveLength(1416)` → `toHaveLength(1636)`；
  5. 自检：`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1636；`node -e "import('./src/shared/i18n/en-US.ts').then(m => console.log(Object.keys(m.enUS).length))"` → 1636；`npx tsc --noEmit` 通过（T3–T6 未完成前 I2 会报未使用 key，属预期）。

## ② 选片交付 / 回传 / 草稿照片

- [ ] **T3 · `components/PickDelivery.tsx`（600 → ≤600 非空；快照 600 零余量）**：
  - 按 proposal §3.2 A：加 `import { translate, type Locale, type MessageKey } from '@shared/i18n'` / `import { getLocale } from '../lib/i18n'` / `import { useI18n } from '../hooks/useI18n'`；**必须**把 lucide 多行 import（L2–13）压成 1 行抵消（−11 行）；
  - `STATE_LABEL` → `STATE_LABEL_KEY: Record<SessionState, MessageKey>`（3 个 `flow.pick.state.*` 字面量）；`daysAgo(timestamp, locale: Locale = getLocale())` 用 `translate`（`flow.pick.today` / `flow.pick.daysAgo { days }`）；`listTimestamp(session, locale: Locale = getLocale())` 用 `translate`（`flow.pick.time.reply` / `time.sent` / `time.updated`，`{ date: formatDate(...) }`）；
  - `ActionBadge` 内 `const { t } = useI18n()`；组件内 `const { t, locale } = useI18n()`；`groups` useMemo 改 `labelKey: STATE_LABEL_KEY.draft/.sent/.done` + `hint: t('flow.pick.group.*')`，依赖 `[sessions, t]`，渲染 `{t(group.labelKey)}`；
  - `remove()` 的 `window.api.confirm(t('flow.pick.confirmDeleteTitle'), t('flow.pick.confirmDeleteBody'))`；74 key 全量替换（§3.2 A 逐行清单，含 L310 `{session.client || t('flow.pick.noClient')} · {t('flow.pick.photoCount', …)} ·{' '}{listTimestamp(session, locale)}`、L334–335 整段 → `{t('flow.pick.emptyBody')}`、L364–368 保留 `{' '}` 与 `· ` 的 `meta.exported` / `time.updated` / `time.reply` / `meta.replyNone` / `meta.replyTimes`、L504 `daysAgo(selected.sentAt, locale)`）；
  - 纯函数默认参数、`FlowStep` / `pad3` / `stateOf` / 类名 / `data-*` / 交互不变；改完 `grep -n "[\u4e00-\u9fff]"`（或 `npm run check:i18n` 的 I3 明细）该文件 0 中文行；行数 ≤600。
- [ ] **T4 · `components/PickImportDialog.tsx`（243 → ≤245）+ `components/DraftPhotoPicker.tsx`（360 → ≤360；快照 360 零余量）**：
  - `PickImportDialog.tsx`：删除 `SAMPLE` 常量（L16–31）；加 `import { useI18n } from '../hooks/useI18n'`；组件内 `const { t } = useI18n()`；28 key 全量替换（§3.2 B：`placeholder={t('flow.pickimport.sample')}`；option 行 `{item.title} · {item.client || t('flow.pickimport.noClient')} · {t('flow.pickimport.photoCount', { count: item.photoCount })} · {formatDate(item.createdAt)}{item.receivedAt ? t('flow.pickimport.repliedSuffix') : ''}`；说明段按 `session.receivedAt` 二选一 `sessionInfo` / `sessionInfoNoReply`；`fixQueueNote` 传 `{ total, fix, keepRetouched }`；`unmatched` 传 `{ count, list: preview.unmatched.join(', ') }`）；`aria-labelledby` / Esc / 禁用条件不变；
  - `DraftPhotoPicker.tsx`：合并 L1–2 react import（−1）与压缩 L25–28 JSDoc 为 1 行（−3）抵消；加 `import { useI18n } from '../hooks/useI18n'`；组件内 `const { t } = useI18n()`；`setError(t('flow.draft.keepOne'))`；23 key 全量替换（§3.2 E：`SearchInput` 的 `ariaLabel` / `placeholder` 传 `t(...)`；`title={t('flow.draft.dragTitle', { name })}` / `title={t('flow.draft.addTitle', { name: item.name })}`；保存按钮 `{saving ? t('flow.draft.saving') : t('flow.draft.save', { count: picked.size })}`）；拖拽 / 排序逻辑不变；行数 ≤360。

## ③ 导出两弹窗

- [ ] **T5 · `components/PickExportDialog.tsx`（391 → ≤394）+ `components/FinalsExportDialog.tsx`（440 → ≤440；快照 440 零余量）**：
  - `PickExportDialog.tsx`：加 `import type { MessageKey } from '@shared/i18n'`；模块级 `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>`（5 个 `flow.pickexport.pos*` 字面量，1–3 行内写完）；L62–63 → `const positionLabel = t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`；option 文本 `{t(POSITION_LABEL_KEY[item.id])}`（`PICK_WATERMARK_POSITIONS` 仍用于迭代 id）；33 key 全量替换（§3.2 C）；6 处 `flow.pickbook.*` 与 `const { t } = useI18n()` 保持；行数 ≤394；
  - `FinalsExportDialog.tsx`：压缩 L3–10 `@shared/types` type import 为 1 行（−7）；加 `import { useI18n } from '../hooks/useI18n'` 与 `import type { MessageKey } from '@shared/i18n'`；组件内 `const { t } = useI18n()`；`EDGES` 改 `labelKey: MessageKey`（`flow.finals.edge.{origin,2560,2048,1600,1200}`）渲染 `{t(entry.labelKey)}`；`POSITION_LABEL_KEY`（5 个 `flow.finals.pos*` 字面量）；mode 数组 copy 项改 `labelKey: 'flow.finals.modeCopy'`（JPEG / PNG / WebP 保留 `label`）；naming / collision 数组全改 `labelKey`（`namingOriginal` / `namingPrefix` / `collisionRename` / `collisionSkip`）；`extHint` 末段 `t('flow.finals.extOriginal')`；`prefixExample` 传 `{ prefix: prefix.trim() || 'export', ext: extHint }`；L372–380 说明段按 §3.2 D 改 5 个 footer key（前导空格归属 §3.1 特殊口径 5）；55 key 全量替换；行数 ≤440。

## ④ 交付模式自身 + 截图脚本 / 基线 / 回归

- [ ] **T6 · `features/shell/DeliverMode.tsx`（202 → ≤225 非空）**：按 proposal §3.2 F（已有 `const { t } = useI18n()`，不新增 import）：
  - `PickImportDialog` `onApplied` → `onNotify(t('flow.deliver.applied', { count: result.keep + result.fix, fix: result.fix, parts: [unmatched ? t('flow.deliver.partUnmatched', { count }) : '', replyCount > 1 ? t('flow.deliver.partReplyTimes', { count }) : '', paired ? t('flow.deliver.partPaired', { count: result.paired }) : '', fixQueue ? t('flow.deliver.partFixQueue', { count: result.fixQueue.total }) : ''].join('') }))`；
  - `FinalsExportDialog` `onExported` → `onNotify(t('flow.deliver.exported', { count: result.count, folder: folderName(result.dir), failed: result.failed.length ? t('flow.deliver.exportFailed', { count: result.failed.length }) : '' }))`；
  - `pickExportNotice(result)` / 6 处 `flow.projects.*` / 其余渲染不变；`App.tsx` 0 diff。
- [ ] **T7 · 改 `scripts/check-screenshots.mjs`（1821 → ≤1830 非空）**：按 proposal §3.4 表改 5 个替换点：L941 `=== ${js(DICT['flow.pickexport.cancel'])}`；L1657 / L1661 `=== ${js(DICT['flow.pick.pasteReply'])}`；L1677 `=== ${js(DICT['flow.pickimport.parse'])}`；L1684 整条改 5 个 `tpl(...)` 断言（proposal §3.4 给出完整表达式，`keepCount 3` / `fixCount 1` / `rejectCount 1` / `pairedNote 3` / `fixQueueNote { total: 1, fix: 1, keepRetouched: 0 }`）；`SCENES` 给 `13-pick-export-pdf` / `16-reply-preview` 各加 `en: true`（`description` / `state` 0 改动）；§3.4「不改」清单保持原样（16 场景输入文本 / fixture 数据 / `'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` 等）。
- [ ] **T8 · 生成 / 复核基线 + 下调 `check:i18n` 基线**：
  - **中文**：不重录，`npm run check:screenshots` → **26 场景 0 差异**（`13-pick-export-pdf` 允许既有日期差异）；`git diff HEAD -- tests/visual/baseline/` 应为空；
  - **英文**：只单场景补 2 张（不重录旧 21 张）：`node scripts/check-screenshots.mjs --update --locale en --scene 13-pick-export-pdf`、`node scripts/check-screenshots.mjs --update --locale en --scene 16-reply-preview` → `tests/visual/baseline-en/` 新增 2 张 PNG + `manifest.json` 23 条（`locale: "en-US"`）；`git status tests/visual/baseline-en/` 旧 21 张 PNG 不得改动；人工复核 2 张（proposal §3.4 人工复核要点：无残留中文 UI（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；若英文撑破优先微调 en 译文并同步分片（zh 不动）后重录该场景）；
  - `npm run check:screenshots:en` → **23 场景 0 差异**（旧 21 张 0 差异）；
  - 代码 / 测试全部落定后 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` 只降（移出 6 文件 / 216 行 → **216 文件 / 3,178 行**）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T9 · 全套回归 + 交付**：
  - `typecheck` / `test`（101 文件 / 737）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**332** 非测试文件、快照 29 不上调、2 对新分片 ≤170、所有文件在 proposal §3.3 上限内）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 逐项确认 0 diff 清单（proposal §② 硬边界：App / 6-G4 / 6-H 范围 / 6-A–6-G2 已迁 / `main/**` / `shared/*` 其余（含 `shared/pick.ts`）/ `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）；
  - 交付说明：commit hash、文件清单、行数前后（含 2 对分片各自非空）、测试数（101 / 737）、英文新增 2 张字节 + manifest 大小 + 人工复核结论、`i18n-baseline.json` 前后、6 个源文件与非空行前后；走查记录（`--locale en` 实机场景 13 / 16 英文渲染）；**一个 commit**（「批次 6-G3」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 只迁本篇列出的文件：字典入口 + 4 个新分片、`i18n.test.ts`、`components/{PickDelivery.tsx,PickImportDialog.tsx,PickExportDialog.tsx,FinalsExportDialog.tsx,DraftPhotoPicker.tsx}`、`features/shell/DeliverMode.tsx`、`scripts/check-screenshots.mjs`（仅 5 个替换点 + 2 个 `en: true`）、`tests/visual/baseline-en/`（2 张新图 + manifest）、`scripts/i18n-baseline.json`。
- 不迁 6-G4 / 6-H 范围（proposal §② 硬边界清单）；`App.tsx` / `Gallery.tsx` / `DetailPanel.tsx` / `Lightbox.tsx` / `Portrait*` / `inspector/*` / `EquipmentDialog` / `GearSearch` / 其余弹窗 / `useShortcuts` / `lib/*` / `dev/KitGallery` / `settings/useLlmSettings` / `features/pickbook/*` / `features/projects/*` / `features/delivery/*` / `features/cull/*` / `hooks/useImport.ts` / `ImportDialog` 等 6-G2 已迁文件 / `src/main/**`（含 `pickReply.ts`、`pickbook/copy.ts`）/ `src/shared/pick.ts` 与 `src/shared/*` 其余 / `src/preload/**` 0 diff。
- 分片：只允许新增 `zh|en/flow-pick.ts`、`zh|en/flow-export.ts` 2 对 + 入口 import / spread；分片内不得有 import / 函数 / 运行时代码；`.ts` 后缀导入；不改架构守卫 350 上限、不改 `architecture-baseline.json`、不改 `check-i18n.mjs` / `check-screenshots.mjs` 的加载 / 构建 / 比较逻辑。
- 快照 29 条不上调；所有文件行数在 proposal §3.3 上限内；`PickDelivery` / `FinalsExportDialog` / `DraftPhotoPicker` 零余量，必须按 §3.2 压缩 import / 注释抵消新增行。
- 新代码 / 新测试无裸中文；`i18n.test.ts` 只改 key 数（1416 → 1636）；`check:i18n` 基线只降不涨。
- 中文 26 张基线 PNG + `manifest.json` 0 diff（不重录）；英文基线只含 `en: true` 场景（23 张：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26），旧 21 张 PNG 0 diff；fixture 数据（`冬日街拍选片` / 回传输入文本 `要：1、3-4；要修：5；不要：6` 等）保持原样。
- 不改 `lunaris:*` 键 / 6-A–6-G2 已定 key / 不引 `i18next`；零新依赖 / 不改 `package.json` / `package-lock.json` / `tsconfig.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
