# 施工单 · localize-workspace-dialogs（批次 6-G4a · i18n 主链路第四批 a：业务弹窗 9 件 166 行 + 设备 2 件 121 行 + 组件图鉴 `KitGallery` 65 行 = 352 行 / 12 文件 → 349 key / 4 对新分片；不涉及截图基线）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 验收清单）、`tasks.md` 与 2 份 delta（`i18n` / `workspace-ux`）；写入前先读现状：`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/shared/i18n/zh|en/{flow-pick.ts,flow-export.ts}`（6-G3 样例）、`src/renderer/src/components/{EquipmentDialog.tsx,GearSearch.tsx,AutoTagDialog.tsx,SmartFilterDialog.tsx,AdviceDialog.tsx,AiDataNotice.tsx,AutoBackupDialog.tsx,SelfHealDialog.tsx,RelocateDialog.tsx,DuplicatesDialog.tsx}`、`src/renderer/src/components/selfheal/RebuildSection.tsx`、`src/renderer/src/dev/KitGallery.tsx`、`src/renderer/src/hooks/useI18n.ts`、`src/renderer/src/lib/i18n.ts`、`src/renderer/src/lib/aiQuota.ts`（只读不改）、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`（`defaultNewFileLimit = 350`、快照只降不涨）。
> 基线：HEAD = **`974d9f0`**（6-G3 归档后）；工作区干净。实际：字典 1636 key（`zh-CN.ts` 19 非空 / `en-US.ts` 36 非空 + `zh|en` 十六分片）；12 文件非空 / 中文行：`EquipmentDialog.tsx` 891 / 94、`GearSearch.tsx` 256 / 27、`AutoTagDialog.tsx` 275 / 28、`SmartFilterDialog.tsx` 266 / 28、`AdviceDialog.tsx` 239 / 18、`AiDataNotice.tsx` 40 / 4、`AutoBackupDialog.tsx` 172 / 21、`SelfHealDialog.tsx` 282 / 21、`selfheal/RebuildSection.tsx` 133 / 18、`RelocateDialog.tsx` 237 / 20、`DuplicatesDialog.tsx` 105 / 8、`dev/KitGallery.tsx` 273 / 65；`scripts/check-screenshots.mjs` 1823 非空（1884 行，本批 0 改动）；非测试源码 **332** 文件、快照 29 条（`EquipmentDialog.tsx` 891 与当前非空相等＝零余量）；测试 **101 文件 / 737 用例**；中文截图 **26 场景** + 英文基线 **23 场景**（本批 0 改动）；`check:i18n` 基线 **216 文件 / 3,178 行**；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有源码字面量逐字一致；多行 JSX 折行空格与前导 / 尾随空格口径见 proposal §① / §3.1）；新增 349 key 写 4 对纯数据分片（`flow-equipment` 106 / `flow-ai-tools` 83 / `flow-maintenance` 91 / `flow-kit` 69，各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；`specSummary` / `summary` / `toPlainText` 加 `locale: Locale = getLocale()` 默认参数；`EquipmentDialog` & `GearSearch` 共享 `flow.equipment.{category,sensor,spec}.*` 9+ 项 key；`SmartFilterDialog` / `AdviceDialog` 的 `'筛选'` / `'建议'` 参数改 `quotaKind` key（lib 不动）；12 文件 CJK 行归零；`EquipmentDialog` 压 lucide import 15 → 1 行抵消（≤891）；**截图脚本 / 两份基线 / `SCENES` 0 改动**；不迁 6-G4b / 6-H 范围；零新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`974d9f0`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对：
  - `EquipmentDialog.tsx`：lucide import L3–17（15 非空行，可压 1 行）；`CATEGORY_LABEL` L39–47 / `SENSOR_LABEL` L61–66；`specSummary(item)` L72–98（模块级纯函数，`机身防抖/无防抖/微距/防抖/承重 ${payload}kg` 与传感器标签）；主组件 `EquipmentDialog` 与模块内独立组件 `GearForm`（L745 起，需各自 `useI18n()`，`GearForm` 含 分类/品牌/型号/卡口/画幅/数字标签/复选/备注/取消/保存/保存中…）；`window.api.confirm` L199 / L300；`planText` L239–256 / `kitText` L286–297 / `savePlanAsKit` L268–284 / L677；方案摘要行 L516–520（` +{' '}` 换行）；`＋ {text}` / `✓ {reason}` / `! {warning}` 等纯符号行不建 key；
  - `GearSearch.tsx`：`CATEGORY_LABEL` L18–26 / `SENSOR_LABEL` L40–45；`summary(spec)` L51–76（`spec.ibis` 与 `spec.stabilized` 均输出 `防抖`）；`summary(spec)` 调用点 L240（`? \` · ${summary(spec)}\` : ' · 参数可在手动模式补充'`）；底部手动按钮 L268（`手动填写{trimmed && mode === 'add' ? \`「${trimmed}」\` : ''}`）；
  - `SmartFilterDialog.tsx`：L58 `useAiQuotaHint(..., '筛选')` / L80 `quotaHintForCapability(..., '筛选')`；`scopeHint` L117–122（`.join('，且')`）；`viewCount` 行 L166–170；无候选 L187–193；`evaluated` 行 L210（含 `<span>`）；错误 `.join('；')` L214；底栏 L252–255；`confirm` L88–93；
  - `AdviceDialog.tsx`：`toPlainText` L19–33（模块级纯函数）；L41 `useAiQuotaHint('photo.advice', 1, '建议')`；`quotaHardTitle` title L244–248；
  - `AutoTagDialog.tsx`：多行 JSX L142–149（intro）+ L151–154（categoriesHint）+ L240–245（resultLine）；`onFinished` L92 / L112；confirm L102–105；`preparing` L217–219；
  - `AutoBackupDialog.tsx`：`INTERVALS` L12–17；`lastRun` L171；
  - `SelfHealDialog.tsx`：`MODES` L21–25 / `CONTEXT_TEXT` L27–31；reset 确认 L133–136；`新建空库` 同时出现在模式按钮 L24 与操作按钮 L290（共用 `resetAction`）；
  - `selfheal/RebuildSection.tsx`：`PHASE_TEXT` L5–10；进度行 L111–112（` · ${done}/${total}` 非中文保留）；
  - `RelocateDialog.tsx`：`onFinished` L80（含 ` · 失败 ${failed}`）；说明 L108–111（`EXIF\n拍摄信息` 折行空格）；底栏 L248；
  - `DuplicatesDialog.tsx`：`保留 · ` 前缀 L102（尾随空格）；摘要 L61；
  - `dev/KitGallery.tsx`：`SELECT_OPTIONS` L33–37；`menuMessage` L59；菜单项 L208–221（5 处 `已选择：…`）；`Section title/hint` 若干；`show(...)` 3 处 L249–255；`VARIANTS` / 技术 `title` 保留字面量；
  - `src/renderer/src/lib/aiQuota.ts` 只读不改（6-G4b 范围）；`App.tsx` 调用点只核对不改；`scripts/check-screenshots.mjs` 0 改动（12 文件不在 26 场景画面内）；
  - 不改代码；把核对结果写入交付说明。

## ① 字典分片与扩字典

- [ ] **T2 · 新增 4 对分片 + 扩字典（新增 349 key，总 1985 key）**：按 proposal §3.1 四张表逐字写入：
  1. **zh 分片（无任何 import、无运行时代码）**：`src/shared/i18n/zh/flow-equipment.ts`（`zhFlowEquipment`，106 key：`flow.equipment.*` 88 → `flow.gearSearch.*` 18）；`zh/flow-ai-tools.ts`（`zhFlowAiTools`，83：`flow.autoTag.*` 24 → `flow.smartFilter.*` 28 → `flow.advice.*` 25 → `flow.aiNotice.*` 6）；`zh/flow-maintenance.ts`（`zhFlowMaintenance`，91：`flow.autoBackup.*` 21 → `flow.selfHeal.*` 22 → `flow.rebuild.*` 19 → `flow.relocate.*` 21 → `flow.duplicates.*` 8）；`zh/flow-kit.ts`（`zhFlowKit`，69：`flow.kit.*`）；`<片>` 均 `export const … = { … } as const`，键序同表；
  2. **en 分片**：`en/{flow-equipment,flow-ai-tools,flow-maintenance,flow-kit}.ts`（`enFlowEquipment` / `enFlowAiTools` / `enFlowMaintenance` / `enFlowKit`，普通对象字面量无 `as const`），键序与 zh 一一对应，值按表 en 列逐字写入；en 无 CJK / 撇号 / 中文标点；**特殊空白逐字保留**：`flow.autoTag.intro` / `categoriesHint`、`flow.relocate.intro` 折行空格；`flow.smartFilter.evaluatedBefore` 尾随空格 + `evaluatedAfter` 前导空格；en 前导空格的 `flow.equipment.usageUnmatchedNote` / `flow.smartFilter.loadedNote` / `scopeNeed` / `heavyNote` / `flow.gearSearch.manualName`；前导空格的 `flow.equipment.accessoryCount`；尾随空格的 `flow.duplicates.keepPrefix`；en 尾随空格的 `flow.smartFilter.scopeJoin` / `errorsSep` / `flow.advice.styleJoin`；前导 ` · ` 的 `flow.autoTag.belowThreshold` / `flow.gearSearch.specFallback` / `flow.relocate.failedSuffix` / `flow.smartFilter.skippedNote`；
  3. **入口**：`zh-CN.ts` 加 4 个 `.ts` 后缀 import（`./zh/flow-equipment.ts` / `flow-ai-tools.ts` / `flow-maintenance.ts` / `flow-kit.ts`）并在 `zhCN` 行尾 spread（`...zhFlowEquipment, ...zhFlowAiTools, ...zhFlowMaintenance, ...zhFlowKit`，非空 19 → 23）；`en-US.ts` 加 4 个 import 与 4 行 spread（36 → 44）；既有 1636 key 与旧 16 对分片 0 改动；
  4. **测试**：`src/shared/i18n/i18n.test.ts` 的 `toHaveLength(1636)` → `toHaveLength(1985)`；
  5. 自检：`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1985；`en-US.ts` 同 → 1985；`npx tsc --noEmit` 通过（T3–T6 未全部落位前 I2 会报未使用 key，属预期）。

## ② 设备两文件

- [ ] **T3 · `components/EquipmentDialog.tsx`（891 → ≤891 非空；快照零余量）+ `components/GearSearch.tsx`（256 → ≤275）**：按 proposal §3.2 A / B：
  - `EquipmentDialog.tsx`：import `translate, type Locale, type MessageKey`（`@shared/i18n`）/ `getLocale`（`../lib/i18n`）/ `useI18n`（`../hooks/useI18n`）；**压缩 lucide import L3–17 为 1 行**（−14 行）抵消；`EquipmentDialog` 内 `const { t, locale } = useI18n()`、`GearForm` 内 `const { t } = useI18n()`；`CATEGORY_LABEL` → `CATEGORY_LABEL_KEY: Record<GearCategory, MessageKey>`（7 字面量）；`SENSOR_LABEL` → `SENSOR_LABEL_KEY: Record<string, MessageKey>`（`ff` / `compact` 2 字面量，`apsc` / `m43` 保留字面量）；`specSummary(item: GearSpec, locale: Locale = getLocale())` 走 `translate(locale, 'flow.equipment.spec.*')`（`ibis` / `noIbis` / `macro` / `stabilized` / `payload { weight }`）与 `SENSOR_LABEL_KEY`；88 key 全量替换（含 confirm ×2、`scenarioName` 兜底、`planText` / `kitText` 5 模板、方案摘要行 `noBody` / `noLens` / `accessoryCount`、`usageMatched` + `usageUnmatchedNote`、`filterAll { count }`、`shotCount { count }`、`score { score }`、`weightApprox { weight }`、`planName { scenario }`、`planTitle { scenario }`、GearForm 全部 label / 复选 / 按钮 / placeholder）；行数 ≤891；
  - `GearSearch.tsx`：import `translate, type Locale, type MessageKey` + `getLocale` + `useI18n`；`CATEGORY_LABEL` / `SENSOR_LABEL` 改 key 映射；`summary(spec: GearSpec, locale: Locale = getLocale())`（`ibis` / `stabilized` 都用 `flow.equipment.spec.stabilized`、`macro`、`payload { weight }`、传感器标签）；组件内 `const { t, locale } = useI18n()`；18 个 `flow.gearSearch.*` key（标题两分支、副题、关闭、搜索 aria / placeholder、全部、空态 2、已拥有 / 点击添加 title、`specFallback`、`ownedCount { count }`、`added`、底栏两分支、`manual { suffix }` + `manualName { name }`）；行数 ≤275。

## ③ AI 工具弹窗

- [ ] **T4 · `components/AutoTagDialog.tsx`（275 → ≤290）+ `components/SmartFilterDialog.tsx`（266 → ≤285）+ `components/AdviceDialog.tsx`（239 → ≤255）+ `components/AiDataNotice.tsx`（40 → ≤50）**：按 proposal §3.2 C / D / E / F：
  - `AutoTagDialog.tsx`：`useI18n()`；24 key（`intro { status }` + `statusReady { model, indexed, total, tagged }` / `statusLoading`；`categoriesHint`；`finished { assigned, total }`；`cleared { removed }`；`resultLine { total, assigned, below }` + `belowThreshold { count }`；`preparing { current }`（`current` = `progress.current ? \` · ${progress.current}\` : ''`）；`unindexedNote { count }`；`categoriesLabel { selected, total }`；按钮 / 进度 / footer）；
  - `SmartFilterDialog.tsx`：`useI18n()`；`useAiQuotaHint` / `quotaHintForCapability` 第三参改 `t('flow.smartFilter.quotaKind')`；28 key（`confirmTitle` / `confirmBody { count, hint }`（`hint` = `hint.line ? \`\\n\\n${hint.line}\` : ''`）；`scopeRating { rating }` / `scopeFolder` / `scopeJoin`；`viewCount { total, max, loaded, skipped }` + `loadedNote` + `skippedNote { count }`；`noCandidates { scope }` + `scopeNeed { hint }`；`evaluatedBefore { count }` / `evaluatedAfter`（保留中间 `<span className="text-[var(--accent-emphasis)]">{matched.length}</span>`）；`errorsSep`（`result.errors.join(t('flow.smartFilter.errorsSep'))`）；`footerNote { count, heavy }` + `heavyNote`；`runTitle { mod }`；`goSettings` / `close` / `apply` 等）；
  - `AdviceDialog.tsx`：import `translate, type Locale` + `getLocale` + `useI18n`；`toPlainText(advice: PhotoAdvice, locale: Locale = getLocale())` 走 `translate(locale, 'flow.advice.plain*')`（`plainTitle { summary }` / `plainDirections` / `plainParameters` / `plainParamLine { name, value, why }` / `plainStyleRefs { refs }` + `styleJoin`）；组件内 `const { t, locale } = useI18n()`；`useAiQuotaHint('photo.advice', 1, t('flow.advice.quotaKind'))`；`copy()` 调 `toPlainText(advice, locale)`；25 key 全量替换；
  - `AiDataNotice.tsx`：`useI18n()`；6 key（`localText` / `externalPrefix { line }` / `unknownFallback` / `tagLocal` / `tagExternal` / `tagUnknown`）。

## ④ 维护类弹窗与图鉴

- [ ] **T5 · `AutoBackupDialog.tsx`（172 → ≤185）+ `SelfHealDialog.tsx`（282 → ≤295）+ `selfheal/RebuildSection.tsx`（133 → ≤145）+ `RelocateDialog.tsx`（237 → ≤250）+ `DuplicatesDialog.tsx`（105 → ≤115）**：按 proposal §3.2 G / H / I / J / K：
  - `AutoBackupDialog.tsx`：`import type { MessageKey }` + `useI18n()`；`INTERVALS` 改 `Array<{ days: number; labelKey: MessageKey }>`（`everyDay` / `every3Days` / `weekly` / `biweekly`）；21 key（`keepCount { count }`、`lastRun { value }` + `neverRun`、`title` 兼 aria-label、`save` 等）；
  - `SelfHealDialog.tsx`：`MessageKey` + `useI18n()`；`MODES` 改 `labelKey`（`modeBackup` / `modeRebuild` / `resetAction`，`resetAction` 兼作模式选项与操作按钮）；`CONTEXT_TEXT` → `CONTEXT_KEY: Record<HealContext, MessageKey>`（`ctxCorrupt` / `ctxMissing` / `ctxManual`）；22 key（`confirmResetTitle` / `confirmResetBody`、`externalBackup { name }`、`restoring` / `restore`、`creating` / `resetAction` 等）；
  - `selfheal/RebuildSection.tsx`：`MessageKey` + `useI18n()`（`../../hooks/useI18n`）；`PHASE_TEXT` → `PHASE_KEY: Record<HealProgress['phase'], MessageKey>`（`flow.rebuild.phase*`）；19 key（4 统计 `{ count }` 等）；
  - `RelocateDialog.tsx`：`useI18n()`；21 key（`finished { count, failed }` + `failedSuffix { count }`、`reuseLast { name }`、`scanned` / `autoMatched` / `mapped` / `pending` / `unmatched` / `conflicts`、`moreHidden { count }`、`applyCount { count }` 等）；
  - `DuplicatesDialog.tsx`：`useI18n()`；8 key（`summary { groups, total }`、`similarCount { count }`、`keepPrefix` 尾随空格）。
- [ ] **T6 · `dev/KitGallery.tsx`（273 → ≤290）**：`import type { MessageKey }` + `useI18n()`；`SELECT_OPTIONS` 改 `labelKey` 并在组件内 `selectOptions = SELECT_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))` 供两处 `<Select>`；`menuMessage` 初值 `useState(() => t('flow.kit.menuIdle'))`，5 处 `setMenuMessage(t('flow.kit.menuSelected', { label: t('…') }))`（`menuCopyConfig` / `menuDefault` / `delete` / `menuExportConfig` / `menuImportConfig`）；菜单项 `label` / `aria-label` / `label` props `t()`；`Section title/hint`、按钮、IconButton aria、Field/FieldRow/SwitchRow、Select 示例、当前值、演示行、Modal / Toast（`show(t('flow.kit.toastCopied'))` / `show(t('flow.kit.toastSaved'), 'success')` / `show(t('flow.kit.toastError'), 'error')`）、SearchInput、焦点环段全部 `t()`；`VARIANTS` 与 `Button` 等技术名保留字面量；69 key 全量替换。

## ⑤ 守卫、基线、回归与交付

- [ ] **T7 · 确认零截图改动**：`scripts/check-screenshots.mjs` / `tests/visual/baseline*` / `SCENES` / `EN_SCENE_IDS` **0 diff**（不得改脚本与基线）；`npm run check:screenshots` → **26 场景 0 差异**（`13` 允许既有日期差异）；`npm run check:screenshots:en` → **23 场景 0 差异**；`git diff HEAD -- tests/visual scripts/check-screenshots.mjs` 为空。
- [ ] **T8 · 下调 `check:i18n` 基线**：代码 / 测试全部落定后 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` 只降（移出 **12** 个文件 / **352** 行 → **204 文件 / 2,826 行**，diff 只删 12 行）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T9 · 全套回归 + 交付**：
  - `typecheck` / `test`（101 文件 / 737）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**340** 非测试文件、快照 29 不上调、`EquipmentDialog` ≤891、4 对新分片 ≤115 / ≤90 / ≤100 / ≤80、所有文件在 proposal §3.3 上限内）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 逐项确认 0 diff 清单（proposal §② 硬边界：App / Gallery / Lightbox / DetailPanel / Portrait* / inspector / useShortcuts / lib `{aiQuota,aiCost,aiScope,format,errorHint,urlImport}` / `settings/useLlmSettings` / 6-A–6-G3 已迁 / `main/**` / `shared/*` 其余 / `check-screenshots.mjs` / `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）；
  - 交付说明：commit hash、文件清单、行数前后（含 4 对分片各自非空）、测试数（101 / 737）、`i18n-baseline.json` 前后、12 文件行数前后、中英截图复跑 0 差异结果；**一个 commit**（「批次 6-G4a」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 只迁本篇列出的文件：字典入口 + 8 个新分片、`i18n.test.ts`、`components/{EquipmentDialog,GearSearch,AutoTagDialog,SmartFilterDialog,AdviceDialog,AiDataNotice,AutoBackupDialog,SelfHealDialog,RelocateDialog,DuplicatesDialog}.tsx`、`components/selfheal/RebuildSection.tsx`、`dev/KitGallery.tsx`、`scripts/i18n-baseline.json`。
- 不迁 6-G4b / 6-H 范围（proposal §② 硬边界清单）；`App.tsx` / `Gallery.tsx` / `Lightbox.tsx` / `DetailPanel.tsx` / `Portrait*` / `inspector/*` / `hooks/useShortcuts.ts` / `lib/{aiQuota,aiCost,aiScope,format,errorHint,urlImport}.ts` / `settings/useLlmSettings.ts` / 6-A–6-G3 已迁文件 / `src/main/**` / `src/shared/*` 其余 / `src/preload/**` 0 diff。
- 分片：只允许新增 `zh|en/{flow-equipment,flow-ai-tools,flow-maintenance,flow-kit}.ts` 4 对 + 入口 import / spread；分片无 import / 函数 / 运行时代码；`.ts` 后缀导入；不改架构守卫 350 上限、不改 `architecture-baseline.json`、不改 `check-i18n.mjs` / `check-screenshots.mjs` 逻辑。
- 快照 29 条不上调；`EquipmentDialog.tsx` ≤891（靠压 lucide import 抵消）；所有文件行数在 proposal §3.3 上限内。
- 新代码 / 新测试无裸中文；`i18n.test.ts` 只改 key 数（1636 → 1985）；`check:i18n` 基线只降不涨。
- **截图脚本 / 中文 26 张 PNG + `manifest.json` / 英文 23 张 PNG + `manifest.json` 全部 0 改动**（不重录、不新增场景）。
- 不改 `lunaris:*` 键 / 6-A–6-G3 已定 key / 不引 `i18next`；零新依赖 / 不改 `package.json` / `package-lock.json` / `tsconfig.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
