# Delta 规格 · workspace-ux（add-delivery-bundle）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 4-E）。导出成品结果区抽出并加「写后回读 / 文件明细 / 失败原因」；项目详情新增「打包交付」按钮与对话框；新增截图场景 `17-delivery-bundle`（17 场景）并更新 `14-project-detail`。

---

## ADDED Requirements

### Requirement: 导出校验报告（`features/delivery/FinalsResultPanel.tsx` + `FinalsExportDialog.tsx`）

- `FinalsExportDialog.tsx`（非空行 **470 → 只减**，期望 ~438）的结果分支 SHALL 整块替换为 `<FinalsResultPanel result={result} />`；其余（方式 / 尺寸 / 质量 / 命名 / 元数据 / 同名 / 水印选项、进度卡、错误块、底部「打开文件夹」「完成」、Esc 与运行中不可关）SHALL 不变；
- `FinalsResultPanel`（props `{ result: FinalsExportResult }`）SHALL 展示：
  - **成功卡**（保留既有布局与文案）：`result.count > 0 ? '已导出 N 张 · {formatBytes(bytes)}' : '没有导出新文件'` + `renamed > 0` 追加 `· N 张重名已加序号` + `skipped > 0` 追加 `· N 张重名已跳过` + 目录路径；
  - **写后回读行**（`data-verify-line`）：`verifyLine(result)` —— 回读失败（`failed` 中 `stage === 'verify'`）为 0 → `写后回读全部通过（N 张）`；否则 → `写后回读未通过 K 张（已移除）`；
  - **文件明细**（`result.files`）：标题 `文件明细（N 张）`；每行 `{file} · {formatBytes(bytes)} · {finalsFileDims(file)}`（`W×H` 或 `原件`）；最多 8 行，超出追加 `另有 N 张见文件夹`；
  - **失败原因区**（`failed.length > 0`，保留既有布局）：`N 张没能导出` + 前 5 条 `{name} · {message}`（回读失败项的 message 自带「写后回读失败：…」前缀）；
- 新增文案全部进 `features/delivery/copy.ts`（`DELIVERY_COPY`），新 tsx 无裸中文字面量；纯灰阶，沿用 `--success / --warn` 语义变量。
- `App.tsx`（2431）与 `DeliverMode.tsx`（201）的 `onExported` 通知 SHALL 保持不变（0 diff）。

#### Scenario: 导出完成后的结果面板

- **WHEN** 一次导出 3 张成功（其中 1 张重名加序号）、1 张因重名跳过、1 张失败
- **THEN** 结果面板显示「已导出 3 张 · {大小} · 1 张重名已加序号 · 1 张重名已跳过」+ 目录 + 「写后回读全部通过（3 张）」+ 「文件明细（3 张）」三行 + 「1 张没能导出」及原因；底部「打开文件夹」「完成」仍可用

### Requirement: 项目「打包交付」入口与对话框（`features/projects/ProjectHeaderActions.tsx` + `features/delivery/ProjectDeliverDialog.tsx` + `BundleResultPanel.tsx`）

- **头部动作区抽出**：`ProjectDetail.tsx` 头部 `ml-auto` 动作块 SHALL 迁至 `features/projects/ProjectHeaderActions.tsx`（新 ≤350；props：`summary / updatingDelivery / onBackfill / onBundle / onToggleDelivered / onEdit / onDelete`），顺序：无原片提示 → 回填成片（primary）→ **打包交付**（ghost，`Package` 图标，`data-project-action="bundle"`，`stats.retouched === 0` 禁用 + `title` 为「先回填成片」）→ 标记 / 取消已交付 → 编辑 → 删除；`ProjectDetail.tsx` 非空行 **≤343**（只减不增）；
- **对话框**（`ProjectDeliverDialog.tsx`，props `{ project: ProjectSummary; retouched: ProjectPhoto[]; onClose: () => void; onDelivered: () => void }`）：
  - 弹层：`role="dialog"` + `aria-modal="true"` + `aria-labelledby="project-deliver-title"` + `useModalFocus` + Esc / 点遮罩（仅 `!running` 可关）；标题「打包交付」+ 项目名（+ 客户）；
  - 初始态：一句说明（把成片导出到交付文件夹并附清单）+ **交付范围**（`role="group"` `aria-label="交付范围"`，两个 `input type="radio" name="delivery-scope"`：`data-delivery-scope="selected"` 文案 `scopeLabel('selected', selected)` = `客户要的成片 · N 张`、`data-delivery-scope="all"` 文案 `scopeLabel('all', all)` = `全部成片 · M 张`；`selected === 0` 时 selected 禁用 + 提示「客户还没有标记要的成片，将交付全部成片」且默认选中 all；否则提示「客户回传里标记「要」的成片」/「项目里的全部成片」）+ **导出设置**（读取 `window.api.finalsDefaults()`；读取中「正在读取导出设置…」；摘要 `settingsSummary(defaults)` 如 `JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS` / `原件复制 · 保留原文件` + 提示「导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。」）+ 交付包说明（`交付包会写入所选位置下的新建文件夹：成片/ + 交付清单.txt + 交付清单.json`）+ 勾选「打包完成后标记项目为已交付」（默认勾选）+ 提示「项目进度里的「已交付」会更新」；
  - 底部：取消 / 「选择位置并打包」（disabled：`running || !defaults || !canSubmitBundle(scope, selected, all)`；运行中显示「正在打包…」）；
  - 运行态：进度卡（spinner + 「正在打包」 + `{done}/{total}` + `Progress` `label="交付打包进度"` + 当前文件名；无进度时「正在准备…」）；
  - 结果态：`<BundleResultPanel result={result} />` —— 成功卡 `已交付 ${count} 张 · ${formatBytes(bytes)}` + 目录；`bundleScopeLine(result)`（`交付范围：客户要的成片 · N 张` / `交付范围：全部成片 · N 张`）；`交付清单.txt / 交付清单.json 已写入交付文件夹`；`result.deliveredAt !== null ? '项目已交付' : '项目未标记交付'`；`verifyLine(result)`；失败区（`N 张未能导出` + 前 5 条 `name · message`）；按钮「打开文件夹」（`window.api.showInFolder(result.dir)`）+「完成」；
  - 错误态：`bundleFailed(explainError(err))` 红块、不关弹窗可重试；提交返回 `null`（取消系统目录选择）→ 回到初始态不清表单；成功拿到结果 → `onDelivered()`（项目刷新）；
- `view.ts` 纯函数口径（§proposal 3.7）：`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims`；文案全部 `DELIVERY_COPY` / `PROJECTS_COPY`；新 tsx 无裸中文字面量；纯灰阶、L1 动效、`prefers-reduced-motion`。

#### Scenario: 对话框初始态与范围切换

- **WHEN** 项目有 3 张成片、其中 2 张 `flag = 1`，点「打包交付」
- **THEN** 对话框默认选中「客户要的成片 · 2 张」，可切到「全部成片 · 3 张」，设置摘要显示 `JPEG` 开头的摘要行，勾选「打包完成后标记项目为已交付」默认勾选，「选择位置并打包」可点
- **WHEN** 项目 3 张成片均未 `flag = 1`，点「打包交付」
- **THEN** 「客户要的成片 · 0 张」禁用并显示「客户还没有标记要的成片，将交付全部成片」，默认选中「全部成片 · 3 张」
- **WHEN** 对话框打开时按 Esc（未在打包）
- **THEN** 关闭对话框；打包运行中按 Esc / 点遮罩不关闭

### Requirement: 视觉回归基线（截图场景 16 → 17）

- `scripts/check-screenshots.mjs` SHALL 由 16 场景增至 **17 场景**：
  - **新增 `17-delivery-bundle`**：在 16 场景截图后 `Esc` 关闭回传弹窗 → 直插 DB 将 16 场景 fixture 的 `retouched[0]`、`retouched[1]` 置 `flag = 1` → 点 `[data-deliver-tab="projects"]` → 打开项目「冬日街拍」（等 `[data-project-detail]`）→ 点 `[data-project-action="bundle"]` → 等 `#project-deliver-title` 且正文含 `客户要的成片 · 2 张`、`全部成片 · 3 张`、`打包完成后标记项目为已交付` → 移开鼠标 + `settle` → 截图。期望：范围默认选中「客户要的成片 · 2 张」、勾选已交付、取消 / 选择位置并打包可见；
  - **更新 `14-project-detail`**（头部新增「打包交付」按钮，其余不变）；
  - 其余 15 场景 SHALL 保持 0 差异（`13-pick-export-pdf` 仍为既有日期问题 <0.05% 阈值）；`manifest.json` 更新为 17 场景；只有确认属本 change 预期改动才可 `update:screenshots`。

#### Scenario: 17 场景通过

- **WHEN** 执行 `npm run update:screenshots` 并人工复核 `14-project-detail.png`、`17-delivery-bundle.png` 后复跑 `npm run check:screenshots`
- **THEN** 17 个场景全部通过（新基线 0 差异；`13-pick-export-pdf` 允许既有日期差异）

---

## MODIFIED Requirements

### Requirement: 硬约束补充（新增 21–23）

21. **导出校验与结果面板**：`exportFinalsTo` 每张写出后必须写后回读（失败即 unlink 并计入 `failed`，`stage: 'verify'`，message 以「写后回读失败：」开头；`count` / `bytes` / `renamed` 不含失败；`files.length === count`）；`FinalsExportDialog.tsx` 非空行只减不增（≤470，期望下调并 `--snapshot` 下调），结果区由 `features/delivery/FinalsResultPanel.tsx` 承载且保留「已导出 N 张」「重名已加序号」「重名已跳过」「N 张没能导出」「打开文件夹」「完成」；新 tsx 无裸中文字面量、纯灰阶、弹层既有约束不变；`App.tsx` / `DeliverMode.tsx` 0 diff。
22. **项目打包交付 UI**：`ProjectDetail` 头部动作区抽至 `features/projects/ProjectHeaderActions.tsx`（新 ≤350），`ProjectDetail.tsx` 非空行只减不增（≤343）；「打包交付」按钮 `data-project-action="bundle"`、无成片禁用 + `title`「先回填成片」；`ProjectDeliverDialog` 保持 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc（运行中不可关）、范围两选 `data-delivery-scope="selected|all"`（selected 为 0 时禁用且默认 all）、设置摘要只读（取自 `finalsDefaults`，命名固定原名 + 同名加序号）、「标记项目为已交付」默认勾选、进度（`delivery:progress`）、结果区（已交付 N 张 · 大小 · 目录 · 范围行 · 清单说明 · 交付状态行 · 写后回读行 · 失败列表）与「打开文件夹」；`features/delivery/**`、`ProjectHeaderActions.tsx` 每文件 ≤350；全部新文案进 `DELIVERY_COPY` / `PROJECTS_COPY`；`DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` / `App.tsx` 0 diff。
23. **截图 17 场景**：新增 `17-delivery-bundle` + 更新 `14-project-detail`；其余 15 场景 0 差异；`manifest.json` 17 场景；`update:screenshots` 后复跑 17 场景通过；不得通过提高阈值 / 删场景绕过。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 批次 4-E（`add-delivery-bundle`）：`FinalsResultPanel` 抽出（写后回读行 + 文件明细 ≤8 行 + `另有 N 张见文件夹` + 失败区保留）；`FinalsExportDialog.tsx` 470 → 新值（只减）且 `--snapshot` 下调；`App.tsx` 2431 / `DeliverMode.tsx` 201 **0 diff**；
- [ ] 批次 4-E：`ProjectHeaderActions.tsx`（回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除；`data-project-action="bundle"`，无成片禁用 + title）；`ProjectDetail.tsx` ≤343；`ProjectDeliverDialog` / `BundleResultPanel` / `view.ts` / `copy.ts`（全部 ≤350）；
- [ ] 批次 4-E：`view.test.ts` ≥8 用例（`settingsSummary` 4 变体 / `verifyLine` 通过 + 回读失败 / `defaultScope` / `canSubmitBundle` / `scopeLabel` / `bundleScopeLine` / `finalsFileDims` / `retouchedSelectedCount`）；
- [ ] 批次 4-E 视觉回归：新增 `17-delivery-bundle`（范围默认选中「客户要的成片 · 2 张」）+ 更新 `14-project-detail`（新增「打包交付」按钮）；其余 15 场景 0 差异；复跑 **17 场景通过**，`manifest.json` 更新（基线图人工复核）。
