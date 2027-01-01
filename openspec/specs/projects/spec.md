# 规格 · projects（项目：容器 / 统计 / 筛选 / 未分组）

> 当前事实规格（2027-01-01 批次 4-A · `add-projects` 归档时建立）。
> 核心不变式：**项目只记引用（不移动 / 复制 / 删除照片）；本域当前只写 `original` 行，`retouched` 行与匹配 / 配对由 4-B `add-retouched-backfill` 追加；删除项目 / 移出照片只删行，照片仍留图库。**

---

## ① 当前事实

### 数据（schema 11；详见 `data-schema` 域）

- `projects(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, client TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, delivered_at INTEGER)`（`delivered_at` NULL = 未交付）。
- `project_items(project_id INTEGER NOT NULL, item_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'original', derived_from INTEGER, link_method TEXT, confidence REAL, added_at INTEGER NOT NULL, PRIMARY KEY (project_id, item_id))`；`role ∈ 'original' | 'retouched'`；`link_method ∈ 'explicit' | 'basename' | 'exif' | 'manual'`（original 为 NULL）；`confidence ∈ [0,1]`（original 为 NULL）；retouched 的 `derived_from` 指向同项目原片 `item_id`（待配对为 NULL）。
- 索引 `idx_project_items_item(item_id)`、`idx_project_items_derived(project_id, derived_from)`；触发器 `trg_items_purge_project_items AFTER DELETE ON items` → `DELETE FROM project_items WHERE item_id = OLD.id OR derived_from = OLD.id`（进回收站不清、恢复后仍在项目；彻底 purge 时清引用）。
- 无外键约束（SQLite 外键默认关）；关系由 store 事务 + 触发器维护。同一照片可属于多个项目。

### 主进程（`src/main/projects/`，每文件 ≤350 非空行）

- `schema.ts`（36 非空）：`migrationV11(db)`（全部 `IF NOT EXISTS`，见上）。
- `store.ts`（297 非空）：
  - `listProjects()` → `{ projects: ProjectSummary[]; ungrouped: number }`（`updated_at DESC, id DESC`；`ungrouped` = `items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)`）；
  - `getProject(projectId)` → `ProjectSummary`（不存在抛「项目不存在」）；`ProjectSummary = { id, name, client, note, createdAt, updatedAt, deliveredAt, stats: ProjectStats }`；
  - `projectPhotos({ projectId, chip })` → `ProjectPhoto[]`（`{ id, name, role, derivedFrom, linkMethod, confidence, flag, rating, missing }`；排除 trashed；顺序 `pi.added_at ASC, pi.item_id ASC`）；
  - `projectStats`（六字段，实时 SQL）：`originals`（入围）= `role='original'` 未进回收站张数；`retouched` = `role='retouched'` 未进回收站张数；`retouchedOriginals`（已修）= 本项目原片中至少有一张已配对成片（`derived_from IS NOT NULL`，去重 `derived_from`，且该原片在项目原片集合）的张数；`selected`（已选）= 本项目原片中 `items.flag = 1` 的张数；`delivered`（已交付）= `delivered_at` 非空时 = `selected`，否则 0；`pendingPairing` = `role='retouched' AND derived_from IS NULL` 未进回收站张数；
  - `createProject({ name, client?, note?, itemIds })`：`name.trim()` 非空 ≤120（否则「请填写项目名」/「项目名不能超过 120 字」）；`itemIds` 去重、过滤非正整数与不存在 / `trashed = 1`；过滤后 0 张抛「至少选择一张照片」；按 `item_id` 升序写 `role='original'`（其余列 NULL）；
  - `createFromFolder({ name, client?, note?, dir }, onProgress?)`：校验目录存在；`importPaths([dir], onProgress, true, getImportOptions())`（进度经 `import:progress`）；`invalidateItemTotals()` + `startWatching(...)` 广播 `library:changed`；按 `resolve` 路径前缀（大小写不敏感，含子目录）或 `items.dir` 匹配目录下的 `items WHERE trashed = 0` → 建项目 + originals；**无照片抛「这个文件夹里没有照片」且不建项目**；返回 `{ project, imported: { added, skipped, failed } }`（取自 `ImportResult`）；
  - `updateProject({ id, name?, client?, note? })`：只改传入字段，刷新 `updated_at`；
  - `deleteProject(id)`：事务删该项目 `project_items` + `projects` 行（不删 `items` / 文件）；
  - `removePhoto({ projectId, itemId })`：事务删该行；若为原片（`role='original'`）同事务删本项目 `derived_from = itemId` 的成片行；照片留图库；返回更新后的 `ProjectSummary`；
  - `setDelivered({ projectId, delivered })`：`true` → `delivered_at = 原值 ?? now`（幂等）；`false` → `NULL`；刷新 `updated_at`。
- `ipc.ts`（52 非空）：`registerProjectsIpc()` 注册 9 通道：`projects:list`、`projects:get`、`projects:create`、`projects:createFromFolder`（进度经 `event.sender.send('import:progress')`）、`projects:update`、`projects:delete`、`projects:removePhoto`、`projects:photos`、`projects:setDelivered`。`ipc.ts`（**1599** 持平）import + 调用各 1 行（与 self-heal / cull 同入 `registerIpc`）。
- `preload/index.ts`（**366** 持平）：`projectsList` / `projectsGet` / `projectsCreate` / `projectsCreateFromFolder` / `projectsUpdate` / `projectsDelete` / `projectsRemovePhoto` / `projectsPhotos` / `projectsSetDelivered`；`shared/types.ts`（**1307** 持平）：`ProjectLinkMethod`、`ProjectChip`、`ProjectStats`、`ProjectSummary`、`ProjectPhoto`、`ProjectCreateInput`、`ProjectFolderInput`、`ProjectUpdateInput`、`ProjectListResult`、`ProjectFolderCreateResult` 与 `Api` 对应方法。
- `db.ts`（**777** 持平）：`CURRENT_SCHEMA = 11`、`import { migrationV11 }`、`MIGRATION_STEPS` 追加 v11。

### 筛选 chips（`projects:photos`，单选，默认 `original`）

| chip | 口径 |
| --- | --- |
| `original` 原片 | `role='original'` 未进回收站 |
| `retouched` 成片 | `role='retouched'` 未进回收站 |
| `pending` 待修 | 本项目原片中没有任何已配对成片（`NOT EXISTS (SELECT 1 FROM project_items r WHERE r.project_id = pi.project_id AND r.role='retouched' AND r.derived_from = pi.item_id)`） |
| `delivered` 已交付 | `delivered_at` 非空时 = 已选原片（`flag = 1` 的原片）；未交付返回 `[]` |

### 渲染层（`src/renderer/src/features/projects/`，每文件 ≤350 非空行）

- `copy.ts`（103 非空）：`PROJECTS_COPY` 全量文案 key（页签、标题、按钮、空态、校验与错误、确认、进度标题、chip 标签、统计行模板、toast、未分组行、导入进度文案）。
- `projectView.ts`（56，纯函数）：`projectFlowSteps`（进度四步）、`projectChips`、`projectStatsLine`、`projectPhotoEmptyText`、`ungroupedHintText`、`nameError`、`canCreateProject`、`canSubmitEdit`、`importProgressText`、`importPercent`；`projectView.test.ts` 9 用例。
- `useProjects.ts`（130）：`list` / `get` / `create` / `createFromFolder`（订阅 `onImportProgress`）/ `update` / `delete` / `removePhoto` / `photos(chip)` / `setDelivered` 与写操作后刷新；错误走 `onNotify`。
- `ProjectList.tsx`（131）：标题「项目」+ 共 N 个项目 + 「新建项目」；项目行（名称、客户、统计行「入围 N · 已修 M · 已选 K · 已交付 J」、已交付徽标，`[data-project-id]`）；空态「还没有项目」+ 「新建第一个项目」；未分组行（`未分组 N 张` + 说明 + N>0 时「去图库看看」→ `onBack`；N=0 显示「照片都已归入项目」）。
- `ProjectDetail.tsx`（255）：返回「项目」、名称、客户、动作「标记已交付 / 取消已交付」「编辑」「删除」（二次确认，说明只删项目不删照片）；进度四步（`tabIndex`…无、纯文本数字 `tabular-nums`）；四 chips（`[data-project-chip]`，单选，默认原片）；`ProjectPhotoGrid`（缩略图 + 文件名 + 缺失标记 + 移出按钮 → `removePhoto` + toast「已移出项目，照片仍在图库」）；各 chip 空态；无「回填成片」按钮（4-B 加）。
- `ProjectDialogs.tsx`（160）：`ProjectEditDialog`（名称 / 客户 / 备注，`canSubmitEdit`，保存调 `updateProject`）与删除确认弹窗；复用 `components/ui` 的 `Modal` / `Button` / `Field`（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）。
- `NewProjectDialog.tsx`（333）：名称（必填 ≤120）/ 客户 / 备注（≤500）；来源二选一——「从图库选照片」（搜索 `listItems({ sort:'added', query }, 0, 120)` + 点选多选 + 已选 N 张）→ `projects:create`；「从文件夹导入」（`window.api.pickFolder()` → 显示路径 → `projects:createFromFolder` + `onImportProgress` 进度）→ 成功进入新项目详情；失败显示错误不关弹窗；提交禁用条件由 `canCreateProject` 决定；关闭恢复焦点。
- `ProjectPhotoGrid.tsx`（78）：缩略图（`thumbUrl`）+ 文件名 + 缺失标记 + 移出项目按钮。
- 交付模式（`features/shell/DeliverMode.tsx`，199 非空）：子页签「**项目**（默认）| 选片单」（`data-deliver-tab="projects" | "sessions"`、`aria-pressed`、`role="group"`）；「项目」→ `ProjectList` ⇄ `ProjectDetail`；「选片单」→ 既有 `PickDelivery` + 三弹层原样；无图库空态「先打开图库」+ 说明 + 「回到图库」；`projectDialogOpen` 合并进 `modalOpen` → `onModalChange`。
- `PickDelivery.tsx`（**600** 非空，≤601）：去「项目 · 即将上线」徽标；空态改「还没有选片单」+ 新说明；外层改 `relative flex h-full min-h-0`（子页签容器内布局）。
- `App.tsx`（**2431**）：**0 diff**。

### 截图（14 场景）

- `06-pick-delivery`、`10-deliver-empty` 更新为「默认项目页签空态 + 子页签条 + 未分组 24 张」；新增 `14-project-detail`（直插 DB fixture：项目「冬日街拍」/ 客户「林小满」/ 6 张原片其中 3 张 `flag=1` → 进度 入围 6 · 已修 0 · 已选 3 · 已交付 0 + 四 chips + 缩略图）；`manifest.json` 14 场景。
- 既有 `13-pick-export-pdf.png` 被一并重录（该场景带当天日期文案；见 `changes/add-projects/archive/README.md` 观察）。

### 硬约束

1. 项目只记引用：SHALL NOT 移动 / 复制 / 删除任何照片文件；`deleteProject` 不删 `items`；`removePhoto` 不删照片；照片被 purge 时引用由触发器清理。
2. 本域（4-A 基线）只写 `role='original'` 行；`retouched` 行、匹配、配对由 4-B 负责；`project_items` 表结构不变（无新列 / 新迁移）。
3. `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 非空行不增；`PickDelivery` ≤601（现 600）；新文件 ≤350；`--snapshot` 不上升。
4. 统计与列表排除 `items.trashed = 1`；`missing = 1` 保留显示（带缺失态）；同一照片可属于多个项目。
5. 未分组 = `items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)`（老库升级后 = 全部在库照片）。
6. 文案 key 化：`features/projects/*.tsx` 无裸中文字面量（全部来自 `PROJECTS_COPY`）；主进程只返回结构化数据与既有风格报错。
7. 不改 `repo.ts` / `pick*.ts` / `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `cull/**` / `pickbook` 相关 / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`；不新增设置项；不引新依赖。
8. 弹层统一 `components/ui` 原语（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）；纯灰阶；L1 动效；`prefers-reduced-motion`。

---

## ② 判定 / 验收

- [x] Schema 11：`CURRENT_SCHEMA = 11`、`MIGRATION_STEPS` 连续 v11；`projects` / `project_items` + 两索引 + `trg_items_purge_project_items`；新库 / 旧库 10→11 / 重复幂等；旧 `items` 保留且无项目行；purge 触发器清引用 —— `schema.test.ts` 4 用例（2027-01-01 批次 4-A）。
- [x] 备份兼容：schema 11 备份 verify / restore 保留项目数据；schema 10 旧备份升 11 —— `backup.test.ts` 2 用例（2027-01-01）。
- [x] CRUD / 统计 / chips / 未分组 / 级联 / `createFromFolder` 报错 —— `store.test.ts` 14 用例（含直插 `retouched` 行验证已修 · 成片 · 待配对与 `pending` chip）（2027-01-01）。
- [x] IPC 9 通道 + preload 9 方法 + types；快照 `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `db.ts` 777 / `App.tsx` 2431（0 diff）持平；`PickDelivery` 600（快照下调）（2027-01-01）。
- [x] 交付模式子页签「项目（默认）| 选片单」；`PickDelivery` 全部能力保留；无图库空态更新；弹层并入 `onModalChange`；新 tsx 无裸中文字面量 —— 人工复核 + grep（2027-01-01）。
- [x] 项目列表 / 详情 / 编辑 / 删除确认 / 新建弹窗（两来源）/ 进度四步 / 四 chips / 移出 toast —— 基线 `14-project-detail.png` 人工复核 + `projectView.test.ts` 9 用例（2027-01-01）。
- [x] 截图 14 场景：`06` / `10` 更新、`14-project-detail` 新增；复跑 14 场景通过（2027-01-01）。
- [x] 守卫与回归：`typecheck` / `test` **76 文件 / 473 用例** / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（264 文件、快照 29；`PickDelivery` 601 → 600）/ `build` 全过（2027-01-01）。
- [ ] **未做 / 留白**：`retouched` 行与匹配 / 配对（4-B `add-retouched-backfill`）；选片单挂到项目；交付打包；命令面板「搜项目」；`13-pick-export-pdf` 日期确定性小修。
