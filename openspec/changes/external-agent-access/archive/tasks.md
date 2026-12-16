# 施工单 · external-agent-access（外部 Agent 接入：MCP 网关）

> 状态：**待施工**（proposal 定稿 2026-12-16；按 T1 → T25 顺序做，每项有完成条件）。
> 必读：`proposal.md`（尤其 ④ 工具清单、⑤ 权限分级、⑦ 决策记录）。
> 关键约束：只绑 `127.0.0.1`；外部进程**不直连 SQLite**；**不改 `CURRENT_SCHEMA`**；**不新增依赖**；不引入联网路径。

---

## ⓪ 前置 spike（决定 D8 的启动方式）

- [x] **T1 · `--mcp` 分流验证**：在 `src/main/index.ts` 最顶部（`app.whenReady` 之前）加 `process.argv.includes('--mcp')` 检测 → 进入 `runMcpStdio()` 占位（读一行 stdin、回一行 JSON-RPC 响应）并 `return`（**不创建窗口**）。分别验证：① `npm run dev -- --mcp`（或 electron-vite 等价命令）② 打包后 exe。完成条件：在交付说明里写明哪种可行——直接分流 or 备选 `ELECTRON_RUN_AS_NODE=1` 指向 `mcp-bridge.cjs`；后续 T17/T19 按结论实现（若走备选，`mcp-bridge.cjs` 作为构建产物加进 `electron-builder` 的 `extraResources`/`files`）。

## ① 共享类型与设置

- [x] **T2 · 类型**：`src/shared/types.ts` 新增 `AgentAccessSettings { enabled: boolean; allowWrite: boolean }`、`AgentAuditEntry { ts: number; tool: string; args: string; ok: boolean; durationMs: number; error?: string }`、`AgentToolInfo { name: string; description: string; level: 'read' | 'write' }`，并在 `window.api` 接口里补 4 个方法签名（见 T19）。
- [x] **T3 · 设置读写**：`src/main/settings.ts` 新增 `getAgentAccess(): AgentAccessSettings`（缺省 `{ enabled: false, allowWrite: false }`）与 `saveAgentAccess(next: AgentAccessSettings): void`，走现有 `readConfig` / `updateConfig`。完成条件：默认值断言（新配置读出全 false）。

## ② 工具层

- [x] **T4 · 注册表**：新增 `src/main/agent/tools.ts`：定义 `AgentTool { name; description(中文); level: 'read' | 'write'; inputSchema(JSON Schema object); handler(args) }`；导出 `listAgentTools()` 与 `callAgentTool(name, args)`。M1 **13 个**工具全部注册（7 读 + 6 写，见 proposal ④），工具名与描述写进常量表。
- [x] **T5 · 读工具**：`search_photos`（复用 `listItems(filter, offset, limit)`、`FilterState` 字段：`query` / `tagIds` / `folderId` / `minRating` / `flag` / `dir` / `dateFrom`/`dateTo` 若 FilterState 无对应字段则按 `mtime` 过滤——以现有 `listItems` 支持为准，不支持的条件如实写进描述）、`get_photo`（`getItem` + 标签/文件夹/EXIF 摘要）、`list_tags`（`listTags`）、`list_folders`（`listFolders`）、`list_smart_folders`（`listSmart`）、`stats_overview`（`stats`）、`find_duplicates`（`findDuplicates`，只读）。
  - 返回裁剪：`search_photos` → `{ total, items: [{ id, name, path, rating, flag, tags, width, height, takenAt }] }`；`limit` 默认 20、上限 50；`offset` ≥ 0。
- [x] **T6 · 写工具**：`tag_photos`（`setTag(ids, tagId, add)`；`create:true` 时按名称 `createTag`；`action: 'add' | 'remove'`）、`set_rating`（`bulkUpdate(ids, { rating })`，0–5 整数）、`set_flag`（`bulkUpdate(ids, { flag })`，把 `pick`/`reject`/`none` 映射到现有 `flag` 数值，无法映射就如实报错）、`set_note`（`bulkUpdate([id], { note })`，≤ 2000 字）、`add_to_folder`（`addToFolder(ids, folderId)`）、`save_smart_folder`（`saveSmart(name, filter)`，filter 只接受 `FilterState` 白名单字段）。
  - 全部 `ids` 长度 ≤ 200、去重、必须为正整数；不存在的 id 明确报错（列前 10 个）。
- [x] **T7 · 入参校验**：`validateAgentArgs(tool, raw)`：只允许 `inputSchema.properties` 里出现的字段（未知字段 → 拒绝）；按 `type` / `minimum` / `maximum` / `maxLength` / `maxItems` 校验；失败抛统一错误 `{ code: 'invalid_params', message }`。
- [x] **T8 · 不泄漏/不塞大对象**：结果不返回 base64、不读缩略图文件；`get_photo` 的 EXIF 只给摘要字段（≤ 20 个键）；`args` 摘要进审计前截断到 200 字符。

## ③ 权限与审计

- [x] **T9 · policy**：新增 `src/main/agent/policy.ts`：`authorize(tool: AgentTool, settings: AgentAccessSettings): void` —— 未 enabled → 抛 `agent access disabled`；`level === 'write'` 且未 `allowWrite` → 抛 `forbidden: write disabled`。完成条件：4 种组合（enabled × allowWrite × read/write）各有断言。
- [x] **T10 · audit**：新增 `src/main/agent/audit.ts`：`appendAudit(entry)` 追加一行 JSON 到 `path.join(app.getPath('userData'), 'agent-audit.jsonl')`；`recentAudit(limit = 20)` 读末尾 N 行（文件不存在返回 `[]`）；写失败只 `log.warn`；**不含 token**。

## ④ 网关（127.0.0.1）

- [x] **T11 · gateway**：新增 `src/main/agent/gateway.ts`：`node:http` `createServer` 监听 `127.0.0.1` 端口 0（随机）；token = `crypto.randomBytes(32).toString('hex')`（每次启动重新生成）；`Host` 头不是 `127.0.0.1:<port>` / `localhost:<port>` → `403`；`Authorization: Bearer <token>` 缺失/错 → `401`；请求体 > 64KB → `413`；路由：`GET /health` → `200 {}`，`POST /rpc` body `{ method: 'tools/list' | 'tools/call', params }`；`tools/call` 30s 超时 → `504`；`stopAgentGateway()` 关闭 server 并删 discovery 文件。
- [x] **T12 · discovery 文件**：gateway 启动时写 `path.join(app.getPath('userData'), 'agent-gateway.json')` = `{ port, token }`；停止/退出时删除。
- [x] **T13 · 生命周期**：在 `ipc.ts` 的 `library:open` / `library:create` / `agent:access:set` 与 `main/index.ts` 的 `before-quit` 调 `refreshAgentGateway()`：`enabled && 有打开的图库` → start（已在跑则重启）；否则 stop。
- [x] **T14 · gateway 测试**：`src/main/agent/gateway.test.ts`：错 token → 401、错 Host → 403、超大 body → 413、合法 token `tools/list` 返回 13 个、`tools/call` 转发成功与失败、**慢工具超时 → 504 timeout**（用 `startAgentGateway({ timeoutMs, callTool })` 注入 400ms 慢工具 + 30ms 超时；断言 `error.code === 'timeout'`、早于慢工具返回即收到 504、审计记 `ok:false` 且带超时原因）；用真实 `fetch` 对随机端口打（不 mock http）。

## ⑤ MCP stdio 桥

- [x] **T15 · 帧协议**：新增 `src/main/mcp/stdio.ts`：按行读 JSON-RPC 2.0（newline-delimited）——`initialize` 回 `{ protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'cunzhao', version } }`；`notifications/initialized` 不回包；`ping` 回 `{}`；`tools/list` 把 `listAgentTools()` 映射成 `[{ name, description, inputSchema }]`；`tools/call` 转 gateway `/rpc` 并把结果包成 `{ content: [{ type: 'text', text: JSON.stringify(result) }] }`，错误（含 policy 拒绝、参数错、gateway 不可达）包成 `{ isError: true, content: [...] }`；未知方法 `-32601`；JSON 解析失败 `-32700`。
- [x] **T16 · 读 discovery / 不可达提示**：桥从 `userData/agent-gateway.json` 读 port/token；文件不存在或连接被拒 → `tools/call` 返回可读错误（如「请先打开存照，并在 设置 → 外部 Agent 接入 中开启总开关」），不是裸 ECONNREFUSED。
- [x] **T17 · 入口切换**：按 T1 结论在 `src/main/index.ts` 接 `--mcp` 分流（或备选的 bridge 脚本）；stdout **只输出 JSON-RPC**，日志走 stderr 或 logger（不得污染 stdio）。
- [x] **T18 · mcp 测试**：`src/main/mcp/stdio.test.ts`：`initialize` / `ping` / `tools/list` / `tools/call` 成功 / `tools/call` 错误（mock gateway）/ 未知方法 / 坏 JSON。

## ⑥ IPC / preload / 设置页

- [x] **T19 · IPC**：`ipc.ts` 新增 4 个 handler：`agent:access:get` → `getAgentAccess()`；`agent:access:set` → `saveAgentAccess` + `refreshAgentGateway()` + `invalidate...`（如需）；`agent:audit:recent` → `recentAudit(20)`；`agent:mcp:snippet` → 返回 MCP 客户端配置 JSON 字符串（packaged：`execPath` + `--mcp`；dev：electron + 项目路径 + `--mcp`；按 T1 结论）。
- [x] **T20 · preload**：`src/preload/index.ts` 暴露 `agentAccessGet()` / `agentAccessSet(settings)` / `agentAuditRecent()` / `agentMcpSnippet()`（`contextBridge` + 与 T2 类型对齐）。
- [x] **T21 · 设置页「外部 Agent 接入」**：`SettingsDialog.tsx` 新小节：总开关（默认关）、「允许写入」子开关（默认关，总开关关时禁用）、只读提示、MCP 配置片段（`<pre>` + 复制按钮，复制成功走 notify）、最近调用列表（≤20 条：时间 / 工具 / 成功或失败 / 耗时 ms；空态文案）。沿用现有弹层样式与 `role="dialog"` 约束；不写 `aria-hidden`。
- [x] **T22 · 写后刷新**：写工具成功后走现有机制让界面刷新（`activeWindow()?.webContents.send('library:changed', …)` 或主进程广播 tick，二选一与现有代码一致）；不刷新全表也能接受的前提下，**验收要求在 2 秒内列表/计数更新**（见 AC6）。

## ⑦ 验证与收尾

- [x] **T23 · 单测补齐**：`agent/policy.test.ts`、`agent/tools.test.ts`（参数校验：未知字段、`limit` 超 50、`ids` > 200、`rating` 越界、`note` 超长 → `invalid_params`）；`agent/audit.test.ts`（追加/读最近/坏行跳过）。
- [x] **T24 · 全量验证**：`npm run typecheck`；`npm test` 全绿（基线 **47 文件 / 273 测试**，只增不减）；`npm run check:contrast`、`npm run check:ui-guards`、`npm run build` 通过。
- [x] **T25 · 提交**：`feat(agent): 外部 Agent 接入 —— MCP 网关与 M1 工具集`；交付说明附验收 12 条逐条对照。

---

## 施工边界（本 change 内不允许）

- 不改 `CURRENT_SCHEMA`（仍 9），不加迁移、不动 `db.ts` 的版本链。
- 不新增运行时依赖（`node:http` / `node:crypto` / `node:readline` 够用）；不引入联网路径。
- 不暴露 import / sync / relocate / delete / trash / restore / purge / export / XMP / LLM 调用类工具（M1 仅 13 个）。
- 不监听 `0.0.0.0`；token 不写日志、不进错误信息、不进审计。
- 不改既有 IPC 语义（只新增 `agent:*` 通道）；不改现有 LLM 路径。
- 不触碰 `override` / `override_at` / `override_model` 三列；不写 `quality_scores`。
- 不写 `inert` / `aria-hidden`（仓库硬规）。
