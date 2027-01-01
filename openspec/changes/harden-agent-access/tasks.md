# 施工单 · harden-agent-access（批次 5-C：MCP 权限收尾——写权限二次确认 + 破坏性写操作逐次确认 + 审计独立导出 + token 0o600）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/external-agent-access/spec.md`（网关 / 审计 / 片段 / 错误码 / 硬约束口径）、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 2 份 delta（`external-agent-access` / `workspace-ux`）。
> 基线：HEAD = **`53aa05d`**（5-B 归档后）；工作区干净。实际：`gateway.ts` 313 / `policy.ts` 18 / `errors.ts` 30 / `discovery.ts` 51 / `audit.ts` 64 / `tools.ts` 442 / `AgentPanel.tsx` 169 / `AgentAuditSection.tsx` 63 / `useAgentAccess.ts` 89 / `settings/copy.ts` 153 / `TitleBarWithModes.tsx` 48 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `SettingsDialog.tsx` 173；测试 **87 文件 / 624 用例**；截图 **18 场景**；`CURRENT_SCHEMA = 12`。
> 原则：默认只读不变；写开关关→开必须经应用内 `Modal` 二次确认（不提供「不再提示」）；破坏性写操作（`set_note` / `save_smart_folder` / `tag_photos action=remove`）每次调用都要应用内「允许这一次」确认（无法确认 → `confirm_denied` 403，不落库）；审计日志独立导出 `.jsonl`（逐字节一致）；discovery 文件覆盖也收紧 `0o600`；不改 `tools.ts` / `catalog.ts` / `db.ts` / `settings.ts` / `App.tsx`。
> 不做：新工具 / 新设置项 / 「总是允许」/ 诊断包改动 / 新依赖 / 联网 / 改 `tools.ts` `catalog.ts` `snippet.ts` `SettingsDialog.tsx` `App.tsx` `package*.json`。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`53aa05d`、工作区干净；记录行数（见上）；通读 `src/main/agent/{gateway.ts,policy.ts,errors.ts,discovery.ts,audit.ts}`、`src/main/agent/{gateway.test.ts,policy.test.ts,audit.test.ts}`、`src/main/ipc.ts`（合并 import 行 77 行附近、注册行 362 行附近、`agent:*` handlers 1526–1545）、`src/preload/index.ts`（`agentAccessGet…` 行 24）、`src/shared/types.ts`（`AgentAccessSettings` 1168 附近、`Api` 859 行）、`src/renderer/src/components/settings/{AgentPanel.tsx,AgentAuditSection.tsx,useAgentAccess.ts,copy.ts,shared.tsx}`、`src/renderer/src/components/ui/{Modal.tsx,SwitchRow*.tsx}`、`src/renderer/src/features/shell/TitleBarWithModes.tsx`、`scripts/check-screenshots.mjs`（18 场景结尾 880–930 行附近与 05/18 截图位置）。不改代码；记录写入交付说明。

## ① 主进程：分类 / 确认代理 / 网关

- [ ] **T2 · 改 `src/main/agent/policy.ts`（18 → ≤60）+ `errors.ts`（30 → ≤40）**：`policy.ts` 按 proposal §3.1 加 `isDestructiveWrite(toolName, args)`（只 `set_note` / `save_smart_folder` / `tag_photos` 且 `args.action === 'remove'` 为 true）；`authorize` 不动。`errors.ts`：`AgentToolErrorCode` 加 `'confirm_denied'`；消息契约 `confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许`。
- [ ] **T3 · 新建 `src/main/agent/confirm.ts`（≤120）**：按 proposal §3.2：`AGENT_CONFIRM_TIMEOUT_MS = 20_000`；`requestAgentConfirm({ tool, summary }, timeoutMs = AGENT_CONFIRM_TIMEOUT_MS): Promise<boolean>`（无可用窗口 → `false`；`id = randomBytes(8).toString('hex')`；向全部可用窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`；定时器超时 → 删 pending 并 resolve false）；`resolveAgentConfirm(id, allow): boolean`；`cancelPendingAgentConfirms()`。类型 `AgentConfirmRequest` 从 `../../shared/types` 引。
- [ ] **T4 · 改 `src/main/agent/gateway.ts`（313 → ≤350）**：`ERROR_STATUS` 加 `confirm_denied: 403`；`runToolCall` 在 `authorize` 后、`withTimeout` 的任务内、`callTool` 前：`if (tool.level === 'write' && isDestructiveWrite(toolName, args)) { const ok = await confirm({ tool: toolName, args }); if (!ok) throw new AgentToolError('confirm_denied', 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许') }`；`startAgentGateway(options)` 加 `confirmTimeoutMs?: number` / `confirmWrite?: (req: { tool: string; args: unknown }) => Promise<boolean>`（缺省 `confirm` 调 `requestAgentConfirm({ tool, summary: summarizeArgs(args) }, confirmTimeoutMs ?? AGENT_CONFIRM_TIMEOUT_MS)`）；`stopAgentGateway` 开头 `cancelPendingAgentConfirms()`；discovery 写入改 `writeDiscoveryFile(agentDiscoveryPath(), { port: boundPort, token })`（删掉原 `mkdirSync` / `writeFileSync`，注意 `mkdirSync` / `dirname` import 随之清理保持 ≤350）。

## ② 主进程：审计导出 / discovery 权限 / IPC

- [ ] **T5 · 改 `src/main/agent/audit.ts`（64 → ≤100）+ `discovery.ts`（51 → ≤85）**：
  - `audit.ts` 加 `exportAudit(target: string): { bytes: number; count: number }`（读 `auditFile()` 不存在 → `''`；`writeFileSync(target, raw, 'utf8')` 失败抛出；`bytes = Buffer.byteLength(raw, 'utf8')`；`count = raw.split(/\r?\n/).filter((l) => l.trim()).length`）；
  - `discovery.ts` 加 `writeDiscoveryFile(file: string, data: AgentGatewayDiscovery): void`（`mkdirSync(dirname(file), { recursive: true })` → `writeFileSync(file, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 })` → `try { chmodSync(file, 0o600) } catch { /* Windows 无 POSIX 位 */ }`）；`readDiscovery` / `resolveUserDataDir` 不动。
- [ ] **T6 · 新建 `src/main/agent/ipc.ts`（≤90）+ 改 `src/main/ipc.ts`（1599 持平）**：`registerAgentHardeningIpc()`：`agent:audit:export`（`dialog.showSaveDialog` 标题 `导出审计日志`、默认 `join(app.getPath('documents'), \`framepick-agent-audit-${stamp}.jsonl\`)`（本地 `YYYYMMDD-HHmmss`）、filters `[{ name: 'JSON Lines', extensions: ['jsonl'] }]`；取消 → `null`；成功 `{ path: picked.filePath, ...exportAudit(picked.filePath) }`）；`agent:confirm-response`（`(_e, id, allow) => resolveAgentConfirm(String(id ?? ''), Boolean(allow))`）。根 `ipc.ts`：合并 import 行追加 `; import { registerAgentHardeningIpc } from './agent/ipc'`；注册行追加 `; registerAgentHardeningIpc()`（0 新行，仍 1599）。
- [ ] **T7 · 改 `src/shared/types.ts`（1307 持平）+ `src/preload/index.ts`（366 持平）**：`AgentConfirmRequest { id: string; tool: string; summary: string }`；`AgentAuditExportResult { path: string; bytes: number; count: number }`；`Api` + `agentAuditExport` / `agentConfirmResponse` / `onAgentConfirmRequest`；preload 三方法（`agentAuditExport: () => ipcRenderer.invoke('agent:audit:export')`、`agentConfirmResponse: (id, allow) => ipcRenderer.invoke('agent:confirm-response', id, allow)`、`onAgentConfirmRequest`（`ipcRenderer.on('agent:confirm-request', handler)` + 退订，写法同既有 `on*`））——压行等量置换，列前后非空行。

## ③ 渲染层：确认宿主 / 设置页二次确认 / 审计导出

- [ ] **T8 · 新建 `src/renderer/src/features/agent/copy.ts`（≤60）+ `AgentConfirmHost.tsx`（≤140）+ 改 `features/shell/TitleBarWithModes.tsx`（48 → ≤52）**：按 proposal §3.2：
  - `AGENT_CONFIRM_COPY`：`title: 'AI 助手请求确认'`、`actions: { tag_photos: '移除照片标签', set_note: '覆盖照片备注', save_smart_folder: '保存或覆盖智能文件夹' }`、`body`（说明：外部 AI 助手请求执行破坏性操作；只改图库索引，不改原图、不写 XMP、不进撤销栈；只对这一次生效，不会记住「总是允许」）、`summaryLabel: '参数摘要'`、`deny: '拒绝'`、`allow: '允许这一次'`；
  - `AgentConfirmHost.tsx`：订阅 `onAgentConfirmRequest` → 队列入队；队首用 `Modal`（`open`、`title`、`onClose` → 拒绝）显示动作 + 说明 + `summary`；按钮「拒绝」（ghost）/「允许这一次」（primary）→ `void window.api.agentConfirmResponse(id, allow).catch(() => undefined)` → 出队；根节点 `data-agent-confirm`；新 tsx 无裸中文字面量；纯灰阶；
  - `TitleBarWithModes.tsx`：import + 在根 `div` 内渲染 `<AgentConfirmHost />`（不参与布局 / 不挡拖拽）；`App.tsx` 0 diff。
- [ ] **T9 · 改 `components/settings/copy.ts`（≤190）+ `useAgentAccess.ts`（89 → ≤160）+ `AgentAuditSection.tsx`（63 → ≤110）**：
  - `copy.ts`：加 `AGENT_WRITE_CONFIRM_TITLE` / `AGENT_WRITE_CONFIRM_BODY` / `AGENT_WRITE_CONFIRM_LIST`（6 类写能力：标签 / 星级 / 旗标 / 文件夹归属 / 备注 / 智能文件夹）/ `AGENT_WRITE_CONFIRM_CANCEL` / `AGENT_WRITE_CONFIRM_OK` / `AGENT_AUDIT_EXPORT` / `AGENT_AUDIT_EXPORTED(path, size, count)` / `AGENT_AUDIT_EXPORT_FAILED(message)`；`AGENT_ERROR_CODES` 增 `'confirm_denied'`；`AGENT_ERROR_LABELS.confirm_denied`；
  - `useAgentAccess.ts`：加 `agentAuditBusy` / `agentAuditMsg` / `agentAuditError` / `exportAgentAudit()`（`agentAuditExport()`；`null` 不提示；成功 `AGENT_AUDIT_EXPORTED(path, formatBytes(bytes), count)`；失败 `AGENT_AUDIT_EXPORT_FAILED(explainError(error))`）；
  - `AgentAuditSection.tsx`：props `{ entries, busy, msg, error, onExport }`；Section 内顶部加一行按钮 `导出审计日志…`（`disabled={busy}`、点击 `onExport`、`FileText` 或 `Download` 图标）+ 消息行（成功 `--accent-text` / 失败 `--danger-text`）；列表 / 空态不变。
- [ ] **T10 · 改 `components/settings/AgentPanel.tsx`（169 → ≤250）**：写开关 `SwitchRow` 的 `onChange`：`next === true` → `setWriteConfirmOpen(true)`（不直接保存）；`next === false` → `void changeAgentAccess({ allowWrite: false })`；新增写确认 `Modal`（标题 `AGENT_WRITE_CONFIRM_TITLE`、正文 `AGENT_WRITE_CONFIRM_BODY` + 6 类清单、按钮 `AGENT_WRITE_CONFIRM_CANCEL`（ghost → 关闭）/ `AGENT_WRITE_CONFIRM_OK`（`disabled={agentBusy}` → 关闭并 `void changeAgentAccess({ allowWrite: true })`））；取消 / Esc / 遮罩不保存；总开关不弹；无「不再提示」；把 `agentAuditBusy/Msg/Error/exportAgentAudit` 传给 `AgentAuditSection`。

## ④ 文档、测试、截图与回归

- [ ] **T11 · 改 `README.md` + `README.zh.md`**：AI 助手 / MCP 段落补：写权限开启前应用内二次确认；破坏性写操作（`set_note` / `tag_photos action=remove` / `save_smart_folder`）每次应用内确认（拒绝或 20 秒超时 → `confirm_denied`，403）；审计日志可「导出审计日志…」独立导出 `.jsonl`（逐字节一致、不含 token）；token 文件权限 POSIX 0600；不新增旧名「存照 / photocoffer」。
- [ ] **T12 · 单测（新增 ≥19；文件 87 → 88）**：
  - `src/main/agent/policy.test.ts`（+≥5）：`isDestructiveWrite` 全分支（见 §④.2）；
  - `src/main/agent/gateway.test.ts`：把既有写用例里的 `set_note { id: 404 }` 404 子用例改为 `set_rating { ids: [404], rating: 5 }`（仍 400 `not_found`、审计 `ok:false` 对应 tool 名同步）+ 新增 ≥6：`set_note`（有效 id）→ `state.sent` 收到 `agent:confirm-request`（`{ id, tool: 'set_note', summary }`）且未确认前备注未改 → `resolveAgentConfirm(id, true)` → 200、备注写入、审计 ok:true；`resolveAgentConfirm(id, false)` → 403 `confirm_denied`、备注不变、审计 ok:false；`startAgentGateway({ confirmTimeoutMs: 60 })` → `set_note` 无响应 → 403 `confirm_denied`（不落库）；`tag_photos` add 不发确认直接成功；`tag_photos` remove 发确认；`save_smart_folder` 发确认；`stopAgentGateway` 取消在途确认（pending 调用返回 `confirm_denied`）；
  - `src/main/agent/audit.test.ts`（+≥3）：`exportAudit` 无文件 → 空文件 `{ bytes: 0, count: 0 }`；有 2 条 + 1 坏行 + 空行 → 内容逐字节一致、`count = 非空行数`；目标不可写 → 抛出；
  - 新 `src/main/agent/discovery.test.ts`（≥3）：`writeDiscoveryFile` → `readDiscovery` 读回；覆盖既有文件后（`process.platform !== 'win32'`）`statSync(file).mode & 0o777 === 0o600`（win32 跳过 mode 断言并注释）；目录不存在自动创建；
  - `components/settings/settingsCopy.test.ts`（+≥2 断言）：`AGENT_WRITE_CONFIRM_TITLE` 存在且含「允许」；`AGENT_ERROR_LABELS.confirm_denied` 含「应用内确认」；`AGENT_ERROR_CODES` 含 `'confirm_denied'`。
  - 完成条件：`npm test` 全过、**88 文件 / ≥643 用例**（报实际）。
- [ ] **T13 · 截图 19 场景**：`scripts/check-screenshots.mjs` 按 proposal §3.5：18 截完后（设置仍开着）→ 点 `AI 助手接入` tab → 开总开关（等生效）→ 点写开关 → 等弹窗（`允许 AI 助手整理照片信息？`、`取消`、`确认开启`、6 类关键词）→ `waitStableText` + 移鼠标 + `settle` → 截图 `19-agent-write-confirm` → 点「取消」断言弹窗关闭且写开关 `aria-checked=false` → 关设置继续后续步骤；`SCENES` 追加 `19-agent-write-confirm`；`update:screenshots` 后复跑 `check:screenshots` **19 场景通过**（其余 18 场景 0 差异；`13` 既有日期差异）；`manifest.json` 19 场景；人工复核 `19-agent-write-confirm.png`。
- [ ] **T14 · 全套回归 + 走查 + 交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全过；行数与边界核对（proposal §④.9）；按 proposal §④.12 真机走查（含用 `/rpc` 触发 `set_note` 拒绝 / 允许 / 超时、`tag_photos add/remove`、`save_smart_folder`、导出审计日志逐字节比对、默认只读）；交付说明：commit hash、文件、行数前后（快照 1599 / 366 / 1307 / 2431 持平 + 其余）、测试数、截图归因、走查记录；一个 commit（「批次 5-C」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `src/main/agent/tools.ts`（442 持平）/ `catalog.ts` / `snippet.ts` / `db.ts` / `settings.ts` / `pick*` / `pickbook/**` / `projects/**` / `delivery/**` / `metrics/**` / `cull/**` / `App.tsx`（2431 0 diff）/ `DeliverMode` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `SettingsDialog.tsx` / `diagnostic.ts` / `package*.json`。
- 不改 `AgentAccessSettings` 结构与默认值（`enabled:false / allowWrite:false`）；不加设置项；不加工具；不做「总是允许」；不改 `agent access disabled` / `forbidden: write disabled` 文案与优先级；不改 `agent:access:*` / `agent:audit:recent` / `agent:mcp:snippet` 行为；不把审计塞进诊断包。
- 快照文件非空行不增（`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431）；`gateway.ts` ≤350；`TitleBarWithModes` ≤70；新文件（`confirm.ts` / `agent/ipc.ts` / `features/agent/*` / `discovery.test.ts`）≤350；`components/settings/*` 每文件 ≤350。
- 新 tsx / 新 ts 无裸中文字面量（文案走 `copy.ts`）；弹层用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc）；纯灰阶、L1 动效、`prefers-reduced-motion`。
- 不建 `v*` tag、不 push、不归档；不在产品文案里承诺未验证能力。
