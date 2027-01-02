# Delta 规格 · i18n（localize-workspace-dialogs）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-G4a · i18n 主链路第四批 a）。字典 1636 → **1985 key**（新增 349：`flow-equipment` 分片 106 + `flow-ai-tools` 分片 83 + `flow-maintenance` 分片 91 + `flow-kit` 分片 69），**新增 4 对纯数据分片** `zh|en/flow-equipment.ts`・`zh|en/flow-ai-tools.ts`・`zh|en/flow-maintenance.ts`・`zh|en/flow-kit.ts`（各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；业务弹窗 9 件 166 行 + 设备 2 件 121 行 + 组件图鉴 65 行 = 352 中文行 / 12 文件 CJK 归零；`EquipmentDialog` / `GearSearch` 共享 `flow.equipment.{category,sensor,spec}.*` 字面量映射，`specSummary` / `summary` / `toPlainText` 加 `locale: Locale = getLocale()` 默认参数；`SmartFilterDialog` / `AdviceDialog` 配额 `kind` 参数改 `quotaKind` key；**截图脚本 / 中英基线 0 改动**（英文仍 23 场景）；`check:i18n` 基线 216 文件 / 3,178 行 → **204 文件 / 2,826 行**。

---

## ADDED Requirements

### Requirement: 字典分片第六批（`flow-equipment` / `flow-ai-tools` / `flow-maintenance` / `flow-kit` 四对纯数据分片）

- **结构**：`src/shared/i18n/zh/{flow-equipment,flow-ai-tools,flow-maintenance,flow-kit}.ts`（`export const zhFlowEquipment / zhFlowAiTools / zhFlowMaintenance / zhFlowKit = { … } as const`，106 / 83 / 91 / 69 key，按 proposal §3.1 四张表顺序：`flow-equipment` = `flow.equipment.*` 88 → `flow.gearSearch.*` 18；`flow-ai-tools` = `flow.autoTag.*` 24 → `flow.smartFilter.*` 28 → `flow.advice.*` 25 → `flow.aiNotice.*` 6；`flow-maintenance` = `flow.autoBackup.*` 21 → `flow.selfHeal.*` 22 → `flow.rebuild.*` 19 → `flow.relocate.*` 21 → `flow.duplicates.*` 8；`flow-kit` = `flow.kit.*` 69）与 `en/{flow-equipment,flow-ai-tools,flow-maintenance,flow-kit}.ts`（`enFlowEquipment` / `enFlowAiTools` / `enFlowMaintenance` / `enFlowKit`，普通对象字面量，键序一一对应）；分片文件**无任何 import、无运行时代码**；既有 1636 key 与 16 对旧分片 0 改动。
- **入口**：`zh-CN.ts` 新增 4 个 `.ts` 后缀 import 并在 `zhCN` 行尾 spread（`...zhFlowEquipment, ...zhFlowAiTools, ...zhFlowMaintenance, ...zhFlowKit`，非空 19 → 23）；`en-US.ts` 同样加 4 个 import 与 4 行 spread（非空 36 → 44）；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式不变。
- **上限**：4 对分片各 ≤170 非空（预计 109 / 86 / 94 / 72 非空；R3 350 上限不放宽）；不动 `flow-projects`（161 非空）、`flow-pick`（135 非空）、`flow-export`（91 非空）等既有分片。
- **范围**：非测试源码 332 → **340**（+8 分片文件；测试文件数不变）。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`
- **THEN** `Object.keys(zhCN).length === 1985`、`Object.keys(enUS).length === 1985`，key 集合一致；`zhCN['flow.equipment.title'] === '设备与搭配'`、`enUS['flow.equipment.title'] === 'Gear and kits'`；`zhCN['flow.kit.focusSectionTitle'] === '焦点环样例'`、`enUS['flow.kit.focusSectionTitle'] === 'Focus ring example'`
- **WHEN** `npm run check:architecture` / `npm run build`
- **THEN** 入口与 8 个新分片均 ≤170 非空，非测试源码 340，快照 29 不变，`.ts` 后缀分片导入在 electron-vite 的 bundle 中可解析

### Requirement: 字典第十批 key（6-G4a 349 key）

- 全量以 proposal §3.1 四张表为准：`flow.equipment.*` 88（`category.*` 7 / `sensor.*` 2 / `spec.*` 5 + 单键 74，其中 `category.*` / `sensor.*` / `spec.*` 由 `EquipmentDialog` 与 `GearSearch` 共用）；`flow.gearSearch.*` 18；`flow.autoTag.*` 24；`flow.smartFilter.*` 28；`flow.advice.*` 25；`flow.aiNotice.*` 6；`flow.autoBackup.*` 21；`flow.selfHeal.*` 22；`flow.rebuild.*` 19；`flow.relocate.*` 21；`flow.duplicates.*` 8；`flow.kit.*` 69。
- 硬性口径：zh 值 = 迁移前源码字面量逐字（含 `…` `：` `；` `？` `「」` `·` `（` `）` `✓` `→` `↑↓`）；占位符 zh / en 同集合；en 无 CJK、无撇号、无中文标点；计数名词用 `(s)` 写法（`photo(s)` / `star(s)` / `file(s)` / `group(s)` / `version(s)` / `accessory(ies)`）。
- **特殊空白口径**（不得 trim / 改写）：① `flow.autoTag.intro` zh 含 `弱提示， 适合`（`，` 后 1 空格）与 `删除。 目前 {status}`（`。` 后 1 空格、`目前` 后 1 空格）；② `flow.autoTag.categoriesHint` zh `「AI 自动归类（…）」` 含 1 空格；③ `flow.relocate.intro` zh `EXIF 拍摄信息」` 含 1 空格；④ `flow.smartFilter.evaluatedBefore` zh/en 尾随 1 空格（`看了 {count} 张，命中 ` / `Checked {count} photo(s), matched `）+ `evaluatedAfter` zh/en 前导 1 空格（` 张` / ` photo(s)`）；⑤ 前导空格（zh 无 / en 有 1 空格）：`flow.equipment.usageUnmatchedNote`、`flow.smartFilter.loadedNote`、`flow.smartFilter.scopeNeed`、`flow.smartFilter.heavyNote`、`flow.gearSearch.manualName`；⑥ `flow.equipment.accessoryCount` zh/en 前导 1 空格（` + {count} 件配件` / ` + {count} accessory(ies)`）；⑦ `flow.duplicates.keepPrefix` zh/en 尾随 1 空格（`保留 · ` / `Keep · `）；⑧ en 尾随空格：`flow.smartFilter.scopeJoin`（`, and `）/ `flow.smartFilter.errorsSep`（`; `）/ `flow.advice.styleJoin`（`, `）；⑨ 前导 ` · `（zh/en）：`flow.autoTag.belowThreshold` / `flow.gearSearch.specFallback` / `flow.relocate.failedSuffix` / `flow.smartFilter.skippedNote`。
- 共享与配额参数：`flow.equipment.category.{body,lens,tripod,flash,light,gimbal,other}` / `sensor.{ff,compact}` / `spec.{ibis,noIbis,macro,stabilized,payload}` 由 `EquipmentDialog.tsx` 与 `GearSearch.tsx` 共用（两文件各自保留字面量映射表）；`flow.smartFilter.quotaKind`（zh `筛选` / en `Filter`）与 `flow.advice.quotaKind`（zh `建议` / en `Advice`）作为 `kind` 传入配额工具（zh 输出不变；en 下 `lib/aiQuota.ts` 仍中文 → 混排属过渡观察，6-G4b 迁移 lib 后消除）。
- 复用（同值不同 key 不合并）：`flow.equipment.category.lens`（PlanLine 镜头标签）、`flow.equipment.spec.ibis` / `spec.macro`（表单复选标签）、`flow.equipment.copyKit`（方案卡 title + 复制按钮）、`flow.equipment.save` / `saving`、`flow.selfHeal.resetAction`（模式选项 + 操作按钮）、`flow.autoTag.title`（加载 aria + 标题）/ `flow.autoTag.close`、`flow.autoBackup.title`（aria + 标题）、`flow.kit.delete`（IconButton aria + Menu 项）；与既有 `common.close` / `dialog.cancel` 同值并存。

#### Scenario: 双语取值与空白口径

- **WHEN** `translate('zh-CN', 'flow.autoTag.intro', { status: '使用 Chinese-CLIP · 已索引 24/24 张，已自动归类 3 张' })` 与不加参数检查
- **THEN** 渲染为 `用本地语义模型给照片做粗分类。实测不同类目的分数很接近，结果只作弱提示， 适合粗筛，别当权威标签；打出来的就是普通标签，能照常筛选和删除。 目前 使用 Chinese-CLIP · 已索引 24/24 张，已自动归类 3 张`（2 处折行空格与 `目前` 后空格保留）
- **WHEN** `translate('zh-CN', 'flow.smartFilter.evaluatedBefore', { count: 20 }) + '3' + translate('zh-CN', 'flow.smartFilter.evaluatedAfter')` / `translate('en-US', …)`
- **THEN** `看了 20 张，命中 3 张` / `Checked 20 photo(s), matched 3 photo(s)`
- **WHEN** `translate('en-US', 'flow.smartFilter.loadedNote')` / `translate('en-US', 'flow.equipment.accessoryCount', { count: 2 })` / `translate('en-US', 'flow.duplicates.keepPrefix')` / `translate('en-US', 'flow.gearSearch.manualName', { name: 'Zf' })`
- **THEN** 依次以 1 个前导空格（或尾随空格）为边界：` (first 30 from loaded photos)` / ` + 2 accessory(ies)` / `Keep · ` / ` "Zf"`

### Requirement: 设备 / AI 弹窗 / 维护弹窗 / 开发图鉴迁移（12 文件）

- **`EquipmentDialog.tsx`**（891 → ≤891，快照零余量）：压 lucide import 15 → 1 行抵消；`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY`（ff / compact；apsc / m43 保留字面量）字面量映射；`specSummary(item, locale: Locale = getLocale())` 走 `translate(locale, 'flow.equipment.spec.*')`；主组件 `const { t, locale } = useI18n()`、`GearForm` 独立组件 `const { t } = useI18n()`；88 key 全量替换（`planText` / `kitText` / `confirm` ×2 / 方案摘要行 `noBody` / `noLens` / `accessoryCount` / 全部表单字段与按钮）；DOM / 类名 / 交互不变。
- **`GearSearch.tsx`**（256 → ≤275）：`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY`；`summary(spec, locale: Locale = getLocale())`（`ibis` / `stabilized` → `flow.equipment.spec.stabilized`、`macro`、`payload { weight }`）；18 个 `flow.gearSearch.*` key（标题 / 副题 / 搜索 / 空态 / 已拥有 / 底栏 / `manual { suffix }` + `manualName { name }`）。
- **`AutoTagDialog.tsx`**（275 → ≤290）：`useI18n()`；24 key（`intro { status }` + `statusReady` / `statusLoading`；`resultLine { total, assigned, below }` + `belowThreshold { count }`；`preparing { current }`；`finished { assigned, total }` / `cleared { removed }` 等）。
- **`SmartFilterDialog.tsx`**（266 → ≤285）：`useI18n()`；`useAiQuotaHint` / `quotaHintForCapability` 第三参改 `t('flow.smartFilter.quotaKind')`；28 key（`confirmBody { count, hint }`；`scopeRating` / `scopeFolder` / `scopeJoin`；`viewCount { total, max, loaded, skipped }`；`noCandidates { scope }` + `scopeNeed { hint }`；`evaluatedBefore { count }` / `evaluatedAfter` 保留中间 `<span>`；`errorsSep`；`footerNote { count, heavy }` + `heavyNote`）。
- **`AdviceDialog.tsx`**（239 → ≤255）：`toPlainText(advice, locale: Locale = getLocale())` 走 `translate(locale, 'flow.advice.plain*')` + `styleJoin`；组件内 `const { t, locale } = useI18n()`；`useAiQuotaHint('photo.advice', 1, t('flow.advice.quotaKind'))`；`copy()` 传 `locale`；25 key 全量替换。
- **`AiDataNotice.tsx`**（40 → ≤50）：`useI18n()`；6 key（`localText` / `externalPrefix { line }` / `unknownFallback` / `tagLocal` / `tagExternal` / `tagUnknown`）。
- **`AutoBackupDialog.tsx`**（172 → ≤185）：`useI18n()`；`INTERVALS` 改 `labelKey: MessageKey`；21 key（`keepCount { count }`、`lastRun { value }` + `neverRun`）。
- **`SelfHealDialog.tsx`**（282 → ≤295）：`useI18n()`；`MODES` 改 `labelKey`（`modeBackup` / `modeRebuild` / `resetAction`）；`CONTEXT_TEXT` → `CONTEXT_KEY: Record<HealContext, MessageKey>`；22 key（`confirmResetTitle` / `confirmResetBody`、`externalBackup { name }` 等）。
- **`selfheal/RebuildSection.tsx`**（133 → ≤145）：`useI18n()`；`PHASE_TEXT` → `PHASE_KEY: Record<HealProgress['phase'], MessageKey>`；19 key（4 统计 `{ count }` 等）。
- **`RelocateDialog.tsx`**（237 → ≤250）：`useI18n()`；21 key（`finished { count, failed }` + `failedSuffix { count }`、`reuseLast { name }` 等）。
- **`DuplicatesDialog.tsx`**（105 → ≤115）：`useI18n()`；8 key（`summary { groups, total }`、`similarCount { count }`、`keepPrefix`）。
- **`dev/KitGallery.tsx`**（273 → ≤290）：`useI18n()`；`SELECT_OPTIONS` 改 `labelKey`；`menuIdle` / `menuSelected { label }`；69 key 全量替换；技术名 / `VARIANTS` 保留字面量。
- **未迁（0 diff）**：`App.tsx`、`Gallery` / `Lightbox` / `DetailPanel` / `Portrait*` / `inspector/*` / `hooks/useShortcuts` / `lib/{aiQuota,aiCost,aiScope,format,errorHint,urlImport}.ts` / `settings/useLlmSettings`（6-G4b / 6-H）；`src/main/**` / `shared/*` 其余 / `preload`。

#### Scenario: 中文默认态 12 文件文案一字不变

- **WHEN** 中文默认态操作设备与搭配 / 器材搜索 / 自动归类 / AI 智能筛选 / 后期建议 / AI 数据去向 / 自动备份 / 修复图库索引 / 用 XMP 重建 / 重新定位丢失文件 / 重复照片 / 组件图鉴
- **THEN** 全部文案与迁移前逐字一致（含 `specSummary` 的 `全画幅` / `机身防抖` / `无防抖` / `微距` / `防抖` / `承重 3kg`，`summary` 的 `防抖` / `微距` / `承重 3kg`，`toPlainText` 的 `后期建议 · …` / `修图方向：` / `参数建议：` / `- 曝光 0 → +0.3：…` / `风格参考：a、b`，`AutoTag` 折行空格、`SmartFilter` 的 `需 4 星及以上，且在选中的文件夹里` 与 `看了 20 张，命中 3 张`，`Relocate` 的 `已接回 3 张 · 失败 1` 等）；`specSummary(item)` / `summary(spec)` / `toPlainText(advice)` 不传 `locale` 时返回旧中文；`check:screenshots` 中文 26 场景 0 差异。

#### Scenario: 切换 English 后 12 文件界面英文（过渡态说明）

- **WHEN** `--locale en` 打开设备与搭配 / 器材搜索 / 自动备份 / 修复图库索引 / 重新定位 / 重复照片 / 自动归类 / AI 智能筛选 / 后期建议 / 组件图鉴
- **THEN** 可见界面文案全英文（`Gear and kits` / `My gear` / `Scenario kits` / `Search and add` / `Add gear` / `Replace model` / `Auto backup` / `Repair library index` / `Relocate missing files` / `Duplicate photos` / `Auto-tag` / `AI smart filter` / `Post-processing advice` / `Framepick · UI kit gallery` 等）
- **WHEN** `--locale en` 查看 AI 弹窗中的配额提示行（`hint.line`）
- **THEN** `flow.smartFilter.quotaKind` / `flow.advice.quotaKind` 传入 `Filter` / `Advice`，但 `lib/aiQuota.ts` 仍中文（6-G4b 范围）→ 该行呈中英混排属已知过渡态；6-G4b 迁移 `lib/{aiQuota,aiCost,aiScope}` 后消除

### Requirement: 截图零改动（6-G4a）

- `scripts/check-screenshots.mjs`（1823 非空 / 1884 行）**0 改动**；`SCENES` / `EN_SCENE_IDS`（23 个）不变；`tests/visual/baseline/`（26 张 PNG + `manifest.json`）与 `tests/visual/baseline-en/`（23 张 PNG + `manifest.json`）**0 改动**；本批 12 文件均不在 01–26 任一场景画面内。
- 验收复跑：`npm run check:screenshots` 26 场景 0 差异（`13` 允许既有日期差异）；`npm run check:screenshots:en` 23 场景 0 差异。

#### Scenario: 截图脚本与基线保持原样

- **WHEN** `git diff HEAD -- scripts/check-screenshots.mjs tests/visual` 与 `npm run check:screenshots` / `npm run check:screenshots:en`
- **THEN** diff 为空；中文 26 场景 0 差异、英文 23 场景 0 差异；基线 PNG / manifest 字节未动

---

## MODIFIED Requirements

### Requirement: 类型化字典（1636 key → 1985 key；入口 + 20 分片）

- 原：1636 key；入口 `zh-CN.ts` 19 / `en-US.ts` 36 非空 + `zh|en` 十六分片；非测试源码 332。
- 新：**1985 key**（追加 6-G4a 349）；入口 23 / 44 非空 + `zh|en` 二十分片（新 4 对 `flow-equipment` 106 / `flow-ai-tools` 83 / `flow-maintenance` 91 / `flow-kit` 69，均 ≤170 非空）；既有 1636 key 0 改动；`i18n.test.ts` key 数 1985；非测试源码 340。

### Requirement: `check:i18n` 基线下调（216 文件 / 3,178 行 → 204 文件 / 2,826 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 **12** 个文件 / **352** 行（`components/EquipmentDialog.tsx` 94 / `GearSearch.tsx` 27 / `AutoTagDialog.tsx` 28 / `SmartFilterDialog.tsx` 28 / `AdviceDialog.tsx` 18 / `AiDataNotice.tsx` 4 / `AutoBackupDialog.tsx` 21 / `SelfHealDialog.tsx` 21 / `components/selfheal/RebuildSection.tsx` 18 / `RelocateDialog.tsx` 20 / `DuplicatesDialog.tsx` 8 / `dev/KitGallery.tsx` 65）；8 个新分片不进基线；以实际为准（预期精确 **204 文件 / 2,826 行**）。

### Requirement: i18n 域硬约束（追加 6-G4a 条 17）

17. **6-G4a 约定**：业务弹窗 / 设备 / 组件图鉴迁移只换文案来源（`t()` / `translate(locale, …)`），不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；`EquipmentDialog` 与 `GearSearch` 共享 `flow.equipment.{category,sensor,spec}.*` key，各自保留 `CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` 字面量映射，`specSummary(item, locale = getLocale())` / `summary(spec, locale = getLocale())` 为纯函数（未传 `locale` 与旧版逐字一致），`AdviceDialog.toPlainText(advice, locale = getLocale())` 同理；`AutoBackupDialog` 的 `INTERVALS`、`SelfHealDialog` 的 `MODES` / `CONTEXT_KEY`、`RebuildSection` 的 `PHASE_KEY`、`KitGallery` 的 `SELECT_OPTIONS` 改 `labelKey` / `MessageKey` 字面量映射（I2）；`SmartFilterDialog` / `AdviceDialog` 配额 `kind` 参数改 `t('…quotaKind')`（zh `筛选` / `建议` 不变，`lib/aiQuota.ts` 不动，en 过渡态记观察）；空白口径（`flow.autoTag.intro` / `categoriesHint`、`flow.relocate.intro` 折行空格，`flow.smartFilter.evaluatedBefore` 尾随 + `evaluatedAfter` 前导，en 前导空格的 `usageUnmatchedNote` / `loadedNote` / `scopeNeed` / `heavyNote` / `manualName`，前导空格 `accessoryCount`，尾随空格 `keepPrefix`，en 尾随空格 `scopeJoin` / `errorsSep` / `styleJoin`，前导 ` · ` 的 `belowThreshold` / `specFallback` / `failedSuffix` / `skippedNote`）不得 trim；快照 4 文件上限 `EquipmentDialog` ≤891（零余量，压 lucide import 15 → 1 行）、`GearSearch` ≤275、`SelfHealDialog` ≤295、`KitGallery` ≤290；**截图脚本与两份基线 0 改动**；`App.tsx` / 6-G4b 范围（`Gallery` / `Lightbox` / `DetailPanel` / `Portrait*` / `inspector/*` / `useShortcuts` / `lib/{aiQuota,aiCost,aiScope}`）/ `lib/{format,errorHint,urlImport}` / `settings/useLlmSettings` 0 diff。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 4 对分片（`flow-equipment` 106 / `flow-ai-tools` 83 / `flow-maintenance` 91 / `flow-kit` 69，无 import、各 ≤170 非空）+ 入口 spread；`zhCN` / `enUS` 均 1985 key；既有 1636 key 0 改动；新增 349 与 proposal §3.1 四张表逐字一致（含全部折行 / 前导 / 尾随空格）；zh / en 占位符一致；en 无 CJK / 撇号 / 中文标点；`i18n.test.ts` 1985。
- [ ] 12 个源文件 CJK 行归零；`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` / `CONTEXT_KEY` / `PHASE_KEY` / `INTERVALS` labelKey / `SELECT_OPTIONS` labelKey 字面量映射；`specSummary` / `summary` / `toPlainText` 默认 `locale` 参数；`quotaKind` 替换；`App.tsx` / 6-G4b / 6-H 范围 0 diff；DOM / 类名 / 交互不变。
- [ ] `npm test` 101 文件 / 737 用例；`i18n.test.ts` 仅 key 数改动（1985）。
- [ ] 截图脚本与基线 0 改动；中文 26 场景 0 差异；英文 23 场景 0 差异。
- [ ] `check:i18n` 基线只降（204 文件 / 2,826 行）+ `--self-test`；`check:architecture`（340 非测试文件、快照 29 不上调、`EquipmentDialog` ≤891）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
