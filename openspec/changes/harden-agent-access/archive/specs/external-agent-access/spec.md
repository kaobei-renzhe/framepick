# Delta 规格 · external-agent-access（harden-agent-access）

> 变更类型：ADDED + MODIFIED。完整当前事实见 `openspec/specs/external-agent-access/spec.md`（现状：13 工具 = 7 读 + 6 写；默认只读；写开关点一下即生效；审计只显示最近 20 条；discovery 写入 `mode: 0o600` 仅对新建文件生效）。
> 状态：待施工（批次 5-C）。**默认只读不变**；写权限开启前应用内二次确认（UI 见 `workspace-ux` 域）；3 类破坏性写操作每次调用需应用内「允许这一次」确认（无法确认 → 新错误码 `confirm_denied` 403，不落库）；审计日志独立导出 `.jsonl`；discovery 文件（含 token）覆盖也收紧 `0o600`。

---

## ADDED Requirements

### Requirement: 破坏性写操作逐次确认（`policy.ts` + `confirm.ts` + `gateway.ts`）

- `isDestructiveWrite(toolName: string, args: unknown): boolean`（`src/main/agent/policy.ts`，纯函数）SHALL 仅对以下三类返回 `true`：
  - `set_note`（覆盖原备注）；
  - `save_smart_folder`（保存；同名会覆盖筛选条件 → 一律确认）；
  - `tag_photos` 且 `args.action === 'remove'`（移除标签）；
  - 其余（`set_rating` / `set_flag` / `add_to_folder` / `tag_photos` 非 `remove` / 所有读工具 / 未知工具 / 非对象 args）返回 `false`；
- `runToolCall`（`gateway.ts`）流程：`findAgentTool` → `authorize(tool, getAgentAccess())`（既有拒绝 `agent access disabled` / `forbidden: write disabled` **先于**确认，保持不变）→ 在 `withTimeout` 的任务内：若 `tool.level === 'write' && isDestructiveWrite(toolName, args)` → `await confirm({ tool: toolName, args })`；返回 `false` → `throw new AgentToolError('confirm_denied', 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许')`；否则执行 `callTool`；
- 缺省确认实现 `requestAgentConfirm({ tool, summary }, timeoutMs = AGENT_CONFIRM_TIMEOUT_MS)`（`src/main/agent/confirm.ts`）：
  - `AGENT_CONFIRM_TIMEOUT_MS = 20_000`；
  - 取 `BrowserWindow.getAllWindows()` 中 `!isDestroyed()` 的窗口；**无可用窗口 → 立即 `false`**；
  - `id = randomBytes(8).toString('hex')`；向所有可用窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`（`summary = summarizeArgs(args)`，≤200 字符、不含 token）；
  - 定时器超时 → 移出 pending 并 `resolve(false)`；
- `resolveAgentConfirm(id, allow): boolean`：命中 pending → 清定时器、移除、`resolve(allow)`、返回 `true`；未命中 → `false`；
- `cancelPendingAgentConfirms()`：全部 pending `resolve(false)`；`stopAgentGateway()` 开头调用（停止 / 重启网关时在途确认视为拒绝）；
- 注入（仅测试 / 同进程）：`startAgentGateway({ confirmTimeoutMs?, confirmWrite? })`（`confirmWrite: (req: { tool: string; args: unknown }) => Promise<boolean>` 缺省走 `requestAgentConfirm`）；
- 审计：确认被拒 / 超时 / 无窗口 / 网关取消 → `appendAudit({ ok:false, error: 'confirm_denied: …' })` 且工具未执行、库不变；允许且成功 → `ok:true`；
- 渲染层呈现（队列 Modal、按钮、`data-agent-confirm`）见 `workspace-ux` 域；主进程不感知渲染实现。

#### Scenario: 破坏性写需应用内确认

- **WHEN** `allowWrite=true`，外部调用 `set_note { id: 1, note: '新备注' }`
- **THEN** 网关向窗口发 `agent:confirm-request { id, tool: 'set_note', summary }`；未收到 `agent:confirm-response` 前不写库
- **WHEN** 渲染层回 `agent:confirm-response { id, allow: true }`
- **THEN** 工具执行成功（200），备注更新，审计 `ok:true`；`agent:confirm-response` 返回 `true`
- **WHEN** 回 `allow: false`（或 20 秒未响应 / 无可用窗口 / 网关被停止）
- **THEN** 返回 HTTP 403 `{ error: { code: 'confirm_denied', message: 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许' } }`；库不变；审计 `ok:false` 且 `error` 为该消息；`resolveAgentConfirm` 对未知 id 返回 `false`
- **WHEN** 调用 `set_rating` / `set_flag` / `add_to_folder` / `tag_photos { action: 'add' }`
- **THEN** 不发送 `agent:confirm-request`，直接执行（受既有 `authorize` 约束）
- **WHEN** 调用 `tag_photos { action: 'remove' }` 或 `save_smart_folder`
- **THEN** 发送 `agent:confirm-request`，确认后执行
- **WHEN** 未开写权限（`allowWrite=false`）调用 `set_note`
- **THEN** 直接返回 403 `forbidden: write disabled`（不发送确认请求）

### Requirement: 错误码 `confirm_denied` 与说明

- `AgentToolErrorCode`（`src/main/agent/errors.ts`）SHALL 追加 `'confirm_denied'`；`gateway.ts` `ERROR_STATUS` 加 `confirm_denied: 403`；错误消息契约固定为 `confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许`；
- 设置页错误码 chips（`AGENT_ERROR_CODES`）由 7 个增至 **8 个**（追加 `confirm_denied`）；`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'`；`explainAgentError` 对其映射为该文案（未知码回退「调用失败」不变）；
- 既有错误码与文案不变：`disabled`（`agent access disabled`）、`forbidden`（`forbidden: write disabled`）、`unknown_tool`、`invalid_params`、`not_found`、`timeout`、`internal`。

#### Scenario: 拒绝后的错误可解释

- **WHEN** 审计里出现 `error: 'confirm_denied: …'`
- **THEN** 最近调用列表 / tooltip 显示「破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）」；原始错误码保留在 tooltip 与高级设置 chips

### Requirement: 审计日志独立导出（`audit.ts` + `agent/ipc.ts` + 设置页）

- `audit.ts` 新增 `exportAudit(target: string): { bytes: number; count: number }`：
  - 读 `<userData>/agent-audit.jsonl`（不存在 → 空串）；
  - `writeFileSync(target, raw, 'utf8')`（写失败**抛出**，用户主动操作不静默）；
  - `bytes = Buffer.byteLength(raw, 'utf8')`；`count = raw.split(/\r?\n/).filter(l => l.trim()).length`（非空行数）；
  - **内容逐字节一致**（不解析 / 不改写 / 原样导出；不含 token 的既有约束不变）；
- IPC（`src/main/agent/ipc.ts` 的 `registerAgentHardeningIpc()`）：`agent:audit:export`：
  - `dialog.showSaveDialog({ title: '导出审计日志', defaultPath: join(app.getPath('documents'), \`framepick-agent-audit-${stamp}.jsonl\`), filters: [{ name: 'JSON Lines', extensions: ['jsonl'] }] })`（`stamp` 本地 `YYYYMMDD-HHmmss`）；
  - 取消 → `null`；成功 → `{ path, bytes, count }`（`AgentAuditExportResult`）；
- 根 `src/main/ipc.ts`：import 行合并追加 `; import { registerAgentHardeningIpc } from './agent/ipc'`；注册行追加 `; registerAgentHardeningIpc()`（**非空 1599 持平，0 新行**）；既有 `agent:access:*` / `agent:audit:recent` / `agent:mcp:snippet` 不改；
- `preload`（**366 持平**）：`agentAuditExport` / `agentConfirmResponse` / `onAgentConfirmRequest`（订阅 `agent:confirm-request` 并返回退订）；`shared/types.ts`（**1307 持平**）：`AgentConfirmRequest { id; tool; summary }`、`AgentAuditExportResult { path; bytes; count }` 与 `Api` 三方法；
- 界面按钮 / 文案见 `workspace-ux` 域（`AgentAuditSection` 顶部「导出审计日志…」+ 成功 `已导出到 path（size · N 条）` / 失败 `导出失败：…`）。

#### Scenario: 导出内容与本地审计一致

- **WHEN** 本地审计有 2 条有效 JSONL 与 1 条坏行（非空），点「导出审计日志…」并选保存位置
- **THEN** 生成 `framepick-agent-audit-<stamp>.jsonl` 与本地文件逐字节一致，返回 `{ path, bytes, count: 3 }`；界面提示 `已导出到 <path>（<size> · 3 条）`
- **WHEN** 还没有任何调用记录时导出
- **THEN** 写出空文件，返回 `{ path, bytes: 0, count: 0 }`，提示 `已导出到 <path>（0 B · 0 条）`
- **WHEN** 在保存框点取消
- **THEN** 返回 `null`，不写文件、不显示提示

### Requirement: discovery（token）文件权限 0o600（`discovery.ts` + `gateway.ts`）

- `discovery.ts` 新增 `writeDiscoveryFile(file: string, data: AgentGatewayDiscovery): void`：
  - `mkdirSync(dirname(file), { recursive: true })`；
  - `writeFileSync(file, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 })`；
  - `try { chmodSync(file, 0o600) } catch { /* Windows 无 POSIX 权限位，忽略 */ }` —— **覆盖既有文件（如崩溃遗留的 0644）也收紧到 0o600**；
- `gateway.ts` 的 `startAgentGateway` 改调 `writeDiscoveryFile(agentDiscoveryPath(), { port: boundPort, token })`；文件内容格式 `{ port, token }`（2 空格缩进）不变；`readDiscovery` / `resolveUserDataDir` 不变；token 仍不写日志 / 审计 / 工具结果；
- POSIX（mac / linux）验收：新写与覆盖既有 0644 文件后 `statSync(file).mode & 0o777 === 0o600`；Windows：无 POSIX 权限位（由用户目录 ACL 保护），`chmodSync` 失败忽略、测试仅断言内容与读写往返。

#### Scenario: 覆盖旧文件也收紧权限

- **WHEN** 目标路径已有 `agent-gateway.json`（POSIX 下 mode 0644），调用 `writeDiscoveryFile`
- **THEN** 内容更新为新的 `{ port, token }` 且 mode 变为 `0600`；`readDiscovery` 能读回
- **WHEN** 目录不存在
- **THEN** 自动创建目录后写入

### Requirement: 写权限开启二次确认（行为口径）

- 外部写权限仍由 `AgentAccessSettings.allowWrite` 控制（默认 `false`，`enabled:false`）；主进程 `agent:access:set` 行为不变；
- 渲染层把「允许整理照片信息」从 `false` → `true` 时 SHALL 先展示应用内确认弹窗（`Modal`：标题「允许 AI 助手整理照片信息？」，正文说明 6 类写能力与边界——只改图库索引、不动原图、不写 XMP、不进撤销栈、每次调用记审计、破坏性操作逐次确认）；点「确认开启」才调 `agentAccessSet({ allowWrite: true })`；取消 / Esc / 遮罩不保存；
- 关闭写权限（`true` → `false`）与开启总开关（只读）不弹确认；**不提供「不再提示 / 总是允许」**（决策：保留该一次性应用内确认，每次从关到开都必须经用户确认）。

#### Scenario: 写开关关→开需确认

- **WHEN** 已开总开关（只读），点写开关
- **THEN** 弹确认弹窗；点「取消」→ 写开关保持关、未保存；再点写开关 → 点「确认开启」→ 调 `agent:access:set({ enabled: true, allowWrite: true })`，写开关变开
- **WHEN** 已开写权限，点写开关关闭
- **THEN** 直接保存 `allowWrite: false`，不弹确认

---

## MODIFIED Requirements

### Requirement: external-agent-access 域硬约束补充（批次 5-C）

- 硬约束 3「新增工具或调整等级须同步 `catalog.ts` 与规格；写工具必须过 `authorize`」补：**写工具还必须过破坏性确认判定**（`isDestructiveWrite` → `requestAgentConfirm`，无法确认拒绝）；
- 硬约束 6「不改 MCP 片段结构与权限闸」保持；补充：**错误码 8 个（+`confirm_denied`）、默认只读不变、不提供「总是允许」**；设置页既有「状态行零 IPC」「六 tab」「不显示 token」约束不变；
- 新增：`gateway.ts` ≤350 非空（现 313 → 加入确认逻辑后不得超 350）；`confirm.ts` / `agent/ipc.ts` / `features/agent/*` 新文件 ≤350；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平；`tools.ts` 442 / `catalog.ts` / `snippet.ts` / `settings.ts` / `db.ts` 0 diff。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `isDestructiveWrite` 全分支（policy.test ≥5）；`confirm.ts`（20s 超时 / 无窗口拒绝 / resolve / cancel）；`gateway.ts` 在 `authorize` 后、`withTimeout` 内确认（拒绝 / 超时 / 停止取消 → 403 `confirm_denied`、不落库、审计 ok:false；允许 → 成功）；`agent access disabled` / `forbidden: write disabled` 先于确认（gateway.test 新增 ≥6，改 1 处既有 404 子用例为非破坏性工具）。
- [ ] 审计独立导出：`exportAudit`（字节一致 / count=非空行数 / 空文件 / 写失败抛；audit.test ≥3）；`agent:audit:export` 保存框与取消；`AgentAuditSection` 按钮与提示；`settingsCopy.test` +≥2。
- [ ] discovery 0o600：`writeDiscoveryFile`（mkdir + mode + chmod 复核）；`gateway.ts` 改用；`discovery.test` ≥3。
- [ ] 错误码 / 文案：`errors.ts` `confirm_denied`；`ERROR_STATUS` 403；`AGENT_ERROR_CODES` 8 个；`AGENT_ERROR_LABELS.confirm_denied`；`AGENT_WRITE_CONFIRM_*` / `AGENT_AUDIT_EXPORT*` 进 `components/settings/copy.ts`。
- [ ] 行数与边界：`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平；`gateway.ts` ≤350；`tools.ts` 442 等 0 diff；无新依赖；`CURRENT_SCHEMA = 12`。
- [ ] 单测 88 文件 / ≥643 用例；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（19 场景）全绿。
