# Delta 规格 · workspace-ux（localize-feature-copies）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-G1 · i18n 主链路第一批）。项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认 5 个 feature 的文案改由字典 `t()` / `translate(locale, …)` 提供（**中文视觉一字不变**）；`PickExportDialog.tsx`（394 快照）只降不涨；新增 6 个主链路英文场景（06 / 10 / 14 / 15 / 17 / 20），英文基线 12 → **18 场景**；中文 26 场景 0 差异（不重录）。

---

## ADDED Requirements

### Requirement: 项目 / 交付增强 / 选片册 / 崩溃引导 / 助手确认 i18n 化（批次 6-G1）

- **项目域（`features/projects/*`，全部 `const { t, locale } = useI18n()`；DOM / 类名 / 交互 / `data-*` / aria 位置不变）**：
  - `projectView.ts`（135 → ≤185）：14 个带文案纯函数 `locale: Locale = getLocale()` 末参（`projectFlowSteps` / `projectChips` / `projectStatsLine` / `projectPhotoEmptyText` / `ungroupedHintText` / `nameError` / `importProgressText` / `backfillSummaryLines` / `sourceBadgeText` / `candidateClueText` / `multiBadgeText` / `existingRetouchedBadge` / `pairProgressText`；`confidenceText` 签名不变）；4 张字面量 key 映射；`canCreateProject` / `canSubmitEdit` / `importPercent` / `canBackfill` 不变；
  - 10 个组件（`NewProjectDialog` 32 处 / `ProjectList` 11 / `ProjectDetail` 14 / `ProjectDialogs` 16 / `ProjectHeaderActions` 9 / `ProjectPhotoGrid` 6 / `PairingPage` 20 / `PairingCandidates` 7 / `PairingPairedList` 10 / `RetouchedBackfillDialog` 15）：`PROJECTS_COPY.*` → `t('flow.projects.*')`，带参 `{ message }` / `{ name }` / `{ count }` / `{ dir }` / `{ added, skipped, failed }` / `{ claimed, explicit, basename, exif }` 等；调用 view 函数传 `locale`；行数上限按 proposal §3.2 B；
  - hooks：`useProjects` / `usePairing` 内 `const { t } = useI18n()`，`useCallback` 依赖补 `t`；
  - `shell/DeliverMode.tsx`（201 → ≤210）：仅 6 处 `PROJECTS_COPY.*` → `t('flow.projects.*')`（`先打开图库` / `项目和选片单都需要图库。` / `回到图库` / `交付视图` / `项目` / `选片单`）；自身 7 行 `notify`（`浏览页已选 …` / `已导出 …`）**不动**。
- **交付增强（`features/delivery/*`）**：`view.ts`（55 → ≤95）`modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` + `locale` 默认参数（`edgeLabel` 内部分支）；`BundleResultPanel`（≤66）/ `FinalsResultPanel`（≤71）/ `ProjectDeliverDialog`（≤276）全部 `DELIVERY_COPY.*` → `t('flow.delivery.*')`；打包交付弹窗（交付范围 / 导出设置摘要 / 清单说明 / 标记已交付 / 进度 / 结果面板）文案与旧版逐字一致（中文）。
- **选片册导出区（`features/pickbook/*`）**：`view.ts`（46 → ≤72）`progressText` / `resultSummary` / `pickExportNotice` + `locale` 默认参数；`ExportFormatPicker`（≤102）/ `ExportResultPanel`（≤60）/ `ExportRunPanel`（≤65）全部 `PICKBOOK_UI_COPY.*` → `t('flow.pickbook.*')`（格式卡片 / 语言选项 / PDF 说明 / 分册提示 / 进度 / 取消 / 结果摘要 / 提示段）；`components/PickExportDialog.tsx`（**394 → ≤394 只降不涨**）仅换 6 处来自 `PICKBOOK_UI_COPY` 的引用（`dialogTitlePdf` / `dialogTitleHtml` / `cancelled` / `submitBusy` / `submitPdf` / `submitHtml`）+ `useI18n()`（合并 `@shared/pick` import 5 行→1 行抵消），**自身 28 行（`关闭（Esc）` / `已选 N 张` / `标题` / `发给谁` / `照片长边` / `水印` / `位置` / `透明度` / `字号` / `选择照片` / `大小` / 说明段 / `取消` / `完成` / `打开所在文件夹` 等）0 diff**。
- **崩溃引导 `CrashGuide.tsx`**（94 → ≤100）：12 处 `CRASH_GUIDE_COPY.*` → `t('flow.crash.*')`（标题 / 正文两分支 / 错误摘要 / 说明 / 三个按钮 / 导出结果与失败提示）；`data-crash-guide` 与结构不变。
- **外部助手确认 `AgentConfirmHost.tsx`**（46 → ≤56）：`ACTION_LABEL_KEY`（`tag_photos` / `set_note` / `save_smart_folder`）+ 7 处 → `t('flow.agent.*')`（标题 / 动作名 / 正文 / 参数摘要 / 拒绝 / 允许这一次）。
- **删除** 5 个 `copy.ts`（`features/projects/copy.ts` / `delivery/copy.ts` / `pickbook/copy.ts` / `reliability/copy.ts` / `agent/copy.ts`）；`PROJECTS_COPY` / `DELIVERY_COPY` / `PICKBOOK_UI_COPY` / `CRASH_GUIDE_COPY` / `AGENT_CONFIRM_COPY` 全仓 0 引用。
- **未迁移（0 diff）**：`features/cull/*`、`hooks/useImport`、`ImportDialog` / `ImportStatusCard` / `ResumeImportCard` / `DraftPhotoPicker` / `PickDelivery` / `PickImportDialog` / `FinalsExportDialog`、`PickExportDialog` 自身 28 行、`DeliverMode` 自身 7 行、`App.tsx`、`Portrait*`、`Lightbox` / `Gallery` / `DetailPanel`、`inspector/*`、`EquipmentDialog` / `GearSearch`、`AutoTagDialog` / `SmartFilterDialog` / `AdviceDialog` / `AutoBackupDialog` / `SelfHealDialog` / `RebuildSection` / `RelocateDialog` / `DuplicatesDialog` / `AiDataNotice`、`useShortcuts`、`lib/{format,aiQuota,aiCost,aiScope,urlImport,errorHint}`、`dev/KitGallery`、`settings/useLlmSettings`、6-A–6-F 已迁文件、`src/main/**` / `src/shared/*` 其余。

#### Scenario: 中文默认态 5 条主链路一字不变

- **WHEN** 中文默认态打开交付模式 · 项目页（0 个项目）、项目详情、配对页、打包交付弹窗、崩溃引导弹窗、外部助手确认弹窗
- **THEN** 全部文案（`还没有项目` / `共 N 个项目` / `入围 5 · 已修 3 · 已选 2 · 已交付 1` / `显式` `基名` `EXIF` `人工` `待配对` / `1 张成片待配对` / `配对成片` / `待配对 1 / 6` / `已有 2 张成片` / `打包交付` / `客户要的成片 · 2 张` / `JPEG · 原尺寸 · 质量 90 · 水印「银月影像」 · 去掉 EXIF/GPS` / `上次运行异常退出` / `导出诊断包…` / `允许这一次` 等）与迁移前逐字一致；中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动
- **WHEN** `pickExportNotice(result)` / `progressText(progress)` / `resultSummary(result)` 不传 `locale`
- **THEN** 返回中文旧文案（默认 `getLocale()`）

#### Scenario: 切换 English 后 5 条主链路英文

- **WHEN** `--locale en` 打开交付模式 · 项目页（0 个项目）
- **THEN** 子页签 `Projects | Pick lists`、空态 `No projects yet` / `The photos from one shoot…` / `Create your first project`、`Ungrouped 24` / `Photos not in any project` / `Browse library`，无残留中文
- **WHEN** `--locale en` 打开项目详情（fixture 冬日街拍）与配对页
- **THEN** `Originals 6 · Retouched 4 · Selected 3 · Delivered 0`、chips `Originals` / `Retouched` / `To retouch` / `Delivered`、徽标 `Explicit` / `Basename` / `EXIF` / `Manual` / `Unpaired`、`1 retouched photo(s) to pair`、头部 `Backfill retouched` / `Bundle delivery` / `Unmark delivered` / `Edit` / `Delete`；配对页 `Pair retouched photos` / `To pair 1 / 6` / `No match clue` / `Candidate originals` / `Go to pairing` 等英文（项目名 `冬日街拍` / 客户 `林小满` / 文件名等 fixture 数据中文属预期）
- **WHEN** `--locale en` 打开打包交付弹窗、崩溃引导、外部助手确认
- **THEN** `Bundle delivery` / `Delivery scope` / `Client picks · 2` / `All retouched · 3` / `Export settings`（`JPEG · Original size · Quality 90 · …`）/ `Choose folder and bundle`；`The last session exited unexpectedly` / `Error summary` / `Export diagnostics…` / `Open log folder` / `Got it`；`AI assistant confirmation` / `Deny` / `Allow this time`
- **WHEN** `--locale en` 打开选片册导出弹窗（场景 13）
- **THEN** 标题 `Create pickbook PDF`、格式区 / 语言区 / PDF 说明 / 主按钮为英文；`PickExportDialog` 自身表单标签（`标题` / `发给谁` 等）与底部 `取消` 仍旧中文（属 6-G2，**本 change 不要求**）

### Requirement: 截图场景 06 / 10 / 14 / 15 / 17 / 20 加入英文基线（6-G1）

- `scripts/check-screenshots.mjs`：`SCENES` 的 `06-pick-delivery` / `10-deliver-empty` / `14-project-detail` / `15-pairing` / `17-delivery-bundle` / `20-crash-recovery` 各加 `en: true`（`description` / `state` 文本 0 改动）；15 处中文选择器 / 断言改 `DICT[...]` / `tpl(...)`（proposal §3.4 表）；不迁范围的中文选择器保持原样（`'取消'` / `'粘贴反馈'` / `'解析'` / `'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` / `'这 24 张里：'` / `'进入挑片台'` / `'导入照片并开始分析后，这里会出现挑片建议'` / fixture 数据 `'冬日街拍'` / `'冬日街拍选片'`）。
- 英文基线：`update:screenshots:en` → `tests/visual/baseline-en/` **18 张 PNG**（01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 18 条（`locale: "en-US"`）。
- 中文基线：`tests/visual/baseline/` 0 改动（26 张 PNG + `manifest.json`；不重录）。
- 人工复核新增 6 张：无残留中文（fixture 数据除外）、无横向滚动 / 裁切 / 重叠；英文撑破优先微调 en 译文（zh 不动）。

### Requirement: 主链路 i18n 迁移 UI 约束（硬约束 34）

34. 项目 / 交付增强 / 选片册 / 崩溃引导 / 助手确认 i18n 迁移（批次 6-G1）：只换文案来源（`t()` / `translate(locale, …)`）不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；行数上限 `projectView.ts` ≤185 / `NewProjectDialog` ≤345 / `ProjectList` ≤140 / `ProjectDetail` ≤330 / `ProjectDialogs` ≤170 / `ProjectHeaderActions` ≤76 / `ProjectPhotoGrid` ≤120 / `PairingPage` ≤245 / `PairingCandidates` ≤128 / `PairingPairedList` ≤175 / `RetouchedBackfillDialog` ≤180 / `usePairing` ≤215 / `useProjects` ≤184 / `DeliverMode` ≤210 / `delivery/view` ≤95 / `BundleResultPanel` ≤66 / `FinalsResultPanel` ≤71 / `ProjectDeliverDialog` ≤276 / `pickbook/view` ≤72 / `ExportFormatPicker` ≤102 / `ExportResultPanel` ≤60 / `ExportRunPanel` ≤65 / `CrashGuide` ≤100 / `AgentConfirmHost` ≤56 / **`PickExportDialog` ≤394（快照只降不涨）** / `check-screenshots.mjs` ≤1840 / 新分片 `zh|en/flow-projects.ts` ≤170 / `flow-delivery.ts` ≤65 / `flow-pickbook.ts` ≤50 / `flow-crash.ts` ≤25 / `flow-agent.ts` ≤20 / `zh-CN.ts` ≤15 / `en-US.ts` ≤28；5 个 `copy.ts` 已删除且 0 引用；3 个 view 模块字面量 key 映射（`STEP_LABEL_KEY` / `CHIP_LABEL_KEY` / `CHIP_EMPTY_KEY` / `SOURCE_BADGE_KEY` / `MODE_LABEL_KEY` / `ACTION_LABEL_KEY`）；`confidenceText` 不进字典；`flow.delivery.renamedSuffix` / `skippedSuffix` / `pickbook.noticeFailed` 前导空格口径保留；未迁 6-G2 / 6-G3 / 6-H 文件 0 diff；中文 26 张 PNG + `manifest.json` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线只降（232 文件 / 3,523 行）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 26 场景 / 英文 18 场景）

- 中文基线：`tests/visual/baseline/` **26 场景**，本 change **0 改动**（不重录、0 差异；`13-pick-export-pdf` 允许既有日期差异）。
- 英文基线：`tests/visual/baseline-en/` **18 场景**（01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 18 条（`locale: "en-US"`）；原 12 张重录后为新基线（`01` / `05` / `07` / `08` / `18` / `19` / `21` / `22` / `23` / `24` / `25` / `26`）。
- 脚本跨语言定位：15 处主链路选择器 / 断言改 `DICT[...]` / `tpl(...)`（proposal §3.4 表）；`13` / `16` 与挑片台 / 灯箱 / 图库空态等 6-G2 / 6-G3 范围选择器仍为中文（对应界面本 change 未迁）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 5 个 feature 组件 / hooks / view 全部 `t()` / `translate(locale, …)`；5 个 `copy.ts` 已删除且 0 引用；`PickExportDialog.tsx` ≤394（自身 28 行 0 diff）；`DeliverMode.tsx` 自身 7 行 0 diff。
- [ ] 中文 26 场景 0 差异且 `tests/visual/baseline/` 0 改动；英文 18 场景（`update:screenshots:en` + `check:screenshots:en` 0 差异）；新增 6 张人工复核无残留中文（fixture 数据除外）/ 无溢出。
- [ ] `typecheck` / `test`（101 文件 / 736 用例）/ 守卫 / `check:i18n`（1292 key、基线 232 文件 / 3,523 行）/ `check:architecture`（324 非测试文件、快照 29 不上调、`PickExportDialog` ≤394）/ `build` 全绿。
