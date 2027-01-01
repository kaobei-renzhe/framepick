# 规格 · projects（项目：容器 / 统计 / 筛选 / 未分组 / 成片回填）

> 当前事实规格（2027-01-01 批次 4-A · `add-projects` 归档时建立；2027-01-01 批次 4-B · `add-retouched-backfill` 归档时扩充成片回填；2027-01-01 批次 4-E · `add-delivery-bundle` 归档时扩充打包交付入口）。
> 核心不变式：**项目只记引用（不移动 / 复制 / 删除照片）；`original` 行（4-A）与 `retouched` 行（4-B 成片回填：匹配 + 人工配对）都只写 `project_items`；删除项目 / 移出照片只删行，照片仍留图库；匹配宁缺毋滥（多候选 / 无候选一律进人工配对页，不静默出错）；打包交付是导出副本（交付口径 / 清单见 `delivery` 域），不移动 / 复制 / 删除项目内照片文件。**

---

## ① 当前事实

### 数据（schema 11；详见 `data-schema` 域）

- `projects(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, client TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, delivered_at INTEGER)`（`delivered_at` NULL = 未交付）。
- `project_items(project_id INTEGER NOT NULL, item_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'original', derived_from INTEGER, link_method TEXT, confidence REAL, added_at INTEGER NOT NULL, PRIMARY KEY (project_id, item_id))`；`role ∈ 'original' | 'retouched'`；`link_method ∈ 'explicit' | 'basename' | 'exif' | 'manual'`（original 为 NULL）；`confidence ∈ [0,1]`（original 为 NULL）；retouched 的 `derived_from` 指向同项目原片 `item_id`（待配对为 NULL）。
- 索引 `idx_project_items_item(item_id)`、`idx_project_items_derived(project_id, derived_from)`；触发器 `trg_items_purge_project_items AFTER DELETE ON items` → `DELETE FROM project_items WHERE item_id = OLD.id OR derived_from = OLD.id`（进回收站不清、恢复后仍在项目；彻底 purge 时清引用）。
- 无外键约束（SQLite 外键默认关）；关系由 store 事务 + 触发器维护。同一照片可属于多个项目。

### 主进程（`src/main/projects/`，每文件 ≤350 非空行）

- `schema.ts`（36 非空）：`migrationV11(db)`（全部 `IF NOT EXISTS`，见上）。
- `store.ts`（**343** 非空）：项目 CRUD / 统计 / 照片查询 / 候选配对：
  - `listProjects()` → `{ projects: ProjectSummary[]; ungrouped: number }`（`updated_at DESC, id DESC`；`ungrouped` = `items WHERE trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)`）；
  - `getProject(projectId)` → `ProjectSummary`（不存在抛「项目不存在」）；`ProjectSummary = { id, name, client, note, createdAt, updatedAt, deliveredAt, stats: ProjectStats }`；
  - `projectPhotos({ projectId, chip })` → `ProjectPhoto[]`（`{ id, name, role, derivedFrom, linkMethod, confidence, flag, rating, missing }`；排除 trashed；顺序 `pi.added_at ASC, pi.item_id ASC`）；
  - `projectStats`（六字段，实时 SQL）：`originals`（入围）= `role='original'` 未进回收站张数；`retouched` = `role='retouched'` 未进回收站张数；`retouchedOriginals`（已修）= 本项目原片中至少有一张已配对成片（`derived_from IS NOT NULL`，去重 `derived_from`，且该原片在项目原片集合）的张数；`selected`（已选）= 本项目原片中 `items.flag = 1` 的张数；`delivered`（已交付）= `delivered_at` 非空时 = `selected`，否则 0；`pendingPairing` = `role='retouched' AND derived_from IS NULL` 未进回收站张数；
  - `createProject({ name, client?, note?, itemIds })`：`name.trim()` 非空 ≤120（否则「请填写项目名」/「项目名不能超过 120 字」）；`itemIds` 去重、过滤非正整数与不存在 / `trashed = 1`；过滤后 0 张抛「至少选择一张照片」；按 `item_id` 升序写 `role='original'`（其余列 NULL）；
  - `createFromFolder({ name, client?, note?, dir }, onProgress?)`：校验目录存在；`importPaths([dir], onProgress, true, getImportOptions())`（进度经 `import:progress`）；`invalidateItemTotals()` + `startWatching(...)` 广播 `library:changed`；按 `resolve` 路径前缀（大小写不敏感，含子目录）或 `items.dir` 匹配目录下的 `items WHERE trashed = 0` → 建项目 + originals；**无照片抛「这个文件夹里没有照片」且不建项目**；返回 `{ project, imported: { added, skipped, failed } }`（取自 `ImportResult`）；
  - `updateProject({ id, name?, client?, note? })`：只改传入字段，刷新 `updated_at`；
  - `deleteProject(id)`：事务删该项目 `project_items` + `projects` 行（不删 `items` / 文件）；
  - `removePhoto({ projectId, itemId })`：事务删该行；若为原片（`role='original'`）同事务删本项目 `derived_from = itemId` 的成片行；照片留图库；返回更新后的 `ProjectSummary`；
  - `setDelivered({ projectId, delivered })`：`true` → `delivered_at = 原值 ?? now`（幂等）；`false` → `NULL`；刷新 `updated_at`；
  - **4-B**：`candidates(projectId, retouchedId)` → `PairCandidate[]`（`{ itemId, name, reason: 'basename' | 'exif' | null, alreadyRetouched }`；`reason` 来自 `candidatesFor` 候选，`alreadyRetouched` = 该原片已有已配对成片数；无候选 `[]`）；`pair(projectId, retouchedId, originalId)`（校验 `retouched` 在本项目且 `original.role = 'original'`；`derived_from = originalId, link_method = 'manual', confidence = 1`；覆盖旧值 = 改配；刷新 `updated_at`；返回 `ProjectSummary`）；`unpair(projectId, retouchedId)`（三列置 NULL 回待配对）；`requireRetouched` 校验。
- **新** `match.ts`（263 非空，纯函数，不依赖 Electron / SQLite）：
  - `normalizeStem(name)`：去目录、去最后一个扩展名、trim、小写；
  - `stripSuffixes(stem)`：循环剥尾（`(?:[ _-])*(?:成片|edit|retouched|final)$` 大小写不敏感 + `[ _-]*[(（]\d+[)）]$`），不剥 `-v2` / `_copy` 等其它内容；剥到空串回退原值；
  - `exifFingerprint` / `exifMatches(a, b)`：`takenAt` 截秒相等（`Date.parse` 归一 `YYYY-MM-DDTHH:mm:ss`）+ `camera` trim 小写非空相等 + `focal` / `aperture` / `shutter` 至少 2 项非空且相等；`parseExif` 兼容对象 / JSON 字符串；
  - `matchRetouched(originals, retouched)` → 逐张 `MatchOutcome`（四档**先到先得**）：① `explicit`（未剥离基名完全相同 → `confidence 1`）② `basename`（容错剥离后相同且两侧未剥离前不完全相同 → `0.85`）③ `exif`（指纹命中 → `0.8`）④ `unmatched`；每档唯一命中 → `linked`，多命中 → `ambiguous`（带 `candidates`，`reason 'basename' | 'exif'`）→ 待配对；**多张成片 → 同一原片允许**（合法多版本）；
  - `summarizeMatches(outcomes, originals)` → `{ linked{explicit,basename,exif}, ambiguous, unmatched, pending, multiPerOriginal（≥2 张成片的原片数）, linkedOriginalIds, originalsWithoutRetouched }`；`candidatesFor(originals, retouched)` 按同规则重算候选 `{ itemId, reason }`。
- **新** `backfill.ts`（185 非空）：`runBackfill({ projectId, paths }, onProgress?)` → `BackfillReport`：
  1. 校验项目存在；`expandPaths`：目录递归收集 `SUPPORTED_EXT`（`shared/formats.ts`）、文件直收、按 `resolve` 小写去重、字典序；0 个抛「没有找到可认领的图片」；
  2. 未入库文件（按 `resolve` 小写比对 `items.path`）交给 `importPaths(files, onProgress, true, getImportOptions())`（进度经 `import:progress`；完成后 `invalidateItemTotals()` + `startWatching` 广播 `library:changed`）；`imported = ImportResult.added`；已入库复用；
  3. 跳过已是本项目 `original`（`skippedOriginal`）与已认领为 `retouched`（`skippedExisting`，**幂等不改写**）；
  4. 取项目原片（未 trashed）与待处理成片（`exif` 经 `parseExif`）→ `matchRetouched`；
  5. **单事务**写 `project_items`：`linked` → `role='retouched', derived_from, link_method, confidence`；其余 → `role='retouched', derived_from/link_method/confidence = NULL`（待配对）；`added_at = now`；有写入时刷新 `projects.updated_at`；
  6. 返回 `{ claimed, imported, skippedOriginal, skippedExisting, linked{explicit,basename,exif}, pending, ambiguous, unmatched, multiPerOriginal, originalsWithoutRetouched }`（`multiPerOriginal` / `originalsWithoutRetouched` 按写入后项目现状统计；`originalsWithoutRetouched = 原片数 − 回填后已有成片的原片数`）。
- `ipc.ts`（**82** 非空）：`registerProjectsIpc()` 注册 13 通道：`projects:list` / `get` / `create` / `createFromFolder`（进度经 `event.sender.send('import:progress')`）/ `update` / `delete` / `removePhoto` / `photos` / `setDelivered`（4-A）+ **4-B**：`projects:backfill`（`event.sender.send('import:progress')` 推进度）、`projects:candidates`、`projects:pair`、`projects:unpair`。`ipc.ts`（**1599** 持平）import + 调用各 1 行（与 self-heal / cull 同入 `registerIpc`）。
- `preload/index.ts`（**366** 持平）：`projectsList` / `projectsGet` / `projectsCreate` / `projectsCreateFromFolder` / `projectsUpdate` / `projectsDelete` / `projectsRemovePhoto` / `projectsPhotos` / `projectsSetDelivered` + **4-B**：`projectsBackfill` / `projectsCandidates` / `projectsPair` / `projectsUnpair`；`shared/types.ts`（**1307** 持平）：`ProjectLinkMethod`、`ProjectChip`、`ProjectStats`、`ProjectSummary`、`ProjectPhoto`、`ProjectCreateInput`、`ProjectFolderInput`、`ProjectUpdateInput`、`ProjectListResult`、`ProjectFolderCreateResult` + **4-B**：`BackfillCounts`、`BackfillReport`、`BackfillInput`、`PairCandidate`、`PairInput`、`UnpairInput` 与 `Api` 对应方法。
- `db.ts`（**777** 持平）：`CURRENT_SCHEMA = 11`、`import { migrationV11 }`、`MIGRATION_STEPS` 追加 v11。

### 筛选 chips（`projects:photos`，单选，默认 `original`）

| chip | 口径 |
| --- | --- |
| `original` 原片 | `role='original'` 未进回收站 |
| `retouched` 成片 | `role='retouched'` 未进回收站 |
| `pending` 待修 | 本项目原片中没有任何已配对成片（`NOT EXISTS (SELECT 1 FROM project_items r WHERE r.project_id = pi.project_id AND r.role='retouched' AND r.derived_from = pi.item_id)`） |
| `delivered` 已交付 | `delivered_at` 非空时 = 已选原片（`flag = 1` 的原片）；未交付返回 `[]` |

### 渲染层（`src/renderer/src/features/projects/`，每文件 ≤350 非空行）

- `copy.ts`（**178** 非空）：`PROJECTS_COPY` 全量文案 key（含 4-B：回填弹窗、配对页、来源徽标 显式 / 基名 / EXIF / 人工 / 待配对、线索文案、摘要模板、角标、错误）。
- `projectView.ts`（**135**，纯函数）：`projectFlowSteps` / `projectChips` / `projectStatsLine` / `projectPhotoEmptyText` / `ungroupedHintText` / `nameError` / `canCreateProject` / `canSubmitEdit` / `importProgressText` / `importPercent` + **4-B**：回填摘要文本、来源徽标、候选线索文案、×N 角标；`projectView.test.ts` **13 用例**。
- `useProjects.ts`（**177**）：`list` / `get` / `create` / `createFromFolder`（订阅 `onImportProgress`）/ `update` / `delete` / `removePhoto` / `photos(chip)` / `setDelivered` + **4-B**：`backfill` / `candidates` / `pair` / `unpair` 状态与刷新；错误走 `onNotify`。
- `usePairing.ts`（206）：配对页状态（待配对列表、当前成片、候选、已配对列表）、`pair` / `unpair` / 跳过 / 自动下一张、关闭后刷新。
- `ProjectList.tsx`（131）：标题「项目」+ 共 N 个项目 + 「新建项目」；项目行（名称、客户、统计行「入围 N · 已修 M · 已选 K · 已交付 J」、已交付徽标，`[data-project-id]`）；空态「还没有项目」+ 「新建第一个项目」；未分组行（`未分组 N 张` + 说明 + N>0 时「去图库看看」→ `onBack`；N=0 显示「照片都已归入项目」）。
- `ProjectDetail.tsx`（**343**）：返回「项目」、名称、客户、动作「回填成片」（无原片禁用 + 提示「先往项目里加原片」）/「标记已交付 / 取消已交付」/「编辑」/「删除」（二次确认，只删项目不删照片）；进度四步；四 chips；待配对提示条「N 张成片待配对」+「去配对」；`ProjectPhotoGrid`；各 chip 空态；回填弹窗 / 配对页 / 编辑 / 删除确认的打开状态经 `onDialogChange` 接入 4-A 的 `projectDialogOpen`。
- `ProjectDialogs.tsx`（160）：`ProjectEditDialog`（名称 / 客户 / 备注）与删除确认弹窗；复用 `components/ui` 的 `Modal` / `Button` / `Field`。
- `NewProjectDialog.tsx`（333）：名称（必填 ≤120）/ 客户 / 备注（≤500）；来源二选一——「从图库选照片」（搜索 + 点选多选）→ `projects:create`；「从文件夹导入」（`window.api.pickFolder()` → `projects:createFromFolder` + 进度）→ 成功进入新项目详情。
- `ProjectPhotoGrid.tsx`（**111**）：缩略图 + 文件名 + 缺失标记 + 移出项目按钮 + **4-B**：成片来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）、原片「成片 ×N」角标（≥2 张成片）、待配对成片卡「去配对」。
- `RetouchedBackfillDialog.tsx`（168，**4-B**）：步骤 1 认领（`pickFolder` + 拖入区域：`getPathForFile(file)` 取路径且 `preventDefault` + `stopPropagation`（native + synthetic）阻止 App 全局拖入导入）→ 步骤 2 执行（`onImportProgress` 进度 / 匹配中）→ 步骤 3 摘要（`BackfillReport`：「认领 N 张成片：显式 a · 基名 b · EXIF c」「待配对 p 张（歧义 x · 无候选 y）」「原片还缺成片 m 张」「同一原片多张成片 k 处」+「去配对（p）」/「完成」）；空结果 / 失败提示；重复回填显示跳过数；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc。
- `PairingPage.tsx`（230，**4-B**，全屏弹层）+ `PairingCandidates.tsx`（121）+ `PairingPairedList.tsx`（165）：顶栏「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 | 已配对」+ 关闭；待配对视图 = 左列待配对成片列表 + 成片大图 + 线索行（同名 / EXIF 与 1 张原片一致 / 没有匹配线索）+ 候选原片网格（候选为空 → 全部原片 + 搜索；候选带「已有 N 张成片」角标）；点选原片 = `pair`（manual）并自动下一张；「跳过」；完成态；已配对视图 = 成片 ↔ 原片 + 方式徽标 + 改配 / 取消配对；空态「没有待配对的成片」。
- 交付模式（`features/shell/DeliverMode.tsx`，199 非空，4-B **0 diff**）：子页签「**项目**（默认）| 选片单」（`data-deliver-tab="projects" | "sessions"`、`aria-pressed`、`role="group"`）；「项目」→ `ProjectList` ⇄ `ProjectDetail`；「选片单」→ 既有 `PickDelivery` + 三弹层原样；无图库空态「先打开图库」；`projectDialogOpen` 合并进 `modalOpen` → `onModalChange`。
- `PickDelivery.tsx`（**600** 非空，≤601）：去「项目 · 即将上线」徽标；空态改「还没有选片单」+ 新说明；外层 `relative flex h-full min-h-0`。
- **4-E**：`ProjectHeaderActions.tsx`（**69** 非空，新）承载头部动作区（提示 → 回填成片 → **打包交付** → 标记 / 取消已交付 → 编辑 → 删除；「打包交付」`data-project-action="bundle"`、`stats.retouched === 0` 禁用 + `title`「先回填成片」）；`ProjectDetail.tsx`（343 → **315** 非空）用 `<ProjectHeaderActions … />`、新增 `bundleOpen` 并入 `onModalOpenChange`、挂载 `features/delivery/ProjectDeliverDialog.tsx`（`props: project / retouched / onClose / onDelivered`，`onDelivered` = `refreshDetail()`）；`copy.ts` 178 → **180**（`bundleAction: '打包交付'`、`bundleNeedsRetouched: '先回填成片'`）；打包成功默认 `setDelivered({ delivered: true })`（`delivered_at = 原值 ?? now`，幂等），`stats.delivered` 口径不变（`delivered_at` 非空时 = `selected`）；`projects/{store,match,backfill,schema,ipc}.ts` 0 diff；`useProjects.ts` / `DeliverMode.tsx` 0 diff。
- `App.tsx`（**2431**）：**0 diff**。

### 截图（17 场景）

- `06-pick-delivery`、`10-deliver-empty`（默认项目页签空态 + 子页签条 + 未分组 24 张，4-A）。
- `14-project-detail`（4-A 新增；**4-B 更新**：回填后 入围 6 · 已修 4 · 已选 3 · 已交付 0；成片 chip 6 张 + 来源徽标 显式 / 基名 / EXIF / 人工 / 待配对 / 基名；提示条「1 张成片待配对」+ 去配对；**4-E 更新**：头部新增「打包交付」按钮：回填成片 / 打包交付 / 标记已交付 / 编辑 / 删除）。
- `15-pairing`（**4-B 新增**：待配对 1 / 6、候选原片带「已有 2 张成片」角标、线索行「与原片同名（2 张候选）」+ 跳过）。
- `17-delivery-bundle`（**4-E 新增**：16 场景 fixture 后 2 张成片置 `flag = 1` → 项目详情 → 点「打包交付」→ 对话框初始态：默认选中「客户要的成片 · 2 张」/「全部成片 · 3 张」）。
- `manifest.json` 17 场景；`13-pick-export-pdf.png` 带日期文案（见 `changes/add-projects/archive/README.md` 观察）。

### 硬约束

1. 项目只记引用：SHALL NOT 移动 / 复制 / 重命名 / 删除任何照片文件；`deleteProject` 不删 `items`；`removePhoto` 不删照片；照片被 purge 时引用由触发器清理；打包交付只读项目照片并导出副本（见 `delivery` 域）。
2. `project_items` 表结构固定（8 列，无新列 / 新迁移）；`original` 行只由 4-A 路径写；`retouched` 行只由 `runBackfill`（`explicit / basename / exif`，pending 三列 NULL）与 `pair`（`manual` / 1.0）写；`unpair` 回 NULL；不写其它 `link_method` 值。
3. 匹配宁缺毋滥：多候选（ambiguous）与无候选（unmatched）SHALL NOT 自动 link，一律落待配对进人工配对页；多张成片 → 同一原片允许（一对多可见）；EXIF 指纹缺 `takenAt` 或缺 `camera` 或曝光相同不足 2 项 → 不命中。
4. 回填幂等：重复认领同一路径 → `imported = 0`、`skippedExisting` 计入、无重复行、已有配对被改写 = 0；成片未入库走既有 `importPaths`（不改 `importer.ts`，含 `invalidateItemTotals` + `startWatching` 广播 `library:changed`）；空结果抛「没有找到可认领的图片」。
5. `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `pick.ts` 527 非空行不增；新文件 ≤350（`store.ts` 343 已逼近上限，后续扩展先拆；`ProjectDetail.tsx` ≤343 现 315）；`--snapshot` 不上升（4-E 仅下调 `FinalsExportDialog` 470 → 440）。
6. 统计与列表排除 `items.trashed = 1`；`missing = 1` 保留显示；同一照片可属于多个项目；未分组 = `trashed = 0 AND id NOT IN (SELECT item_id FROM project_items)`。
7. 文案 key 化：`features/projects/*.tsx` 无裸中文字面量（全部来自 `PROJECTS_COPY`）；主进程只返回结构化数据与既有风格报错。
8. 不改 `repo.ts` / `pick*.ts` / `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `cull/**` / `pickbook` 相关 / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` / `DeliverMode.tsx`（4-B 起）/ `useProjects.ts`（4-E 起）/ `projects/{store,match,backfill,schema,ipc}.ts`（4-E 起）；不新增设置项；不引新依赖；成片入库后不隐藏于图库。
9. 弹层统一 `components/ui` 原语（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）；纯灰阶；L1 动效；`prefers-reduced-motion`。
10. 不做视觉指纹兜底（第二版）；不做「补修队列」独立查看页（4-D 留白顺延）；选片册生成（4-C）、回传解析（4-D）、项目打包交付（4-E）均已落地，口径分别见 `pickbook`、`pick-reply`、`delivery` 域。

---

## ② 判定 / 验收

- [x] Schema 11：`CURRENT_SCHEMA = 11`、`MIGRATION_STEPS` 连续 v11；`projects` / `project_items` + 两索引 + `trg_items_purge_project_items`；新库 / 旧库 10→11 / 重复幂等；旧 `items` 保留且无项目行；purge 触发器清引用 —— `schema.test.ts` 4 用例（2027-01-01 批次 4-A）。
- [x] 备份兼容：schema 11 备份 verify / restore 保留项目数据；schema 10 旧备份升 11 —— `backup.test.ts` 2 用例（2027-01-01）。
- [x] CRUD / 统计 / chips / 未分组 / 级联 / `createFromFolder` 报错 —— `store.test.ts` 14 用例（含直插 `retouched` 行验证已修 · 成片 · 待配对与 `pending` chip）（2027-01-01）。
- [x] 4-A：IPC 9 通道 + preload 9 方法 + types；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `db.ts` 777 / `App.tsx` 2431（0 diff）持平；`PickDelivery` 600；子页签「项目（默认）| 选片单」、`PickDelivery` 能力保留、无图库空态、弹层并入 `onModalChange`、新 tsx 无裸中文（2027-01-01）。
- [x] 4-A：项目列表 / 详情 / 编辑 / 删除确认 / 新建弹窗（两来源）/ 进度四步 / 四 chips / 移出 toast —— 基线 `14-project-detail.png` 人工复核 + `projectView.test.ts`（2027-01-01）。
- [x] **4-B 匹配纯函数**：`match.test.ts` 16 用例（normalizeStem / stripSuffixes（5 类容错 + 全角括号 + 组合 + 大小写 + 不误剥 + 剥空回退）/ exifMatches 三条件 / 四档 / 多候选 ambiguous / 一对多 / summarizeMatches / candidatesFor）（2027-01-01）。
- [x] **4-B 30 个典型命名样本 ≥90%**：正例 27/27 自动匹配（同基名 6 + 容错 12 + EXIF 改名 9），反例 3/3 进待配对且不误配；整体 27/30 = 90% —— `match.test.ts:243-345`（2027-01-01）。
- [x] **4-B 回填执行**：`backfill.ts` + `backfill.test.ts` 9 用例（路径展开 / 未入库 `importPaths` / 跳过 original 与已认领幂等 / 空结果抛错 / 多成片同一原片 / 多候选；`BackfillReport` 全字段）（2027-01-01）。
- [x] **4-B 候选与配对**：`candidates` / `pair` / `unpair` + `pairing.test.ts` 9 用例（reason / alreadyRetouched / 空候选 / 校验 / manual 1.0 / 改配覆盖 / unpair 回待配对 / 统计联动）（2027-01-01）。
- [x] **4-B 界面**：`RetouchedBackfillDialog`（`pickFolder` + 拖入 `stopPropagation` → 进度 → 摘要 + 去配对）/ `PairingPage`（待配对 1 / 6 + 「已有 2 张成片」角标 + 线索行 + 跳过 + 已配对改配 / 取消配对）/ `ProjectDetail`「回填成片」+ 待配对提示条 / `ProjectPhotoGrid` 来源徽标 + ×N —— 基线 `15-pairing.png` 与更新后的 `14-project-detail.png` 人工复核（2027-01-01）。
- [x] **4-B IPC / 边界**：4 新通道（`projects/ipc.ts`，`ipc.ts` 0 diff）；`preload` 366 / `types.ts` 1307 持平；`App.tsx` / `db.ts` / `PickDelivery` / `DeliverMode` 0 diff；`package*.json` 无 diff；新文件 ≤350（2027-01-01）。
- [x] 截图 15 场景：`15-pairing` 新增 + `14-project-detail` 更新；复跑 **15 场景通过**（14 / 15 零差异；`13-pick-export-pdf` 380 px / 0.0279% 属既有日期问题）（2027-01-01）。
- [x] 守卫与回归：`typecheck` / `test` **79 文件 / 511 用例** / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（271 文件、快照 29）/ `build` 全过（2027-01-01）。
- [x] **4-E 打包交付入口**：`ProjectHeaderActions.tsx`（69 非空）承载原头部动作块 + 「打包交付」（`data-project-action="bundle"`、`retouched === 0` 禁用 + `title`「先回填成片」）；`ProjectDetail.tsx` 343 → **315** 非空、`bundleOpen` 并入 `onModalOpenChange`、挂载 `ProjectDeliverDialog`（`onDelivered` → `refreshDetail()`）；`copy.ts` 178 → 180；`DeliverMode.tsx` / `useProjects.ts` / `projects/{store,match,backfill,schema,ipc}.ts` 0 diff；`CURRENT_SCHEMA = 12`；`bundle.test.ts` 9 用例覆盖已交付联动 / 幂等 / `markDelivered:false`（2027-01-01）。
- [x] **4-E 视觉回归**：`14-project-detail` 更新（头部新增「打包交付」按钮）+ 新增 `17-delivery-bundle`（默认选中「客户要的成片 · 2 张」/「全部成片 · 3 张」）；复跑 **17 场景通过**（新基线 0 差异；`13-pick-export-pdf` 394 px / 0.0289% 属既有日期问题），`manifest.json` 更新（2027-01-01）。
- [ ] **未做 / 留白**：视觉指纹兜底（第二版）；选片单挂到项目；「补修队列」独立查看页；命令面板「搜项目」；`13-pick-export-pdf` 日期确定性小修；`store.ts` 343/350 逼近上限（后续扩展先拆分）。
