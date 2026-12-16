# 归档说明 · external-agent-access（外部 Agent 接入：MCP 网关）

**归档日期**：2026-12-16
**施工方**：Trae（commit `6f3c360` — `feat(agent): 外部 Agent 接入 —— MCP 网关与 M1 工具集`，27 文件 +3113/-5）
**验收方**：WorkBuddy（只读复查 + 全套校验 + 真实桥进程冒烟）
**归档决定**：验收 12 条全勾，基线守住（**53 文件 / 313 测试**，较 47/273 +6 文件 +40 测试），**本 change 归档**；delta 合入 `openspec/specs/external-agent-access/spec.md`（新能力域，第 9 个）。

**规模**：大改动（§7 第 1 条：新增 `agent:*` IPC 通道 + 新能力域）——四件套齐备（proposal / tasks / specs delta / archive）。

---

## T1 结论（关键分叉）

Windows 上 Electron 主进程的 `process.stdin` 会立刻 EOF，**`--mcp` 直接分流不可用** → 走 proposal 写好的备选：
MCP 客户端以 `ELECTRON_RUN_AS_NODE=1` 运行 `resources/mcp-bridge.cjs`（开发期 `out/main/mcp-bridge.js`）。

- `electron.vite.config.ts`：新增 `mcp-bridge` 构建入口（与 `index` 并列）
- `package.json → build.extraResources`：`out/main/mcp-bridge.js → mcp-bridge.cjs`、`out/main/chunks → chunks`
- `main/index.ts`：收到 `--mcp` 只往 stderr 打指引并 `exit(1)`（不再走分流）
- `snippet.ts` 按打包/开发两种路径生成 MCP 客户端配置片段；`discovery.ts` 在无 Electron 的桥进程里还原同一 userData 目录

---

## 验收证据（proposal ⑥ 12 条）

| # | 验收条款 | 结果与证据 |
| --- | --- | --- |
| 1 | 设置页小节；总开关 + 允许写入默认关；关闭不监听 | ✅ 设置页新增「外部 Agent」分类（Plug 图标）：总开关 / 允许写入（`!enabled` 时 `disabled` + 淡化）/ 配置片段复制 / 最近调用；`settings.test.ts` 断言默认 `{enabled:false, allowWrite:false}` 与脏值回落 false；`refreshAgentGateway` 关闭时 stop 并删 discovery |
| 2 | 网关：`127.0.0.1` 随机端口 + discovery 文件；401 / 403 / 413 / 504 | ✅ `gateway.test.ts`：discovery 写入与停止删除并释放端口；缺/错 token 401；Host 非本机 403 且先于鉴权；>64KB 413；**慢工具超时 → 504 timeout**（`startAgentGateway({ timeoutMs: 30, callTool: 慢 400ms })` 注入点，断言 `code='timeout'`、早于慢工具返回即 504、审计 `ok:false`）；`timingSafeEqual` 比较 token |
| 3 | MCP stdio：initialize / tools/list（13 + 合法 schema）/ tools/call 转发 | ✅ `stdio.test.ts` 5 条 + 桥进程冒烟：`ELECTRON_RUN_AS_NODE=1 electron.exe out/main/mcp-bridge.js` → `initialize` 回 `{"protocolVersion":"2025-06-18","serverInfo":{"name":"cunzhao","version":"0.8.7"}}` + `capabilities.tools`；`tools/list` → 13 个（search_photos / get_photo / list_tags / list_folders / list_smart_folders / stats_overview / find_duplicates / tag_photos / set_rating / set_flag / add_to_folder / set_note / save_smart_folder）；stdout 仅 3 行 JSON-RPC，stderr 空 |
| 4 | 未开存照 / 未开开关 / 没开图库 → 可读 tool error | ✅ `stdio.test.ts`「存照未开启时 tools/call 返回可读错误而不是裸 ECONNREFUSED」+「网关连接被拒时给出可读提示」；冒烟实录返回 `isError: true` 文本「未找到存照网关：请先打开存照，并在 设置 → 外部 Agent 接入 中开启总开关并打开图库」 |
| 5 | 7 个只读工具不写库 | ✅ `tools.test.ts`「全部可调用且不写库，结果字段已裁剪」 |
| 6 | 写工具成功后 2 秒内界面刷新 | ✅ `gateway.test.ts`「允许写入后写工具成功落库并通知渲染层刷新」：`invalidateItemTotals` + 全窗口 `library:changed`；`App.tsx` 对计数全 0 的 `library:changed` 只刷新不弹 toast |
| 7 | `allowWrite=false` 调写工具 → `forbidden: write disabled`，库不变 | ✅ `policy.test.ts` 三种组合；`gateway.test.ts`「unknown 工具 / 参数错 / 写权限关都返回明确错误且不改库」；「总开关关时返回 agent access disabled」 |
| 8 | L2 / L3 不在工具清单；未知工具明确报错 | ✅ `tools.test.ts`「恰好 13 个：7 读 + 6 写……」「未知工具与 L2/L3 工具名返回 unknown_tool」 |
| 9 | 审计 JSONL：ts/tool/args 摘要/ok/duration；最近 20 条；无 token | ✅ `audit.test.ts` 5 条（追加、最近 N 条、坏行跳过、200 字截断、写失败只 warn）；`gateway.test.ts` 断言审计不含 token；设置页最近调用列表 |
| 10 | 入参校验：未知字段 / 越界 / 超 200 / rating 越界 → 参数错且不落库 | ✅ `tools.test.ts`「未知字段、越界、超长、超量都返回 invalid_params」「参数校验不落库」 |
| 11 | 不改 `CURRENT_SCHEMA`（仍 9）；无新依赖；无联网路径 | ✅ `db.ts` 未出现在 commit 文件清单（`CURRENT_SCHEMA = 9`）；`package.json` 只加 `extraResources` 未加依赖；新代码唯一 `http://` 是 `http://127.0.0.1:${port}` 自环 |
| 12 | typecheck / test 全绿（基线 47/273 只增不减）；新增测试覆盖 policy / gateway / tools / MCP 帧 | ✅ typecheck ✓；**53 文件 / 313 测试** ✓（+6 文件 +40 测试：gateway 347 行、tools 415、stdio 244、audit 71、policy 51、settings 38）；check:contrast ✓；check:ui-guards ✓；build ✓ |

---

## 与提案的差异（如实记录）

- **`--mcp` 入口**：T1 spike 判定直接分流不可用，走备选 `ELECTRON_RUN_AS_NODE` → 与 proposal ⑦ 决策 4 一致（该决策即允许此降级）。
- **504 超时（验收后补测，2026-12-16）**：首轮验收时只有实现（`withTimeout` + `ERROR_STATUS.timeout = 504`）、无专门单测；主人要求补上 → `startAgentGateway(options)` 增加 `callTool?` 测试注入点（默认 `callAgentTool`，生产行为不变），`gateway.test.ts` 新增「网关超时（T14 补测）」用例；T14 文案同步补上。**现已有断言覆盖**。
- 其余 13 个工具名、等级、校验边界、权限闸文案（`agent access disabled` / `forbidden: write disabled`）、审计字段均与 proposal ④⑤ 与 delta 规格一致。

---

## 后续（M2 再议）

- `export_pick` / `export_csv`、`import_paths`、`sync_library` 等 L2 动作类（需确认机制 + `pathGuard` picked-path）
- 按 `tools/call` 批次回滚（审计已留 `ts` / `args` 摘要）
- MCP 客户端一次真实端到端联调（Trae 或主人在本机 agent 中挂上配置片段实测）
