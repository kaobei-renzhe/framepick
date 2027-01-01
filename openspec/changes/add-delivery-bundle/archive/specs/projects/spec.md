# Delta 规格 · projects（add-delivery-bundle）

> 变更类型：ADDED + MODIFIED。完整当前事实见 `openspec/specs/projects/spec.md`（4-A / 4-B 建立与扩充）。
> 状态：待施工（批次 4-E）。本 change 给项目详情加「打包交付」入口：把客户「要」的成片（或全部成片）一键导出成交付包（`成片/` + 交付清单），并默认把项目标记为已交付。**项目只记引用、不移动 / 复制 / 删除照片文件的核心不变式保持**（交付包是导出副本）。

---

## ADDED Requirements

### Requirement: 项目打包交付入口与已交付联动（批次 4-E）

- 项目详情头部动作区（`features/projects/ProjectHeaderActions.tsx`，从 `ProjectDetail` 抽出）SHALL 新增「打包交付」按钮（`data-project-action="bundle"`）：`summary.stats.retouched === 0` 时禁用且 `title` 为「先回填成片」；按钮顺序：回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除；
- `ProjectDetail.tsx` SHALL 用既有 `retouchedPhotos`（`controller.photos(projectId, 'retouched')` 的结果，含 `flag`）与 `summary` 挂载 `ProjectDeliverDialog`（`features/delivery/ProjectDeliverDialog.tsx`）；`bundleOpen` 计入 `onModalOpenChange`（打开弹层时挡全局快捷键）；打包成功后 `onDelivered` 调 `refreshDetail()`（项目统计 / 已交付徽标 / chips 刷新）；
- 交付范围默认与计数由渲染层 `features/delivery/view.ts` 给出（`retouchedSelectedCount = retouched.filter(flag === 1).length`、`defaultScope(selected) = selected > 0 ? 'selected' : 'all'`），**主进程 `bundleProject` 以 DB 为准二次计算**（`role='retouched'` 未 trashed；selected 再加 `items.flag = 1`）；
- 已交付联动：`bundleProject` 成功后且 `markDelivered !== false` → 既有 `setDelivered({ projectId, delivered: true })`（`delivered_at = 原值 ?? now`，幂等；已交付项目再打包不改原时间）；`ProjectStats.delivered` 维持既有口径（`delivered_at` 非空时 = `selected`）；`markDelivered === false` 或失败 / 取消目录选择 → `delivered_at` 不变；
- 不做数据库变更（`CURRENT_SCHEMA` 保持 12；`projects` / `project_items` 表结构不变）；不新增 projects 域 IPC 通道（新通道在 `src/main/delivery/ipc.ts` 的 `delivery:bundle`）；`projects/{store,match,backfill,schema,ipc}.ts`、`useProjects.ts`、`DeliverMode.tsx` SHALL NOT 改动（0 diff）。

#### Scenario: 打包交付并刷新项目已交付

- **WHEN** 项目「冬日街拍」有 6 张成片、其中 2 张 `flag = 1`，在项目详情点「打包交付」并保持默认（客户要的成片 · 2 张、勾选标记已交付）完成打包
- **THEN** 交付包 `成片/` 含 2 张；项目 `delivered_at` 非空、徽标显示「已交付」、进度「已交付」= 已选（若 `selected` 为 3 则显示 3）；`retouched` 统计仍为 6；照片文件未被移动 / 复制 / 删除
- **WHEN** 取消勾选「打包完成后标记项目为已交付」再打包
- **THEN** 交付包照常生成，但 `delivered_at` 不变

#### Scenario: 无成片时入口禁用

- **WHEN** 项目没有成片（`stats.retouched === 0`）
- **THEN** 「打包交付」按钮禁用且 `title` 为「先回填成片」；`data-project-action="bundle"` 仍可定位

---

## MODIFIED Requirements

### Requirement: 项目域硬约束 10（改写）

原「不做视觉指纹兜底（第二版）；不做选片册生成 / 回传解析 / 交付打包（后续 change）」SHALL 改为：

> 不做视觉指纹兜底（第二版）；不做「补修队列」独立查看页（4-D 留白顺延）；选片册生成（4-C）、回传解析（4-D）、项目打包交付（4-E）均已落地，口径分别见 `pickbook`、`pick-reply`、`delivery` 域。

其余硬约束（1–9）保持：项目只记引用不移动 / 复制 / 删除照片文件；`project_items` 表结构固定；统计排除 `trashed = 1`；`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `pick.ts` 527 非空行不增；`store.ts` 343 / `ProjectDetail.tsx` ≤343；`features/projects/**` 每文件 ≤350（新增 `ProjectHeaderActions.tsx`）；文案 key 化（`PROJECTS_COPY` 新增 `bundleAction` / `bundleNeedsRetouched`）。

### Requirement: 项目域验收补充（批次 4-E）

- [ ] `ProjectHeaderActions.tsx`（新 ≤350）承载原头部动作块 + 「打包交付」按钮（`data-project-action="bundle"`、无成片禁用 + title「先回填成片」）；`ProjectDetail.tsx` 非空行 ≤343（只减不增）；`bundleOpen` 并入 `onModalOpenChange`；
- [ ] 项目详情打包成功后 `refreshDetail()` 生效：已交付徽标出现、进度「已交付」更新、`retouchedPhotos` 重新读取（范围计数随之刷新）；
- [ ] `DeliverMode.tsx` / `useProjects.ts` / `projects/{store,match,backfill,schema,ipc}.ts` 0 diff；`CURRENT_SCHEMA = 12`；
- [ ] 截图 `14-project-detail` 更新（新增「打包交付」按钮）、新增 `17-delivery-bundle`（项目详情 → 对话框初始态），详见 `workspace-ux` 域。
