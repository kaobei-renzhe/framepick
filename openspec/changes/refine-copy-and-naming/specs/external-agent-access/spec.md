# Delta 规格 · external-agent-access（refine-copy-and-naming）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/external-agent-access/spec.md`。
> 状态：待施工。仅用户可见文案 / 入口名调整；权限闸、网关、工具、审计与片段生成逻辑不变。

---

## MODIFIED Requirements

### Requirement: 设置入口与界面文案称「AI 助手接入」

设置页该标签 SHALL 命名为「AI 助手接入」，副题为「外部助手连接拾帧图库」；该页标题、开关、说明、空态、toast、tooltip 与提示消息 SHALL 统一使用「AI 助手 / AI 助手接入」，不得再出现「外部 Agent」旧称呼（内部代码标识、日志与注释不在此限）。开关与边界文案 SHALL 与 `src/main/agent/catalog.ts` 一致：

- 13 个工具 = 7 读 + 6 写；
- 写工具只改图库索引（星级 / 旗标 / 标签 / 文件夹 / 备注 / 智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈、每次调用记审计；
- 不提供导入 / 同步 / 删除 / 导出 / 文件读写 / 大模型调用；
- 写入开关展示名改为「允许整理照片信息」（原「允许写入」）；总开关可用「启用 AI 助手接入」或「允许外部助手连接拾帧」；
- 本页与大模型页是两条独立链路：不读取大模型页的 API Key / 模型配置 / 配额。

MCP 客户端片段 SHALL 保持现有 **stdio 启动配置** 结构（`command` = 应用可执行文件，`args` = `mcp-bridge`，`env.ELECTRON_RUN_AS_NODE = 1`），不含 `127.0.0.1`、端口或 token；token 不在界面显示。`src/main/mcp/stdio.ts` 的网关不可达提示 SHALL 改为「请先打开拾帧，并在 设置 → AI 助手接入 中开启总开关并打开图库」。

本 change 只替换文本与可访问名称字符串，SHALL NOT 重排控件、新增连接状态行或改变布局（结构重排归批次 2）。

#### Scenario: 入口更名且引导一致

- **WHEN** 打开设置页或触发网关不可达提示
- **THEN** 标签与页面文案显示「AI 助手接入」，提示消息指向「设置 → AI 助手接入」；`stdio.test.ts` 断言同步并通过

#### Scenario: 边界文案不越界

- **WHEN** 阅读 AI 助手接入页说明与 README 对应章节
- **THEN** 仅承诺 7 读 + 6 写的索引操作，不出现「导出 / 交付 / 删除 / 修改原图 / 写 XMP」等越界承诺；未改动片段格式与权限闸
