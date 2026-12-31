# 施工单 · add-cull-analysis-and-picker（批次 3-C：本地 AI 挑片 MVP——分析、报告卡与挑片台）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 4 份 specs delta（cull / data-schema / workspace-ux / viewer-shortcuts）。
> 基线：HEAD = **3-B 归档后的 commit**（开工前确认 3-B 已归档、工作区干净）。
> 原则：**建议只作候选，不自动删、不自动改用户判断**；`db.ts` / `ipc.ts` / `preload` / `types.ts` / `App.tsx` 属行数快照：**非空行不增（等量置换）**；新文件每个 ≤350 非空行。
> 不做：闭眼自动标记（不产出）、项目 / PDF / 成片回填、设置项新增、新依赖。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 3-B 已归档、工作区干净；记录：`db.ts` 非空 777、`ipc.ts` 1601、`preload/index.ts` 366、`types.ts` 1308、`App.tsx` 当前值（3-A 后）；复核 3-B 的 `workerpool` 池 API（`run('quality' | 'embed' | 'similarity', …)` 可用）与 `quality` / `similarity` 任务输入输出签名；核对 `findDuplicates` 指纹来源、`items.burst_key`、既有 `flag`/`rating` 写入路径（IPC 名称）与 `useImport` 完成信号。完成条件：不改代码；记录写入交付说明。

## ① Schema 10 与 cull 主进程

- [ ] **T2 · `src/main/cull/schema.ts`**：`cull_groups` / `cull_group_items`（+ `idx_cull_group_items_item`）/ `cull_item_flags` / `cull_dismissals` / `cull_meta` 的 `CREATE TABLE IF NOT EXISTS`（字段见 proposal §3.2）；`export function migrationV10(db)`；`src/main/db.ts`：`CURRENT_SCHEMA = 10`（同行改数字）、`import { migrationV10 } from './cull/schema'`（+1 行）、`MIGRATION_STEPS` 追加 `{ version: 10, up: migrationV10 }`（+1 行）——**db.ts 非空行必须保持 777（删 2 行旧注释/合并短行等量置换）**。完成条件：`CURRENT_SCHEMA === 10`；新库/旧库/重复迁移幂等；既有 schema 相关断言同步。
- [ ] **T3 · `src/main/cull/analyze.ts`**：
  - `analyzeCull({ force? })`：单飞锁（已有运行中 → 返回 `{ started: false }`）；取 `items WHERE trashed = 0 AND error IS NULL`；
  - 阶段 1 `quality`：分批把图片交给池的 `quality` 任务 → 每张清晰度 score（进度 `cull:progress { phase:'quality', done, total }`）；
  - 阶段 2 `similar`：取 CLIP 向量（`embeddings` 已有导出/快照；若当前模型有向量）→ 调池 `similarity` 任务（阈值常量 0.92 写文件头）；指纹重复（查重指纹，复用既有逻辑不改其实现）并入/成组；簇 ≥2 → group（`keep_item_id`：清晰度最高 → 有 `ai_score` 高 → 较小 id 确定性）；
  - 阶段 3 `burst`：按 `burst_key` 组 ≥2 → group（同 keep 规则）；
  - 阶段 4 模糊：清晰度 < 阈值（保守，常量写文件头注释）→ `cull_item_flags(kind='blur')`；
  - **事务替换**：一个事务内 `DELETE cull_groups/cull_group_items/cull_item_flags` → 写新结果 → `cull_meta.lastAnalyzedAt`；取消/失败回滚保留旧结果；`cull_dismissals` 不动；
  - `cancelCull()`：abort 池任务并停止后续；进度 `done` 结束。
  - 完成条件：纯逻辑可测（分组/keep 选择/阈值/报告汇总）；不修改 `items.flag` / `rating`；不删除照片。
- [ ] **T4 · `src/main/cull/report.ts` + `dismiss.ts`**：
  - `getCullReport()` → `CullReport`（`analyzedAt`、`total`、`similar: { groups, items }`、`burst: { groups }`、`blur: { count }`、`suggestedKeeps`；**被 dismiss 的项剔除后计数**；无结果时 `analyzedAt: null` + 全 0）；
  - `getCullWorkspace()` → 工作台数据（items 含 id/name/rating/flag/suggestions、groups 含 id/kind/keepItemId/memberIds；被 dismiss 的建议不出现）；
  - `dismissCull({ itemId, kind })` → 写 `cull_dismissals`（幂等）；重分析保留。
- [ ] **T5 · `src/main/cull/ipc.ts`（`registerCullIpc`）**：`cull:analyze`、`cull:cancel`、`cull:report`、`cull:workspace`、`cull:dismiss`（`ipcMain.handle`）；`cull:progress` 事件向所有窗口广播（同 3-B/自愈的广播方式）；`ipc.ts` 加 `registerCullIpc()` 1 行（同文件等量删行，保持 1601）。
- [ ] **T6 · `shared/types.ts` + `preload/index.ts`**：新增 `CullProgress`、`CullReport`、`CullWorkspace`（含 `CullWorkspaceItem` / `CullWorkspaceGroup` 等）与 `window.api` 6 个方法签名（`cullAnalyze` / `cullCancel` / `cullReport` / `cullWorkspace` / `cullDismiss` / `onCullProgress`）；preload 对应 invoke / on + 取消订阅。**两文件非空行不增**（等量置换：删旧注释 / 合并短行；交付说明列前后 1308 / 366 对比）。

## ② 渲染层：报告卡与挑片台（`features/cull/`）

- [ ] **T7 · `cullView.ts`（纯函数）+ `useCull.ts`**：导航（顺序/下一张/上一张/边界）、当前组解析（`groupOf(itemId)`）、对比分组（组成员 ≤4 → 2-up/4-up 布局）、建议角标文案（`建议保留` / `相似组 · 共 N 张` / `连拍组 · 共 N 张` / `疑似模糊`）、报告文案（相似 N 组 / 建议保留 M 张 / 疑似模糊 K 张 / 连拍组 J 组）；`useCull`：`report` / `workspace` 状态、订阅 `cull:progress`、`analyze` / `cancel` / `dismiss` 调用与刷新；`cullPrefs.ts`：实验开关 `localStorage['lunaris:cull:experimental']`（默认 `'1'`）。完成条件：纯函数可单测。
- [ ] **T8 · `CullReportCard.tsx`**：非模态卡（库模式主区域顶部，可关闭）：分析中「正在分析… done/total」+「取消」；完成后「这 N 张里：相似 A 组 / 建议保留 B 张 / 疑似模糊 C 张 / 连拍 D 组」（实验开关关闭则不显示疑似模糊项）+「进入挑片台」（`setMode('cull')`）+「重新分析」+ 关闭（×；本次会话不再自动弹）。不阻塞操作；纯灰阶；L1 动效。完成条件：导入完成后自动出现。
- [ ] **T9 · `CullWorkspace.tsx` + `CullFilmstrip.tsx` + `CullCompare.tsx`**：
  - 全屏专注（接管 `mode==='cull'`，替换 3-A `CullModePlaceholder`）：中心大图（`photo://`/缩略图；缩放/居中；不复制灯箱控件）；顶部精简动作条：保留 / 淘汰 / 清除标记 / 星级 0–5 / 对比（当前照片属组时可点）/ 退出；底部胶片条（横向缩略图，当前高亮，点击跳转）；AI 建议角标（按 `cullView` 文案；实验关闭时不显示疑似模糊）；工具条按需浮出（四边 68px 边缘带 + 离开 3 秒退隐，复用 `lib/chromeVisibility.ts` 或等价；键盘聚焦常显）；`prefers-reduced-motion` 下无过渡。
  - 键位 handler（挑片台内自行监听；`useShortcuts` 让位）：`0–5` 星级、`P` 保留、`X` 淘汰、`U` 清除旗标、`J`/`K` 下一张/上一张、`Space` 单张 ⇄ 对比（当前照片属组时；否则提示「这张不在分组里」）、`Esc`（对比中→退出对比；否则退出挑片台回图库）。写入走既有 `flag`/`rating` 路径（乐观更新；失败回滚 + 提示）。
  - 对比视图（`CullCompare`）：同组 ≤4 张并排（2 张 → 2-up；3–4 → 4-up）；「采纳推荐」（keepItemId 保留 + 其余淘汰）或点选「选这张」（同逻辑）；操作后回单张；`Space`/`Esc` 退出对比。
  - 进入状态：无 items → 空态「导入照片并开始分析后，这里会出现挑片建议」+「开始分析」；分析中 → 进度；有结果 → 定位第一张有建议的照片（无建议则第一张）。
  - 完成条件：键位走查全通；角标/对比/胶片条正常。
- [ ] **T10 · 接线（`App.tsx` 等量置换/不增）**：`mode==='cull'` 渲染 `CullWorkspace`（替换占位）；库模式挂 `CullReportCard` 与导入完成触发（`useImport` 完成 + 新增 >0 → `cullAnalyze`）；`useShortcuts` 的 `modalOpen` 传 `modalOpen || mode === 'cull'`。**App.tsx 非空行 ≤3-A 归档后值**；能进 `features/cull/` 的逻辑都进 hook。完成条件：`check:architecture` 全绿。

## ③ 测试、性能、截图与回归

- [ ] **T11 · 单测**：`cull` 纯逻辑（分组/keep 选择/阈值/报告；≥6 用例）、SQLite（schema 10 幂等 & 旧库 9→10、结果写入 × 事务、dismiss 保留、report 剔除 dismissed；≥5 用例）、`cullView`（导航/对比/文案；≥4 用例）；合计 ≥15 新用例；`npm test` 全过、总数只增、不删不跳过。完成条件：数字写入交付说明。
- [ ] **T12 · 性能实测**：记录「500 张（夹具/合成）分析到报告可用的耗时」（注明是否含 CLIP 模型，两种口径各记一次更好）≤60s 达标与否如实记录；挑片台连续 50 次 `0–5` 打分（rAF 记录最大帧间隔 / 卡顿）记录；写入交付说明（如实，不美化）。
- [ ] **T13 · 截图**：`check-screenshots.mjs`：`09-cull-placeholder` 更新为挑片台（空态或工作台；按脚本可确定性构造），新增 `11-cull-report`（报告卡）与 `12-cull-compare`（对比视图）；其余 10 场景预期 0 差异；`npm run build` → `check:screenshots` → 逐张复核（每张变化须归因为 cull 改动）→ `update:screenshots` → 复跑全部 12 场景 0 差异。完成条件：归因写入交付说明。
- [ ] **T14 · 全套回归 + 守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots`（12 场景 0 差异）/ `build` 全过；核对快照：`db.ts` 777、`ipc.ts` 1601、`preload` 366、`types.ts` 1308、`App.tsx` ≤3-A 值（列前后）；`--snapshot` 只降不升；`embeddings.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `repo.ts` / `sync.ts` 无 diff；`package*.json` 无 diff。完成条件：输出写入交付说明。
- [ ] **T15 · 真机走查 + 交付**：走查：导入 → 自动分析（进度）→ 报告卡数字 → 进入挑片台 → J/K 翻页 → 0–5 打星 → P/X/U → Space 进对比 → 采纳推荐（留一淘余）→ Esc 退出 → 回库见 flag 生效；重新分析；dismiss 后消失且重分析不复活；实验开关关闭后模糊标记消失；无 CLIP 模型时降级（相似 0 组不报错）；切换模式回来状态正常。交付说明：commit hash、文件、行数前后、schema 变更、IPC 列表、测试数、性能实测、截图归因、走查记录；一个 change 一个 commit（「批次 3-C」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 建议只作候选：**不自动改 `items.flag` / `rating`、不删除任何照片**；不写 XMP；不动原图。
- **不做闭眼自动标记**；不出现「已识别闭眼」类文案；`closed_eye` 仅预留。
- 不改 `embeddings.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `repo.ts` / `sync.ts` / `useGlobalKeys.ts`；不改 `theme-token` 值；不引蓝色；动效仅 L1。
- 不新增设置项 / 设置键；实验开关只存 `localStorage['lunaris:cull:experimental']`。
- 不做项目 / PDF / 成片回填；不做新依赖（`package*.json` 无 diff）；不联网。
- 快照文件非空行不增（`db.ts` / `ipc.ts` / `preload` / `types.ts` / `App.tsx`）；新文件每个 ≤350 非空行。
- 不删 / 改既有测试断言（相关 schema 断言同步为 10 除外，且数量不减）；不建 `v*` tag、不 push、不归档。
