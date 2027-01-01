# Delta 规格 · workspace-ux（harden-agent-access）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 5-C）。AI 助手接入页：写开关关→开先弹应用内二次确认（`Modal`）；「最近调用」加「导出审计日志…」；全局新增 `AgentConfirmHost`（挂在 `TitleBarWithModes`）逐次确认破坏性写操作；新增截图 `19-agent-write-confirm`（18 → 19 场景）。

---

## ADDED Requirements

### Requirement: 写权限开启二次确认弹窗（`AgentPanel.tsx`）

- `AgentPanel.tsx`（169 → ≤250 非空）写开关 `SwitchRow` 的 `onChange`：
  - `next === true` → 不直接保存，打开 `components/ui` 的 `Modal`（`open`、`title={AGENT_WRITE_CONFIRM_TITLE}`、`onClose` → 取消）；
  - `next === false` → 直接 `void changeAgentAccess({ allowWrite: false })`（不弹）；
- 弹窗内容：标题 `允许 AI 助手整理照片信息？`；正文 `AGENT_WRITE_CONFIRM_BODY`（说明：开启后外部 AI 助手可以修改 6 类图库信息——标签、星级、旗标、文件夹归属、备注、智能文件夹；只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计；移除标签 / 覆盖备注 / 保存或覆盖智能文件夹这类破坏性操作还会每次在应用内单独确认）+ 6 类写能力清单（`AGENT_WRITE_CONFIRM_LIST`）；底部按钮 `取消`（ghost → 关闭）与 `确认开启`（primary，`disabled={agentBusy}` → 关闭弹窗并 `void changeAgentAccess({ allowWrite: true })`）；
- 取消 / Esc / 遮罩 / 关闭按钮：关闭弹窗，写开关保持关（不保存）；总开关（只读）不弹；**无「不再提示 / 总是允许」**；`Modal` 自带 `role="dialog"` + `aria-modal` + 焦点循环 + Esc；
- 文案全部进 `components/settings/copy.ts`（`AGENT_WRITE_CONFIRM_TITLE / BODY / LIST / CANCEL / OK`）；新代码无裸中文字面量；纯灰阶。

#### Scenario: 写开关关→开 → 取消 / 确认

- **WHEN** 已开总开关（只读），点写开关
- **THEN** 弹出「允许 AI 助手整理照片信息？」Modal，含 6 类写能力说明与「取消」「确认开启」；此时 `agentAccess.allowWrite` 仍为 `false`（未调用 `agent:access:set`）
- **WHEN** 点「取消」（或按 Esc / 点遮罩）
- **THEN** 弹窗关闭，写开关保持关，未保存
- **WHEN** 再点写开关并点「确认开启」
- **THEN** 调 `changeAgentAccess({ allowWrite: true })`，成功后写开关打开、提示「已开启 AI 助手接入（允许整理照片信息）」
- **WHEN** 已开写权限，点写开关关闭
- **THEN** 不弹确认，直接保存为只读

### Requirement: 最近调用「导出审计日志…」（`AgentAuditSection.tsx` + `useAgentAccess.ts`）

- `AgentAuditSection.tsx`（63 → ≤110 非空）props 变为 `{ entries, busy, msg, error, onExport }`：Section「最近调用」内容顶部加一行：`Button`（`size="sm"`、图标 `FileText` 或 `Download`）文案 `导出审计日志…`（`disabled={busy}`，点击 `onExport()`）；下方消息行（成功 `--accent-text` / 失败 `--danger-text`，`break-all select-text`）；空态文案、列表字段、错误 tooltip 不变；
- `useAgentAccess.ts`（89 → ≤160 非空）：新增 `agentAuditBusy` / `agentAuditMsg` / `agentAuditError` / `exportAgentAudit()`：调 `window.api.agentAuditExport()`；返回 `null`（取消保存框）不提示；成功 `已导出到 ${path}（${formatBytes(bytes)} · ${count} 条）`；失败 `导出失败：${explainError(error)}`；
- 文案：`components/settings/copy.ts` 加 `AGENT_AUDIT_EXPORT` / `AGENT_AUDIT_EXPORTED(path, size, count)` / `AGENT_AUDIT_EXPORT_FAILED(message)`；`AGENT_ERROR_CODES` 加 `'confirm_denied'`（8 chips）、`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'`；高级设置错误码 chips 自动显示 8 个。

#### Scenario: 导出成功 / 取消 / 失败

- **WHEN** 点「导出审计日志…」并选保存位置成功
- **THEN** 提示 `已导出到 <path>（<size> · N 条）`；导出期间按钮禁用
- **WHEN** 在保存框点取消
- **THEN** 不显示任何提示、不报错
- **WHEN** 写文件失败
- **THEN** 红色提示 `导出失败：…`

### Requirement: 全局破坏性写确认宿主（`features/agent/AgentConfirmHost.tsx`）

- 新目录 `src/renderer/src/features/agent/`：`copy.ts`（≤60 非空，`AGENT_CONFIRM_COPY`：`title: 'AI 助手请求确认'`、`actions: { tag_photos: '移除照片标签', set_note: '覆盖照片备注', save_smart_folder: '保存或覆盖智能文件夹' }`、`body`（外部 AI 助手请求执行破坏性操作；只改图库索引，不改原图、不写 XMP、不进撤销栈；只对这一次生效，不会记住「总是允许」）、`summaryLabel: '参数摘要'`、`deny: '拒绝'`、`allow: '允许这一次'`）+ `AgentConfirmHost.tsx`（≤140 非空）：
  - 挂载订阅 `window.api.onAgentConfirmRequest(cb)`（卸载退订）；请求入队（`{ id, tool, summary }[]`）；同时只显示队首一条；
  - 用 `components/ui` 的 `Modal` 展示（`open`、`title={AGENT_CONFIRM_COPY.title}`、`onClose` → 拒绝）：动作中文（`actions[tool] ?? tool`）+ 说明 + `参数摘要：` + `summary`（`break-all select-text fs-1`）+ 按钮「拒绝」（ghost）/「允许这一次」（primary）；
  - 点任一按钮 / 关闭 / Esc / 遮罩 → `void window.api.agentConfirmResponse(id, allow).catch(() => undefined)` → 出队；队列非空继续显示下一条；
  - 根节点带 `data-agent-confirm`；纯灰阶；无新动效；新 tsx 无裸中文字面量；
- 挂载点：`features/shell/TitleBarWithModes.tsx`（48 → ≤52 非空）渲染 `<AgentConfirmHost />`（与 `TitleBar` 同级；不参与布局、不挡菜单 / 拖拽 / ⌘K）；**`App.tsx`（2431）0 diff**；`SettingsDialog.tsx`（173）0 diff。

#### Scenario: 队列与响应

- **WHEN** 主进程先后发出两条 `agent:confirm-request`（`set_note` 与 `tag_photos` remove）
- **THEN** 先显示 `set_note`「覆盖照片备注」+ 参数摘要；点「允许这一次」→ 调 `agentConfirmResponse(id1, true)` 并自动显示第二条「移除照片标签」；按 Esc → 调 `agentConfirmResponse(id2, false)` 并关闭
- **WHEN** 当前没有请求
- **THEN** 不渲染任何 DOM

### Requirement: 视觉回归基线（截图场景 18 → 19）

- `scripts/check-screenshots.mjs`：在 `18-about-metrics` 截图之后（设置弹层仍开着）：
  1. 点左侧导航 `AI 助手接入`（按文本定位）→ 等 `允许外部助手连接拾帧` 出现；
  2. 点总开关打开（等 `aria-checked` / 已开启态生效）；
  3. 点写开关（`允许整理照片信息`）→ 等写确认弹窗出现（正文含 `允许 AI 助手整理照片信息？`、`取消`、`确认开启`）；
  4. 断言弹窗正文含 6 类写能力关键词（`标签`、`星级`、`旗标`、`文件夹归属`、`备注`、`智能文件夹`）→ `waitStableText` + 移开鼠标 + `settle` → 截图 **`19-agent-write-confirm`**；
  5. 点「取消」→ 等弹窗关闭且写开关 `aria-checked=false` → 按既有流程关闭设置、继续后续场景；
- `SCENES` 追加 `19-agent-write-confirm`（description / state 写明步骤与断言）；其余 **18 场景 0 差异**（05-settings 仍外观 tab；`13` 既有日期差异 <0.05%）；`manifest.json` 19 场景；`update:screenshots` 后复跑 **19 场景通过**；基线人工复核 `19-agent-write-confirm.png`（弹窗标题 / 6 类写能力 / 取消 / 确认开启；背景为 AI 助手接入页）。

#### Scenario: 19 场景通过

- **WHEN** `npm run update:screenshots` 并人工复核 `19-agent-write-confirm.png` 后复跑 `npm run check:screenshots`
- **THEN** 19 场景通过（新基线 0 差异；其余 18 场景 0 差异、`13` 允许既有日期差异）；`manifest.json` 19 场景

### Requirement: 硬约束补充（新增 26）

26. MCP 权限收尾 UI 约束（批次 5-C）：写开关关→开必须经应用内 `Modal` 二次确认（标题 `允许 AI 助手整理照片信息？`、正文含 6 类写能力与边界、按钮 `取消` / `确认开启`；取消 / Esc / 遮罩不保存；关闭与总开关不弹；**无「不再提示 / 总是允许」**）；`AgentConfirmHost` 只读 `onAgentConfirmRequest` / 调 `agentConfirmResponse`（不新增其它 IPC）、队列逐个显示、`Modal` 语义与 `data-agent-confirm`、纯灰阶；`AgentAuditSection` 按钮 `导出审计日志…` + 提示行；文案全部进 `components/settings/copy.ts` 与 `features/agent/copy.ts`（新 tsx 无裸中文字面量）；`components/settings/**` 与 `features/agent/**` 每文件 ≤350 非空；`TitleBarWithModes.tsx` ≤70（现 48）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；`AGENT_ERROR_CODES` 8 个（+`confirm_denied`）；截图 19 场景（新增 `19-agent-write-confirm` + 其余 18 场景 0 差异）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 写开关关→开弹 `Modal` 二次确认（标题 / 6 类写能力 / 取消 / 确认开启；取消不保存；关闭不弹；总开关不弹；无「不再提示」）；`agentBusy` 禁用；新 tsx 无裸中文字面量。
- [ ] `AgentAuditSection` 顶部「导出审计日志…」按钮与成功 / 失败 / 取消提示；`useAgentAccess.exportAgentAudit()`；`AGENT_ERROR_CODES` 8 个 + `AGENT_ERROR_LABELS.confirm_denied`；`settingsCopy.test.ts` +≥2 断言。
- [ ] `features/agent/AgentConfirmHost.tsx`（队列、Modal、动作中文、`summary`、拒绝 / 允许这一次、Esc 拒绝、`data-agent-confirm`）+ 挂 `TitleBarWithModes.tsx`；`App.tsx` / `SettingsDialog.tsx` 0 diff。
- [ ] 截图 19 场景通过（新增 `19-agent-write-confirm`、其余 18 场景 0 差异、`13` 既有日期差异）；`manifest.json` 19 场景；基线图人工复核。
- [ ] `typecheck` / `test` / 守卫 / `build` 全绿。
