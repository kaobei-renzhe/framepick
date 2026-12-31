# Delta 规格 · projects（add-projects）

> 变更类型：**ADDED（新建能力域 projects）**。完整当前事实见 `openspec/specs/projects/spec.md`（归档时建立）。
> 状态：待施工（批次 4-A）。本 delta 建立「项目」一级实体的数据模型、统计口径、筛选、未分组、IPC 与交付模式项目视图；**只写 `original` 行**，成片回填与 `retouched` 行由 4-B 追加。

---

## ADDED Requirements

### Requirement: 项目数据模型（schema 11）

系统 SHALL 新增 `projects` 与 `project_items` 两表（`migrationV11`，定义在 `src/main/projects/schema.ts`，全部 `IF NOT EXISTS`）：

- `projects(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, client TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, delivered_at INTEGER)`；
- `project_items(project_id INTEGER NOT NULL, item_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'original', derived_from INTEGER, link_method TEXT, confidence REAL, added_at INTEGER NOT NULL, PRIMARY KEY (project_id, item_id))`；`role ∈ 'original' | 'retouched'`；`link_method ∈ 'explicit' | 'basename' | 'exif' | 'manual'`（original 行为 NULL）；`confidence ∈ [0,1]`（original 行为 NULL）；retouched 行的 `derived_from` 指向同项目原片 `item_id`（待配对为 NULL）；
- 索引 `idx_project_items_item(item_id)`、`idx_project_items_derived(project_id, derived_from)`；触发器 `trg_items_purge_project_items AFTER DELETE ON items` → 删除 `project_items WHERE item_id = OLD.id OR derived_from = OLD.id`；
- 项目只记引用：SHALL NOT 移动 / 复制 / 删除任何照片文件；同一照片可属于多个项目；
- 本 change SHALL 只写 `role='original'` 行（`derived_from` / `link_method` / `confidence` 为 NULL）；`retouched` 行由 4-B 写入（统计 / 查询 / 级联逻辑须按含 `retouched` 的口径实现）。

#### Scenario: 老库升级后归入未分组

- **WHEN** 用 `user_version = 10` 的旧库打开应用
- **THEN** 库升到 11，`projects` / `project_items` 存在且为空；既有 `items` 全部保留且不属于任何项目（未分组 = 全部在库照片）；重复执行迁移不报错、不丢数据

### Requirement: 项目 CRUD 与生命周期

主进程 SHALL 提供（`src/main/projects/store.ts`，经 `projects:*` IPC 暴露）：

- `create({ name, client?, note?, itemIds })`：`name.trim()` 非空 ≤120；`itemIds` 去重并过滤不存在 / `trashed = 1` 的 id；过滤后为 0 张抛错「至少选择一张照片」；以 `role='original'` 按 `item_id` 升序写入；
- `createFromFolder({ name, client?, note?, dir })`：`dir` 须为存在目录；调用现有 `importPaths([dir], onProgress, true, settings)`（进度沿用 `import:progress`；完成后 `invalidateItemTotals()` + 重启目录监听并广播 `library:changed`，与 `import:paths` 一致；**不修改 `ipc.ts` / `importer.ts`**）；取该目录（含子目录）下未进回收站的 `items` 为原片建项目；目录无照片抛错且不建项目；返回 `{ project, imported: { added, skipped, failed } }`；
- `update({ id, name?, client?, note? })`：只改传入字段，刷新 `updated_at`；
- `delete(id)`：事务删该项目 `project_items` 与 `projects` 行，**不删 `items`、不删文件**；
- `removePhoto({ projectId, itemId })`：删该行；若为原片（`role='original'`）同事务删本项目 `derived_from = itemId` 的成片行；照片留图库；返回更新后的 `ProjectSummary`；
- `setDelivered({ projectId, delivered })`：`true` → `delivered_at = now`（已交付时幂等保留原值）；`false` → `NULL`；刷新 `updated_at`；
- `list()` → `{ projects: ProjectSummary[]; ungrouped: number }`（`updated_at DESC, id DESC`）；`get(id)` → `ProjectSummary`（不存在抛错）；`photos({ projectId, chip })` → `ProjectPhoto[]`。

#### Scenario: 建项目 / 删项目不碰照片

- **WHEN** 用 5 张图库照片创建项目，随后删除该项目
- **THEN** 创建后 5 张为 `original` 行；删除后 `projects` / `project_items` 无残留，`items` 5 张与磁盘文件原样，未分组数恢复

### Requirement: 项目统计与进度（入围 / 已修 / 已选 / 已交付）

`ProjectStats` SHALL 实时由数据库计算（排除 `items.trashed = 1`；`missing = 1` 保留显示）：

- `originals`（入围）= 本项目 `role='original'` 张数；
- `retouched` = `role='retouched'` 张数；
- `retouchedOriginals`（已修）= 本项目原片中至少有一张已配对成片（`derived_from IS NOT NULL`，去重 `derived_from`）的张数；
- `selected`（已选）= 本项目原片中 `items.flag = 1` 的张数；
- `delivered`（已交付）= `projects.delivered_at` 非空时等于 `selected`，否则 0；
- `pendingPairing` = `role='retouched' AND derived_from IS NULL` 张数。

项目详情顶部 SHALL 以流程线四步展示：入围 / 已修 / 已选 / 已交付。

#### Scenario: 统计随数据变化

- **WHEN** 项目有 5 张原片、其中 2 张 `flag = 1`，且（直插数据）其中 3 张原片各有一张已配对成片、另 1 张成片待配对
- **THEN** `originals=5`、`retouched=4`、`retouchedOriginals=3`、`selected=2`、`pendingPairing=1`；未标记交付时 `delivered=0`，`setDelivered(true)` 后 `delivered=2`，`setDelivered(false)` 回落 0

### Requirement: 项目筛选 chips（原片 / 成片 / 待修 / 已交付）

`projects:photos({ projectId, chip })` SHALL 支持四个 chip（单选，默认 `original`）：

- `original` 原片：`role='original'` 且未进回收站；
- `retouched` 成片：`role='retouched'` 且未进回收站；
- `pending` 待修：本项目原片中没有任何已配对成片的照片（`NOT EXISTS (SELECT 1 FROM project_items r WHERE r.project_id = ? AND r.role='retouched' AND r.derived_from = o.item_id)`）；
- `delivered` 已交付：`delivered_at` 非空时列出已选原片（`flag = 1` 的原片）；未交付返回空数组。

返回行 `ProjectPhoto = { id, name, role, derivedFrom, linkMethod, confidence, flag, rating, missing }`，顺序 `pi.added_at ASC, pi.item_id ASC`。

#### Scenario: 四个 chip 的集合

- **WHEN** 项目 5 张原片（3 张已修）且未标记交付
- **THEN** `original` 5 张、`retouched` 4 张（含 1 张待配对）、`pending` 2 张（无成片的原片）、`delivered` 为空；标记交付后 `delivered` = 已选原片集合

### Requirement: 未分组

`projects:list` SHALL 返回 `ungrouped` = `items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)` 的张数。老库升级后所有已有照片归「未分组」；建项目 / 移出照片使其减少；删项目使其恢复；同一照片属于多个项目时不算未分组。交付模式「项目」页 SHALL 显示未分组行（数量 + 说明；数量 > 0 时给「去图库看看」按钮 → 切回图库模式；= 0 时显示「照片都已归入项目」）。

#### Scenario: 未分组计数

- **WHEN** 老库（10 张照片，无项目）升级后新建一个含 4 张照片的项目
- **THEN** `ungrouped` 由 10 变 6；删除该项目后回到 10；把 1 张移出项目后 +1

### Requirement: 项目 IPC / preload / 类型

系统 SHALL 通过 `registerProjectsIpc()`（`src/main/projects/ipc.ts`；`ipc.ts` 加 import + 调用各 1 行并等量置换保持非空 1599）注册通道：`projects:list`、`projects:get`、`projects:create`、`projects:createFromFolder`、`projects:update`、`projects:delete`、`projects:removePhoto`、`projects:photos`、`projects:setDelivered`；`preload/index.ts`（366 持平）暴露对应 9 个方法；`shared/types.ts`（1307 持平）声明 `ProjectLinkMethod`、`ProjectChip`、`ProjectStats`、`ProjectSummary`、`ProjectPhoto`、`ProjectCreateInput`、`ProjectFolderInput`、`ProjectUpdateInput`、`ProjectListResult`、`ProjectFolderCreateResult`。`App.tsx` SHALL NOT 改动。

#### Scenario: 快照文件不增

- **WHEN** 执行 `npm run check:architecture`
- **THEN** `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 非空行不增、全部规则通过；`App.tsx` 无 diff

### Requirement: 交付模式项目视图（`features/projects/`）

交付模式（`DeliverMode`）SHALL 以子页签「**项目**（默认）/ 选片单」组织：

- 「项目」页签：`ProjectList`（标题 + 「新建项目」、项目行含名称 / 客户 / 统计行「入围 N · 已修 M · 已选 K · 已交付 J」/ 已交付徽标、空态、未分组行）与 `ProjectDetail`（返回、项目名、客户、编辑、删除二次确认（说明只删项目不删照片）、进度四步、四 chips 单选切换、`ProjectPhotoGrid`（缩略图 + 文件名 + 缺失标记 + 移出项目 + 各 chip 空态）、「标记已交付 / 取消已交付」）；本 change 不显示「回填成片」按钮；
- `NewProjectDialog`：项目名（必填 ≤120）、客户、备注（≤500）；来源二选一——「从图库选照片」（内置选择器：`listItems({ sort:'added', query }, 0, 120)` 搜索 + 点选多选，显示已选 N 张）→ `projects:create`；「从文件夹导入」（`import:pickFolder` 选目录 → 显示路径 → `projects:createFromFolder` + 订阅 `import:progress` 进度）→ 成功进入新项目详情；空名 / 未选照片 / 未选目录时提交禁用；失败显示错误不关弹窗；
- 「选片单」页签：现有 `PickDelivery` 与三个弹层（`PickImportDialog` / `PickExportDialog` / `FinalsExportDialog`）原样保留、能力不减；`PickDelivery` 去掉「项目 · 即将上线」徽标与「批次 4 上线」旧空态文案（非空行只减不增，≤601）；
- 无图库（`!hasLibrary`）：空态「先打开图库」+ 说明 + 「回到图库」按钮（`onBack`），无「批次 4 上线」旧文案；
- 弹层统一 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc 关闭；弹层打开状态经 `DeliverMode` 合并进 `onModalChange`（全局快捷键让位）；复用 `components/ui` 原语；纯灰阶、L1 动效、`prefers-reduced-motion` 无过渡；`App.tsx` 不改（复用既有 `DeliverMode` 回调）。

#### Scenario: 交付模式默认落在项目

- **WHEN** 从顶栏「交付」进入交付模式
- **THEN** 默认显示「项目」子页签（列表或空态）；切到「选片单」旧功能全部可用；无图库时显示新空态且无旧批次文案

### Requirement: i18n 预留（项目文案 key 化）

`features/projects/copy.ts` SHALL 导出 `PROJECTS_COPY` 常量对象，承载项目相关**全部用户可见字符串**（页签、按钮、标题、空态、校验与错误提示、确认文案、进度标题、chip 标签、统计行模板、toast、未分组行文案等）；`features/projects/*.tsx` SHALL NOT 出现裸中文字符串字面量（注释可中文；测试可引用 copy 值）；主进程 IPC 只返回结构化数据 / 枚举，不返回展示文案常量。

#### Scenario: 无裸中文

- **WHEN** 对 `features/projects/*.tsx` 做中文正则 grep（排除注释）
- **THEN** 无裸中文字面量；所有文案来自 `copy.ts`
