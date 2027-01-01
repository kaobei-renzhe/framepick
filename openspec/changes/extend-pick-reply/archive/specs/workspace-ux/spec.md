# Delta 规格 · workspace-ux（extend-pick-reply）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 4-D）。回传弹窗（`PickImportDialog`）预览卡新增 要 / 要修 / 不要 计数、配对同步行、补修队列行；提示文案更新；新增截图场景 `16-reply-preview`（16 场景）；`DeliverMode` 回传 notice 追加。

---

## ADDED Requirements

### Requirement: 回传弹窗（`PickImportDialog`）预览与提示（批次 4-D）

`PickImportDialog` SHALL 保留既有全部能力（选片单下拉、粘贴文本框、解析、预览卡、对不上编号提示、备注、确认导入、`role="dialog"` + `aria-modal` + `useModalFocus` + Esc 关闭、`SAMPLE` 占位示例）并更新：

- **预览卡计数**：`✓ 要的 X 张`（最终 keep）、`要修 Y 张`（最终 fix）、`不要 Z 张`（最终 reject，= 显式 `不要` + `rejectRest` 其余）；`Z = 0` 且 `!rejectRest` 时保留「其余照片保持未处理」；计数口径与主进程仲裁 **fix > reject > keep** 一致；
- **配对同步行**（`preview.paired > 0`）：「同时挂到原片与成片：额外 N 张」；
- **补修队列行**（`preview.fixQueue?.total > 0`）：「补修队列 M 张原片（要修 a · 成片加选反查 b）」；
- **提交按钮启用条件**：`preview.keep.length || preview.fix.length || preview.reject.length || preview.rejectRest || preview.note.trim()`（补上显式 `reject`）；
- **提示文案**：输入框下小字改为「只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认」；底部提示改为「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」；`SAMPLE` 保留旧格式并追加新格式示例（如 `要：1、3-4；要修：5；不要：6`）；
- **`DeliverMode.tsx` 回传 notice**：原文案保留，追加 `paired > 0` → `· 同时挂到原片与成片 N 张`、`fixQueue.total > 0` → `· 补修队列 M 张`；
- `App.tsx`（2431）与 `PickDelivery.tsx`（600）SHALL NOT 改动；沿用旧弹窗直写中文（不做 copy.ts）；纯灰阶、L1 动效、`prefers-reduced-motion`。

#### Scenario: 粘贴新格式并解析

- **WHEN** 在回传弹窗选择一单，输入 `要：1、3-4；要修：5；不要：6` 并点「解析」
- **THEN** 预览卡显示 要 3 张 / 要修 1 张 / 不要 1 张 + 配对同步行 + 补修队列行（与预览返回一致）；「确认导入」可点；只输入 `不要：2` 时「确认导入」也可点；旧格式（`要的（N 张）：…`）粘贴后预览与旧版一致

### Requirement: 视觉回归基线（截图场景 15 → 16）

`scripts/check-screenshots.mjs` SHALL 由 15 场景增至 **16 场景**：

- **新增 `16-reply-preview`**：直插 fixture（`pick_sessions` + `pick_items` seq 1..6 对应 6 张已有 fixture 照片；`projects` + `project_items` 使 seq 1 / 3 / 5 各配 1 张成片）→ 交付 → 「选片单」子页签（`data-deliver-tab="sessions"`）→ 选中该单 → 点「粘贴反馈」→ 文本框输入 `要：1、3-4；要修：5；不要：6` → 点「解析」→ 等预览卡出现 → 截图。期望：要 3 张 / 要修 1 张 / 不要 1 张 / 同时挂到原片与成片 3 张 / 补修队列 1 张原片（要修 1 · 成片加选反查 0）；
- 其余 15 场景 SHALL 保持 0 差异；`manifest.json` 更新为 16 场景；只有确认属本 change 预期改动才可 `update:screenshots`。

#### Scenario: 16 场景 0 差异

- **WHEN** 执行 `npm run build && npm run check:screenshots`（更新基线后复跑）
- **THEN** 16 个场景全部 0 差异；变更仅限新增 `16-reply-preview`，其余 15 张逐像素一致

### Requirement: 回传弹窗硬约束补充（硬约束 20）

- 回传弹窗既有结构 SHALL 不变：选片单下拉、粘贴框、解析 / 确认导入按钮、对不上编号复核提示、备注展示、Esc 关闭（解析 / 写入中不可关）；
- 新增计数与两行提示只读自 `preview`（`paired` / `fixQueue` 可能缺省 → 不显示），不得在前端自行重算配对或补修队列；
- 旗标同步语义变化须由弹窗底部提示明示（见上），不再出现「不会动你自己的旗标」旧文案；
- 新文案直接写在 `PickImportDialog.tsx`（不新建 copy 文件）；`PickImportDialog.tsx` 每个非测试文件 ≤350 非空行（现 234）；`App.tsx` / `PickDelivery.tsx` 0 diff；无新设置项。
