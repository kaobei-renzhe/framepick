# Delta 规格 · workspace-ux（add-projects）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 4-A）。交付模式由「选片单列表」改为「项目（默认）/ 选片单」子页签；「项目 · 即将上线」占位转为真实功能；截图 13 → 14 场景。

---

## MODIFIED Requirements

### Requirement: 交付模式（`mode === 'deliver'`）

交付模式 SHALL 以子页签组织：顶部一条「**项目** | 选片单」切换（纯灰阶按钮组，`aria-pressed` 或 `aria-current`；**默认「项目」**）：

- **项目**页签：`features/projects/` 的 `ProjectList`（列表：标题「项目」+「新建项目」、项目行含 名称 / 客户 / 统计行「入围 N · 已修 M · 已选 K · 已交付 J」/ 已交付徽标、空态、未分组行）与 `ProjectDetail`（返回、项目名、客户、编辑、删除二次确认、进度四步「入围 / 已修 / 已选 / 已交付」、四 chips「原片 / 成片 / 待修 / 已交付」单选切换、`ProjectPhotoGrid`、标记 / 取消已交付）；`NewProjectDialog`（名称 / 客户 / 备注 + 来源二选一：「从图库选照片」/「从文件夹导入」）；详见 `projects` 域规格；
- **选片单**页签：现有 `PickDelivery` 与三个弹层（`PickImportDialog` / `PickExportDialog` / `FinalsExportDialog`）原样保留，草稿 / 回传 / 导出 / 删除 / 返回图库全部能力不减、回调不变；
- 无图库（`!hasLibrary`）空态：「先打开图库」+ 说明「项目和选片单都需要图库」+「回到图库」按钮（`onBack`）；**不出现**「项目功能随批次 4 上线」等旧文案；
- `PickDelivery` 去掉标题旁「项目 · 即将上线」占位徽标与引用「批次 4 上线」的旧空态文案（该文件非空行只减不增，≤601）；
- 子组件弹层打开状态合并进 `DeliverMode` 的 `modalOpen` → `onModalChange`（全局快捷键让位）；弹层 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc；
- `App.tsx` SHALL NOT 改动（复用既有 `DeliverMode` 回调：`onBack` / `onPickNew` / `onViewSession` / `onSessionDeleted` / `onNotify` / `onBump` / `onModalChange`）；`DeliverMode.tsx` 可改，新代码进 `features/projects/`（每文件 ≤350 非空）。

#### Scenario: 交付模式默认项目页签，旧选片单仍可用

- **WHEN** 从顶栏「交付」进入交付模式；随后点击「选片单」子页签；再回到「项目」
- **THEN** 默认显示项目页签（列表或空态 + 未分组行）；选片单页签的 `PickDelivery` 与弹层行为与 4-A 之前一致；无图库时显示「先打开图库」空态；无「项目 · 即将上线」徽标与「批次 4 上线」文案

### Requirement: 视觉回归基线（截图场景）

`scripts/check-screenshots.mjs` 的场景 SHALL 由 13 增至 **14**：

- 更新 `06-pick-delivery`（交付模式：默认「项目」页签空态 + 子页签条）与 `10-deliver-empty`（顶栏「交付」切入，同上画面；场景定义注释同步更新）；
- **新增 `14-project-detail`**：确定性 fixture（测试库中建一个项目：名称 / 客户 / 若干原片，其中 3 张 `flag = 1`）→ 交付 → 项目页签 → 进入详情 → 截图（进度四步 + chips + 网格）；fixture 构造在脚本内完成（确定性，不依赖网络 / 用户数据）；
- 其余 11 场景 SHALL 保持 0 差异；`manifest.json` 更新为 14 场景；只有确认属本项目预期改动才可 `update:screenshots`，不得提高阈值 / 删场景。

#### Scenario: 14 场景 0 差异

- **WHEN** 执行 `npm run build && npm run check:screenshots`（更新基线后复跑）
- **THEN** 14 个场景全部 0 差异；变更仅限 06 / 10 / 14，其余 11 张逐像素一致

### Requirement: 交付模式硬约束更新（原硬约束 14）

原硬约束「『项目』只能是标『即将上线』的占位，不得假装可用」SHALL 由下述替换：

- 交付模式默认「项目」页签（子页签「项目 | 选片单」）；项目为真实功能（列表 / 详情 / 新建），不得出现「即将上线」「批次 4 上线」类占位文案；
- 非图库模式仍不渲染侧栏 / 详情面板；`TitleBar.tsx` 不改；
- 「选片单」页签保留 `PickDelivery` 全部能力（草稿 / 回传 / 导出 / 删除 / 返回图库）；
- 项目页所有用户可见文案来自 `features/projects/copy.ts`；新建 / 编辑弹窗 `role="dialog"` + `aria-modal` + `useModalFocus`；纯灰阶、L1 动效。
