# 规格 · external-agent-access（AI 助手接入 / 外部 Agent 接入）

> 当前事实规格（初稿，2026-12-16 归档时落定；2026-12-16 品牌更名后对外命名更新为 拾帧 / framepick；2026-12-31 批次 1 起界面与文档统一称「AI 助手接入 / AI 助手」，内部标识仍沿用 agent 命名）。拾帧以 MCP 网关向用户自己的 AI 助手（WorkBuddy / Claude Code / Cursor / Trae 等 MCP 客户端）暴露 **M1 工具集（13 个）**。
> 来源 change：`openspec/changes/external-agent-access/`（施工 commit `6f3c360`）；文案口径更新：`openspec/changes/refine-copy-and-naming/`（批次 1，`c52fb89`）；页面结构更新：`openspec/changes/add-ui-kit-and-settings-panels/`（批次 2-A，`4a27044`）。

---

## ① 当前事实

### 设置与开关

- `AgentAccessSettings { enabled: boolean; allowWrite: boolean }`，存 `settings.ts`（`getAgentAccess` / `saveAgentAccess`），**两开关默认 `false`**。
- 设置页「设置 → AI 助手接入」（设置六 tab 之一，label `AI 助手接入` / hint「外部助手连接拾帧图库」），三段结构（2026-12-31 批次 2-A）：**主区**（页面标题「让 AI 助手管理图库」；对照说明「这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。」；连接状态行；总开关「允许外部助手连接拾帧」（说明「打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。」）；写入子开关「允许整理照片信息」（总开关关时禁用并淡化；说明「允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。」；关闭时提示「当前仅可查看和搜索；整理类操作会被拒绝。」）；客户端入口 Trae / WorkBuddy / Codex / 其他支持 MCP 的客户端各一句）→ **高级设置（默认折叠）**（MCP 配置片段 + 复制、旧配置键 `cunzhao` 提示、本机通信说明、端口与 token 说明、换机说明、错误码 7 个 chips；**2027-01-01 批次 5-C：8 个 chips，含 `confirm_denied`**）→ **最近调用**（≤ 20 条，保留；**5-C：顶部加「导出审计日志…」按钮与提示行**）。面板实现在 `components/settings/AgentPanel.tsx` + `AgentAuditSection.tsx` + `agentConnection.ts` + `copy.ts`。
- 总开关关：网关不监听任何端口（`refreshAgentGateway` 停止网关并删 discovery 文件）。
- **界面文案口径（2026-12-31 批次 1）**：该页标题、开关、说明、空态、toast、tooltip 与提示消息统一称「AI 助手 / AI 助手接入」，不出现「外部 Agent」（内部代码标识、日志与注释不在此限）。说明必须与 `catalog.ts` 一致：13 工具 = 7 读 + 6 写；写工具只改图库索引（星级 / 旗标 / 标签 / 文件夹 / 备注 / 智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈、每次调用记审计；不提供导入 / 同步 / 删除 / 导出 / 文件读写 / 大模型调用。本页与大模型页是两条独立链路，不读取大模型页的 API Key / 模型配置 / 配额。最近调用空态：「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」
- **连接状态行（2026-12-31 批次 2-A，零 IPC）**：数据只来自现有 `agentAccessGet()`、`agentAuditRecent()` 与 `SettingsDialog` 既有 `library: string | null` prop（`deriveAgentConnection` 纯函数 + `agentConnection.test.ts`）；不新增 IPC、不显示 token / 端口、不联网。三态：`enabled=false` →「未开放外部连接」；`enabled=true` 且 `library=null` →「已开启，但需要先打开一个图库」；`enabled=true` 且已打开图库 →「本机连接已就绪 · 最近一次成功调用：HH:mm 工具名」（最近 20 条审计无成功记录时「本机连接已就绪 · 还没有调用记录」）。
- **片段口径**：MCP 客户端片段是 **stdio 启动配置**（`command` = 应用可执行文件，`args` = `mcp-bridge`，`env.ELECTRON_RUN_AS_NODE = 1`），不含 `127.0.0.1` / 端口 / token；token 不在界面显示（界面既有说明仅「网关端口与 token 每次启动都会重新生成，客户端配置不用改」）。

### 本机网关与鉴权（`src/main/agent/gateway.ts`）

- `node:http` 监听 `127.0.0.1` 随机端口；token = `crypto.randomBytes(32).toString('hex')`，每次启动重新生成。
- `Host` 头仅允许 `127.0.0.1:<port>` / `localhost:<port>` → 否则 **403**（先于鉴权）。
- `Authorization: Bearer <token>` 缺失/不匹配（`timingSafeEqual`）→ **401**。
- 请求体 > 64KB → **413**；未知路由 → **404**；`tools/call` 超时（默认 30s）→ **504**；未知工具 → **404**；`invalid_params` → **400**；`disabled` / `forbidden` / **`confirm_denied`（5-C）** → **403**。
- 路由：`GET /health` → `200 {}`；`POST /rpc` body `{ method: 'tools/list' | 'tools/call', params }`。
- discovery 文件：`<userData>/agent-gateway.json` = `{ port, token }`；启动写、停止删。`discovery.ts` 的 `resolveUserDataDir` / `readDiscovery` 供桥进程在 `ELECTRON_RUN_AS_NODE` 下还原同一 userData 路径。**5-C**：写入统一走 `writeDiscoveryFile(file, data)`（`mkdirSync` + `writeFileSync(..., { mode: 0o600 })` + `try { chmodSync(file, 0o600) } catch {}`；POSIX 上覆盖崩溃遗留的 0644 文件也会收紧到 0600；Windows 无 POSIX 位忽略，由用户目录 ACL 保护）。
- 生命周期：`refreshAgentGateway()` 在 `library:open` / `library:create` / `agent:access:set` 与 `before-quit` 调用：`enabled && 有打开的图库` → 启动（已在跑则重启换 token）；否则停止。

### MCP stdio 服务（`src/main/mcp/stdio.ts` + `bridge.ts`）

- **启动方式（T1 结论）**：Windows 上 Electron 主进程 `process.stdin` 会立刻 EOF，`--mcp` 直接分流不可用 → MCP 客户端用 **`ELECTRON_RUN_AS_NODE=1` 运行 `resources/mcp-bridge.cjs`**（开发期 `out/main/mcp-bridge.js`）。`electron.vite.config.ts` 增加 `mcp-bridge` 构建入口，`package.json → extraResources` 把 `out/main/mcp-bridge.js → resources/mcp-bridge.cjs` 与 `chunks/` 打进包；设置页配置片段由 `buildMcpClientConfig`（`snippet.ts`）按打包/开发两种路径生成。
- `src/main/index.ts` 收到 `--mcp` 参数：只往 stderr 打指引并 `exit(1)`（不再走分流）。
- 帧：按行 JSON-RPC 2.0；**stdout 只输出 JSON-RPC**，错误/日志走 stderr。
- 方法：`initialize`（回 `protocolVersion`、`capabilities.tools`、`serverInfo{ name: 'framepick', version }`）；`notifications/initialized` 不回包；`ping` 回 `{}`；`tools/list`；`tools/call`。
- 错误：未知方法 `-32601`；坏 JSON `-32700`；`tools/call` 的错误以 `{ isError: true, content: [{ type: 'text', text }] }` 返回；拾帧未开/网关不可达 → 可读中文提示（「请先打开拾帧，并在 设置 → AI 助手接入 中开启总开关并打开图库」），不是裸 ECONNREFUSED。
- 配置片段键名 `framepick`（旧版键名 `cunzhao` 的配置需重新复制）；`resolveUserDataDir()` 指向 `<appData>/framepick`。

### M1 工具集（13 个 = 7 读 + 6 写，`src/main/agent/catalog.ts` + `tools.ts`）

| 等级 | 工具 |
| --- | --- |
| read | `search_photos`、`get_photo`、`list_tags`、`list_folders`、`list_smart_folders`、`stats_overview`、`find_duplicates` |
| write | `tag_photos`、`set_rating`、`set_flag`、`add_to_folder`、`set_note`、`save_smart_folder` |

- 工具名英文 snake_case，description 中文；每个工具有 JSON Schema `inputSchema`。
- **不暴露**：import / sync / relocate / delete / trash / restore / purge / export / XMP / settings / LLM 调用（未知工具名 → `unknown_tool`）。
- 权限闸（`policy.ts`）：`enabled=false` → `agent access disabled`；`level='write'` 且 `allowWrite=false` → `forbidden: write disabled`。文案是对外契约，不要改写。

### 入参校验与结果裁剪

- `validateAgentArgs` 按 `inputSchema` 白名单：未知字段拒绝；`type` / `minimum` / `maximum` / `maxLength` / `maxItems` 校验；不合法抛 `invalid_params`，不落库。
- `search_photos`：`limit` 默认 20 / 上限 50；`offset ≥ 0`；支持 `query` / `tagIds` / `folderId` / `minRating` / `flag` / `dir` / 日期（→ mtime）/ 镜头 / 分页；返回 `{ total, items: [{ id, name, path, rating, flag, tags, width, height, takenAt }] }`。
- 写工具：`ids` ≤ 200、去重、正整数、不存在的 id 报错；`rating` 0–5 整数；`note` ≤ 2000 字。
- 不返回 base64 / 不读缩略图文件；`get_photo` 的 EXIF 只给摘要（≤ 20 键）。

### 审计（`src/main/agent/audit.ts`）

- 每次 `tools/call`（成功或失败）追加一行 JSON 到 `<userData>/agent-audit.jsonl`：`{ ts, tool, args, ok, durationMs, error? }`；`args` 摘要截断 ≤ 200 字符；**不包含 token**；写失败只 `log.warn`。
- `recentAudit(20)` 返回最近 20 条（新的在前）；设置页「最近调用」展示。
- **5-C `exportAudit(target)`**：读 `<userData>/agent-audit.jsonl`（不存在 → 空串）→ `writeFileSync(target, raw, 'utf8')`（写失败抛出）→ 返回 `{ bytes, count }`（`bytes = Buffer.byteLength(raw, 'utf8')`；`count = 非空行数`）；内容**逐字节一致**（原样导出、不解析不改写；不含 token）。
- **5-C IPC `agent:audit:export`**（`agent/ipc.ts` 的 `registerAgentHardeningIpc()`）：`dialog.showSaveDialog({ title: '导出审计日志', defaultPath: join(documents, \`framepick-agent-audit-<YYYYMMDD-HHmmss>.jsonl\`), filters: [{ name: 'JSON Lines', extensions: ['jsonl'] }] })`；取消 → `null`；成功 → `{ path, bytes, count }`（`AgentAuditExportResult`）；诊断包（`diagnostic.ts`）不收审计日志。

### 破坏性写操作逐次确认（2027-01-01 批次 5-C）

- `policy.ts` 纯函数 `isDestructiveWrite(toolName, args): boolean`：仅 `set_note`、`save_smart_folder`、`tag_photos` 且 `args.action === 'remove'` 为 `true`；其余（`set_rating` / `set_flag` / `add_to_folder` / `tag_photos` 非 `remove` / 读工具 / 未知工具 / 非对象 args）为 `false`；
- `gateway.ts` `runToolCall`：`findAgentTool` → `authorize(tool, getAgentAccess())`（既有 `agent access disabled` / `forbidden: write disabled` **先于**确认）→ 在 `withTimeout` 的任务内：若 `tool.level === 'write' && isDestructiveWrite(toolName, args)` → `await confirm({ tool, args })`（缺省 `requestAgentConfirm({ tool, summary: summarizeArgs(args) }, confirmTimeoutMs ?? AGENT_CONFIRM_TIMEOUT_MS)`）；`false` → 抛 `AgentToolError('confirm_denied', 'confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许')`（HTTP 403、不执行、不落库、审计 `ok:false`）；`true` → 执行 `callTool`（审计 `ok:true`）；
- `confirm.ts`（53 非空）：`AGENT_CONFIRM_TIMEOUT_MS = 20_000`；`requestAgentConfirm({ tool, summary }, timeoutMs?)`（`BrowserWindow.getAllWindows()` 过滤 `!isDestroyed()` 为空 → 立即 `false`；`id = randomBytes(8).toString('hex')`；向全部可用窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`；超时 → 移出 pending 并 `false`）；`resolveAgentConfirm(id, allow): boolean`（命中 → 清定时器、移除、resolve、`true`；未知 id → `false`）；`cancelPendingAgentConfirms()`（全部 `false`；`stopAgentGateway()` 开头调用，网关停止 / 重启时在途确认视为拒绝）；
- `startAgentGateway({ timeoutMs?, callTool?, confirmTimeoutMs?, confirmWrite? })`：`confirmWrite?: (req: { tool: string; args: unknown }) => Promise<boolean>` 仅测试注入用；`ERROR_STATUS.confirm_denied = 403`；
- 渲染层：`features/agent/AgentConfirmHost.tsx`（队列逐个 `Modal`，「允许这一次」/「拒绝」/ Esc / 遮罩 → `agent:confirm-response { id, allow }`；`data-agent-confirm`）挂 `TitleBarWithModes`（见 `workspace-ux` 域）；**不提供「总是允许 / 不再提示」**；
- 写权限开启二次确认（UI）：写开关关→开先弹 `Modal`（见 `workspace-ux` 域），确认才 `agent:access:set({ allowWrite: true })`；关闭与总开关不弹；默认只读（`enabled:false / allowWrite:false`）不变。

### 写后界面刷新

- 写工具成功：`invalidateItemTotals()` + 向所有窗口 `library:changed` `{ added: 0, missing: 0 }`；渲染层对「计数全 0」的 `library:changed` 只刷新不弹 toast（`App.tsx`）。

### 边界与不变式

- **不改 schema**：`CURRENT_SCHEMA` 仍 9，`MIGRATION_STEPS` 无新增；**无新运行时依赖**。
- 只监听 `127.0.0.1`，不引入联网路径（仅 `http://127.0.0.1` 自环）。
- 不触碰 `override` / `override_at` / `override_model`、不写 `quality_scores`、不改磁盘原图。
- 新增 IPC（仅新增，不改既有语义）：`agent:access:get` / `agent:access:set` / `agent:audit:recent` / `agent:mcp:snippet`；preload：`agentAccessGet` / `agentAccessSet` / `agentAuditRecent` / `agentMcpSnippet`。**5-C 追加**（`src/main/agent/ipc.ts` 的 `registerAgentHardeningIpc()`，根 `ipc.ts` 合并 import 行 + 注册行追加，1599 持平 0 新行）：`agent:audit:export`、`agent:confirm-response`（invoke）与事件 `agent:confirm-request`（主 → 渲染）；preload 366 持平：`agentAuditExport` / `agentConfirmResponse` / `onAgentConfirmRequest`；`types.ts` 1307 持平：`AgentConfirmRequest { id; tool; summary }`、`AgentAuditExportResult { path; bytes; count }` 与 `Api` 三方法；类型 `AgentToolErrorCode` 追加 `'confirm_denied'`。
- 外部写入**不进** Ctrl+Z 撤销栈（2026-12-16 决策）；审计可追责。

---

## ② 硬约束

1. 网关只绑 `127.0.0.1`，不得监听 `0.0.0.0`；token 不进日志 / 错误 / 审计 / 工具结果。
2. 外部进程**不直连 SQLite**，只走运行中的主进程（写后靠 `library:changed` 刷新 UI）。
3. 新增工具或调整等级须同步 `catalog.ts` 与规格；写工具必须过 `authorize`，**且破坏性写操作（5-C：`set_note` / `save_smart_folder` / `tag_photos action=remove`）必须再过逐次确认**（`isDestructiveWrite` → `requestAgentConfirm`；无法确认 → `confirm_denied` 403，不落库）。
4. 不暴露 L2 / L3：导入、同步、重定位、导出、XMP、删除 / 回收站 / 清除丢失记录、设置修改、LLM 调用。
5. 写工具只写图库索引（标签、星级、旗标、文件夹、备注、智能文件夹），永远不碰磁盘原图，也不写 XMP；外部写入不进 Ctrl+Z 撤销栈，每次调用记审计。
6. 用户可见称呼统一「AI 助手 / AI 助手接入」；边界文案只承诺 7 读 + 6 写的索引操作，不得承诺导出 / 交付 / 删除 / 修改原图 / 写 XMP 等未开放能力（否定式边界说明除外）；不得透露或显示 token；不改 MCP 片段结构与权限闸。
7. 页面保持「主区（标题 / 对照说明 / 连接状态行 / 两开关 / 客户端入口）→ 高级设置折叠 → 最近调用」的信息结构；**连接状态行零 IPC**（不得为此新增通道或读取端口 / token）；折叠用 `button[aria-expanded]` 等可访问实现，不得用 `aria-hidden` / `inert` 隐藏交互控件。
8. **权限收紧（5-C）**：默认只读（`enabled:false / allowWrite:false`）不变；写工具 / 破坏性操作**不可绕过确认**（拒绝、20 秒超时、无可用窗口、网关停止取消一律 `confirm_denied` 且不执行不落库）；**不提供「总是允许 / 不再提示」**；错误码固定 8 个（含 `confirm_denied`，文案 `confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许`）；写权限开启必须先经应用内二次确认（UI 见 `workspace-ux` 域）；审计导出逐字节一致且不含 token、不进诊断包；`writeDiscoveryFile` 为 discovery 唯一写入口（0o600 + `chmod` 复核；Windows 忽略）；不新增工具 / 设置项 / 依赖；`gateway.ts` ≤350 非空（现 338）；`tools.ts` 442 / `catalog.ts` / `snippet.ts` / `settings.ts` / `db.ts` 0 diff；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平。

---

## ③ 判定 / 验收

- [x] 两开关默认 `false`；总开关关时无监听、无 discovery 文件；调用返回 `agent access disabled`。
- [x] 网关 401（缺/错 token）/ 403（非本机 Host、写权限关）/ 413（> 64KB）/ 404（未知路由、未知工具）/ 504（超时）。
- [x] MCP：`initialize` / `tools/list`（13 个 + 合法 Schema）/ `tools/call` / 错误 `isError` / `-32601` / `-32700`；未开启时可读提示。
- [x] 7 个读工具不写库；6 个写工具落库；`allowWrite=false` 时写被拒且库不变。
- [x] 入参越界 / 未知字段 → `invalid_params` 且不落库。
- [x] 审计 JSONL：追加、最近 20 条、坏行跳过、200 字截断、不含 token。
- [x] 写后 `library:changed`（全 0 不弹 toast）2 秒内刷新。
- [x] 不改 `CURRENT_SCHEMA`；无新依赖；无联网路径。
- [x] `npm run typecheck`、`npm test`（53 文件 / 313 测试）、`check:contrast`、`check:ui-guards`、`build` 全绿。
- [x] 界面 / `stdio.ts` 提示消息 / 中英文 README 无「外部 Agent」旧称呼；`stdio.test.ts` 断言指向「设置 → AI 助手接入」并通过（2026-12-31 批次 1）。
- [x] AI 助手接入页与 README 边界文案与 `catalog.ts` 一致（13 = 7 读 + 6 写、只改索引、不动原图、不写 XMP、不进撤销栈、有审计；不提供导入 / 同步 / 删除 / 导出 / 文件读写 / LLM）；未重排控件、未加连接状态行、未改片段格式（2026-12-31 批次 1）。
- [x] 批次 2-A：主区为标题「让 AI 助手管理图库」+ 对照说明 + 连接状态行 + 总开关「允许外部助手连接拾帧」+ 写入开关「允许整理照片信息」+ 客户端入口（Trae / WorkBuddy / Codex / 其他）；高级折叠内保留片段 + 复制、旧键 `cunzhao` 提示、本机通信、端口/token、换机说明；空态文案为「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；页面零新增 IPC（`git diff` 无 main/preload/types）。
- [x] 批次 2-A：`deriveAgentConnection` 三态 + `findLastSuccess` + `formatClock` 以纯函数实现并有 `agentConnection.test.ts`；不显示 token / 端口实际值；状态行用 `role="status"` + `aria-live="polite"`，不只靠颜色表达。
- [x] 批次 5-C（`harden-agent-access`）：`isDestructiveWrite` 三分支（`policy.test.ts` +≥5）；`confirm.ts`（20s 超时 / 无窗口拒绝 / `resolveAgentConfirm` / `cancelPendingAgentConfirms`）；`gateway.ts` 在 `authorize` 后、`withTimeout` 内、`callTool` 前确认，拒绝 / 超时 / 停止取消 → 403 `confirm_denied` 不落库审计 `ok:false`，允许 → 成功审计 `ok:true`，`agent access disabled` / `forbidden: write disabled` 仍先于确认（`gateway.test.ts` 新增 ≥6，既有 404 子用例改为 `set_rating { ids:[404] }` 保持 400 `not_found`）；`exportAudit` 逐字节一致 + `count` = 非空行数（`audit.test.ts` +≥3）；`writeDiscoveryFile` 0o600 + `chmod` 复核（`discovery.test.ts` ≥3，win32 跳过 mode 断言）；`AGENT_ERROR_CODES` 8 个（+`confirm_denied`）、`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'`；`gateway.ts` 338 ≤350；`tools.ts` 442 等 0 diff；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平；`npm test` **88 文件 / 644 用例**；截图 19 场景（新增 `19-agent-write-confirm`；`18-about-metrics` 滚动竞态修复后重录基线）；README 两版补写权限二次确认 / 破坏性逐次确认 / 审计独立导出 / token 0600（2027-01-01）。
