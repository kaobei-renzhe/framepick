# 规格 · external-agent-access（外部 Agent 接入）

> 当前事实规格（初稿，2026-12-16 归档时落定；2026-12-16 品牌更名后对外命名更新为 拾帧 / framepick）。拾帧以 MCP 网关向用户自己的 agent（WorkBuddy / Claude Code / Cursor / Trae 等）暴露 **M1 工具集（13 个）**。
> 来源 change：`openspec/changes/external-agent-access/`（施工 commit `6f3c360`）。

---

## ① 当前事实

### 设置与开关

- `AgentAccessSettings { enabled: boolean; allowWrite: boolean }`，存 `settings.ts`（`getAgentAccess` / `saveAgentAccess`），**两开关默认 `false`**。
- 设置页「设置 → 外部 Agent」：总开关、允许写入子开关（总开关关时禁用并淡化）、MCP 配置片段（可复制）、最近调用（≤ 20 条）。
- 总开关关：网关不监听任何端口（`refreshAgentGateway` 停止网关并删 discovery 文件）。

### 本机网关与鉴权（`src/main/agent/gateway.ts`）

- `node:http` 监听 `127.0.0.1` 随机端口；token = `crypto.randomBytes(32).toString('hex')`，每次启动重新生成。
- `Host` 头仅允许 `127.0.0.1:<port>` / `localhost:<port>` → 否则 **403**（先于鉴权）。
- `Authorization: Bearer <token>` 缺失/不匹配（`timingSafeEqual`）→ **401**。
- 请求体 > 64KB → **413**；未知路由 → **404**；`tools/call` 超时（默认 30s）→ **504**；未知工具 → **404**；`invalid_params` → **400**；`disabled` / `forbidden` → **403**。
- 路由：`GET /health` → `200 {}`；`POST /rpc` body `{ method: 'tools/list' | 'tools/call', params }`。
- discovery 文件：`<userData>/agent-gateway.json` = `{ port, token }`；启动写、停止删。`discovery.ts` 的 `resolveUserDataDir` / `readDiscovery` 供桥进程在 `ELECTRON_RUN_AS_NODE` 下还原同一 userData 路径。
- 生命周期：`refreshAgentGateway()` 在 `library:open` / `library:create` / `agent:access:set` 与 `before-quit` 调用：`enabled && 有打开的图库` → 启动（已在跑则重启换 token）；否则停止。

### MCP stdio 服务（`src/main/mcp/stdio.ts` + `bridge.ts`）

- **启动方式（T1 结论）**：Windows 上 Electron 主进程 `process.stdin` 会立刻 EOF，`--mcp` 直接分流不可用 → MCP 客户端用 **`ELECTRON_RUN_AS_NODE=1` 运行 `resources/mcp-bridge.cjs`**（开发期 `out/main/mcp-bridge.js`）。`electron.vite.config.ts` 增加 `mcp-bridge` 构建入口，`package.json → extraResources` 把 `out/main/mcp-bridge.js → resources/mcp-bridge.cjs` 与 `chunks/` 打进包；设置页配置片段由 `buildMcpClientConfig`（`snippet.ts`）按打包/开发两种路径生成。
- `src/main/index.ts` 收到 `--mcp` 参数：只往 stderr 打指引并 `exit(1)`（不再走分流）。
- 帧：按行 JSON-RPC 2.0；**stdout 只输出 JSON-RPC**，错误/日志走 stderr。
- 方法：`initialize`（回 `protocolVersion`、`capabilities.tools`、`serverInfo{ name: 'framepick', version }`）；`notifications/initialized` 不回包；`ping` 回 `{}`；`tools/list`；`tools/call`。
- 错误：未知方法 `-32601`；坏 JSON `-32700`；`tools/call` 的错误以 `{ isError: true, content: [{ type: 'text', text }] }` 返回；拾帧未开/网关不可达 → 可读中文提示（「请先打开拾帧，并在 设置 → 外部 Agent 接入 中开启总开关并打开图库」），不是裸 ECONNREFUSED。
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

### 写后界面刷新

- 写工具成功：`invalidateItemTotals()` + 向所有窗口 `library:changed` `{ added: 0, missing: 0 }`；渲染层对「计数全 0」的 `library:changed` 只刷新不弹 toast（`App.tsx`）。

### 边界与不变式

- **不改 schema**：`CURRENT_SCHEMA` 仍 9，`MIGRATION_STEPS` 无新增；**无新运行时依赖**。
- 只监听 `127.0.0.1`，不引入联网路径（仅 `http://127.0.0.1` 自环）。
- 不触碰 `override` / `override_at` / `override_model`、不写 `quality_scores`、不改磁盘原图。
- 新增 IPC（仅新增，不改既有语义）：`agent:access:get` / `agent:access:set` / `agent:audit:recent` / `agent:mcp:snippet`；preload：`agentAccessGet` / `agentAccessSet` / `agentAuditRecent` / `agentMcpSnippet`。
- 外部写入**不进** Ctrl+Z 撤销栈（2026-12-16 决策）；审计可追责。

---

## ② 硬约束

1. 网关只绑 `127.0.0.1`，不得监听 `0.0.0.0`；token 不进日志 / 错误 / 审计 / 工具结果。
2. 外部进程**不直连 SQLite**，只走运行中的主进程（写后靠 `library:changed` 刷新 UI）。
3. 新增工具或调整等级须同步 `catalog.ts` 与规格；写工具必须过 `authorize`。
4. 不暴露 L2 / L3：导入、同步、重定位、导出、XMP、删除 / 回收站 / 清除丢失记录、设置修改、LLM 调用。
5. 写工具只写图库索引（标签、星级、旗标、文件夹、备注、智能文件夹），永远不碰磁盘原图。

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
