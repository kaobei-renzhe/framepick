# Change 提案 · add-cull-analysis-and-picker（批次 3-C：本地 AI 挑片 MVP——分析、报告卡与挑片台）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 3 第 2、3、4 条 + Kill criteria；《拾帧_产品路线图_v0.1.md》Phase 1「主钩子 A 本地 AI 挑片」；《拾帧_吸引力判断一页纸》§三 A。
> 批次 3 三个 change：3-A `add-mode-shell-and-command-palette` → 3-B `add-utility-process-pool` → **3-C 本篇**。
> 基线：`feat/pc-local` @ 3-B 归档后的 HEAD。
> 定位：**本地挑片 MVP**——导入后自动分析（相似分组 / 连拍最佳张 / 疑似模糊），汇总报告卡 → 挑片台（全屏专注：保留 / 淘汰 / 评级 / 对比 / AI 建议角标，键位 `0–5 / P / X / U / J / K / Space / Esc`）。**建议只作候选：不自动删、不自动改用户判断、可一键推翻**。

---

## ① Why（为什么改）

- 主心智「把上千张原片，挑成值得交付的几百张」目前没有任何实现：导入完只是把照片堆进库，没有「哪些该留、哪些重复、哪张是连拍最佳」的汇总，也没有专注挑片的界面。
- 底座已齐：查重指纹（`findDuplicates`）、CLIP 向量（`embeddings`，3-B 已进 worker 池）、连拍分组（`items.burst_key` / `burst_cover`）、星级 / 旗标（`rating` / `flag`）、灯箱渲染与图库筛选；缺的是「分析 → 汇总 → 专注决策」这条链。
- 失败代价可控：只给「建议 / 候选」，一键推翻，不自动删；模糊等实验性标记可关（Kill criteria）。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **Schema 10**（`src/main/cull/schema.ts` 新文件 + `src/main/db.ts`） | `CURRENT_SCHEMA = 9 → 10`；`migrationV10`（幂等 `IF NOT EXISTS`）建表：`cull_groups(id, kind 'similar'|'burst', keep_item_id, created_at)`、`cull_group_items(group_id, item_id, score, suggested, PRIMARY KEY(group_id,item_id))` + `idx_cull_group_items_item`、`cull_item_flags(item_id, kind, score, created_at, PRIMARY KEY(item_id,kind))`（kind: `blur`，预留 `closed_eye`）、`cull_dismissals(item_id, kind, created_at, PRIMARY KEY(item_id,kind))`、`cull_meta(key PRIMARY KEY, value)`。`db.ts`（快照 777）**非空行不增**：migration 本体放新文件，`db.ts` 只加 import 与 `MIGRATION_STEPS` 一项（`CURRENT_SCHEMA` 同 1 行改数字），以删旧注释等量置换 |
| **新增** `src/main/cull/`（每文件 ≤350 非空行） | `schema.ts`（DDL + `migrationV10`）、`analyze.ts`（分析编排：取 `trashed=0` 的 items → 调 3-B worker 池的 `quality` / `embed` / `similarity` 任务 → 事务替换结果表；进度 / 取消 / 重入保护）、`report.ts`（`cull:report` 摘要 + `cull:workspace` 数据）、`dismiss.ts`（推翻记录读写）、`ipc.ts`（`registerCullIpc()`） |
| **新增 IPC**（`cull/ipc.ts` 注册；`ipc.ts` 只加 1 行 `registerCullIpc()` 等量置换；preload / types 各加方法，**均等量置换非空行不增**） | `cull:analyze`（`{ force?: boolean }` → `{ started: boolean }`，已在跑则复用）、`cull:cancel`、`cull:report`、`cull:workspace`、`cull:dismiss`；事件 `cull:progress { phase: 'quality' \| 'similar' \| 'burst' \| 'done', done, total }`。类型：`CullReport` / `CullWorkspace` / `CullProgress` 等 |
| **渲染层** `src/renderer/src/features/cull/` | `CullReportCard.tsx`（导入完成后的汇总卡：相似 N 组 / 建议保留 M 张 / 疑似模糊 K 张 / 连拍组 J 组 → 「进入挑片台」/「重新分析」/ 关闭；含「正在分析… xx%」态）、`CullWorkspace.tsx`（挑片台：全屏专注；大图 + 顶部精简动作条（保留 / 淘汰 / 评级 0–5 / 对比 / 退出）+ 底部胶片条 + AI 建议角标；替换 3-A 的 `CullModePlaceholder` 接管 `mode==='cull'`）、`CullCompare.tsx`（组内 2-up / 4-up 对比 + 「采纳建议」）、`CullFilmstrip.tsx`、`cullView.ts`（纯函数：导航顺序 / 对比分组 / 建议文案 / 角标）、`useCull.ts`（状态与 IPC 绑定）、`cullPrefs.ts`（实验标记开关：`localStorage['lunaris:cull:experimental']`，默认开） |
| `src/renderer/src/App.tsx` | 3-A 的 cull 占位替换为 `CullWorkspace`；库模式接入 `CullReportCard`（导入完成事件 + 有结果时展示）；`useShortcuts` 的 `modalOpen` 传 `modalOpen || mode==='cull'`（挑片台接管键位、图库键让位）。**非空行 ≤3-A 归档后的快照（尽量不再增：接线进 `features/cull/useCull.ts`）** |
| `src/renderer/src/hooks/useShortcuts.ts`（非快照） | 不需改内部，只需 App 传 `modalOpen` 为 true（挑片台模式）；或加可选 `disabled?: boolean`（二者择一，说明） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 3-A 的 `09-cull-placeholder` 场景更新为挑片台画面（空态或无数据态）；新增 `11-cull-report`（报告卡）、`12-cull-compare`（对比视图）——必要 fixture/注入方式写进脚本；复跑 **全部场景 0 差异** |
| `tests/**` | `cull` 纯逻辑/分组/报告单测 + SQLite（schema 10 迁移幂等、结果表读写、dismiss 保留）；`cullView.ts` 单测（导航/对比/文案）；既有测试只增不减 |

**明确不做（硬边界）**：

- **建议 ≠ 判断**：分析 SHALL NOT 修改 `items.flag` / `items.rating` / 删除任何照片；不自动采纳建议；用户动作（P / X / U / 0–5）走既有 flag / rating 写入路径（现有 IPC）。
- **不做闭眼自动标记**（无可靠本地闭眼模型）：`cull_item_flags.kind` 预留 `closed_eye` 但不产出、报告与挑片台不出现该类别；不写「已识别闭眼」类文案。
- **不做**：项目 / 成片回填 / PDF 选片册 / 编号回传（批次 4）；不做云端或模型下载；不改 `embeddings.ts`、`importer.ts`、`xmp.ts`、`settings.ts`、`repo.ts`、`sync.ts`（只用不改）；不改 `useGlobalKeys`；不做 `quality` / `similarity` 算法以外的 worker 化；不引新依赖（`sharp` / `onnxruntime-node` 已有）。
- 不改 `settings` / 设置项；实验标记开关只存 `localStorage['lunaris:cull:experimental']`（默认开）。
- 不改 `theme-token` 值；不引蓝色；动效仅 L1（尊重 `prefers-reduced-motion`）。
- 快照文件（`db.ts` 777 / `ipc.ts` 1601 / `preload/index.ts` 366 / `types.ts` 1308 / `App.tsx` ≤3-A 后值）**非空行不增**（等量置换）；新文件每个 ≤350 非空行；不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 分析（`src/main/cull/analyze.ts`）

- **触发**：① 导入完成自动（渲染层 `useImport` 导入完成且新增 >0 → 调 `cull:analyze`）；② 报告卡 / 挑片台「重新分析」。同时只允许一个分析在跑（重复调用返回 `{ started: false }` 或复用同一 Promise；已有结果期间再调用需 `force`）。
- **范围**：当前图库 `items WHERE trashed = 0 AND error IS NULL`（missing 也跳过或仅对存在文件算 quality）。
- **相似分组（kind `similar`）**：
  - 主路径：CLIP 向量（`embeddings` 已索引且当前模型的向量）→ 调池 `similarity` 任务（余弦阈值默认 0.92，常量写文件头）→ 簇 ≥2 落 `cull_groups`（kind='similar'）+ 成员 `cull_group_items`；
  - 指纹兜底：若可用查重指纹（复用 `findDuplicates` 逻辑的指纹来源，不改其实现），完全相同的并入同组/单独小组；无 CLIP 模型/无向量时：仅指纹组（可为 0），**不阻塞**其它分析；
  - 组内 `keep_item_id` = 建议保留 1 张：按「清晰度 score 最高 → 已有 `ai_score`/quality 高 → 较小 id」的确定性顺序；只有该成员 `suggested=1`；
  - 报告字段：`similar.groups`（组数）、`similar.items`（涉及照片数）。
- **连拍组（kind `burst`）**：`items.burst_key IS NOT NULL` 且同 key 成员 ≥2 → 组；`keep_item_id` 同规则（清晰度优先）；报告 `burst.groups`。
- **疑似模糊（`cull_item_flags.kind='blur'`）**：对所有候选照片用池 `quality` 任务算 Laplacian 清晰度 → 低于阈值（常量写文件头，**保守：宁可漏报不误杀**）→ 写 flag；报告 `blur.count`。文案「疑似模糊」。
- **落库原子性**：新结果在**一个事务**内替换旧结果（`DELETE FROM cull_groups/cull_group_items/cull_item_flags` → 写新结果 → 写 `cull_meta.lastAnalyzedAt`）；`cull_dismissals` 独立保留、**重分析不清除**；取消/失败：事务回滚，保留上一次完整结果（若首次分析失败则无结果，报告 `analyzedAt = null`）。
- **进度**：`cull:progress` 阶段（`quality` → `similar` → `burst` → `done`）；取消：`cull:cancel` → abort 池任务与后续阶段。
- **性能目标**：500 张（缩略图规模）≤60s 给出首屏（报告可用）；交付说明记录实测（注明是否含 CLIP 模型；含模型与「仅启发式」两种口径）。

### 3.2 Schema 10

- `CURRENT_SCHEMA = 10`；`migrationV10(db)`（放 `src/main/cull/schema.ts`，`IF NOT EXISTS`）：

  | 表 | 列 |
  | --- | --- |
  | `cull_groups` | `id INTEGER PRIMARY KEY AUTOINCREMENT`、`kind TEXT NOT NULL`（`similar` / `burst`）、`keep_item_id INTEGER`、`created_at INTEGER NOT NULL` |
  | `cull_group_items` | `group_id INTEGER NOT NULL`、`item_id INTEGER NOT NULL`、`score REAL`、`suggested INTEGER NOT NULL DEFAULT 0`、`PRIMARY KEY(group_id,item_id)` |
  | `cull_item_flags` | `item_id INTEGER NOT NULL`、`kind TEXT NOT NULL`、`score REAL NOT NULL`、`created_at INTEGER NOT NULL`、`PRIMARY KEY(item_id,kind)` |
  | `cull_dismissals` | `item_id INTEGER NOT NULL`、`kind TEXT NOT NULL`、`created_at INTEGER NOT NULL`、`PRIMARY KEY(item_id,kind)` |
  | `cull_meta` | `key TEXT PRIMARY KEY`、`value TEXT` |

  外加 `CREATE INDEX IF NOT EXISTS idx_cull_group_items_item ON cull_group_items(item_id)`。
- 不动既有表结构 / 既有列语义；`db.ts` 等量置换保持非空行 777 不增（新增的 migration 函数、SQL、锁不进快照）；
- 幂等：新库 0→10 逐步跑、旧库 9→10 单步跑、重复跑不报错不丢数据；数据保留（items/rating/flag 原样）。
- 相关既有断言（涉及 `CURRENT_SCHEMA` / schema 版本的地方）同步为 10；不改变其它 schema 行为。

### 3.3 IPC 与类型（等量置换）

- 通道（全部本机）：`cull:analyze`（`{ force?: boolean }`）、`cull:cancel`、`cull:report`、`cull:workspace`、`cull:dismiss`（`{ itemId: number; kind: 'blur' | 'similar' | 'burst' }`）；事件 `cull:progress`。均新模块注册（`ipc.ts` 加 1 行 `registerCullIpc()` + 等量删行）。
- `shared/types.ts` 新类型：`CullProgress`、`CullReport`（`{ analyzedAt: number | null; total: number; similar: { groups: number; items: number }; burst: { groups: number }; blur: { count: number }; suggestedKeeps: number }`）、`CullWorkspace`（`{ items: Array<{ id: number; name: string; rating: number; flag: number; suggestions: { kind: 'similar' | 'burst' | 'blur'; groupId?: number; suggested?: boolean }[] }> ; groups: Array<{ id: number; kind: 'similar' | 'burst'; keepItemId: number | null; memberIds: number[] }> }`）等。
- `preload/index.ts`：`cullAnalyze` / `cullCancel` / `cullReport` / `cullWorkspace` / `cullDismiss` / `onCullProgress`。
- `ipc.ts`（1601）/ `preload`（366）/ `types.ts`（1308）非空行**不增**（新增行用删旧注释 / 合并短行等量抵消，交付说明列前后）。

### 3.4 挑片台（`CullWorkspace.tsx`；`mode==='cull'` 接管 3-A 占位）

- **布局**：全屏专注（无侧栏、无 inspector）；中心大图（复用灯箱的图片渲染：`thumb://`/`photo://` 原图，实现缩放/居中即可；不复制灯箱全部控件）；顶部**精简动作条**：保留（P）/ 淘汰（X）/ 清除标记（U）/ 星级 0–5 / 对比（进入/退出；仅当前照片属组时可用）/ 退出（Esc）；底部**胶片条**（缩略图横向列表、当前高亮、点击跳转；可横向滚动）；**AI 建议角标**（当前照片：`建议保留`（组 keep）/`相似组 · 共 N 张`/`连拍组 · 共 N 张`/`疑似模糊`；不来自建议则不显示）。工具条**按需浮出**：沿用「四边 68px 边缘带唤出、离开 3 秒退隐」的既有模式（可复用 `lib/chromeVisibility.ts`），键盘聚焦时强制常显；`prefers-reduced-motion` 下无过渡。
- **键位**（仅挑片台生效；`useShortcuts` 在挑片台模式让位——App 传 `modalOpen || mode==='cull'`）：

  | 键 | 行为 |
  | --- | --- |
  | `0–5` | 设置当前照片星级（0 清除；走既有 rating 写入，乐观更新） |
  | `P` | 保留（`flag = 1`） |
  | `X` | 淘汰（`flag = -1`） |
  | `U` | 清除旗标（`flag = 0`） |
  | `J` / `K` | 下一张 / 上一张（与图库方向一致：J=下一张） |
  | `Space` | 单张 ⇄ 对比视图切换（当前照片属于 ≥2 成员的组时；否则无操作并提示） |
  | `Esc` | 退出对比视图（若在对比中）→ 否则退出挑片台回图库模式 |

- **对比视图**：显示当前组的成员（2 张 → 2-up；3–4 张 → 4-up；>4 张取前 4 或分页，规范从简：「最多 4 张，超出按组内顺序取前 4」）；每张下方可「选这张」——**采纳 = 该张保留 + 同组其余淘汰**（点选或按数字键? 避免与 0–5 评分冲突：对比视图内用鼠标/Enter 或 `←/→` 选高亮 + `Enter` 采纳）；「采纳推荐」按钮（= keep_item_id）；操作后退出对比回单张；`Space`/`Esc` 退出对比。
- **进入条件**：`mode==='cull'` 时：无分析且无 items → 空态「导入照片并开始分析后，这里会出现挑片建议」+「开始分析」；分析中 → 进度；有结果 → 工作台（默认定位到第一张有建议的照片，无则第一张）。报告卡「进入挑片台」→ `setMode('cull')`。
- **建议不自动生效**：角标仅提示；P/X/U/0–5 都是用户动作。

### 3.5 报告卡（`CullReportCard.tsx`）

- 触发：导入完成（`useImport` 完成且新增 >0）→ 自动 `cull:analyze`；分析完成（`cull:progress` done 或 `cull:report` 轮询）→ 在**库模式**主区域顶部（非模态、可关闭）显示汇总卡：「这 500 张里：相似 N 组 / 建议保留 M 张 / 疑似模糊 K 张 / 连拍组 J 组」+ CTA「进入挑片台」+「重新分析」+ 关闭；分析中显示「正在分析… done/total」+「取消」。
- 无 items 或分析失败：不弹卡（失败给可关闭错误提示 / toast 文案人性化）。
- 关闭后本次会话不再自动弹出（重新导入可再出现）；「重新分析」在卡内/挑片台动作条可达。
- 文案无越界承诺：不写「已删除 X 张」；「疑似模糊」「建议保留」措辞。

### 3.6 实验标记开关（`lunaris:cull:experimental`，默认 `'1'`）

- 关闭：报告卡不显示「疑似模糊 K 张」（或显示 0 隐藏该项）；挑片台不显示「疑似模糊」角标；核心（相似分组 / 连拍分组 / 建议保留）照常。
- 开关入口：报告卡或挑片台动作条的小菜单里（简单 toggle，不做新设置页）。分析仍计算并落库，仅展示层面过滤。

### 3.7 截图场景

- `09-cull-placeholder` → 在 3-C 更新为挑片台无数据空态（或直接改名 `09-cull-workspace`）；新增 `11-cull-report`（导入后报告卡）、`12-cull-compare`（对比视图）。场景依赖的 cull 数据可由脚本在测试库 fixture 上调用分析/或注入方式获得（Trae 在脚本内实现，需确定性）；复跑全部 12 场景 0 差异。
- 其余 10 张（3-A 后）：预期 0 差异（App 无其他视觉改动）。

---

## ④ Acceptance Criteria（验收标准 · 14 条）

1. **Schema 10**：`CURRENT_SCHEMA = 10`、`MIGRATION_STEPS` 连续新增 v10（幂等 `IF NOT EXISTS`）；新库 / 旧库（9→10）/ 重复迁移全过，`items` 等既有数据保留；`cull_*` 五表 + 索引存在。相关既有断言同步。
2. **分析管道**：`cull:analyze` 可启动（导入完成自动 + 手动「重新分析」）；并发保护（已在跑不重入）；进度事件；`cull:cancel` 生效且不破坏上次结果（事务回滚）；失败不留半成品。
3. **相似分组**：给定向量/阈值能成组（测试）；组 ≥2；`keep_item_id` 确定性；无 CLIP 向量时降级不阻塞、报告 0 组；不修改照片/不删。
4. **连拍组**：`burst_key` 分组 ≥2；best 建议正确（合成/夹具测试）。
5. **模糊标记**：Laplacian 阈值保守；清晰 vs 模糊可区分（quality 任务单测 + cull flag 写入测试）；文案「疑似模糊」。
6. **建议不动用户数据**：分析前后 `items.flag/rating` 完全一致（测试）；无删除。
7. **推翻**：`cull:dismiss` 后报告与 `cull:workspace` 不再含该建议；重新分析后仍保持 dismiss。
8. **报告卡**：导入完成出现（分析进度 → 汇总 相似 N 组 / 建议保留 M 张 / 疑似模糊 K 张 / 连拍组 J 组）；CTA 进入挑片台 / 重新分析 / 关闭；关闭不重复弹。
9. **挑片台**：布局（大图 + 胶片段 + 顶部动作条 + 角标）；键位 `0–5 / P / X / U / J / K / Space / Esc` 生效且不泄漏到图库（`useShortcuts` 让位，测试或走查）；对比视图（2-up / 4-up、采纳建议 = 留一淘余）；建议角标正确；工具条按需浮出；`prefers-reduced-motion` 覆盖。
10. **进入/退出/空态**：模式 tab 进入；空态（未导入/无分析/分析中）合理；Esc 退出回图库；模式切换后状态正确。
11. **实验开关**：localStorage 关闭后不显示疑似模糊计数/角标，核心功能可用。
12. **边界与行数**：`db.ts` 777 / `ipc.ts` 1601 / `preload` 366 / `types.ts` 1308 / `App.tsx`（≤3-A 后值）非空行不增；新文件 ≤350 非空；`embeddings.ts`/`importer.ts`/`xmp.ts`/`settings.ts`/`repo.ts`/`sync.ts` 无 diff；`package*.json` 无 diff；无新依赖；`--snapshot` 只降不升；`check:architecture` 全绿。
13. **测试**：新增 ≥15 用例（cull 纯逻辑 / SQLite / cullView）；`npm test` 全过、总数只增、不删不跳过；`typecheck`/`check:contrast`/`check:ui-guards`/`check:icon`/`build` 全过。
14. **性能实测与交付**：500 张 ≤60s 给出首屏（记录真实耗时与是否含 CLIP 模型）；挑片台连续 50 次 0–5 打分无掉帧（rAF 最大帧间隔记录）；截图 12 场景 0 差异；一个 change 一个 commit（「批次 3-C」）；交付说明列 hash / 文件 / 行数前后 / 实测 / 走查；不建 tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：分析全本地、不联网；建议与用户判断分离；不做未验证能力（闭眼不产出）。
- II 用户数据：不自动改 flag/rating、不删除；dismiss 用户可控；旧索引保留（schema 迁移按宪章 III）。
- III 迁移：`CURRENT_SCHEMA` 9 → 10 恰好 +1，`migrationV10` 幂等。
- IV 验证：纯逻辑 + SQLite 单测、性能实测记录、截图 12 场景、守卫全绿。
- V 本地优先：复用现有 CLIP/指纹/连拍/worker 池，零新依赖、零联网。
