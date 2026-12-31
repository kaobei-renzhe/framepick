# Delta 规格 · workspace-ux（add-retouched-backfill）

> 变更类型：ADDED（交付模式项目页签内新增回填弹窗与人工配对页）。完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 4-B）。新增成片回填弹窗与人工配对页（全屏弹层）；截图 14 → 15 场景；不改交付模式子页签结构与 `App.tsx`。

---

## ADDED Requirements

### Requirement: 成片回填弹窗与人工配对页（交付模式内）

- 交付模式「项目」页签的 `ProjectDetail` SHALL 提供「回填成片」按钮（无原片禁用并提示）与待配对提示条（「N 张成片待配对」+「去配对」）；
- **`RetouchedBackfillDialog`** SHALL 为 `role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc 关闭的弹层：认领（`pickFolder` 选文件夹 + 拖入区域 `getPathForFile`，拖入时 `stopPropagation` 阻止 App 全局拖入导入）→ 执行（导入进度 / 匹配中）→ 摘要（数字取自 `BackfillReport`，含「去配对（p）」/「完成」）；空结果 / 失败提示；纯灰阶、L1 动效、`prefers-reduced-motion` 无过渡；
- **`PairingPage`** SHALL 为全屏弹层（`role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc 关闭）：顶栏（标题「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 | 已配对」）；待配对视图（待配对成片列表 + 成片大图 + 线索行 + 候选原片网格，候选为空显示全部原片 + 搜索，原片候选带「已有 N 张成片」角标；点选 = 配对并自动下一张；跳过）；已配对视图（列表 + 方式徽标 + 改配 / 取消配对）；空态；关闭后项目详情刷新；
- 弹层打开状态 SHALL 经 `DeliverMode` 合并进 `onModalChange`（全局快捷键让位）；`App.tsx` SHALL NOT 改动；`DeliverMode.tsx` 仅允许弹层回调接线级改动；新增代码进 `features/projects/`（每文件 ≤350 非空）；新增文案全部 `features/projects/copy.ts`。

#### Scenario: 弹层层级与快捷键让位

- **WHEN** 在项目详情打开回填弹窗并进入配对页
- **THEN** 两个弹层均为 `role="dialog"` + `aria-modal`，焦点被限制在弹层内、Esc 可关闭、全局快捷键（`mod+K` / `mod+1/2/3` 等）不让位以外的图库键不响应

### Requirement: 视觉回归基线（截图场景 14 → 15）

`scripts/check-screenshots.mjs` 的场景 SHALL 由 14 增至 **15**：

- **新增 `15-pairing`**：人工配对页（固定 1–2 张待配对成片 + 2–3 张候选原片，其中 1 张原片带「已有 N 张成片」角标）；fixture（项目 + 原片 + 待配对成片行）在脚本内确定性构造（直插 DB 或走 IPC）；
- **更新 `14-project-detail`**：回填后的项目（进度「已修」> 0、成片 / 待修 chips 有数、成片来源徽标可见）；
- 其余 13 场景 SHALL 保持 0 差异；`manifest.json` 更新为 15 场景；只有确认属本项目预期改动才可 `update:screenshots`。

#### Scenario: 15 场景 0 差异

- **WHEN** 执行 `npm run build && npm run check:screenshots`（更新基线后复跑）
- **THEN** 15 个场景全部 0 差异；变更仅限 `14-project-detail` 与新增 `15-pairing`，其余 13 张逐像素一致
