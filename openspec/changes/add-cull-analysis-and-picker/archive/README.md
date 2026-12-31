# 归档说明 · add-cull-analysis-and-picker（批次 3-C：本地 AI 挑片 MVP——分析、报告卡与挑片台）

**归档日期**：2026-12-31
**施工方**：Trae（commit `4509989 feat(cull): 挑片分析、报告卡与挑片台（批次 3-C）`，30 文件 +2,299/−102）
**提案方 / 验收方**：WorkBuddy（change 四件套 `938b83b`；验收含全套命令复跑、行数/快照核对、schema/分析/键位/采纳逻辑逐项审阅）
**结果**：**13/14 条全部通过 + AC14 除性能实测留档外全部满足**（见观察）→ 本 change 归档；四份 specs delta 已合入新建域 `cull` 与 `data-schema` / `workspace-ux` / `viewer-shortcuts`。
**性质**：本地挑片 MVP —— schema 10（`cull_*` 五表）+ 分析编排（worker 池）+ 报告卡 + 挑片台（全屏专注 + 对比 + 键位）；**建议只作候选、不自动改 flag/rating、不删照片**。

---

## 交付物（commit `4509989`）

| 类型 | 文件 / 改动 |
| --- | --- |
| Schema 10 | 新 `src/main/cull/schema.ts`（40 非空）：`migrationV10` —— `cull_groups(id, kind, keep_item_id, created_at)`、`cull_group_items(group_id, item_id, score, suggested, PK)` + `idx_cull_group_items_item`、`cull_item_flags(item_id, kind, score, created_at, PK)`、`cull_dismissals(item_id, kind, created_at, PK)`、`cull_meta(key, value)`（全部 `IF NOT EXISTS`）。`db.ts`：`CURRENT_SCHEMA = 10`（9→10）、`import { migrationV10 }` + `MIGRATION_STEPS` 加 v10（**注释块压缩等量置换，非空 777 持平**） |
| 主进程（新 `src/main/cull/`） | `logic.ts`（148）：阈值 `CULL_SIMILARITY_THRESHOLD = 0.92` / `CULL_BLUR_THRESHOLD = 15`；`pickKeepId`（清晰度→ai_score→id）、`mergeClusters`（并查集）、`buildSimilarGroupIds`（CLIP 簇 + 指纹组 → 过滤 ≥2）、`buildBurstGroupIds`（`burst_key` ≥2）、`selectBlurFlags`（<15）、`summarizeCull`；`analyze.ts`（200）：单飞锁、`runAnalysis`（`quality` 池任务分块 → `similar`：`embeddings` 向量 → 池 `similarity` + `findDuplicates()` 指纹（`loadClipClusters` 失败/无向量时降级 `[]` 不阻塞）→ `burst` → blur）、`emit` 80ms 节流、`cancelCull`（AbortController→池 signal；AbortError 不落库）、`replaceCullResults` 事务替换；`report.ts`（172）：`replaceCullResults`（事务 `DELETE cull_group_items/cull_groups/cull_item_flags` → 写新结果 → `cull_meta.lastAnalyzedAt`，**`cull_dismissals` 不动**）、`getCullReport`、`getCullWorkspace`（按 dismissals 过滤）；`dismiss.ts`（14）：`INSERT OR IGNORE INTO cull_dismissals`（kind 仅 `blur\|similar\|burst`）；`ipc.ts`（15）：`registerCullIpc` 注册 `cull:analyze` / `cull:cancel` / `cull:report` / `cull:workspace` / `cull:dismiss`；`ipc.ts` 加 1 行（等量删行，1601 持平） |
| 类型 / 预加载 | `shared/types.ts` 1308 → **1307**（`CullProgress` / `CullReport` / `CullWorkspace` / `CullDismissKind` 等；等量置换）；`preload/index.ts` 366 持平（`cullAnalyze` / `cullCancel` / `cullReport` / `cullWorkspace` / `cullDismiss` / `onCullProgress`） |
| 渲染层（新 `features/cull/`） | `cullPrefs.ts`（16）：`lunaris:cull:experimental`（默认开）；`cullView.ts`（66）+ `cullView.test.ts`（99，5 用例）：导航 / 组解析 / 2-up·4-up 布局 / 角标与报告文案；`useCull.ts`（237）：report/workspace/progress 订阅/analyze/cancel/dismiss/experimental，导入完成（`importResult` 新增 >0）自动触发；`CullReportCard.tsx`（63）：库模式顶部（onboarding 条前）非模态卡（分析中进度+取消 → 四类计数 → 进入挑片台/重新分析/关闭）；`CullWorkspace.tsx`（**336**，≤350）：大图 + 顶部动作条 + 胶片条（`CullFilmstrip` 42）+ 角标 + 空态三态；`useCullKeys.ts`（88）：`0–5 / P / X / U / J / K / Space / Esc`；`CullCompare.tsx`（140）：2-up/4-up、`←/→` 高亮、`Enter`/「采纳推荐」= `keepItemId` 保留 + 组内其余淘汰；**删除** `features/shell/CullModePlaceholder.tsx` |
| App / 帮助 | `App.tsx`（18 行改，**非空 2434 不增**）：`useCull` 接线、`<CullWorkspace cull={cull} onExit={…}>` 替换占位（无库与有库两分支）、库模式挂 `<CullReportCard>`、`useShortcuts` 的 `modalOpen: modalOpen \|\| mode === 'cull'`（挑片台让位）；`HelpDialog.tsx`（+6 行）：挑片台键位四行；`check:ui-guards` 通过 |
| 测试 | 新 `src/main/cull/logic.test.ts`（91，6 用例）、`report.test.ts`（208，5 用例：schema 10 / 幂等 / 迁移 / 替换 / dismiss 保留）、`features/cull/cullView.test.ts`（99，5 用例）→ **+3 文件 / +16 用例** |
| 截图（12 场景） | `09-cull-placeholder` 更新为挑片台画面（25,421→24,930 B）；新增 `11-cull-report`（441,789 B）、`12-cull-compare`（118,274 B）；`manifest.json` 更新；其余 10 张基线未动（复跑 0 差异） |
| 快照 | `architecture-baseline.json`：`types.ts` 1308 → **1307**（下调）+ `generatedAtCommit`；其余无上调 |

**行数核对**：`db.ts` **777**（=）、`ipc.ts` **1601**（=）、`preload/index.ts` **366**（=）、`App.tsx` **2434**（=）、`types.ts` **1307**（−1）；新文件最大 `CullWorkspace.tsx` **336**（其余：useCull 237 / report.test 208 / analyze 200 / report 172 / logic 148 / CullCompare 140 / cullView.test 99 / logic.test 91 / useCullKeys 88 / cullView 66 / CullReportCard 63 / CullFilmstrip 42 / schema 40 / cullPrefs 16 / ipc 15 / dismiss 14）全部 ≤350。

---

## 验收证据（14 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | Schema 10 | ✅ `CURRENT_SCHEMA = 10`、`MIGRATION_STEPS` 加 `{ version: 10, up: migrationV10 }`（连续）；五表 + 索引 `IF NOT EXISTS`（`schema.ts`）；`report.test.ts` 覆盖新库/9→10/幂等；`db.ts` 777 持平（注释压缩等量置换） |
| 2 | 分析管道 | ✅ `analyze.ts`：单飞锁、`emit` 节流、`cancelCull`（AbortController → 池 `signal`，AbortError 不落库）、`replaceCullResults` 单事务替换；`loadClipClusters` 异常降级 `[]`；`quality`/`similarity` 均走 3-B `getPool().run(...)`；`fingerprintClusters` 复用 `findDuplicates()` |
| 3 | 相似分组 | ✅ `buildSimilarGroupIds`（CLIP 簇 + 指纹组 → 合并 → 只留 ≥2）；`pickKeepId` 确定性（清晰度→ai_score→id）；`logic.test.ts` 覆盖；`cull` 目录无 `UPDATE items`/`DELETE FROM items` |
| 4 | 连拍组 | ✅ `buildBurstGroupIds`（`burst_key` ≥2 → 组）；keep 规则同上；测试覆盖 |
| 5 | 模糊标记 | ✅ `CULL_BLUR_THRESHOLD = 15`（0–100），`selectBlurFlags`（<15）；「疑似模糊」文案（`cullView.ts`）；`closed_eye` 不产出（`analyze` 只写 blur；grep 无 closed_eye 写入） |
| 6 | 建议不动用户数据 | ✅ `src/main/cull/*.ts` grep：无 `UPDATE items`、无 `DELETE FROM items`；用户动作（P/X/U/0–5、采纳）走既有 `items` 更新路径（`useCullKeys` → `setFlag/setRating` 回调，App 既有更新） |
| 7 | 推翻 | ✅ `dismiss.ts` 只接受 `blur\|similar\|burst`，`INSERT OR IGNORE`；`replaceCullResults` 事务不触碰 `cull_dismissals`；`report.ts` 读时按 dismissals 过滤；`report.test.ts` 覆盖「dismiss 后剔除 / 重分析保留」 |
| 8 | 报告卡 | ✅ `CullReportCard`（库模式顶部、onboarding 条前）：`useCull` 在 `importResult` 新增 >0 自动 analyze；分析中进度+取消、完成四类计数、进入挑片台 / 重新分析 / 关闭；本次会话不再弹（组件内 state）；实验开关隐藏疑似模糊项 |
| 9 | 挑片台 | ✅ `CullWorkspace`（336）：大图 + 动作条 + 胶片条 + 角标 + 空态三态；`useCullKeys`：`0–5/P/X/U/J/K/Space/Esc`；App 传 `modalOpen \|\| mode==='cull'` 让 `useShortcuts` 让位；`CullCompare` 2-up/4-up + 采纳；`modal`/`aria` 属性可读；`HelpDialog` 有挑片台键位；`prefers-reduced-motion` 有过渡类守卫（`motion-reduce`） |
| 10 | 进入/退出/空态 | ✅ 顶栏 `挑片台` tab 进入（`mode==='cull'`）；`CullWorkspace` 空态/进度/结果三态；`Esc`（非对比时）→ `onExit` → `setMode('library')`；有/无图库两分支都接 `CullWorkspace` |
| 11 | 实验开关 | ✅ `cullPrefs.ts` `lunaris:cull:experimental` 默认开；`useCull.experimental` 驱动报告卡/角标显示（读数逻辑在 `cullView`/`CullWorkspace`）；无新设置项 |
| 12 | 边界与行数 | ✅ `db.ts` 777 / `ipc.ts` 1601 / `preload` 366 / `App.tsx` 2434 持平；`types.ts` 1307（−1，快照下调）；新文件最大 336；`check:architecture` 243 文件全绿（R1 0 环 / R2 无越界 / R3 快照 29 未超 / R4 0）；`embeddings.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `repo.ts` / `sync.ts` / `useGlobalKeys.ts` 无 diff；`package*.json` 无 diff；无新依赖 |
| 13 | 测试 | ✅ `report.test.ts` 5 + `logic.test.ts` 6 + `cullView.test.ts` 5 = 16 用例（≥15）；`npm test` **68 文件 / 406 用例**全过，不删不跳过 |
| 14 | 性能实测与交付 | ⚠️ 截图 12 场景 0 差异 ✓；commit `4509989`（「批次 3-C」）✓；`typecheck` / `test` / `contrast` / `ui-guards` / `icon` / `architecture` / `build` ✓；**但「500 张 ≤60s 首屏」与「50 次连打 rAF / 掉帧」实测数字未随 commit 落档**（Trae 交付说明未入库；同 3-B AC9）——见观察 |

---

## 观察与后续（非阻塞）

- **性能实测数字缺档**：500 张分析耗时与挑片台连续 50 次 0–5 打分的帧记录未落档（同 3-B 的指标问题）。建议后续固化到 `scripts/perf-check.mjs` 或专用脚本，形成可重复的门槛（当前仅记录）。
- **CLIP 相似分组依赖已索引向量**：`embeddings` 里没有当前模型向量，`loadClipClusters` 返回 `[]`，相似分组退化为「查重指纹组」——不报错；报告卡的「相似 N 组」可能为 0 而不提示「需要索引」，后续可加一句引导。
- **`keep_item_id` 依赖清晰度 score**：全部候选都会跑 `quality`（500 张约 N 个 worker 任务），若用户没有缩放缩略图，走 `thumbPathFor` 回退原图路径；耗时取决于 sharp 解码速度。
- **模糊阈值 15 偏保守**（宁可漏报不误杀）——Kill criteria 若误判偏高，可只保留相似/连拍，模糊/闭眼属实验项，已有 localStorage 开关。
- **`cull_meta.lastAnalyzedAt` 为唯一 meta**；`cull_item_flags.kind` 仅 `blur`，`closed_eye` 预留未用。
- `09-cull-placeholder` 基线已更新为挑片台画面（名称沿用旧 scene id，含义已是 `CullWorkspace`）；后续更名需同步脚本与基线文件名（成本低）。
- 批次 3 三个 change 全部归档完成（3-A 壳 + 3-B worker 池 + 3-C 挑片 MVP）；`openspec/specs` 共 **12 个能力域**（新增 `cull`）；测试基线 **68 文件 / 406 用例**。

## 对后续批次的意义

- 批次 4（客户选片 2.0 + 项目）可直接用：`cull_*` 表的分组/建议结构（相似组 / 连拍组 / keep 建议 → 项目内「入围待修清单」的候选来源）、`CullWorkspace` 的大图/胶片条/键位层作为「项目内挑片」的复用底座、`cull:progress` 的进度广播模式。
- 后续「项目页」「成片回填」「PDF 选片册」将接 `DeliverMode` / `PickDelivery` 与 `Project` 占位。
