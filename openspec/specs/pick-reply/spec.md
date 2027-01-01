# 规格 · pick-reply（编号回传解析与落库）

> 当前事实规格（2027-01-01 批次 4-D · `extend-pick-reply` 归档时建立）。
> 核心不变式：**编号 = `pick_items.seq`（HTML / PDF 同一序列）；解析层原样收集、preview / apply 层统一仲裁（fix > reject > keep）；回传结果同时挂原片与成片（`pick_reply_marks` + `items.flag`）；旗标只在本单（本次 / 上次回传）涉及的照片范围内更新；成片加选反查原片进补修队列。**

---

## ① 当前事实

### 解析（`src/main/pickReply.ts`，94 非空，纯函数）

- **段落标签**（`SECTION_RE` 全局按位置切段；全 / 半角冒号 `：` `:`；「（N 张）」计数可选、全 / 半角括号；负向 lookbehind 防「不要」里的「要」被当 keep）：`要` / `要的`（keep）、`要修` / `要修的`（fix）、`不要` / `不要的`（reject）、`备注`（note）；边界词 `【选片结果】`、`客户：`；「要的」不误匹配「要修的」/「不要的」。
- **段内容取数**（到下一个标签 / 边界词 / 结尾）：`collectNumbers` —— 正则 `(\d+)\s*(?:[-~～—–至]\s*(\d+))?`；单数字 / 区间均可；分隔符顿号、中英文逗号、分号、空格、换行皆可；`（无）` / `(无)` 剔除；去重升序；全角数字归一 ASCII（`normalizeDigits`）。
  - **区间**：两端都在 1..999 → 展开 `min..max` 闭区间全部整数（`7-3` 等价 `3-7`），单段上限 999 个（`lo + 998`）；任一端越界（≤0 或 >999）→ 退化为各自单个数字（各自 1..999 才收，如 `0-5` → `[5]`）。
- **不要段**：内容含 `其余`（可带「的」）→ `rejectRest = true`（「其余」不当编号，其余数字仍进 `reject`）；正文出现 `其余不要` 也视为 `rejectRest = true`；其它数字 → 显式 `reject: number[]`。
- **备注**：`备注：` 到结尾（trim；`（无）` / `(无)` → 空；截 1000）；备注里的数字不混进编号。
- `parsePickReply(text)` 返回 `{ keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }`：`keep / fix / reject` 为**原始收集**（去重升序，不跨段仲裁）。
- **旧 HTML 生成格式**（`要的（N 张）：\n001, 012… / 要修的（N 张）：… / 不要的：其余 / 备注：…`）保持完全兼容（`pickReply.test.ts` 既有 7 用例不改）。

### 仲裁与预览（`src/main/pickReplyMarks.ts` 的 `arbitrateReply` + `pick.ts` 的 `previewPickReply`）

- `valid` = 本单 `pick_items.seq`；`fix = fix ∩ valid`；`reject = reject ∩ valid − fix`；`keep = keep ∩ valid − fix − reject`；**优先级 fix > reject > keep**；`rejectRest` → 未落入 fix / keep / reject 的编号全部 `reject`；`unmatched` = (keep ∪ fix ∪ reject 原始收集 ∪ 传入 unmatched) − valid，升序去重。
- `previewPickReply(sessionId, text)`：`parsePickReply` → `arbitrateReply` → `planReplyMarks`（**只读**）→ 返回 `{ ...parsed（keep/fix/reject 为仲裁后）, unmatched, total: session.photo_count, paired, fixQueue }`；**不落库**。

### 配对（`pickReplyMarks.ts` 的 `pairedIds` / `resolveOriginalId`，只读 `project_items`）

- `pairedIds(itemId, db)`（跨全部项目、去重、排除自身、升序）：存在 `role='original'` 行 → 同项目 `role='retouched' AND derived_from = X` 的全部 `item_id`；存在 `role='retouched' AND derived_from IS NOT NULL` 行 → 其 `derived_from`；无项目关联 → `[]`。
- `resolveOriginalId(itemId, db)` → `number[]`：是原片（任一项目 `role='original'`）→ 含自身；是成片 → 其 `derived_from`；两者都无 → `[itemId]`。

### 落库（`applyPickReply` → `writeReplyMarks`，同一事务）

1. `pick_items.action`：先全清 NULL → 写 `keep` / `fix` / `reject`（含显式与 `rejectRest` 补的其余拒）；
2. **`pick_reply_marks`**（`session_id, item_id, action, source, created_at`，PK `(session_id, item_id)`）：读上次本单 marks 涉及 item → 删本单 marks → 对最终有动作的编号：`(slot item, action, 'slot')` + 对 `pairedIds(slot item)` 每个 `(id, action, 'paired')`；同一 item 多候选动作按 **fix > reject > keep** 合并一条（`PRIORITY`）；`source`：该 item 自身是编号槽 → `'slot'`，否则 `'paired'`；
3. **同步 `items.flag`**：先对上次本单 marks 涉及的 item `flag = 0`；再按本次 marks 写 `keep → 1`、`reject → -1`、`fix → 0`；未被本单（本次 / 上次）涉及的照片不动；不写 `items.rating`、不写 XMP；
4. 更新 `pick_sessions`：`received_at = now`、`client_note = note`、`reply_count + 1`、`updated_at = now`（**4-D 修正**：参数顺序 `.run(now, note, now, sessionId)`，旧代码为 `.run(now, note, sessionId, now)`）；
5. 返回 `PickApplyResult { keep, fix, reject, unmatched, note, replyCount, paired, fixQueue }`（`paired` = 本单 marks 中 `source='paired'` 条数）。

### 补修队列（`buildFixQueue`，由 marks 推导，不另建表）

- `Q1`（要修）= `action='fix'` 的 marks 经 `resolveOriginalId` 得到的原片集合；
- `Q2`（成片加选反查）= `action='keep' AND source='slot'` 且该槽照片是成片（存在 `role='retouched' AND derived_from IS NOT NULL` 的 `project_items` 行）→ 其 `derived_from` 原片集合；
- `PickFixQueueSummary = { total: |Q1 ∪ Q2|, fix: |Q1|, keepRetouched: |Q2| }`（重叠时 `total < fix + keepRetouched`）。
- 与 4-B 项目「待修」chip（原片尚无已配对成片）是两个概念，互不替代；独立查看页留待 4-E。

### 类型与通道

- `shared/types.ts`：`PickFixQueueSummary`、`PickReplyPreview { keep; fix; reject; unmatched; rejectRest; note; total; paired?; fixQueue? }`、`PickApplyResult { keep; fix; reject; unmatched; note; replyCount; paired?; fixQueue? }`。
- `pick:apply` IPC 的 preview 白名单透传 `reject`；**无新通道**、`preload` 不变、`ipc.ts` 1599 持平、`types.ts` 1307 持平、`pick.ts` 527 持平。

### 硬约束

1. 解析层只做「收集」：keep / fix / reject 原始数组不跨段去重；仲裁只在 `arbitrateReply`（preview / apply 共用）；旧 HTML 生成格式的既有用例不改。
2. 编号只认 1..999（`MAX_PHOTOS`）；无法识别 / 越界编号进 `unmatched` 交用户确认，不静默丢弃。
3. `previewPickReply` 与 `pick:preview` 不得写库（`pick_reply_marks` / `items.flag` / `pick_items.action` / `pick_sessions` 均不变）。
4. `items.flag` 同步规则：先清上次本单涉及 → 再写本次；只碰本单涉及照片；不写 `rating` / XMP；弹窗底部提示语须与规则一致（不再出现「不会动你自己的旗标」旧文案）。
5. `pick_reply_marks` 只由 `writeReplyMarks` 重建（先删本单再插）；删会话 / purge 照片由触发器（`trg_pick_sessions_delete_marks` / `trg_items_purge_pick_reply_marks`）清理；`trg_pick_sessions_delete_marks` 仅在 `pick_sessions` 存在时创建（兼容单测单独跑 `migrationV12`）。
6. 新文件 ≤350 非空（`pickReplyMarks.ts` 214、`pickReplyMarks.test.ts` 350 恰在上限）；快照文件非空行不增（`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600）。
7. 不改 `pickHtml.ts` / `pickbook/**` / `projects/**` 代码（只读 `project_items`）/ `repo.ts` / `importer.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `preload`；不新增依赖 / 设置项 / IPC 通道；旧弹窗文案沿用直写中文（不做 copy.ts）。

---

## ② 判定 / 验收

- [x] 解析扩展：`pickReply.test.ts` 21 用例（旧 7 不改 + 新 14：区间 `-`/`~`/`～`/`至`/倒写/越界退化、顿号/逗号/分号/空格/换行、别名带与不带「（N 张）」、同行分号分段、显式 `不要`、`不要：其余` / `其余不要`、全角、备注数字不混入）（2027-01-01 批次 4-D）。
- [x] 仲裁 fix > reject > keep / `rejectRest` 补其余 / `unmatched` 三类越界 / `received_at` 与 `reply_count` 更新 —— `pickReplyMarks.test.ts`（`replyCount: 1 → 2` 断言）（2027-01-01）。
- [x] Schema 12：`CURRENT_SCHEMA = 12`、v12 连续（`migrationV12` 在 `src/main/pickReplyMarks.ts`）；`pick_reply_marks` + `idx_pick_reply_marks_item` + 两触发器；新库 / 旧库 11→12 / 幂等；既有断言同步 12（`cull/report.test.ts`、`projects/schema.test.ts`、`projects/backup.test.ts`）；备份兼容（2027-01-01）。
- [x] marks：slot + paired（多成片 / 成片槽反查原片 / 多项目 union）、fix > reject > keep 合并、重传覆盖、删会话 / purge 清理（`pickReplyMarks.test.ts` 覆盖）（2027-01-01）。
- [x] 旗标同步：keep 1 / reject -1 / fix 0（slot 与 paired）、未涉及不动、重传清上次、无项目会话只写 slot、`rating` 不变（测试断言）（2027-01-01）。
- [x] 补修队列：Q1 / Q2 / 重叠 / 原片槽 keep 不计 Q2 / 无项目会话；`{ total, fix, keepRetouched }`（测试断言）（2027-01-01）。
- [x] 预览不落库且与 apply 一致（`pickReplyMarks.test.ts`）（2027-01-01）。
- [x] IPC / 类型：`pick:apply` 透传 `reject`；`preload` 0 diff；`ipc.ts` 1599 / `types.ts` 1307 持平（2027-01-01）。
- [x] 界面：`PickImportDialog` 预览卡（要 / 要修 / 不要 计数、配对同步行、补修队列行、显式 reject 可提交、提示与底部文案、`SAMPLE` 新格式）；`DeliverMode` notice 追加 —— 基线 `16-reply-preview.png` 人工复核（2027-01-01）。
- [x] 截图 16 场景：新增 `16-reply-preview`；复跑 16 场景通过（`16-reply-preview` 0 差异；`13-pick-export-pdf` 0.0292% 属既有日期问题）（2027-01-01）。
- [x] 守卫与回归：`typecheck` / `test` **80 文件 / 538 用例** / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（272 文件、快照 29）/ `build` 全过（2027-01-01）。
- [ ] **未做 / 留白**：补修队列独立查看页（4-E 未做，继续顺延；补修队列口径仍以预览 / 应用结果与项目「待修」chip 为准）；`pickHtml.ts` 回传说明文案未改（旧格式仍有效）；区间正则未排除日期样式（如 `2026-12-31` 在段内会退化出 `12`）；`pickReplyMarks.test.ts` 恰 350 非空行（后续扩需拆分）。
