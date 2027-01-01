# Change 提案 · extend-pick-reply（批次 4-D：编号回传解析扩展——灵活格式 + 同时挂原片与成片 + 补修队列）

> 状态：**待施工**。建立日期：2027-01-01。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4 第 4 条；《拾帧_产品路线图_v0.1.md》Phase 2「编号回传解析」；《拾帧_吸引力判断一页纸》§六 ④⑤ + 落地分层（「加选反查原片待修队列」）。
> 批次 4 顺序：spike ✅ → 4-C ✅ → 4-A ✅ → 4-B ✅ → **4-D 本篇**（4-E 交付增强随后）。
> 基线：`feat/pc-local` @ 4-B 归档后 HEAD（`10bde26`）。
> 定位：客户从微信随手发回来的「要：3、7、12；要修：5；不要：2」「要：3-7」这类文本能直接解析；解析结果**同时落到原片与成片**（新表 `pick_reply_marks` + 同步 `items.flag`）；客户「成片加选」反查原片进**补修队列**；编号序列不变（`pick_items.seq`，HTML / PDF 同一序列）。

---

## ① Why（为什么改）

- 现有 `pickReply.ts` 只认 HTML 选片页「生成选片清单」的固定格式（`要的（N 张）：` / `要修的（N 张）：` / `不要的：其余` / `备注：`）——**4-C PDF 选片册封面教客户的是「要：3、7、12；要修：5；不要：2」**，现有解析器对 `要：` 这类不带「（N 张）」的写法完全不认；区间 `3-7`、顿号 / 分号分段、只有「不要：2」的显式拒收也都不支持。
- 4-A / 4-B 建好了项目内「原片 ↔ 成片」配对（`project_items.derived_from`），但回传结果只写 `pick_items.action`（只挂编号槽本身）；4-A 的项目进度「已选」= 原片 `flag = 1`，目前没有任何来源把客户「要」同步过去。
- 「客户在成片里加选 → 反查原片进补修队列」还没有落点。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/pickReplyMarks.ts`（≤350 非空） | `migrationV12(db)`：`pick_reply_marks` 表 + `idx_pick_reply_marks_item` + 触发器 `trg_pick_sessions_delete_marks` / `trg_items_purge_pick_reply_marks`；`resolveOriginalId`、`planReplyMarks`（只读：配对查找 + marks 计划 + `paired` 数 + 补修队列汇总）、`writeReplyMarks`（事务内重建本单 marks + 同步 `items.flag`） |
| `src/main/pickReply.ts` | `parsePickReply` 扩展（§3.1）：别名 `要 / 要的 / 要修 / 要修的 / 不要 / 不要的`（可带或不带「（N 张）」计数；全 / 半角冒号）；顿号 / 逗号 / 分号 / 空格 / 换行分隔；**区间 `3-7`**（`- ~ ～ — – 至`）；显式 `不要` 列表 → `reject`；`不要：其余` / `不要的：其余` / `其余不要` → `rejectRest`；备注不变；**旧 HTML 生成格式全部继续可用** |
| `src/main/pick.ts`（快照 **527** 持平） | `previewPickReply`：`unmatched` 纳入 `reject`；调 `planReplyMarks` 填 `paired` / `fixQueue`（不落库）；`applyPickReply`：仲裁 **fix > reject > keep**（`reject` 显式 + `rejectRest` 补其余）；同事务调 `writeReplyMarks`；返回扩展 `paired` / `fixQueue`。**非空行不增**（重逻辑放 `pickReplyMarks.ts`，等量置换） |
| `src/main/db.ts`（快照 **777** 持平） | `CURRENT_SCHEMA = 12`、`import { migrationV12 } from './pickReplyMarks'`、`MIGRATION_STEPS` 追加 v12（等量置换）；既有 schema 断言同步 12（`db.test.ts` / `cull/report.test.ts` / `projects/schema.test.ts` 等，数量不减） |
| `src/main/ipc.ts`（快照 **1599** 持平） | `pick:apply` 的 preview 白名单加 `reject`（1 行，等量置换）；无新通道 |
| `src/shared/types.ts`（**1307** 持平） | `PickFixQueueSummary { total; fix; keepRetouched }`；`PickReplyPreview` + `reject: number[]` / `paired?: number` / `fixQueue?: PickFixQueueSummary`；`PickApplyResult` + `paired?: number` / `fixQueue?: PickFixQueueSummary`（等量置换） |
| `src/renderer/src/components/PickImportDialog.tsx`（非快照，现 234 非空） | 预览卡：要 / 要修 / 不要 计数（含显式 + 其余）、`paired > 0` 行「同时挂到原片与成片：额外 N 张」、`fixQueue.total > 0` 行「补修队列 M 张原片（要修 a · 成片加选反查 b）」；提交启用条件纳入显式 `reject`；输入提示与底部提示文案更新；`SAMPLE` 追加新格式示例 |
| `src/renderer/src/features/shell/DeliverMode.tsx` | 回传应用后的 notice 追加（有值时）`· 同时挂到原片与成片 N 张` / `· 补修队列 M 张`（`App.tsx` 0 diff） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 新增 **`16-reply-preview`**（直插 fixture：选片单 6 张 + 项目内 3 张成片配对 → 交付 → 选片单子页签 → 「粘贴反馈」→ 输入示例 → 「解析」→ 截图预览卡）→ 共 **16 场景**；其余 15 场景 0 差异 |
| `tests/**` | `pickReply.test.ts` 扩 ≥10 新用例；新 `pickReplyMarks.test.ts` ≥12 用例（schema 12 / 备份兼容 / marks / 旗标 / 补修队列 / 预览估算 / 重传覆盖） |

**明确不做（硬边界）**：

- 不改 `pickHtml.ts`（HTML 页生成格式与代码不动；旧格式仍可解析）；不改 `pickbook/**`（PDF 封面说明已是新语法，天然兼容）；不改 `projects/**`（**只读** `project_items` 找配对，不改 projects 代码 / 不加 projects 通道）。
- 不改 `repo.ts` / `importer.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `cull/**` / `pickbook/**` / `App.tsx`（0 diff）/ `PickDelivery.tsx`（0 diff）/ `preload`（无新方法）/ `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`。
- **不改 `pick_sessions` / `pick_items` 表结构**（既有列语义不动）；只新增 `pick_reply_marks` 一张表（schema 12）。
- 不新增 IPC 通道 / 设置项 / 新依赖（`package*.json` 无 diff）；不做「补修队列」独立查看页（队列由 marks 推导，预览 / 应用结果给汇总；独立视图留给 4-E 交付增强）。
- 不写 `items.rating`、不写 XMP、不联网；`items.flag` 仅按 §3.4 规则同步（用户自己的旗标只在本单涉及范围内被更新）。
- 旧弹窗文案不做 i18n copy 化（沿用既有直写中文；i18n 预留只覆盖 `projects` 与 `pickbook` 新代码）。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 解析（`pickReply.ts`，纯函数）

1. **归一化**：全角数字 → ASCII（既有）。
2. **段落标签**（按出现位置切段；全 / 半角冒号 `：` `:` 都认；「（N 张）」计数**可选**，全 / 半角括号都认）：
   - 要：`要` / `要的`（可带「（N 张）」）—— 后面必须紧跟冒号（可隔空格 / 计数）；
   - 要修：`要修` / `要修的`；
   - 不要：`不要` / `不要的`；
   - 备注：`备注`；边界词：`【选片结果】`、`客户：`；
   - 「要的」不得误匹配「要修的」/「不要的」；`不要` 中的「要」不得被当成「要」段（负向 lookbehind 保留）。
3. **段内容取数**：从标签后到下一个标签 / 边界词 / 文本结尾。
   - **区间**：token 形如 `a-b`（连接符 `-` `~` `～` `—` `–` `至`，两侧可带空格）；两端都在 1..999 → 展开为 `min..max` 闭区间全部整数（倒写 `7-3` 等价 `3-7`）；任一端越界（≤0 或 >999）→ 退化为各自单个数字（各自 1..999 才收）；单段展开上限 999 个。
   - 其它分隔（顿号 `、`、中英文逗号 `,` `，`、分号 `;` `；`、空格、换行）一律当分隔；`（无）` / `(无)` 不产生编号。
   - 去重、升序（既有 `numbersIn` 行为）。
4. **不要段**：内容 trim 后为 `其余`（可带「的」）→ `rejectRest = true`（不把「其余」当编号）；段内其它数字 → 显式 `reject: number[]`；正文里出现 `其余不要` 也视为 `rejectRest = true`。
5. **备注**：保持现有「`备注：` 到结尾（截 1000）」；备注里的数字不混进编号。
6. 返回 `PickReplyPreview` 的解析部分：`{ keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }`（keep / fix / reject 保留**原始收集**，不做跨段仲裁——与既有测试一致；仲裁在 preview / apply 层做）。
7. **旧格式兼容**（既有 7 个用例不改）：「要的（3 张）：\n001, 012, 015\n\n要修的（1 张）：\n012、044\n\n不要的：其余\n\n备注：\n015 能不能再亮一点」→ `keep [1,12,15]`、`fix [12,44]`、`rejectRest true`、`note '015 能不能再亮一点'`。

**必须能解析的示例**：
- `要：3、7、12；要修：5；不要：2` → keep [3,7,12]、fix [5]、reject [2]
- `要：1-3、8；要修：9；不要：10` → keep [1,2,3,8]、fix [9]、reject [10]
- `要：3-7\n要修：12\n不要：其余`（分行）→ keep [3,4,5,6,7]、fix [12]、rejectRest true
- `不要：2、4；要：1、3`（顺序任意）→ keep [1,3]、reject [2,4]
- `要的（2 张）：003，005\n不要的（1 张）：008` → keep [3,5]、reject [8]
- `要：3~5 要修：7`（空格分段 + `~` 区间）
- `要：7-3`（倒写）→ [3,4,5,6,7]
- `要：0-5`（越界退化）→ keep [5]（0 忽略、5 单独收）
- `要：3-7；备注：5 号再亮一点` → 备注数字不进 keep

### 3.2 仲裁（`previewPickReply` / `applyPickReply` 共用；**fix > reject > keep**）

- `valid` = 本单 `pick_items.seq` 集合；
- `fix` = fix ∩ valid；`reject` = reject ∩ valid − fix；`keep` = keep ∩ valid − fix − reject；`rejectRest` → 未落入 fix / keep / reject 的编号全部 `reject`；
- `unmatched` = (keep ∪ fix ∪ reject 原始收集) − valid（升序去重）；
- 计数：`keep` / `fix` / `reject` 为最终落库数量（`reject` 含显式 + 其余）；`note` 原样；`received_at` / `updated_at` / `reply_count + 1` 同现状；
- **重传覆盖**：每次 apply 先清空本单 `pick_items.action`（NULL）与 `pick_reply_marks`（重建）——「未提到的编号回到待定」与现状一致。

### 3.3 配对（原片 ↔ 成片，只读 `project_items`，跨全部项目）

`pairedIds(itemId)`（去重，排除自身）：
- 若存在 `project_items(project_id=P, role='original', item_id=X)` → 同项目 `role='retouched' AND derived_from = X` 的全部 `item_id`；
- 若存在 `project_items(role='retouched', item_id=X, derived_from IS NOT NULL)` → 其 `derived_from`（原片 id）；
- 无项目关联 → 空。

### 3.4 落库（`applyPickReply` → `writeReplyMarks`，同一事务）

1. **`pick_items.action`**：先 `UPDATE pick_items SET action = NULL WHERE session_id = ?` → 写 `keep` / `fix` / `reject`（含 `rejectRest` 填剩余拒）。
2. **`pick_reply_marks`**（新表 `session_id, item_id, action, source, created_at`；`PK(session_id, item_id)`）：
   - 先读「上次本单 marks 涉及的全部 `item_id`」→ `DELETE FROM pick_reply_marks WHERE session_id = ?`；
   - 对每个最终有动作的编号（keep / fix / reject，含 `rejectRest` 产生的 reject）：
     - 写 `(session_id, slot item_id, action, source='slot', now)`；
     - 对 `pairedIds(slot item_id)` 每个 id：写 `(session_id, id, action, source='paired', now)`；
     - 同一 `(session_id, item_id)` 多个候选动作按 **fix > reject > keep** 合并一条；若该 id 自身是某编号槽 → `source='slot'`，否则 `'paired'`。
3. **同步 `items.flag`（同时挂原片与成片）**：
   - 先对「上次本单 marks 涉及的 item_id」置 `flag = 0`（清掉上次本单写入的旗标）；
   - 再按本次最终动作，对每个 slot 及其 paired 照片写 `flag`：`keep → 1`、`reject → -1`、`fix → 0`；
   - 未被本单（本次或上次）涉及的照片**不动**；不写 `rating`；不写 XMP；不联网。
4. 返回 `PickApplyResult`：`{ keep, fix, reject, unmatched, note, replyCount, paired, fixQueue }` —— `paired` = 本单 marks 中 `source='paired'` 条数；`fixQueue` 见 §3.5。
5. `previewPickReply(sessionId, text)`：同一套集合、配对与补修计算（`planReplyMarks` 只读，**不落库**）→ `{ ...parsed, unmatched, total, paired, fixQueue }`。

### 3.5 补修队列（`PickFixQueueSummary`，由 marks 推导，不另建表）

- `Q1`（要修）= `action='fix'` 的 marks 解析到原片：`resolveOriginalId(itemId)` —— 该 item 是原片（任一项目 `role='original'`）→ 自身；是成片（`role='retouched' AND derived_from IS NOT NULL`）→ 其全部 `derived_from`；无项目关联 → 自身；合并全部结果。
- `Q2`（成片加选反查）= `action='keep' AND source='slot'` 且该 slot 照片是成片（存在 `role='retouched' AND derived_from IS NOT NULL` 的 `project_items` 行）→ 其 `derived_from` 原片。
- `fixQueue = { total: |Q1 ∪ Q2|, fix: |Q1|, keepRetouched: |Q2| }`（去重；Q1/Q2 重叠时 `total < fix + keepRetouched`）。
- 说明：4-B 项目「待修」chip（原片尚无已配对成片）与「补修队列」（客户要修 / 成片加选反查的原片）是**两个概念**，互不替代；队列的独立查看页留给 4-E。

### 3.6 界面（`PickImportDialog.tsx` + `DeliverMode.tsx`）

- **预览卡**：
  - `✓ 要的 X 张`（最终 keep）、`要修 Y 张`（最终 fix）、`不要 Z 张`（最终 reject：显式 + 其余；Z=0 且 `!rejectRest` 时沿用「其余照片保持未处理」）；
  - `preview.paired > 0`：一行「同时挂到原片与成片：额外 N 张」（须含「原片」「成片」字样）；
  - `preview.fixQueue?.total > 0`：一行「补修队列 M 张原片（要修 a · 成片加选反查 b）」；
  - `unmatched` 与 `note` 显示同现状。
- **提交按钮启用条件**：`keep.length || fix.length || reject.length || rejectRest || note.trim()`（补上显式 reject）。
- **提示文案**：输入框下小字 →「只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认」；底部提示 →「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」；`SAMPLE` 保留旧格式并追加新格式示例（如 `要：1、3-4；要修：5；不要：6`）。
- **`DeliverMode.tsx` notice**（`onApplied` 的 `onNotify`）：原文案保留，追加 `paired > 0 → ' · 同时挂到原片与成片 N 张'`、`fixQueue.total > 0 → ' · 补修队列 M 张'`；`App.tsx` 0 diff。
- 弹层既有约束不变（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc 关闭、纯灰阶、L1 动效）。

### 3.7 截图（15 → 16 场景）

- 新增 **`16-reply-preview`**：直插 fixture（`pick_sessions` + `pick_items` seq 1..6 对应 6 张已有 fixture 照片；`projects` + `project_items` 使 seq 1 / 3 / 5 各配 1 张成片，如借用其它 fixture 照片作成片行）→ 交付 → 「选片单」子页签（`data-deliver-tab="sessions"`）→ 选中该单 → 点「粘贴反馈」→ 文本框输入 `要：1、3-4；要修：5；不要：6` → 点「解析」→ 等预览卡出现 → 截图。期望预览：要 3 张 / 要修 1 张 / 不要 1 张 / 同时挂到原片与成片 3 张 / 补修队列 1 张原片（要修 1 · 成片加选反查 0）。
- 其余 15 场景 0 差异；`manifest.json` 16 场景。

---

## ④ Acceptance Criteria（验收标准 · 13 条）

1. **解析扩展**：`pickReply.test.ts` 新增 ≥10 用例 —— 区间（`-` / `~` / `～` / `至` / 倒写 / 越界退化 / `1-999` 上限）、顿号 / 中英逗号 / 分号 / 空格 / 换行、别名 `要 / 要的 / 要修 / 要修的 / 不要 / 不要的`（带与不带「（N 张）」、全半角冒号）、同一行分号分段、`不要：2` 显式列表、`不要：其余` / `不要的：其余` / `其余不要`、全角数字、备注数字不混入；**既有 7 个用例不改且全过**。
2. **仲裁**：preview / apply 共用 **fix > reject > keep**；未提及回待定；`rejectRest` 补其余；`unmatched` 含三类越界编号；`received_at` / `reply_count` 同现状（`pickReplyMarks.test.ts` 断言）。
3. **schema 12**：`CURRENT_SCHEMA = 12`、`MIGRATION_STEPS` 连续 v12（`migrationV12` 在 `src/main/pickReplyMarks.ts`，`IF NOT EXISTS`）；`pick_reply_marks(session_id, item_id, action, source, created_at, PK(session_id,item_id))` + `idx_pick_reply_marks_item` + 触发器 `trg_pick_sessions_delete_marks` / `trg_items_purge_pick_reply_marks`；新库 / 旧库 11→12 / 重复迁移幂等；既有 schema 断言同步 12（数量不减）；备份兼容（schema 12 备份 verify / restore 保留 marks；schema 11 旧备份升 12）。
4. **配对落库（marks）**：apply 后 marks 行数 / 内容正确：slot 行 + paired 行（原片槽 → 全部已配对成片；成片槽 → `derived_from` 原片；多项目 union）；同一 `(session,item)` 多动作按 fix > reject > keep 合并；重传覆盖（先删本单旧 marks）；删除会话 / purge 照片由触发器清 marks（测试）。
5. **旗标同步**：apply 后 keep → 1、reject → -1、fix → 0（slot 与 paired 全部）；未提及且上次本单未涉及的旗标**不动**；重传后变「未提及」→ 清掉上次本单写入的旗标；`rating` 不变；无项目会话（无配对）只写 slot（测试）。
6. **补修队列**：fix（原片槽 / 成片槽反查原片）进 Q1；成片槽 keep 反查原片进 Q2；原片槽 keep 不计入 Q2；`fixQueue = { total = |Q1∪Q2|, fix = |Q1|, keepRetouched = |Q2| }`；无项目会话 Q1 = fix 槽照片（测试）。
7. **预览**：`previewPickReply` 返回 `reject` / `paired` / `fixQueue` 且与同输入 apply 后一致；**不落库**（调用前后 marks / flag / pick_items 无变化）（测试）。
8. **IPC / 类型**：`pick:apply` 透传 `reject`；`PickReplyPreview` / `PickApplyResult` / `PickFixQueueSummary` 类型就位；无新通道、`preload` 366 不变；`ipc.ts` 1599 持平；`types.ts` 1307 持平。
9. **行数 / 快照**：`db.ts` 777 / `pick.ts` 527 / `ipc.ts` 1599 / `types.ts` 1307 / `App.tsx` 2431（0 diff）/ `PickDelivery` 600（0 diff）持平；新文件 ≤350（`pickReplyMarks.ts`、`pickReplyMarks.test.ts`）；`--snapshot` 不上升；`check:architecture` 全绿。
10. **UI**：`PickImportDialog` 预览卡计数（要 / 要修 / 不要）、paired 行、补修队列行、显式 reject 可提交、提示与底部文案更新、`SAMPLE` 新格式示例；`DeliverMode` notice 追加；既有弹层约束不变。
11. **测试与守卫**：新增 ≥22 用例（parse ≥10 + marks / schema ≥12）；`npm test` 全过、总数只增（基线 79 文件 / 511 用例，报实际）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` 全绿。
12. **截图**：新增 `16-reply-preview`（16 场景）；其余 15 场景 0 差异；`update:screenshots` 后复跑 0 差异。
13. **走查与交付**：真机走查（有项目配对 + 无项目两单各回传一次「要：1、3-4；要修：5；不要：6」→ 预览计数 / 同步 / 补修队列 → 应用 → 项目进度「已选」变化（原片 & 成片 flag=1；已交付在标记后等于已选）→ 重传 `要：1` 后旧的 3/4/5/6 旗标清 0 → 查看 `pick_reply_marks` 与项目 chips）；交付说明（commit hash、文件、行数前后、测试数、截图归因、走查记录）；一个 commit（「批次 4-D」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：本地解析、不联网；规则公开（fix > reject > keep；旗标只在本单涉及范围内更新）；补修队列来源可解释。
- II 用户数据：不删 / 不改照片文件；`rating` 不动；用户自己的旗标只在「本单涉及的照片」内按规则更新（旧弹窗「不会动你自己的旗标」文案同步改写，见 §3.6）；`unmatched` 编号明确提示。
- III 迁移：`CURRENT_SCHEMA` 11 → 12 恰 +1，`migrationV12` 幂等；旧库向后兼容；备份兼容测试。
- IV 验证：纯函数单测 + SQLite 单测（marks / 旗标 / 队列 / 预览不落库）+ 截图 16 场景 + 守卫 + 真机走查。
- V 本地优先：零新依赖、零联网。
