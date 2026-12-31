# 施工单 · add-projects（批次 4-A：项目一级实体 + schema 11 + 未分组）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 3 份 specs delta（`projects` 新域 / `data-schema` / `workspace-ux`）。
> 基线：HEAD = **`5f9366d`**（spike 归档后；工作区干净）。
> 原则：**只写 `original` 行，不写 `retouched` 行**（4-B 负责匹配与配对）；快照文件（`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `PickDelivery` ≤601 / `App.tsx` 2431 **0 diff**）非空行不增；新文件每个 ≤350 非空。
> 不做：成片回填 / 匹配 / 配对页（4-B）；选片册；回传；设置项新增；新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD = 4-C 归档后 commit（`b4dd8c3` 之上）、工作区干净（4-C 已落地：`ipc.ts` 1599 / `App.tsx` 2431 / 截图 13 场景含 `13-pick-export-pdf`）；记录：`db.ts` 777、`ipc.ts` 1599、`preload/index.ts` 366、`types.ts` 1307、`App.tsx` 2431、`PickDelivery.tsx` 601 非空行；核对 `DeliverMode.tsx` 现有 props 与内部弹层状态（`modalOpen` 合并给 `onModalChange`）；核对 `components/ui` 现有 `Modal` / `Button` / `Field` / `IconButton` 接口与 `useModalFocus`；核对 `importPaths` 签名、`import:pickFolder` / `import:progress` 通道、`invalidateItemTotals`（repo）与 `startWatching`（watcher）导出；核对现有 `listItems` 分页参数。不改代码；记录写入交付说明。

## ① Schema 11 与主进程

- [ ] **T2 · `src/main/projects/schema.ts` + `db.ts`**：`migrationV11(db)` 建 `projects` / `project_items` 两表 + `idx_project_items_item` + `idx_project_items_derived` + 触发器 `trg_items_purge_project_items`（字段见 proposal §3.1，全部 `IF NOT EXISTS`）；`db.ts`：`CURRENT_SCHEMA = 11`（同行改数字）、`import { migrationV11 } from './projects/schema'`（+1 行）、`MIGRATION_STEPS` 追加 v11（+1 行）——**删旧注释/合并短行等量置换，非空行必须保持 777**。同步既有 schema 断言为 11（`db.test.ts` / `cull/report.test.ts` 等）。完成条件：新库 / 旧库 10→11 / 重复迁移幂等；`items` 数据不变；`CURRENT_SCHEMA === 11`。
- [ ] **T3 · `src/main/projects/store.ts`**：按 proposal §3.2 实现：
  - 查询：`listProjects()` → `{ projects, ungrouped }`（`updated_at DESC, id DESC`）、`getProject(id)`、`projectPhotos({ projectId, chip })`（chip：original / retouched / pending / delivered，排序 `pi.added_at ASC, pi.item_id ASC`，排除 trashed）、`projectStats(projectId)`（6 字段，口径见 §3.2）。
  - 写：`createProject({ name, client?, note?, itemIds })`、`createFromFolder({ name, client?, note?, dir })`（`importPaths([dir], onProgress, true, settings)` + `invalidateItemTotals()` + `startWatching(info => BrowserWindow.getAllWindows() 广播 'library:changed')`）、`updateProject`、`deleteProject`（只删 project + project_items 行）、`removePhoto({ projectId, itemId })`（原片 → 同事务删 `derived_from = itemId` 成片行）、`setDelivered({ projectId, delivered })`。
  - 校验：name trim 非空 ≤120；create 过滤不存在 / trashed id 后 0 张抛错；createFromFolder 目录不存在 / 无照片抛错不建项目；项目不存在抛错。
  - 全部写操作事务化；只写 `role='original'` 行（`derived_from` / `link_method` / `confidence` 写 NULL）。
- [ ] **T4 · `src/main/projects/ipc.ts` + `ipc.ts` / `preload` / `types.ts`**：
  - `registerProjectsIpc()` 注册 9 通道（proposal §3.3 表）；`ipc.ts` 加 import + 调用各 1 行（同文件等量删行保持 1599）。
  - `preload/index.ts` 加 9 个方法（保持 366）；`shared/types.ts` 加类型（保持 1307）。
  - 完成条件：前后非空行数写进交付说明。
- [ ] **T5 · 备份兼容**：新增测试（或在既有备份测试里加断言）：schema 11 库 `backup` → `verify` → `restore` 后 `projects` / `project_items` 保留；schema 10 旧库备份恢复升 11 成功。完成条件：测试通过、既有用例不删不跳过。

## ② 渲染层：交付模式 + 项目视图（`features/projects/`）

- [ ] **T6 · `copy.ts` + `projectView.ts` + `useProjects.ts`**：
  - `copy.ts`：`PROJECTS_COPY`（页签、按钮、标题、空态、校验/错误、确认、进度标题、chip 标签、统计行模板、toast、未分组行文案等全部用户可见字符串；**全部 key 化**）。
  - `projectView.ts`（纯函数）：进度四步（输入 stats → `[{ key, label, value }]`）、chips 定义与文案、统计行文本、未分组行文案、进度/空态判定（如无原片时按钮禁用）；`projectView.test.ts`。
  - `useProjects.ts`：`list` / `get` / `create` / `createFromFolder`（订阅 `onImportProgress` 进度）/ `update` / `delete` / `removePhoto` / `photos(chip)` / `setDelivered` 的调用与状态刷新；错误提示走 `onNotify`。
- [ ] **T7 · `ProjectList.tsx` + `ProjectDetail.tsx` + `ProjectPhotoGrid.tsx`**：按 proposal §3.4 实现（列表、未分组行、详情头部/进度四步/chips/网格/移出/编辑/删除确认/标记取消已交付/各 chip 空态）；`ProjectPhotoGrid`：缩略图（`thumbUrl`）+ 文件名 + 缺失标记 + 「移出项目」；空态与 loading 态；纯灰阶、L1 动效、`prefers-reduced-motion`；弹层 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc。
- [ ] **T8 · `NewProjectDialog.tsx`**：字段（名称/客户/备注）+ 来源二选一（「从图库选照片」内置选择器：`listItems({ sort:'added', query }, 0, 120)` 搜索/点选，参考 `DraftPhotoPicker`；「从文件夹导入」：`import:pickFolder` → 显示路径 → `projects:createFromFolder` + 导入进度）→ 成功进入新项目详情；校验与错误提示；关闭恢复焦点。
- [ ] **T9 · `DeliverMode.tsx` + `PickDelivery.tsx` 接线**：
  - 交付模式顶部子页签「项目 | 选片单」（默认项目）；项目页签内 `ProjectList` ⇄ `ProjectDetail`；选片单页签保留 `PickDelivery` + 三个弹层原样；无图库空态改为「先打开图库」版（删旧「批次 4 上线」文案）。
  - 子组件弹层打开状态合并进 `DeliverMode` 的 `modalOpen` → `onModalChange`。
  - `PickDelivery.tsx`：去掉「项目 · 即将上线」徽标 + 旧空态文案（只减不增，≤601）。
  - 完成条件：`App.tsx` **0 diff**；`features/projects/**` 每文件 ≤350 非空。

## ③ 测试、截图与回归

- [ ] **T10 · 单测**：schema 11（迁移幂等 / 旧库 / purge 触发器）；store（CRUD / 统计六字段含直插 retouched 行 / chips / removePhoto 级联 / trashed 排除 / 未分组 / setDelivered / createFromFolder 无照片报错）；备份兼容；`projectView` —— 合计 **≥15 新用例**；`npm test` 全过、总数只增、不删不跳过。
- [ ] **T11 · 截图（14 场景）**：`check-screenshots.mjs` 更新 `06-pick-delivery`、`10-deliver-empty` 定义 + 新增 `14-project-detail`（项目详情：进度四步 + chips + 网格；fixture 构造确定性写入交付说明）；`npm run build` → `check:screenshots` → 逐张归因（只有 06 / 10 / 14 变）→ `update:screenshots` → 复跑 14 场景 0 差异。
- [ ] **T12 · 全套回归 + 守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots` / `build` 全过；核对快照（`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` ≤601，列前后）；`--snapshot` 只降不升；禁改文件（见 §边界）无 diff；`package*.json` 无 diff；新 `.tsx` 无裸中文字面量（grep 结果贴交付说明）。
- [ ] **T13 · 真机走查 + 交付**：走查：交付模式默认项目页签（空态）→ 新建项目（从图库选照片）→ 详情（进度：入围 N / 已修 0 / 已选 k / 已交付 0；chips 原片 N / 成片 0 / 待修 N / 已交付 0）→ 移出一张 → 标记已交付（进度已交付 = 已选；已交付 chip 列出已选原片）→ 取消已交付 → 编辑 → 删除项目（照片仍在图库）→ 再建项目（从文件夹导入）→ 看进度事件与结果 → 切「选片单」页签旧功能可用 → 未分组数字正确 → 老库（schema 10 备份/旧库文件）打开升级正常。交付说明：commit hash、文件、行数前后、IPC 列表、测试数、截图归因、走查记录；一个 change 一个 commit（「批次 4-A」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- **不写 `retouched` 行**、不做匹配/配对/回填（4-B）；不接 `pick_sessions` 到项目。
- **不改 `App.tsx`**（0 diff）；不改 `repo.ts` / `pick.ts` / `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `cull/**` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `features/palette/**`。
- 不删除 / 移动 / 复制照片文件；删除项目、移出照片只删行；`deleteProject` 不删 `items`；`removePhoto` 不删照片。
- 不新增设置项 / 设置键；不引新依赖（`package*.json` 无 diff）；不动 `theme-token`；不引蓝色；动效仅 L1。
- 快照文件非空行不增（`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` ≤601）；新文件每个 ≤350 非空行。
- 新 UI 文案全部走 `features/projects/copy.ts`；组件内无裸中文字面量。
- 不建 `v*` tag、不 push、不归档。
