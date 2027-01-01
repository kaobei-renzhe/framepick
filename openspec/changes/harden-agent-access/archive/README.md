# 归档说明 · harden-agent-access（批次 5-C：MCP 权限收尾——写权限二次确认 + 破坏性写逐次确认 + 审计独立导出 + token 0o600）

**归档日期**：2027-01-01
**施工方**：Trae（commit `bed311b feat(agent): 批次 5-C MCP 权限收尾——写权限二次确认 + 破坏性写逐次确认 + 审计导出 + token 0600`，28 文件 +759/−51；测试 88 文件 / 644 用例，新增 20；真机走查 31 项通过）
**提案方 / 验收方**：WorkBuddy（四件套 `1c39b2c`；验收含全套命令复跑、源码审阅、行数与边界核对、19 场景视觉回归复核、18 场景滚动竞态根因定位与修复、基线图人工复核）
**结果**：**12/12 条验收通过** → 本 change 归档；2 份 delta 已合入 `external-agent-access` / `workspace-ux`；快照 29 条无变化（`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 等量置换持平）；新增截图 `19-agent-write-confirm`（19 场景）；顺带根治 18 场景滚动竞态并重录其基线（见观察）。
**性质**：默认只读不变；写权限关→开须经应用内 `Modal` 二次确认（不提供「不再提示」）；破坏性写操作（`set_note` / `save_smart_folder` / `tag_photos action=remove`）每次调用都要应用内「允许这一次」确认（拒绝 / 20 秒超时 / 无可用窗口 / 网关停止 → `confirm_denied` 403，不落库）；审计日志可「导出审计日志…」逐字节导出 `.jsonl`；discovery 文件写入统一走 `writeDiscoveryFile`（0o600 + `chmod` 复核）。**零新依赖、不改 schema（仍 12）、不加设置项、不加工具、不联网，`tools.ts` / `catalog.ts` / `snippet.ts` / `db.ts` / `settings.ts` / `SettingsDialog.tsx` / `App.tsx` / `package*.json` 0 diff。**

---

## 交付物（commit `bed311b`）

| 类型 | 文件 / 改动 |
| --- | --- |
| `src/main/agent/policy.ts`（18 → **28** 非空） | 新增纯函数 `isDestructiveWrite(toolName, args)`：仅 `set_note`、`save_smart_folder`、`tag_photos` 且 `args.action === 'remove'` 为 `true`；其余（`set_rating` / `set_flag` / `add_to_folder` / `tag_photos` 非 `remove` / 读工具 / 未知工具 / 非对象 args）为 `false`；`authorize` 不变 |
| `src/main/agent/errors.ts`（30 → **28** 非空，注释压行置换） | `AgentToolErrorCode` 加 `'confirm_denied'`（文案契约 `confirm_denied: 破坏性操作需要在拾帧应用内确认，未获允许`） |
| **新增** `src/main/agent/confirm.ts`（**53** 非空） | `AGENT_CONFIRM_TIMEOUT_MS = 20_000`；`requestAgentConfirm({ tool, summary }, timeoutMs = 20_000)`（`BrowserWindow.getAllWindows()` 过滤 `!isDestroyed()` 为空 → 立即 `false`；`id = randomBytes(8).toString('hex')`；向全部可用窗口 `webContents.send('agent:confirm-request', { id, tool, summary })`（单窗口 send 抛错忽略）；超时 → 移出 pending 并 `false`）；`resolveAgentConfirm(id, allow): boolean`（命中 → 清定时器、移出、resolve、`true`；未知 id → `false`）；`cancelPendingAgentConfirms()`（全部 `false`） |
| `src/main/agent/gateway.ts`（313 → **338** 非空） | `ERROR_STATUS.confirm_denied = 403`；`runToolCall` 在 `authorize` 后、`withTimeout` 的任务内、`callTool` 前：`tool.level === 'write' && isDestructiveWrite(toolName, args)` → `await confirm({ tool, args })`；`false` → `throw new AgentToolError('confirm_denied', 'confirm_denied: …')`；`startAgentGateway({ …, confirmTimeoutMs?, confirmWrite? })`（缺省 `requestAgentConfirm({ tool, summary: summarizeArgs(args) }, confirmTimeoutMs ?? AGENT_CONFIRM_TIMEOUT_MS)`）；`stopAgentGateway` 开头 `cancelPendingAgentConfirms()`；discovery 写入改 `writeDiscoveryFile(agentDiscoveryPath(), { port: boundPort, token })`（清理原 `mkdirSync` / `writeFileSync` / `dirname` import） |
| `src/main/agent/discovery.ts`（51 → **61** 非空） | 新增 `writeDiscoveryFile(file, data)`：`mkdirSync(dirname(file), { recursive: true })` → `writeFileSync(file, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 })` → `try { chmodSync(file, 0o600) } catch { /* Windows 无 POSIX 位 */ }`；`readDiscovery` / `resolveUserDataDir` 不变 |
| `src/main/agent/audit.ts`（64 → **78** 非空） | 新增 `exportAudit(target): { bytes, count }`：读 `auditFile()`（不存在 / 读失败 → `''`）→ `writeFileSync(target, raw, 'utf8')`（失败抛出）→ `bytes = Buffer.byteLength(raw, 'utf8')`、`count = 非空行数`；原样导出不改写（逐字节一致，不含 token） |
| **新增** `src/main/agent/ipc.ts`（**26** 非空） | `registerAgentHardeningIpc()`：`agent:audit:export`（`dialog.showSaveDialog` 标题 `导出审计日志`、默认 `join(documents, 'framepick-agent-audit-<YYYYMMDD-HHmmss>.jsonl')`、filters `JSON Lines (*.jsonl)`；取消 → `null`；成功 `{ path, ...exportAudit(path) }`）；`agent:confirm-response`（`(_e, id, allow)` → `resolveAgentConfirm(String(id ?? ''), Boolean(allow))`） |
| `src/main/ipc.ts`（**1599 持平**） | 合并 import 行追加 `; import { registerAgentHardeningIpc } from './agent/ipc'`；注册行追加 `; registerAgentHardeningIpc()`（0 新行） |
| `src/preload/index.ts`（**366 持平**） | `agentAuditExport` / `agentConfirmResponse`（invoke）+ `onAgentConfirmRequest`（`ipcRenderer.on` 返回退订）；`updateCheck` / `updateInstall` 合行置换 |
| `src/shared/types.ts`（**1307 持平**） | `AgentConfirmRequest { id; tool; summary }`、`AgentAuditExportResult { path; bytes; count }`、`Api` 三方法（`AppDialogRequest` 压行置换） |
| **新增** `src/renderer/src/features/agent/copy.ts`（**12** 非空） | `AGENT_CONFIRM_COPY`：`title: 'AI 助手请求确认'`、`actions: { tag_photos: '移除照片标签', set_note: '覆盖照片备注', save_smart_folder: '保存或覆盖智能文件夹' }`、`body`（只改图库索引，不改原图、不写 XMP、不进撤销栈；只对这一次生效，不会记住「总是允许」）、`summaryLabel: '参数摘要'`、`deny: '拒绝'`、`allow: '允许这一次'` |
| **新增** `src/renderer/src/features/agent/AgentConfirmHost.tsx`（**46** 非空） | 订阅 `onAgentConfirmRequest`（卸载退订）→ 入队；同时只显示队首；`Modal`（`open`、`title`、`onClose` → 拒绝）显示动作中文 + 说明 + `参数摘要` + `summary`（`break-all select-text`）；「拒绝」（ghost）/「允许这一次」（primary）→ `void window.api.agentConfirmResponse(id, allow).catch(() => undefined)` → 出队；根节点 `data-agent-confirm`；队列空不渲染 DOM |
| `src/renderer/src/features/shell/TitleBarWithModes.tsx`（48 → **50** 非空） | 根 `div` 内渲染 `<AgentConfirmHost />`（不参与布局）；**`App.tsx`（2431）0 diff** |
| `src/renderer/src/components/settings/copy.ts`（153 → **165** 非空） | `AGENT_WRITE_CONFIRM_TITLE`（`允许 AI 助手整理照片信息？`）/ `AGENT_WRITE_CONFIRM_BODY` / `AGENT_WRITE_CONFIRM_LIST`（6 类写能力：标签 / 星级 / 旗标 / 文件夹归属 / 备注 / 智能文件夹）/ `CANCEL`（`取消`）/ `OK`（`确认开启`）；`AGENT_AUDIT_EXPORT`（`导出审计日志…`）/ `AGENT_AUDIT_EXPORTED(path, size, count)` / `AGENT_AUDIT_EXPORT_FAILED(message)`；`AGENT_ERROR_CODES` 增 `'confirm_denied'`（8 chips）；`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'` |
| `src/renderer/src/components/settings/useAgentAccess.ts`（89 → **115** 非空） | 新增 `agentAuditBusy` / `agentAuditMsg` / `agentAuditError` / `exportAgentAudit()`（`null` 不提示；成功 `已导出到 path（size · count 条）`；失败 `导出失败：…`） |
| `src/renderer/src/components/settings/AgentPanel.tsx`（169 → **227** 非空） | 写开关 `onChange`：`next === true` → 打开写确认 `Modal`（不直接保存）；`next === false` → 直接 `changeAgentAccess({ allowWrite: false })`；确认 `Modal`：标题 + 正文 + 6 类清单，`取消`（ghost → 关闭）/ `确认开启`（primary，`disabled={agentBusy}` → 关闭并 `changeAgentAccess({ allowWrite: true })`）；Esc / 遮罩 / 关闭按钮取消且不保存；总开关不弹；无「不再提示」；把审计导出状态传给 `AgentAuditSection` |
| `src/renderer/src/components/settings/AgentAuditSection.tsx`（63 → **88** 非空） | props 变 `{ entries, busy, msg, error, onExport }`：Section 顶部 `导出审计日志…` 按钮（`disabled={busy}`）+ 消息行（成功 `--accent-text` / 失败 `--danger-text`，`break-all select-text`）；空态 / 列表字段不变 |
| `README.md` + `README.zh.md`（各 6 行改动） | AI 助手 / MCP 段补：写权限二次确认（无「不再提示」）、`agent-gateway.json` 0600 + `chmod` 复核（Windows ACL）、破坏性写逐次确认（三类 + 20 秒 + `403 confirm_denied` + 不落库 + 审计记失败）、审计导出 `导出审计日志…`（逐字节一致、不含 token、诊断包不收）；两版信息一致；无旧名新增 |
| 测试（+20 用例） | `policy.test.ts` 升 **76** 行（`isDestructiveWrite` 全分支 ≥5 用例）；`gateway.test.ts` 升 **481** 行（既有 404 子用例改 `set_rating { ids:[404] }` 保持 400 `not_found`；新增 `set_note` 弹确认→允许 / 拒绝 / 短超时 / 停止取消、`tag_photos add` 不弹、`remove` 与 `save_smart_folder` 弹确认等 ≥6 用例）；`audit.test.ts` 升 **80** 行（`exportAudit` 无文件空 / 逐字节一致 + count / 写失败抛出 ≥3）；新 `discovery.test.ts` **44** 行（往返 / 覆盖 0644 → 0600（win32 跳过 mode 断言）/ 自动建目录 ≥3）；`settingsCopy.test.ts` 升 **83** 行（+2 断言：写确认标题含「允许」、`confirm_denied` 标签含「应用内确认」）→ `npm test` **88 文件 / 644 用例**（+1 / +20） |
| 截图 | `scripts/check-screenshots.mjs`（+83）：新增 `19-agent-write-confirm`（18 截完、设置仍开着 → 点 `AI 助手接入` tab → 等总开关 `title="开启 AI 助手接入"` → 点开并等 `aria-pressed="true"` 且写开关可点 → 点写开关 → 等弹窗含标题 `允许 AI 助手整理照片信息？`、`确认开启`、6 类关键词、`不动磁盘原图、不写 XMP、不进撤销栈` → `waitStableText` + 移鼠标 + `settle` → 截图 → 点「取消」并断言弹窗关闭且写开关 `aria-pressed="false"`）；`18` 场景滚动段改写（见观察）；`manifest.json` 19 场景 |

**行数核对**：`gateway.ts` 338（≤350）/ `confirm.ts` 53 / `agent/ipc.ts` 26 / `policy.ts` 28 / `errors.ts` 28 / `discovery.ts` 61 / `audit.ts` 78 / `ipc.ts` 1599（持平）/ `preload` 366（持平）/ `types.ts` 1307（持平）/ `App.tsx` 2431（0 diff）/ `tools.ts` 442（0 diff）/ `TitleBarWithModes` 50（≤70）/ `AgentConfirmHost.tsx` 46 / `features/agent/copy.ts` 12 / `AgentPanel` 227（≤250）/ `AgentAuditSection` 88（≤110）/ `useAgentAccess` 115（≤160）/ `settings/copy.ts` 165（≤190）；新测试文件 ≤350；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`；`SettingsDialog.tsx` 0 diff。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 写权限二次确认 | ✅ `AgentPanel.tsx` 审阅：写开关 `next === true` 只 `setWriteConfirmOpen(true)`、`next === false` 直接保存；确认 `Modal` 用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc），标题 / 正文 / 6 类清单 / `取消` / `确认开启`（`disabled={agentBusy}`）；取消 / Esc / 遮罩不保存；总开关不弹；无「不再提示」；19 场景实测「点写开关 → 弹窗出现 → 点取消 → 弹窗关闭且写开关 `aria-pressed=false`」；新 tsx 无裸中文字面量 |
| 2 | 破坏性写分类 | ✅ `policy.ts` 审阅：`isDestructiveWrite` 仅三类为 true（`tag_photos` 需 `action === 'remove'`，非对象 args 安全返回 false）；`policy.test.ts` 76 行覆盖全分支（≥5 用例）；`authorize` 未改 |
| 3 | 逐次确认与错误码 | ✅ `confirm.ts` 审阅（20s 常量、无窗口立即 false、全窗口 send、超时移出、`resolveAgentConfirm` 未知 id false、`cancelPendingAgentConfirms`）；`errors.ts` +`confirm_denied`；`gateway.ts` 在 `authorize` 后 / `withTimeout` 任务内 / `callTool` 前确认，`ERROR_STATUS.confirm_denied = 403`，`stopAgentGateway` 先取消在途；`gateway.test.ts` 新增覆盖 允许 / 拒绝 / 短超时 / 停止取消 / `add` 不弹 / `remove` 与 `save_smart_folder` 弹 / `set_note` 未确认前不落库；既有 404 子用例改 `set_rating { ids:[404] }` 仍 400 `not_found` + 审计 `ok:false` |
| 4 | 渲染层确认宿主 | ✅ `AgentConfirmHost.tsx` 审阅（订阅退订、队列逐个显示、`Modal`、动作中文 `actions[tool] ?? tool`、「拒绝」/「允许这一次」/ 关闭 / Esc / 遮罩 → `agentConfirmResponse(id, allow)`、`data-agent-confirm`）；`features/agent/copy.ts` 承载全部文案；挂 `TitleBarWithModes.tsx`（50 ≤70）；**`App.tsx` 2431 0 diff** |
| 5 | 审计独立导出 | ✅ `audit.ts` `exportAudit`（无文件空 / 原样写出 / `count` 非空行数 / 写失败抛出）；`agent/ipc.ts` `agent:audit:export`（标题 `导出审计日志`、默认名 `framepick-agent-audit-<stamp>.jsonl`、`JSON Lines` filter、取消 `null`）；`useAgentAccess.exportAgentAudit()` + `AgentAuditSection` 头部按钮与成功 / 失败提示；`audit.test.ts` 80 行（≥3 用例）；`settingsCopy.test.ts` +2 断言 |
| 6 | token 文件 0o600 | ✅ `discovery.ts` `writeDiscoveryFile`（`mkdirSync` + `writeFileSync mode 0o600` + `try chmodSync 0o600`）；`gateway.ts` 改调之、旧 import 已清理；`discovery.test.ts` 44 行（读写往返 / 覆盖收紧（win32 跳过 mode 断言并注释）/ 自动建目录） |
| 7 | 错误码 / 文案 | ✅ `AgentToolErrorCode` 联合 + `ERROR_STATUS`（403）+ settings `AGENT_ERROR_CODES` 8 个 + `AGENT_ERROR_LABELS.confirm_denied`；`AGENT_WRITE_CONFIRM_*` / `AGENT_AUDIT_EXPORT*` 进 `components/settings/copy.ts`；`features/agent/copy.ts` 承载确认宿主文案；`grep` 新 tsx / 新 ts 无裸中文字面量 |
| 8 | README 两版 | ✅ 两版各 6 行改动：写权限二次确认 / 0600 与 ACL / 破坏性写逐次确认（三类 + 20 秒 + 403 `confirm_denied`）/ 审计导出（逐字节一致、不含 token、诊断包不收）；信息一致；无旧名新增 |
| 9 | IPC / 类型 / 行数 | ✅ 见「行数核对」；`tools.ts` 442 / `catalog.ts` / `snippet.ts` / `db.ts` / `settings.ts` / `SettingsDialog.tsx` / `package*.json` 0 diff |
| 10 | 单测与守卫 | ✅ `npm test` **88 文件 / 644 用例**全过（基线 87/624，+1 / +20）；`typecheck` ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓（292 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`build` ✓ |
| 11 | 截图 19 场景 | ✅ 首跑 `18-about-metrics` 差异 6307 px / 0.4632%（详见观察：滚动竞态）→ 修 `check-screenshots.mjs` 18 场景滚动段 → `update:screenshots --scene 18-about-metrics` 重录（295,029 B）→ 全量复跑 **19 场景通过**（`18` / `19` 零差异；其余 16 场景 0 差异；`13-pick-export-pdf` 286 px / 0.0210% 既有日期）；`manifest.json` 19 场景；`19-agent-write-confirm.png` 215,925 B 人工复核：标题「允许 AI 助手整理照片信息？」+ 6 类写能力 + 边界说明 + 取消 / 确认开启，背景为 AI 助手接入页（含「已开启 AI 助手接入（只读）：写工具会被拒绝」） |
| 12 | 交付 | ✅ commit `bed311b`（含「批次 5-C」）；真机走查 31 项通过（Trae 交付说明，含 `/rpc` 触发 `set_note` 拒绝 / 允许 / 超时、`tag_photos add/remove`、`save_smart_folder`、导出审计日志逐字节比对、默认只读）；未建 tag / 未 push / 未归档（本文件、18 基线重录与滚动修复由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **18 场景滚动竞态（WorkBuddy 归档时根治）**：5-C 验收首跑 `18-about-metrics` 又出现 6307 px 差异——Trae 本机把基线重录为 321 行起（295,496 B），WorkBuddy 本机 current 为 320 行起（295,029 B），`run3 vs run1 = 0`、`run3 vs trae baseline = 6307`。根因：原脚本在 6 行统计加载完成前就 `scrollTop = scrollHeight`，随后内容高度变化触发 Chromium 滚动锚定，留下 1px 纵向位差（两台机器各自稳定在自己的取值）。修复：`waitStableText` 之后再滚 → `requestAnimationFrame` 连续三帧 `scrollTop = scrollHeight` → `waitFor` 断言 `|scrollTop + clientHeight − scrollHeight| ≤ 1`；随后 `update:screenshots --scene 18-about-metrics` 重录为 295,029 B 并全量复跑 19 场景通过。5-B 归档 README 里「可考虑 `Math.round(scrollTop)`」的猜测由本修复取代。
- **18 场景含 `appInfo.version`**：升版本号后需重录该场景；`19-agent-write-confirm` 不含版本号，但弹窗文案（标题 / 6 类清单 / 边界句）改动时需同步重录。
- **开关属性是 `aria-pressed`**（`SwitchRow` 既有实现），proposal §3.5 写的 `aria-checked` 以实际实现为准，19 场景断言用 `aria-pressed`。
- **`gateway.ts` 338 逼近 350 上限**：后续若再往网关加逻辑，需先把 `runToolCall` 的确认分支或 discovery 写入抽到 `confirm.ts` / `policy.ts` 以外的新文件，或等量置换。
- **`errors.ts` 30 → 28**：加 `'confirm_denied'` 的同时压行了既有注释（语义未变）。
- **`exportAudit` 的 `count` = 非空行数**（坏行也计入，只用于提示；不解析不改写保证逐字节一致）。
- **20 秒超时不可配置**（仅 `startAgentGateway({ confirmTimeoutMs })` 测试注入）；主进程无窗口（如所有窗口关闭）→ 立即拒绝；应用退出 / 网关停止时在途确认视为拒绝。
- **`chmodSync` 在 Windows 抛错被忽略**：Windows 上 token 文件权限由用户目录 ACL 保护（README 已写明）；mac / linux 权限收紧由 `discovery.test.ts` 在 POSIX runner 上覆盖（本机 win32 跳过 mode 断言）。
- **`check:screenshots` 末尾清理 `.smoke/visual-*` 仍可能被本机沙箱批量删除保护拦截**（环境问题，目录已 gitignore）；`13-pick-export-pdf` 仍带 ~0.02% 既有日期差异（<0.05% 阈值）。
- **未做（按计划）**：不做「总是允许 / 本次会话记住」；不做按工具类型开关；不改诊断包（审计不进 zip）；不做审计自动轮转 / 清空入口；不新增工具 / 设置项 / 依赖。

---

## 对后续批次的意义

- 批次 5：5-A ✅ → 5-B ✅ → **5-C ✅** → 5-D `harden-reliability`（磁盘满 / 外接盘拔出 / 权限拒绝场景测试 + 崩溃后诊断包引导）待写。
- 批次 6：i18n（界面串英文化；`19` 场景文案届时需同步）。
- 当前测试基线 **88 文件 / 644 用例**；截图 **19 场景**；`CURRENT_SCHEMA = 12`；快照 29 条无变化。
- 5-D 可复用：`confirm.ts` 的「主进程 pending + 渲染层 Modal」模式、`agent/ipc.ts` 的 `register*Ipc` 追加注册模式（根 `ipc.ts` 合并行持平）、`AgentConfirmHost` 的队列宿主模式；截图脚本的「先等布局稳定再滚动并断言到底」写法适用于所有含动态高度 + 滚动的场景。
