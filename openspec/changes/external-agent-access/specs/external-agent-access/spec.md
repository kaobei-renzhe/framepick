# Delta 规格 · external-agent-access（external-agent-access change）

> 变更类型：**ADDED**（新能力域，尚无既有 `openspec/specs/external-agent-access/spec.md`）。
> 状态：**待施工**（proposal 定稿 2026-12-16）。验收以本 delta + proposal ⑥ 为准。

---

## ADDED Requirements

### Requirement: 外部 Agent 接入设置

系统 SHALL 提供 `AgentAccessSettings { enabled: boolean; allowWrite: boolean }` 设置，持久化于现有配置存储（`settings.ts`），并在设置页提供「外部 Agent 接入」小节切换。两个开关 SHALL 默认 `false`。总开关为 `false` 时，本机网关 SHALL NOT 监听任何端口。

#### Scenario: 默认关闭

- **WHEN** 全新安装或从未开启过外部 Agent 接入
- **THEN** `getAgentAccess()` 返回 `{ enabled: false, allowWrite: false }`，没有端口监听，userData 下无 `agent-gateway.json`

#### Scenario: 总开关关闭时调用被拒

- **WHEN** 总开关为 `false`，外部进程尝试 `tools/call`
- **THEN** 返回明确错误 `agent access disabled`（不执行任何读写）

#### Scenario: 允许写入子开关默认关闭

- **WHEN** 用户只打开总开关、未勾「允许写入」
- **THEN** 只读工具可用；任一写工具调用返回 `forbidden: write disabled`，图库数据不变

---

### Requirement: 本机网关与鉴权

总开关打开且图库已打开时，主进程 SHALL 启动仅监听 `127.0.0.1` 的 HTTP 网关（端口随机），并在 `userData/agent-gateway.json` 写入 `{ port, token }`；token SHALL 每次启动随机生成、不得出现在日志/错误/审计/工具结果中。网关 SHALL 校验 `Host` 头（仅允许 `127.0.0.1:<port>` / `localhost:<port>`）与 `Authorization: Bearer <token>`；请求体上限 64KB。

#### Scenario: 非本机 Host 被拒

- **WHEN** 请求 `Host` 头不是本机地址（例如 `evil.example:1234`）
- **THEN** 返回 `403`，不处理请求体

#### Scenario: 缺/错 token 被拒

- **WHEN** 请求缺少 `Authorization: Bearer <token>` 或 token 不匹配
- **THEN** 返回 `401`

#### Scenario: 请求体过大被拒

- **WHEN** 请求体超过 64KB
- **THEN** 返回 `413`

#### Scenario: 关闭开关/退出后停止监听

- **WHEN** 用户关闭总开关或退出应用
- **THEN** 端口释放、`agent-gateway.json` 被删除

---

### Requirement: MCP stdio 服务

存照 SHALL 以 `--mcp` 模式（或经验证的 `ELECTRON_RUN_AS_NODE` 备选方式）提供 MCP stdio 服务端，按行处理 JSON-RPC 2.0，支持 `initialize`、`notifications/initialized`、`ping`、`tools/list`、`tools/call`；`tools/list` SHALL 返回 M1 全部工具（含 `name` / 中文 `description` / `inputSchema`）；`tools/call` SHALL 经本机网关转发；错误 SHALL 以 `isError: true` 的 content 返回；未知方法返回 `-32601`、坏 JSON 返回 `-32700`。`--mcp` 模式 SHALL NOT 创建窗口，stdout 只输出 JSON-RPC。

#### Scenario: 握手与工具列表

- **WHEN** MCP 客户端发送 `initialize`，随后 `tools/list`
- **THEN** 返回协议版本、`serverInfo.name = "cunzhao"`、`capabilities.tools`；工具列表含 13 个 M1 工具且每个有合法 JSON Schema

#### Scenario: 存照未开启时给可读错误

- **WHEN** 存照未运行、或总开关未打开、或未打开图库，客户端调 `tools/call`
- **THEN** 返回 `isError: true` 且文本可读（提示先打开存照并开启「外部 Agent 接入」），不是裸连接错误

---

### Requirement: M1 工具集

系统 SHALL 暴露 13 个工具：只读 7 个（`search_photos`、`get_photo`、`list_tags`、`list_folders`、`list_smart_folders`、`stats_overview`、`find_duplicates`）与低级写 6 个（`tag_photos`、`set_rating`、`set_flag`、`add_to_folder`、`set_note`、`save_smart_folder`）。工具名 SHALL 为英文 snake_case，description SHALL 为中文。**M1 SHALL NOT 暴露**导入、同步、重定位、导出、XMP、删除/回收站/清除丢失记录、设置修改、LLM 调用类工具。

#### Scenario: 只读工具不写库

- **WHEN** 依次调用 7 个只读工具
- **THEN** 数据库内容（行数与关键列）不变

#### Scenario: 写工具经既有数据函数落库

- **WHEN** 调用 `tag_photos`（action=add）给若干 id 加标签
- **THEN** 对应 `item_tags` 增加；调用 `set_rating` 后 `items.rating` 为目标值；调用 `add_to_folder` 后照片出现在该文件夹

#### Scenario: 未知工具 / L2、L3 操作不可达

- **WHEN** 客户端 `tools/call` 一个不在 13 个清单里的工具名（如 `purge_all_trashed`）
- **THEN** 返回明确错误，不执行任何操作

---

### Requirement: 入参校验与结果裁剪

工具入参 SHALL 按各自 JSON Schema 白名单校验：未知字段拒绝；`limit` 默认 20 / 上限 50；`ids` 每批 ≤ 200 且去重；`rating` 为 0–5 整数；`note` ≤ 2000 字。列表结果 SHALL 裁剪字段（`search_photos` 返回 `{ total, items: [{ id, name, path, rating, flag, tags, width, height, takenAt }] }`），SHALL NOT 返回 base64 图片或缩略图文件内容。

#### Scenario: 越界与未知字段被拒

- **WHEN** `search_photos` 传 `limit: 500`、或 `set_rating` 传 `rating: 9`、或传了 schema 没有的字段
- **THEN** 返回 `invalid_params` 类错误，不落库

---

### Requirement: 审计日志

每次 `tools/call` SHALL 追加一行 JSON 到 `userData/agent-audit.jsonl`：`{ ts, tool, args, ok, durationMs, error? }`；`args` 为摘要（≤ 200 字符）；审计 SHALL NOT 包含 token。设置页「最近调用」SHALL 展示最近 20 条。写审计失败只记 warn，不影响调用结果。

#### Scenario: 调用被记录

- **WHEN** 任一 `tools/call` 成功或失败
- **THEN** `agent-audit.jsonl` 新增一行对应记录；设置页最近调用能看到该条（工具名、时间、成功/失败、耗时）

---

### Requirement: 写后界面刷新

写工具成功落库后，系统 SHALL 通过现有刷新机制（`library:changed` 或主进程进度广播，与现有代码一致）通知渲染层，使列表与计数在 2 秒内更新。

#### Scenario: 外部写入后列表更新

- **WHEN** 存照窗口打开时调用 `tag_photos`
- **THEN** 2 秒内界面中对应照片的标签/计数刷新（无需用户手动刷新）

---

### Requirement: 边界与不变式

本能力 SHALL NOT 修改数据库 schema（`CURRENT_SCHEMA` 保持 9）；SHALL NOT 新增运行时依赖；SHALL NOT 引入联网路径；SHALL NOT 触碰 `override` / `override_at` / `override_model`；SHALL NOT 写 `quality_scores`；写工具只写图库索引（标签、星级、旗标、文件夹、备注、智能文件夹），不修改磁盘上的原图文件。

#### Scenario: schema 不变

- **WHEN** 本 change 合入后检查 `src/main/db.ts`
- **THEN** `CURRENT_SCHEMA` 仍为 9，`MIGRATION_STEPS` 无新增

#### Scenario: 原图不被触碰

- **WHEN** 调用任一写工具
- **THEN** 磁盘上的照片文件（内容与 mtime）保持不变
