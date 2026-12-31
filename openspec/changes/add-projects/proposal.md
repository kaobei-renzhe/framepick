# Change 提案 · add-projects（批次 4-A：项目一级实体 + schema 11 + 未分组）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4 第 1 条 + 第 6 条；《拾帧_产品路线图_v0.1.md》Phase 2「项目（一级入口）」/ §2.1「项目（拍摄场次）为一级工作单元」；《拾帧_吸引力判断一页纸》§六。
> 批次 4 抓手：spike ✅（`spike-pdf-pickbook` 已归档）→ **4-A 本篇（项目）** → 4-B `add-retouched-backfill`（成片回填）→ 正式 PDF 选片册 → `pickReply` 扩展 → 交付增强。
> 基线：`feat/pc-local` @ **4-C 归档后 HEAD**（4-C `b4dd8c3` 已落地：`ipc.ts` 1599 / `App.tsx` 2431 / 截图 13 场景含 `13-pick-export-pdf`）。
> 定位：**项目的容器与入口**——schema 11 建 `projects` / `project_items` 两表（含成片回填所需的 `role/derived_from/link_method/confidence` 列，**本 change 只写 `original` 行**；`retouched` 行与匹配由 4-B 写）；交付模式以「项目」为默认一级视图（保留「选片单」子页签，不丢旧能力）；新建项目两条路（从图库选片 / 从文件夹导入）；老库升级后已有照片全部落「未分组」。

---

## ① Why（为什么改）

- 批次 4 的核心是「客户选片 2.0 + 项目」：项目 = **原片 + 成片 + 选片单 + 交付包**（路线图 §2.1）。现在交付模式只有选片单列表（`PickDelivery`），没有「项目」实体；3-A 的交付空态写着「先在项目里创建选片单」，但项目并不存在（还挂着「项目 · 即将上线」占位徽标）。
- 成片回填（4-B）需要 `project_items` 的 `role` / `derived_from` / `link_method` / `confidence` 列与「项目原片集合」——先落 schema 11 与项目容器，4-B 只做匹配与配对。
- 不碰用户文件：项目只记引用（`project_items.item_id` 指向 `items.id`），**不移动、不复制、不删除任何照片文件**；删除项目只删行。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/projects/schema.ts`（≤350 非空） | `migrationV11(db)`：`projects` / `project_items` 两表 + 2 索引 + purge 清理触发器（见 §3.1），全部 `IF NOT EXISTS` |
| `src/main/db.ts`（快照 **777**） | `CURRENT_SCHEMA = 11`（同行改数字）、`import { migrationV11 } from './projects/schema'`、`MIGRATION_STEPS` 追加 `{ version: 11, up: migrationV11 }` → **非空行持平 777**（等量置换：删旧注释 / 合并短行） |
| **新增** `src/main/projects/store.ts`（≤350 非空） | 项目 CRUD + 统计 + 照片查询（`getDb()` 直查；**不改 `repo.ts`**） |
| **新增** `src/main/projects/ipc.ts` | `registerProjectsIpc()`：`projects:*` 9 通道（见 §3.3） |
| `src/main/ipc.ts`（快照 **1599**） | 加 1 行 `import { registerProjectsIpc } from './projects/ipc'` + 1 行 `registerProjectsIpc()` → 同文件等量删行保持 1599 |
| `src/preload/index.ts`（快照 **366**）、`src/shared/types.ts`（快照 **1307**） | 9 个 preload 方法 + 项目相关类型（`ProjectSummary` / `ProjectStats` / `ProjectPhoto` / `ProjectChip` / `ProjectLinkMethod` / `ProjectCreateInput` / `ProjectFolderInput` / `ProjectUpdateInput` / `ProjectListResult` / `ProjectFolderCreateResult`）→ **非空行不增**（等量置换） |
| **新增** `src/renderer/src/features/projects/` | `copy.ts`（全部用户可见文案 key）、`projectView.ts`（纯函数：进度四步 / chips / 统计行 / 空态判定 + 测试）、`useProjects.ts`（IPC 状态）、`ProjectList.tsx`、`ProjectDetail.tsx`、`NewProjectDialog.tsx`、`ProjectPhotoGrid.tsx` |
| `src/renderer/src/features/shell/DeliverMode.tsx`（非快照） | 交付模式改为子页签「**项目**（默认）/ 选片单」；「项目」→ `ProjectList` / `ProjectDetail`；「选片单」→ 现有 `PickDelivery` + 三个弹层原样保留；无图库空态改为「先打开图库」版（删去「项目功能随批次 4 上线」旧文案）；合并子组件弹层打开状态传给 `onModalChange` |
| `src/renderer/src/components/PickDelivery.tsx`（快照 **601**） | 去掉「项目 · 即将上线」占位徽标 + 去掉引用「批次 4 上线」的空态旧文案（**只减不增**） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 更新 `06-pick-delivery`、`10-deliver-empty`；**新增 `14-project-detail`**（项目详情：进度四步 + chips + 网格）→ 共 **14 场景**；其余 11 场景 0 差异 |
| `tests/**` | 新增：schema 11（新库 / 旧库 10→11 / 幂等 / purge 触发器）、备份兼容、store（CRUD / 统计 / chips / removePhoto 级联 / trashed 排除 / createFromFolder）、`projectView` 纯函数测试；既有 schema 断言同步 11（数量不减） |

**明确不做（硬边界）**：

- **不写 `retouched` 行、不做匹配 / 配对 / 回填**（4-B `add-retouched-backfill` 负责）；本 change 只建列位、只写 `original` 行（但统计 SQL / `photos` 查询 / `removePhoto` 级联要按含 `retouched` 的口径实现，用注入数据单测）。
- **不改 `App.tsx`**（2431 快照 · 0 diff）：`DeliverMode` props 不变（复用 `onBack` / `onPickNew` / `onViewSession` / `onSessionDeleted` / `onNotify` / `onBump` / `onModalChange`），项目视图全部收在 `DeliverMode` + `features/projects/` 内。
- 不改 `repo.ts` / `pick.ts` / `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `cull/**` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx`。
- 不改 `pick_sessions` / 不给项目挂选片单（编号回传与交付增强的后续 change 再做）；不改命令面板条目（`features/palette/**` 0 diff，不新增「跳项目」条目）。
- 不删除 / 移动 / 复制任何照片文件；删除项目、移出照片只删 `project_items`（及 `projects`）行，照片仍留图库。
- 不新增设置项 / 设置键；不引新依赖（`package*.json` 无 diff）；不动 `theme-token`；动效仅 L1（尊重 `prefers-reduced-motion`）；不引蓝色。
- 新 UI 文案全部走 `features/projects/copy.ts`（i18n 预留，见 §3.6）；组件内不写裸中文字面量。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 Schema 11（`src/main/projects/schema.ts`）

`CURRENT_SCHEMA = 11`；`migrationV11(db)`（全部 `IF NOT EXISTS`）：

| 表 | 列 |
| --- | --- |
| `projects` | `id INTEGER PRIMARY KEY AUTOINCREMENT`、`name TEXT NOT NULL`、`client TEXT NOT NULL DEFAULT ''`、`note TEXT NOT NULL DEFAULT ''`、`created_at INTEGER NOT NULL`、`updated_at INTEGER NOT NULL`、`delivered_at INTEGER`（NULL = 未交付） |
| `project_items` | `project_id INTEGER NOT NULL`、`item_id INTEGER NOT NULL`、`role TEXT NOT NULL DEFAULT 'original'`（`'original'` / `'retouched'`）、`derived_from INTEGER`（retouched 行：同项目原片 `item_id`；original 行：NULL）、`link_method TEXT`（`'explicit'` / `'basename'` / `'exif'` / `'manual'`；original 行：NULL）、`confidence REAL`（0–1；original 行：NULL）、`added_at INTEGER NOT NULL`、`PRIMARY KEY (project_id, item_id)` |

- 索引：`CREATE INDEX IF NOT EXISTS idx_project_items_item ON project_items(item_id)`、`CREATE INDEX IF NOT EXISTS idx_project_items_derived ON project_items(project_id, derived_from)`（PK 已覆盖 `project_id` 前缀）。
- 触发器：`CREATE TRIGGER IF NOT EXISTS trg_items_purge_project_items AFTER DELETE ON items BEGIN DELETE FROM project_items WHERE item_id = OLD.id OR derived_from = OLD.id; END;`（照片被彻底清理 `purge` 时自动清引用；进回收站 `trashed = 1` 不清，恢复后仍在项目里）。
- 无外键约束（SQLite 外键默认关）；关系由 store 事务 + 触发器维护。
- `db.ts` 等量置换保持非空 **777**；`items` 等既有表 / 列语义不动；既有迁移步骤不动。
- 迁移路径：新库 0→11（逐步跑）、旧库 10→11（单步）、重复跑幂等；老库已有 `items` 原样保留、无任何 `project_items` 行 → 全部照片落「未分组」。
- 既有断言（`db.test.ts` / `cull/report.test.ts` 等涉及 `CURRENT_SCHEMA` 处）同步为 11（数量不减）。
- **备份兼容**：schema 11 库备份 → `verify` 通过 → 恢复后 `projects` / `project_items` 数据保留；schema 10 旧备份恢复后升 11 成功（测试断言 ≥1 条）。

### 3.2 数据语义与统计（`store.ts`）

- **范围**：统计与列表一律排除 `items.trashed = 1`（回收站照片不计进度、不出现在项目网格）；`missing = 1` 的照片保留显示（带缺失态）。
- **多项目**：同一张照片可属于多个项目（PK 是 `(project_id, item_id)`）。
- **`ProjectStats`**（单项目实时 SQL 计算）：

  | 字段 | 含义 | 口径 |
  | --- | --- | --- |
  | `originals` | 入围 | 本项目 `role='original'` 且照片未进回收站的张数 |
  | `retouched` | 成片数 | `role='retouched'` 且照片未进回收站的张数 |
  | `retouchedOriginals` | 已修 | 本项目原片中「至少有一张已配对成片」的张数（`role='retouched' AND derived_from IS NOT NULL` 的 `derived_from` 去重，且该原片在本项目原片集合里） |
  | `selected` | 已选 | 本项目原片中 `items.flag = 1`（保留）的张数 |
  | `delivered` | 已交付 | `projects.delivered_at` 非空时 = `selected`，否则 0 |
  | `pendingPairing` | 待配对 | `role='retouched' AND derived_from IS NULL` 且照片未进回收站的张数（4-A 恒 0，4-B 起有值） |

  4-A 只有 `original` 行 → `retouched` / `retouchedOriginals` / `pendingPairing` 为 0；SQL 必须按上表口径实现并用直插的 `retouched` 行单测。

- **进度四步**（项目详情顶部，流程线样式参考 `PickDelivery` 的 `FlowStep`，独立实现在 `features/projects/`）：① 入围 `originals` ② 已修 `retouchedOriginals` ③ 已选 `selected` ④ 已交付 `delivered`。
- **筛选 chips**（项目详情，单选；默认 `original`）：`original`（原片）/ `retouched`（成片）/ `pending`（待修）/ `delivered`（已交付）：
  - 原片 = `role='original'` 未进回收站的照片；
  - 成片 = `role='retouched'` 未进回收站的照片；
  - 待修 = 本项目原片中「没有任何已配对成片」的照片（`NOT EXISTS (SELECT 1 FROM project_items r WHERE r.project_id = ? AND r.role = 'retouched' AND r.derived_from = o.item_id)`）——4-A 下等于全部原片（= 待修清单）；
  - 已交付 = `delivered_at` 非空时列出「已选原片」（`flag = 1` 的原片）；未交付时返回空数组（UI 空态「还没标记交付」）。
- **未分组**：`ungrouped` = `items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)` 的张数（老库升级后 = 全部在库照片；建项目即减少；删项目 / 移出照片后回到未分组）。
- **CRUD 语义**：

  | 操作 | 规则 |
  | --- | --- |
  | `create({ name, client?, note?, itemIds })` | `name.trim()` 非空（≤120 字）；`itemIds` 去重、过滤不存在 / `trashed=1` / 非法的 id；过滤后 **0 张 → 抛错**「至少选择一张照片」；按 `id` 升序写 `role='original'`；`created_at = updated_at = now` |
  | `createFromFolder({ name, client?, note?, dir })` | 校验 `name` 与 `dir`（须为存在的目录）；调现有 `importPaths([dir], onProgress, true, settings)`（与 `import:paths` 同一入口；进度事件沿用 `import:progress`；完成后与 `import:paths` 一致：`invalidateItemTotals()` + `startWatching(info => 广播 library:changed)`——`ipc.ts` 的 `restartWatcher` 不导出，直接组合 `watcher.ts` / `repo.ts` 的导出，**不改 ipc.ts**）；取 `items WHERE dir = (根目录或子目录) AND trashed = 0` 的 id（路径前缀：`dir` 或 `dir + sep` 开头）→ 建项目 + originals；**目录下无照片 → 抛错不建项目**；返回 `{ project, imported: { added, skipped, failed } }`（取自 `ImportResult`） |
  | `update({ id, name?, client?, note? })` | 只改传入字段；`name` 若传须非空；`updated_at = now` |
  | `delete(id)` | 事务删该项目全部 `project_items` + `projects` 行；**不删 `items`、不删文件** |
  | `removePhoto({ projectId, itemId })` | 事务：删该行；若删的是原片（`role='original'`）→ 同事务删本项目 `derived_from = itemId` 的成片行（成片照片仍留图库）；照片本身留图库；返回更新后的 `ProjectSummary` |
  | `setDelivered({ projectId, delivered })` | `true` → `delivered_at = now`（已交付时幂等保留原值）；`false` → `NULL`；`updated_at = now`；返回 `ProjectSummary` |

- 项目名允许重复（不做唯一约束）。
- **`photos({ projectId, chip })`** → `ProjectPhoto[]`：`{ id, name, role, derivedFrom, linkMethod, confidence, flag, rating, missing }`（顺序 `pi.added_at ASC, pi.item_id ASC`；排除 `trashed`）。
- **`list()`** → `{ projects: ProjectSummary[]; ungrouped: number }`；`ProjectSummary = { id, name, client, note, createdAt, updatedAt, deliveredAt, stats: ProjectStats }`；项目排序 `updated_at DESC, id DESC`。
- **`get(id)`** → `ProjectSummary`（不存在抛错）。

### 3.3 IPC / preload / types（快照持平）

通道（`projects/ipc.ts` 的 `registerProjectsIpc()` 内 `ipcMain.handle`）：

| 通道 | 入参 | 返回 |
| --- | --- | --- |
| `projects:list` | — | `{ projects: ProjectSummary[]; ungrouped: number }` |
| `projects:get` | `projectId` | `ProjectSummary` |
| `projects:create` | `ProjectCreateInput` | `ProjectSummary` |
| `projects:createFromFolder` | `ProjectFolderInput` | `{ project: ProjectSummary; imported: { added: number; skipped: number; failed: number } }` |
| `projects:update` | `ProjectUpdateInput` | `ProjectSummary` |
| `projects:delete` | `projectId` | `void` |
| `projects:removePhoto` | `{ projectId: number; itemId: number }` | `ProjectSummary` |
| `projects:photos` | `{ projectId: number; chip: ProjectChip }` | `ProjectPhoto[]` |
| `projects:setDelivered` | `{ projectId: number; delivered: boolean }` | `ProjectSummary` |

- preload 方法：`projectsList` / `projectsGet` / `projectsCreate` / `projectsCreateFromFolder` / `projectsUpdate` / `projectsDelete` / `projectsRemovePhoto` / `projectsPhotos` / `projectsSetDelivered`（`ipcRenderer.invoke`）。
- `shared/types.ts` 新类型：`ProjectLinkMethod = 'explicit' | 'basename' | 'exif' | 'manual'`、`ProjectChip = 'original' | 'retouched' | 'pending' | 'delivered'`、`ProjectStats`、`ProjectSummary`、`ProjectPhoto`、`ProjectCreateInput`、`ProjectFolderInput`、`ProjectUpdateInput`、`ProjectListResult`、`ProjectFolderCreateResult`。
- **行数**：`ipc.ts` 1599 / `preload/index.ts` 366 / `types.ts` 1307 非空行**不增**（等量置换：删旧注释 / 合并短行；交付说明列前后）；`db.ts` 777 持平；`App.tsx` 2431 **0 diff**。
- 新增依赖：无。

### 3.4 交付模式（`DeliverMode.tsx` + `features/projects/`）

- **子页签**：交付模式顶部一条「项目 | 选片单」切换（按钮组；`aria-pressed` 或 `aria-current`；纯灰阶，沿用现有按钮样式）；**默认「项目」**（每次进入交付模式默认项目页签；会话内切换后保持）。
  - 「项目」→ `ProjectList`（列表）/ `ProjectDetail`（详情），两态由 `useProjects` + `DeliverMode` 本地 state 管理（`activeProjectId`）。
  - 「选片单」→ 现有 `PickDelivery` + 现有三个弹层（`PickImportDialog` / `PickExportDialog` / `FinalsExportDialog`）原样保留、回调不变（草稿 / 回传 / 导出 / 删除 / 返回图库全部可用）。
  - 无图库（`!hasLibrary`）：空态「先打开图库」+ 说明「项目和选片单都需要图库」+ 按钮「回到图库」（`onBack`）；**不出现**「项目功能随批次 4 上线」之类旧文案。
- **`ProjectList`**：
  - 顶部：标题「项目」+ 主按钮「新建项目」。
  - 列表（有项目时）：每项显示 项目名、客户（有则显示）、统计行「入围 N · 已修 M · 已选 K · 已交付 J」、已交付徽标（`deliveredAt` 非空）；点击进入详情；`updated_at` 倒序。
  - 空态（没有项目）：文案 + 「新建项目」按钮。
  - **未分组行**：始终显示「未分组 N 张」+ 说明「没有归入项目的照片」；N > 0 时给按钮「去图库看看」（调 `onBack` 切回图库）；N = 0 时只显示「照片都已归入项目」。
  - 刷新：进入页签 / 新建 / 删除 / 返回列表后重新 `projects:list`。
- **`ProjectDetail`**：
  - 头部：返回「项目」（回列表）、项目名、客户（有则显示）、「编辑」按钮（弹出与新建同款的表单：改 项目名 / 客户 / 备注；调 `projects:update`）、「删除」按钮（二次确认弹窗，说明「只删除项目，照片仍保留在图库」；调 `projects:delete` 后回列表）。
  - 进度四步（入围 / 已修 / 已选 / 已交付；数字用 `tabular-nums`）。
  - 筛选 chips：原片 / 成片 / 待修 / 已交付（单选；默认原片）；切换 → `projects:photos`。
  - `ProjectPhotoGrid`：缩略图（`thumbUrl`）+ 文件名；缺失照片带缺失标记；每张可「移出项目」（调 `projects:removePhoto`，toast「已移出项目，照片仍在图库」）；成片行 4-A 暂无（成片 chip 空态）；网格空态按 chip 区分：原片「项目里还没有原片」/ 成片「还没有成片」/ 待修「没有待修的原片」/ 已交付「还没标记交付」。
  - 动作区：「标记已交付」/ 已交付时显示徽标 +「取消已交付」（调 `projects:setDelivered`）。
  - 4-A **不显示**「回填成片」按钮（4-B 加）。
- **`NewProjectDialog`**（复用 `components/ui` 的 `Modal` / `Button` / `Field` / `IconButton` 原语；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc / 取消关闭）：
  - 字段：项目名（必填，≤120）、客户（选填）、备注（选填，≤500）。
  - 来源二选一（页签/单选）：
    1. **「从图库选照片」**：内置照片选择器（搜索框 + 最近照片网格，做法参考 `DraftPhotoPicker`：`listItems({ sort:'added', query }, 0, 120)`，点选切换，显示已选 N 张）→ 确认调 `projects:create` → 成功进入新项目详情；
    2. **「从文件夹导入」**：说明 +「选择文件夹…」按钮（`import:pickFolder` 既有通道）→ 显示所选路径 → 确认调 `projects:createFromFolder`：执行中显示导入进度（订阅 `onImportProgress`）→ 成功进入新项目详情；失败（无照片 / 导入失败）显示错误且不关弹窗。
  - 校验：项目名为空、未选照片 / 未选文件夹时提交按钮禁用。
  - 弹层打开/关闭状态通过 `DeliverMode` 合并进 `onModalChange`（让全局快捷键让位）。
- **i18n 预留**：`features/projects/copy.ts` 导出 `PROJECTS_COPY` 常量对象（页签、按钮、空态、校验/错误文案、确认文案、进度标题、chip 标签、单位、toast 等**全部用户可见字符串**）；`features/projects/*.tsx` 内 **SHALL NOT** 出现裸中文字符串字面量（注释可中文；测试可断言 copy 值）；主进程 IPC 只返回结构化数据/枚举与既有风格报错，不返回展示文案常量。

### 3.5 截图（13 → 14 场景）

- 更新 `06-pick-delivery`（交付模式：默认「项目」页签空态 + 子页签条）与 `10-deliver-empty`（顶栏「交付」切入，同上画面；场景定义注释同步更新）。
- **新增 `14-project-detail`**：确定性 fixture —— 脚本在测试库中建一个项目（如「冬日街拍」/ 客户「林小满」/ 若干原片，其中 3 张 `flag=1`）→ 交付 → 项目页签 → 进入详情 → 截图（进度四步 + chips + 网格）。构造方式由 Trae 在脚本内实现（直插 DB 或走 IPC，须确定性、不依赖网络/用户数据）。
- 其余 11 场景 0 差异；`manifest.json` 更新为 14 场景。

### 3.6 既有文件改动边界

- `DeliverMode.tsx`（非快照）：可改；但 `features/projects/**` 每个非测试文件 ≤350 非空行。
- `PickDelivery.tsx`（快照 601）：只删不加（去徽标 + 改旧空态文案）；改后非空行 ≤601。
- `App.tsx`（快照 2431）、`Sidebar.tsx`、`Toolbar.tsx`、`Gallery.tsx`、`paletteItems.ts`：**0 diff**。

---

## ④ Acceptance Criteria（验收标准 · 13 条）

1. **Schema 11**：`CURRENT_SCHEMA = 11`、`MIGRATION_STEPS` 连续新增 v11（`migrationV11` 在 `src/main/projects/schema.ts`，`IF NOT EXISTS`）；`projects` / `project_items` 两表 + 两索引 + `trg_items_purge_project_items` 存在；新库 / 旧库 10→11 / 重复迁移幂等；老库 `items` 原样、无项目行（未分组 = 全部在库照片）；purge `items` 自动清除 `project_items` 引用（测试）；既有 schema 断言同步 11。
2. **`db.ts` 等量置换**：非空行保持 **777**；`CURRENT_SCHEMA` 同行改数字；其它迁移步骤零变化；`db.ts` 只有预期 diff。
3. **备份兼容**：schema 11 库备份 verify / 恢复后 `projects` / `project_items` 保留；schema 10 旧备份恢复升 11 成功；新增用例 ≥1，既有备份 / 自愈测试不删不跳过。
4. **CRUD 语义**：`create`（去重 / 过滤非法与 trashed / 空名报错 / 0 张报错）、`createFromFolder`（走 `importPaths`、进度 `import:progress`、`invalidateItemTotals` + `startWatching`、无照片抛错不建项目、`imported` 数字取自 `ImportResult`）、`update`、`delete`（不删 items / 文件）、`removePhoto`（原片级联删 `derived_from` 成片行；成片只删行；照片留图库）、`setDelivered`（幂等 / 取消）—— SQLite 单测 ≥8 用例。
5. **统计口径**：六个统计字段按 §3.2 精确（trashed 排除、多项目共享、已交付 = `delivered_at ? selected : 0`、`已修` 去重 `derived_from`、`待配对`）；用直插 `retouched` 行验证「已修 / 成片 / 待配对」与 `pending` chip（≥4 用例）。
6. **未分组**：`projects:list.ungrouped` 随建 / 删项目 / 移出正确变化；trashed 不计；同一照片在两个项目里不算未分组。
7. **IPC / preload / types**：9 通道全通；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 非空行不增（列前后）；`App.tsx` **0 diff**（2431）。
8. **交付模式 UI**：默认「项目」页签；可切「选片单」且 `PickDelivery` 全部能力保留；无图库空态已更新且无「批次 4 上线」旧文案；`PickDelivery` 去掉「项目 · 即将上线」徽标且非空行 ≤601。
9. **项目页**：列表（名称 / 客户 / 统计行 / 已交付徽标 / 空态 / 未分组行）；详情（进度四步数字正确、四 chips 切换与空态、缩略图网格 / 缺失标记 / 移出项目、编辑、删除确认、标记 / 取消已交付）；新建弹窗（两来源、校验、导入进度、错误提示、成功进入详情）；弹层 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc；纯灰阶、L1 动效、`prefers-reduced-motion`。
10. **i18n 预留**：`features/projects/copy.ts` 全量 key；`features/projects/*.tsx` 无裸中文字面量（grep 验证，结果贴交付说明）。
11. **测试与守卫**：新增 ≥15 用例（schema / 备份 / store / `projectView`）；`npm test` 全过、总数只增（基线 68 文件 / 406 用例，报实际）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` 全绿。
12. **截图**：14 场景（06 / 10 更新 + 新增 `14-project-detail`）；逐张归因；`update:screenshots` 后复跑全部 14 场景 0 差异。
13. **边界与交付**：`repo.ts` / `pick*.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `finals.ts` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` 无 diff；`package*.json` 无 diff；新文件 ≤350 非空；一个 commit（「批次 4-A」）；不建 tag、不 push、不归档；交付说明列 commit hash、文件清单、行数前后、IPC 列表、测试数、截图归因、走查记录。

---

## ⑤ 与宪章的对应

- I 边界透明：项目只记引用、不动文件；删除项目/移出照片不删照片；不联网。
- II 用户数据：不删 / 不改用户照片；删项目只删行；回收站照片不进统计但恢复后仍在项目。
- III 迁移：`CURRENT_SCHEMA` 10 → 11 恰 +1；`migrationV11` 幂等；老库向后兼容（已有照片归未分组）；备份兼容测试。
- IV 验证：纯函数 + SQLite 单测（含备份）、截图 14 场景、守卫全绿、真机走查。
- V 本地优先：零新依赖、零联网。
