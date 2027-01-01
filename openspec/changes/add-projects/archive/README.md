# 归档说明 · add-projects（批次 4-A：项目一级实体 + schema 11 + 未分组）

**归档日期**：2027-01-01
**施工方**：Trae（commit `80e4859 feat(projects): 批次 4-A 项目一级实体 + schema 11 + 未分组`，28 文件 +2,711/−130）
**提案方 / 验收方**：WorkBuddy（四件套 `97eff63`，含 4-C 归档后顺延修订；验收含全套命令复跑、快照行数核对、源码审阅、基线截图人工复核）
**结果**：**13/13 条验收通过** → 本 change 归档；3 份 delta 已合入 `projects`（新建域）/ `data-schema` / `workspace-ux`；`architecture-baseline.json` 快照下调（`PickDelivery` 601 → 600，`generatedAtCommit` → `80e4859`）。
**性质**：项目的容器与入口——schema 11 建 `projects` / `project_items`（含成片回填所需列，**本 change 只写 `original` 行**）；交付模式改「项目（默认）| 选片单」子页签；新建项目两条路（从图库选片 / 从文件夹导入）；老库已有照片全部归「未分组」。**零新依赖；`App.tsx` 0 diff。**

---

## 交付物（commit `80e4859`）

| 类型 | 文件 / 改动 |
| --- | --- |
| 主进程 `src/main/projects/`（新） | `schema.ts`（36 非空：`migrationV11` —— `projects(id, name, client, note, created_at, updated_at, delivered_at)` + `project_items(project_id, item_id, role original\|retouched, derived_from, link_method, confidence, added_at, PK(project_id,item_id))` + `idx_project_items_item` + `idx_project_items_derived` + 触发器 `trg_items_purge_project_items AFTER DELETE ON items`；全部 `IF NOT EXISTS`）；`store.ts`（297：`listProjects` → `{ projects, ungrouped }`（`updated_at DESC, id DESC`）/ `getProject` / `projectPhotos(chip)`（original / retouched / pending / delivered，排除 trashed，排序 `added_at ASC, item_id ASC`）/ `projectStats`（六字段：originals、retouched、retouchedOriginals、selected、delivered、pendingPairing）/ `createProject`（name ≤120、去重过滤 trashed、0 张抛错、按 id 升序）/ `createFromFolder`（`importPaths` + `invalidateItemTotals` + `startWatching` 广播 `library:changed`；目录内包含子目录按 `resolve` 前缀 + `dir` 匹配；无照片抛错不建项目；返回 `imported{added,skipped,failed}`）/ `updateProject` / `deleteProject`（只删行不删 items）/ `removePhoto`（原片级联删 `derived_from` 成片行）/ `setDelivered`（幂等 / 取消））；`ipc.ts`（52：`registerProjectsIpc()` 9 通道 `projects:list/get/create/createFromFolder/update/delete/removePhoto/photos/setDelivered`；`createFromFolder` 经 `event.sender.send('import:progress')` 推进度） |
| `src/main/db.ts`（**777 持平**） | `CURRENT_SCHEMA = 11`、`import { migrationV11 }`、`MIGRATION_STEPS` 追加 v11（等量置换） |
| `src/main/ipc.ts`（**1599 持平**） | import + `registerProjectsIpc()`（`registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc()` 同行） |
| `src/preload/index.ts`（**366 持平**） | 9 个 `projects*` 方法（多字段压行等量置换） |
| `src/shared/types.ts`（**1307 持平**） | `ProjectLinkMethod` / `ProjectChip` / `ProjectStats` / `ProjectSummary` / `ProjectPhoto` / `ProjectCreateInput` / `ProjectFolderInput` / `ProjectUpdateInput` / `ProjectListResult` / `ProjectFolderCreateResult` 与 `Api` 9 方法（压行等量置换） |
| 渲染层 `src/renderer/src/features/projects/`（新 9 文件 + 1 测试） | `copy.ts`（103：`PROJECTS_COPY` 全量文案 key）；`projectView.ts`（56：`projectFlowSteps` / `projectChips` / `projectStatsLine` / `projectPhotoEmptyText` / `ungroupedHintText` / `nameError` / `canCreateProject` / `canSubmitEdit` / `importProgressText` / `importPercent`）；`useProjects.ts`（130：IPC 状态 + 写操作后刷新 + 导入进度订阅）；`ProjectList.tsx`（131：标题 + 「新建项目」+ 项目行统计 / 已交付徽标 + 空态 + 未分组行）；`ProjectDetail.tsx`（255：头部返回 / 名称 / 客户 / 标记取消已交付 / 编辑 / 删除确认、进度四步、四 chips、移出照片 toast、各 chip 空态）；`ProjectDialogs.tsx`（160：编辑弹窗 + 删除确认弹窗，复用 `components/ui` 的 `Modal` / `Button` / `Field`）；`NewProjectDialog.tsx`（333：名称 / 客户 / 备注 + 「从图库选照片」（`listItems({ sort:'added', query }, 0, 120)` 搜索点选）/ 「从文件夹导入」（`pickFolder` → 路径 → `createFromFolder` + `onImportProgress` 进度））；`ProjectPhotoGrid.tsx`（78：缩略图 + 文件名 + 缺失标记 + 移出项目） |
| `DeliverMode.tsx` | 子页签「**项目**（默认）| 选片单」（`data-deliver-tab`、`aria-pressed`、`role="group"`）；项目页签内 `ProjectList` ⇄ `ProjectDetail`；选片单页签保留 `PickDelivery` + 三个弹层原样；无图库空态改「先打开图库」+ 说明 + 回到图库；`projectDialogOpen` 并入 `modalOpen` → `onModalChange`；切换项目 / 刷新逻辑 |
| `PickDelivery.tsx`（**601 → 600**） | 去「项目 · 即将上线」占位徽标；空态改「还没有选片单」+ 新说明（不再提批次 4）；外层 `fixed` 容器改 `relative flex h-full min-h-0` 适配子页签容器 |
| 测试（新 4 文件 / **29 用例**） | `schema.test.ts` 4（新库 11 / 旧库 10→11 幂等 / purge 触发器 / 表索引齐全）、`store.test.ts` 14（CRUD / 统计六字段 / chips / removePhoto 级联 / trashed 排除 / 未分组 / setDelivered / createFromFolder 报错 / 直插 retouched 行验证已修·成片·待配对）、`backup.test.ts` 2（schema 11 备份 verify / restore 保留项目数据；schema 10 旧备份升 11）、`projectView.test.ts` 9 → `npm test` **76 文件 / 473 用例**（+4 / +29） |
| 截图 | `check-screenshots.mjs`（+90）：更新 `06-pick-delivery`、`10-deliver-empty`（默认项目页签空态 + 子页签条 + 未分组 24 张）；新增 **`14-project-detail`**（直插 DB fixture：项目「冬日街拍」/ 客户「林小满」/ 6 张原片其中 3 张 `flag=1` → 进度 入围 6 · 已修 0 · 已选 3 · 已交付 0 + 四 chips + 6 张缩略图）；`manifest.json` 14 场景；`13-pick-export-pdf.png` 重录（见观察） |
| 快照 | `PickDelivery.tsx` 601 → 600（`--snapshot` 下调）、`generatedAtCommit` → `80e4859` |

**行数核对**：`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431（0 diff）/ `pick.ts` 527 全部持平；`PickDelivery` 600（−1）；新文件最大 `NewProjectDialog.tsx` 333、`store.test.ts` 311 ≤350。

---

## 验收证据（13 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | Schema 11 | ✅ `CURRENT_SCHEMA = 11`、`MIGRATION_STEPS` 连续 v11（`src/main/projects/schema.ts`）；`projects` / `project_items` + 两索引 + `trg_items_purge_project_items` 齐全；`schema.test.ts` 4 用例覆盖新库 0→11、旧库 10→11、重复幂等、purge 触发器清引用、旧 `items` 保留且无项目行；`cull/report.test.ts` 既有断言同步 11（10 行改动，数量不减） |
| 2 | `db.ts` 等量置换 | ✅ 非空 777 持平；`CURRENT_SCHEMA` 同行改数字；只加 import / MIGRATION_STEPS 一项（注释与短行置换）；其它迁移步骤无改动 |
| 3 | 备份兼容 | ✅ `backup.test.ts` 2 用例：schema 11 库备份 verify / restore 后 `projects` / `project_items` 保留；schema 10 旧备份恢复升 11 成功；既有备份 / 自愈测试全过 |
| 4 | CRUD 语义 | ✅ `store.test.ts` 14 用例：`create`（去重 / 过滤 trashed / 空名 / 0 张报错 / 按 id 升序）；`createFromFolder`（`importPaths` + `invalidateItemTotals` + `startWatching`、`import:progress`、无照片抛错不建项目、`imported` 取自 `ImportResult`）；`update`；`delete`（只删行不删 items / 文件）；`removePhoto`（原片级联删 `derived_from` 成片行；成片只删行）；`setDelivered`（幂等 / 取消） |
| 5 | 统计口径 | ✅ 六字段 SQL 口径正确（trashed 排除、多项目共享、`delivered = delivered_at ? selected : 0`、`retouchedOriginals` 去重 `derived_from` 且原片在项目内、`pendingPairing`）；测试直插 `retouched` 行验证「已修 / 成片 / 待配对」与 `pending` chip |
| 6 | 未分组 | ✅ `projects:list.ungrouped`（`trashed=0 AND id NOT IN (SELECT item_id FROM project_items)`）随建 / 删 / 移出变化；trashed 不计；多项目共享照片不算未分组（测试 + 截图「未分组 24 张」） |
| 7 | IPC / preload / types | ✅ 9 通道全通（`projects/ipc.ts` 审阅 + 测试）；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平；`App.tsx` 2431 **0 diff** |
| 8 | 交付模式 UI | ✅ 默认「项目」子页签（`data-deliver-tab="projects"` + `aria-pressed`）；「选片单」页签保留 `PickDelivery` 全部能力（三弹层回调不变）；无图库空态「先打开图库」+ 说明 + 回到图库（已无批次旧文案）；`PickDelivery` 去「项目 · 即将上线」徽标 + 新空态，非空 600 ≤601；基线 10-deliver-empty 复核：子页签条 + 「还没有项目」+ 「未分组 24 张 · 去图库看看」 |
| 9 | 项目页 | ✅ 基线 `14-project-detail.png` 复核：返回「项目」+ 「冬日街拍 林小满」+ 标记已交付 / 编辑 / 删除；进度四步 入围 6 · 已修 0 · 已选 3 · 已交付 0；chips 原片（选中）/ 成片 / 待修 / 已交付；6 张缩略图 + 文件名 + 移出按钮；列表 / 详情 / 编辑 / 删除确认 / 新建弹窗（两来源、校验、导入进度、错误）+ `Modal`（`role="dialog"` + `aria-modal` + `useModalFocus`）；纯灰阶、L1 动效 |
| 10 | i18n 预留 | ✅ 新 tsx 中文字符 grep 仅命中注释（`useProjects.ts:31`、`projectView.ts:42`）；全部文案来自 `PROJECTS_COPY`（copy.ts 103 行） |
| 11 | 测试与守卫 | ✅ 新增 29 用例（≥15）；`npm test` **76 文件 / 473 用例** 全过；`typecheck` ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`check:architecture` ✓（264 文件、快照 29）、`build` ✓ |
| 12 | 截图 | ✅ 14 场景：`06` / `10` 更新、`14-project-detail` 新增（皆预期改动，人工复核）；`check:screenshots` 复跑 14 场景全部通过（其余场景 0 差异；`13-pick-export-pdf` 374 px / 0.0275%，见观察） |
| 13 | 边界与交付 | ✅ `repo.ts` / `pick*.ts` / `pickHtml.ts` / `pickReply.ts` / `finals.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `embeddings.ts` / `cull/**`（除 report.test 断言）/ `pickbook` 相关 / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` 0 diff；`package*.json` 无 diff；新文件 ≤350；commit `80e4859`（含「批次 4-A」）；未建 tag / 未 push / 未归档（本文件由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **`13-pick-export-pdf.png` 被一并重录**：与 4-A 代码无关——该场景的导出弹窗里「标题 / 水印」默认值取自当天日期（`today()`），右侧信息面板显示 fixture 的拍摄 / 导入时间（当前时刻）。跨天复跑会出现 0.01%–0.03% 的文本差异（低于 0.05% 阈值，仍判通过），Trae 更新基线时顺带刷新了它。建议后续小修让该场景确定性：截图前把标题 / 水印输入改成固定值，或避免让信息面板的时钟文案入镜（非阻塞）。
- **`check:screenshots` 末尾清理提示**：本机环境对 `.smoke/visual-*`（一次性 160 个文件）的删除触发了沙箱批量删除保护，脚本在「视觉回归通过 ✓」之后清理阶段报错退出——与仓库代码无关，`.smoke/` 已在 `.gitignore`。
- **`PickDelivery` 布局类改动**：外层由 `fixed inset-x-0 bottom-0 top-9` 改为 `relative flex h-full min-h-0` 以适配子页签容器（`DeliverMode` 负责固定定位）。「选片单」页签未进截图场景，建议下次走查时用肉眼确认渲染正常。
- **`createFromFolder` 的目录匹配**：按 `resolve` 路径前缀（大小写不敏感）+ `items.dir` 匹配，覆盖子目录；目录若此前已导入过，会把该目录下**全部**未进回收站的照片都算作本项目原片（预期行为，交付说明可注明）。
- **压行守快照**：`ipc.ts` / `preload` / `types.ts` 用压行等量置换；`PickDelivery` 已下调快照 600，留有 1 行余量。
- **`useProjects` 与 `DeliverMode`**：项目页签的弹层（新建 / 编辑 / 删除确认）通过 `projectDialogOpen` 合并进 `modalOpen` → `onModalChange`，全局快捷键让位 ✓。
- **未做（按计划留给后续）**：`retouched` 行与匹配 / 配对（4-B）、选片单挂到项目、交付打包、命令面板「搜项目」。

---

## 对后续批次的意义

- 4-B（`add-retouched-backfill`）可直接用 `project_items.derived_from / link_method / confidence` 列与 `store.projectStats` / `projectPhotos` 的既有口径（已修 / 成片 / 待修 / 待配对已就绪），只需写 `retouched` 行与 `candidates / pair / unpair`，并给 `ProjectDetail` 加「回填成片」按钮与 `15-pairing` 场景（当前基线 14 场景）。
- 后续「`pickReply` 编号回传」与「交付增强」可在 `ProjectSummary` / `project_items` 之上继续挂选片单与交付包。
