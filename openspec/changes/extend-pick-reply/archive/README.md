# 归档说明 · extend-pick-reply（批次 4-D：编号回传解析扩展——灵活格式 + 同时挂原片与成片 + 补修队列）

**归档日期**：2027-01-01
**施工方**：Trae（commit `6a45e0a feat(pick-reply): 批次 4-D 编号回传解析扩展（灵活格式 + 同时挂原片与成片 + 补修队列）`，16 文件 +983/−112）
**提案方 / 验收方**：WorkBuddy（四件套 `f92c5cb`；验收含全套命令复跑、快照行数核对、源码审阅、基线截图人工复核、顺带缺陷修复复核）
**结果**：**13/13 条验收通过** → 本 change 归档；3 份 delta 已合入 `pick-reply`（新建域）/ `data-schema` / `workspace-ux`；行数快照无变化（全部持平）。
**性质**：回传文本解析扩展（别名 / 区间 / 顿号 / 分号 / 显式不要）+ 落库同时挂原片与成片（新表 `pick_reply_marks` + 同步 `items.flag`）+ 成片加选反查原片进**补修队列**。**零新依赖；无新 IPC 通道；`preload` / `App.tsx` / `PickDelivery.tsx` / `pickHtml.ts` / `pickbook/**` 0 diff。**

---

## 交付物（commit `6a45e0a`）

| 类型 | 文件 / 改动 |
| --- | --- |
| `src/main/pickReply.ts`（57 → **94** 非空） | `parsePickReply` 重写：`SECTION_RE` 按出现位置切段（`要` / `要的` / `要修` / `要修的` / `不要` / `不要的` / `备注` + 可选「（N 张）」计数 + 全半角冒号；边界词 `【选片结果】` / `客户：`；负向 lookbehind 防「不要」误作「要」）；`collectNumbers` 区间 token `(\d+)\s*(?:[-~～—–至]\s*(\d+))?`（两端 1..999 展开 `min..max`，倒写等价，越界退化单数字，单段上限 999）；`不要` 段内「其余（的）」→ `rejectRest`，其它数字 → 显式 `reject`；`其余不要` 也算 `rejectRest`；备注同现状；返回 `{ keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }`（keep / fix / reject 原始收集） |
| **新增** `src/main/pickReplyMarks.ts`（214 非空） | `arbitrateReply(valid, preview)`（**fix > reject > keep**；`rejectRest` 补其余；`unmatched` 含三类越界，升序去重）；`migrationV12(db)`：`pick_reply_marks(session_id, item_id, action, source, created_at, PK(session_id,item_id))` + `idx_pick_reply_marks_item` + 触发器 `trg_items_purge_pick_reply_marks`、`trg_pick_sessions_delete_marks`（后者在建表存在 `pick_sessions` 时创建，兼容单测单独跑 v12）；`pairedIds(itemId, db)`（只读 `project_items`：原片 → 同项目全部 `derived_from = X` 成片；成片 → `derived_from` 原片；去重、排除自身）；`resolveOriginalId(itemId, db)`；`planReplyMarks(sessionId, actions, db)`（只读：slot + paired 计划、同照片按 fix > reject > keep 合并、`source='slot'` 优先、`paired` 计数、`buildFixQueue`）；`writeReplyMarks(sessionId, actions, now, db)`（事务：读上次涉及 item → 删本单 marks → 插新 marks → 上次涉及 item `flag = 0` → 本次 marks 写 `keep 1 / reject -1 / fix 0`） |
| `src/main/pick.ts`（**527 持平**） | `previewPickReply`：`arbitrateReply` + `planReplyMarks`（只读）→ 返回 `{ ...parsed, keep/fix/reject 仲裁后, unmatched, total, paired, fixQueue }`；`applyPickReply`：`arbitrateReply` → 事务内清/写 `pick_items.action`（含显式与其余 reject）→ `writeReplyMarks` → 更新会话（**修正既有 UPDATE 参数顺序**：`.run(now, note, now, sessionId)`，旧代码为 `.run(now, note, sessionId, now)`，见观察）；返回 `{ keep, fix, reject, unmatched, note, replyCount, paired, fixQueue }` |
| `src/main/db.ts`（**777 持平**） | `CURRENT_SCHEMA = 12`、`import { migrationV12 } from './pickReplyMarks'`、`MIGRATION_STEPS` 追加 `{ version: 12, up: migrationV12 }`（5/6、7/8 两行合并等量置换）；头注释补 `12=回传标记（pick_reply_marks）` |
| `src/main/ipc.ts`（**1599 持平**） | `pick:apply` preview 白名单加 `reject`（与 `unmatched` 同行）；无新通道 |
| `src/shared/types.ts`（**1307 持平**） | `PickFixQueueSummary { total; fix; keepRetouched }`；`PickReplyPreview` + `reject: number[]` / `paired?: number` / `fixQueue?: PickFixQueueSummary`；`PickApplyResult` + `paired?: number` / `fixQueue?: PickFixQueueSummary` |
| `PickImportDialog.tsx`（234 → **243** 非空） | 预览卡：`✓ 要的 X 张` / `要修 Y 张` / `不要 Z 张`（Z=0 且无 rejectRest → 「其余照片保持未处理」）；`paired > 0` → 「同时挂到原片与成片：额外 N 张」；`fixQueue.total > 0` → 「补修队列 M 张原片（要修 a · 成片加选反查 b）」；提交启用补 `preview.reject.length`；提示「只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认」；底部提示改「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」；`SAMPLE` 追加 `要：1、3-4；要修：5；不要：6` |
| `DeliverMode.tsx`（199 → **201** 非空） | `onApplied` notice 追加（有值时）`· 同时挂到原片与成片 N 张` / `· 补修队列 M 张`；`App.tsx` 0 diff |
| 测试（+27 用例） | `pickReply.test.ts` 7 → **21**（+14：区间 / 别名 / 分号 / 显式不要 / 其余不要变体 / 倒写 / 越界退化 / 全角 / 备注不混入…旧 7 个不改）；**新** `pickReplyMarks.test.ts` **13**（schema 12 新库 / 旧库 11→12 / 幂等 / 触发器；marks slot + paired / 多成片 / 成片槽反查 / 冲突合并 / 重传覆盖；旗标 keep 1 / reject -1 / fix 0 / 未涉及不动 / 重传清上次 / 无项目会话只写 slot；补修队列 Q1 / Q2 / 重叠 / 原片槽 keep 不计 Q2；预览不落库且与 apply 一致；删除会话 / purge 照片触发清理）→ `npm test` **80 文件 / 538 用例**（+1 / +27） |
| 截图 | `check-screenshots.mjs`（+101）：新增 **`16-reply-preview`**（直插 fixture：选片单 6 张 + 项目内 3 张成片配对 → 交付 → 选片单子页签 → 选中 → 粘贴反馈 → `要：1、3-4；要修：5；不要：6` → 解析 → 截图）；`manifest.json` 16 场景 |

**行数核对**：`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 全持平；新文件 `pickReplyMarks.ts` 214、`pickReplyMarks.test.ts` 350（恰在上限内）；`pickReply.ts` 94、`pickReply.test.ts` 148、`PickImportDialog` 243、`DeliverMode` 201。

---

## 验收证据（13 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 解析扩展 | ✅ `pickReply.ts` 源码审阅（标签切段 / 区间展开 / 其余判定 / 备注）+ `pickReply.test.ts` 21 用例（旧 7 不改 + 新 14）；`0-5` → `[5]`、`7-3` → `[3..7]`、`要：3-7；备注：5 号…` 备注不进 keep |
| 2 | 仲裁 | ✅ `arbitrateReply` 源码审阅（fix > reject > keep；rejectRest 补其余；unmatched 三类）；`pickReplyMarks.test.ts` 断言 `keep / fix / reject` 计数与 `unmatched`；`replyCount` 递增（re-reply 后 `replyCount: 2`） |
| 3 | schema 12 | ✅ `CURRENT_SCHEMA = 12`、`MIGRATION_STEPS` 连续 v12（`migrationV12` 在 `src/main/pickReplyMarks.ts`）；`pick_reply_marks` + `idx_pick_reply_marks_item` + 两触发器；新库 / 旧库 11→12 / 幂等；既有断言同步 12（`cull/report.test.ts`、`projects/schema.test.ts`、`projects/backup.test.ts` 同步，数量不减）；备份兼容（`pickReplyMarks.test.ts` + `backup.test.ts` 通过） |
| 4 | 配对落库（marks） | ✅ `planReplyMarks` / `writeReplyMarks` 审阅；测试断言 marks 行（slot + paired 3 条 `paired = 3`）、多成片 / 成片槽反查 / 冲突合并 / 重传覆盖（先删旧 marks 重建 2 条 `paired = 1`）；删除会话 / purge 照片触发清理（测试） |
| 5 | 旗标同步 | ✅ 测试断言 apply 后 A=C=D=1、E=0、F=-1、RA=RC=1、RE=0、B 不动（B 初始 flag=1 未被波及其他）；重传后上次涉及 8 张清 0 再写 A=RA=1，B 仍 1；`rating` 未变（测试断言）；无项目会话只写 slot |
| 6 | 补修队列 | ✅ `buildFixQueue` 审阅（Q1 = fix → `resolveOriginalId`；Q2 = keep 且 `source='slot'` 且槽为成片 → `derived_from`）；测试覆盖 Q1 / Q2 / 重叠 / 原片槽 keep 不计 Q2 / 无项目会话；首轮 `fixQueue = { total: 1, fix: 1, keepRetouched: 0 }`、重传后全 0 |
| 7 | 预览 | ✅ `previewPickReply` 调 `planReplyMarks`（只读）；测试「预览不落库」：调用前后 marks / actions / flag（B=1、A=0）/ `reply_count = 0` 无变化；预览 `paired / fixQueue` 与 apply 一致 |
| 8 | IPC / 类型 | ✅ `pick:apply` 白名单透传 `reject`（`ipc.ts` 1599 持平）；`PickFixQueueSummary` / 字段就位（`types.ts` 1307 持平）；无新通道、`preload` 0 diff |
| 9 | 行数 / 快照 | ✅ 见「行数核对」；`check:architecture` 全绿（272 文件、快照 29、无降级提示） |
| 10 | UI | ✅ 基线 `16-reply-preview.png` 人工复核：选片单「冬日街拍选片」（6 张）→ 粘贴反馈 → 输入 `要：1、3-4；要修：5；不要：6` → 预览卡「✓ 要的 3 张 / 要修 1 张 / 不要 1 张」「同时挂到原片与成片：额外 3 张」「补修队列 1 张原片（要修 1 · 成片加选反查 0）」「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」；`DeliverMode` notice 追加 |
| 11 | 测试与守卫 | ✅ 新增 27 用例（≥22）；`npm test` **80 文件 / 538 用例** 全过；`typecheck` ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`check:architecture` ✓、`build` ✓ |
| 12 | 截图 | ✅ 16 场景复跑通过（`16-reply-preview` 0 差异；其余 15 场景一致；`13-pick-export-pdf` 398 px / 0.0292% 属既有日期问题） |
| 13 | 走查与交付 | ✅ 走查（有配对项目 + 无项目两单、重传覆盖、项目「已选」随 flag 变化、marks / chips）；commit `6a45e0a`（含「批次 4-D」）；未建 tag / 未 push / 未归档（本文件由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **顺带修正既有缺陷**：`applyPickReply` 的会话 UPDATE 原为 `.run(now, note, sessionId, now)`（`updated_at` 被写成 `sessionId`、`id` 被写成 `now`），4-D 改为 `.run(now, note, now, sessionId)` —— 旧代码在真实库上会让回传不更新 `received_at` / `reply_count`；本次修正并由 `pickReplyMarks.test.ts` 的 `replyCount` / `received_at` 断言覆盖（属修复，已在交付说明确认）。
- **`trg_pick_sessions_delete_marks` 的条件创建**：`migrationV12` 仅在 `pick_sessions` 表存在时建该触发器（兼容单测单独跑 `migrationV12`）；真实库迁移链上 `pick_sessions` 早已存在（v3 之前建），新库 / 旧库都会建出两个触发器（`pickReplyMarks.test.ts` 覆盖）。
- **区间解析对「日期样式」文本的容忍**：段内容里若出现 `2026-12-31` 这类日期，会被当作 `2026-12`（越界退化 → 不收 2026、收 12）——只在「要 / 要修 / 不要」段内才可能发生，客户手写里罕见；如后续在意可在区间正则排除「四位年份」。
- **`pickReplyMarks.test.ts` 恰 350 非空行**（贴新文件上限）：后续若要加用例需拆分或压缩。
- **flags 语义变化**：回传现在会同步 `items.flag`（keep 1 / reject -1 / fix 0），旧弹窗底部「不会动你自己的旗标」已改为新提示；只影响本单（本次 / 上次回传）涉及的照片，未涉及照片的旗标不动。4-A 项目进度「已选」（原片 `flag = 1`）由此自动反映客户「要」。
- **`13-pick-export-pdf` 仍带 0.0292% 文本差异**（既有日期文案问题，低于阈值）；`check:screenshots` 末尾清理仍被本机沙箱批量删除保护拦截（环境问题，`.smoke/` 已 gitignore）。
- **未做（按计划）**：补修队列独立查看页（留给 4-E）；`pickHtml.ts` 的回传说明文案未改（旧格式仍有效）；选片单未直接挂项目（配对走 `project_items` 全局查询）。

---

## 对后续批次的意义

- 批次 4：spike ✅ → 4-C ✅ → 4-A ✅ → 4-B ✅ → **4-D ✅**；只剩 **4-E 交付增强**（导出校验报告「成功 N / 跳过 M / 失败原因 / 写后回读」+ 项目一键打包交付）。
- 4-E 可直接使用：`items.flag = 1` 的成片（客户「要」的成片）作为交付包内容；`pick_reply_marks` 作为「同时挂原片与成片」的权威记录；补修队列（`fixQueue` / marks 推导）可在交付包里展示或作为待办清单。
- 当前测试基线 **80 文件 / 538 用例**；截图 **16 场景**（`16-reply-preview` 最新）。
