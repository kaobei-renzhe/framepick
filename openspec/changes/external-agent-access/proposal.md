# Change 提案 · external-agent-access（外部 Agent 接入：MCP 网关）

> 状态：**定稿**（2026-12-16，5 个开放问题已拍板，见 ⑦ 决策记录）。配套：`tasks.md`、`specs/external-agent-access/spec.md`。
> 规模：**大改动**（新能力域 + 主进程新增对外接口 + 权限模型）。按 `AGENTS.md §7` 走完整四件套。

---

## ① Why（为什么改）

存照主进程已有 **196 个 IPC 通道**与一整套能力：搜索/筛选、标签、文件夹、智能文件夹、星级/旗标、笔记、语义搜图（CLIP）、浏览页（pick）、成品导出、器材库（gear）、XMP、查重、图库刷新/重定位/备份。但这些能力**都锁在 App 界面里**——用户想要一个「自定义流程」，只能等官方一个个做进 UI。

另一方面，用户手里已经有自己的 agent（WorkBuddy / Claude Code / Cursor / Trae 等，都支持 **MCP**）。如果存照把能力以 **工具（tools）** 形式暴露给 agent：

- 「自定义功能」就变成**用户在 agent 里写一句 prompt / 一个 skill** 的事，存照不用为每个玩法发版；
- 存照继续只做「本地图库 + 原子能力」，不把 agent 逻辑背进 App。

**典型场景**

- 「把上周新增里 4 星以上、没糊的挑 20 张，打上『待精修』标签，生成浏览页给我」
- 「给京都这组统一加 `日本/京都` 标签，把 reject 的去掉」
- 「按我的规则建个智能文件夹：50mm、夜景、评分 ≥ 4」
- 「把重复的列个清单给我，先别删」

**核心不变式**：外部 agent 只能做「**存照里本来就允许人做的事**」——不改磁盘原图、不绕过 `pathGuard`、不触碰 `override` 三列、不引入联网路径。

---

## ② What Changes（影响范围）

### 架构

```
用户 agent（MCP client：WorkBuddy / Claude / Cursor / Trae …）
   │  stdio JSON-RPC（MCP 协议）
   ▼
存照 --mcp（同进程 stdio 适配器，薄壳）
   │  本机 HTTP 127.0.0.1:随机端口 + token
   ▼
运行中的存照主进程（主窗口实例）
   ├─ agent/tools.ts    工具注册（name / 描述 / JSON Schema / handler / level）
   ├─ agent/policy.ts   权限闸：只读 / 低风险写 / 不暴露
   ├─ agent/gateway.ts  localhost HTTP：token、Host 校验、限流、超时
   ├─ agent/audit.ts    审计日志 JSONL
   └─ 写库成功 → 复用 library:changed / tick 让界面刷新
```

### 波及文件

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 主进程 | `src/main/agent/gateway.ts`（新增） | `127.0.0.1` 随机端口 HTTP 服务；校验 token 与 Host；请求体上限；超时；错误码 |
| 主进程 | `src/main/agent/tools.ts`（新增） | M1 工具注册表（见 ④）；参数校验（手写校验，不引新依赖）；结果裁剪 |
| 主进程 | `src/main/agent/policy.ts`（新增） | 权限级别判定；只读模式开关 |
| 主进程 | `src/main/agent/audit.ts`（新增） | 每次 `tools/call` 写 JSONL（时间、工具、参数摘要、ok、耗时） |
| 主进程 | `src/main/mcp/stdio.ts`（新增） | MCP stdio 帧协议：`initialize` / `tools/list` / `tools/call` → 转发到 gateway |
| 主进程 | `src/main/index.ts` | 新增 `--mcp` 入口分支（不进窗口）；图库打开/关闭时启动/停止 gateway；写 discovery 文件 |
| 主进程 | `src/main/ipc.ts` | 从现有 handler 抽/复用 service（**不改现有 IPC 语义**）；新增设置读写 + 审计查询通道 |
| 共享 | `src/shared/types.ts` | `AgentAccessSettings`、`AgentAuditEntry`、`AgentToolInfo` |
| 桥接 | `src/preload/index.ts` | 新增 `agent:*` 通道（设置读写 / 审计最近 N 条 / 复制 MCP 配置） |
| 渲染 | `src/renderer/src/components/SettingsDialog.tsx` | 新增「外部 Agent 接入」小节：开关、只读/可写、复制 MCP 配置片段、最近调用 |
| 测试 | 新增 `agent/*.test.ts`、`mcp/*.test.ts` | policy 分级、gateway 鉴权、tools 参数校验、MCP 帧解析与错误 |

**涉及「Ask first」**：新增 IPC 通道（`agent:*`）属 IPC 签名变更 → 需主人在本 proposal 批准后放行。
**非目标（M1 不做）**：不做存照内置 agent loop；不改现有 LLM 能力路径；不暴露任意 SQL / 文件读写；不监听 `0.0.0.0`；不做局域网/远程访问；**不改数据库 schema（`CURRENT_SCHEMA` 仍 9）**。

---

## ③ 关键设计决策（含否决的选项）

| # | 决策 | 否决的替代 | 理由 |
| --- | --- | --- | --- |
| D1 | 协议用 **MCP stdio**，底层配一层本机 HTTP 网关 | 纯 CLI（无 schema，模型难挑对参数）；纯 HTTP（agent 要自己写请求，非结构化） | MCP 是 agent 生态标准，工具有 schema 模型会自己挑；HTTP 网关让「任何脚本/其他 agent」也能用，且网关只在一处 |
| D2 | **外部进程不直连 SQLite**，只走运行中的存照主进程 | MCP 进程直接开库读写 | 主进程有内存缓存（`invalidateItemTotals`）、watcher、`library:changed` 刷新；绕过去 UI 会失步；也避免与关库/迁移/备份打架 |
| D3 | 交付通道 = 同一个 exe 的 `--mcp` 模式；**只绑 `127.0.0.1`** + 随机端口 + 每次启动随机 token | 固定端口（易撞/被本机其他程序摸到）；绑 `0.0.0.0`（绝对禁止） | 认证信息写进 userData 下的 discovery 文件（`agent-gateway.json`），只给本机用户读；校验 `Host` 头防 DNS rebinding |
| D4 | **权限三级**：只读 → 直接放行；低风险写 → 需设置里打开「允许写入」；高风险/危险操作 → **M1 不暴露** | 全开放（太危险）；全只读（没玩法） | 见 ⑤ 分级表 |
| D5 | 写工具 **不进全局 Ctrl+Z 撤销栈** | 塞进 `pushUndo` | 撤销栈是「当前窗口用户操作」语义；外部写入靠审计可查，且 tool 结果是明的 |
| D6 | 结果体量：列表默认 `limit ≤ 50`、字段精简；图片给**本地路径 + 元数据**，不塞 base64 | 返回整行 Item + 预览图 | 控制模型上下文；agent 需要看图时用本地路径自行读取 |
| D7 | 每次 `tools/call` 写审计 JSONL；设置页可见最近 20 条 | 不记审计 | 「谁改了我的图库」要能回答；也让用户敢开写权限 |
| D8 | `--mcp` 入口在 `main/index.ts` 最早分支就分流，**不创建窗口** | 单开一个 node 子进程 / 第二个 Electron 实例 | 少一个进程；需 Trae 验证 Electron 主进程在未 `app.whenReady` 时 stdio 可用（备选：`ELECTRON_RUN_AS_NODE=1` 指向打包后的 `mcp-bridge.cjs`） |

---

## ④ M1 工具清单（13 个 = 7 读 + 6 写）

> 工具名英文 snake_case，`description` 用中文（模型读得懂，也便于帮助文档引用）。

### 只读（L0，直接放行）

| 工具 | 说明 | 关键参数 |
| --- | --- | --- |
| `search_photos` | 按条件筛照片（复用 `listItems` / `FilterState`） | `query`（文字）/ `tags`（id，AND 或任一）/ `folderId` / `ratingMin` / `flag`（pick/reject/none）/ `dateFrom`、`dateTo` / `camera`、`lens` / `limit`（≤ 50，默认 20）/ `offset` |
| `get_photo` | 单张详情：文件名、路径、尺寸、EXIF 摘要、星级/旗标、标签、所在文件夹、备注 | `id` |
| `list_tags` | 标签列表（树 + 计数） | — |
| `list_folders` | 文件夹列表（树 + 计数） | — |
| `list_smart_folders` | 智能文件夹列表与筛选定义 | — |
| `stats_overview` | 总览：总数、丢失数、回收站数、标签/文件夹/智能文件夹数 | — |
| `find_duplicates` | 重复组（只读报告，不删） | `limit` |

返回项示例（`search_photos`）：
```json
{ "total": 123, "items": [ { "id": 42, "name": "IMG_001.ARW", "path": "E:\\photos\\2026-11\\IMG_001.ARW", "rating": 4, "flag": "pick", "tags": ["待精修"], "width": 6000, "height": 4000, "takenAt": "2026-11-08T17:21:00+08:00" } ] }
```

### 低级写（L1，需设置里打开「允许写入」）

| 工具 | 说明 | 关键参数 |
| --- | --- | --- |
| `tag_photos` | 给一批照片加/移标签（`create: true` 时标签不存在则建） | `ids`（≤ 200）、`tag`、`action`（`add`/`remove`）、`create?` |
| `set_rating` | 设置星级（0–5） | `ids`（≤ 200）、`rating` |
| `set_flag` | 设置旗标 pick / reject / none | `ids`（≤ 200）、`flag` |
| `add_to_folder` | 把照片加进文件夹 | `folderId`、`ids`（≤ 200） |
| `set_note` | 写备注 | `id`、`note`（≤ 2000 字） |
| `save_smart_folder` | 按给定筛选条件保存成智能文件夹 | `name`、`filter`（FilterState 子集） |

**M1 不暴露（M2 再议，且需单独确认机制）**：`import_paths`、`sync_library`、`relocate_apply`、`trash / purge`、`restore`、`xmp_export`、`export_pick` / `finals_export`、任何设置类修改、任何 LLM 调用（费钱）。

---

## ⑤ 权限与安全边界

| 级别 | 包含 | 开关打开后默认 | 说明 |
| --- | --- | --- | --- |
| L0 只读 | 7 个读工具 | ✅ 放行 | 无副作用 |
| L1 低风险写 | 6 个写工具 | ⚠️ 需设置里勾「允许写入」 | 只写图库索引（标签/星级/旗标/文件夹/备注/智能文件夹），不碰磁盘原图；不进撤销栈（D5） |
| L2 动作类 | 导入、同步、重定位、导出、XMP | ✖ 不暴露 | M2 再议 |
| L3 危险 | 删除、清空回收站、清空丢失记录、`purge*` | ✖ 永不暴露 | — |

硬边界：

1. 网关只绑 `127.0.0.1`，端口随机；`Host` 头不是 `127.0.0.1` / `localhost` → 403；缺/错 token → 401。
2. token 每次启动随机，写进 userData 下的 discovery 文件；**不出现在日志、错误信息、工具结果里**。
3. 工具入参按白名单字段校验，未知字段拒绝；`ids` 上限 200 / 次；`search_photos` 上限 50 / 次。
4. 沿用 `pathGuard`：工具不接受任意路径参数（M1 的 13 个工具全都不收路径）；`get_photo` 返回的 `path` 是只读信息。
5. 设置页的**总开关默认关闭**、**「允许写入」子开关默认关闭**；总开关关时 gateway 不监听，调用返回明确错误 `agent access disabled`。
6. 不引入任何联网路径；不引入新依赖（MCP 帧与 HTTP 都用 Node 内建）。

---

## ⑥ Acceptance Criteria（验收标准 · 12 条）

1. 设置页出现「外部 Agent 接入」小节：**总开关默认关**、子开关「允许写入」默认关、展示 MCP 配置片段（可复制）、最近调用列表。关闭时 gateway 不监听。
2. 开关打开且打开图库后：主进程在 `127.0.0.1` 随机端口监听；userData 下写出 `agent-gateway.json`（含 port/token）；`Host` 不是本机 → 403；token 错/缺 → 401；请求体超限 → 413；超时 → 504。
3. `存照.exe --mcp`（或备选的 `ELECTRON_RUN_AS_NODE` 方式）能以 MCP stdio 通信：`initialize` 握手成功、`tools/list` 返回 13 个工具且每个都有合法 JSON Schema、`tools/call` 正确转发并回传结果。
4. 存照没开 / 开关没开 / 没打开图库 时，`tools/call` 返回可读的 tool error（不是裸异常/空白）。
5. 7 个只读工具不产生任何写库（测试用 DB 快照或写前写后行数比对）。
6. 6 个写工具写库成功后，界面列表/计数在 2 秒内刷新（复用 `library:changed` 或 tick 机制）。
7. 「允许写入」关闭时调用任一 L1 工具 → 返回 `forbidden: write disabled`，库不变。
8. L2/L3 不在工具清单中：`tools/list` 不出现；直接 `tools/call` 未知工具名 → 明确错误。
9. 每次 `tools/call` 写一行审计 JSONL（ts / tool / 参数摘要 / ok / durationMs）；设置页「最近调用」能看到最近 20 条；token 不出现在审计、日志与错误里。
10. 工具入参校验：未知字段、越界 `limit`、`ids` 超 200、`rating` 超 0–5 → 返回参数错误，不落库。
11. 不改 `CURRENT_SCHEMA`（仍为 9）；不新增运行时依赖；不新增联网路径。
12. `npm run typecheck` 通过；`npm test` 全绿（**基线 47 文件 / 273 测试，只增不减**）；新增测试覆盖 policy、gateway 鉴权、tools 校验、MCP 帧解析与错误。

---

## ⑦ 决策记录（2026-12-16 定稿）

| # | 问题 | 决定 | 理由 |
| --- | --- | --- | --- |
| 1 | 写权限默认值 | 总开关默认**关**；打开后「允许写入」子开关**也默认关**（先只读；用户手动勾上才可写） | 安全默认；只读已经能用（搜图/看详情/列标签）；想写的人多勾一步不费事 |
| 2 | M1 工具范围 | **13 个不变**（7 读 + 6 写）；`export_pick` / `export_csv` 等导出类不进 M1，留 M2 | 导出类要收输出目录、落到写磁盘文件与 `pathGuard` picked-path，先不扩大 M1 面；13 个已覆盖「搜 → 看 → 标 → 归」主线 |
| 3 | 工具命名 | 英文 snake_case，`description` 用中文 | 与 MCP 生态惯例一致；中文描述模型读得懂、帮助文档好引用 |
| 4 | `--mcp` 启动方式 | 目标：同 exe `--mcp` 入口分流、不建窗；**T1 spike 先验证**，不行则降级 `ELECTRON_RUN_AS_NODE=1` 指向打包内 `mcp-bridge.cjs`；设置页的 MCP 配置片段按实际方式生成 | 两种方式对 MCP 客户端行为等价；谁先验证通过用谁，不阻塞 |
| 5 | 撤销 | 外部写入**不进** Ctrl+Z 撤销栈；每次 `tools/call` 用审计记录（tool、参数摘要、ok、耗时）；M2 可再考虑「按调用批次回滚」 | 撤销栈是窗口内用户操作语义；审计保证可追责，工具返回本身也是显式的 |

以上 5 条为本 change 的生效决定，不再另开议题。

---

## ⑧ 与宪章的对应

- **I 边界透明**：不改任何 LLM 能力路径；工具结果都带 `id` 可追溯。
- **II 用户数据不可被静默改写**：写工具只走既有用户级字段（标签/星级/旗标/文件夹/备注/智能文件夹），**不触碰 `override` 三列**、不写 `quality_scores`（AI 评分）；每次写入都有审计。
- **III 迁移**：**本 change 不改 schema**（`CURRENT_SCHEMA` 仍 9），无迁移。
- **IV 验证**：见 ⑥ 验收 12 条；测试基线只增不减。
- **V 本地优先**：只监听 `127.0.0.1`，不引入任何联网路径；离线可用。
