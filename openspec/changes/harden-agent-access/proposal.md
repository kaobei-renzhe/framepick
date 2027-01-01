# Change 提案 · harden-agent-access（批次 5-C：MCP 权限收尾——写权限二次确认 + 破坏性写操作逐次确认 + 审计日志独立导出 + token 文件 0o600）

> 状态：**待施工**。建立日期：2027-01-01。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 5 第 4 条「MCP 权限收尾：默认只读保持不变；写工具 / 破坏性操作二次确认（应用内一次性提示是否保留）+ 审计日志独立导出；token 文件权限复核（0o600）」；《拾帧_产品路线图_v0.1.md》Phase 3「MCP 权限收紧：默认只读；破坏性工具二次确认 + 审计导出；token 文件权限」。
> 批次 5 顺序：5-A `enable-update-channel` ✅ → 5-B `add-local-metrics` ✅ → **5-C 本篇** → 5-D `harden-reliability`。
> 基线：`feat/pc-local` @ 5-B 归档后 HEAD（`53aa05d`）；测试 87 文件 / 624 用例；截图 18 场景；`CURRENT_SCHEMA = 12`。

---

## ① Why（为什么改）

- **默认只读已经成立**（`AgentAccessSettings { enabled:false, allowWrite:false }`），但「允许整理照片信息」开关**点一下就生效**——没有应用内二次确认；外部 AI 助手一旦拿到写权限，6 个写工具里**破坏性操作**（移除标签、覆盖备注、保存 / 覆盖智能文件夹）可以在用户完全不知情的情况下连续执行（外部写入不进撤销栈）。
- 审计日志目前只能在设置页看最近 20 条，**不能独立导出**（诊断包只收日志、不收审计）；用户 / 开发者无法把完整 JSONL 交出去排查。
- discovery 文件（含本机随机 token）写入用 `writeFileSync(..., { mode: 0o600 })`，但 Node 的 `mode` **只对新建文件生效**：崩溃遗留的旧文件（如 0644）被覆盖时权限不会收紧；macOS/Linux 上需要显式 `chmod` 复核。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/main/agent/policy.ts`（18 → ≤60 非空） | 新增纯函数 `isDestructiveWrite(toolName: string, args: unknown): boolean`（§3.1）：仅 `set_note`、`save_smart_folder`、`tag_photos` 且 `args.action === 'remove'` 为 true；其余（`set_rating` / `set_flag` / `add_to_folder` / `tag_photos` 非 remove / 读工具 / 未知工具 / 非对象 args）为 false。`authorize` 不变 |
| `src/main/agent/errors.ts`（30 → ≤40 非空） | `AgentToolErrorCode` 联合加 `'confirm_denied'`；错误文案契约 `confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许` |
| **新增** `src/main/agent/confirm.ts`（≤120 非空） | 本机确认代理：`AGENT_CONFIRM_TIMEOUT_MS = 20_000`；`requestAgentConfirm({ tool, summary }, timeoutMs?)` → Promise\<boolean\>（取 `BrowserWindow.getAllWindows()` 过滤 `!isDestroyed()`；**无窗口 → 立即 false**；生成 `id = randomBytes(8).toString('hex')`；向全部窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`；setTimeout 超时 → false）；`resolveAgentConfirm(id, allow): boolean`（存在 pending → 清定时器、resolve、true；否则 false）；`cancelPendingAgentConfirms()`（全部 resolve false，用于网关停止 / 重启） |
| `src/main/agent/gateway.ts`（313 → ≤350 非空） | `ERROR_STATUS` 加 `confirm_denied: 403`；`runToolCall` 在 `authorize(tool, getAgentAccess())` 之后、执行 `callTool` 之前（**包在 `withTimeout` 的任务内**）：若 `isDestructiveWrite(toolName, args)` → `await confirm({ tool: toolName, summary: summarizeArgs(args) })`（缺省 `requestAgentConfirm`，支持 `startAgentGateway({ confirmTimeoutMs?, confirmWrite? })` 注入）；返回 false → `throw new AgentToolError('confirm_denied', …)`（被 catch 记审计 `ok:false`、HTTP 403、不执行工具）；`startAgentGateway` 选项加 `confirmTimeoutMs?: number` / `confirmWrite?: (req: { tool: string; args: unknown }) => Promise\<boolean\>`；`stopAgentGateway` 调 `cancelPendingAgentConfirms()`；discovery 写入改用 `writeDiscoveryFile`（§3.4） |
| `src/main/agent/discovery.ts`（51 → ≤85 非空） | 新增 `writeDiscoveryFile(file: string, data: AgentGatewayDiscovery): void`：`mkdirSync(dirname(file), { recursive: true })` → `writeFileSync(file, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 })` → `try { chmodSync(file, 0o600) } catch {}`（**覆盖既有文件也收紧到 0o600**；Windows 无 POSIX 权限位时 chmod 失败忽略）；`readDiscovery` 不变 |
| `src/main/agent/audit.ts`（64 → ≤100 非空） | 新增 `exportAudit(target: string): { bytes: number; count: number }`：读 `auditFile()`（不存在 → 空串）→ `writeFileSync(target, raw, 'utf8')`（写失败**抛出**）→ `bytes = Buffer.byteLength(raw, 'utf8')`、`count = raw.split(/\\r?\\n/).filter(l => l.trim()).length`（非空行数）；**不解析 / 不改写内容**（逐字节一致；本来就不含 token） |
| **新增** `src/main/agent/ipc.ts`（≤90 非空） | `registerAgentHardeningIpc()`：`agent:audit:export`（`dialog.showSaveDialog({ title: '导出审计日志', defaultPath: join(app.getPath('documents'), \`framepick-agent-audit-${stamp}.jsonl\`), filters: [{ name: 'JSON Lines', extensions: ['jsonl'] }] })`；取消 → `null`；成功返回 `{ path, bytes, count }`）；`agent:confirm-response`（`(_e, id, allow)` → `resolveAgentConfirm(String(id ?? ''), Boolean(allow))`，返回 boolean） |
| `src/main/ipc.ts`（**1599 持平**） | 合并 import 行追加 `; import { registerAgentHardeningIpc } from './agent/ipc'`；注册行追加 `; registerAgentHardeningIpc()`（0 新行）；既有 `agent:access:get/set` / `agent:audit:recent` / `agent:mcp:snippet` 不改 |
| `src/shared/types.ts`（**1307 持平**） | `AgentConfirmRequest { id: string; tool: string; summary: string }`；`AgentAuditExportResult { path: string; bytes: number; count: number }`；`Api` + `agentAuditExport: () => Promise\<AgentAuditExportResult \| null\>` / `agentConfirmResponse: (id: string, allow: boolean) => Promise\<boolean\>` / `onAgentConfirmRequest: (cb: (request: AgentConfirmRequest) => void) => () => void`（压行等量置换） |
| `src/preload/index.ts`（**366 持平**） | `agentAuditExport` / `agentConfirmResponse`（invoke）+ `onAgentConfirmRequest`（`ipcRenderer.on('agent:confirm-request')` 返回退订）；压行置换 |
| **新增** `src/renderer/src/features/agent/copy.ts`（≤60 非空） | `AGENT_CONFIRM_COPY`：标题 / 说明 / 动作中文（`tag_photos: '移除照片标签'`、`set_note: '覆盖照片备注'`、`save_smart_folder: '保存或覆盖智能文件夹'`，未知 tool 回退原 tool 名）/ 参数摘要标签 / 按钮 `拒绝` / `允许这一次` / 提示「只改图库索引，不改原图；不会记住「总是允许」」 |
| **新增** `src/renderer/src/features/agent/AgentConfirmHost.tsx`（≤140 非空） | 全局确认宿主（§3.2）：挂载订阅 `window.api.onAgentConfirmRequest`；**队列**逐个显示（`{ id, tool, summary }[]`，当前 = 队首）；`<Modal open title=… onClose=拒绝>`（`components/ui` 的 `Modal`：`role="dialog"` + `aria-modal` + 焦点循环 + Esc / 遮罩）；正文：动作中文 + 说明 + 参数摘要（`break-all` 可选中）+ 按钮「拒绝」（ghost）/「允许这一次」；点任一按钮 / 关闭 → `void window.api.agentConfirmResponse(id, allow)`（`catch` 忽略）并从队列移除；根节点 `data-agent-confirm`；纯灰阶、L1 动效 |
| `src/renderer/src/features/shell/TitleBarWithModes.tsx`（48 → ≤52 非空） | 渲染 `<AgentConfirmHost />`（与 `TitleBar` 同级、不占布局；Modal 自行 fixed 覆盖）；不挡菜单 / 拖拽；**`App.tsx` 2431 0 diff** |
| `src/renderer/src/components/settings/copy.ts`（153 → ≤190 非空） | 加 `AGENT_WRITE_CONFIRM_TITLE`（`允许 AI 助手整理照片信息？`）/ `AGENT_WRITE_CONFIRM_BODY`（说明：开启后外部 AI 助手可以修改 6 类图库信息——标签、星级、旗标、文件夹归属、备注、智能文件夹；只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计；移除标签 / 覆盖备注 / 保存或覆盖智能文件夹这类破坏性操作还会**每次**在应用内单独确认）/ `AGENT_WRITE_CONFIRM_CANCEL`（`取消`）/ `AGENT_WRITE_CONFIRM_OK`（`确认开启`）/ `AGENT_AUDIT_EXPORT`（`导出审计日志…`）/ `AGENT_AUDIT_EXPORTED(path, size, count)`（`已导出到 ${path}（${size} · ${count} 条）`）/ `AGENT_AUDIT_EXPORT_FAILED(message)`（`导出失败：${message}`）；`AGENT_ERROR_CODES` 增 `'confirm_denied'`（8 个 chips）；`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'` |
| `src/renderer/src/components/settings/useAgentAccess.ts`（89 → ≤160 非空） | 新增 `agentAuditBusy` / `agentAuditMsg` / `agentAuditError` 与 `exportAgentAudit()`（`window.api.agentAuditExport()`；`null`（取消）不提示；成功 `AGENT_AUDIT_EXPORTED(path, formatBytes(bytes), count)`；失败 `AGENT_AUDIT_EXPORT_FAILED(explainError)`）；其余（`changeAgentAccess` / `copyAgentSnippet`）不变 |
| `src/renderer/src/components/settings/AgentPanel.tsx`（169 → ≤250 非空） | 写开关 `SwitchRow` 的 `onChange`：`next === true` → 打开 `<Modal>` 写权限二次确认弹窗（`AgentWriteConfirmDialog`，§3.3：标题 / 正文 / 按钮「取消」「确认开启」；`agentBusy` 时禁用；确认 → `void changeAgentAccess({ allowWrite: true })` 并关闭；取消 / Esc / 遮罩关闭，开关保持关）；`next === false` 直接 `changeAgentAccess({ allowWrite: false })`（关闭不确认）；总开关（只读）不弹；**不提供「不再提示」**；把 `exportAgentAudit` / 状态传给 `AgentAuditSection` |
| `src/renderer/src/components/settings/AgentAuditSection.tsx`（63 → ≤110 非空） | props 变 `{ entries, busy, msg, error, onExport }`：Section「最近调用」内顶部一行 `Button`（`size="sm"` 图标 `FileText` 或 `Download`）：`AGENT_AUDIT_EXPORT`（`disabled={busy}`，点击 `onExport()`）+ 消息行（成功 `--accent-text` / 失败 `--danger-text`）；列表与空态不变 |
| `README.md` + `README.zh.md` | AI 助手 / MCP 段落补 3 条：开启「允许整理照片信息」前应用内二次确认；破坏性写操作（覆盖备注 `set_note` / 移除标签 `tag_photos action=remove` / 保存或覆盖智能文件夹 `save_smart_folder`）每次在应用内单独确认（拒绝或 20 秒未确认 → `confirm_denied`）；审计日志可在设置页「导出审计日志…」独立导出 `.jsonl`；token 文件权限 POSIX 0600（Windows 由用户目录 ACL 保护）；不新增旧名「存照 / photocoffer」 |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 新增 **`19-agent-write-confirm`**（§3.5）：18 截完后（设置开着、在关于 tab）→ 点 `AI 助手接入` tab → 开总开关（等开关生效）→ 点写开关 → 等写确认弹窗（标题 `允许 AI 助手整理照片信息？`、按钮 `取消` / `确认开启`）→ `waitStableText` + 移鼠标 + `settle` → 截图 → 点「取消」并断言弹窗关闭且写开关保持关 → 关设置继续后续场景；其余 18 场景 0 差异；`manifest.json` 19 场景 |
| `tests/**` | `policy.test.ts` +≥5；`gateway.test.ts` 改 1 处既有 404 子用例（`set_note` → `set_rating { ids:[404] }`，仍断 400 `not_found` 与审计 `ok:false`）+ 新增 ≥6；`audit.test.ts` +≥3；新 `discovery.test.ts` ≥3；`settingsCopy.test.ts` +≥2 断言（总新增 ≥19；文件 87 → 88） |

**明确不做（硬边界）**：

- **默认只读不变**：`getAgentAccess()` 默认 `enabled:false / allowWrite:false` 不改；`AGENT_TOOL_METAS` 13 工具（7 读 + 6 写）不改；`tools.ts`（442）/ `catalog.ts` / `snippet.ts` / `policy.ts` 的 `authorize` 语义与错误文案（`agent access disabled` / `forbidden: write disabled`）不改；写入仍只改图库索引、不动原图、不写 XMP、不进撤销栈。
- **不新增工具、不开放新能力**；不做「总是允许 / 本次会话记住」选项（破坏性操作逐次确认，不记忆）；不做「按工具类型开关」。
- 不改 `db.ts`（`CURRENT_SCHEMA` 仍 12）/ `settings.ts`（不加配置字段）/ `pick*` / `pickbook` / `projects` / `delivery` / `metrics` / `cull` / `App.tsx`（2431 0 diff）/ `DeliverMode` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `SettingsDialog.tsx`（173 0 diff）/ `package*.json`；不新增设置项；不引新依赖；不联网（确认走本机 IPC）。
- 不改诊断包（`diagnostic.ts`）：审计日志独立导出是单独入口，不进诊断 zip。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 破坏性写操作分类（`policy.ts`，纯函数）

```ts
export function isDestructiveWrite(toolName: string, args: unknown): boolean {
  if (toolName === 'set_note' || toolName === 'save_smart_folder') return true
  if (toolName === 'tag_photos') {
    return Boolean(args && typeof args === 'object' && (args as { action?: unknown }).action === 'remove')
  }
  return false
}
```

- 仅这三类：`set_note`（覆盖原备注）、`save_smart_folder`（保存；同名会覆盖筛选条件 → 一律确认）、`tag_photos` 且 `action === 'remove'`（移除标签）；
- `set_rating` / `set_flag` / `add_to_folder` / `tag_photos` 的 `add`（含缺省）/ 所有读工具 / 未知工具 / 非对象 args → `false`；
- 说明：`save_smart_folder` 新建同名不存在时也确认（简化判定、避免误覆盖既有条件）。

### 3.2 逐次确认链路（`agent/confirm.ts` + `gateway.ts` + `AgentConfirmHost`）

1. `runToolCall` 流程：`findAgentTool` → `authorize(tool, getAgentAccess())`（既有：总开关关 → `disabled`；写工具且 `allowWrite=false` → `forbidden: write disabled`，**先于确认**）→ `withTimeout(async () => { if (tool.level === 'write' && isDestructiveWrite(toolName, args)) { const ok = await confirm({ tool: toolName, args }); if (!ok) throw new AgentToolError('confirm_denied', 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许') } return callTool(toolName, args) }, timeoutMs, toolName)`；
2. 缺省 `confirm = (req) => requestAgentConfirm({ tool: req.tool, summary: summarizeArgs(req.args) }, confirmTimeoutMs ?? AGENT_CONFIRM_TIMEOUT_MS)`；`startAgentGateway` 选项可注入 `confirmWrite`（测试替身）与 `confirmTimeoutMs`（测试短超时）；
3. `requestAgentConfirm`：无可用窗口（`BrowserWindow.getAllWindows()` 过滤 `!isDestroyed()` 后为空）→ 立即 `false`；否则 `id = randomBytes(8).toString('hex')`，向**所有**可用窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`，挂 20s 定时器（超时 → 从 pending 删除并 `false`）；`resolveAgentConfirm(id, allow)`：命中 pending → 清定时器、删除、`resolve(allow)`、返回 `true`；未命中 → `false`；
4. `stopAgentGateway()` 在删 discovery 文件 / 关 server 前调 `cancelPendingAgentConfirms()`（所有 pending → `false` → 在途调用收到 `confirm_denied`）；
5. 渲染层 `AgentConfirmHost`（`TitleBarWithModes` 内渲染）：订阅 `onAgentConfirmRequest`；入队；队首用 `Modal` 展示：
   - 标题：`AI 助手请求确认`（`AGENT_CONFIRM_COPY.title`）；
   - 正文：动作中文（`AGENT_CONFIRM_COPY.actions[tool] ?? tool`）+ 说明（「外部 AI 助手正在请求执行破坏性操作：只改图库索引，不改原图、不写 XMP、不进撤销栈。只对这一次生效，不会记住「总是允许」。」）+ 「参数摘要：」+ `summary`（`break-all select-text`，`fs-1`）；
   - 按钮：「拒绝」（ghost → `agentConfirmResponse(id, false)`）/「允许这一次」（primary → `agentConfirmResponse(id, true)`）；关闭按钮 / Esc / 遮罩 → 视同拒绝；
   - 响应后从队列移除；队列非空继续显示下一条；`agentConfirmResponse` 失败静默（`catch` 忽略）；
   - 根节点带 `data-agent-confirm`（Modal 内容区）；纯灰阶；无新动效；文案全部 `features/agent/copy.ts`；
6. 审计：被拒 / 超时 / 无窗口 / 网关取消 → `record(false, message)`（`error` 为 `confirm_denied: …`）；允许并成功 → `record(true)`；审计 `args` 仍走 `summarizeArgs`（≤200 字符、不含 token）。

### 3.3 写权限开启二次确认（`AgentPanel`）

- 仅当「允许整理照片信息」从 `false` → `true` 时触发（`SwitchRow onChange(next)` 且 `next === true`）：不立刻调用 `changeAgentAccess`，而是 `setWriteConfirmOpen(true)`；
- 弹窗（`components/ui` 的 `Modal`，`showClose` 默认）：标题 `AGENT_WRITE_CONFIRM_TITLE`；正文 `AGENT_WRITE_CONFIRM_BODY` + 6 类写能力清单（标签 / 星级 / 旗标 / 文件夹归属 / 备注 / 智能文件夹）；按钮 `AGENT_WRITE_CONFIRM_CANCEL`（ghost，关闭）与 `AGENT_WRITE_CONFIRM_OK`（关闭弹窗并 `void changeAgentAccess({ allowWrite: true })`，`agentBusy` 时禁用）；Esc / 遮罩 / 关闭按钮 = 取消（写开关保持关，不保存）；
- `next === false` → 直接 `changeAgentAccess({ allowWrite: false })`（不弹）；总开关打开（只读）不弹；**无「不再提示」选项**（决策：保留该一次性确认，每次从关到开都必须经用户确认）；
- 弹窗打开时若开关状态被外部刷新仍以 `agentAccess.allowWrite` 为准（取消后保持 false）。

### 3.4 审计独立导出与 token 文件权限

- `audit.ts`：`exportAudit(target)` 见 §②（写失败抛出、内容逐字节一致、count = 非空行数）；`auditFile()` 保持 `<userData>/agent-audit.jsonl`；
- 新 IPC `agent:audit:export`（`src/main/agent/ipc.ts`）：保存框标题 `导出审计日志`；默认 `join(app.getPath('documents'), \`framepick-agent-audit-<YYYYMMDD-HHmmss>.jsonl\`)`（本地时间）；filters `[{ name: 'JSON Lines', extensions: ['jsonl'] }]`；取消 → `null`；成功 `exportAudit(picked.filePath)` 结果加 `path` 返回 `{ path, bytes, count }`；
- 新 IPC `agent:confirm-response`：`(_e, id, allow)` → `resolveAgentConfirm(String(id ?? ''), Boolean(allow))`；
- `discovery.ts`：`writeDiscoveryFile(file, data)`（`mkdirSync` + `writeFileSync` with `mode: 0o600` + `try { chmodSync(file, 0o600) } catch {}`）；`gateway.ts` 的 `startAgentGateway` 改调 `writeDiscoveryFile(agentDiscoveryPath(), { port: boundPort, token })`；
- 权限验收：POSIX（mac/linux）上新写或覆盖既有 0644 文件后 `statSync(file).mode & 0o777 === 0o600`；Windows 无 POSIX 位（`chmodSync` 抛错忽略），测试仅断言内容与读写往返（`process.platform === 'win32'` 时跳过 mode 断言并注释说明）。

### 3.5 截图（18 → 19 场景）

- 在 `18-about-metrics` 截图之后（设置弹层仍开着、当前在「关于」tab）：
  1. 点左侧导航 `AI 助手接入`（按文本定位）→ 等 `AGENT_ENABLE_LABEL`（`允许外部助手连接拾帧`）开关出现；
  2. 点总开关打开（`agent:access:set` 生效；等开关 `aria-checked=true` / 已开启态；若有确认类提示不涉及）；
  3. 点写开关（`允许整理照片信息`）→ 等写确认弹窗出现（`允许 AI 助手整理照片信息？` + 按钮 `取消` / `确认开启`）；
  4. 断言弹窗正文含 6 类写能力关键词（`标签`、`星级`、`旗标`、`文件夹归属`、`备注`、`智能文件夹`）→ `waitStableText` + 移开鼠标 + `settle` → 截图 **`19-agent-write-confirm`**；
  5. 点「取消」→ 等弹窗关闭且写开关仍为关（`aria-checked=false`）→ 按既有流程关闭设置继续后续场景；
- `SCENES` 追加 `19-agent-write-confirm`（description / state 写明步骤与断言）；其余 **18 场景 0 差异**（05-settings 仍默认外观 tab）；`manifest.json` 19 场景；
- 说明：新增弹窗仅交互触发，不进其它场景；`19` 背景为 AI 助手接入页（连接状态行「本机连接已就绪 · 还没有调用记录」确定性文案）；若出现 5-B 式 1px 子像素位差，按「两次独立运行 current 逐像素一致才可重录基线」处置并记录。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **写权限二次确认**：`AgentPanel` 写开关关→开先弹 `Modal`（标题 `允许 AI 助手整理照片信息？`、正文含 6 类写能力与边界、「取消」/「确认开启」）；确认才调 `changeAgentAccess({ allowWrite: true })`；取消 / Esc / 遮罩不保存且开关保持关；关→关不弹；总开关（只读）不弹；无「不再提示」；`agentBusy` 时按钮禁用。
2. **破坏性写分类**：`policy.ts` `isDestructiveWrite` 按 §3.1 实现；`policy.test.ts` 新增 ≥5 用例（`set_note` true / `save_smart_folder` true / `tag_photos remove` true / `tag_photos add` 与缺省 false / `set_rating`·`set_flag`·`add_to_folder`·读工具·未知工具·null args false）。
3. **逐次确认与错误码**：`confirm.ts`（`requestAgentConfirm` / `resolveAgentConfirm` / `cancelPendingAgentConfirms` / `AGENT_CONFIRM_TIMEOUT_MS = 20_000`）；`errors.ts` + `gateway.ts` `confirm_denied`（403）；`gateway.ts` 在 `authorize` 后、`withTimeout` 任务内、`callTool` 前确认；拒绝 / 超时 / 无窗口 / 停止网关 → `confirm_denied: …`（不执行、不落库、审计 `ok:false`）；允许 → 执行成功、审计 `ok:true`；`agent access disabled` / `forbidden: write disabled` 先于确认不变；`gateway.test.ts` 新增 ≥6 用例（确认请求事件发出且未确认前不落库 → resolve true 成功；resolve false → 403 `confirm_denied` 且库不变、审计 ok:false；短 `confirmTimeoutMs` 超时 → 403；`tag_photos add` 不弹确认直接成功；`tag_photos remove` / `save_smart_folder` 需确认；`stopAgentGateway` 取消在途确认）；既有 404 子用例改为 `set_rating { ids:[404] }`（非破坏性）并保持 400 `not_found` + 审计 ok:false。
4. **渲染层确认宿主**：`features/agent/AgentConfirmHost.tsx` + `copy.ts`（新 tsx 无裸中文字面量；队列逐个显示；`Modal` 的 role/aria/Esc；「拒绝」/「允许这一次」/ 关闭 / Esc / 遮罩 → `agentConfirmResponse(id, false|true)`；`data-agent-confirm`；纯灰阶）；挂 `TitleBarWithModes.tsx`（≤70 非空）；**`App.tsx` 2431 0 diff**。
5. **审计独立导出**：`audit.ts` `exportAudit`（无文件 → 空文件 bytes 0 count 0；有内容逐字节一致 & count=非空行数；写失败抛出）；`agent/ipc.ts` `agent:audit:export`（标题 / 默认名 / filter / 取消 null）；`useAgentAccess.exportAgentAudit()` + `AgentAuditSection` 头部按钮 `导出审计日志…` + 成功 / 失败消息；`audit.test.ts` 新增 ≥3 用例；`settingsCopy.test.ts` +≥2 断言（写确认标题 + `confirm_denied` 标签）。
6. **token 文件 0o600**：`discovery.ts` `writeDiscoveryFile`（mode 0o600 + `chmodSync` 复核，异常忽略）；`gateway.ts` 改调之；新 `discovery.test.ts` ≥3 用例（写入后 `readDiscovery` 读回；覆盖既有文件后 POSIX mode 0600 / win32 仅内容；目录不存在自动创建）。
7. **错误码 / 文案**：`errors.ts` 联合 + `ERROR_STATUS` + settings `AGENT_ERROR_CODES`（8 个）与 `AGENT_ERROR_LABELS.confirm_denied`；`AGENT_WRITE_CONFIRM_*` / `AGENT_AUDIT_EXPORT*` 进 `components/settings/copy.ts`；`features/agent/copy.ts` 承载确认宿主文案；新 tsx 无裸中文字面量。
8. **README 两版**：AI 助手 / MCP 段落补写权限二次确认、破坏性写操作逐次确认（含 `confirm_denied` 与 20 秒超时）、审计独立导出 `.jsonl`、token 文件 0600（POSIX）；两版信息一致；无旧名新增。
9. **IPC / 类型 / 行数**：新 `src/main/agent/ipc.ts` `registerAgentHardeningIpc()`；根 `ipc.ts` **1599 持平**（合并 import 行 + 注册行追加）；`preload` **366 持平**（+3 方法压行）；`types.ts` **1307 持平**（`AgentConfirmRequest` / `AgentAuditExportResult` + `Api` 3 方法）；`App.tsx` 2431 0 diff；`TitleBarWithModes` ≤70；`gateway.ts` ≤350；`policy.ts` ≤60 / `errors.ts` ≤40 / `discovery.ts` ≤85 / `audit.ts` ≤100 / `confirm.ts` ≤120 / `agent/ipc.ts` ≤90 / `features/agent/*` ≤140 / `AgentPanel` ≤250 / `AgentAuditSection` ≤110 / `useAgentAccess` ≤160 / `settings/copy.ts` ≤190；`tools.ts` 442 / `catalog.ts` / `snippet.ts` / `db.ts` / `settings.ts` / `SettingsDialog.tsx` / `package*.json` 0 diff。
10. **单测与守卫**：新增 ≥19 用例（policy ≥5 / gateway ≥6 / audit ≥3 / discovery ≥3 / settingsCopy ≥2）；`npm test` 全过（基线 87 文件 / 624 用例 → 期望 88 文件 / ≥643 用例，报实际）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上升）/ `build` 全绿。
11. **截图 19 场景**：新增 `19-agent-write-confirm`（§3.5；基线图人工复核：弹窗标题 / 6 类写能力 / 取消 / 确认开启，背景为 AI 助手接入页）；其余 18 场景 0 差异（`13-pick-export-pdf` 既有日期差异 <0.05%）；`update:screenshots` 后复跑 **19 场景通过**；`manifest.json` 19 场景。
12. **真机走查与交付**：① 新配置默认只读（`getAgentAccess()` → `enabled:false, allowWrite:false`）；开总开关不弹确认；点写开关弹确认 → 取消保持关 → 再确认开启成功；② 直接 POST `/rpc`（从 `agent-gateway.json` 读 port/token）或 MCP 客户端：`set_note` 弹「AI 助手请求确认」→ 拒绝 → 返回 403 `confirm_denied`、备注未变、审计 ok:false；再次调用 → 允许这一次 → 成功、备注更新、审计 ok:true；③ `tag_photos add` 不弹直接成功；`tag_photos remove` 弹确认；`save_smart_folder` 弹确认；④ 弹确认不点等 20 秒 → 超时拒绝（403 `confirm_denied`）；⑤ 设置页「导出审计日志…」→ 落盘 `.jsonl` 与 `userData/agent-audit.jsonl` 逐字节一致且不含 token；⑥ 重启前 / 退出时 discovery 文件被删除；POSIX 0600 由单测覆盖（Windows ACL 说明、mac 未实机注明）。交付说明：commit hash、文件、行数前后、测试数、截图归因、走查记录；一个 commit（「批次 5-C」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：权限边界（7 读 + 6 写 + 3 类破坏性操作逐次确认）在设置页、README 与规格中写清；错误码 `confirm_denied` 可解释；不记忆「总是允许」。
- II 用户数据：确认前后均只改图库索引、不动原图 / 不写 XMP / 不进撤销栈；默认只读不变；拒绝 / 超时不落库。
- III 迁移：不触 schema（12）与配置结构（`AgentAccessSettings` 不变）；`discovery` 文件格式不变。
- IV 验证：纯函数单测（policy）+ 网关 / 确认 / 审计 / discovery 单测 + 19 场景截图 + 守卫 + 真机走查（拒绝 / 允许 / 超时 / 导出 / 默认只读）。
- V 本地优先：确认走本机 IPC、零新依赖、零网络新增。
