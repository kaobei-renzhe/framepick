# Change 提案 · localize-feature-copies（批次 6-G1 · i18n 主链路第一批：项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature `copy.ts` 清零 + 英文基线 12 → 18 场景）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P2 主链路第一段。6-A 立地基；6-B 欢迎页 / 首启；6-C 设置壳 / 外观；6-D 大模型 / AI 助手接入；6-E 语义搜图 / 存储位置 / 关于；6-F 外壳 chrome（菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 帮助弹窗 / 库切换器 / 系统对话框）。本篇把**项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature 的 `copy.ts` 全部清零**：5 个模块 261 行裸中文 → 266 个字典 key（5 对新分片），25 个消费文件改 `t()` / 传 `locale`，3 个 view 纯函数加 `locale` 默认参数（既有测试 0 diff）；截图脚本把依赖这 5 个模块中文的选择器 / 断言改 `DICT` / `tpl`，06 / 10 / 14 / 15 / 17 / 20 六个主链路场景加入英文基线（12 → **18 场景**）。
> **6-G 拆法（2027-01-02 拆细：原 `localize-main-flows` 体量过大）**：**6-G1 `localize-feature-copies`（本篇）** → 6-G2（拟）`localize-cull-and-pick`（挑片台 `features/cull/*` 6 文件 61 行 + 导入 `hooks/useImport` 17 / `ImportDialog` 12 / `ImportStatusCard` 31 / `ResumeImportCard` 8 + 选片单与导出弹窗 `PickDelivery` 79 / `PickImportDialog` 34 / `PickExportDialog` 自身 28 / `FinalsExportDialog` 47 / `DraftPhotoPicker` 21 / `DeliverMode` 自身 7，约 345 行 / 16 文件；完工后 13 / 16 可进英文基线）→ 6-G3（拟）`localize-workspace-ui`（`App.tsx` 153 / `PortraitWorkspace` 81 / `PortraitReview` 17 / `PortraitStatusCard` 6 / `Lightbox` 36 / `Gallery` 15 / `DetailPanel` 2 / inspector 5 件 132 / `EquipmentDialog` 94 / `GearSearch` 27 / 其余业务弹窗约 166 / `hooks/useShortcuts` 2 / `lib/{format 11,aiQuota 5,aiCost 2,aiScope 2,urlImport 1}`，约 800 行，可能再拆 a/b）→ 主进程 851 行 + shared 21 + 剩余测试归 6-H `localize-content-data` → 6-I `i18n-acceptance`。**6-I 前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-F 归档后 HEAD（**`cb5f4c3`**）；工作区干净；测试 **101 文件 / 733 用例**；中文截图 **26 场景** + 英文基线 **12 场景**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线 **237 文件 / 3,784 行**；字典 **1026 key**（入口 `zh-CN.ts` 10 非空 / `en-US.ts` 18 非空 + `zh|en` 七分片非空：`common` 127 / 131、`settings-ai` 218 / 218、`settings-data` 257 / 257、`shell` 156 / 156、`sidebar` 114 / 114、`toolbar` 123 / 123、`dialogs` 52 / 52）；非测试源码 **319** 文件、快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **5 个 feature 的界面文案 100% 集中在各自 `copy.ts`，组件本身 0 裸中文**：`features/projects/copy.ts`（180 非空 / **157 中文行**，`PROJECTS_COPY` 159 项）、`features/delivery/copy.ts`（60 / **49**，`DELIVERY_COPY` 52 项）、`features/pickbook/copy.ts`（40 / **35**，`PICKBOOK_UI_COPY` 36 项）、`features/reliability/copy.ts`（14 / **12**，`CRASH_GUIDE_COPY` 12 项）、`features/agent/copy.ts`（12 / **8**，`AGENT_CONFIRM_COPY` 8 项）——合计 **261 中文行**。把 5 个模块换字典 key，**项目视图 / 成片回填与人工配对 / 打包交付 / 选片册导出（格式区 · 进度 · 结果）/ 崩溃引导 / 外部助手确认** 立刻 100% 双语，不需要改任何布局。
- **266 key 换 261 行，5 对新分片各 ≤170 非空（R3 350 上限不放宽）**：267 个文案项里 `pairingConfidence` 是纯数字格式（`${Math.round(confidence * 100)}%`，语言中立）→ 留 `projectView.ts` 原函数，不进字典；其余 **266 key** 按模块拆 5 对纯数据分片：`zh|en/flow-projects.ts`（**158**：`flow.projects.*`）、`flow-delivery.ts`（**52**）、`flow-pickbook.ts`（**36**）、`flow-crash.ts`（**12**）、`flow-agent.ts`（**8**）；入口 `zh-CN.ts` / `en-US.ts` 只加 5 个 `.ts` 后缀 import + spread；字典 1026 → **1292 key**。
- **3 个 view 纯函数模块加 `locale: Locale = getLocale()` 默认参数**：`projects/projectView.ts`（19 个带文案的函数）、`delivery/view.ts`、`pickbook/view.ts` 的文案改 `translate(locale, key, params)`；既有调用点（未传 `locale`）与既有测试（默认中文）**0 diff**（先例：6-D `llmHint`、6-E `metricsLines`、6-F `errorHint`）。递归引用 `PROJECTS_COPY.steps/chips/photosEmpty/sourceBadges`、`DELIVERY_COPY.modeLabels`、`AGENT_CONFIRM_COPY.actions` 的下标访问改**字面量 `Record<…, MessageKey>` 映射**（I2 要求完整 key 字面量出现在非测试源码里）。
- **25 个消费文件（组件 / hooks）改 `useI18n()`**：projects 13（`NewProjectDialog` / `PairingCandidates` / `PairingPage` / `PairingPairedList` / `ProjectDetail` / `ProjectDialogs` / `ProjectHeaderActions` / `ProjectList` / `ProjectPhotoGrid` / `RetouchedBackfillDialog` / `projectView.ts` / `usePairing.ts` / `useProjects.ts`）+ `shell/DeliverMode.tsx` + delivery 4（`BundleResultPanel` / `FinalsResultPanel` / `ProjectDeliverDialog` / `view.ts`）+ pickbook 4（`ExportFormatPicker` / `ExportResultPanel` / `ExportRunPanel` / `view.ts`）+ `reliability/CrashGuide.tsx` + `agent/AgentConfirmHost.tsx` + `components/PickExportDialog.tsx`（只换 6 处来自 `PICKBOOK_UI_COPY` 的引用）。**两个 hook（`usePairing` / `useProjects`）在 hook 内 `const { t } = useI18n()`**，用到 `t` 的 `useCallback` 依赖数组补 `t`。**调用带文案的 view 函数时传 `locale`**（组件 `const { t, locale } = useI18n()`）；纯逻辑 / 数字函数（`importPercent`、`canBackfill`、`canSubmitBundle`、`confidenceText`、`isExportCancelled`、`exportPercent`、`shouldSuggestSplit`）保持原签名 0 改动。
- **`PickExportDialog.tsx` 是快照文件（非空 394 = 上限，只降不涨）**：只换 6 处 `PICKBOOK_UI_COPY`（标题 2 / 取消提示 1 / 提交按钮 3）为 `t('flow.pickbook.*')` + `const { t } = useI18n()`（+1 行）→ 把 `@shared/pick` 的 5 行 import 合并为 1 行（−4 行）抵消，非空 ≤394；它自己的 28 行文案（关闭（Esc）/ 已选 / 水印设置 / 说明段等）**不动**（6-G2）。
- **删除 5 个 `copy.ts` → `check:i18n` 基线精确下降**：移出 5 个文件 / **261** 行（157 + 49 + 35 + 12 + 8）→ **232 文件 / 3,523 行**；消费文件本就 0 中文行，3 个 view 测试既有中文断言 0 diff、新增英文用例无中文行（测试文件基线行数持平）。
- **英文截图补齐 6 个主链路场景（12 → 18）**：5 个模块英文化后，以下场景的**界面文案**全部来自字典：`06-pick-delivery`（交付模式 · 项目空态）/ `10-deliver-empty`（顶栏交付空态）/ `14-project-detail`（项目详情：进度四步 / chips / 来源徽标 / 待配对条 / 头部按钮）/ `15-pairing`（人工配对页）/ `17-delivery-bundle`（打包交付弹窗：范围 / 设置摘要 / 清单说明 / 标记已交付）/ `20-crash-recovery`（崩溃引导弹窗）。全部加 `en: true` 并重录英文基线；`13-pick-export-pdf` / `16-reply-preview` 仍为中文（`PickExportDialog` 自身 28 行、`PickImportDialog` 34 行 / `PickDelivery` 79 行待 6-G2），本 change 不加。
- **截图脚本必须同步本地化 15 处选择器 / 断言**：`--locale en` 会跑完整 01→26 流程，这 5 个模块英文化后，原先写死中文字面量的等待 / 点击 / 断言会失败（崩溃引导 5 处、选片导出标题 1 处、项目空态 2 处 ×2、项目详情 7 处、配对页 4 处、打包交付 4 处等，见 §3.4）→ 全改 `DICT[...]` / `tpl(...)`（先例：6-F §3.4 的 8 类选择器）。
- **中文一个字都不能变**：字典 zh 值逐字来自 `copy.ts`（模板函数由 65 个函数逐一实参校验 + 2 处手工模板：`statsLine` 四参数、`importProgress` 条件尾段），zh 与迁移前渲染结果逐字一致 → 中文 26 场景 0 差异（不重录）；`14` / `15` / `17` / `16` 等项目名 / 客户名 / 文件名（`冬日街拍` / `林小满` / `DSC001_成片.jpg`）是确定性 **fixture 内容数据**，保留中文，不当作界面文案。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh/flow-projects.ts`（≈161 非空）/ `flow-delivery.ts`（≈55）/ `flow-pickbook.ts`（≈39）/ `flow-crash.ts`（≈15）/ `flow-agent.ts`（≈11） | 纯数据分片（无任何 import / 运行时代码）：`zhFlowProjects`（158 key）/ `zhFlowDelivery`（52）/ `zhFlowPickbook`（36）/ `zhFlowCrash`（12）/ `zhFlowAgent`（8），按 §3.1 五张表逐字写入（`export const … = { … } as const`，键序同表） |
| **新增** `src/shared/i18n/en/flow-projects.ts`（≈161）/ `flow-delivery.ts`（≈55）/ `flow-pickbook.ts`（≈39）/ `flow-crash.ts`（≈15）/ `flow-agent.ts`（≈11） | 英文分片（无任何 import）：`enFlowProjects` / `enFlowDelivery` / `enFlowPickbook` / `enFlowCrash` / `enFlowAgent`，键序与 zh 一一对应，值按表 en 列逐字写入（普通对象字面量，无 `as const`） |
| `src/shared/i18n/zh-CN.ts`（10 → 15 非空） | 新增 5 个 `.ts` 后缀 import（`./zh/flow-projects.ts` … `./zh/flow-agent.ts`）；`zhCN` 尾部追加 `...zhFlowProjects, ...zhFlowDelivery, ...zhFlowPickbook, ...zhFlowCrash, ...zhFlowAgent`；`MessageKey = keyof typeof zhCN` 不变；既有 1026 key 0 改动 |
| `src/shared/i18n/en-US.ts`（18 → 28 非空） | 同上 5 个 en 分片 import 与 spread；`Record<MessageKey, string>` 不变 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数断言 `1026` → **`1292`**（其余 0 改动；`EN_CJK_ALLOW` / 占位符 / 非空 / 无重复 key 断言不变） |
| **删除** `src/renderer/src/features/projects/copy.ts`（180 非空 / 157 中文行） | `git rm`；`PROJECTS_COPY` 0 引用 |
| **删除** `src/renderer/src/features/delivery/copy.ts`（60 / 49） | `git rm`；`DELIVERY_COPY` 0 引用 |
| **删除** `src/renderer/src/features/pickbook/copy.ts`（40 / 35） | `git rm`；`PICKBOOK_UI_COPY` 0 引用 |
| **删除** `src/renderer/src/features/reliability/copy.ts`（14 / 12） | `git rm`；`CRASH_GUIDE_COPY` 0 引用 |
| **删除** `src/renderer/src/features/agent/copy.ts`（12 / 8） | `git rm`；`AGENT_CONFIRM_COPY` 0 引用 |
| `src/renderer/src/features/projects/projectView.ts`（135 → ≤185） | 去 `./copy` import，加 `translate / Locale / MessageKey` + `getLocale`；5 张字面量 key 映射（`STEP_LABEL_KEY` 4 / `CHIP_LABEL_KEY` 4 / `CHIP_EMPTY_KEY` 4 / `SOURCE_BADGE_KEY` 5 / 其余直译）；14 个带文案函数加 `locale: Locale = getLocale()` 末参（§3.2）；`confidenceText` 直接算 `${Math.round(c * 100)}%`；`canCreateProject` / `canSubmitEdit` / `importPercent` / `canBackfill` 不变 |
| `src/renderer/src/features/delivery/view.ts`（55 → ≤95） | 去 `./copy` import；`MODE_LABEL_KEY`（4 个字面量 key）；`modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` 加 `locale` 默认参数；新增内部 `edgeLabel(edge, locale)`（`null` → `flow.delivery.originalSize`，否则 `flow.delivery.edgeLabel` `{ edge }`）；`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` 不变 |
| `src/renderer/src/features/pickbook/view.ts`（46 → ≤72） | 去 `./copy` import；`progressText` / `resultSummary` / `pickExportNotice` 加 `locale` 默认参数（`progressRender` `{ done, total }`、`resultPdf` `{ count, size, pages }`、`resultHtml` `{ count, size }`、`noticePdf` / `noticeHtml`、`noticeFailed` `{ count }`）；`isExportCancelled` / `exportPercent` / `shouldSuggestSplit` 不变 |
| `src/renderer/src/features/shell/DeliverMode.tsx`（201 → ≤210） | `useI18n()`；6 处 `PROJECTS_COPY`（`noLibraryTitle` / `noLibraryBody` / `backToLibrary` / `tabsLabel` / `tabProjects` / `tabSessions`）改 `t('flow.projects.*')`；自身 7 行 `notify(...)`（回传 / 导出提示）**不动**（6-G2）；`pickExportNotice` 调用点不变（默认 locale 取当前语言） |
| `src/renderer/src/features/projects/*.tsx`（10 个组件，见 §3.2） | 各加 `const { t, locale } = useI18n()`；`PROJECTS_COPY.x` → `t('flow.projects.x')`，带参函数 → `t(key, { … })`；调用 view 文案函数传 `locale`（`nameError` / `importProgressText` / `projectStatsLine` / `projectFlowSteps` / `projectChips` / `projectPhotoEmptyText` / `ungroupedHintText` / `backfillSummaryLines` / `sourceBadgeText` / `candidateClueText` / `multiBadgeText` / `existingRetouchedBadge` / `pairProgressText`）；`confidenceText` 不传 locale |
| `src/renderer/src/features/projects/usePairing.ts`（206 → ≤215）/ `useProjects.ts`（177 → ≤184） | hook 内 `const { t } = useI18n()`；7 处 / 2 处 `PROJECTS_COPY` → `t('flow.projects.*')`；用到 `t` 的 `useCallback` 依赖补 `t` |
| `src/renderer/src/features/delivery/{BundleResultPanel,FinalsResultPanel,ProjectDeliverDialog}.tsx`（60 / 65 / 260 → ≤66 / ≤71 / ≤276） | 各 `const { t, locale } = useI18n()`；`DELIVERY_COPY.*` → `t('flow.delivery.*')`（带参传 `{ count, size, message, … }`）；`bundleScopeLine(result, locale)` / `verifyLine(result, locale)` / `finalsFileDims(file, locale)` / `settingsSummary(defaults, locale)` / `scopeLabel(scope, count, locale)` |
| `src/renderer/src/features/pickbook/{ExportFormatPicker,ExportResultPanel,ExportRunPanel}.tsx`（94 / 53 / 57 → ≤102 / ≤60 / ≤65） | 各 `const { t, locale } = useI18n()`；`PICKBOOK_UI_COPY.*` → `t('flow.pickbook.*')`（`splitWarnInput(count)` / `failedSkipped(n)` → `{ count }`）；`progressText(progress, locale)` / `resultSummary(result, locale)`；`ExportFormatPicker` 的 `FORMATS` / `LANGS` 选项 `label` / `note` 改 `t()` |
| `src/renderer/src/features/reliability/CrashGuide.tsx`（94 → ≤100） | `const { t } = useI18n()`；12 个 `CRASH_GUIDE_COPY.*` → `t('flow.crash.*')`（`exported(path, size)` / `exportFailed(message)` / `openFailed(message)` → `{ path, size }` / `{ message }`） |
| `src/renderer/src/features/agent/AgentConfirmHost.tsx`（46 → ≤56） | `const { t } = useI18n()`；`ACTION_LABEL_KEY: Record<string, MessageKey>`（3 个字面量 key：`flow.agent.actions.{tag_photos,set_note,save_smart_folder}`）；`actions[current.tool] ?? current.tool` → 映射命中 `t(key)` 否则 `current.tool`；其余 7 个 `AGENT_CONFIRM_COPY.*` → `t('flow.agent.*')` |
| `src/renderer/src/components/PickExportDialog.tsx`（394 → **≤394 只降不涨**） | import 行 `import { PICKBOOK_UI_COPY } from '../features/pickbook/copy'` → `import { useI18n } from '../hooks/useI18n'`（同行替换）；组件内 +`const { t } = useI18n()`（+1 行）；`@shared/pick` 的 5 行 import 合并为 1 行（−4 行）；6 处引用改 `t('flow.pickbook.dialogTitlePdf')` / `dialogTitleHtml` / `cancelled` / `submitBusy` / `submitPdf` / `submitHtml`；**其余 28 行自有中文（关闭（Esc）/ 已选 N 张 / 表单 / 说明段等）0 diff** |
| `src/renderer/src/features/projects/projectView.test.ts`（189 → ≤205；中文行 62 持平） | 既有用例 0 改动；**+1 英文用例**（§3.5，无中文行） |
| `src/renderer/src/features/delivery/view.test.ts`（133 → ≤150；中文行 31 持平） | 既有用例 0 改动；**+1 英文用例**（输入只用 ASCII，避免新增中文行） |
| `src/renderer/src/features/pickbook/view.test.ts`（77 → ≤92；中文行 21 持平） | 既有用例 0 改动；**+1 英文用例** |
| `scripts/check-screenshots.mjs`（1812 → ≤1840 非空） | ① 15 处依赖这 5 个模块中文的选择器 / 断言改 `DICT[...]` / `tpl(...)`（§3.4 清单）；② `SCENES` 的 6 个场景加 `en: true`：`06-pick-delivery` / `10-deliver-empty` / `14-project-detail` / `15-pairing` / `17-delivery-bundle` / `20-crash-recovery`；`description` / `state` 0 改动；③ 其余流程 / 比较 / 构建 / 加载逻辑 0 改动 |
| `tests/visual/baseline-en/` | `npm run update:screenshots:en` 重录 **18 场景**（原 12 张 01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26 + 新 6 张 06 / 10 / 14 / 15 / 17 / 20）+ `manifest.json` 18 条（`locale: "en-US"`） |
| `tests/visual/baseline/` | **0 改动**（中文 26 张 PNG 0 diff、`manifest.json` 0 diff；不重录） |
| `scripts/i18n-baseline.json` | `--update` 只降：移出 **5** 个文件 / **261** 行（`features/projects/copy.ts` 157、`features/delivery/copy.ts` 49、`features/pickbook/copy.ts` 35、`features/reliability/copy.ts` 12、`features/agent/copy.ts` 8）→ **232 文件 / 3,523 行**（以实际为准；其余文件行数持平） |

**明确不做（硬边界）**：

- **不迁 6-G2 / 6-G3 范围**：`features/cull/*`（`CullWorkspace` 26 / `CullCompare` 10 / `cullView` 10 / `CullReportCard` 7 / `useCull` 7 / `useCullKeys` 1）/ `hooks/useImport.ts`（17）/ `components/ImportDialog.tsx`（12）/ `ImportStatusCard.tsx`（31）/ `ResumeImportCard.tsx`（8）/ `DraftPhotoPicker.tsx`（21）/ `PickDelivery.tsx`（79）/ `PickImportDialog.tsx`（34）/ `PickExportDialog.tsx` 自身 28 行 / `FinalsExportDialog.tsx`（47）/ `DeliverMode.tsx` 自身 7 行 notify / `App.tsx`（153）/ `PortraitWorkspace.tsx`（81）/ `PortraitReview.tsx`（17）/ `PortraitStatusCard.tsx`（6）/ `Lightbox.tsx`（36）/ `Gallery.tsx`（15）/ `DetailPanel.tsx`（2）/ `components/inspector/*`（132）/ `EquipmentDialog.tsx`（94）/ `GearSearch.tsx`（27）/ `AutoTagDialog`（28）/ `SmartFilterDialog`（28）/ `AdviceDialog`（18）/ `AutoBackupDialog`（21）/ `SelfHealDialog`（21）/ `components/selfheal/RebuildSection.tsx`（18）/ `RelocateDialog`（20）/ `DuplicatesDialog`（8）/ `AiDataNotice`（4）/ `hooks/useShortcuts.ts`（2）/ `lib/format.ts`（含 `COLOR_OPTIONS`）/ `lib/aiQuota.ts` / `lib/aiCost.ts` / `lib/aiScope.ts` / `lib/urlImport.ts` / `lib/errorHint.ts` / `dev/KitGallery.tsx`（65）/ `components/settings/useLlmSettings.ts`（1）0 diff。
- **不迁主进程 / 共享数据层（6-H）**：`src/main/**` 全部（`gear.ts` / `catalog.ts` / `db.ts` / `ipc.ts` / `llm/*` / `pick.ts` / `pickHtml.ts` / `backup.ts` / `xmp.ts` / `delivery/*` / `finals.ts` / `libraries.ts` / `tagCategoryDefaults.ts` / `clip/models.ts` / `projects/*` / `agent/*` / `selfheal/*` 等）0 diff；`src/shared/{pick.ts,llm.ts,quota.ts,settingsTransfer.ts,tagCategories.ts,skins.ts,thumbs.ts}` 0 diff；`src/preload/index.ts` 0 diff。
- **不改 6-A–6-F 已迁文件**：`settings/**` 全部、`Welcome.tsx` / `SelfHealEntry` / `OnboardingSteps` / `FirstRunDialog` / `lib/{format.ts,llmHint.ts,i18n.ts}` / `settings/llmText.ts` / `semanticText.ts` / `metricsView.ts` / `agentConnection.ts` / `components/ui/*` / `TitleBar` / `ModeTabs` / `HelpDialog` / `paletteItems` / `CommandPalette` / `LibrarySwitcher` / `Sidebar` / `Toolbar` / `AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill` / `shared/menu.ts` / `main/*` 0 diff。
- **不改** `shared/i18n/{index,intl}.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `scripts/check-ui-guards.mjs` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / README / 零新依赖 / 不新增 IPC / 不改 config 键 / `lunaris:*` 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；字典入口不新增依赖、分片无 import。
- **快照 29 条不上调**；`PickExportDialog.tsx` ≤394（只降不涨）。
- **不重录**中文 26 张 PNG（含 `13-pick-export-pdf` 既有日期差异）；不新建中文场景；`manifest.json` 0 改动。
- **英文基线只新增 6 个场景**（`13` / `16` 仍为中文：`PickExportDialog` 自身文案与 `PickImportDialog` / `PickDelivery` 待 6-G2）；英文截图里 fixture 内容数据（项目名 / 客户名 / 文件名 / 错误摘要）保持中文，不做本地化；en 文案若撑破布局优先微调 en 译文（zh 不动）并同步分片后重录。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 266 个 key（总 1292）

> **落点**：既有 1026 key 一字不动；新增 266 key 写入 5 对纯数据分片：`zh|en/flow-projects.ts`（**158**：`flow.projects.*`）、`flow-delivery.ts`（**52**）、`flow-pickbook.ts`（**36**）、`flow-crash.ts`（**12**）、`flow-agent.ts`（**8**）；每片 ≤170 非空（`flow-projects` 158 key + 3 行 ≈ 161，为最满一片，R3 350 上限不放宽）；入口 `zh-CN.ts` / `en-US.ts` 只加 5 个 `.ts` 后缀 import + spread。

> 硬性口径：**zh 列必须与 `copy.ts` 现有文案逐字一致**（`…` `：` `「」` `·` `——` `（` `×` `≤` 都不能差）→ 中文 26 场景 0 差异；en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点（`…` `·` `×` `≤` `—` 为语言中立符号可用）；占位符 zh / en 同集合（`{count}` `{message}` `{name}` `{done}` `{total}` `{current}` `{added}` `{skipped}` `{failed}` `{claimed}` `{explicit}` `{basename}` `{exif}` `{pending}` `{ambiguous}` `{unmatched}` `{remaining}` `{originals}` `{retouchedOriginals}` `{selected}` `{delivered}` `{edge}` `{quality}` `{text}` `{label}` `{size}` `{pages}` `{path}`）；可能为 1 的计数名词用 `project(s)` / `photo(s)` 等 `(s)` 写法。

- 命名：`flow.projects.<同 PROJECTS_COPY 键路径>`（嵌套对象用点号：`steps.originals` / `chips.original` / `photosEmpty.original` / `sourceBadges.explicit`）；`flow.delivery.<同 DELIVERY_COPY>`（`modeLabels.jpeg` 等）；`flow.pickbook.<同 PICKBOOK_UI_COPY>`；`flow.crash.<同 CRASH_GUIDE_COPY>`；`flow.agent.<同 AGENT_CONFIRM_COPY>`（`actions.tag_photos` 等）。
- **五处特殊口径（必须逐字照做）**：
  1. `flow.projects.statsLine`：模板四占位 `入围 {originals} · 已修 {retouchedOriginals} · 已选 {selected} · 已交付 {delivered}`（en `Originals {originals} · Retouched {retouchedOriginals} · Selected {selected} · Delivered {delivered}`）——`projectView.ts` 由 `stats` 拆四个实参传入；
  2. `flow.projects.importProgress`：模板 `正在导入 {done} / {total}{current}`（en `Importing {done} / {total}{current}`）——`importProgressText` 传 `current: progress.current ? \` · ${progress.current}\` : ''`（`current` 为空时不留空格，与旧模板输出逐字一致）；
  3. `flow.delivery.edgeLabel` 只存 `长边 {edge}`（`Long edge {edge}`）；`edge === null` 分支在 `delivery/view.ts` 用 `flow.delivery.originalSize`（`原尺寸` / `Original size`，旧 `DELIVERY_COPY.originalSize` 原本无直接引用，本 change 起由 `edgeLabel` 分支消费）；
  4. `flow.delivery.renamedSuffix` / `skippedSuffix` 的 zh / en 值**以 1 个空格开头**（` · {count} 张重名已加序号` / ` · {count} renamed to avoid duplicates`），拼在标题后；`flow.pickbook.noticeFailed` 的 **en 值以 1 个空格开头**（` ({count} failed to read and were skipped)`），zh 值以全角 `（` 开头（不加空格）；
  5. `flow.projects.pairingConfidence` **不进字典**：`projectView.ts` 的 `confidenceText(confidence)` 保留 `${Math.round(confidence * 100)}%` 原实现（语言中立，签名不变、不传 locale）。
- 字面量 key 映射（I2 要求完整 key 字面量出现在非测试源码里，**禁止**用 `` `flow.projects.photosEmpty.${chip}` `` 这类拼接）：
  - `projectView.ts`：`STEP_LABEL_KEY`（4）/ `CHIP_LABEL_KEY`（4）/ `CHIP_EMPTY_KEY`（4）/ `SOURCE_BADGE_KEY`（5，`explicit` / `basename` / `exif` / `manual` / `pending`，未命中回退 `pending`）；
  - `delivery/view.ts`：`MODE_LABEL_KEY`（4：`jpeg` / `png` / `webp` / `copy`）；
  - `AgentConfirmHost.tsx`：`ACTION_LABEL_KEY`（3：`tag_photos` / `set_note` / `save_smart_folder`）。
- 同值不同 key（**不要合并**，各归各域）：`flow.projects.cancel` / `flow.delivery.cancel` / `flow.pickbook.cancel`（与既有 `dialog.cancel` 并存）；`flow.projects.save` 与 `common.save` 同值；`flow.projects.pairingClose`（`关闭`）与 `common.close` 同值；`flow.delivery.done` / `flow.projects.backfillDone`（`完成`）；`flow.crash.close`（`知道了`）与 `dialog.gotIt` 同值；`flow.delivery.dialogTitle` 与 `flow.projects.bundleAction` 同值（`打包交付` / `Bundle delivery`）。

#### flow-projects 分片（flow.projects.*，158）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.projects.tabsLabel` | `交付视图` | `Delivery view` |
| `flow.projects.tabProjects` | `项目` | `Projects` |
| `flow.projects.tabSessions` | `选片单` | `Pick lists` |
| `flow.projects.noLibraryTitle` | `先打开图库` | `Open a library first` |
| `flow.projects.noLibraryBody` | `项目和选片单都需要图库。` | `Projects and pick lists both need a library.` |
| `flow.projects.backToLibrary` | `回到图库` | `Back to library` |
| `flow.projects.listTitle` | `项目` | `Projects` |
| `flow.projects.listSubtitle` | `共 {count} 个项目` | `{count} project(s)` |
| `flow.projects.newProject` | `新建项目` | `New project` |
| `flow.projects.listLoading` | `正在读取项目…` | `Loading projects…` |
| `flow.projects.listError` | `读取项目失败：{message}` | `Failed to load projects: {message}` |
| `flow.projects.listEmptyTitle` | `还没有项目` | `No projects yet` |
| `flow.projects.listEmptyBody` | `把一次拍摄的照片归成一个项目，选片与交付都在这里继续。` | `Group the photos from one shoot into a project, then pick and deliver from here.` |
| `flow.projects.listEmptyAction` | `新建第一个项目` | `Create your first project` |
| `flow.projects.deliveredBadge` | `已交付` | `Delivered` |
| `flow.projects.statsLine` | `入围 {originals} · 已修 {retouchedOriginals} · 已选 {selected} · 已交付 {delivered}` | `Originals {originals} · Retouched {retouchedOriginals} · Selected {selected} · Delivered {delivered}` |
| `flow.projects.ungroupedTitle` | `未分组 {count} 张` | `Ungrouped {count}` |
| `flow.projects.ungroupedHint` | `没有归入项目的照片` | `Photos not in any project` |
| `flow.projects.ungroupedAction` | `去图库看看` | `Browse library` |
| `flow.projects.ungroupedNone` | `照片都已归入项目` | `All photos are in projects` |
| `flow.projects.backToProjects` | `项目` | `Projects` |
| `flow.projects.edit` | `编辑` | `Edit` |
| `flow.projects.delete` | `删除` | `Delete` |
| `flow.projects.markDelivered` | `标记已交付` | `Mark delivered` |
| `flow.projects.unmarkDelivered` | `取消已交付` | `Unmark delivered` |
| `flow.projects.deliveredState` | `已交付` | `Delivered` |
| `flow.projects.steps.originals` | `入围` | `Originals` |
| `flow.projects.steps.retouchedOriginals` | `已修` | `Retouched` |
| `flow.projects.steps.selected` | `已选` | `Selected` |
| `flow.projects.steps.delivered` | `已交付` | `Delivered` |
| `flow.projects.chips.original` | `原片` | `Originals` |
| `flow.projects.chips.retouched` | `成片` | `Retouched` |
| `flow.projects.chips.pending` | `待修` | `To retouch` |
| `flow.projects.chips.delivered` | `已交付` | `Delivered` |
| `flow.projects.chipsLabel` | `筛选照片` | `Filter photos` |
| `flow.projects.loadError` | `读取项目失败：{message}` | `Failed to load project: {message}` |
| `flow.projects.photosLoading` | `正在读取照片…` | `Loading photos…` |
| `flow.projects.photosError` | `读取照片失败：{message}` | `Failed to load photos: {message}` |
| `flow.projects.photosEmpty.original` | `项目里还没有原片` | `No originals in this project yet` |
| `flow.projects.photosEmpty.retouched` | `还没有成片` | `No retouched photos yet` |
| `flow.projects.photosEmpty.pending` | `没有待修的原片` | `No originals waiting for retouching` |
| `flow.projects.photosEmpty.delivered` | `还没标记交付` | `Nothing marked as delivered yet` |
| `flow.projects.missingBadge` | `文件缺失` | `File missing` |
| `flow.projects.removePhoto` | `移出项目` | `Remove from project` |
| `flow.projects.toastPhotoRemoved` | `已移出项目，照片仍在图库` | `Removed from the project; the photo stays in the library` |
| `flow.projects.removePhotoFailed` | `移出失败：{message}` | `Remove failed: {message}` |
| `flow.projects.deliveredFailed` | `更新交付状态失败：{message}` | `Failed to update delivery status: {message}` |
| `flow.projects.editTitle` | `编辑项目` | `Edit project` |
| `flow.projects.save` | `保存` | `Save` |
| `flow.projects.cancel` | `取消` | `Cancel` |
| `flow.projects.fieldName` | `项目名` | `Project name` |
| `flow.projects.fieldNamePlaceholder` | `例如：冬日街拍` | `e.g. Winter street shoot` |
| `flow.projects.fieldClient` | `客户` | `Client` |
| `flow.projects.fieldClientPlaceholder` | `例如：林小满` | `e.g. Lin Xiaoman` |
| `flow.projects.fieldNote` | `备注` | `Note` |
| `flow.projects.fieldNotePlaceholder` | `给这次拍摄留一句备注` | `Jot down a note for this shoot` |
| `flow.projects.nameRequired` | `请填写项目名` | `Enter a project name` |
| `flow.projects.nameTooLong` | `项目名不能超过 120 字` | `Project name cannot exceed 120 characters` |
| `flow.projects.saveFailed` | `保存失败：{message}` | `Save failed: {message}` |
| `flow.projects.deleteTitle` | `删除这个项目？` | `Delete this project?` |
| `flow.projects.deleteBody` | `只删除项目，照片仍保留在图库。` | `Only the project is deleted; photos stay in the library.` |
| `flow.projects.deleteConfirm` | `删除项目` | `Delete project` |
| `flow.projects.deleteFailed` | `删除失败：{message}` | `Delete failed: {message}` |
| `flow.projects.deletedToast` | `已删除项目「{name}」` | `Deleted project "{name}"` |
| `flow.projects.newTitle` | `新建项目` | `New project` |
| `flow.projects.sourceLabel` | `照片来源` | `Photo source` |
| `flow.projects.sourceLibrary` | `从图库选照片` | `Pick from library` |
| `flow.projects.sourceFolder` | `从文件夹导入` | `Import from folder` |
| `flow.projects.sourceFolderHint` | `导入整个文件夹（含子目录）的照片并归入新项目；原图不会被移动或复制。` | `Import photos from a whole folder (including subfolders) into a new project; originals are not moved or copied.` |
| `flow.projects.pickFolder` | `选择文件夹…` | `Choose folder…` |
| `flow.projects.folderPicked` | `已选文件夹：{dir}` | `Folder selected: {dir}` |
| `flow.projects.folderNotPicked` | `还没有选择文件夹` | `No folder selected yet` |
| `flow.projects.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search file name, tags, notes…` |
| `flow.projects.searchAria` | `搜索要加入项目的照片` | `Search photos to add to the project` |
| `flow.projects.pickerLoading` | `正在读取图库…` | `Loading library…` |
| `flow.projects.pickerEmpty` | `没有匹配的照片` | `No matching photos` |
| `flow.projects.pickerEmptyNoQuery` | `图库里还没有照片` | `No photos in the library yet` |
| `flow.projects.pickerHint` | `点缩略图切换选中；默认显示最近 120 张，可用搜索找。` | `Click thumbnails to toggle selection; shows the latest 120 by default, use search to find more.` |
| `flow.projects.pickedCount` | `已选 {count} 张` | `{count} selected` |
| `flow.projects.submitCreate` | `创建项目（{count} 张）` | `Create project ({count} photos)` |
| `flow.projects.submitFolder` | `导入并创建项目` | `Import and create project` |
| `flow.projects.submitting` | `正在创建…` | `Creating…` |
| `flow.projects.importing` | `正在导入…` | `Importing…` |
| `flow.projects.importScanning` | `正在扫描文件夹…` | `Scanning folder…` |
| `flow.projects.importProgress` | `正在导入 {done} / {total}{current}` | `Importing {done} / {total}{current}` |
| `flow.projects.importProgressLabel` | `导入进度` | `Import progress` |
| `flow.projects.createFailed` | `创建失败：{message}` | `Create failed: {message}` |
| `flow.projects.importFailed` | `导入失败：{message}` | `Import failed: {message}` |
| `flow.projects.importedToast` | `已导入 {added} 张（跳过 {skipped}，失败 {failed}）` | `Imported {added} photos (skipped {skipped}, failed {failed})` |
| `flow.projects.createdToast` | `已创建项目「{name}」` | `Created project "{name}"` |
| `flow.projects.backfillAction` | `回填成片` | `Backfill retouched` |
| `flow.projects.backfillNeedsOriginals` | `先往项目里加原片` | `Add originals to the project first` |
| `flow.projects.bundleAction` | `打包交付` | `Bundle delivery` |
| `flow.projects.bundleNeedsRetouched` | `先回填成片` | `Backfill retouched photos first` |
| `flow.projects.backfillTitle` | `回填成片` | `Backfill retouched` |
| `flow.projects.backfillHint` | `保留原文件名或 EXIF 最省心；也可以拖入成片文件夹或图片。` | `Keeping the original file name or EXIF is easiest; you can also drop a retouched folder or images.` |
| `flow.projects.pickRetouchedFolder` | `选择成片文件夹…` | `Choose retouched folder…` |
| `flow.projects.backfillDropTitle` | `把成片文件夹或图片拖到这里` | `Drop the retouched folder or images here` |
| `flow.projects.backfillDropSub` | `支持多个文件；原图不会被移动或复制。` | `Multiple files supported; originals are not moved or copied.` |
| `flow.projects.backfillDropEmpty` | `没有识别到可认领的图片路径` | `No claimable image paths found` |
| `flow.projects.backfillMatching` | `正在匹配…` | `Matching…` |
| `flow.projects.backfillFailed` | `回填失败：{message}` | `Backfill failed: {message}` |
| `flow.projects.backfillSummaryTitle` | `回填摘要` | `Backfill summary` |
| `flow.projects.backfillClaimLine` | `认领 {claimed} 张成片：显式 {explicit} · 基名 {basename} · EXIF {exif}` | `Claimed {claimed} retouched photos: explicit {explicit} · basename {basename} · EXIF {exif}` |
| `flow.projects.backfillPendingLine` | `待配对 {pending} 张（歧义 {ambiguous} · 无候选 {unmatched}）` | `Pending pairing: {pending} (ambiguous {ambiguous} · no candidate {unmatched})` |
| `flow.projects.backfillMissingLine` | `原片还缺成片 {count} 张` | `Originals still missing retouched: {count}` |
| `flow.projects.backfillMultiLine` | `同一原片多张成片 {count} 处` | `Originals with multiple retouched: {count}` |
| `flow.projects.backfillSkippedExistingLine` | `已认领过（跳过 {count} 张）` | `Already claimed (skipped {count})` |
| `flow.projects.backfillSkippedOriginalLine` | `已是原片（跳过 {count} 张）` | `Already an original (skipped {count})` |
| `flow.projects.backfillGoPairing` | `去配对（{count}）` | `Go to pairing ({count})` |
| `flow.projects.backfillDone` | `完成` | `Done` |
| `flow.projects.sourceBadges.explicit` | `显式` | `Explicit` |
| `flow.projects.sourceBadges.basename` | `基名` | `Basename` |
| `flow.projects.sourceBadges.exif` | `EXIF` | `EXIF` |
| `flow.projects.sourceBadges.manual` | `人工` | `Manual` |
| `flow.projects.sourceBadges.pending` | `待配对` | `Unpaired` |
| `flow.projects.multiRetouchedBadge` | `成片 ×{count}` | `Retouched ×{count}` |
| `flow.projects.pendingBanner` | `{count} 张成片待配对` | `{count} retouched photo(s) to pair` |
| `flow.projects.goPairing` | `去配对` | `Go to pairing` |
| `flow.projects.pairingTitle` | `配对成片` | `Pair retouched photos` |
| `flow.projects.pairingClose` | `关闭` | `Close` |
| `flow.projects.pairingTabPending` | `待配对` | `To pair` |
| `flow.projects.pairingTabPaired` | `已配对` | `Paired` |
| `flow.projects.pairingProgress` | `待配对 {remaining} / {total}` | `To pair {remaining} / {total}` |
| `flow.projects.pairingLoading` | `正在读取成片…` | `Loading retouched photos…` |
| `flow.projects.pairingLoadError` | `读取失败：{message}` | `Load failed: {message}` |
| `flow.projects.pairingEmptyTitle` | `没有待配对的成片` | `No retouched photos to pair` |
| `flow.projects.pairingEmptyBody` | `所有成片都已配对，或还没有认领成片。` | `All retouched photos are paired, or none have been claimed yet.` |
| `flow.projects.pairingDoneTitle` | `这一轮看完了` | `You are done with this round` |
| `flow.projects.pairingDoneBody` | `还有 {remaining} 张待配对，可以点左侧继续，或返回项目。` | `{remaining} still to pair. Click on the left to continue, or go back to the project.` |
| `flow.projects.pairingBack` | `返回项目` | `Back to project` |
| `flow.projects.pairingSkip` | `跳过` | `Skip` |
| `flow.projects.pairingSkipped` | `已跳过` | `Skipped` |
| `flow.projects.pairingPendingListTitle` | `待配对成片` | `Retouched to pair` |
| `flow.projects.pairingClueLabel` | `匹配线索` | `Match clue` |
| `flow.projects.pairingClueSameName` | `与原片 {name} 同名` | `Same name as original {name}` |
| `flow.projects.pairingClueSameNameMulti` | `与原片同名（{count} 张候选）` | `Same name as {count} originals` |
| `flow.projects.pairingClueExifUnique` | `EXIF 与 1 张原片一致` | `EXIF matches 1 original` |
| `flow.projects.pairingClueExifMulti` | `EXIF 与 {count} 张原片一致` | `EXIF matches {count} originals` |
| `flow.projects.pairingClueNone` | `没有匹配线索` | `No match clue` |
| `flow.projects.pairingCandidatesTitle` | `候选原片` | `Candidate originals` |
| `flow.projects.pairingAllOriginalsTitle` | `全部原片` | `All originals` |
| `flow.projects.pairingPickHint` | `点一张原片完成配对` | `Click an original to pair` |
| `flow.projects.pairingCandidateExisting` | `已有 {count} 张成片` | `{count} retouched photo(s) already` |
| `flow.projects.pairingCandidateSearchPlaceholder` | `搜索原片文件名…` | `Search original file names…` |
| `flow.projects.pairingCandidateSearchAria` | `搜索候选原片` | `Search candidate originals` |
| `flow.projects.pairingNoOriginals` | `项目里还没有原片` | `No originals in this project yet` |
| `flow.projects.pairingNoCandidates` | `没有匹配到原片` | `No matching originals` |
| `flow.projects.pairingPairFailed` | `配对失败：{message}` | `Pairing failed: {message}` |
| `flow.projects.pairingPairedToast` | `已配对到原片 {name}` | `Paired with original {name}` |
| `flow.projects.pairingUnpair` | `取消配对` | `Unpair` |
| `flow.projects.pairingUnpairFailed` | `取消配对失败：{message}` | `Unpair failed: {message}` |
| `flow.projects.pairingUnpairedToast` | `已取消配对` | `Unpaired` |
| `flow.projects.pairingPairedListTitle` | `已配对成片` | `Paired retouched` |
| `flow.projects.pairingNoPaired` | `还没有已配对的成片` | `No paired retouched photos yet` |
| `flow.projects.pairingReassign` | `改配` | `Reassign` |
| `flow.projects.pairingReassignHint` | `选择新的原片` | `Choose a new original` |
| `flow.projects.pairingReassignCancel` | `取消` | `Cancel` |

#### flow-delivery 分片（flow.delivery.*，52）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.delivery.modeLabels.jpeg` | `JPEG` | `JPEG` |
| `flow.delivery.modeLabels.png` | `PNG` | `PNG` |
| `flow.delivery.modeLabels.webp` | `WebP` | `WebP` |
| `flow.delivery.modeLabels.copy` | `原件复制` | `Copy original` |
| `flow.delivery.originalSize` | `原尺寸` | `Original size` |
| `flow.delivery.edgeLabel` | `长边 {edge}` | `Long edge {edge}` |
| `flow.delivery.qualityLabel` | `质量 {quality}` | `Quality {quality}` |
| `flow.delivery.watermarkLabel` | `水印「{text}」` | `Watermark "{text}"` |
| `flow.delivery.noWatermark` | `无水印` | `No watermark` |
| `flow.delivery.keepMetadata` | `保留拍摄信息` | `Keep shooting info` |
| `flow.delivery.stripMetadata` | `去掉 EXIF/GPS` | `Strip EXIF/GPS` |
| `flow.delivery.settingsCopy` | `原件复制 · 保留原文件` | `Copy original · keep as is` |
| `flow.delivery.scopeSelectedLabel` | `客户要的成片 · {count} 张` | `Client picks · {count}` |
| `flow.delivery.scopeAllLabel` | `全部成片 · {count} 张` | `All retouched · {count}` |
| `flow.delivery.scopeLine` | `交付范围：{label}` | `Delivery scope: {label}` |
| `flow.delivery.verifyPassed` | `写后回读全部通过（{count} 张）` | `Read-back after write passed for all {count}` |
| `flow.delivery.verifyFailedLine` | `写后回读未通过 {count} 张（已移除）` | `Read-back failed for {count} (removed)` |
| `flow.delivery.originalDims` | `原件` | `Original` |
| `flow.delivery.exportedTitle` | `已导出 {count} 张 · {size}` | `Exported {count} · {size}` |
| `flow.delivery.noNewFiles` | `没有导出新文件` | `No new files exported` |
| `flow.delivery.renamedSuffix` | ` · {count} 张重名已加序号` | ` · {count} renamed to avoid duplicates` |
| `flow.delivery.skippedSuffix` | ` · {count} 张重名已跳过` | ` · {count} skipped (duplicate names)` |
| `flow.delivery.fileDetailsTitle` | `文件明细（{count} 张）` | `Files ({count})` |
| `flow.delivery.moreFiles` | `另有 {count} 张见文件夹` | `{count} more in the folder` |
| `flow.delivery.failedTitle` | `{count} 张没能导出` | `{count} could not be exported` |
| `flow.delivery.failedBundleTitle` | `{count} 张未能导出` | `{count} could not be exported` |
| `flow.delivery.dialogTitle` | `打包交付` | `Bundle delivery` |
| `flow.delivery.intro` | `把成片导出到交付文件夹，并附上交付清单。` | `Export retouched photos to a delivery folder with a delivery list.` |
| `flow.delivery.scopeTitle` | `交付范围` | `Delivery scope` |
| `flow.delivery.scopeSelectedHint` | `客户回传里标记「要」的成片` | `Retouched photos the client marked "want" in the reply` |
| `flow.delivery.scopeAllHint` | `项目里的全部成片` | `All retouched photos in the project` |
| `flow.delivery.scopeDisabledHint` | `客户还没有标记要的成片，将交付全部成片` | `The client has not marked any picks yet; all retouched photos will be delivered` |
| `flow.delivery.settingsTitle` | `导出设置` | `Export settings` |
| `flow.delivery.settingsLoading` | `正在读取导出设置…` | `Loading export settings…` |
| `flow.delivery.settingsHint` | `导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。` | `Format and watermark follow the last "Export finals" settings; retouched photos keep their file names, duplicates get a number added.` |
| `flow.delivery.bundleNote` | `交付包会写入所选位置下的新建文件夹：成片/ + 交付清单.txt + 交付清单.json` | `The bundle is written to a new folder in the chosen location: a retouched subfolder plus a delivery list (.txt and .json)` |
| `flow.delivery.markDeliveredTitle` | `打包完成后标记项目为已交付` | `Mark the project as delivered after bundling` |
| `flow.delivery.markDeliveredHint` | `项目进度里的「已交付」会更新` | `Updates "Delivered" in the project progress` |
| `flow.delivery.close` | `关闭` | `Close` |
| `flow.delivery.cancel` | `取消` | `Cancel` |
| `flow.delivery.submit` | `选择位置并打包` | `Choose folder and bundle` |
| `flow.delivery.submitting` | `正在打包…` | `Bundling…` |
| `flow.delivery.runningTitle` | `正在打包` | `Bundling` |
| `flow.delivery.preparing` | `正在准备…` | `Preparing…` |
| `flow.delivery.progressLabel` | `交付打包进度` | `Bundle delivery progress` |
| `flow.delivery.bundleFailed` | `打包失败：{message}` | `Bundling failed: {message}` |
| `flow.delivery.bundleDeliveredTitle` | `已交付 {count} 张 · {size}` | `Delivered {count} · {size}` |
| `flow.delivery.manifestNote` | `交付清单.txt / 交付清单.json 已写入交付文件夹` | `Delivery list (.txt / .json) written to the delivery folder` |
| `flow.delivery.deliveredState` | `项目已交付` | `Project delivered` |
| `flow.delivery.undeliveredState` | `项目未标记交付` | `Project not marked delivered` |
| `flow.delivery.openFolder` | `打开文件夹` | `Open folder` |
| `flow.delivery.done` | `完成` | `Done` |

#### flow-pickbook 分片（flow.pickbook.*，36）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pickbook.formatLabel` | `导出格式` | `Export format` |
| `flow.pickbook.formatHtml` | `浏览页 HTML` | `Client page (HTML)` |
| `flow.pickbook.formatHtmlNote` | `单文件网页，电脑端 / 离线也能打开` | `Single-file web page; works on desktop and offline` |
| `flow.pickbook.formatPdf` | `选片册 PDF` | `Pickbook (PDF)` |
| `flow.pickbook.formatPdfNote` | `A4 竖版 · 微信里直接打开` | `A4 portrait · opens directly in WeChat` |
| `flow.pickbook.defaultTag` | `默认` | `Default` |
| `flow.pickbook.langLabel` | `选片册语言` | `Pickbook language` |
| `flow.pickbook.langZh` | `中文（默认）` | `Chinese (default)` |
| `flow.pickbook.langEn` | `English` | `English` |
| `flow.pickbook.langHint` | `选片册的封面、页眉页脚与说明使用所选语言` | `The cover, header, footer and notes of the pickbook use the chosen language` |
| `flow.pickbook.pdfSpec` | `A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致` | `A4 portrait · 12 photos per page · numbering starts at #001, matching the pick list` |
| `flow.pickbook.splitWarnInput` | `照片较多（{count} 张），建议分册导出（每册 ≤300 张），微信里打开更快` | `Lots of photos ({count}); split into volumes (≤300 each) for faster opening in WeChat` |
| `flow.pickbook.dialogTitleHtml` | `生成浏览页` | `Create client page` |
| `flow.pickbook.dialogTitlePdf` | `生成选片册 PDF` | `Create pickbook PDF` |
| `flow.pickbook.submitHtml` | `生成浏览页` | `Create client page` |
| `flow.pickbook.submitPdf` | `生成选片册 PDF` | `Create pickbook PDF` |
| `flow.pickbook.submitBusy` | `导出中…` | `Exporting…` |
| `flow.pickbook.progressHtml` | `正在压缩并加水印` | `Compressing and adding watermark` |
| `flow.pickbook.progressPreparing` | `正在准备…` | `Preparing…` |
| `flow.pickbook.progressRender` | `正在处理照片 {done} / {total}` | `Processing photos {done} / {total}` |
| `flow.pickbook.progressCompose` | `正在生成 PDF…` | `Generating PDF…` |
| `flow.pickbook.progressWrite` | `正在写入文件…` | `Writing file…` |
| `flow.pickbook.progressLabelHtml` | `浏览页生成进度` | `Client page progress` |
| `flow.pickbook.progressLabelPdf` | `选片册生成进度` | `Pickbook progress` |
| `flow.pickbook.cancel` | `取消` | `Cancel` |
| `flow.pickbook.cancelling` | `正在取消…` | `Cancelling…` |
| `flow.pickbook.cancelled` | `已取消` | `Cancelled` |
| `flow.pickbook.resultHtml` | `已生成 {count} 张的浏览页 · {size}` | `Created a client page with {count} photos · {size}` |
| `flow.pickbook.resultPdf` | `已生成 {count} 张的选片册 · {size} · {pages} 页` | `Created a pickbook with {count} photos · {size} · {pages} pages` |
| `flow.pickbook.resultTip` | `把文件发给对方。对方点「要 / 要修 / 不要」后复制结果发回来，再到「选片交付」粘贴。` | `Send the file to your client. They tap "Want / Retouch / Pass", copy the result back, then paste it in "Client delivery".` |
| `flow.pickbook.htmlSizeWarn` | `文件超过 20 MB，微信传输可能失败。建议把照片长边改成 800，或分两批导出。` | `The file is over 20 MB and may fail to send in WeChat. Try reducing the long edge to 800, or export in two batches.` |
| `flow.pickbook.splitWarnResult` | `文件较大 / 照片较多，建议分册导出` | `Large file / many photos; splitting into volumes is recommended` |
| `flow.pickbook.failedSkipped` | `{count} 张读不出来，已跳过` | `{count} could not be read and were skipped` |
| `flow.pickbook.noticeHtml` | `已生成浏览页 · {count} 张 · {size}` | `Client page created · {count} · {size}` |
| `flow.pickbook.noticePdf` | `已生成选片册 · {count} 张 · {size} · {pages} 页` | `Pickbook created · {count} · {size} · {pages} pages` |
| `flow.pickbook.noticeFailed` | `（{count} 张读取失败已跳过）` | ` ({count} failed to read and were skipped)` |

#### flow-crash 分片（flow.crash.*，12）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.crash.title` | `上次运行异常退出` | `The last session exited unexpectedly` |
| `flow.crash.bodyFatal` | `上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。` | `The last session hit an unhandled error and quit. Your library data is still on disk and you can keep working.` |
| `flow.crash.bodyGeneric` | `上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。` | `The last session did not close normally (a crash, force quit or power loss). Your library data is still on disk and you can keep working.` |
| `flow.crash.summaryLabel` | `错误摘要` | `Error summary` |
| `flow.crash.hint` | `导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。` | `Export a diagnostics bundle and send it to the developer to help pinpoint the issue: it contains redacted run logs only, with no photos, library paths, API keys or database files.` |
| `flow.crash.exportAction` | `导出诊断包…` | `Export diagnostics…` |
| `flow.crash.exporting` | `导出中…` | `Exporting…` |
| `flow.crash.openLogDir` | `打开日志目录` | `Open log folder` |
| `flow.crash.close` | `知道了` | `Got it` |
| `flow.crash.exported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `flow.crash.exportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `flow.crash.openFailed` | `打开日志目录失败：{message}` | `Failed to open the log folder: {message}` |

#### flow-agent 分片（flow.agent.*，8）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.agent.title` | `AI 助手请求确认` | `AI assistant confirmation` |
| `flow.agent.actions.tag_photos` | `移除照片标签` | `Remove photo tags` |
| `flow.agent.actions.set_note` | `覆盖照片备注` | `Overwrite photo notes` |
| `flow.agent.actions.save_smart_folder` | `保存或覆盖智能文件夹` | `Save or overwrite smart folders` |
| `flow.agent.body` | `外部 AI 助手正在请求执行破坏性操作：只改图库索引，不改原图、不写 XMP、不进撤销栈。只对这一次生效，不会记住「总是允许」。` | `An external AI assistant is requesting a destructive action: only the library index is changed — originals are not touched, XMP is not written and nothing enters the undo stack. This applies to this request only; "always allow" is never remembered.` |
| `flow.agent.summaryLabel` | `参数摘要` | `Arguments` |
| `flow.agent.deny` | `拒绝` | `Deny` |
| `flow.agent.allow` | `允许这一次` | `Allow this time` |

### 3.2 逐文件落地口径

**A. `features/projects/projectView.ts`（135 → ≤185 非空）**

- 顶部：`import { translate, type Locale, type MessageKey } from '@shared/i18n'`、`import { getLocale } from '../../lib/i18n'`（删 `import { PROJECTS_COPY } from './copy'`）。
- 14 个带文案函数改签名（`locale: Locale = getLocale()` 末参；未传时行为与旧版逐字一致）：
  - `projectFlowSteps(stats, locale?)` → `label: translate(locale, STEP_LABEL_KEY[key])`
  - `projectChips(locale?)` → `label: translate(locale, CHIP_LABEL_KEY[id])`
  - `projectStatsLine(stats, locale?)` → `translate(locale, 'flow.projects.statsLine', { originals: stats.originals, retouchedOriginals: stats.retouchedOriginals, selected: stats.selected, delivered: stats.delivered })`
  - `projectPhotoEmptyText(chip, locale?)` → `translate(locale, CHIP_EMPTY_KEY[chip])`
  - `ungroupedHintText(count, locale?)` → `count > 0 ? translate(locale, 'flow.projects.ungroupedHint') : translate(locale, 'flow.projects.ungroupedNone')`
  - `nameError(name, locale?)` → `translate(locale, 'flow.projects.nameRequired')` / `'flow.projects.nameTooLong'`
  - `importProgressText(progress, locale?)` → 扫描 / 空 → `translate(locale, 'flow.projects.importScanning')`；否则 `translate(locale, 'flow.projects.importProgress', { done: progress.done, total: progress.total, current: progress.current ? \` · ${progress.current}\` : '' })`
  - `backfillSummaryLines(report, locale?)` → 6 条 `translate(locale, 'flow.projects.backfillClaimLine', { claimed, explicit, basename, exif })` / `backfillPendingLine` `{ pending, ambiguous, unmatched }` / `backfillMissingLine` `{ count }` / `backfillMultiLine` `{ count }`（`report.multiPerOriginal`）/ `backfillSkippedExistingLine` `{ count }` / `backfillSkippedOriginalLine` `{ count }`；`key` 字段（`claim` / `pending` / `missing` / `multi` / `skippedExisting` / `skippedOriginal`）与条件追加逻辑不变
  - `sourceBadgeText(photo, locale?)` → `translate(locale, SOURCE_BADGE_KEY[photo.linkMethod] ?? 'flow.projects.sourceBadges.pending')`（`role !== 'retouched'` → `null`；`derivedFrom === null || !linkMethod` → pending）
  - `candidateClueText(candidates, locale?)` → `pairingClueNone` / `pairingClueExifUnique` / `pairingClueExifMulti` `{ count }` / `pairingClueSameName` `{ name }` / `pairingClueSameNameMulti` `{ count }`
  - `multiBadgeText(count, locale?)` → `count >= 2 ? translate(locale, 'flow.projects.multiRetouchedBadge', { count }) : null`
  - `existingRetouchedBadge(count, locale?)` → `count > 0 ? translate(locale, 'flow.projects.pairingCandidateExisting', { count }) : null`
  - `pairProgressText(remaining, total, locale?)` → `translate(locale, 'flow.projects.pairingProgress', { remaining, total })`
  - `confidenceText(confidence)`（**签名不变**）→ `confidence === null ? '' : \`${Math.round(confidence * 100)}%\``
  - 不变：`canCreateProject`（内部 `nameError(name)` 走默认 locale 即可，签名不变）/ `canSubmitEdit` / `importPercent` / `canBackfill`。
- 测试导入与既有 189 行用例 0 改动（默认 locale = zh-CN）。

**B. `features/projects/*.tsx` 10 个组件**（每个都在组件函数体首行区加 `const { t, locale } = useI18n()`；`import { useI18n } from '../../hooks/useI18n'`）：

| 文件 | 非空上限 | 要点 |
| --- | --- | --- |
| `NewProjectDialog.tsx` | ≤345 | 32 处 `PROJECTS_COPY.*` → `t('flow.projects.*')`；`PROJECTS_COPY.listError(explainError(err))` → `t('flow.projects.listError', { message: explainError(err) })` 同理 `importFailed` / `createFailed`；`createdToast(project.name)` → `{ name: project.name }`；`importedToast(added, skipped, failed)` → `{ added, skipped, failed }`；`folderPicked(dir)` / `pickedCount(selectedCount)` / `submitCreate(selectedCount)` → `{ dir }` / `{ count }`；`importProgressText(importedProgress, locale)`；`nameError(name, locale)`；`${PROJECTS_COPY.fieldName} *` → `` `${t('flow.projects.fieldName')} *` ``；`importPercent` 不变 |
| `ProjectList.tsx` | ≤140 | 11 处 → `t()`；`projectStatsLine(project.stats, locale)`、`ungroupedHintText(ungrouped, locale)`、`PROJECTS_COPY.ungroupedTitle(ungrouped)` → `t('flow.projects.ungroupedTitle', { count: ungrouped })`、`listSubtitle(projects.length)` → `{ count }` |
| `ProjectDetail.tsx` | ≤330 | 14 处 → `t()`；`projectFlowSteps(summary.stats, locale)` / `projectChips(locale)`；`loadError` / `photosError` / `deliveredFailed` / `removePhotoFailed` / `deletedToast(name)` → 带 `{ message }` / `{ name }` |
| `ProjectDialogs.tsx` | ≤170 | 16 处 → `t()`；`saveFailed` / `deleteFailed` 带 `{ message }`；`nameError(name, locale)` |
| `ProjectHeaderActions.tsx` | ≤76 | 9 处 → `t()`（`backfillAction` / `backfillNeedsOriginals` / `bundleAction` / `bundleNeedsRetouched` / `markDelivered` / `unmarkDelivered` / `edit` / `delete`） |
| `ProjectPhotoGrid.tsx` | ≤120 | 6 处 → `t()`（`photosLoading` / `missingBadge` / `removePhoto`（含模板 `${...} ${photo.name}` 写法保留）/ `goPairing`）；`projectPhotoEmptyText(chip, locale)` / `sourceBadgeText(photo, locale)` / `multiBadgeText(count, locale)` |
| `PairingPage.tsx` | ≤245 | 20 处 → `t()`；`pairingDoneBody(pending.length)` → `{ remaining }`；`pairProgressText(pending.length, retouched.length, locale)`、`candidateClueText(candidates ?? [], locale)` |
| `PairingCandidates.tsx` | ≤128 | 7 处 → `t()`；`existingRetouchedBadge(item.already, locale)`；`cancelLabel ?? t('flow.projects.pairingReassignCancel')` |
| `PairingPairedList.tsx` | ≤175 | 10 处 → `t()`；`sourceBadgeText(photo, locale)`；`confidenceText(photo.confidence)` 不变 |
| `RetouchedBackfillDialog.tsx` | ≤180 | 15 处 → `t()`；`backfillSummaryLines(result, locale)`、`importProgressText(importProgress, locale)`；`backfillGoPairing(result.pending)` → `{ count: result.pending }`；`backfillDropEmpty` / `backfillFailed` `{ message }` |

**C. hooks**：
- `useProjects.ts`（177 → ≤184）：hook 内 `const { t } = useI18n()`；`refresh` 的 `PROJECTS_COPY.listError(explainError(err))` → `t('flow.projects.listError', { message: explainError(err) })`，`useCallback` 依赖 `[]` → `[t]`（其余 `useCallback` 不变）。
- `usePairing.ts`（206 → ≤215）：hook 内 `const { t } = useI18n()`；`pairingLoadError`（2 处）/ `pairingPairedToast(originalName)`（2 处）/ `pairingPairFailed` / `pairingUnpairedToast` → `t(...)`（`{ message }` / `{ name: originalName }`）；用到 `t` 的 `useCallback` 依赖补 `t`。

**D. `features/shell/DeliverMode.tsx`（201 → ≤210）**：`const { t } = useI18n()`；6 处（`noLibraryTitle` / `noLibraryBody` / `backToLibrary` / `tabsLabel` / `tabProjects` / `tabSessions`）→ `t('flow.projects.*')`；自身 7 行 `notify` 文案（`浏览页已选 …` / `已导出 …`）不动；`pickExportNotice(result)` 调用点不变。

**E. `features/delivery/view.ts`（55 → ≤95）**：
- `import { translate, type Locale, type MessageKey } from '@shared/i18n'`、`import { getLocale } from '../../lib/i18n'`；删 `./copy` import；`const MODE_LABEL_KEY: Record<FinalsExportMode, MessageKey> = { jpeg: 'flow.delivery.modeLabels.jpeg', png: 'flow.delivery.modeLabels.png', webp: 'flow.delivery.modeLabels.webp', copy: 'flow.delivery.modeLabels.copy' }`。
- `modeLabel(mode, locale = getLocale())` → `translate(locale, MODE_LABEL_KEY[mode])`。
- `edgeLabel(edge: number | null, locale = getLocale())`（内部函数）→ `edge === null ? translate(locale, 'flow.delivery.originalSize') : translate(locale, 'flow.delivery.edgeLabel', { edge })`。
- `settingsSummary(defaults, locale = getLocale())`：copy → `translate(locale, 'flow.delivery.settingsCopy')`；parts = `[modeLabel(defaults.mode, locale), edgeLabel(defaults.maxEdge, locale), (png 不 push) translate(locale, 'flow.delivery.qualityLabel', { quality: defaults.quality }), watermark.trim() ? translate(locale, 'flow.delivery.watermarkLabel', { text: watermark }) : translate(locale, 'flow.delivery.noWatermark'), keepMetadata ? translate(locale, 'flow.delivery.keepMetadata') : translate(locale, 'flow.delivery.stripMetadata')]`；`join(' · ')` 不变。
- `scopeLabel(scope, count, locale = getLocale())` → `scope === 'selected' ? translate(locale, 'flow.delivery.scopeSelectedLabel', { count }) : translate(locale, 'flow.delivery.scopeAllLabel', { count })`。
- `bundleScopeLine(result, locale = getLocale())` → `translate(locale, 'flow.delivery.scopeLine', { label: scopeLabel(result.scope, result.scopeTotal, locale) })`。
- `verifyLine(result, locale = getLocale())` → 0 失败 `translate(locale, 'flow.delivery.verifyPassed', { count: result.count })`，否则 `translate(locale, 'flow.delivery.verifyFailedLine', { count: verifyFailed })`。
- `finalsFileDims(file, locale = getLocale())` → 有宽高 `${file.width}×${file.height}`，否则 `translate(locale, 'flow.delivery.originalDims')`。
- `retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` 不变。

**F. `features/delivery/*.tsx` 3 个组件**（`const { t, locale } = useI18n()`；`import { useI18n } from '../../hooks/useI18n'`）：
- `ProjectDeliverDialog.tsx`（≤276）：`bundleFailed(explainError(err))` → `t('flow.delivery.bundleFailed', { message: … })`；静态项（`dialogTitle` / `close` / `intro` / `scopeTitle` / `scopeDisabledHint` / `scopeSelectedHint` / `scopeAllHint` / `settingsTitle` / `settingsLoading` / `settingsHint` / `bundleNote` / `markDeliveredTitle` / `markDeliveredHint` / `runningTitle` / `preparing` / `progressLabel` / `cancel` / `submitting` / `submit`）→ `t('flow.delivery.*')`；`settingsSummary(defaults, locale)`；`scopeLabel('selected', selected, locale)` / `scopeLabel('all', all, locale)`；`progress ? \`${progress.done}/${progress.total}\` : t('flow.delivery.preparing')` 保留；`progress?.current || t('flow.delivery.preparing')`。
- `BundleResultPanel.tsx`（≤66）：`bundleDeliveredTitle(result.count, formatBytes(result.bytes))` → `t('flow.delivery.bundleDeliveredTitle', { count: result.count, size: formatBytes(result.bytes) })`；`manifestNote` / `deliveredState` / `undeliveredState` / `failedBundleTitle(failed.length)`（`{ count }`）/ `openFolder` / `done` → `t()`；`bundleScopeLine(result, locale)` / `verifyLine(result, locale)`。
- `FinalsResultPanel.tsx`（≤71）：`exportedTitle(count, formatBytes(bytes))` → `{ count, size }`；`renamedSuffix(result.renamed)` / `skippedSuffix(result.skipped)` / `fileDetailsTitle(files.length)` / `moreFiles(n)` / `failedTitle(count)` → `t(key, { count })`；`noNewFiles` → `t()`；`verifyLine(result, locale)` / `finalsFileDims(file, locale)`。

**G. `features/pickbook/view.ts`（46 → ≤72）**：
- `import { translate, type Locale } from '@shared/i18n'`、`import { getLocale } from '../../lib/i18n'`；删 `./copy` import。
- `progressText(progress, locale = getLocale())`：`!progress` → `progressPreparing`；`compose` → `progressCompose`；`write` → `progressWrite`；`render` → `progressRender` `{ done: progress.done, total: progress.total }`；其余 → `progressHtml`。
- `resultSummary(result, locale = getLocale())`：pdf → `resultPdf` `{ count: result.count, size, pages: result.pages ?? 1 }`；否则 `resultHtml` `{ count: result.count, size }`。
- `pickExportNotice(result, locale = getLocale())`：`failed = result.failed.length ? translate(locale, 'flow.pickbook.noticeFailed', { count: result.failed.length }) : ''`；pdf → `${noticePdf(...)}${failed}` / 否则 `${noticeHtml(...)}${failed}`（`noticePdf` `{ count, size, pages: result.pages ?? 1 }`；`noticeHtml` `{ count, size }`）。
- `isExportCancelled` / `exportPercent` / `shouldSuggestSplit` 不变。

**H. `features/pickbook/*.tsx` 3 个组件**（`const { t, locale } = useI18n()`；`import { useI18n } from '../../hooks/useI18n'`）：
- `ExportFormatPicker.tsx`（≤102）：`FORMATS` 的 `label` / `note` 改 `t('flow.pickbook.formatHtml')` / `formatHtmlNote` / `formatPdf` / `formatPdfNote`；`LANGS` 改 `langZh` / `langEn`；`formatLabel`（2 处）/ `defaultTag` / `langLabel`（2 处）/ `langHint` / `pdfSpec` / `splitWarnInput(count)` → `t(key, { count })`。
- `ExportResultPanel.tsx`（≤60）：`htmlSizeWarn` / `splitWarnResult` / `resultTip` → `t()`；`failedSkipped(result.failed.length)` → `{ count }`；`resultSummary(result, locale)`。
- `ExportRunPanel.tsx`（≤65）：`format === 'html' ? t('flow.pickbook.progressHtml') : progressText(progress, locale)`；`progressPreparing`（2 处）/ `progressLabelPdf` / `progressLabelHtml` → `t()`；`cancelling ? t('flow.pickbook.cancelling') : t('flow.pickbook.cancel')`。

**I. `features/reliability/CrashGuide.tsx`（94 → ≤100）**（`const { t } = useI18n()`；`import { useI18n } from '../../hooks/useI18n'`）：12 处 `CRASH_GUIDE_COPY.*` → `t('flow.crash.*')`（`exported(result.path, formatBytes(result.bytes))` → `t('flow.crash.exported', { path: result.path, size: formatBytes(result.bytes) })`；`exportFailed(explainError(error))` / `openFailed(explainError(error))` → `{ message: … }`）。`data-crash-guide` 属性与结构不变。

**J. `features/agent/AgentConfirmHost.tsx`（46 → ≤56）**（`const { t } = useI18n()`；`import { useI18n } from '../../hooks/useI18n'`）：顶部 `const ACTION_LABEL_KEY: Record<string, MessageKey> = { tag_photos: 'flow.agent.actions.tag_photos', set_note: 'flow.agent.actions.set_note', save_smart_folder: 'flow.agent.actions.save_smart_folder' }`；渲染 `const actionKey = ACTION_LABEL_KEY[current.tool]; … {actionKey ? t(actionKey) : current.tool}`；其余 `title` / `body` / `summaryLabel` / `deny` / `allow` → `t('flow.agent.*')`。

**K. `components/PickExportDialog.tsx`（394 → ≤394 只降不涨）**：
- 原 L14 `import { PICKBOOK_UI_COPY } from '../features/pickbook/copy'` → `import { useI18n } from '../hooks/useI18n'`（同行）；
- 组件函数体加 `const { t } = useI18n()`（+1 行）；
- 为抵消 +1 行：把 `@shared/pick` 的 5 行 import（`PICK_WATERMARK_DEFAULT` / `PICK_WATERMARK_POSITIONS` / `normalizePickWatermark`）合并为 1 行（−4 行）→ 非空 391；
- 6 处：`format === 'pdf' ? t('flow.pickbook.dialogTitlePdf') : t('flow.pickbook.dialogTitleHtml')`；`t('flow.pickbook.cancelled')`；提交按钮 `exporting ? t('flow.pickbook.submitBusy') : format === 'pdf' ? t('flow.pickbook.submitPdf') : t('flow.pickbook.submitHtml')`（保持原三元折行结构）；
- 其余（`关闭（Esc）` / `关闭` / `已选 N 张` / 标题 / 发给谁 / 照片长边 / 水印 / 位置 / 透明度 / 字号 / 选择照片 / 大小 / 说明段 / `取消` / `完成` / `打开所在文件夹` 等 28 行）**0 diff**（6-G2）。

### 3.3 行数上限（非空行）

| 文件 | 上限 | 文件 | 上限 |
| --- | --- | --- | --- |
| `zh/flow-projects.ts` / `en/flow-projects.ts` | 各 ≤170（键 158 + 3 行） | `zh/flow-delivery.ts` / `en/flow-delivery.ts` | 各 ≤65 |
| `zh/flow-pickbook.ts` / `en/flow-pickbook.ts` | 各 ≤50 | `zh/flow-crash.ts` / `en/flow-crash.ts` | 各 ≤25 |
| `zh/flow-agent.ts` / `en/flow-agent.ts` | 各 ≤20 | `zh-CN.ts` / `en-US.ts` | ≤15 / ≤28 |
| `features/projects/projectView.ts` | ≤185 | `features/projects/*.tsx` | 按 §3.2 B 表 |
| `features/projects/usePairing.ts` / `useProjects.ts` | ≤215 / ≤184 | `features/shell/DeliverMode.tsx` | ≤210 |
| `features/delivery/view.ts` | ≤95 | `delivery/{BundleResultPanel,FinalsResultPanel,ProjectDeliverDialog}` | ≤66 / ≤71 / ≤276 |
| `features/pickbook/view.ts` | ≤72 | `pickbook/{ExportFormatPicker,ExportResultPanel,ExportRunPanel}` | ≤102 / ≤60 / ≤65 |
| `features/reliability/CrashGuide.tsx` | ≤100 | `features/agent/AgentConfirmHost.tsx` | ≤56 |
| **`components/PickExportDialog.tsx`** | **≤394（快照只降不涨）** | `scripts/check-screenshots.mjs` | ≤1840 |
| `projectView.test.ts` / `delivery/view.test.ts` / `pickbook/view.test.ts` | ≤205 / ≤150 / ≤92 | `i18n.test.ts` | 115（行数不变） |

### 3.4 截图脚本与视觉基线（英文 12 → 18 场景）

**脚本 `scripts/check-screenshots.mjs` 选择器 / 断言本地化（15 处，行号为 6-F 后当前值）**：

| 行（约） | 现文案 | 改为 | 所属 key |
| --- | --- | --- | --- |
| L792 | `includes('上次运行异常退出')` | `includes(${js(DICT['flow.crash.title'])})` | `flow.crash.title` |
| L799–L803 | `'错误摘要'` / `'导出诊断包…'` / `'打开日志目录'` / `'知道了'` | `${js(DICT['flow.crash.summaryLabel'])}` / `exportAction` / `openLogDir` / `close` | `flow.crash.*` |
| L819 | `textContent.trim() === '知道了'` | `=== ${js(DICT['flow.crash.close'])}` | `flow.crash.close` |
| L917 | `#pick-export-title` 含 `'生成选片册 PDF'` | `${js(DICT['flow.pickbook.dialogTitlePdf'])}` | `flow.pickbook.dialogTitlePdf` |
| L1265 / L1373 | `includes('还没有项目')` | `${js(DICT['flow.projects.listEmptyTitle'])}` | `flow.projects.listEmptyTitle` |
| L1266 / L1373 | `includes('未分组 24 张')` | `${js(tpl('flow.projects.ungroupedTitle', { count: 24 }))}` | `flow.projects.ungroupedTitle` |
| L1523 | `includes('入围')` | `${js(DICT['flow.projects.steps.originals'])}` | `flow.projects.steps.originals` |
| L1537 | `'显式'` `'基名'` `'EXIF'` `'人工'` `'待配对'` | `${js(DICT['flow.projects.sourceBadges.explicit'])}` / `basename` / `exif` / `manual` / `pending` | `flow.projects.sourceBadges.*` |
| L1537 | `includes('1 张成片待配对')` | `includes(${js(tpl('flow.projects.pendingBanner', { count: 1 }))})` | `flow.projects.pendingBanner` |
| L1562 | `textContent.trim() === '去配对'` | `=== ${js(DICT['flow.projects.goPairing'])}` | `flow.projects.goPairing` |
| L1575 | `includes('已有 2 张成片')` | `includes(${js(tpl('flow.projects.pairingCandidateExisting', { count: 2 }))})` | `flow.projects.pairingCandidateExisting` |
| L1575 | `includes('待配对 1 / 6')` | `includes(${js(tpl('flow.projects.pairingProgress', { remaining: 1, total: 6 }))})` | `flow.projects.pairingProgress` |
| L1599 | `querySelector('button[aria-label="关闭"]')` | `querySelector('button[aria-label="${DICT['flow.projects.pairingClose']}"]')` | `flow.projects.pairingClose` |
| L1718 / L1724 | `textContent.trim() === '项目'`（header 子页签） | `=== ${js(DICT['flow.projects.tabProjects'])}` | `flow.projects.tabProjects` |
| L1741 | `includes('客户要的成片 · 2 张')` 与 `includes('全部成片 · 3 张')` | `includes(${js(tpl('flow.delivery.scopeSelectedLabel', { count: 2 }))})` 与 `includes(${js(tpl('flow.delivery.scopeAllLabel', { count: 3 }))})` | `flow.delivery.scopeSelectedLabel` / `scopeAllLabel` |
| L1744 | `includes('JPEG · 原尺寸')` | `includes(${js(`${DICT['flow.delivery.modeLabels.jpeg']} · ${DICT['flow.delivery.originalSize']}`)})` | `flow.delivery.modeLabels.jpeg` + `originalSize` |

- **不改**：L861 `'图库还是空的'`（主图库空态，6-G3）、L932 `'取消'`（`PickExportDialog` 自身硬编码按钮，6-G2）、L979 `'适应窗口'` / L981 `'下一张'`（Lightbox，6-G3）、L1017 `'关闭'`（详情面板，6-G3）、L1354 `'导入照片并开始分析后，这里会出现挑片建议'` / L1420 `'这 24 张里：'` / L1429 `'进入挑片台'`（挑片台，6-G2）、L1648 / L1652 `'粘贴反馈'` / L1668 `'解析'` / L1675 回传预览文案（`PickDelivery` / `PickImportDialog`，6-G2）、`'冬日街拍'` / `'冬日街拍选片'`（fixture 数据，两种语言一致）。
- **`SCENES`**：给以下 6 个场景对象各加 1 行 `en: true`：`06-pick-delivery`、`10-deliver-empty`、`14-project-detail`、`15-pairing`、`17-delivery-bundle`、`20-crash-recovery`（`description` / `state` 文本 0 改动）；`EN_SCENE_IDS` 自动变为 **18** 个：01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26。
- **中文基线**：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json` 不重录、0 diff；`npm run check:screenshots` 26 场景 0 差异，`13` 允许既有日期差异）。
- **英文基线**：`npm run update:screenshots:en` → `baseline-en/` **18 张 PNG**（12 旧 + `06-pick-delivery` / `10-deliver-empty` / `14-project-detail` / `15-pairing` / `17-delivery-bundle` / `20-crash-recovery`）+ `manifest.json` 18 条（`locale: "en-US"`）；`npm run check:screenshots:en` → 18 场景 0 差异。
- **人工复核（新增 6 张）**：
  - `06-pick-delivery` / `10-deliver-empty`：`Projects | Pick lists` 子页签、`No projects yet` / `Create your first project`、`Ungrouped 24` / `Photos not in any project` / `Browse library`，无残留中文；
  - `14-project-detail`：`Originals 6 · Retouched 4 · Selected 3 · Delivered 0`、四 chips（`Originals` / `Retouched` / `To retouch` / `Delivered`）、来源徽标 `Explicit` / `Basename` / `EXIF` / `Manual` / `Unpaired`、`1 retouched photo(s) to pair`、头部 `Backfill retouched` / `Bundle delivery` / `Unmark delivered` / `Edit` / `Delete`；**项目名 `冬日街拍`、客户 `林小满`、文件名 `DSC001_成片.jpg` 等是 fixture 数据，保持中文属预期**；
  - `15-pairing`：`Pair retouched photos`、`To pair` / `Paired`、`To pair 1 / 6`、`Match clue` / `Same name as original …`、`2 retouched photo(s) already`、`Go to pairing` 等全英文；
  - `17-delivery-bundle`：`Bundle delivery`、`Delivery scope`、`Client picks · 2` / `All retouched · 3`、`Export settings` 摘要（`JPEG · Original size · …`）、`Choose folder and bundle` 等全英文；
  - `20-crash-recovery`：`The last session exited unexpectedly` / `Error summary` / `Export diagnostics…` / `Open log folder` / `Got it` + 背景欢迎页英文；
  - 6 张均无横向滚动 / 裁切 / 文字重叠；若英文撑破（按钮 / 标题 / 摘要行），优先微调 en 译文（zh 不动）→ 同步分片 → 重录 en → 再跑 `check:screenshots:en`。

### 3.5 测试改动

- `src/shared/i18n/i18n.test.ts`：`toHaveLength(1026)` → `toHaveLength(1292)`。
- `projectView.test.ts`（+1 用例，**无中文行**）：`it('returns English labels and text when locale is en-US', …)`：
  - `projectFlowSteps(stats, 'en-US')` 的 label → `'Originals'` / `'Retouched'` / `'Selected'` / `'Delivered'`；
  - `projectChips('en-US').map((item) => item.label)` → `['Originals', 'Retouched', 'To retouch', 'Delivered']`；
  - `projectStatsLine(stats, 'en-US')` → `'Originals 5 · Retouched 3 · Selected 2 · Delivered 1'`；
  - `projectPhotoEmptyText('pending', 'en-US')` → `'No originals waiting for retouching'`；
  - `ungroupedHintText(0, 'en-US')` → `'All photos are in projects'`；
  - `nameError('', 'en-US')` → `'Enter a project name'`；
  - `importProgressText(importing, 'en-US')` → `'Importing 1 / 4 · a.jpg'`；
  - `sourceBadgeText(photo({ linkMethod: 'explicit', derivedFrom: 1 }), 'en-US')` → `'Explicit'`；
  - `candidateClueText([candidate(1, 'DSC001.jpg', 'basename')], 'en-US')` → `'Same name as original DSC001.jpg'`。
- `delivery/view.test.ts`（+1 用例，**输入只用 ASCII**，不新增中文行）：`it('returns English delivery labels when locale is en-US', …)`：
  - `modeLabel('copy', 'en-US')` → `'Copy original'`；
  - `settingsSummary(defaults({ mode: 'jpeg', maxEdge: null, quality: 90, watermark: ' Moon ' }), 'en-US')` → `'JPEG · Original size · Quality 90 · Watermark "Moon" · Strip EXIF/GPS'`；
  - `scopeLabel('selected', 2, 'en-US')` → `'Client picks · 2'`；`bundleScopeLine(result, 'en-US')` → `'Delivery scope: Client picks · 2'`；
  - `verifyLine({ count: 3, failed: [] }, 'en-US')` → `'Read-back after write passed for all 3'`；
  - `finalsFileDims({ width: null, height: null }, 'en-US')` → `'Original'`。
- `pickbook/view.test.ts`（+1 用例）：`it('returns English export text when locale is en-US', …)`：
  - `progressText(null, 'en-US')` → `'Preparing…'`；`progressText({ done: 2, total: 10, current: 'a.jpg', phase: 'render' }, 'en-US')` → `'Processing photos 2 / 10'`；`progressText({ done: 1, total: 4, current: 'a.jpg' }, 'en-US')` → `'Compressing and adding watermark'`；
  - `resultSummary(result({ format: 'pdf', pages: 4, count: 30 }), 'en-US')` → `'Created a pickbook with 30 photos · 1.0 MB · 4 pages'`；
  - `pickExportNotice(result(), 'en-US')` → `'Client page created · 5 · 1.0 MB'`；
  - `pickExportNotice(result({ failed: [{ id: 1, name: 'a.jpg', message: 'bad' }] }), 'en-US')` → `'Client page created · 5 · 1.0 MB (1 failed to read and were skipped)'`。
- 不新增测试文件（保持 101 文件）；用例 733 → **736**；3 个测试文件的中文行持平（62 / 31 / 21）。

---

## ④ 验收清单（施工交付 + 验收核对）

- [ ] 5 对分片（`flow-projects` 158 / `flow-delivery` 52 / `flow-pickbook` 36 / `flow-crash` 12 / `flow-agent` 8；无 import、各 ≤170 非空）+ 入口 `zh-CN.ts` 15 非空 / `en-US.ts` 28 非空；`Object.keys(zhCN).length === 1292` 且 `enUS` key 集合一致；既有 1026 key 0 改动；新增 266 与 §3.1 五张表逐字一致（含 `statsLine` 四占位、`importProgress` 条件尾段、`edgeLabel` 无 null 分支、`renamedSuffix` / `skippedSuffix` / `noticeFailed` 前导空格）；zh / en 占位符一致；en 无 CJK / 无撇号；`i18n.test.ts` 1292。
- [ ] 5 个 `copy.ts` 已删除且 0 引用（`grep -rn "PROJECTS_COPY\|DELIVERY_COPY\|PICKBOOK_UI_COPY\|CRASH_GUIDE_COPY\|AGENT_CONFIRM_COPY" src` 0 命中；`grep -rn "from './copy'\|/copy'" src/renderer/src/features` 仅剩 `features/update` 已删、无 `copy.ts`）。
- [ ] 3 个 view 模块 `locale` 默认参数落地（`translate(locale, …)` + 字面量 key 映射表 4 张）；`confidenceText` 签名与 `%` 输出不变；调用带文案 view 函数的组件全部传 `locale`；hooks 用 `useI18n()`；`importPercent` / `canBackfill` / `canSubmitBundle` 等纯逻辑签名不变。
- [ ] 25 个消费文件全部 `t()`（projects 13 / DeliverMode / delivery 3+view / pickbook 3+view / CrashGuide / AgentConfirmHost / PickExportDialog 6 处）；`PickExportDialog.tsx` 非空 ≤394（只降不涨）；`DeliverMode` 自身 7 行 / `PickExportDialog` 自身 28 行 0 diff。
- [ ] 3 个 view 测试既有断言 0 改动 + 各 +1 英文用例（无新增中文行）；`npm test` 101 文件 / **736** 用例；`typecheck` 通过。
- [ ] `check-screenshots.mjs` 15 处选择器 / 断言本地化 + 6 个场景 `en: true`（`description` / `state` 0 改动）；`EN_SCENE_IDS` 18 个。
- [ ] 中文 `npm run check:screenshots` → **26 场景 0 差异**，`tests/visual/baseline/` 0 改动（含 `manifest.json`）；`13` 允许既有日期差异。
- [ ] 英文 `npm run update:screenshots:en` → `baseline-en/` **18 张 PNG + manifest 18 条**；`npm run check:screenshots:en` → **18 场景 0 差异**；人工复核 06 / 10 / 14 / 15 / 17 / 20 六张无残留中文（fixture 数据除外）、无溢出 / 裁切。
- [ ] `node scripts/check-i18n.mjs --update`：`scripts/i18n-baseline.json` 只降（移出 5 文件 / 261 行 → **232 文件 / 3,523 行**）；`npm run check:i18n` 与 `--self-test` 通过。
- [ ] `check:architecture`：非测试源码 **324** 文件（−5 +10）、快照 29 不变、`PickExportDialog` ≤394、5 对新分片 ≤170、所有文件在 §3.3 上限内；`check:contrast` / `check:ui-guards` / `check:icon` 通过；`npm run build` 通过。
- [ ] 未迁文件 0 diff（§② 硬边界清单，含 `src/main/**`、`src/shared/*` 其余、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`、`architecture-baseline.json`、`check-ui-guards.mjs`、`package*.json`、`tsconfig.json`、`build*.yml`）。
- [ ] 交付说明：commit hash、文件清单、行数前后（含 5 对分片各自非空）、`npm test` 文件 / 用例数、`i18n-baseline.json` 前后、英文 18 场景字节与人工复核结论、`PickExportDialog` 非空行前后；**一个 commit**（「批次 6-G1」）；不建 `v*` tag、不 push、不归档。
