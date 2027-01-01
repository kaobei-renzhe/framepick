# 施工单 · extend-pick-reply（批次 4-D：编号回传解析扩展——灵活格式 + 同时挂原片与成片 + 补修队列）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/projects/spec.md`（4-B 后的 `project_items` 配对口径）、本 change `proposal.md`（§② 硬边界、§③ 口径）与 3 份 specs delta（`pick-reply` 新域 / `data-schema` / `workspace-ux`）。
> 基线：HEAD = **`10bde26`**（4-B 归档后）；工作区干净。实际快照：`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery.tsx` 600；测试 79 文件 511 用例；截图 15 场景（01..15，含 `15-pairing`）。
> 原则：解析保持**原样收集**（keep/fix/reject 原始数组，不跨段仲裁）；仲裁与配对在 preview / apply 层；旧 HTML 格式兼容（既有 7 个解析用例不改）；快照文件非空行不增；新文件 ≤350。
> 不做：新 IPC 通道、新依赖、设置项、补修队列独立页面、改 `pickHtml` / `pickbook` / `projects` 代码、改 `pick_sessions` / `pick_items` 表结构。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`10bde26`、工作区干净；记录快照非空行（见上）；通读 `src/main/pickReply.ts`、`src/main/pickReply.test.ts`、`src/main/pick.ts` 的 `sessionSeqs` / `previewPickReply` / `applyPickReply`、`src/main/ipc.ts` 的 `pick:apply`（preview 白名单）、`PickImportDialog.tsx`、`DeliverMode.tsx` 的 `onApplied` notice、`scripts/check-screenshots.mjs`（15 场景与 fixture 手法）；核对 `project_items` 列（`role` / `derived_from`）与 `items.flag` 语义。不改代码；记录写入交付说明。

## ① 解析器与类型

- [ ] **T2 · `src/main/pickReply.ts` 扩展**：按 proposal §3.1 重写 `parsePickReply`（标签切段：`要/要的/要修/要修的/不要/不要的` 可带/不带「（N 张）」+ 全半角冒号；边界词 `【选片结果】` / `客户：` / `备注`；区间 token 展开；分隔符；`reject` 显式与 `rejectRest`；备注；全角数字）。返回 `{ keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }`。完成条件：旧 7 个用例不改全过。
- [ ] **T3 · `src/main/pickReply.test.ts` 扩 ≥10 新用例**：按 proposal §3.1 示例逐条覆盖（区间 / 别名 / 分号同行 / 显式不要 / 其余不要变体 / 倒写区间 / 越界退化 / 备注数字不混入 / 全角）。完成条件：vitest 通过、用例数写入交付说明。
- [ ] **T4 · `src/shared/types.ts`（1307 持平）**：`PickFixQueueSummary`；`PickReplyPreview` + `reject: number[]` / `paired?: number` / `fixQueue?: PickFixQueueSummary`；`PickApplyResult` + `paired?: number` / `fixQueue?: PickFixQueueSummary`（压行等量置换）。

## ② 主进程：marks、旗标、队列（新文件）

- [ ] **T5 · `src/main/pickReplyMarks.ts`（新，≤350）+ `src/main/db.ts`（777 持平）**：`migrationV12(db)` —— `pick_reply_marks(session_id INTEGER NOT NULL, item_id INTEGER NOT NULL, action TEXT NOT NULL, source TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(session_id, item_id))`、`idx_pick_reply_marks_item`、触发器 `trg_pick_sessions_delete_marks AFTER DELETE ON pick_sessions`（删本单 marks）、`trg_items_purge_pick_reply_marks AFTER DELETE ON items`（删该 item 的 marks）；`db.ts`：`CURRENT_SCHEMA = 12`（同行改数字）、`import { migrationV12 } from './pickReplyMarks'`（+1 行）、`MIGRATION_STEPS` 追加 v12（+1 行）→ 删旧注释 / 合并短行等量置换保持 777；同步既有 schema 断言为 12（`db.test.ts` / `cull/report.test.ts` / `projects/schema.test.ts` 等，数量不减）。
- [ ] **T6 · `pickReplyMarks.ts` 业务函数**：`pairedIds(itemId)`（§3.3：原片 → 同项目全部 `derived_from = X` 的成片；成片 → `derived_from` 原片；union 去重、排除自身）；`resolveOriginalId(itemId)`；`planReplyMarks(sessionId, actions)`（只读：slot + paired 计划、`fix > reject > keep` 合并、`paired` 计数、`Q1 / Q2 / fixQueue` 汇总）；`writeReplyMarks(sessionId, actions, now)`（读上次 marks 涉及 item → 删本单 marks → 按计划插入 → 先清上次涉及 item 的 `flag = 0` → 写本次 slot + paired 的 `flag`：keep 1 / reject -1 / fix 0）——所有函数接受外部可注入的 `db`（或直接 `getDb()`，按现有测试习惯）。
- [ ] **T7 · `src/main/pick.ts`（527 持平）接线**：`previewPickReply`：`unmatched` 纳入 `reject`；调 `planReplyMarks` 填 `paired` / `fixQueue`（不落库）；`applyPickReply`：仲裁 **fix > reject > keep**（`reject = preview.reject ∩ valid − fix`、`keep = keep ∩ valid − fix − reject`、`rejectRest` 填其余拒）；事务内调用 `writeReplyMarks`；返回扩展 `paired` / `fixQueue`。**等量置换保持 527**（重逻辑放新文件；必要时抽常量/压行，交付说明列前后）。
- [ ] **T8 · `src/main/ipc.ts`（1599 持平）**：`pick:apply` 的 preview 白名单加 `reject: Array.isArray(preview?.reject) ? preview.reject : []`（1 行，等量删 1 行注释）。完成条件：前后非空行写交付说明。`preload` 不变（无新通道）。

## ③ 渲染层

- [ ] **T9 · `PickImportDialog.tsx`**：预览卡 —— 要 / 要修 / 不要 计数（不要 = 最终 reject，含显式 + 其余；`!rejectRest && reject==0` 时保留「其余照片保持未处理」）；`preview.paired > 0` 行「同时挂到原片与成片：额外 N 张」；`preview.fixQueue?.total > 0` 行「补修队列 M 张原片（要修 a · 成片加选反查 b）」；提交启用条件补 `preview.reject.length`；输入提示与底部提示文案更新；`SAMPLE` 追加新格式示例。完成条件：旧格式粘贴仍显示正常。
- [ ] **T10 · `DeliverMode.tsx`**：`onApplied` 的 notice 追加 `paired > 0` → `· 同时挂到原片与成片 N 张`、`fixQueue.total > 0` → `· 补修队列 M 张`；其余不变；`App.tsx` 0 diff。

## ④ 测试、截图与回归

- [ ] **T11 · `src/main/pickReplyMarks.test.ts`（新，≤350）≥12 用例**：schema 12（`CURRENT_SCHEMA`、新库 / 旧库 11→12 / 幂等 / 表索引触发器）；备份兼容（schema 12 备份 verify/restore 保留 marks；schema 11 旧备份升 12）；apply 后 marks（slot + paired / 多成片 / 成片槽反查原片 / 多项目 union / 冲突合并 fix>reject>keep / 重传覆盖）；旗标同步（keep 1 / reject -1 / fix 0 / 未涉及不动 / 重传清上次 / rating 不变 / 无项目会话只写 slot）；补修队列（Q1 / Q2 / 重叠 total / 原片槽 keep 不计 Q2）；预览不落库且与 apply 一致；删除会话 / purge 照片触发触发器清 marks。完成条件：`npm test` 全过、总数只增（基线 79/511）。
- [ ] **T12 · 截图 16 场景**：`check-screenshots.mjs` 新增 `16-reply-preview`（直插 fixture：`pick_sessions` + `pick_items` seq 1..6；`projects` + `project_items` 使 seq 1 / 3 / 5 各配 1 张成片 → 交付 → 「选片单」子页签 → 选中 → 「粘贴反馈」→ 输入 `要：1、3-4；要修：5；不要：6` → 「解析」→ 等预览卡 → 截图）；复跑 15 既有场景 0 差异；`update:screenshots` 后复跑 16 场景 0 差异；`manifest.json` 更新。
- [ ] **T13 · 全套回归 + 守卫**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots` / `build` 全过；快照核对（`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 列前后）；禁改文件 0 diff（`pickHtml.ts` / `pickbook/**` / `projects/**` / `repo.ts` / `importer.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `preload`）；`package*.json` 无 diff。
- [ ] **T14 · 走查 + 交付**：按 proposal §④.13 走查（有配对项目 + 无项目两单各回传；重传覆盖；查看项目进度「已选」/ flags / marks / chips）；交付说明：commit hash、文件、行数前后、测试数、截图归因、走查记录；一个 commit（「批次 4-D」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `pickHtml.ts` / `pickbook/**` / `projects/**`（只读 `project_items`）/ `repo.ts` / `importer.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `cull/**` / `App.tsx`（0 diff）/ `PickDelivery.tsx`（0 diff）/ `preload`（0 diff）；不做其它 IPC 通道。
- 不改 `pick_sessions` / `pick_items` 表结构；只新增 `pick_reply_marks` 一张表（schema 12）+ 两触发器 + 一索引。
- 不写 `items.rating` / XMP / 联网；`items.flag` 只按 §3.4 规则同步（不波及其他照片）；解析不静默「猜」——无法识别的数字一律进 `unmatched` 交用户确认。
- 新增依赖 / 设置项 / 新 IPC 通道不许可；新文件 ≤350 非空行；快照文件非空行不增（`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600）。
- 不在产品文案里承诺未验证能力；不建 `v*` tag、不 push、不归档。
