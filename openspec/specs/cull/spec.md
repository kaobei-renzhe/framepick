# 规格 · cull（本地挑片：分析 / 报告 / 挑片台）

> 当前事实规格（2026-12-31 批次 3-C · `add-cull-analysis-and-picker` 归档时建立）。
> 核心不变式：**建议只作候选——不自动改 `flag`/`rating`、不删除任何照片；可一键推翻（dismiss）；重分析不清除推翻记录。**

---

## ① 当前事实

### 模块（`src/main/cull/`，每文件 ≤350 非空行）

- `schema.ts`（40 非空）：`migrationV10(db)` —— `cull_groups` / `cull_group_items`（+ `idx_cull_group_items_item`）/ `cull_item_flags` / `cull_dismissals` / `cull_meta`，全部 `IF NOT EXISTS`（见 `data-schema` 域）。
- `logic.ts`（148 非空，纯函数）：阈值常量 `CULL_SIMILARITY_THRESHOLD = 0.92`、`CULL_BLUR_THRESHOLD = 15`（保守：宁可漏报不误杀）；`pickKeepId`（清晰度 score 最高 → 有 `ai_score` 者高（-1 视为无）→ 较小 id，确定性）；`mergeClusters`（并查集，确定性升序簇）；`buildSimilarGroupIds`（CLIP 簇 + 指纹组 → 并集 → 只留 ≥2 成员）；`buildBurstGroupIds`（`burst_key` 同 key ≥2）；`selectBlurFlags`（score < 15）；`summarizeCull`（报告汇总）。
- `analyze.ts`（200 非空）：`analyzeCull({ force? })` 单飞锁（运行中再次调用返回 `{ started: false }` 类语义）；候选 = `items WHERE trashed = 0 AND error IS NULL ORDER BY id`；
  - 阶段 `quality`：分块调 `getPool().run<SharpnessResult>('quality', { path, maxEdge })`（chunk = `max(16, pool.size*4)`；`signal` 取消；`emit` 节流 80ms + 阶段切换/最后一项即时发）；
  - 阶段 `similar`：`loadClipClusters` —— 读 `embeddings`（当前 `activeModel().tag`）→ `getPool().run<SimilarityCluster[]>('similarity', { items, threshold: 0.92 }, { signal })`；异常/无向量时**降级 `[]`**（不阻塞）；`fingerprintClusters()` = `findDuplicates()` 的组（复用查重指纹，不改其实现）；
  - 阶段 `burst`：`buildBurstGroupIds`；
  - 落库：`replaceCullResults`（`report.ts`）在**一个事务**内 `DELETE cull_group_items/cull_groups/cull_item_flags` → 写新结果 → `cull_meta('lastAnalyzedAt')`；**`cull_dismissals` 不动**；取消（`AbortError`）不落库，保留上次结果；
  - `cancelCull()`：abort 池任务并停机；进度事件 `cull:progress` 广播所有窗口（`{ phase: 'quality' | 'similar' | 'burst' | 'done', done, total }`）。
  - 分析 SHALL NOT `UPDATE items` / 改 `flag`/`rating`/`ai_score` / 删任何行（grep 核对：`src/main/cull/` 无 `UPDATE items`、无 `DELETE FROM items`）。
- `report.ts`（172 非空）：`replaceCullResults`、`getCullReport()`（读 `cull_meta.lastAnalyzedAt` + 按 `cull_dismissals` 过滤后的汇总 → `CullReport`）、`getCullWorkspace()`（`items`（id/name/rating/flag/suggestions）+ `groups`（id/kind/keepItemId/memberIds），被 dismiss 的建议整体剔除）；无结果时 `analyzedAt: null` + 全 0。
- `dismiss.ts`（14 非空）：`dismissCull({ itemId, kind })`（kind ∈ `'blur' | 'similar' | 'burst'`）→ `INSERT OR IGNORE INTO cull_dismissals`（幂等）；重分析不清除。
- `ipc.ts`（15 非空）：`registerCullIpc()` 注册 `cull:analyze` / `cull:cancel` / `cull:report` / `cull:workspace` / `cull:dismiss`；`ipc.ts` 加 1 行注册（同文件等量删行，非空 1601 持平）；`preload/index.ts`（366 持平）暴露 `cullAnalyze` / `cullCancel` / `cullReport` / `cullWorkspace` / `cullDismiss` / `onCullProgress`；`shared/types.ts`（1308 → **1307**）增 `CullProgress` / `CullReport` / `CullWorkspace` / `CullDismissKind` 等。**闭眼（`closed_eye`）不产出**：`cull_item_flags.kind` 仅写 `blur`，报告/工作台/挑片台不出现闭眼类别。
- 报告/工作台计数：`suggestedKeeps` = 所有组 `keepItemId` 去重计数；`similar.items` = 相似组成员去重数；dismiss 后报告与工作台同步剔除。

### 渲染层（`src/renderer/src/features/cull/`，每文件 ≤350 非空行）

- `cullPrefs.ts`（16 非空）：实验标记开关 `localStorage['lunaris:cull:experimental']`（默认开，`'0'` 关闭；不新增设置项）。
- `cullView.ts`（66 非空，纯函数）：导航（下一张/上一张/边界）、当前组解析、对比分组（同组 ≤4 → 2-up / 4-up）、建议角标文案（`建议保留` / `相似组 · 共 N 张` / `连拍组 · 共 N 张` / `疑似模糊`）、报告文案。
- `useCull.ts`（237 非空）：`cullReport` / `cullWorkspace` 读取、订阅 `onCullProgress`、`analyze({ force })` / `cancel` / `dismiss(itemId, kind)` / 实验开关状态；导入完成（新增 >0）时自动 `analyze`（App 通过 `useImport` 的 `importResult` 传入）。
- `CullReportCard.tsx`（63 非空）：库模式顶部非模态卡（`CullReportCard cull={cull} onEnterCull={() => setMode('cull')}`，位于主区域顶部、onboarding 条之前）——分析中「正在分析… done/total」+ 取消；完成后「这 N 张里：相似 A 组 / 建议保留 B 张 / 疑似模糊 C 张 / 连拍 D 组」（实验开关关闭时隐藏疑似模糊项）+「进入挑片台」+「重新分析」+ 关闭（×，本次会话不再自动弹；`cullPrefs` 控制）。
- `CullWorkspace.tsx`（**336 非空**，≤350）+ `CullFilmstrip.tsx`（42）+ `CullCompare.tsx`（140）+ `useCullKeys.ts`（88）：挑片台，接管 `mode === 'cull'`（3-A 的 `CullModePlaceholder.tsx` 已删除；App 在无图库与有图库两个分支都渲染 `<CullWorkspace cull={cull} onExit={…} />`）：
  - 全屏专注（无侧栏、无 inspector）；中心大图 + 顶部精简动作条（保留 / 淘汰 / 清除标记 / 星级 0–5 / 对比 / 退出）+ 底部胶片条（横向缩略图、当前高亮、点击跳转）+ AI 建议角标（按 `cullView` 文案；实验关闭时不显示疑似模糊）；工具条按需浮出（边缘带 + 退隐；键盘聚焦常显）；`prefers-reduced-motion` 无过渡；纯灰阶。
  - 键位（`useCullKeys`，仅挑片台生效；App 传 `modalOpen: modalOpen || mode === 'cull'` 使 `useShortcuts` 让位）：`0–5` 星级；`P` 保留（flag 1）/ `X` 淘汰（-1）/ `U` 清除（0）；`J` 下一张 / `K` 上一张；`Space` 单张 ⇄ 对比（当前照片属 ≥2 成员组时）；`Esc`（对比中退对比；否则退出挑片台回图库）。写入走既有 `flag` / `rating` 更新路径（乐观更新；失败回滚 + 提示）。
  - 对比视图（`CullCompare`）：同组 ≤4 张并排（2 → 2-up，3–4 → 4-up）；高亮可选（←/→），**「采纳推荐」/ Enter = `keepItemId` 保留 + 同组其余淘汰**；`Space` / `Esc` 回单张。
  - 进入状态：无 items → 空态 +「开始分析」；分析中 → 进度；有结果 → 定位到第一张有建议的照片（无建议则第一张）。
- `HelpDialog.tsx`（+6 行）：快捷键说明新增挑片台键位（`挑片台 0–5 / P·X·U / J·K / Space·Esc`），`check:ui-guards` 通过。
- 行数：`App.tsx` 2434（不增）、`ipc.ts` 1601（持平）、`preload` 366（持平）、`db.ts` 777（持平）、`types.ts` 1307（−1，快照下调）；新文件最大 336（`CullWorkspace`）≤350。

### 截图场景（`scripts/check-screenshots.mjs`，12 场景）

- `09-cull-placeholder` 更新为挑片台画面；新增 `11-cull-report`（报告卡）、`12-cull-compare`（对比视图）；其余 10 张 0 差异；`manifest.json` 更新为 12 场景。

---

## ② 硬约束

1. **建议只作候选**：分析 SHALL NOT 修改 `items.flag` / `items.rating` / `ai_score`、SHALL NOT 删除任何照片、不写 XMP、不联网；用户动作（P/X/U/0–5、采纳）走既有 `flag`/`rating` 写入路径。
2. **推翻不丢**：`cull_dismissals` 独立于结果表；重分析 SHALL NOT 清除；`cull:report` / `cull:workspace` 的输出 SHALL 剔除被 dismiss 的项。
3. **落库原子**：新结果在一个事务内替换旧结果；取消/失败不破坏旧结果（首次失败则无结果）。
4. **闭眼不产出**：无可靠本地模型前 `closed_eye` 只预留、不写结果、不出现在 UI 文案/计数里。
5. **阈值常量**：相似 0.92、模糊 15（0–100 归一化）——保守优先；不做设置项；改动需给出误判/漏报理由并更新测试。
6. 分析任务 SHALL 经 3-B 池（`quality` / `similarity`）执行；worker 不写库；`loadClipClusters` 异常/无向量时降级 `[]` 不阻塞。
7. 快照文件（`db.ts` / `ipc.ts` / `preload` / `types.ts` / `App.tsx`）非空行不增；新文件 ≤350 非空行；`embeddings.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `repo.ts` / `sync.ts` / `useGlobalKeys.ts` 不改。
8. 不新增设置项 / 设置键；实验开关只存 `localStorage['lunaris:cull:experimental']`（默认开）。
9. 挑片台键位（`0–5 / P / X / U / J / K / Space / Esc`）仅挑片台生效，`useShortcuts` 通过 `modalOpen || mode === 'cull'` 让位；`mod+1/2/3`、`mod+K` 仍可用（`mod+1` 可退出到图库）。
10. `CURRENT_SCHEMA = 10`（`cull_*` 五表 + 索引）；不动既有表结构 / 列语义。

---

## ③ 判定 / 验收

- [x] `CURRENT_SCHEMA = 10`、`MIGRATION_STEPS` 连续加 v10（`migrationV10` 在 `src/main/cull/schema.ts`，`IF NOT EXISTS`）；新库 / 旧库 9→10 / 重复迁移幂等；`cull_groups` / `cull_group_items`(+idx) / `cull_item_flags` / `cull_dismissals` / `cull_meta` 存在；`db.ts` 非空 777 持平（等量置换）—— `report.test.ts` 覆盖（`CURRENT_SCHEMA`、旧库升级、幂等）。
- [x] 分析：`analyzeCull` 单飞、阶段进度（`cull:progress`）、取消（`AbortError` 不落库）、事务替换与 dismissals 保留；quality 经池 `quality` 任务、similar 经池 `similarity` 任务 + `findDuplicates` 指纹兜底；无 CLIP 降级不阻塞 —— `logic.test.ts`（6 用例）+ `report.test.ts`（5 用例）覆盖；`src/main/cull` 无 `UPDATE items` / `DELETE FROM items`。
- [x] 连拍组（`burst_key` ≥2）、相似组（≥2、`keepItemId` 确定性规则）、模糊阈值（<15）由 `logic.ts` 纯函数 + 测试覆盖；`closed_eye` 不产出。
- [x] 报告 / 工作台：`getCullReport` 计数含 `suggestedKeeps` / `similar.{groups,items}` / `burst.groups` / `blur.count`；`getCullWorkspace` items/groups；dismiss 后两者同步剔除；重分析后仍剔除（测试覆盖）。
- [x] `cull:dismiss` 幂等写入 `cull_dismissals`（kind 只接受 `blur|similar|burst`，非法报错）。
- [x] 渲染层：`CullReportCard`（进度 / 四类计数 / 进入挑片台 / 重新分析 / 关闭 / 实验开关隐藏疑似模糊）；`CullWorkspace`（大图 + 动作条 + 胶片条 + 角标；`useCullKeys` 键位；`CullCompare` 2-up/4-up 采纳 = 留一淘余）；空态/进度/有结果三态；`App.tsx` 以 `modalOpen: modalOpen || mode === 'cull'` 让位图库键；`CullModePlaceholder.tsx` 已删除。
- [x] 文案：无「已删除」类结论；无「已识别闭眼」类文案；无旧品牌名；`HelpDialog` 挑片台键位与 `check:ui-guards` 通过。
- [x] 边界与行数：`db.ts` 777 / `ipc.ts` 1601 / `preload` 366 / `App.tsx` 2434 持平，`types.ts` 1307（−1，快照下调）；新文件最大 336 ≤350；`check:architecture` 243 文件全绿（R1 0 环 / R2 无越界 / R3 快照 29 未超 / R4 0）；`embeddings.ts` 等其它快照无 diff；`package*.json` 无 diff；无新依赖。
- [x] 测试：新增 `report.test.ts` 5 + `logic.test.ts` 6 + `cullView.test.ts` 5 = **16 用例**（≥15）；`npm test` **68 文件 / 406 用例**全过，不删不跳过。
- [x] 视觉回归：`09-cull-placeholder` 更新为挑片台画面 + 新增 `11-cull-report` / `12-cull-compare`；其余 10 场景 0 差异；复跑 **12 场景 0 差异**；`manifest.json` 更新。
- [x] 全套回归：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots`（12 场景）/ `build` 全绿（2026-12-31 批次 3-C）。
- [ ] **性能实测留档（待补）**：500 张 ≤60s 首屏与挑片台连续 50 次 0–5 打分的实测数据未随 commit 落档（Trae 交付说明未入库）；如需要可另测并补记（非阻塞）。
