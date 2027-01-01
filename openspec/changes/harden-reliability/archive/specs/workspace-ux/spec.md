# Delta 规格 · workspace-ux（harden-reliability）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 5-D）。新增全局 `CrashGuide`（挂在 `TitleBarWithModes`）——崩溃后启动时弹「上次运行异常退出」引导导出诊断包；视觉回归新增 `20-crash-recovery`（19 → 20 场景）。

---

## ADDED Requirements

### Requirement: 崩溃后诊断包引导弹窗（`features/reliability/CrashGuide.tsx`）

- 新目录 `src/renderer/src/features/reliability/`：
  - `copy.ts`（≤60 非空，`CRASH_GUIDE_COPY`）：
    - `title: '上次运行异常退出'`
    - `bodyFatal: '上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。'`
    - `bodyGeneric: '上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。'`
    - `summaryLabel: '错误摘要'`
    - `hint: '导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。'`
    - `exportAction: '导出诊断包…'`、`exporting: '导出中…'`、`openLogDir: '打开日志目录'`、`close: '知道了'`
    - `exported(path, size) => \`已导出到 ${path}（${size}）\``、`exportFailed(message) => \`导出失败：${message}\``、`openFailed(message) => \`打开日志目录失败：${message}\``
  - `CrashGuide.tsx`（≤140 非空）：
    - 挂载 `window.api.crashReport()`（卸载后不 setState；失败静默）；`report === null` → **返回 `null`（不渲染任何 DOM）**；
    - `close()`：`void window.api.crashAck().catch(() => undefined)` → `setReport(null)`；
    - `runExport()`：防重入 `busy`；`window.api.exportDiagnostic()`：`null`（取消保存框）不提示；成功 `setMsg(CRASH_GUIDE_COPY.exported(result.path, formatBytes(result.bytes)))`（`--accent-text`）；失败 `setMsg(CRASH_GUIDE_COPY.exportFailed(explainError(error)))`（`--danger-text`）；`finally` 复位 `busy`；
    - `runOpenLogDir()`：清旧提示 → `window.api.openLogDir()` 失败 → `setMsg(CRASH_GUIDE_COPY.openFailed(explainError(error)))`（红色）；
    - 渲染：`<div data-crash-guide><Modal open title={CRASH_GUIDE_COPY.title} onClose={close}>`：正文（`report.fatal ? bodyFatal : bodyGeneric`）→ `report.fatal && report.summary` 时显示 `summaryLabel` + `summary`（`break-all select-text rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--muted)]`）→ `hint`（`fs-2 leading-[1.55] text-[var(--muted)]`）→ 按钮行（右对齐，`flex items-center justify-end gap-1.5 pt-1`）：`打开日志目录`（ghost，`onClick={() => void runOpenLogDir()}`）/ `知道了`（ghost，`onClick={close}`）/ `导出诊断包…`（primary，`disabled={busy}`，busy 时文案 `exporting`）→ 提示行（`msg` 存在时，`break-all select-text fs-2 leading-[1.55]`，颜色按 `msgError`）；
    - `Modal` 自带 `role="dialog"` + `aria-modal` + 焦点循环 + Esc；Esc / 遮罩 / 关闭按钮 → `close()`（视同「知道了」= `crashAck`）；纯灰阶、无新动效；新 tsx 无裸中文字面量；错误统一 `explainError`；`formatBytes` 取自 `../../lib/format`、`Button` / `Modal` 取自 `../../components/ui`；
- 挂载点：`features/shell/TitleBarWithModes.tsx`（48 → 50 → **52** 非空，≤70）：在 `<AgentConfirmHost />` 之后渲染 `<CrashGuide />`（不参与布局、不挡菜单 / 拖拽 / ⌘K）；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff**。
- 数据口径：`crashReport` / `crashAck` 见 `reliability` 域；导出 / 日志目录复用既有 `exportDiagnostic` / `openLogDir`（`diag:*` 语义不变）。

#### Scenario: 崩溃后启动 / 导出 / 关闭

- **WHEN** 主进程给出 `crashReport()` = `{ fatal: true, startedAt, summary: 'boom' }`
- **THEN** 启动后弹出「上次运行异常退出」：正文为 `bodyFatal` + 「错误摘要」卡片显示 `boom` + `hint` + 按钮 `打开日志目录` / `知道了` / `导出诊断包…`；根节点带 `data-crash-guide`
- **WHEN** 点「导出诊断包…」并选保存位置成功（`{ path, bytes }`）
- **THEN** 提示 `已导出到 <path>（<size>）`（`--accent-text`）；期间按钮禁用并显示 `导出中…`；在保存框点取消不显示任何提示；写失败显示红色 `导出失败：…`
- **WHEN** 点「知道了」（或 Esc / 遮罩）
- **THEN** 调 `crashAck()` 后弹窗消失；再次渲染 `crashReport()` 返回 `null` → 不再出现
- **WHEN** `crashReport()` 返回 `null`（正常退出后启动）
- **THEN** 不渲染任何 DOM（既有 19 场景不受影响）

### Requirement: 视觉回归基线（截图场景 19 → 20）

- `scripts/check-screenshots.mjs`：
  - 启动 Electron 前（与 `metrics.json` 种子同处）写 `userData/session.json` 种子：`{ "pid": 424242, "startedAt": "2027-01-01T00:00:00.000Z", "fatal": true, "summary": "TypeError: Cannot read properties of undefined (reading \"id\")" }`；
  - 在固定 dark / classic 的 reload 之后（`主题与皮肤生效` 断言之后）、`01-welcome` 之前：
    1. `waitFor` `!!document.querySelector('[data-crash-guide]') && document.body.innerText.includes('上次运行异常退出')`；
    2. `waitFor` 正文含 `错误摘要`、`TypeError: Cannot read properties of undefined (reading "id")`、`导出诊断包…`、`打开日志目录`、`知道了`；
    3. `waitStableText` + 移鼠标（`y: 8`）+ `settle` → 截图 **`20-crash-recovery`**（`!onlyScene || onlyScene === '20-crash-recovery'` 时）；
    4. 点文本为 `知道了` 的 `button` → `waitFor` `!document.querySelector('[data-crash-guide]')` → 继续既有 `01-welcome` 流程（后续 reload 后 `crashReport()` 返回 `null`，不再出现）；
  - `SCENES` 末尾追加 `20-crash-recovery`（`description: '崩溃后诊断包引导弹窗（批次 5-D 新增）'`；`state` 写明种子 / 断言 / 点「知道了」关闭 / 后续 01–19 场景 0 差异）；
  - 只重录 20：`npm run update:screenshots --scene 20-crash-recovery`（写 `20-crash-recovery.png` + `manifest.json` 重写为 20 条；**不跑全量 update** 以免动 19 张旧基线）；`npm run check:screenshots` 全量 **20 场景通过**（`20` 0 差异；19 张旧基线 0 差异；`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）；人工复核 `20-crash-recovery.png`（弹窗标题 / 错误摘要 / 提示 / 打开日志目录 / 知道了 / 导出诊断包…；背景为欢迎页 dark classic）。

#### Scenario: 20 场景通过

- **WHEN** `update:screenshots --scene 20-crash-recovery` 并人工复核 `20-crash-recovery.png` 后复跑 `npm run check:screenshots`
- **THEN** 20 场景通过（新基线 0 差异；其余 19 场景 0 差异，`13` 允许既有日期差异）；`manifest.json` 20 场景

### Requirement: 硬约束补充（新增 27）

27. 崩溃后诊断包引导 UI 约束（批次 5-D）：`CrashGuide` 只读 `crashReport` / 调 `crashAck`（**不新增其它 IPC**）、导出复用 `exportDiagnostic`、打开日志目录复用 `openLogDir`；无报告不渲染任何 DOM；用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc）、根节点 `data-crash-guide`、纯灰阶；标题 `上次运行异常退出`、fatal 显示「错误摘要」、提示必须含「脱敏」与「不含照片、图库路径、API Key 与数据库文件」；按钮 `打开日志目录` / `知道了` / `导出诊断包…`（`busy` 时 `导出中…` 禁用）；关闭 / Esc / 遮罩 = `crashAck`；文案全部进 `features/reliability/copy.ts`（新 tsx 无裸中文字面量）；错误统一 `explainError`；`features/reliability/**` 每文件 ≤350 非空（`CrashGuide` ≤140 / `copy` ≤60）；`TitleBarWithModes.tsx` ≤70（现 ≤54）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；截图 20 场景（新增 `20-crash-recovery` + 其余 19 场景 0 差异）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（当前事实 → 20 场景）

- 基线 `tests/visual/baseline/` **20 场景**（01–20）：在 `19-agent-write-confirm` 之后追加 `20-crash-recovery`（5-D 新增：崩溃后诊断包引导弹窗；种子 `userData/session.json` `fatal: true` + 固定 `summary`；截图后点「知道了」关闭并继续 01–19 场景）。
- 确定性措施追加：启动前写 `userData/session.json` 种子（`fatal: true`）；`CrashGuide` 在 `01-welcome` 截图前已点「知道了」关闭（后续 reload 不再出现）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `CrashGuide.tsx` + `copy.ts`：无报告不渲染；`Modal` + `data-crash-guide`；标题 / 两种正文 / 错误摘要 / 提示 / 三按钮 / 提示行；`exportDiagnostic`（取消不提示 / 成功 / 失败）+ `openLogDir`（失败红）+ `crashAck`；新 tsx 无裸中文字面量、`explainError`、纯灰阶。
- [ ] `TitleBarWithModes.tsx`（≤54）挂载；`App.tsx` / `SettingsDialog.tsx` 0 diff。
- [ ] 截图 20 场景通过（新增 `20-crash-recovery`、其余 19 场景 0 差异、`13` 既有日期差异）；`manifest.json` 20 场景；基线图人工复核。
- [ ] `typecheck` / `test` / 守卫 / `build` 全绿。
