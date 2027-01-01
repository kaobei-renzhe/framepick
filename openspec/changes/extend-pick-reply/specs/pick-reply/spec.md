# Delta 规格 · pick-reply（extend-pick-reply）

> 变更类型：**ADDED（新建能力域 pick-reply：选片回传解析与落库）**。完整当前事实见 `openspec/specs/pick-reply/spec.md`（归档时建立）。
> 状态：待施工（批次 4-D）。编号仍取 `pick_items.seq`（HTML / PDF 同一序列）；解析结果写入 `pick_items.action` + 新表 `pick_reply_marks`，并同步 `items.flag`（原片 ↔ 成片）；「成片加选」反查原片进补修队列。

---

## ADDED Requirements

### Requirement: 编号回传解析（`src/main/pickReply.ts`）

`parsePickReply(text)` SHALL 兼容旧 HTML 选片页生成格式并支持客户端灵活写法：

- **段落标签**（按出现位置切段；全 / 半角冒号 `：` `:` 都认；「（N 张）」计数可选、全 / 半角括号都认）：`要` / `要的`（keep）、`要修` / `要修的`（fix）、`不要` / `不要的`（reject）、`备注`（note）；边界词 `【选片结果】`、`客户：`；「要的」不得误匹配「要修的」/「不要的」；`不要` 里的「要」不得当作 keep 段；
- **段内容取数**：到下一个标签 / 边界词 / 结尾为止；分隔符顿号 `、`、中英文逗号 `,` `，`、分号 `;` `；`、空格、换行皆可；`（无）` / `(无)` 不产生编号；全角数字归一为 ASCII；
- **区间**：`a-b`（连接符 `-` `~` `～` `—` `–` `至`，两侧可带空格）；两端都在 1..999 → 展开 `min..max` 闭区间全部整数（倒写 `7-3` 等价 `3-7`），单段展开上限 999 个；任一端越界（≤0 或 >999）→ 退化为各自单个数字（各自 1..999 才收）；
- **不要段**：内容 trim 后为 `其余`（可带「的」）→ `rejectRest = true`（「其余」不当编号）；段内其它数字 → 显式 `reject: number[]`；正文出现 `其余不要` 也视为 `rejectRest = true`；
- **备注**：`备注：` 到结尾（截 1000）；备注里的数字不混进编号；
- 返回 `{ keep, fix, reject, unmatched: [], rejectRest, note, total: 0 }`：`keep / fix / reject` 保留**原始收集**（去重升序），不做跨段仲裁；**旧格式（要的（N 张）：/要修的（N 张）：/不要的：其余/备注）行为与既有 7 个用例完全一致**。

#### Scenario: 灵活格式与旧格式兼容

- **WHEN** 依次解析 `要：3、7、12；要修：5；不要：2`、`要：1-3、8；要修：9；不要：10`、`要：3-7\n要修：12\n不要：其余`、`要：0-5`、`要：3-7；备注：5 号再亮一点` 与旧格式文本
- **THEN** 分别得到 keep [3,7,12] / fix [5] / reject [2]；keep [1,2,3,8]；keep [3,4,5,6,7] / rejectRest true；keep [5]（0 忽略）；备注数字不进 keep；旧格式结果与既有断言逐项一致

### Requirement: 仲裁与预览（`previewPickReply`；**fix > reject > keep**）

- `valid` = 本单 `pick_items.seq`；`fix = fix ∩ valid`；`reject = reject ∩ valid − fix`；`keep = keep ∩ valid − fix − reject`；`rejectRest` → 未落入 fix / keep / reject 的编号全部 `reject`；
- `unmatched` = (keep ∪ fix ∪ reject 原始收集) − valid（升序去重）；
- `previewPickReply(sessionId, text)` SHALL 返回 `{ ...parsed, unmatched, total, paired, fixQueue }`：其中 `paired`（配对带出的照片数）与 `fixQueue`（补修队列汇总）由 `planReplyMarks` **只读**推算，**不得写库**（调用前后 `pick_reply_marks` / `items.flag` / `pick_items.action` 无变化）；
- 同一输入下，预览的 `keep / fix / reject / paired / fixQueue` 与 `applyPickReply` 落库后的最终结果一致。

#### Scenario: 预览与落库一致且不落库

- **WHEN** 对同一单同一文本先调 `previewPickReply` 再调 `applyPickReply`
- **THEN** 预览返回的 `reject` / `paired` / `fixQueue` 与 apply 后按 marks 计算的一致；预览调用前后三张表与 `items.flag` 无变化

### Requirement: 配对（原片 ↔ 成片，只读 `project_items`）

对 `item_id`，`pairedIds(itemId)` SHALL 为去重 union（排除自身）：

- 存在 `project_items(project_id=P, role='original', item_id=X)` → 同项目 `role='retouched' AND derived_from = X` 的全部 `item_id`；
- 存在 `project_items(role='retouched', item_id=X, derived_from IS NOT NULL)` → 其 `derived_from` 原片；
- 无项目关联 → 空；跨全部项目（不限于单一项目；选片单当前不直接挂项目）。

#### Scenario: 多成片与成片反查

- **WHEN** 原片 A 在项目 P 有 2 张已配对成片 R1/R2，成片 R3 的 `derived_from = B`
- **THEN** `pairedIds(A) = [R1, R2]`；`pairedIds(R3) = [B]`；`pairedIds(无关联照片) = []`

### Requirement: 回传落库——marks 表与旗标同步（`applyPickReply`）

`applyPickReply(sessionId, preview)` SHALL 在同一事务内：

1. **`pick_items.action`**：先全清 NULL → 写 `keep` / `fix` / `reject`（含 `rejectRest` 填剩余拒）；
2. **`pick_reply_marks`**（新表，schema 12）：先读「上次本单 marks 涉及的全部 `item_id`」→ `DELETE FROM pick_reply_marks WHERE session_id = ?` → 对每个最终有动作的编号（keep / fix / reject，含 `rejectRest` 产生的 reject）：写 `(session_id, slot item_id, action, source='slot', created_at)`；对 `pairedIds(slot item_id)` 每个 id 写 `(session_id, id, action, source='paired', created_at)`；同一 `(session_id, item_id)` 多个候选动作按 **fix > reject > keep** 合并一条（该 id 自身是某编号槽 → `source='slot'`，否则 `'paired'`）；
3. **同步 `items.flag`**：先对「上次本单 marks 涉及的 item_id」置 `flag = 0`；再按本次最终动作对每个 slot 及其 paired 照片写 `keep → 1`、`reject → -1`、`fix → 0`；未被本单（本次或上次）涉及的照片 SHALL NOT 被修改；不写 `items.rating`、不写 XMP；
4. 更新 `pick_sessions.received_at / client_note / reply_count + 1 / updated_at`（同现状）；
5. 返回 `PickApplyResult`：`{ keep, fix, reject, unmatched, note, replyCount, paired, fixQueue }`（`paired` = 本单 marks 中 `source='paired'` 条数）。

#### Scenario: 同时挂原片与成片、重传覆盖

- **WHEN** 选片单 seq 1..6 = 原片 A/B/C/D/E/F（A/C/E 各配 1 张成片 RA/RC/RE），回复 `要：1、3-4；要修：5；不要：6`，随后重传 `要：1`
- **THEN** 首次：`pick_items.action`：1/3/4 = keep、5 = fix、6 = reject、2 = NULL（待定）；marks = 5 条 slot 行（A keep / C keep / D keep / E fix / F reject）+ 3 条 paired 行（RA keep / RC keep / RE fix），`paired = 3`；`items.flag`：A=C=D=1、E=0、F=-1、RA=RC=1、RE=0、B 不动；`fixQueue = { total: 1, fix: 1, keepRetouched: 0 }`。重传后：旧 marks 全删，重建 `(A, keep, slot)` + `(RA, keep, paired)` 共 2 条、`paired = 1`；上次涉及的 8 张照片先清 flag=0 再写 A=RA=1（C/D/E/F/RC/RE 归 0，B 不动）；`fixQueue = { total: 0, fix: 0, keepRetouched: 0 }`

### Requirement: 补修队列（`PickFixQueueSummary`，由 marks 推导）

- `Q1`（要修）= `action='fix'` 的 marks 经 `resolveOriginalId` 解析出的原片（item 是原片 → 自身；是成片且有 `derived_from` → 原片；无项目关联 → 自身）；
- `Q2`（成片加选反查）= `action='keep' AND source='slot'` 且该槽照片是成片（存在 `role='retouched' AND derived_from IS NOT NULL` 的 `project_items` 行）→ 其 `derived_from` 原片；
- `fixQueue = { total: |Q1 ∪ Q2|, fix: |Q1|, keepRetouched: |Q2| }`（去重；重叠时 `total < fix + keepRetouched`）；
- 不另建表；与 4-B 项目「待修」chip（原片尚无已配对成片）互不替代。

#### Scenario: 成片加选反查

- **WHEN** 选片单槽 seq 2 是成片 R（`derived_from = O`），回复 `要：2`
- **THEN** marks：`(2, R, keep, slot)` + `(2, O, keep, paired)`；`fixQueue.keepRetouched = 1`、`total ≥ 1` 且包含 O；`flag`：R = 1、O = 1

### Requirement: 类型与 IPC 透传

- `shared/types.ts`：`PickFixQueueSummary { total; fix; keepRetouched }`；`PickReplyPreview` + `reject: number[]` / `paired?: number` / `fixQueue?: PickFixQueueSummary`；`PickApplyResult` + `paired?: number` / `fixQueue?: PickFixQueueSummary`；
- `pick:apply` IPC 的 preview 白名单 SHALL 透传 `reject`；**不新增 IPC 通道**、`preload` 不变；
- `types.ts` 1307 / `ipc.ts` 1599 / `pick.ts` 527 非空行不增。

#### Scenario: 类型与通道

- **WHEN** 渲染层把 preview（含 `reject`）传回 `pick:apply`
- **THEN** 主进程收到 `reject` 并参与仲裁与落库；无新通道、快照行数持平
