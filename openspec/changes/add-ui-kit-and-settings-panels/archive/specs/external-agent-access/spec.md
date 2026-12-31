# Delta 规格 · external-agent-access（add-ui-kit-and-settings-panels）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/external-agent-access/spec.md`。
> 状态：待施工。仅调整 AI 助手接入页的信息分层、文案与只读状态行；权限闸、网关、工具、审计、片段生成逻辑与 IPC 不变（零新增 IPC）。

---

## MODIFIED Requirements

### Requirement: 设置入口与界面文案称「AI 助手接入」

设置页该标签 SHALL 命名为「AI 助手接入」，副题为「外部助手连接拾帧图库」（批次 1 口径，不变）。页面结构 SHALL 按「主区（默认可见）→ 高级设置（默认折叠）→ 最近调用」组织：

- **主区**：页面标题「让 AI 助手管理图库」；对照说明「这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。」；**连接状态行**（见下条）；总开关「允许外部助手连接拾帧」（说明：「打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。」）；写入开关「允许整理照片信息」（说明：「允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。」关闭时提示：「当前仅可查看和搜索；整理类操作会被拒绝。」）；客户端入口（Trae / WorkBuddy / Codex / 其他支持 MCP 的客户端各一句接入说明，配置片段统一放高级设置）；
- **高级设置（默认折叠）**：MCP 配置片段 `<pre>` + 复制按钮（反馈沿用「已复制」）；旧配置提示（键名 `cunzhao`，0.10.0 起 `framepick`，不出现旧中文产品名）；本机通信说明（只在这台电脑内部通信，不经过互联网；关闭开关后不再监听任何连接）；端口与 token（每次启动重新生成，客户端配置不用改，token 不显示在界面）；换机说明（片段含本机安装路径，另一台电脑需重新打开本页复制，路径不能照抄）；审计与连接错误人话化，原始错误码（`disabled / forbidden / unknown_tool / invalid_params / not_found / timeout / internal`）保留在 tooltip 或高级区详情；
- **最近调用**：保留时间、工具名、成功/失败、耗时与悬停参数摘要/错误；空态文案统一为「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；成功/失败沿用现有颜色（无蓝色高亮）。

页面文案 SHALL 与 `catalog.ts` 一致：13 工具 = 7 读 + 6 写；写工具只改图库索引（星级 / 旗标 / 标签 / 文件夹 / 备注 / 智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈、每次调用记审计；不提供导入 / 同步 / 删除 / 导出 / 文件读写 / 大模型调用。MCP 片段 SHALL 保持 stdio 启动配置结构（`command` / `args: mcp-bridge` / `env.ELECTRON_RUN_AS_NODE = 1`），不含 `127.0.0.1`、端口或 token。`src/main/mcp/stdio.ts` 的网关不可达提示保持「请先打开拾帧，并在 设置 → AI 助手接入 中开启总开关并打开图库」。本 change SHALL NOT 改 `snippet.ts`、`gateway.ts`、`policy.ts`、`catalog.ts`、`audit.ts` 或任何 IPC。

#### Scenario: 主区先讲用途、技术细节折叠

- **WHEN** 打开设置 → AI 助手接入
- **THEN** 主区可见标题、对照说明、连接状态行、两个开关与客户端入口；MCP 片段、旧键提示、端口/token、换机说明在默认折叠的「高级设置」内；空态文案为上句原文；页面无「外部 Agent」称呼、无越界承诺

## ADDED Requirements

### Requirement: 连接状态行（零 IPC）

AI 助手接入页主区 SHALL 显示连接状态行，数据只来自现有 `agentAccessGet()`、`agentAuditRecent()` 与 `SettingsDialog` 既有 `library: string | null` prop；SHALL NOT 新增 IPC、检查新端口、联网上报，SHALL NOT 显示 token 或端口实际值：

| 条件 | 显示 |
| --- | --- |
| `enabled === false` | 未开放外部连接 |
| `enabled === true` 且 `library === null` | 已开启，但需要先打开一个图库 |
| `enabled === true` 且已打开图库 | 本机连接已就绪 · 最近一次成功调用：时间（`HH:mm`）+ 工具名；最近 20 条审计无成功记录时显示「还没有调用记录」 |

状态行 SHALL NOT 仅靠颜色表达状态；总开关切换后 SHALL 立即刷新状态。

#### Scenario: 三态随开关与图库变化

- **WHEN** 关闭总开关 / 打开总开关但未打开图库 / 打开总开关且已打开图库，分别查看该页
- **THEN** 状态行依次显示「未开放外部连接」/「已开启，但需要先打开一个图库」/「本机连接已就绪 · 最近一次成功调用：…」；`git diff` 不含 `src/main/**`、`src/preload/**`、`src/shared/types.ts`
