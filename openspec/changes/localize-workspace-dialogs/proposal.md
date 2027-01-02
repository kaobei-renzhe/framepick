# Change 提案 · localize-workspace-dialogs（批次 6-G4a · i18n 主链路第四批 a：业务弹窗 9 件 166 行 + 设备 2 件 121 行 + 组件图鉴 `KitGallery` 65 行 = 352 行 / 12 文件 → 349 key / 4 对新增分片 `flow-equipment`・`flow-ai-tools`・`flow-maintenance`・`flow-kit`；不涉及截图基线）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P2 主链路第四批 a（6-G4 拆 a / b；主人 2027-01-02 指令「6-G4 先拆 a，b 等 6-G3 验收完」；6-G3 已验收 12/12 通过并归档 `974d9f0`）。本篇把**业务弹窗群**（`AutoTagDialog` 28 / `SmartFilterDialog` 28 / `AutoBackupDialog` 21 / `SelfHealDialog` 21 / `RelocateDialog` 20 / `AdviceDialog` 18 / `selfheal/RebuildSection` 18 / `DuplicatesDialog` 8 / `AiDataNotice` 4 = 166 行）+ **设备与器材**（`EquipmentDialog` 94 / `GearSearch` 27 = 121 行）+ **开发组件图鉴**（`dev/KitGallery` 65 行）共 **12 文件 / 352 中文行** 的裸中文全部迁入字典（**349 key**，4 对新增分片），zh 值与旧字面量逐字一致；本批**不涉及任何截图场景**（12 文件均不在 26 个中文场景画面内）→ 中文 26 场景 0 差异、英文仍 23 场景 0 差异（`tests/visual/baseline*` 与 `scripts/check-screenshots.mjs` 0 改动）。
> **6-G 拆法（2027-01-02 更新）**：6-G1 `localize-feature-copies` ✅（`eb11ff7` / `dd09a00` / `21fe5d5`）→ 6-G2 `localize-cull-and-import` ✅（`9e60f9c` / `d36b4bb` / `0324740`）→ 6-G3 `localize-pick-and-export` ✅（`95d1174` / `5c66d40` / `974d9f0`）→ **6-G4 拆 a / b**：**6-G4a `localize-workspace-dialogs`（本篇）** → 6-G4b（拟，待拆）`localize-workspace-core`（`App.tsx` 153 / `Gallery` 15 / `Lightbox` 36 / `DetailPanel` 2 / `PortraitWorkspace` 81 / `PortraitReview` 17 / `PortraitStatusCard` 6 / `inspector/*` 132 / `useShortcuts` 2 / `lib/{aiQuota 5,aiCost 2,aiScope 2}` = 16 文件 / 453 行；完工后 `02` / `03` / `04` 加英文 → 26/26 场景）→ 6-H `localize-content-data`（main 851 + `shared/pick.ts` 位置 label + `lib/format.ts` 色名 11 + `lib/errorHint` 关键词 6 + `settings/useLlmSettings` `'自定义'` 1 + 其余测试等）→ 6-I `i18n-acceptance`。**6-I 前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-G3 归档后 HEAD（**`974d9f0`**）；工作区干净；测试 **101 文件 / 737 用例**；字典 **1636 key**（入口 `zh-CN.ts` 19 非空 / `en-US.ts` 36 非空 + `zh|en` 十六分片，含 6-G3 新 2 片 `flow-pick` 135 / `flow-export` 91 非空）；`check:i18n` 基线 **216 文件 / 3,178 行**；中文截图 **26 场景** + 英文基线 **23 场景**（01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；非测试源码 **332** 文件、快照 29 条（其中 `EquipmentDialog.tsx` 891 与当前非空相等＝零余量）；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **6-G4 共 805 行 / 28 非测试文件，拆 a / b 两批**：a（本篇）先做自包含、无截图耦合的「弹窗群 + 设备 + 开发图鉴」12 文件 352 行；b（下一批）做 `App.tsx` + 图库 / 灯箱 / 人像 / 检查器 / 工具库 16 文件 453 行并把 `02` / `03` / `04` 加入英文基线（26/26 场景）。留在 6-H 的 renderer 中文仅数据 / 关键词：`lib/format.ts` 色名 11（`COLOR_OPTIONS` 数据）、`lib/errorHint.ts` 关键词 6、`settings/useLlmSettings.ts` `'自定义'` 1、`lib/urlImport.ts` 注释 1。
- **12 文件 352 中文行 → 349 key / 4 对纯数据分片（各 ≤170 非空）**：
  - `zh|en/flow-equipment.ts`（**106**）：`flow.equipment.*` 88（`EquipmentDialog` 74 + 两文件共享的类别 7 / 画幅 2 / 规格摘要 5）+ `flow.gearSearch.*` 18（`GearSearch` 自身；共享 `flow.equipment.{category,sensor,spec}.*`）；
  - `zh|en/flow-ai-tools.ts`（**83**）：`flow.autoTag.*` 24 + `flow.smartFilter.*` 28 + `flow.advice.*` 25 + `flow.aiNotice.*` 6；
  - `zh|en/flow-maintenance.ts`（**91**）：`flow.autoBackup.*` 21 + `flow.selfHeal.*` 22 + `flow.rebuild.*` 19 + `flow.relocate.*` 21 + `flow.duplicates.*` 8；
  - `zh|en/flow-kit.ts`（**69**）：`flow.kit.*`（`dev/KitGallery` 全部演示文案）。
  - 入口 `zh-CN.ts` 19 → **23** / `en-US.ts` 36 → **44**；字典 1636 → **1985 key**；4 对新分片非空约 109 / 86 / 94 / 72（均 ≤170；不动 `flow-projects` 161 / `flow-pick` 135 等近上限分片）；非测试源码 332 → **340**。
- **设备共享映射（两文件协同）**：`EquipmentDialog.tsx` 与 `GearSearch.tsx` 原本各自复制了 `CATEGORY_LABEL`（7 项：机身 / 镜头 / 三脚架 / 闪光灯 / 补光灯 / 云台 / 其它）与 `SENSOR_LABEL`（ff 全画幅 / compact 一英寸，apsc `APS-C` / m43 `M4/3` 非中文保留字面量）；本批统一共用 key 组 `flow.equipment.category.{body,lens,tripod,flash,light,gimbal,other}`、`flow.equipment.sensor.{ff,compact}`、`flow.equipment.spec.{ibis,noIbis,macro,stabilized,payload}`（5 个摘要片段：机身防抖 / 无防抖 / 微距 / 防抖 / 承重 {weight}kg；`GearSearch` 的 `spec.ibis` 与 `spec.stabilized` 都用 `spec.stabilized`「防抖」），两文件各自保留 `CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` 字面量映射（I2 要求字面量 key 出现在非模板源码；同一 key 被两文件引用合法，不新增第三个共享模块）。
- **两个模块级纯函数加 `locale` 默认参数**：`EquipmentDialog.tsx` 的 `specSummary(item: GearSpec, locale: Locale = getLocale())` 与 `GearSearch.tsx` 的 `summary(spec: GearSpec, locale: Locale = getLocale())` 改为 `translate(locale, 'flow.equipment.*')`（`SENSOR_LABEL_KEY` + `spec.*` 5 项 + 原有 `MP` / `fps` / `4K` / `mm` / `f/{aperture}` / `{payload}kg` 等非中文保留；`specSummary` 的 `承重 ${payload}kg` → `flow.equipment.spec.payload` `{ weight: payload }`）；`AdviceDialog.tsx` 的 `toPlainText(advice, locale: Locale = getLocale())` 同样 `translate(locale, 'flow.advice.plain*')`（5 个 plain key + `styleJoin`）。组件调用点传 `locale`。
- **`KitGallery.tsx`（dev 页）全量迁**：`SELECT_OPTIONS` 改 `{ value, labelKey: MessageKey }` 并在组件内映射 `label: t(o.labelKey)`；菜单选中消息用 `flow.kit.menuSelected` `{ label }`（`label` 取 `menuCopyConfig` / `menuDefault` / `delete` / `menuExportConfig` / `menuImportConfig`）；`menuMessage` 初始值 `useState(() => t('flow.kit.menuIdle'))`；Toast 演示 `show(t('flow.kit.toastCopied'))` / `show(t('flow.kit.toastSaved'), 'success')` / `show(t('flow.kit.toastError'), 'error')`；所有 `Section title/hint`、aria、占位符、按钮、弹层示例全 `t()`（技术名 `Button` / `IconButton` / `Field / FieldRow / SwitchRow` / `Select` / `Menu` / `Modal` / `Toast` / `SearchInput` 与 `primary` / `ghost` / `danger` / `danger-solid` 保留字面量）。
- **配额工具的中文参数**：`SmartFilterDialog` L58 / L80 的 `'筛选'` 与 `AdviceDialog` L41 的 `'建议'` 是传给 `useAiQuotaHint` / `quotaHintForCapability` 的 `kind` 参数（最终拼进 `lib/aiQuota.ts` 的中文句子）。为让两文件 CJK 行归零，分别加 `flow.smartFilter.quotaKind`（zh `筛选` / en `Filter`）与 `flow.advice.quotaKind`（zh `建议` / en `Advice`），调用处传 `t('…quotaKind')`（zh 输出不变）。**`lib/aiQuota.ts` 仍中文（6-G4b 范围）→ en 模式下 AI 弹窗内 `hint.line` 仍会出现中文句子，属已知过渡态（观察 1），6-G4b 迁移 `lib/{aiQuota,aiCost,aiScope}` 后自然全英文，本批不改 lib。**
- **zh 一个字都不能变**：字典 zh 值逐字来自现有源码（模板只把插值改 `{name}` 占位符；多行 JSX 文本按 JSX 折行规则合成 1 个空格已用 oxc + React SSR 逐条验证）。**特殊空白口径**：
  1. `flow.autoTag.intro` zh 含 2 处 JSX 折行空格：`…结果只作弱提示， 适合粗筛…`（`，` 后 1 空格）与 `…能照常筛选和删除。 目前 {status}`（`。` 后 1 空格、`目前` 后 1 空格）；`{status}` 传 `statusReady` 或 `statusLoading`；
  2. `flow.autoTag.categoriesHint` zh 含 `「AI 自动归类（自定义模型，最多 12 张）」`（`AI` 与 `自动归类` 间 1 空格，原 JSX 折行）；
  3. `flow.relocate.intro` zh 含 `EXIF 拍摄信息」`（1 空格，原 JSX 折行）；
  4. `flow.smartFilter.evaluatedBefore` zh `看了 {count} 张，命中 `（**尾随 1 空格**）/ en `Checked {count} photo(s), matched `（尾随 1 空格）；`flow.smartFilter.evaluatedAfter` zh ` 张` / en ` photo(s)`（**均前导 1 空格**，承接中间的 `<span>{matched.length}</span>`）；
  5. 前导空格（zh / en 均以 ` · ` 开头）：`flow.autoTag.belowThreshold`（` · {count} 张低于阈值` / ` · {count} below threshold`）、`flow.gearSearch.specFallback`（` · 参数可在手动模式补充` / ` · specs can be added in manual mode`）、`flow.relocate.failedSuffix`（` · 失败 {count}` / ` · {count} failed`）、`flow.smartFilter.skippedNote`（` · 已跳过 {count} 张（不在 AI 作用范围）` / ` · skipped {count} (outside the AI scope)`）；
  6. 前导空格（zh 无 / en 以 1 空格开头；因 zh 全角标点天然分隔、en 需空格）：`flow.equipment.usageUnmatchedNote`（zh `（其余没对上的会显示为未匹配）` / en ` (the rest that do not match appear as unmatched)`）、`flow.smartFilter.loadedNote`（zh `（从已加载的照片里取前 30 张）` / en ` (first 30 from loaded photos)`）、`flow.smartFilter.scopeNeed`（zh `（需要{hint}）` / en ` (requires {hint})`）、`flow.smartFilter.heavyNote`（zh `（量较大，会先确认）` / en ` (large batch; confirms first)`）、`flow.gearSearch.manualName`（zh `「{name}」` / en ` "{name}"`）；
  7. `flow.equipment.accessoryCount` zh ` + {count} 件配件` / en ` + {count} accessory(ies)`（**zh / en 均前导 1 空格**）；
  8. 尾随空格（zh / en 均）：`flow.duplicates.keepPrefix`（`保留 · ` / `Keep · `）；
  9. 尾随空格（仅 en）：`flow.smartFilter.scopeJoin`（zh `，且` / en `, and `）、`flow.smartFilter.errorsSep`（zh `；` / en `; `）、`flow.advice.styleJoin`（zh `、` / en `, `）。
- **模板拆法**：`flow.autoTag.resultLine` = `共 {total} 张 · 已归类 {assigned} 张{below}`（`below` 为 `belowThreshold` 或 `''`）；`flow.autoTag.preparing` = `准备类目向量{current}`（`current` = `progress.current ? \` · ${progress.current}\` : ''`）；`flow.autoTag.finished` = `自动归类完成 · {assigned}/{total} 张已归类`；`flow.smartFilter.viewCount` = `当前视图 {total} 张 · 本次最多看 {max} 张{loaded}{skipped}`；`flow.smartFilter.noCandidates` = `当前视图里没有符合 AI 作用范围的照片{scope}。可以先打星，或到「设置 → 语义搜图」放宽条件。`（`scope` = `scopeHint ? t('scopeNeed', { hint: scopeHint }) : ''`）；`flow.smartFilter.footerNote` = `只有点「开始筛选」才会发请求 · 这 {count} 张会多花一点时间{heavy}`；`flow.smartFilter.confirmBody` zh `这次要处理 {count} 张照片。{hint}确认继续吗？`（`hint` = `hint.line ? \`\\n\\n${hint.line}\` : ''`）/ en `This will process {count} photo(s).{hint} Continue?`；`flow.relocate.finished` = `已接回 {count} 张{failed}`；`flow.autoBackup.lastRun` = `上次自动备份：{value}`（`value` = `formatDate(...)` 或 `neverRun`）；`flow.equipment.*` 模板见 §3.2 A。
- **快照行数预算（`EquipmentDialog.tsx` 891 = 当前非空，零余量）**：压缩 lucide import（L3–17，15 非空行）为 1 行（−14）抵消新增 import（`translate, type Locale, type MessageKey` / `getLocale` / `useI18n` 3 行）与 2 个 `useI18n()`（`EquipmentDialog` 与模块内 `GearForm` 各 1）；其余文件远低于上限（最紧 `SelfHealDialog` 282 → ≤295、`KitGallery` 273 → ≤290）。
- **截图 0 改动**：12 文件（弹窗 / 设备 / 图鉴）均不在 26 个中文场景内，`scripts/check-screenshots.mjs`（1823 非空）与 `tests/visual/baseline/`、`tests/visual/baseline-en/` 全部 0 改动；验收仍复跑中文 26 场景与英文 23 场景确认 0 差异。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh/flow-equipment.ts`（约 109 非空）/ `zh/flow-ai-tools.ts`（约 86）/ `zh/flow-maintenance.ts`（约 94）/ `zh/flow-kit.ts`（约 72） | 4 个纯数据分片（无任何 import / 运行时代码，`as const`）：`zhFlowEquipment`（106 key）/ `zhFlowAiTools`（83）/ `zhFlowMaintenance`（91）/ `zhFlowKit`（69）；按 §3.1 四张表逐字写入 |
| **新增** `src/shared/i18n/en/flow-equipment.ts` / `en/flow-ai-tools.ts` / `en/flow-maintenance.ts` / `en/flow-kit.ts` | 英文分片（普通对象字面量、无 import）；键序与 zh 一一对应；en 无 CJK / 撇号 / 中文标点；特殊前导 / 尾随空格见 §3.1 |
| `src/shared/i18n/zh-CN.ts`（19 → **23** 非空） | 新增 4 个 `.ts` 后缀 import 并在 `zhCN` 行尾追加 `...zhFlowEquipment, ...zhFlowAiTools, ...zhFlowMaintenance, ...zhFlowKit`；既有 1636 key 0 改动 |
| `src/shared/i18n/en-US.ts`（36 → **44** 非空） | 同样加 4 个 import + 4 行 spread（`...enFlowEquipment,` / `...enFlowAiTools,` / `...enFlowMaintenance,` / `...enFlowKit`）；`Record<MessageKey, string>` 不变 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数断言 `1636` → **`1985`**（其余 0 改动） |
| `components/EquipmentDialog.tsx`（891 → **≤891**） | import + `useI18n()`（主组件 + `GearForm` 各 1）；压缩 lucide import 15 → 1 行抵消；`CATEGORY_LABEL` → `CATEGORY_LABEL_KEY`、`SENSOR_LABEL` → `SENSOR_LABEL_KEY`（ff / compact 2 项）；`specSummary(item, locale = getLocale())` 纯函数；88 key（§3.2 A） |
| `components/GearSearch.tsx`（256 → **≤275**） | import + `useI18n()`；`CATEGORY_LABEL` / `SENSOR_LABEL` 改 key 映射（共用 `flow.equipment.*` 9 项 + category 7）；`summary(spec, locale = getLocale())` 纯函数；18 个 `flow.gearSearch.*` key（§3.2 B） |
| `components/AutoTagDialog.tsx`（275 → **≤290**） | `useI18n()`；24 个 `flow.autoTag.*` key（§3.2 C） |
| `components/SmartFilterDialog.tsx`（266 → **≤285**） | `useI18n()`；28 个 `flow.smartFilter.*` key（§3.2 D；含 `quotaKind`） |
| `components/AdviceDialog.tsx`（239 → **≤255**） | import `translate, type Locale` + `getLocale` + `useI18n()`；`toPlainText(advice, locale = getLocale())`；25 个 `flow.advice.*` key（§3.2 E；含 `quotaKind`） |
| `components/AiDataNotice.tsx`（40 → **≤50**） | `useI18n()`；6 个 `flow.aiNotice.*` key（§3.2 F） |
| `components/AutoBackupDialog.tsx`（172 → **≤185**） | `useI18n()`；`INTERVALS` 改 `labelKey: MessageKey`；21 个 `flow.autoBackup.*` key（§3.2 G） |
| `components/SelfHealDialog.tsx`（282 → **≤295**） | `useI18n()` + `MessageKey`；`MODES` / `CONTEXT_TEXT` 改 `labelKey` / `CONTEXT_KEY` 字面量映射；22 个 `flow.selfHeal.*` key（§3.2 H） |
| `components/selfheal/RebuildSection.tsx`（133 → **≤145**） | `useI18n()` + `MessageKey`；`PHASE_TEXT` → `PHASE_KEY`；19 个 `flow.rebuild.*` key（§3.2 I） |
| `components/RelocateDialog.tsx`（237 → **≤250**） | `useI18n()`；21 个 `flow.relocate.*` key（§3.2 J） |
| `components/DuplicatesDialog.tsx`（105 → **≤115**） | `useI18n()`；8 个 `flow.duplicates.*` key（§3.2 K） |
| `dev/KitGallery.tsx`（273 → **≤290**） | `useI18n()` + `MessageKey`；`SELECT_OPTIONS` 改 `labelKey`；69 个 `flow.kit.*` key（§3.2 L） |
| `scripts/i18n-baseline.json` | `--update` 只降：移出 **12** 个文件 / **352** 行（`EquipmentDialog.tsx` 94、`GearSearch.tsx` 27、`AutoTagDialog.tsx` 28、`SmartFilterDialog.tsx` 28、`AdviceDialog.tsx` 18、`AiDataNotice.tsx` 4、`AutoBackupDialog.tsx` 21、`SelfHealDialog.tsx` 21、`RebuildSection.tsx` 18、`RelocateDialog.tsx` 20、`DuplicatesDialog.tsx` 8、`dev/KitGallery.tsx` 65）→ **204 文件 / 2,826 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁 6-G4b / 6-H 范围**：`App.tsx`（2431）/ `Gallery.tsx`（524）/ `Lightbox.tsx`（1061）/ `DetailPanel.tsx`（111）/ `PortraitWorkspace.tsx`（1024）/ `PortraitReview.tsx`（173）/ `PortraitStatusCard.tsx`（51）/ `components/inspector/*` 5 件（625 / 400 / 128 / 145 / 145）/ `hooks/useShortcuts.ts`（162）/ `lib/{aiQuota.ts,aiCost.ts,aiScope.ts}`（91 / 34 / 33）0 diff；`lib/{format,errorHint,urlImport}.ts` / `settings/useLlmSettings.ts` 0 diff；`src/main/**`（含 `gear.ts` 设备目录 / 场景数据）/ `src/shared/*` 其余（含 `shared/pick.ts`）/ `src/preload/**` 0 diff。
- **不改 6-A–6-G3 已迁文件**：`settings/**` / `Welcome` / 外壳 chrome（`TitleBar` / `ModeTabs` / `HelpDialog` / `Sidebar` / `Toolbar` / `LibrarySwitcher` / `paletteItems` / `CommandPalette` / `AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill` / `shared/menu.ts` / `lib/{errorHint,i18n,llmHint}.ts` / `ui/*`）/ `features/projects/*` / `features/delivery/*` / `features/pickbook/*` / `features/reliability/*` / `features/agent/*` / `features/cull/*` / `hooks/useImport.ts` / `components/{ImportDialog,ImportStatusCard,ResumeImportCard}.tsx` / `components/{PickDelivery,PickImportDialog,PickExportDialog,FinalsExportDialog,DraftPhotoPicker}.tsx` / `features/shell/DeliverMode.tsx` / 16 对旧分片 0 diff。
- **不改** `scripts/check-screenshots.mjs` / `tests/visual/**` / `shared/i18n/{index,intl}.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `scripts/check-ui-guards.mjs` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / README / 零新依赖 / 不改 config 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；分片无 import；`.ts` 后缀导入。
- **快照 29 条不上调**（`EquipmentDialog.tsx` 891 零余量必须按 §3.2 A 压缩 lucide import 抵消；其余文件按 §3.3 上限）；新分片各 ≤170 非空（≤115 / ≤90 / ≤100 / ≤80）。
- **不重录任何截图基线**：中文 26 张 PNG + `manifest.json` 0 diff；英文 23 张 PNG + `manifest.json` 0 diff；`SCENES` / `EN_SCENE_IDS` 23 个不变。
- **不建 `v*` tag、不 push、不归档**。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 349 个 key（总 1985）

> **落点**：既有 1636 key 一字不动；新增 349 key 写入 4 对纯数据分片：`zh|en/flow-equipment.ts`（**106**：`flow.equipment.*` 88 / `flow.gearSearch.*` 18）、`zh|en/flow-ai-tools.ts`（**83**：`flow.autoTag.*` 24 / `flow.smartFilter.*` 28 / `flow.advice.*` 25 / `flow.aiNotice.*` 6）、`zh|en/flow-maintenance.ts`（**91**：`flow.autoBackup.*` 21 / `flow.selfHeal.*` 22 / `flow.rebuild.*` 19 / `flow.relocate.*` 21 / `flow.duplicates.*` 8）、`zh|en/flow-kit.ts`（**69**：`flow.kit.*`）；每片 ≤170 非空；入口 `zh-CN.ts`（19 → 23）/ `en-US.ts`（36 → 44）只加 4 个 `.ts` 后缀 import + spread。

> 硬性口径：**zh 列必须与现有源码字面量逐字一致**（`…` `：` `；` `？` `「」` `·` `（` `）` `✓` `×` `→` 都不能差）；en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点（`…` `·` `—` `→` `✓` `↑↓` `×` `≤` 为语言中立符号可用）；占位符 zh / en 同集合（共 36 个：`{assigned}` `{below}` `{brand}` `{category}` `{count}` `{current}` `{failed}` `{groups}` `{heavy}` `{hint}` `{indexed}` `{label}` `{line}` `{loaded}` `{matched}` `{max}` `{mod}` `{model}` `{name}` `{rating}` `{refs}` `{removed}` `{scenario}` `{scope}` `{score}` `{selected}` `{size}` `{skipped}` `{status}` `{suffix}` `{summary}` `{tagged}` `{total}` `{value}` `{weight}` `{why}`，以 §3.1 表为准）；计数名词用 `(s)` 写法（`photo(s)` / `star(s)` / `file(s)` / `group(s)` / `version(s)` / `accessory(ies)` 等）。
> **空白特殊口径**（见 §①）：`flow.autoTag.intro` / `categoriesHint`、`flow.relocate.intro` 的折行空格；`flow.smartFilter.evaluatedBefore` 尾随空格 + `evaluatedAfter` 前导空格；`flow.equipment.usageUnmatchedNote` / `flow.smartFilter.loadedNote` / `scopeNeed` / `heavyNote` / `flow.gearSearch.manualName` 的 en 前导空格；`flow.equipment.accessoryCount` 前导空格；`flow.duplicates.keepPrefix` 尾随空格；`flow.smartFilter.scopeJoin` / `errorsSep` / `flow.advice.styleJoin` 的 en 尾随空格；前导 ` · ` 的 `belowThreshold` / `specFallback` / `failedSuffix` / `skippedNote`。**以上一律不得 trim。**
> 共享映射：`flow.equipment.category.*` / `sensor.*` / `spec.*` 由 `EquipmentDialog` 与 `GearSearch` 两文件共用（zh / en 各只有一份 key）；`flow.smartFilter.quotaKind` 与 `flow.advice.quotaKind` 为传给配额 lib 的 `kind` 参数。
> 复用（同值不同 key 不合并）：`flow.equipment.category.lens`（`镜头`）兼作 PlanLine 镜头标签；`flow.equipment.spec.ibis`（`机身防抖`）兼作表单复选标签；`flow.equipment.spec.macro`（`微距`）兼作镜头表单复选标签；`flow.equipment.copyKit`（`复制清单`）兼作方案卡 title 与复制按钮；`flow.equipment.save`（`保存`）兼作方案名保存与设备表单保存、`saving`（`保存中…`）；`flow.selfHeal.resetAction`（`新建空库`）兼作模式选项与操作按钮；`flow.autoTag.close`（`关闭`）兼作 aria-label 与按钮；`flow.autoTag.title`（`自动归类`）兼作加载态 aria-label 与标题；`flow.kit.delete`（`删除`）兼作 IconButton aria-label 与 Menu 项；`flow.autoBackup.title`（`自动备份`）兼作 aria-label 与标题；`flow.smartFilter.closeTitle` / `close` 与 `flow.advice.closeTitle` / `close` 各自独立；与既有 `common.close` / `dialog.cancel` 同值并存。

#### flow-equipment 分片 · flow.equipment.*（88）· flow.gearSearch.*（18）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.equipment.category.body` | `机身` | `Body` |
| `flow.equipment.category.lens` | `镜头` | `Lens` |
| `flow.equipment.category.tripod` | `三脚架` | `Tripod` |
| `flow.equipment.category.flash` | `闪光灯` | `Flash` |
| `flow.equipment.category.light` | `补光灯` | `Light` |
| `flow.equipment.category.gimbal` | `云台` | `Gimbal` |
| `flow.equipment.category.other` | `其它` | `Other` |
| `flow.equipment.sensor.ff` | `全画幅` | `Full frame` |
| `flow.equipment.sensor.compact` | `一英寸` | `1-inch` |
| `flow.equipment.spec.ibis` | `机身防抖` | `In-body stabilization` |
| `flow.equipment.spec.noIbis` | `无防抖` | `No stabilization` |
| `flow.equipment.spec.macro` | `微距` | `Macro` |
| `flow.equipment.spec.stabilized` | `防抖` | `Stabilized` |
| `flow.equipment.spec.payload` | `承重 {weight}kg` | `Payload {weight} kg` |
| `flow.equipment.confirmDeleteTitle` | `删除这件设备？` | `Delete this gear item?` |
| `flow.equipment.modelRequired` | `请填写设备型号` | `Enter a model name` |
| `flow.equipment.defaultScenario` | `拍摄` | `Shoot` |
| `flow.equipment.planTitle` | `{scenario}方案 · 拾帧` | `{scenario} plan · Framepick` |
| `flow.equipment.lineBody` | `机身：{brand} {model}` | `Body: {brand} {model}` |
| `flow.equipment.lineLens` | `镜头：{brand} {model}` | `Lens: {brand} {model}` |
| `flow.equipment.lineItem` | `{category}：{brand} {model}` | `{category}: {brand} {model}` |
| `flow.equipment.lineOptional` | `可选 {category}：{brand} {model}` | `Optional {category}: {brand} {model}` |
| `flow.equipment.lineWeight` | `总重：约 {weight} kg` | `Total weight: about {weight} kg` |
| `flow.equipment.copyFailed` | `复制失败，请手动选择文本` | `Copy failed; select the text manually` |
| `flow.equipment.planName` | `{scenario}方案` | `{scenario} plan` |
| `flow.equipment.confirmDeleteKit` | `删除这套方案？` | `Delete this kit?` |
| `flow.equipment.title` | `设备与搭配` | `Gear and kits` |
| `flow.equipment.tabGear` | `我的设备` | `My gear` |
| `flow.equipment.tabPlan` | `场景搭配` | `Scenario kits` |
| `flow.equipment.close` | `关闭` | `Close` |
| `flow.equipment.usageMatched` | `已匹配 {matched} / {total} 张带 EXIF 的照片` | `Matched {matched} / {total} photos with EXIF` |
| `flow.equipment.usageUnmatchedNote` | `（其余没对上的会显示为未匹配）` | ` (the rest that do not match appear as unmatched)` |
| `flow.equipment.searchAria` | `搜索我的设备` | `Search my gear` |
| `flow.equipment.searchPlaceholder` | `搜索我的设备…` | `Search my gear…` |
| `flow.equipment.searchAdd` | `搜索添加` | `Search and add` |
| `flow.equipment.manualTitle` | `型号不在目录里时，手动录入参数` | `Enter parameters manually when the model is not in the catalog` |
| `flow.equipment.manual` | `手动录入` | `Enter manually` |
| `flow.equipment.filterAll` | `全部 {count}` | `All {count}` |
| `flow.equipment.emptyNoMatch` | `没有匹配的设备` | `No matching gear` |
| `flow.equipment.emptyNone` | `还没有这类设备` | `No gear of this type yet` |
| `flow.equipment.emptyAdd` | `搜索型号添加` | `Search a model to add` |
| `flow.equipment.noSpec` | `未填写参数` | `No specs yet` |
| `flow.equipment.shotCount` | `已拍 {count} 张` | `Shot {count} photo(s)` |
| `flow.equipment.replaceTitle` | `更换型号（搜索）` | `Replace model (search)` |
| `flow.equipment.deleteTitle` | `删除` | `Delete` |
| `flow.equipment.myKits` | `我的方案` | `My kits` |
| `flow.equipment.deleteKitTitle` | `删除方案` | `Delete kit` |
| `flow.equipment.noBody` | `无机身` | `No body` |
| `flow.equipment.noLens` | `无镜头` | `No lens` |
| `flow.equipment.accessoryCount` | ` + {count} 件配件` | ` + {count} accessory(ies)` |
| `flow.equipment.copied` | `✓ 已复制到剪贴板` | `✓ Copied to clipboard` |
| `flow.equipment.missingBase` | `还缺少基础设备` | `Missing core gear` |
| `flow.equipment.goAdd` | `去添加设备` | `Add gear` |
| `flow.equipment.tagPrimary` | `首选` | `Primary` |
| `flow.equipment.tagBackup` | `备选` | `Backup` |
| `flow.equipment.score` | `匹配度 {score}` | `Match {score}` |
| `flow.equipment.noLensAvailable` | `无可用镜头` | `No lens available` |
| `flow.equipment.tagRequired` | `必带` | `Required` |
| `flow.equipment.tagOptional` | `可选` | `Optional` |
| `flow.equipment.fieldWeight` | `重量` | `Weight` |
| `flow.equipment.weightApprox` | `约 {weight} kg` | `About {weight} kg` |
| `flow.equipment.copiedShort` | `已复制` | `Copied` |
| `flow.equipment.copyKit` | `复制清单` | `Copy list` |
| `flow.equipment.kitNamePlaceholder` | `方案名称` | `Kit name` |
| `flow.equipment.save` | `保存` | `Save` |
| `flow.equipment.saveAsKit` | `存为方案` | `Save as kit` |
| `flow.equipment.editTitle` | `编辑设备` | `Edit gear` |
| `flow.equipment.addTitle` | `添加设备` | `Add gear` |
| `flow.equipment.fieldCategory` | `分类` | `Category` |
| `flow.equipment.fieldBrand` | `品牌` | `Brand` |
| `flow.equipment.fieldModel` | `型号` | `Model` |
| `flow.equipment.fieldMount` | `卡口` | `Mount` |
| `flow.equipment.fieldSensor` | `画幅` | `Sensor` |
| `flow.equipment.fieldMegapixels` | `像素（MP）` | `Megapixels (MP)` |
| `flow.equipment.fieldBurst` | `连拍（张/秒）` | `Burst (photos/sec)` |
| `flow.equipment.fieldWeightG` | `重量（g）` | `Weight (g)` |
| `flow.equipment.fieldVideo4k` | `支持 4K` | `Supports 4K` |
| `flow.equipment.fieldAperture` | `最大光圈` | `Max aperture` |
| `flow.equipment.fieldFocalMin` | `最短焦距` | `Min focal length` |
| `flow.equipment.fieldFocalMax` | `最长焦距` | `Max focal length` |
| `flow.equipment.fieldLensStabilized` | `镜头防抖` | `Lens stabilization` |
| `flow.equipment.fieldPayload` | `承重（kg）` | `Payload (kg)` |
| `flow.equipment.fieldOwnWeight` | `自重（g）` | `Own weight (g)` |
| `flow.equipment.fieldPower` | `功率 / GN` | `Power / GN` |
| `flow.equipment.fieldNote` | `备注` | `Note` |
| `flow.equipment.notePlaceholder` | `选填，比如购买时间、成色` | `Optional, e.g. purchase date or condition` |
| `flow.equipment.cancel` | `取消` | `Cancel` |
| `flow.equipment.saving` | `保存中…` | `Saving…` |
| `flow.gearSearch.titleReplace` | `更换型号` | `Replace model` |
| `flow.gearSearch.titleAdd` | `添加设备` | `Add gear` |
| `flow.gearSearch.subtitle` | `搜索型号，参数自动带出` | `Search a model; specs fill in automatically` |
| `flow.gearSearch.close` | `关闭` | `Close` |
| `flow.gearSearch.searchAria` | `搜索器材型号或品牌` | `Search gear model or brand` |
| `flow.gearSearch.searchPlaceholder` | `输入型号或品牌，比如 Zf、24-70、三脚架…` | `Enter a model or brand, e.g. Zf, 24-70, tripod…` |
| `flow.gearSearch.filterAll` | `全部` | `All` |
| `flow.gearSearch.empty` | `没有匹配的设备` | `No matching gear` |
| `flow.gearSearch.emptyHint` | `换个关键词，或用下面的「手动填写」直接建一条` | `Try another keyword, or use "Fill in manually" below to create one directly` |
| `flow.gearSearch.titleOwned` | `已经在我的设备里了` | `Already in my gear` |
| `flow.gearSearch.titleAddItem` | `点击添加` | `Click to add` |
| `flow.gearSearch.specFallback` | ` · 参数可在手动模式补充` | ` · specs can be added in manual mode` |
| `flow.gearSearch.ownedCount` | `已有 {count} 张` | `{count} photo(s) already` |
| `flow.gearSearch.added` | `已添加` | `Added` |
| `flow.gearSearch.footerReplace` | `选一个型号会覆盖参数，备注保留` | `Picking a model overwrites the specs; notes are kept` |
| `flow.gearSearch.footerAdd` | `回车可直接选第一条` | `Press Enter to pick the first item directly` |
| `flow.gearSearch.manual` | `手动填写{suffix}` | `Fill in manually{suffix}` |
| `flow.gearSearch.manualName` | `「{name}」` | ` "{name}"` |

#### flow-ai-tools 分片 · flow.autoTag.*（24）· flow.smartFilter.*（28）· flow.advice.*（25）· flow.aiNotice.*（6）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.autoTag.title` | `自动归类` | `Auto-tag` |
| `flow.autoTag.loading` | `读取设置…` | `Loading settings…` |
| `flow.autoTag.finished` | `自动归类完成 · {assigned}/{total} 张已归类` | `Auto-tagging complete · {assigned}/{total} photo(s) tagged` |
| `flow.autoTag.confirmTitle` | `清除自动归类？` | `Clear auto-tags?` |
| `flow.autoTag.confirmBody` | `只会移除自动生成的分类标签，手动添加的标签不受影响。` | `Only auto-generated category tags are removed; manually added tags stay unaffected.` |
| `flow.autoTag.cleared` | `已清除 {removed} 张照片的自动归类` | `Cleared auto-tags from {removed} photo(s)` |
| `flow.autoTag.close` | `关闭` | `Close` |
| `flow.autoTag.intro` | `用本地语义模型给照片做粗分类。实测不同类目的分数很接近，结果只作弱提示， 适合粗筛，别当权威标签；打出来的就是普通标签，能照常筛选和删除。 目前 {status}` | `Roughly categorizes photos with the local semantic model. In practice scores across categories are close, so the result is only a weak hint for coarse filtering, not authoritative tags; the output is ordinary tags you can filter and delete as usual. Now: {status}` |
| `flow.autoTag.statusReady` | `使用 {model} · 已索引 {indexed}/{total} 张，已自动归类 {tagged} 张` | `{model} · indexed {indexed}/{total}, auto-tagged {tagged}` |
| `flow.autoTag.statusLoading` | `正在读取…` | `Loading…` |
| `flow.autoTag.categoriesHint` | `类目可在「设置 → 语义搜图」里增删；本机零样本分类免费、离线。想更准，选中少量照片后用工具栏的「AI 自动归类（自定义模型，最多 12 张）」。` | `Categories can be added or removed in Settings → Semantic search; zero-shot classification runs locally, free and offline. For better results, select a few photos and use "AI auto-tagging (custom model, up to 12 photos)" in the toolbar.` |
| `flow.autoTag.unindexedNote` | `还有 {count} 张没索引，不会参与分类。先在侧栏点「语义搜图」补齐。` | `{count} photo(s) are not indexed yet and will not take part in tagging. Click "Semantic search" in the sidebar to fill in.` |
| `flow.autoTag.thresholdLabel` | `判定阈值` | `Decision threshold` |
| `flow.autoTag.thresholdHint` | `越高越严格；默认 0.40，只保留相对有把握的` | `Higher is stricter; default 0.40 keeps only relatively confident matches` |
| `flow.autoTag.categoriesLabel` | `参与分类的类目（{selected}/{total}）` | `Categories to tag ({selected}/{total})` |
| `flow.autoTag.preparing` | `准备类目向量{current}` | `Preparing category vectors{current}` |
| `flow.autoTag.classifying` | `正在归类照片` | `Classifying photos` |
| `flow.autoTag.progressLabel` | `自动归类进度` | `Auto-tagging progress` |
| `flow.autoTag.resultLine` | `共 {total} 张 · 已归类 {assigned} 张{below}` | `{total} photo(s) in all · {assigned} tagged{below}` |
| `flow.autoTag.belowThreshold` | ` · {count} 张低于阈值` | ` · {count} below threshold` |
| `flow.autoTag.footerNote` | `每张照片只归到一个最像的分类。可重复运行，不会重复打标签。` | `Each photo goes to its single best-matching category. Safe to run repeatedly; tags are not duplicated.` |
| `flow.autoTag.clear` | `清除自动归类` | `Clear auto-tags` |
| `flow.autoTag.classifyingBusy` | `分类中…` | `Classifying…` |
| `flow.autoTag.start` | `开始分类` | `Start tagging` |
| `flow.smartFilter.confirmTitle` | `这次 AI 筛选会多花一点时间` | `This AI filter will take a little longer` |
| `flow.smartFilter.confirmBody` | `这次要处理 {count} 张照片。{hint}确认继续吗？` | `This will process {count} photo(s).{hint} Continue?` |
| `flow.smartFilter.quotaKind` | `筛选` | `Filter` |
| `flow.smartFilter.scopeRating` | `需 {rating} 星及以上` | `At least {rating} star(s)` |
| `flow.smartFilter.scopeFolder` | `在选中的文件夹里` | `In the selected folders` |
| `flow.smartFilter.scopeJoin` | `，且` | `, and ` |
| `flow.smartFilter.title` | `AI 智能筛选` | `AI smart filter` |
| `flow.smartFilter.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.smartFilter.close` | `关闭` | `Close` |
| `flow.smartFilter.inputAria` | `描述想筛选的照片` | `Describe the photos to filter` |
| `flow.smartFilter.placeholder` | `用一句话描述要挑哪些图，比如：画面里有海、低饱和冷色调、主体清晰不手抖` | `Describe in one sentence which photos to pick, e.g. seaside scenes, low-saturation cool tones, sharp subject without shake` |
| `flow.smartFilter.viewCount` | `当前视图 {total} 张 · 本次最多看 {max} 张{loaded}{skipped}` | `{total} in current view · at most {max} checked this time{loaded}{skipped}` |
| `flow.smartFilter.loadedNote` | `（从已加载的照片里取前 30 张）` | ` (first 30 from loaded photos)` |
| `flow.smartFilter.skippedNote` | ` · 已跳过 {count} 张（不在 AI 作用范围）` | ` · skipped {count} (outside the AI scope)` |
| `flow.smartFilter.runTitle` | `开始筛选（{mod}+Enter）` | `Start filtering ({mod}+Enter)` |
| `flow.smartFilter.filtering` | `筛选中…` | `Filtering…` |
| `flow.smartFilter.start` | `开始筛选` | `Start filtering` |
| `flow.smartFilter.noCandidates` | `当前视图里没有符合 AI 作用范围的照片{scope}。可以先打星，或到「设置 → 语义搜图」放宽条件。` | `No photos in the current view fall within the AI scope{scope}. Star some photos first, or relax the scope in Settings → Semantic search.` |
| `flow.smartFilter.scopeNeed` | `（需要{hint}）` | ` (requires {hint})` |
| `flow.smartFilter.evaluatedBefore` | `看了 {count} 张，命中 ` | `Checked {count} photo(s), matched ` |
| `flow.smartFilter.evaluatedAfter` | ` 张` | ` photo(s)` |
| `flow.smartFilter.errorsSep` | `；` | `; ` |
| `flow.smartFilter.noMatch` | `这批里没有符合规则的图。可以换个说法，或先把候选范围缩小再筛。` | `No photos in this batch match the rule. Try rephrasing, or narrow the candidates before filtering.` |
| `flow.smartFilter.noReason` | `模型没有给出理由` | `No reason given by the model` |
| `flow.smartFilter.footerNote` | `只有点「开始筛选」才会发请求 · 这 {count} 张会多花一点时间{heavy}` | `Requests are sent only when "Start filtering" is clicked · these {count} photo(s) may take a little longer{heavy}` |
| `flow.smartFilter.heavyNote` | `（量较大，会先确认）` | ` (large batch; confirms first)` |
| `flow.smartFilter.goSettings` | `去设置` | `Open settings` |
| `flow.smartFilter.apply` | `只看这些` | `Show only these` |
| `flow.advice.plainTitle` | `后期建议 · {summary}` | `Post-processing advice · {summary}` |
| `flow.advice.plainDirections` | `修图方向：` | `Editing directions:` |
| `flow.advice.plainParameters` | `参数建议：` | `Suggested settings:` |
| `flow.advice.plainParamLine` | `- {name} {value}：{why}` | `- {name} {value}: {why}` |
| `flow.advice.plainStyleRefs` | `风格参考：{refs}` | `Style references: {refs}` |
| `flow.advice.styleJoin` | `、` | `, ` |
| `flow.advice.quotaKind` | `建议` | `Advice` |
| `flow.advice.title` | `后期建议` | `Post-processing advice` |
| `flow.advice.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.advice.close` | `关闭` | `Close` |
| `flow.advice.idleHint` | `点了下面的「生成建议」才会调用模型，不点不会产生费用。` | `The model is called only after you click "Generate advice" below; nothing is billed unless you click.` |
| `flow.advice.loading` | `正在看这张照片，整理修图方向…` | `Looking at this photo and outlining editing directions…` |
| `flow.advice.sectionDirections` | `修图方向` | `Editing directions` |
| `flow.advice.sectionParameters` | `参数建议` | `Suggested settings` |
| `flow.advice.sectionStyles` | `风格参考` | `Style references` |
| `flow.advice.emptyResult` | `模型这次没给出有效内容，换个模型或再生成一次试试。` | `The model returned nothing useful this time; try another model or generate again.` |
| `flow.advice.footerDone` | `建议由大模型生成，仅供参考` | `Generated by an LLM; for reference only` |
| `flow.advice.footerIdle` | `不点按钮就不会发请求` | `No request is sent unless you click the button` |
| `flow.advice.copied` | `已复制` | `Copied` |
| `flow.advice.copy` | `复制` | `Copy` |
| `flow.advice.goSettings` | `去设置` | `Open settings` |
| `flow.advice.quotaHardTitle` | `今日外部 AI 额度已用完，可在设置里调高上限或重置` | `The external AI quota for today is used up; raise or reset the limit in settings` |
| `flow.advice.generate` | `生成建议` | `Generate advice` |
| `flow.advice.generating` | `生成中…` | `Generating…` |
| `flow.advice.regenerate` | `重新生成` | `Generate again` |
| `flow.aiNotice.localText` | `本机模型运行，照片不会离开本机，不计入额度。` | `Runs on a local model; photos never leave this device and are not counted against quota.` |
| `flow.aiNotice.externalPrefix` | `图片会发送到你配置的服务商。{line}` | `Images are sent to the provider you configured. {line}` |
| `flow.aiNotice.unknownFallback` | `还没读取到模型位置。` | `Model location not loaded yet.` |
| `flow.aiNotice.tagLocal` | `本机` | `Local` |
| `flow.aiNotice.tagExternal` | `外部` | `External` |
| `flow.aiNotice.tagUnknown` | `数据去向` | `Data destination` |

#### flow-maintenance 分片 · flow.autoBackup.*（21）· flow.selfHeal.*（22）· flow.rebuild.*（19）· flow.relocate.*（21）· flow.duplicates.*（8）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.autoBackup.title` | `自动备份` | `Auto backup` |
| `flow.autoBackup.loading` | `读取设置…` | `Loading settings…` |
| `flow.autoBackup.close` | `关闭` | `Close` |
| `flow.autoBackup.everyDay` | `每天` | `Daily` |
| `flow.autoBackup.every3Days` | `每 3 天` | `Every 3 days` |
| `flow.autoBackup.weekly` | `每周` | `Weekly` |
| `flow.autoBackup.biweekly` | `每两周` | `Every two weeks` |
| `flow.autoBackup.enableTitle` | `启用自动备份` | `Enable auto backup` |
| `flow.autoBackup.enableHint` | `仅在应用运行时检查并执行` | `Checks and runs only while the app is running` |
| `flow.autoBackup.intervalLabel` | `备份周期` | `Backup interval` |
| `flow.autoBackup.keepLabel` | `保留最近` | `Keep latest` |
| `flow.autoBackup.keepCount` | `{count} 份` | `{count} version(s)` |
| `flow.autoBackup.locationLabel` | `保存位置` | `Save location` |
| `flow.autoBackup.defaultLocation` | `默认：图库旁边的备份文件夹（由应用自动管理）` | `Default: the backup folder next to the library (managed by the app)` |
| `flow.autoBackup.change` | `更改…` | `Change…` |
| `flow.autoBackup.restoreDefault` | `恢复默认` | `Restore default` |
| `flow.autoBackup.lastRun` | `上次自动备份：{value}` | `Last auto backup: {value}` |
| `flow.autoBackup.neverRun` | `还没有执行过` | `Never run yet` |
| `flow.autoBackup.note` | `自动备份只打包图库的数据文件（标签、评分、备注、文件夹、堆叠），不包含原图与缩略图，体积很小。` | `Auto backup packs only the library data files (tags, ratings, notes, folders, stacks); originals and thumbnails are excluded, so the file is small.` |
| `flow.autoBackup.cancel` | `取消` | `Cancel` |
| `flow.autoBackup.save` | `保存设置` | `Save settings` |
| `flow.selfHeal.modeBackup` | `从备份恢复` | `Restore from backup` |
| `flow.selfHeal.modeRebuild` | `用 XMP 重建` | `Rebuild from XMP` |
| `flow.selfHeal.resetAction` | `新建空库` | `New empty library` |
| `flow.selfHeal.ctxCorrupt` | `图库索引已损坏。原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。` | `The library index is corrupted. Originals are untouched. Restore the index from a backup, or rebuild from originals and XMP.` |
| `flow.selfHeal.ctxMissing` | `图库索引丢失了。原图都还在——可以从备份恢复，或用原图和 XMP 重建。` | `The library index is missing. Originals are still here — restore from a backup, or rebuild from originals and XMP.` |
| `flow.selfHeal.ctxManual` | `修复图库索引。原图与 XMP 全程只读，不会被修改。` | `Repair the library index. Originals and XMP stay read-only the whole time and are never modified.` |
| `flow.selfHeal.missingRestoreDir` | `找不到要恢复的图库目录` | `Cannot find the library folder to restore` |
| `flow.selfHeal.missingLibraryDir` | `找不到图库目录` | `Cannot find the library folder` |
| `flow.selfHeal.confirmResetTitle` | `保留损坏文件并新建空库？` | `Keep the corrupt files and create a new empty library?` |
| `flow.selfHeal.confirmResetBody` | `旧索引文件会改名保留为 .corrupt-…，照片不会被移动或删除。新建后可以点「刷新图库」重新收进照片，但标签、评分、备注等元数据不会自动恢复。` | `The old index file is renamed and kept as .corrupt-…; photos are not moved or deleted. After creating the library, click "Refresh library" to collect photos again, but metadata such as tags, ratings and notes is not restored automatically.` |
| `flow.selfHeal.title` | `修复图库索引` | `Repair library index` |
| `flow.selfHeal.close` | `关闭` | `Close` |
| `flow.selfHeal.backupIntro` | `从自动备份或已有的备份 zip 恢复索引；只替换索引文件，照片不会被改动。` | `Restore the index from an automatic backup or an existing backup zip; only the index file is replaced and photos are not modified.` |
| `flow.selfHeal.loadingBackups` | `正在读取自动备份…` | `Loading automatic backups…` |
| `flow.selfHeal.noBackups` | `没有找到自动备份` | `No automatic backup found` |
| `flow.selfHeal.externalBackup` | `已选择其他备份：{name}` | `Other backup selected: {name}` |
| `flow.selfHeal.chooseBackup` | `选择其他备份文件…` | `Choose another backup file…` |
| `flow.selfHeal.restoring` | `正在恢复…` | `Restoring…` |
| `flow.selfHeal.restore` | `恢复索引` | `Restore index` |
| `flow.selfHeal.resetIntro` | `没有可用备份、也不打算用 XMP 重建时，可以保留损坏文件并新建一个空库。照片不会被移动或删除，之后可点「刷新图库」重新收进照片；标签、评分、备注等元数据不会恢复。` | `When no backup is available and you do not plan to rebuild from XMP, keep the corrupt files and create a new empty library. Photos are not moved or deleted; later you can click "Refresh library" to collect them again, but metadata such as tags, ratings and notes is not restored.` |
| `flow.selfHeal.creating` | `正在新建…` | `Creating…` |
| `flow.selfHeal.oldIndexNote` | `被替换的旧索引会改名保留为 library.db.corrupt-…，确认不再需要后可自行删除。` | `The replaced old index is renamed and kept as library.db.corrupt-…; delete it yourself once you are sure it is no longer needed.` |
| `flow.rebuild.phaseBackup` | `从备份恢复` | `Restoring from backup` |
| `flow.rebuild.phaseScan` | `正在扫描照片` | `Scanning photos` |
| `flow.rebuild.phaseXmp` | `正在读取并恢复 XMP` | `Reading and restoring XMP` |
| `flow.rebuild.phaseDone` | `完成` | `Done` |
| `flow.rebuild.pickFolderFirst` | `请先选择图库文件夹` | `Choose a library folder first` |
| `flow.rebuild.intro` | `扫描图库文件夹里的原图并建立新索引；存在同名 .xmp 时会恢复星级、旗标、标签、备注与参考片。原图与 XMP 全程只读，不会被修改。AI 评分与建议、语义索引和缩略图不会恢复（缩略图按需重新生成）。` | `Scans originals in the library folder and builds a new index; when a matching .xmp exists, ratings, flags, tags, notes and reference shots are restored. Originals and XMP stay read-only the whole time and are never modified. AI ratings and advice, the semantic index and thumbnails are not restored (thumbnails are regenerated on demand).` |
| `flow.rebuild.targetLabel` | `将扫描的图库文件夹` | `Library folder to scan` |
| `flow.rebuild.noFolder` | `尚未选择文件夹` | `No folder selected yet` |
| `flow.rebuild.chooseFolder` | `选择文件夹…` | `Choose folder…` |
| `flow.rebuild.rebuilding` | `正在重建…` | `Rebuilding…` |
| `flow.rebuild.start` | `开始重建` | `Start rebuild` |
| `flow.rebuild.preparing` | `准备开始…` | `Getting ready…` |
| `flow.rebuild.completeTitle` | `重建完成` | `Rebuild complete` |
| `flow.rebuild.statScanned` | `扫描照片：{count} 张` | `Photos scanned: {count}` |
| `flow.rebuild.statXmpFound` | `找到 XMP：{count} 张` | `XMP found: {count}` |
| `flow.rebuild.statXmpApplied` | `已恢复：{count} 张` | `Recovered: {count}` |
| `flow.rebuild.statXmpFailed` | `失败：{count} 张` | `Failed: {count}` |
| `flow.rebuild.notRecoveredNote` | `AI 评分与建议、语义索引和缩略图不会恢复。` | `AI ratings and advice, the semantic index and thumbnails are not restored.` |
| `flow.rebuild.enterLibrary` | `进入图库` | `Enter library` |
| `flow.relocate.finished` | `已接回 {count} 张{failed}` | `Reconnected {count} photo(s){failed}` |
| `flow.relocate.failedSuffix` | ` · 失败 {count}` | ` · {count} failed` |
| `flow.relocate.title` | `重新定位丢失文件` | `Relocate missing files` |
| `flow.relocate.close` | `关闭` | `Close` |
| `flow.relocate.intro` | `选一个照片现在所在的文件夹，我会按「目录结构 → 文件名 + 大小 → 画面指纹 → EXIF 拍摄信息」逐层匹配。只改数据库里的路径，不会移动、复制或删除任何磁盘文件。` | `Pick the folder where the photos are now; I will match layer by layer: folder structure → file name + size → visual fingerprint → EXIF shooting info. Only paths in the database change; no files on disk are moved, copied or deleted.` |
| `flow.relocate.scanning` | `正在扫描匹配…` | `Scanning and matching…` |
| `flow.relocate.pickFolder` | `选择新文件夹…` | `Choose new folder…` |
| `flow.relocate.reuseLast` | `沿用上次：{name}` | `Use last time: {name}` |
| `flow.relocate.scanned` | `扫描到 {count} 个文件` | `Scanned {count} file(s)` |
| `flow.relocate.autoMatched` | `✓ 自动接回 {count} 张` | `✓ Auto-reconnected {count}` |
| `flow.relocate.mapped` | `其中目录映射 {count}` | `Including {count} mapped from folders` |
| `flow.relocate.pending` | `待确认 {count} 张` | `{count} to confirm` |
| `flow.relocate.unmatched` | `未匹配 {count}` | `{count} unmatched` |
| `flow.relocate.conflicts` | `冲突 {count}` | `{count} conflicts` |
| `flow.relocate.autoSection` | `可自动接回` | `Auto-reconnect` |
| `flow.relocate.moreHidden` | `还有 {count} 条没显示，应用时会一起处理` | `{count} more not shown; applied together` |
| `flow.relocate.pendingSection` | `待确认（默认勾选，不对的取消掉）` | `To confirm (checked by default; uncheck the wrong ones)` |
| `flow.relocate.noMatch` | `这个文件夹里没找到能对上的文件，换一个目录再试试` | `No matching files found in this folder; try another folder` |
| `flow.relocate.changeFolder` | `换个文件夹` | `Change folder` |
| `flow.relocate.applying` | `接回中…` | `Reconnecting…` |
| `flow.relocate.applyCount` | `接回 {count} 张` | `Reconnect {count} photo(s)` |
| `flow.duplicates.title` | `重复照片` | `Duplicate photos` |
| `flow.duplicates.summary` | `{groups} 组 · 可清理 {total} 张` | `{groups} group(s) · {total} removable` |
| `flow.duplicates.close` | `关闭` | `Close` |
| `flow.duplicates.comparing` | `正在比对…` | `Comparing…` |
| `flow.duplicates.empty` | `没有发现重复或高度相似的照片` | `No duplicate or near-duplicate photos found` |
| `flow.duplicates.similarCount` | `{count} 张相似` | `{count} similar` |
| `flow.duplicates.removeRest` | `保留第一张，移除其余` | `Keep the first, remove the rest` |
| `flow.duplicates.keepPrefix` | `保留 · ` | `Keep · ` |

#### flow-kit 分片 · flow.kit.*（69）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.kit.selectFollowDefault` | `跟随默认` | `Follow default` |
| `flow.kit.selectLocal` | `本机模型（本机）` | `Local model (local)` |
| `flow.kit.selectExternal` | `外部模型（外部）` | `External model (external)` |
| `flow.kit.menuIdle` | `尚未选择菜单项` | `No menu item selected yet` |
| `flow.kit.pageTitle` | `拾帧 · 组件图鉴` | `Framepick · UI kit gallery` |
| `flow.kit.pageSubtitle` | `UI kit 1.0 原语状态一览；不接 IPC、不依赖图库数据。` | `UI kit 1.0 primitive states; no IPC, no library data.` |
| `flow.kit.previewDark` | `深色预览` | `Dark preview` |
| `flow.kit.previewLight` | `浅色预览` | `Light preview` |
| `flow.kit.buttonHint` | `4 种变体 × 3 档高度（sm 28 / md 32 / lg 38）+ 禁用态` | `4 variants × 3 heights (sm 28 / md 32 / lg 38) + disabled state` |
| `flow.kit.buttonLabel` | `{size} 按钮` | `{size} button` |
| `flow.kit.disabled` | `禁用` | `Disabled` |
| `flow.kit.basicButton` | `基础按钮` | `Basic button` |
| `flow.kit.iconHint` | `方形三档高度，必须带 aria-label` | `Square, three heights, requires aria-label` |
| `flow.kit.iconOpenDir` | `打开目录` | `Open folder` |
| `flow.kit.iconSettings` | `设置` | `Settings` |
| `flow.kit.delete` | `删除` | `Delete` |
| `flow.kit.iconCloseExample` | `关闭示例` | `Close example` |
| `flow.kit.fieldHint` | `说明文字 12px、行高 1.55；开关沿用 button[aria-pressed]` | `Description 12px, line-height 1.55; switches use button[aria-pressed]` |
| `flow.kit.fieldLabel` | `显示名称` | `Display name` |
| `flow.kit.fieldDescription` | `例如 DeepSeek V3` | `e.g. DeepSeek V3` |
| `flow.kit.fieldPlaceholder` | `输入模型显示名` | `Enter a model display name` |
| `flow.kit.fieldRowTitle` | `高清上限` | `HD limit` |
| `flow.kit.fieldRowDescription` | `超过上限时自动删除最久没看的高清图。` | `When exceeded, the least recently viewed HD images are deleted automatically.` |
| `flow.kit.hdLimitAria` | `高清上限示例` | `HD limit example` |
| `flow.kit.switchLabel` | `空闲时自动建立索引` | `Build index automatically when idle` |
| `flow.kit.switchDescription` | `空闲且插电后自动开始，你一操作就暂停。` | `Starts when idle and plugged in; pauses as soon as you interact.` |
| `flow.kit.switchToggleOff` | `关闭示例开关` | `Turn example switch off` |
| `flow.kit.switchToggleOn` | `开启示例开关` | `Turn example switch on` |
| `flow.kit.selectHint` | `自绘下拉：↑↓ / Enter / Space / Esc / Home / End；选中与悬停只用中性灰 token` | `Custom select: ↑↓ / Enter / Space / Esc / Home / End; selection and hover use only neutral gray tokens` |
| `flow.kit.selectAria` | `模型路由示例` | `Model routing example` |
| `flow.kit.currentValue` | `当前值：{value}` | `Current value: {value}` |
| `flow.kit.followDefaultInParens` | `（跟随默认）` | `(follow default)` |
| `flow.kit.selectDisabledExample` | `禁用示例` | `Disabled example` |
| `flow.kit.selectUnavailable` | `不可选项` | `Unavailable option` |
| `flow.kit.selectDisabledAria` | `禁用下拉示例` | `Disabled select example` |
| `flow.kit.selectSelectedDemo` | `选中项（--select-selected）` | `Selected (--select-selected)` |
| `flow.kit.selectHoverDemo` | `悬停项（--select-hover）` | `Hovered (--select-hover)` |
| `flow.kit.selectNormalDemo` | `普通项` | `Normal item` |
| `flow.kit.selectNote` | `收起态只显示当前选项与箭头；展开后键盘高亮跟随方向键移动，Esc 关闭并把焦点还给触发按钮。` | `Collapsed shows only the current option and arrow; when open, keyboard highlight follows arrow keys, Esc closes and returns focus to the trigger.` |
| `flow.kit.menuHint` | `弹出菜单与 Select 共用定位与键盘状态机` | `Pop-up menus share positioning and keyboard state with Select` |
| `flow.kit.menuMoreAria` | `更多操作` | `More actions` |
| `flow.kit.menuCopyConfig` | `复制配置` | `Copy config` |
| `flow.kit.menuDefault` | `设为默认` | `Set as default` |
| `flow.kit.menuUnavailable` | `不可用项` | `Unavailable item` |
| `flow.kit.menuExportConfig` | `导出配置` | `Export config` |
| `flow.kit.menuImportConfig` | `导入配置` | `Import config` |
| `flow.kit.menuLabel` | `操作` | `Actions` |
| `flow.kit.menuSelected` | `已选择：{label}` | `Selected: {label}` |
| `flow.kit.modalHint` | `role=dialog + aria-modal + useModalFocus；Esc / 遮罩可关闭` | `role=dialog + aria-modal + useModalFocus; Esc / overlay closes` |
| `flow.kit.modalOpenDemo` | `打开示例弹层` | `Open example modal` |
| `flow.kit.modalTitle` | `示例弹层` | `Example modal` |
| `flow.kit.modalBody` | `弹层打开时焦点移入面板，Tab 在面板内循环，关闭后焦点归还触发按钮。` | `When open, focus moves into the panel, Tab cycles inside, and closing returns focus to the trigger.` |
| `flow.kit.modalCancel` | `取消` | `Cancel` |
| `flow.kit.modalOk` | `知道了` | `Got it` |
| `flow.kit.toastHint` | `呈现原语 + useToast：只负责显示，不接 App.tsx 既有 toast 路径` | `Presentation primitive + useToast: display only, does not touch the existing App.tsx toast path` |
| `flow.kit.toastCopied` | `已复制配置片段` | `Copied config snippet` |
| `flow.kit.toastNormalBtn` | `普通提示` | `Normal toast` |
| `flow.kit.toastSaved` | `设置已保存` | `Settings saved` |
| `flow.kit.toastSuccessBtn` | `成功提示` | `Success toast` |
| `flow.kit.toastError` | `导出失败：磁盘已满` | `Export failed: disk full` |
| `flow.kit.toastErrorBtn` | `错误提示` | `Error toast` |
| `flow.kit.searchHint` | `既有搜索框登记为 UI kit 原语` | `Existing search box registered as a UI kit primitive` |
| `flow.kit.searchAria` | `搜索示例` | `Search example` |
| `flow.kit.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search filename, tags, notes…` |
| `flow.kit.focusSectionTitle` | `焦点环样例` | `Focus ring example` |
| `flow.kit.focusHint` | `全局 2px 中性灰 outline + offset 2；输入框为 1px 描边 + 12% 外发光` | `Global 2px neutral gray outline + offset 2; inputs use a 1px border + 12% outer glow` |
| `flow.kit.focusPlaceholder` | `此输入框自动聚焦，直接看焦点态` | `This input is auto-focused to show the focus state` |
| `flow.kit.focusTabTo` | `Tab 到我查看焦点环` | `Tab to me to see the focus ring` |
| `flow.kit.focusPrimaryRing` | `主按钮焦点环` | `Primary button focus ring` |

### 3.2 逐文件落地口径

**A. `components/EquipmentDialog.tsx`（891 → ≤891 非空；快照 891 零余量）**

- import：`import { translate, type Locale, type MessageKey } from '@shared/i18n'`、`import { getLocale } from '../lib/i18n'`、`import { useI18n } from '../hooks/useI18n'`（+3）；**必须**把 lucide import（L3–17，15 非空行）压成 1 行（−14）抵消；`EquipmentDialog` 内与模块内 `GearForm` 各加 `const { t, locale } = useI18n()` / `const { t } = useI18n()`。
- 模块级：
  - `CATEGORY_LABEL` → `CATEGORY_LABEL_KEY: Record<GearCategory, MessageKey>`（7 字面量 `flow.equipment.category.{body,lens,tripod,flash,light,gimbal,other}`）；渲染处 `t(CATEGORY_LABEL_KEY[...])`（chip 计数 `{t(CATEGORY_LABEL_KEY[category])} {count}`、列表行 `{t(CATEGORY_LABEL_KEY[item.category])} · {specSummary(item, locale) || t('flow.equipment.noSpec')}`、PlanLine `label={t(CATEGORY_LABEL_KEY[item.category])}`、`planText` / `kitText` 的行模板、GearForm `<option>`）。
  - `SENSOR_LABEL` → `SENSOR_LABEL_KEY: Record<string, MessageKey> = { ff: 'flow.equipment.sensor.ff', compact: 'flow.equipment.sensor.compact' }`（`apsc` / `m43` 保留 `APS-C` / `M4/3` 字面量，不建 key）；表单 `<option value="ff">全画幅</option>` / `<option value="compact">一英寸</option>` → `{t('flow.equipment.sensor.ff')}` / `{t('flow.equipment.sensor.compact')}`。
  - `function specSummary(item: GearSpec, locale: Locale = getLocale()): string`：`if (item.sensor) parts.push(SENSOR_LABEL_KEY[item.sensor] ? translate(locale, SENSOR_LABEL_KEY[item.sensor]) : item.sensor)`；`item.ibis ? translate(locale, 'flow.equipment.spec.ibis') : translate(locale, 'flow.equipment.spec.noIbis')`；`微距` → `flow.equipment.spec.macro`；`防抖` → `flow.equipment.spec.stabilized`；`承重 ${payload}kg` → `translate(locale, 'flow.equipment.spec.payload', { weight: item.payload })`；`MP` / `fps` / `4K` / `f/${aperture}` / `${weight}g` / `·` 分隔不变。
- 组件内：
  - `window.api.confirm('删除这件设备？', \`${item.brand} ${item.model}\`)` → `t('flow.equipment.confirmDeleteTitle')`；`删除这套方案？` → `t('flow.equipment.confirmDeleteKit')`。
  - `setError('请填写设备型号')` → `t('flow.equipment.modelRequired')`；`setError('复制失败，请手动选择文本')` → `t('flow.equipment.copyFailed')`。
  - `scenarioName` 兜底 `'拍摄'` → `t('flow.equipment.defaultScenario')`。
  - `planText`：首行 `t('flow.equipment.planTitle', { scenario: scenarioName(plan.scenario) })`；`机身：…` → `t('flow.equipment.lineBody', { brand, model })`；`镜头：…` → `t('flow.equipment.lineLens', { brand, model })`；配件循环 `t('flow.equipment.lineItem', { category: t(CATEGORY_LABEL_KEY[item.category]), brand: item.brand, model: item.model })`；extras `t('flow.equipment.lineOptional', { category, brand, model })`；重量 `t('flow.equipment.lineWeight', { weight: weight.toFixed(1) })`。
  - `savePlanAsKit` 名称兜底 `t('flow.equipment.planName', { scenario: scenarioName(plan.scenario) })`；`setKitName` 同（L677）。
  - `kitText` 首行第二项复用 `flow.equipment.planTitle`；body / lens / accessory 行复用 `lineBody` / `lineLens` / `lineItem`。
  - 头部：`#equipment-title` `t('flow.equipment.title')`；tab `t('flow.equipment.tabGear')` / `t('flow.equipment.tabPlan')`；关闭按钮 `aria-label={t('flow.equipment.close')}`。
  - 用量行：`t('flow.equipment.usageMatched', { matched: usage.matched, total: usage.total })` + `{usage.matched < usage.total ? t('flow.equipment.usageUnmatchedNote') : ''}`；搜索框 `ariaLabel={t('flow.equipment.searchAria')}` / `placeholder={t('flow.equipment.searchPlaceholder')}`；按钮 `t('flow.equipment.searchAdd')`；`title={t('flow.equipment.manualTitle')}` + `t('flow.equipment.manual')`；chip `t('flow.equipment.filterAll', { count: items.length })`；空态 `keyword ? t('flow.equipment.emptyNoMatch') : t('flow.equipment.emptyNone')` + 按钮 `t('flow.equipment.emptyAdd')`；列表行 `t('flow.equipment.shotCount', { count: usage.byGear[item.id] })`、`title={t('flow.equipment.replaceTitle')}`、`title={t('flow.equipment.deleteTitle')}`；`myKits` `t('flow.equipment.myKits')`；方案卡 `title={t('flow.equipment.copyKit')}` / `title={t('flow.equipment.deleteKitTitle')}`，摘要行：
    `{scenarioName(kit.scenario)} · {body?.model ?? t('flow.equipment.noBody')} + {lens?.model ?? t('flow.equipment.noLens')}{kit.accessoryIds.length > 0 ? t('flow.equipment.accessoryCount', { count: kit.accessoryIds.length }) : ''}`；
    复制成功 `t('flow.equipment.copied')`；缺设备 `t('flow.equipment.missingBase')` + `t('flow.equipment.goAdd')`；计划卡：`t('flow.equipment.tagPrimary')` / `t('flow.equipment.tagBackup')`、`t('flow.equipment.score', { score: plan.score })`、`PlanLine label` 镜头复用 `t('flow.equipment.category.lens')`、`value` 兜底 `t('flow.equipment.noLensAvailable')`、配件 tag `t('flow.equipment.tagRequired')`、extras tag `t('flow.equipment.tagOptional')`、重量 `PlanLine label={t('flow.equipment.fieldWeight')} value={t('flow.equipment.weightApprox', { weight: weight.toFixed(1) })}`；复制按钮 `{copied === copyKey ? t('flow.equipment.copiedShort') : t('flow.equipment.copyKit')}`；方案名输入 `placeholder={t('flow.equipment.kitNamePlaceholder')}`、`t('flow.equipment.save')`、`t('flow.equipment.saveAsKit')`。
  - `GearForm`（模块内独立组件，需自己的 `const { t } = useI18n()`）：标题 `form.id ? t('flow.equipment.editTitle') : t('flow.equipment.addTitle')`；字段 `fieldCategory` / `fieldBrand` / `fieldModel` / `fieldMount`×2 / `fieldSensor` / `fieldMegapixels` / `fieldBurst` / `fieldWeightG`×3 / `fieldVideo4k` / `fieldAperture` / `fieldFocalMin` / `fieldFocalMax` / `fieldLensStabilized` / `fieldPayload` / `fieldOwnWeight` / `fieldPower` / `fieldNote`；Check `机身防抖` 复用 `t('flow.equipment.spec.ibis')`、`微距` 复用 `t('flow.equipment.spec.macro')`；`placeholder={t('flow.equipment.notePlaceholder')}`；按钮 `t('flow.equipment.cancel')` / `{saving ? t('flow.equipment.saving') : t('flow.equipment.save')}`。
  - `＋ {text}` / `✓ {reason}` / `! {warning}` 等符号不建 key；`NumberInput` / `Check` / `FilterChip` / `PlanLine` 仍收已译 props；DOM / 类名 / 交互不变。

**B. `components/GearSearch.tsx`（256 → ≤275 非空）**

- import `translate, type Locale, type MessageKey` + `getLocale` + `useI18n`；组件内 `const { t, locale } = useI18n()`。
- `CATEGORY_LABEL` → `CATEGORY_LABEL_KEY`（7 字面量，同 A）；`SENSOR_LABEL` → `SENSOR_LABEL_KEY`（`ff` / `compact` 2 字面量）；`function summary(spec: GearSpec, locale: Locale = getLocale()): string`：`spec.sensor` 走 `SENSOR_LABEL_KEY` + `translate`；`spec.ibis` 与 `spec.stabilized` 都 push `translate(locale, 'flow.equipment.spec.stabilized')`；`spec.macro` → `flow.equipment.spec.macro`；`承重 ${payload}kg` → `flow.equipment.spec.payload` `{ weight: spec.payload }`；其余数字 / 单位字面量不变。
- 组件内：标题 `{mode === 'replace' ? t('flow.gearSearch.titleReplace') : t('flow.gearSearch.titleAdd')}`；副题 `t('flow.gearSearch.subtitle')`；关闭 `aria-label={t('flow.gearSearch.close')}`；`SearchInput` `ariaLabel` / `placeholder` 用 `searchAria` / `searchPlaceholder`；全部 chip `t('flow.gearSearch.filterAll')` 与 `t(CATEGORY_LABEL_KEY[entry])`；空态 `t('flow.gearSearch.empty')` + `t('flow.gearSearch.emptyHint')`；结果行 `title={already ? t('flow.gearSearch.titleOwned') : t('flow.gearSearch.titleAddItem')}`、副行 `{t(CATEGORY_LABEL_KEY[spec.category])}{summary(spec, locale) ? \` · ${summary(spec, locale)}\` : t('flow.gearSearch.specFallback')}`、`t('flow.gearSearch.ownedCount', { count: spec.count })`、`t('flow.gearSearch.added')`；底栏 `{mode === 'replace' ? t('flow.gearSearch.footerReplace') : t('flow.gearSearch.footerAdd')}`；手动按钮 `{t('flow.gearSearch.manual', { suffix: trimmed && mode === 'add' ? t('flow.gearSearch.manualName', { name: trimmed }) : '' })}`；DOM / 类名 / 交互不变。

**C. `components/AutoTagDialog.tsx`（275 → ≤290 非空）**

- 加 `import { useI18n } from '../hooks/useI18n'`；组件内 `const { t } = useI18n()`。
- 加载态 aria-label 与标题 `t('flow.autoTag.title')`；`读取设置…` → `loading`；`onFinished(\`自动归类完成 · ${assigned}/${total} 张已归类\`)` → `t('flow.autoTag.finished', { assigned: outcome.assigned, total: outcome.total })`；清除确认 `t('flow.autoTag.confirmTitle')` / `confirmBody`；`onFinished(\`已清除 …\`)` → `t('flow.autoTag.cleared', { removed: outcome.removed })`。
- 说明段整体替换为 `{t('flow.autoTag.intro', { status: status ? t('flow.autoTag.statusReady', { model: status.modelLabel, indexed: status.indexed, total: status.total, tagged: status.tagged }) : t('flow.autoTag.statusLoading') })}`；类别提示 `{t('flow.autoTag.categoriesHint')}`；未索引提示 `{t('flow.autoTag.unindexedNote', { count: status.total - status.indexed })}`；`判定阈值` `thresholdLabel`；说明 `thresholdHint`；`参与分类的类目（…）` → `t('flow.autoTag.categoriesLabel', { selected: settings.categories.length, total: categories.length })`。
- 进度：`phase === 'prepare' ? t('flow.autoTag.preparing', { current: progress.current ? \` · ${progress.current}\` : '' }) : t('flow.autoTag.classifying')`；`Progress label={t('flow.autoTag.progressLabel')}`；结果行 `t('flow.autoTag.resultLine', { total: result.total, assigned: result.assigned, below: result.total > result.assigned ? t('flow.autoTag.belowThreshold', { count: result.total - result.assigned }) : '' })`；尾注 `footerNote`；底部 `clear` / `close` / `{running ? t('flow.autoTag.classifyingBusy') : t('flow.autoTag.start')}`；关闭按钮共用 `t('flow.autoTag.close')`。

**D. `components/SmartFilterDialog.tsx`（266 → ≤285 非空）**

- 加 `useI18n`；组件内 `const { t } = useI18n()`。
- L58 `useAiQuotaHint('photo.smartFilter', candidates.length, t('flow.smartFilter.quotaKind'))`；L80 `quotaHintForCapability('photo.smartFilter', candidates.length, t('flow.smartFilter.quotaKind'))`。
- confirm：`t('flow.smartFilter.confirmTitle')`，正文 `t('flow.smartFilter.confirmBody', { count: candidates.length, hint: hint.line ? \`\\n\\n${hint.line}\` : '' })`。
- `scopeHint`：`[scope && scope.minRating > 0 ? t('flow.smartFilter.scopeRating', { rating: scope.minRating }) : '', scope && scope.folderIds.length > 0 ? t('flow.smartFilter.scopeFolder') : ''].filter(Boolean).join(t('flow.smartFilter.scopeJoin'))`。
- 标题 `t('flow.smartFilter.title')`；关闭按钮 `title={t('flow.smartFilter.closeTitle')}` `aria-label={t('flow.smartFilter.close')}`；textarea `aria-label` / `placeholder` → `inputAria` / `placeholder`。
- 行内统计：`{t('flow.smartFilter.viewCount', { total, max: MAX_ITEMS, loaded: items.length < total ? t('flow.smartFilter.loadedNote') : '', skipped: skipped > 0 && scope ? t('flow.smartFilter.skippedNote', { count: skipped }) : '' })}`；按钮 `title={t('flow.smartFilter.runTitle', { mod: modLabel })}`、文本 `{phase === 'loading' ? t('flow.smartFilter.filtering') : t('flow.smartFilter.start')}`。
- 无候选：`{t('flow.smartFilter.noCandidates', { scope: scopeHint ? t('flow.smartFilter.scopeNeed', { hint: scopeHint }) : '' })}`。
- 结果：`{t('flow.smartFilter.evaluatedBefore', { count: result.evaluated })}<span className="text-[var(--accent-emphasis)]">{matched.length}</span>{t('flow.smartFilter.evaluatedAfter')}`（注意首尾空格在 key 值里；span 与 className 不变）；错误行 `{result.errors.join(t('flow.smartFilter.errorsSep'))}`；无命中 `noMatch`；无理由兜底 `noReason`。
- 底栏：`{t('flow.smartFilter.footerNote', { count: candidates.length, heavy: cost.heavy && boundary?.locality === 'external' ? t('flow.smartFilter.heavyNote') : '' })}`；`goSettings` / `close` / `apply`；DOM / 类名 / 交互不变。

**E. `components/AdviceDialog.tsx`（239 → ≤255 非空）**

- import：`import { translate, type Locale } from '@shared/i18n'`、`import { getLocale } from '../lib/i18n'`、`import { useI18n } from '../hooks/useI18n'`。
- `function toPlainText(advice: PhotoAdvice, locale: Locale = getLocale()): string`：首行 `translate(locale, 'flow.advice.plainTitle', { summary: advice.summary })`；`修图方向：` → `plainDirections`；`参数建议：` → `plainParameters`；参数行 `translate(locale, 'flow.advice.plainParamLine', { name, value, why })`；`风格参考：` → `translate(locale, 'flow.advice.plainStyleRefs', { refs: advice.styleRefs.join(translate(locale, 'flow.advice.styleJoin')) })`；其余结构与换行不变。
- 组件内 `const { t, locale } = useI18n()`；`useAiQuotaHint('photo.advice', 1, t('flow.advice.quotaKind'))`；`copy()` 内 `toPlainText(advice, locale)`。
- 标题 `t('flow.advice.title')`；关闭 `closeTitle` / `close`；`idleHint` / `loading`；三段标题 `sectionDirections` / `sectionParameters` / `sectionStyles`；空结果 `emptyResult`；底栏 `{phase === 'done' ? t('flow.advice.footerDone') : t('flow.advice.footerIdle')}`；复制按钮 `{copied ? t('flow.advice.copied') : t('flow.advice.copy')}`；`goSettings`；生成按钮 title `{quotaHint?.level === 'hard' ? t('flow.advice.quotaHardTitle') : undefined}`；文本 `{phase === 'idle' ? t('flow.advice.generate') : phase === 'loading' ? t('flow.advice.generating') : t('flow.advice.regenerate')}`。

**F. `components/AiDataNotice.tsx`（40 → ≤50 非空）**

- `const { t } = useI18n()`；`text`：local → `t('flow.aiNotice.localText')`；external → `t('flow.aiNotice.externalPrefix', { line: hint.line })`；否则 `hint.line || t('flow.aiNotice.unknownFallback')`；徽标 `{local ? t('flow.aiNotice.tagLocal') : external ? t('flow.aiNotice.tagExternal') : t('flow.aiNotice.tagUnknown')}`。

**G. `components/AutoBackupDialog.tsx`（172 → ≤185 非空）**

- `import type { MessageKey } from '@shared/i18n'` + `import { useI18n } from '../hooks/useI18n'`；`INTERVALS` 改 `Array<{ days: number; labelKey: MessageKey }>`（`flow.autoBackup.everyDay` / `every3Days` / `weekly` / `biweekly`）；组件内 `const { t } = useI18n()`。
- 加载态 `aria-label={t('flow.autoBackup.title')}`；`t('flow.autoBackup.loading')`；标题 `t('flow.autoBackup.title')`；关闭 `aria-label={t('flow.autoBackup.close')}`；`enableTitle` / `enableHint`；`intervalLabel`；区间按钮 `{t(option.labelKey)}`；`keepLabel`；`t('flow.autoBackup.keepCount', { count })`；`locationLabel`；`{settings.directory ?? t('flow.autoBackup.defaultLocation')}`；`change` / `restoreDefault`；上次运行 `{t('flow.autoBackup.lastRun', { value: settings.lastRunAt ? formatDate(settings.lastRunAt) : t('flow.autoBackup.neverRun') })}`；`note`；`cancel` / `save`；DOM / 类名不变。

**H. `components/SelfHealDialog.tsx`（282 → ≤295 非空）**

- `import type { MessageKey } from '@shared/i18n'` + `useI18n`；`MODES` 改 `Array<{ id: HealMode; labelKey: MessageKey }>`（`flow.selfHeal.modeBackup` / `modeRebuild` / `resetAction`）；`CONTEXT_TEXT` → `CONTEXT_KEY: Record<HealContext, MessageKey>`（`flow.selfHeal.ctxCorrupt` / `ctxMissing` / `ctxManual`）；组件内 `const { t } = useI18n()`。
- `setError('找不到要恢复的图库目录')` → `missingRestoreDir`；`setError('找不到图库目录')` → `missingLibraryDir`；confirm `t('flow.selfHeal.confirmResetTitle')` / `confirmResetBody`；标题 `t('flow.selfHeal.title')`；关闭 `aria-label={t('flow.selfHeal.close')}`；说明 `{t(CONTEXT_KEY[context])}`；模式按钮 `{t(item.labelKey)}`。
- backup 段：`backupIntro` / `loadingBackups` / `noBackups` / `externalBackup` `{ name: baseName(selectedZip) }` / `chooseBackup` / `{busy === 'restore' ? t('flow.selfHeal.restoring') : t('flow.selfHeal.restore')}`；reset 段：`resetIntro` / `{busy === 'reset' ? t('flow.selfHeal.creating') : t('flow.selfHeal.resetAction')}`；底部 `oldIndexNote`；DOM / 类名不变。

**I. `components/selfheal/RebuildSection.tsx`（133 → ≤145 非空）**

- `import type { MessageKey } from '@shared/i18n'` + `import { useI18n } from '../../hooks/useI18n'`；`PHASE_TEXT` → `PHASE_KEY: Record<HealProgress['phase'], MessageKey>`（`flow.rebuild.phaseBackup` / `phaseScan` / `phaseXmp` / `phaseDone`）；组件内 `const { t } = useI18n()`。
- `setError('请先选择图库文件夹')` → `t('flow.rebuild.pickFolderFirst')`；说明 `intro`；`将扫描的图库文件夹` `targetLabel`；`{rebuildDir || t('flow.rebuild.noFolder')}`；`chooseFolder`；`{busy === 'rebuild' ? t('flow.rebuild.rebuilding') : t('flow.rebuild.start')}`；进度行 `{progress ? t(PHASE_KEY[progress.phase]) : t('flow.rebuild.preparing')}`（` · ${done}/${total}` 拼装为字面量非中文，保留）；完成 `completeTitle`；统计 4 行 `statScanned` / `statXmpFound` / `statXmpApplied` / `statXmpFailed` 传 `{ count }`；`notRecoveredNote`；`enterLibrary`；DOM / 类名不变。

**J. `components/RelocateDialog.tsx`（237 → ≤250 非空）**

- 加 `useI18n`；组件内 `const { t } = useI18n()`。
- `onFinished(\`已接回 … · 失败 …\`)` → `t('flow.relocate.finished', { count: result.relinked, failed: result.failed ? t('flow.relocate.failedSuffix', { count: result.failed }) : '' })`。
- 标题 `title`；关闭 `close`；说明 `intro`；`scanning` / `pickFolder`；`沿用上次：{folderName(lastDir)}` → `t('flow.relocate.reuseLast', { name: folderName(lastDir) })`；统计 `scanned` / `autoMatched` / `mapped` / `pending` / `unmatched` / `conflicts`；`autoSection`；`moreHidden` `{ count: plan.matched.length - 40 }`；`pendingSection`；无匹配 `noMatch`；`changeFolder`；`{applying ? t('flow.relocate.applying') : t('flow.relocate.applyCount', { count: chosen.length })}`；关闭按钮 `t('flow.relocate.close')`；DOM / 类名不变。

**K. `components/DuplicatesDialog.tsx`（105 → ≤115 非空）**

- 加 `useI18n`；组件内 `const { t } = useI18n()`；标题 `t('flow.duplicates.title')`；摘要 `t('flow.duplicates.summary', { groups: groups.length, total })`；关闭 `aria-label={t('flow.duplicates.close')}`；加载 `t('flow.duplicates.comparing')`；空态 `t('flow.duplicates.empty')`；组摘要 `t('flow.duplicates.similarCount', { count: group.items.length })`；按钮 `t('flow.duplicates.removeRest')`；保留前缀 `{i === 0 ? t('flow.duplicates.keepPrefix') : ''}`；DOM / 类名不变。

**L. `dev/KitGallery.tsx`（273 → ≤290 非空）**

- `import type { MessageKey } from '@shared/i18n'` + `import { useI18n } from '../hooks/useI18n'`；`SELECT_OPTIONS` 改 `Array<{ value: string; labelKey: MessageKey }>`（`flow.kit.selectFollowDefault` / `selectLocal` / `selectExternal`）；组件内 `const { t } = useI18n()`，派生 `const selectOptions = SELECT_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))` 供两处 `<Select options={…}>` 使用。
- 状态：`useState(() => t('flow.kit.menuIdle'))`；菜单选中 `setMenuMessage(t('flow.kit.menuSelected', { label: t('flow.kit.menuCopyConfig') }))` 等 5 处（`menuCopyConfig` / `menuDefault` / `delete` / `menuExportConfig` / `menuImportConfig`）；菜单项 `label` 用 `t(...)`，`aria-label={t('flow.kit.menuMoreAria')}`、`label={t('flow.kit.menuLabel')}`；`Menu` 仍收 `items`。
- 页面：标题 `t('flow.kit.pageTitle')`；副题 `t('flow.kit.pageSubtitle')`；`t('flow.kit.previewDark')` / `t('flow.kit.previewLight')`；各 Section `title` / `hint` 用对应 key（`buttonHint` / `iconHint` / `fieldHint` / `selectHint` / `menuHint` / `modalHint` / `toastHint` / `searchHint` / `focusSectionTitle` + `focusHint`）；按钮文案 `{size} 按钮` → `t('flow.kit.buttonLabel', { size })`；`t('flow.kit.disabled')`；`t('flow.kit.basicButton')`；IconButton `aria-label` `iconOpenDir` / `iconSettings` / `delete` / `iconCloseExample`；Field `label` / `description` / `placeholder` 用 `fieldLabel` / `fieldDescription` / `fieldPlaceholder`；FieldRow `title` / `description` / Select `aria-label` 用 `fieldRowTitle` / `fieldRowDescription` / `hdLimitAria`；SwitchRow `label` / `description` / `toggleTitle` 用 `switchLabel` / `switchDescription` / `{switchOn ? t('switchToggleOff') : t('switchToggleOn')}`；Select 示例 `aria-label` 用 `selectAria` / `selectDisabledAria`；当前值 `{t('flow.kit.currentValue', { value: selectValue || t('flow.kit.followDefaultInParens') })}`；禁用下拉 options `label` 用 `selectDisabledExample` / `selectUnavailable`；演示行 `selectSelectedDemo` / `selectHoverDemo` / `selectNormalDemo`；说明 `selectNote`；Modal 段 `modalOpenDemo` / `modalTitle` / `modalBody` / `modalCancel` / `modalOk`；Toast 段 `toastNormalBtn` / `toastSuccessBtn` / `toastErrorBtn` 文案与 `show(t('flow.kit.toastCopied'))` / `show(t('flow.kit.toastSaved'), 'success')` / `show(t('flow.kit.toastError'), 'error')`；SearchInput `ariaLabel={t('flow.kit.searchAria')}` / `placeholder={t('flow.kit.searchPlaceholder')}`；焦点环段 `placeholder={t('flow.kit.focusPlaceholder')}` / `t('flow.kit.focusTabTo')` / `t('flow.kit.focusPrimaryRing')`；`VARIANTS` 的 `primary` / `ghost` / `danger` / `danger-solid` 与技术 `title`（`Button` 等）保留字面量；DOM / 类名不变。

### 3.3 行数上限（非空行）

| 文件 | 现状 | 上限 | 备注 |
| --- | --- | --- | --- |
| `zh/flow-equipment.ts` / `en/flow-equipment.ts` | 新增 | 各 ≤115（106 key + 3 ≈ 109） | 无 import |
| `zh/flow-ai-tools.ts` / `en/flow-ai-tools.ts` | 新增 | 各 ≤90（83 + 3 ≈ 86） | 无 import |
| `zh/flow-maintenance.ts` / `en/flow-maintenance.ts` | 新增 | 各 ≤100（91 + 3 ≈ 94） | 无 import |
| `zh/flow-kit.ts` / `en/flow-kit.ts` | 新增 | 各 ≤80（69 + 3 ≈ 72） | 无 import |
| `zh-CN.ts` / `en-US.ts` | 19 / 36 | 23 / 44 | 只加 4 import + spread |
| `i18n.test.ts` | 115 | 115 | 行数不变，仅 `1636` → `1985` |
| `components/EquipmentDialog.tsx` | 891 | **≤891** | 快照 891 零余量；压缩 lucide import 15 → 1 行（−14）抵消 +3 import +2 hook |
| `components/GearSearch.tsx` | 256 | ≤275 | 非快照 |
| `components/AutoTagDialog.tsx` | 275 | ≤290 | 非快照 |
| `components/SmartFilterDialog.tsx` | 266 | ≤285 | 非快照 |
| `components/AdviceDialog.tsx` | 239 | ≤255 | 非快照 |
| `components/AiDataNotice.tsx` | 40 | ≤50 | 非快照 |
| `components/AutoBackupDialog.tsx` | 172 | ≤185 | 非快照 |
| `components/SelfHealDialog.tsx` | 282 | ≤295 | 非快照 |
| `components/selfheal/RebuildSection.tsx` | 133 | ≤145 | 非快照 |
| `components/RelocateDialog.tsx` | 237 | ≤250 | 非快照 |
| `components/DuplicatesDialog.tsx` | 105 | ≤115 | 非快照 |
| `dev/KitGallery.tsx` | 273 | ≤290 | 非快照 |
| `scripts/check-screenshots.mjs` | 1823 | **0 diff** | 不改（≤1830 不变） |

快照 29 条不上调；非测试源码 **332 → 340**（+8 分片文件）；测试 101 文件 / **737 用例**（不新增测试文件）。

### 3.4 截图脚本与视觉基线（0 改动）

- `scripts/check-screenshots.mjs`（1823 非空 / 1884 行）**0 改动**；`SCENES` / `EN_SCENE_IDS`（23 个）不变；`tests/visual/baseline/`（26 张 PNG + `manifest.json`）与 `tests/visual/baseline-en/`（23 张 PNG + `manifest.json`）**0 改动**。
- 原因：本批 12 文件（9 个业务弹窗 + 设备弹窗 / 器材搜索 + dev 组件图鉴）均不出现在 01–26 任一截图场景画面内；不新增英文场景（英文仍 23）。
- 验收仍复跑：`npm run check:screenshots` → 26 场景 0 差异（`13` 允许既有日期差异）；`npm run check:screenshots:en` → 23 场景 0 差异；`git diff HEAD -- tests/visual` 为空。

### 3.5 测试改动

- `src/shared/i18n/i18n.test.ts`：`toHaveLength(1636)` → `toHaveLength(1985)`（其余 0 改动）。
- 不新增测试文件；用例 737 不变；无新增中文行。

---

## ④ 验收清单（施工交付 + 验收核对）

- [ ] 4 对分片（`flow-equipment` 106 / `flow-ai-tools` 83 / `flow-maintenance` 91 / `flow-kit` 69；无 import、各 ≤170 非空）+ 入口 `zh-CN.ts` 23 非空 / `en-US.ts` 44 非空；`Object.keys(zhCN).length === 1985` 且 `enUS` key 集合一致；旧 1636 key 0 改动；新增 349 与 §3.1 四张表逐字一致（含全部前导 / 尾随 / 折行空格口径）；zh / en 占位符一致；en 无 CJK / 撇号 / 中文标点；`i18n.test.ts` 1985。
- [ ] 12 个文件 CJK 行归零：`EquipmentDialog` / `GearSearch` / `AutoTagDialog` / `SmartFilterDialog` / `AdviceDialog` / `AiDataNotice` / `AutoBackupDialog` / `SelfHealDialog` / `selfheal/RebuildSection` / `RelocateDialog` / `DuplicatesDialog` / `dev/KitGallery`；`CATEGORY_LABEL_KEY` / `SENSOR_LABEL_KEY` / `CONTEXT_KEY` / `PHASE_KEY` / `INTERVALS` labelKey 等字面量映射落位；`specSummary` / `summary` / `toPlainText` 加 `locale: Locale = getLocale()` 默认参数并在调用点传 `locale`；`quotaKind` 两处替换；`App.tsx` / 6-G4b 范围 / `lib/*` / `main/**` / `shared/*` 其余 0 diff。
- [ ] `npm test` 101 文件 / **737** 用例；`typecheck` 通过；`i18n.test.ts` 仅 key 数改动。
- [ ] 截图脚本 / `tests/visual/baseline*` 0 改动；中文 `npm run check:screenshots` 26 场景 0 差异；英文 `npm run check:screenshots:en` 23 场景 0 差异。
- [ ] `node scripts/check-i18n.mjs --update`：`scripts/i18n-baseline.json` 只降（移出 12 文件 / 352 行 → **204 文件 / 2,826 行**）；`npm run check:i18n` 与 `--self-test` 通过。
- [ ] `check:architecture`：非测试源码 **340** 文件（+8 分片）、快照 29 不变（`EquipmentDialog` ≤891）、新分片 ≤170、所有文件在 §3.3 上限内；`check:contrast` / `check:ui-guards` / `check:icon` 通过；`npm run build` 通过。
- [ ] 未迁文件 0 diff（§② 硬边界：App / Gallery / Lightbox / DetailPanel / Portrait* / inspector / useShortcuts / lib `{aiQuota,aiCost,aiScope,format,errorHint,urlImport}` / `settings/useLlmSettings` / 6-A–6-G3 已迁 / `main/**` / `shared/*` 其余 / `check-screenshots.mjs` / `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml`）。
- [ ] 交付说明：commit hash、文件清单、行数前后（含 4 对分片各自非空）、`npm test` 文件 / 用例数、`i18n-baseline.json` 前后、12 文件行数前后、中英截图复跑 0 差异结果；**一个 commit**（「批次 6-G4a」）；不建 `v*` tag、不 push、不归档。
- [ ] 观察记录（留 6-G4b / 6-H）：`lib/aiQuota.ts` 仍中文，`flow.smartFilter.quotaKind` / `flow.advice.quotaKind` 在 en 下传入 `'Filter'` / `'Advice'` 后与中文模板混排（en 模式 AI 弹窗 `hint.line` 暂为中文，6-G4b 迁移 lib 后全英文）；`dev/KitGallery` 为开发者页面（不进入主应用导航），仍全量迁 key；`EquipmentDialog` / `GearSearch` 共享 9 项 key；快照未下调（`EquipmentDialog` 891 持平、其余提示同前）。
