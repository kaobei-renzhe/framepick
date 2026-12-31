# 施工单 · add-retouched-backfill（批次 4-B：成片回填——认领、匹配与人工配对）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/projects/spec.md`（4-A 归档后）、本 change `proposal.md`（§② 硬边界、§③ 口径）与 2 份 specs delta（`projects` / `workspace-ux`）。
> 基线：HEAD = **4-A 归档后的 commit**（开工前确认 4-A 已归档、`openspec/specs/projects/spec.md` 存在、工作区干净）。
> 原则：**宁缺毋滥**——多候选 / 无候选一律进人工配对页，不静默出错；快照（`ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2434 / `db.ts` 777）非空行不增；新文件每个 ≤350 非空。
> 不做：视觉指纹兜底（第二版）、PDF 选片册、回传解析、交付打包、新依赖、新 schema。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 4-A 已归档；记录 `ipc.ts` 1601、`preload` 366、`types.ts` 1307、`App.tsx` 2434、`db.ts` 777 非空；复核 `src/main/projects/` 现有导出（`store.ts` / `ipc.ts` 的 `registerProjectsIpc` / `photos` / 统计口径）；核对 `importPaths` 签名、`SUPPORTED_EXT`（`shared/formats.ts`）、`items.exif` 字段（`ExifData`：`camera` / `focal` / `aperture` / `shutter` / `takenAt`）、`window.api.pickFolder` / `getPathForFile` / `onImportProgress`、App 的全局 `drop` 处理器（`App.tsx:613` 附近，确认拖入区域要 `stopPropagation` 阻止它同时触发）。不改代码；记录写入交付说明。

## ① 匹配纯函数与主进程

- [ ] **T2 · `src/main/projects/match.ts`（纯函数）**：按 proposal §3.1–§3.3 实现 `normalizeStem` / `stripSuffixes` / `exifFingerprint` / `exifMatches` / `matchRetouched` / `summarizeMatches` / `candidatesFor`；不依赖 Electron / SQLite（输入纯数据）。完成条件：可被 vitest 直接导入。
- [ ] **T3 · `src/main/projects/match.test.ts`**：≥12 用例（精确基名、5 类容错后缀、全角括号、组合后缀、大小写、不误剥、剥空回退、EXIF 命中/缺字段/多候选、一对多、汇总统计、候选）；**30 样本匹配率测试**（按 proposal §④.2：正例 27 全中、反例 3 全进待配对）；用例名含比例输出。
- [ ] **T4 · `src/main/projects/backfill.ts`**：`runBackfill({ projectId, paths })` 按 proposal §3.4：展开路径（目录递归 / 文件直收 / 去重）、空结果抛错、未入库 `importPaths` 入库（`import:progress` + `invalidateItemTotals` + `startWatching` 广播 `library:changed`）、跳过 original / 已认领、`matchRetouched`、单事务写 `retouched` 行、返回 `BackfillReport`（字段齐全、幂等）。
- [ ] **T5 · `src/main/projects/store.ts` 扩展**：`candidates(projectId, retouchedId)`、`pair(projectId, retouchedId, originalId)`、`unpair(projectId, retouchedId)`（校验与事务见 proposal §3.4）。
- [ ] **T6 · `src/main/projects/ipc.ts` 扩展 + `preload` + `types.ts`**：在 `registerProjectsIpc()` 内追加 `projects:backfill`、`projects:candidates`、`projects:pair`、`projects:unpair`；`preload/index.ts` 加 `projectsBackfill` / `projectsCandidates` / `projectsPair` / `projectsUnpair`（保持 366）；`shared/types.ts` 加 `BackfillReport` / `BackfillCounts` / `BackfillInput` / `PairCandidate` / `PairInput` / `UnpairInput`（保持 1307）。`ipc.ts` **0 diff**（已注册过 `registerProjectsIpc`）。完成条件：前后行数写进交付说明。

## ② 渲染层（`features/projects/`）

- [ ] **T7 · `copy.ts` + `projectView.ts` 扩展 + `useProjects.ts` 扩展**：新增 key（回填弹窗文案、配对页文案、来源徽标、线索文案、摘要模板、角标、错误提示）；`projectView.ts`：回填摘要文本、来源徽标（`explicit`→显式 / `basename`→基名 / `exif`→EXIF / `manual`→人工 / null→待配对）、候选线索文案、一对多角标文案；`useProjects`：`backfill` / `candidates` / `pair` / `unpair` 状态与刷新；测试（≥4 用例）。
- [ ] **T8 · `RetouchedBackfillDialog.tsx`**：按 proposal §3.6 三步骤（认领：`pickFolder` + 拖入区域 `getPathForFile` + `stopPropagation`；执行：`onImportProgress` 进度 / 匹配中；摘要：数字取自 `BackfillReport` + 「去配对（p）」/「完成」）；空结果 / 失败提示；重复回填显示跳过数；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc；成功后刷新项目详情。
- [ ] **T9 · `PairingPage.tsx`**：按 proposal §3.5：顶栏（标题 / 进度 / 页签「待配对 | 已配对」/ 关闭）；待配对视图（左列成片列表 / 成片大图 / 线索行 / 候选原片网格 + 已配对原片角标「已有 N 张成片」/ 候选为空时全部原片 + 搜索）；点选 = `pair` 并自动下一张；跳过；完成态；已配对视图（列表 + 方式徽标 + 改配 / 取消配对）；空态；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc。
- [ ] **T10 · 项目详情 / 网格联动**：`ProjectDetail` 加「回填成片」按钮（无原片禁用 + 提示）；成片 chip 有待配对时显示提示条「N 张成片待配对」+ 「去配对」；`ProjectPhotoGrid`：成片来源徽标、原片「成片 ×N」角标；弹层状态并入 `DeliverMode` 的 `onModalChange`（仅在 4-A 未提供通用回调时做接线级改动，否则 `DeliverMode.tsx` 0 diff）。

## ③ 测试、截图与回归

- [ ] **T11 · SQLite 测试**：`backfill` / `pair` / `unpair` / `candidates`（≥6 + ≥4 用例）与统计联动（≥3 用例）——覆盖 proposal §④.3–§④.5 的场景（新文件入库匹配、混合命名、幂等重跑、已是原片跳过、空结果抛错、多成片同一原片、多候选）；`npm test` 全过、总数只增、不删不跳过。
- [ ] **T12 · 截图（14 场景）**：`check-screenshots.mjs` 新增 `14-pairing`、更新 `13-project-detail`（回填后）；fixture 构造写进脚本（确定性）；逐张归因 → `update:screenshots` → 复跑 14 场景 0 差异。
- [ ] **T13 · 全套回归 + 守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots` / `build` 全过；快照核对（`ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2434 / `db.ts` 777 列前后）；禁改文件无 diff；`package*.json` 无 diff；新 `.tsx` 无裸中文字面量（grep 结果贴交付说明）。
- [ ] **T14 · 真机走查 + 交付**：走查按 proposal §④.14（建项目 → 5 类命名 + 改名保留 EXIF + 无 EXIF 成片 → 回填（选文件夹 + 拖入各一次）→ 摘要 → 配对页（点选 / 跳过 / 改配 / 取消配对）→ 进度「已修」/ 成片 / 待修 chips / 来源徽标 / ×N → 重跑幂等 → 移出原片级联）；交付说明：commit hash、文件、行数前后、测试数、30 样本匹配率、截图归因、走查记录；一个 commit（「批次 4-B」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不做视觉指纹兜底 / PDF 选片册 / 回传 / 交付打包；不新增 schema 迁移、不改 `db.ts`；不改 `project_items` 表结构。
- 不改 `importer.ts`（只调 `importPaths`）/ `repo.ts` / `pick*.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `ipc.ts` / `App.tsx` / `PickDelivery.tsx`；`DeliverMode.tsx` 仅允许弹层 `onModalChange` 接线级改动。
- 不移动 / 复制 / 重命名 / 删除成片或原片文件；`unpair` / 移出只删行 / 改字段；成片入库走既有导入管线（不另建入库逻辑）。
- 不隐藏图库里的成片；不新增设置项；不引新依赖；不动 `theme-token`；不引蓝色；动效仅 L1。
- 快照文件非空行不增（`ipc.ts` 1601 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2434 / `db.ts` 777）；新文件每个 ≤350 非空行；新文案全部 `features/projects/copy.ts`。
- 不建 `v*` tag、不 push、不归档。
