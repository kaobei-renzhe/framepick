# Delta 规格 · workspace-ux（add-pdf-pickbook）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 4-C）。选片导出弹窗新增「浏览页 HTML（默认）/ 选片册 PDF」格式、「中文 / English」语言、PDF 阶段进度与取消、PDF 结果（页数）；新增截图场景 `pick-export-pdf`。

---

## ADDED Requirements

### Requirement: 选片导出弹窗的 PDF 选项与进度 / 取消（`PickExportDialog` + `features/pickbook/`）

`PickExportDialog` SHALL 保持既有弹层结构（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc，导出中不可关）并新增：

- **格式**：两选一「浏览页 HTML（默认）/ 选片册 PDF」（`aria-pressed` 或 radio 语义）；主按钮文案随格式切换（「生成浏览页」/「生成选片册 PDF」）；
- **语言**（仅 PDF 显示）：「中文（默认）/ English」+ 说明小字（封面 / 页眉页脚 / 说明使用所选语言）；
- **PDF 说明**（仅 PDF 显示，小字）：「A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致」；
- **分册提示**（PDF 且张数 > 300）：「照片较多（N 张），建议分册导出（每册 ≤300 张），微信里打开更快」——仅提示，不禁用提交；
- **导出中**：阶段文案（render「正在处理照片 done / total」/ compose「正在生成 PDF…」/ write「正在写入文件…」）+ 进度条；**PDF 导出中显示「取消」按钮** → `window.api.pickExportCancel()`，点击后显示「正在取消…」直到 promise settle；
- **取消的拒绝**：错误消息包含 `EXPORT_CANCELLED` → 不显示红色错误，回到可导出状态并提示「已取消」；
- **结果**：HTML 结果区与文案不变；PDF 显示「已生成 N 张的选片册 · X MB · P 页」+ 路径 + 分册提示（`count > 300 || bytes > 20 MB`）+ 失败列表（同现状）；
- **成功 notice**（App / DeliverMode）：改用 `pickExportNotice(result)`——HTML 原文案不变；PDF「已生成选片册 · N 张 · X MB · P 页」；
- 新增 UI 放 `features/pickbook/` 新组件（`ExportFormatPicker` / `ExportRunPanel` / `ExportResultPanel`）；`PickExportDialog.tsx`（快照 409）与 `App.tsx`（快照 2434）非空行不增；新 `.tsx` 无裸中文字面量（文案来自 `features/pickbook/copy.ts`）；纯灰阶、L1 动效、`prefers-reduced-motion` 无过渡。

#### Scenario: 弹窗切到 PDF 并取消

- **WHEN** 在图库选 2 张 → 打开导出弹窗 → 切到「选片册 PDF」→ 点「生成选片册 PDF」→ 导出中点「取消」
- **THEN** 弹窗显示 PDF 选项与进度阶段文案；无输出文件；弹窗回到可导出状态并提示「已取消」、无红色错误；再次导出可正常发起

### Requirement: 视觉回归基线（新增 `pick-export-pdf` 场景）

`scripts/check-screenshots.mjs` SHALL 新增场景 `pick-export-pdf`（序号按届时 `SCENES` 顺延：4-A / 4-B 未落地时 `13-pick-export-pdf`，已占用 13 / 14 则 `15-pick-export-pdf`）：

- 状态：图库 24 张 fixture 中选 2 张 → 打开导出弹窗（选中操作条「生成浏览页」入口）→ 切到「选片册 PDF」→ 截图（可见：格式切换选中 PDF、语言选择、PDF 说明、主按钮「生成选片册 PDF」）；
- 既有场景 SHALL 保持 0 差异（导出弹窗不在既有 12 / 14 场景中）；`manifest.json` 更新；只有确认属本 change 预期改动才可 `update:screenshots`。

#### Scenario: 新场景 0 差异

- **WHEN** 执行 `npm run build && npm run check:screenshots`（更新基线后复跑）
- **THEN** 新增 `pick-export-pdf` 场景存在且全部场景 0 差异；既有场景逐像素一致

### Requirement: 导出弹窗硬约束补充

- 导出弹窗既有能力 SHALL 全部保留：标题 / 客户 / 水印文字 / 长边（800 / 1200 / 1600）/ 水印样式（位置、字号、logo）/ 进度 / 结果 / 失败列表 / 20 MB 提示；
- HTML 为默认格式，行为与改造前一致（保存对话框、文件名、结果文案、会话行为）；
- 新增格式 / 语言 SHALL NOT 持久化为设置项（不写 `localStorage`、不改 `pick:defaults` / `PickDefaults`）；
- `PickExportDialog.tsx`（409）与 `App.tsx`（2434）非空行不增；新文件 ≤350 非空行；不改 `PickDelivery.tsx` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx`。
