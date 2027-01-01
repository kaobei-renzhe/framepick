# Change 提案 · harden-reliability（批次 5-D：可靠性收尾——崩溃后诊断包引导 + 磁盘满 / 权限拒绝 / 外接盘拔出故障注入 + 导出写后回读补全）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 5 第 5 条「可靠性收尾：磁盘满 / 外接盘拔出 / 权限拒绝场景单测或脚本；崩溃后诊断包引导；导出写后回读」；《拾帧_产品路线图_v0.1.md》Phase 3。
> 批次 5 顺序：5-A `enable-update-channel` ✅ → 5-B `add-local-metrics` ✅ → 5-C `harden-agent-access` ✅ → **5-D 本篇（批次 5 收尾）**；之后批次 6（i18n）。
> 基线：`feat/pc-local` @ 5-C 归档后 HEAD（**`4ef1775`**）；工作区干净；测试 **88 文件 / 644 用例**；截图 **19 场景**；`CURRENT_SCHEMA = 12`；快照 29 条。

---

## ① Why（为什么改）

- **崩溃之后没有任何引导**：主进程未捕获异常会写日志并 `app.exit(1)`（`crash.ts`），渲染进程崩溃有系统弹窗；但主进程崩溃 / 被强制结束 / 断电后，下次启动完全静默——用户不知道上次出过事，更不知道可以把诊断包发给开发者。任务单明确要求「崩溃后诊断包引导」。
- **磁盘满 / 权限拒绝 / 外接盘拔出没有测试护栏，且有两处真实漏洞**：
  1. `finals.ts` 每张导出失败时把原始英文错误（`ENOSPC: no space left on device, write`、`EACCES: permission denied…`）直接塞进结果面板失败列表，用户看不懂；
  2. `ZipWriter` 在 `addFile` / `finish` 中途 `writeSync` 抛错时**不关闭 fd**（`closeSync` 只在 `finish()` 末尾），`diagnostic.ts` 的 `rmSync(targetZip)` 在 Windows 上因句柄未关删不掉半截 zip；`createBackup` 写失败时根本不清理半截 `image-nest-auto-*.zip`，磁盘满时每次重试都会在备份目录多留一个坏 zip。
- **写后回读只做了成片**（4-E `verifyWrittenFile`）：项目打包交付的两份清单（`交付清单.json` / `交付清单.txt`）写完没有回读校验——磁盘满写出空文件 / 截断时会照样标记「已交付」。
- 「外接盘拔出」已有卷监控（`volumes.ts` 每 5 秒探测盘符 + 主界面横幅）但**零单测**；导出目标盘被拔、图库所在盘离线等场景没有自动化护栏。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/reliability/session.ts`（≤140 非空，**不引 electron**） | 会话标记 `<userData>/session.json` + 崩溃判定：`configureReliability(dir\|null)`（未配置全 no-op 并清空内存态）、`initSession(options?)`、`markCleanExit()`、`markFatalExit(summary)`、`getCrashReport()`、`ackCrash()`（§3.1） |
| **新增** `src/main/reliability/ipc.ts`（≤50 非空） | `registerReliabilityIpc()`：`reliability:crash-report`（→ `getCrashReport()`）、`reliability:crash-ack`（→ `ackCrash()`） |
| `src/main/crash.ts`（64 → ≤72 非空） | `handleFatal` 在 `log.error` 之后、`flushLogs()` 之前 `markFatalExit(错误摘要)`；其余（`unhandledRejection` 只记日志、渲染进程崩溃系统弹窗、`child-process-gone`）不变 |
| `src/main/index.ts`（326 → ≤334 非空） | 在 userData 路径确定（`if (customUserData) app.setPath… else migrateLegacyUserData()`）之后模块顶层 `configureReliability(app.getPath('userData'))` + `initSession()`；`before-quit` 调 `markCleanExit()` |
| `src/main/ipc.ts`（**1599 持平**） | 合并 import 行追加 `; import { registerReliabilityIpc } from './reliability/ipc'`；注册行追加 `; registerReliabilityIpc()`（0 新行） |
| `src/shared/types.ts`（**1307 持平**） | `CrashReport { fatal: boolean; startedAt?: string; summary?: string }`；`Api` + `crashReport: () => Promise<CrashReport \| null>` / `crashAck: () => Promise<void>`（压行等量置换） |
| `src/preload/index.ts`（**366 持平**） | `crashReport` / `crashAck` 两方法（invoke；压行置换） |
| **新增** `src/renderer/src/features/reliability/copy.ts`（≤60 非空） | `CRASH_GUIDE_COPY`（§3.4 文案） |
| **新增** `src/renderer/src/features/reliability/CrashGuide.tsx`（≤140 非空） | 崩溃后诊断包引导弹窗（§3.4）：挂载读 `crashReport()`；无报告返回 `null`；有则 `Modal`（`data-crash-guide`）显示标题 / 正文 / 错误摘要 / 提示 + 按钮「导出诊断包…」「打开日志目录」「知道了」；导出复用 `exportDiagnostic`、打开日志复用 `openLogDir`；关闭 / Esc / 遮罩 → `crashAck()` 后消失 |
| `src/renderer/src/features/shell/TitleBarWithModes.tsx`（50 → ≤54 非空） | 在 `<AgentConfirmHost />` 旁渲染 `<CrashGuide />`；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff** |
| **新增** `src/main/fsErrors.ts`（≤40 非空） | 纯函数 `describeFsError(error: unknown): string`（§3.5 映射表；未知错误回退原文 / `'未知错误'`） |
| `src/main/finals.ts`（243 → ≤250 非空） | 每张导出的 `catch` 用 `describeFsError(error)` 生成 `failed[].message`；其余（`writeAtomic` `.part` 清理、`verifyWrittenFile` 写后回读、`所有照片都没能导出`）不变 |
| `src/main/delivery/manifest.ts`（110 → ≤135 非空） | 新增纯函数 `verifyBundleManifest(jsonText, txt, fileCount): { ok: boolean; reason: string \| null }`：`txt.trim()` 为空 → `交付清单.txt 为空`；JSON 解析失败 → `交付清单.json 无法解析`；`files` 非数组 → `交付清单.json 缺少文件列表`；`files.length !== fileCount` → `交付清单.json 张数不一致`；否则 `{ ok: true, reason: null }` |
| `src/main/delivery/bundle.ts`（135 → ≤180 非空） | ① 两份清单写出后 `readFileSync` 回读并 `verifyBundleManifest(json, txt, manifest.files.length)`，失败 `throw new Error('写后回读失败：' + reason)`（进统一 catch：删新建目录、重抛）；② 两处 catch 改为 `throw new Error(describeFsError(error))`（导出失败 / 清单写失败都得到中文原因；清理新建目录与「未标记已交付」行为不变） |
| `src/main/zip.ts`（185 → ≤205 非空） | `ZipWriter` 加 `private closed`；`private close()`（幂等，`try closeSync`）；**`finish()` 用 `try { … } finally { this.close() }`**（原末尾 `closeSync(this.fd)` 移除）；新增 **`abort(): void`**（只关句柄，供写失败清理用；abort 后不得再 `addFile` / `finish`） |
| `src/main/diagnostic.ts`（66 → ≤72 非空） | `exportDiagnostic` 的 catch 里先 `writer.abort()` 再 `rmSync(targetZip, { force: true })`（Windows 句柄关闭后才能真正删掉半截 zip） |
| `src/main/backup.ts`（189 → ≤205 非空） | `createBackup`：`writer` 的 addFile / finish 抛错时 `writer.abort()` → `try { rmSync(targetZip, { force: true }) }` → 重新抛错（不再留下半截 `image-nest-auto-*.zip`）；`finally` 删 `tempDb` 与成功路径不变 |
| `README.md` + `README.zh.md` | 「常见问题 / FAQ」各加 1 条「重新打开时提示『上次运行异常退出』？」（说明、导出诊断包、之后可在设置 → 关于 → 诊断日志再次导出）；两版信息一致；无旧名新增 |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 新增 **`20-crash-recovery`**（§3.8）：启动前写 `userData/session.json` 种子（`fatal: true` + 固定 `summary`）→ 固定主题后断言弹窗（标题 / 错误摘要 / 提示 / 三按钮）→ 截图 → 点「知道了」断言 `[data-crash-guide]` 消失 → 继续 01–19 场景（**19 张旧基线 0 差异**）；`manifest.json` 20 场景 |
| `tests/**` | 新 `reliability/session.test.ts`（≥8）、`fsErrors.test.ts`（≥5）、`finals.faults.test.ts`（≥4）、`volumes.test.ts`（≥4）、`zip.test.ts`（≥3）；`diagnostic.test.ts` +≥2、`delivery/manifest.test.ts` +≥4、`delivery/bundle.test.ts` +≥2（§3.7 矩阵；总新增 ≥32，文件 88 → 93） |

**明确不做（硬边界）**：

- 不改 `CURRENT_SCHEMA`（仍 12）/ 设置项 / 依赖 / 联网；不引入 crash reporter（Sentry 等）；**不自动上传诊断包**；不做自动重启 / 自动恢复。
- 不改既有 IPC 语义（`diag:*` / `volumes:*` 原样）；新增仅 `reliability:crash-report` / `reliability:crash-ack` 两个通道。
- 不改 `volumes.ts`（98）/ `scheduler.ts`（90）/ `logger.ts`（101）/ `db.ts` / `settings.ts` / `importer.ts` / `pick*` / `pickbook/**` / `projects/**` / `metrics/**` / `agent/**` / `App.tsx`（2431 0 diff）/ `SettingsDialog.tsx`（173 0 diff）/ `AboutPanel.tsx` / `useAboutSettings.ts` / `package*.json`；不改 `crash.ts` 既有渲染进程崩溃系统弹窗与 `child-process-gone` 日志。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 会话标记与崩溃判定（`src/main/reliability/session.ts`）

- 文件：`<userData>/session.json`（UTF-8 JSON；一个会话一个标记）；模块不 import `electron` / 网络模块。
- 模块状态：`let activeDir: string | null = null`；`let previous: CrashReport | null = null`；`let startedAtIso = ''`。
- `configureReliability(dir: string | null): void`：`activeDir = dir && dir.trim() ? dir : null`；**同时 `previous = null`、`startedAtIso = ''`**。**未配置（null）时其余函数全部 no-op、不建目录、不抛错**（单测 / 其它模块导入不写真实 userData）。
- `initSession(options: { now?: number; isAlive?: (pid: number) => boolean } = {}): void`：
  1. `activeDir` 为空 → return；
  2. 读 `session.json`（`readFileSync`，失败当不存在）：不存在 / 空串 → `previous = null`；
  3. 有内容 → 判定：
     - `JSON.parse` 失败或结果不是对象 → `previous = { fatal: false }`（文件在但读不懂 = 上次没走正常退出）；
     - 合法对象：`fatal = marker.fatal === true`；`pid` 取 `Number.isInteger(marker.pid) && marker.pid > 0 ? marker.pid : 0`；**当 `!fatal && pid > 0 && pid !== process.pid && isAlive(pid)` → `previous = null`（另一个实例仍在运行，不误报）**；否则 `previous = { fatal, ...(typeof marker.startedAt === 'string' && marker.startedAt ? { startedAt: marker.startedAt } : {}), ...(fatal && typeof marker.summary === 'string' && marker.summary ? { summary: marker.summary } : {}) }`；`pid === process.pid` 一律按异常退出处理（真实重启必换 pid；单测同进程模拟重启依赖此规则）；
  4. `startedAtIso = new Date(options.now ?? Date.now()).toISOString()`；把本次会话标记 `{ pid: process.pid, startedAt: startedAtIso }` 覆盖写入（`mkdirSync(activeDir, { recursive: true })` + `writeFileSync(sessionFile, JSON.stringify(marker, null, 2), 'utf8')`；异常吞掉）；
  5. 默认 `isAlive`：`process.kill(pid, 0)` 不抛 → `true`；抛且 `(error as NodeJS.ErrnoException).code === 'EPERM'` → `true`；其它 → `false`。
- `markCleanExit(): void`：`activeDir` 为空 no-op；`try { rmSync(sessionFile, { force: true }) } catch { /* 忽略 */ }`。
- `markFatalExit(summary: string): void`：`activeDir` 为空 no-op；覆盖写 `{ pid: process.pid, startedAt: startedAtIso || new Date().toISOString(), fatal: true, summary: String(summary).slice(0, 300) }`（异常吞掉）。
- `getCrashReport(): CrashReport | null`：`previous ? { ...previous } : null`；`ackCrash(): void`：`previous = null`（只清内存——磁盘上的 `session.json` 是**当前**会话的标记，不删）。

#### Scenario: 首次启动 / 遗留标记 / 正常退出 / 致命退出

- **WHEN** 全新目录 `configureReliability(dir)` + `initSession({ now })` → **THEN** `getCrashReport()` 为 `null`，`session.json` 存在且为 `{ pid: process.pid, startedAt: ISO(now) }`
- **WHEN** 目录里遗留 `{ pid: 999999, startedAt: '2027-01-01T00:00:00.000Z' }` 且 `isAlive: () => false` → `initSession({ isAlive })` → **THEN** `getCrashReport()` = `{ fatal: false, startedAt: '2027-01-01T00:00:00.000Z' }`；`session.json` 已被当前会话标记覆盖
- **WHEN** `initSession()` 后 `markCleanExit()` → **THEN** `session.json` 不存在；再次 `configureReliability(dir)` + `initSession({ isAlive: () => false })` → `getCrashReport()` 为 `null`
- **WHEN** `initSession({ now })` 后 `markFatalExit('boom: x')` → **THEN** `session.json` 含 `fatal: true`、`summary: 'boom: x'`；`configureReliability(dir)`（模拟重启清空内存）后 `initSession({ isAlive: () => false })` → `getCrashReport()` = `{ fatal: true, startedAt: ISO(now), summary: 'boom: x' }`；新标记不再含 `fatal`

#### Scenario: 另一实例 / 坏标记 / 未配置

- **WHEN** 遗留 `{ pid: 424242, startedAt }` 且 `isAlive: (pid) => pid === 424242` → **THEN** `getCrashReport()` 为 `null`（另一实例运行中）
- **WHEN** `session.json` 内容为 `'{bad'` → **THEN** `getCrashReport()` = `{ fatal: false }`（无 `startedAt` / `summary`），文件被重写为合法 JSON
- **WHEN** `configureReliability(null)` 后调 `initSession()` / `markCleanExit()` / `markFatalExit('x')` → **THEN** 均不抛错、`getCrashReport()` 为 `null`、不创建任何文件或目录；`ackCrash()` 后 `getCrashReport()` 为 `null`

### 3.2 接线（`crash.ts` / `index.ts`）

- `crash.ts`：`import { markFatalExit } from './reliability/session'`；`handleFatal`：
  ```ts
  async function handleFatal(error: unknown): Promise<void> {
    const info = describe(error)
    await log.error('crash', '主进程未捕获异常，即将退出', info)
    markFatalExit(typeof info.message === 'string' ? info.message : '未知错误')
    await flushLogs()
    checkpoint()
    app.exit(1)
  }
  ```
  `unhandledRejection` 只记日志（进程继续跑，不写 fatal）；`handleRendererGone` / `child-process-gone` 原样。
- `index.ts`：在 `if (customUserData) app.setPath('userData', customUserData)` / `else migrateLegacyUserData()` 之后（模块顶层）：
  ```ts
  configureReliability(app.getPath('userData'))
  initSession()
  ```
  `app.on('before-quit', () => { … })` 回调开头（`log.info` 之后）加 `markCleanExit()`。import 行合并或新增 1 行。

### 3.3 IPC / preload / types（快照 1599 / 366 / 1307 持平）

- `src/main/reliability/ipc.ts`：
  ```ts
  export function registerReliabilityIpc(): void {
    ipcMain.handle('reliability:crash-report', () => getCrashReport())
    ipcMain.handle('reliability:crash-ack', () => { ackCrash() })
  }
  ```
- 根 `src/main/ipc.ts`：import 行合并追加 `; import { registerReliabilityIpc } from './reliability/ipc'`；注册行追加 `; registerReliabilityIpc()`（0 新行）。
- `src/shared/types.ts`：`export interface CrashReport { fatal: boolean; startedAt?: string; summary?: string }`；`Api` 增 `crashReport: () => Promise<CrashReport | null>`、`crashAck: () => Promise<void>`（合并短 interface / 压行等量置换，非空仍 1307）。
- `src/preload/index.ts`：`crashReport: () => ipcRenderer.invoke('reliability:crash-report'), crashAck: () => ipcRenderer.invoke('reliability:crash-ack')`（并入既有行或合行置换，非空仍 366）。

### 3.4 崩溃后诊断包引导（`features/reliability/` + `TitleBarWithModes`）

- `copy.ts`（`CRASH_GUIDE_COPY`，全部文案；新 tsx 不写裸中文字面量）：
  ```ts
  export const CRASH_GUIDE_COPY = {
    title: '上次运行异常退出',
    bodyFatal: '上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。',
    bodyGeneric: '上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。',
    summaryLabel: '错误摘要',
    hint: '导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。',
    exportAction: '导出诊断包…',
    exporting: '导出中…',
    openLogDir: '打开日志目录',
    close: '知道了',
    exported: (path: string, size: string) => `已导出到 ${path}（${size}）`,
    exportFailed: (message: string) => `导出失败：${message}`,
    openFailed: (message: string) => `打开日志目录失败：${message}`
  }
  ```
- `CrashGuide.tsx`：
  - state：`report: CrashReport | null`、`busy: boolean`、`msg: string | null`、`msgError: boolean`；
  - 挂载 `window.api.crashReport().then((next) => { if (alive && next) setReport(next) }).catch(() => undefined)`（卸载置 `alive = false`）；**`report === null` 时返回 `null`（不渲染任何 DOM）**；
  - `close()`：`void window.api.crashAck().catch(() => undefined)` → `setReport(null)`；
  - `runExport()`：`busy` 防重入；`window.api.exportDiagnostic()`：`null`（取消保存框）不提示；成功 `setMsg(CRASH_GUIDE_COPY.exported(result.path, formatBytes(result.bytes)))`（`--accent-text`）；失败 `setMsg(CRASH_GUIDE_COPY.exportFailed(explainError(error)))`（`--danger-text`）；`finally` 复位 `busy`；
  - `runOpenLogDir()`：`window.api.openLogDir()` 失败 → `setMsg(CRASH_GUIDE_COPY.openFailed(explainError(error)))`（红色）；清掉旧提示；
  - 渲染：`<div data-crash-guide><Modal open title={CRASH_GUIDE_COPY.title} onClose={close}>`：正文（`report.fatal ? bodyFatal : bodyGeneric`）→ `report.fatal && report.summary` 时显示 `summaryLabel` + `summary`（`break-all select-text fs-1`，`--panel-2` 卡片，样式同 `AgentConfirmHost`）→ `hint`（`--muted`）→ 按钮行（右对齐）：`打开日志目录`（ghost，`onClick={() => void runOpenLogDir()}`）、`知道了`（ghost，`onClick={close}`）、`导出诊断包…`（primary，`disabled={busy}`，文案 busy 时 `exporting`）；底部提示行（`msg` 存在时，`break-all select-text fs-2`，颜色按 `msgError`）；
  - 纯灰阶、无新动效；Esc / 遮罩 / 关闭按钮 → `Modal.onClose` = `close`（视同「知道了」）；`explainError` 取自 `../../lib/errorHint`、`formatBytes` 取自 `../../lib/format`；`Button` / `Modal` 取自 `../../components/ui`。
- `TitleBarWithModes.tsx`：`import CrashGuide from '../reliability/CrashGuide'`；在 `<AgentConfirmHost />` 之后渲染 `<CrashGuide />`（与 `TitleBar` 同级；不参与布局）。

### 3.5 文件系统错误文案（`src/main/fsErrors.ts`）

```ts
export function describeFsError(error: unknown): string
```

| `error.code` | 返回 |
| --- | --- |
| `ENOSPC` / `EDQUOT` | `磁盘空间不足（{code}）` |
| `EACCES` / `EPERM` / `EROFS` | `没有权限写入该位置（{code}）` |
| `ENOENT` / `ENOTDIR` / `EIO` / `EBUSY` / `ENXIO` | `目标文件或磁盘不可用（{code}）` |
| 无 code 的 `Error`（含业务 `new Error('原文件不在了')`） | `error.message` 原样 |
| 其它 | `String(error)`；`null` / `undefined` / 空串 → `'未知错误'` |

使用：`finals.ts` 外层 `catch (error)` → `const message = describeFsError(error)` → `failed.push({ id, name, message })` + `log.warn('finals','导出跳过一张',{ id, error: message })`（`writeAtomic` 的 `.part` 清理与 `所有照片都没能导出` 抛错不变）；`delivery/bundle.ts` 两处 catch（导出失败 / 清单写失败）→ `rmSync(dir, …)` 后 `throw new Error(describeFsError(error))`。

### 3.6 导出写后回读补全与半截 zip 清理

- `manifest.ts`：
  ```ts
  export function verifyBundleManifest(
    jsonText: string,
    txt: string,
    fileCount: number
  ): { ok: boolean; reason: string | null }
  ```
  规则见 §② 表；纯函数、不抛错。
- `bundle.ts` 清单段：
  ```ts
  try {
    writeFileSync(join(dir, '交付清单.json'), JSON.stringify(manifest, null, 2), 'utf8')
    writeFileSync(join(dir, '交付清单.txt'), manifestText(manifest), 'utf8')
    const readback = verifyBundleManifest(
      readFileSync(join(dir, '交付清单.json'), 'utf8'),
      readFileSync(join(dir, '交付清单.txt'), 'utf8'),
      manifest.files.length
    )
    if (!readback.ok) throw new Error(`写后回读失败：${readback.reason ?? '未知原因'}`)
    updated = input?.markDelivered !== false ? setDelivered({ projectId: project.id, delivered: true }) : getProject(project.id)
  } catch (error) {
    rmSync(dir, { recursive: true, force: true })
    throw new Error(describeFsError(error))
  }
  ```
  （`import { readFileSync } from 'node:fs'`；导出阶段 catch 同样 `throw new Error(describeFsError(error))`）
- `zip.ts`：
  - 加 `private closed = false`；`private close(): void { if (this.closed) return; this.closed = true; try { closeSync(this.fd) } catch { /* 已关闭 */ } }`；
  - `finish()`：函数体包 `try { …（原逻辑，删末尾 closeSync 那一行）… } finally { this.close() }`；
  - `abort(): void { this.close() }`（供写失败清理；abort 后不得再 `addFile` / `finish`）。
- `diagnostic.ts`：catch 块第一行 `writer.abort()`（再 `rmSync` target、`throw error`）。
- `backup.ts` `createBackup`：`const writer = new ZipWriter(targetZip)` 之后包一层 `try { …addFile / finish… } catch (error) { writer.abort(); try { rmSync(targetZip, { force: true }) } catch { /* 清理失败不掩盖原始错误 */ } throw error }`；外层 `finally` 与成功 `return` 不变。

### 3.7 故障注入测试矩阵（新增 ≥32 用例；文件 88 → 93）

| 场景 | 注入方式 | 必须断言 | 用例 |
| --- | --- | --- | --- |
| 会话标记：首次 / 遗留 / 正常退出 / 致命 / 另一实例 / 坏标记 / ack / 未配置 | 临时目录 + `isAlive` 注入 + 直接写 `session.json` | §3.1 两个 Scenario 全部状态；不触碰真实 userData | 新 `src/main/reliability/session.test.ts`（≥8） |
| `describeFsError` 映射 | 直接构造带 `code` 的对象 / Error | §3.5 全表 + 未知回退 + `null` → `未知错误` | 新 `src/main/fsErrors.test.ts`（≥5） |
| 导出成片磁盘满（render） | 部分 mock `node:fs/promises`：`writeFile` 对 `.part` 抛 `ENOSPC` | 该张 `failed[0].message === '磁盘空间不足（ENOSPC）'`；目标无 `A.jpg` 与 `.part` 残留；另一张仍成功（`count === 1`） | 新 `src/main/finals.faults.test.ts`（≥4） |
| 导出成片权限拒绝（render） | 同上抛 `EACCES` | `failed[0].message === '没有权限写入该位置（EACCES）'` | 同上 |
| 导出原件磁盘满（copy） | 部分 mock `copyFile` 抛 `ENOSPC` | `failed[0].message === '磁盘空间不足（ENOSPC）'`；无 `.part` 残留 | 同上 |
| 导出中途外接盘拔出（目标消失） | 所有 `writeFile` 抛 `ENOENT` | `exportFinalsTo` reject `所有照片都没能导出`；目录内无 `.part` / 无残留文件 | 同上 |
| 卷监控：图库盘离线 / 插回 | mock `electron.powerMonitor`、`./db`、`./repo`、部分 mock `node:fs.existsSync` + fake timers 推进 5s | 回调 `libraryOffline: true` → `libraryOffline: false, libraryRecovered: true`；`offlineSources` / `recoveredSources` 列出 Z 盘路径；状态不变不重复回调；`stopVolumeWatch` 后不再回调且状态复位 | 新 `src/main/volumes.test.ts`（≥4） |
| ZipWriter 句柄 | 真实临时文件 | `abort()` 后可 `rmSync`（Windows 句柄未关会失败）；`abort()` 幂等；正常 `finish()` 后可删 | 新 `src/main/zip.test.ts`（≥3） |
| 诊断包写入中途磁盘满 | 部分 mock `node:fs.writeSync` 第 2 次抛 `ENOSPC` | `exportDiagnostic` 抛出；`target` 不存在、目录内无 `.zip` 残留（验证 `abort` + 清理） | `diagnostic.test.ts` +≥2（另 1：目标父目录不存在 → 抛出且无残留） |
| 清单回读纯函数 | 直接调用 | 正常 `{ ok:true, reason:null }`；空 / 全空白 txt → `交付清单.txt 为空`；坏 JSON → `交付清单.json 无法解析`；缺 `files` → `交付清单.json 缺少文件列表`；张数不符 → `交付清单.json 张数不一致` | `delivery/manifest.test.ts` +≥4 |
| 打包交付清单写失败（磁盘满）/ 回读失败 | `bundle.test.ts` 顶部对 `node:fs` 做部分 mock（默认透传，`vi.hoisted` fault 开关仅在两个新用例开启并复位）：`writeFileSync` 对 `交付清单.json` 抛 `ENOSPC`；`readFileSync` 对 `交付清单.txt` 返回 `'   '` | 均 reject：① 消息 `磁盘空间不足（ENOSPC）`；② 消息 `写后回读失败：交付清单.txt 为空`；两次都断言 `parentDir` 下无 `拾帧交付_*` 残留、`getProject(id).deliveredAt === null` | `delivery/bundle.test.ts` +≥2 |

> 说明：故障注入一律在测试内用 `vi.mock(..., async (importOriginal) => ({ ...(await importOriginal()), … }))` 局部替换 + `vi.hoisted` 开关注入，**生产代码不为测试加分支 / 环境变量**；测试文件可豁免 R4 禁用词限制，但不得用 `any` 破坏 `typecheck`。

### 3.8 截图（19 → 20 场景）

- 启动前（与 `metrics.json` 种子同处，`userData` 建好后、spawn 前）写 `userData/session.json`：
  ```json
  { "pid": 424242, "startedAt": "2027-01-01T00:00:00.000Z", "fatal": true, "summary": "TypeError: Cannot read properties of undefined (reading \"id\")" }
  ```
- 在 `await waitFor(… '主题与皮肤生效')`（固定 dark / classic 后的那次 reload 之后、`01-welcome` 之前）插入 20 场景：
  1. `waitFor` `!!document.querySelector('[data-crash-guide]') && document.body.innerText.includes('上次运行异常退出')`（崩溃恢复引导弹窗）；
  2. `waitFor` 正文含 `错误摘要`、`TypeError: Cannot read properties of undefined (reading "id")`、`导出诊断包…`、`打开日志目录`、`知道了`；
  3. `waitStableText` + 移鼠标（`y: 8`）+ `settle` → 截图 **`20-crash-recovery`**（`!onlyScene || onlyScene === '20-crash-recovery'` 时）；
  4. 点文本为 `知道了` 的按钮 → `waitFor` `!document.querySelector('[data-crash-guide]')`（调用 `crashAck` 后不再弹）；之后继续既有 `01-welcome` 流程（reload 后 `crashReport()` 返回 `null`，后续 19 场景不受影响）；
- `SCENES` 末尾追加 `20-crash-recovery`（`description: '崩溃后诊断包引导弹窗（批次 5-D 新增）'`；`state` 写明种子 / 断言 / 点「知道了」关闭）；
- 只重录 20：`npm run update:screenshots --scene 20-crash-recovery`（写 `20-crash-recovery.png` 并把 `manifest.json` 重写为 20 条；**不要跑全量 `update:screenshots`**，避免动到 19 张旧基线）；随后 `npm run check:screenshots` 全量校验 **20 场景通过**（19 张旧基线 0 差异；`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）；人工复核 `20-crash-recovery.png`（标题 / 错误摘要 / 提示 / 打开日志目录 / 知道了 / 导出诊断包…；背景为欢迎页 dark classic）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **会话标记与崩溃判定**：`src/main/reliability/session.ts` 按 §3.1 实现（`configureReliability` 重置内存态且未配置全 no-op；`initSession` 覆盖写标记前先判定；坏标记视为异常退出；另一活实例不误报；`pid === process.pid` 视为异常退出；`markFatalExit` 截断 300 字符并保留会话 `startedAt`；`ackCrash` 只清内存）；`session.test.ts` ≥8 用例覆盖 §3.1 两个 Scenario。
2. **接线**：`crash.ts` `handleFatal` 在 `log.error` 后、`flushLogs` 前 `markFatalExit`（64 → ≤72）；`index.ts` 在 userData 路径确定后 `configureReliability` + `initSession`、`before-quit` 调 `markCleanExit`（326 → ≤334）；`unhandledRejection` / 渲染进程崩溃 / 子进程退出行为不变。
3. **IPC / preload / types**：`reliability/ipc.ts` `registerReliabilityIpc()`（2 通道）；根 `ipc.ts` **1599 持平**；`preload` **366 持平**（`crashReport` / `crashAck`）；`types.ts` **1307 持平**（`CrashReport` + Api 2 方法）；不新增其它 IPC、不改 `diag:*` / `volumes:*`。
4. **崩溃后诊断包引导 UI**：`features/reliability/CrashGuide.tsx` + `copy.ts`：无报告不渲染；`Modal`（`role="dialog"` + `aria-modal` + Esc；根 `data-crash-guide`）；标题「上次运行异常退出」；fatal / 通用两种正文；fatal 且有 summary 显示「错误摘要」；提示含「脱敏」「不含照片、图库路径、API Key 与数据库文件」；按钮 `打开日志目录` / `知道了` / `导出诊断包…`（busy 时 `导出中…` 且禁用）；导出成功 `已导出到 path（size）`、取消不提示、失败红 `导出失败：…`；打开日志目录失败红；关闭 / Esc / 遮罩 → `crashAck()` 后消失；文案全在 `copy.ts`、新 tsx 无裸中文字面量；`explainError` 统一；挂 `TitleBarWithModes.tsx`（50 → ≤54，≤70）；**`App.tsx` 2431 / `SettingsDialog.tsx` 173 0 diff**。
5. **文件系统错误文案**：`fsErrors.ts` `describeFsError` 按 §3.5（含 `EDQUOT` / `EROFS` / `ENXIO` 等全表与未知回退）；`finals.ts` 失败列表用 `describeFsError`；`bundle.ts` 两处 catch 用 `describeFsError` 包装；`fsErrors.test.ts` ≥5。
6. **写后回读补全**：`manifest.ts` `verifyBundleManifest`（4 类 reason 与 ok）；`bundle.ts` 写两份清单后 `readFileSync` 回读，失败 `写后回读失败：{reason}` → 清理新建目录、重抛、**项目不标记已交付**；`manifest.test.ts` +≥4；`bundle.test.ts` +≥2。
7. **半截 zip 清理**：`ZipWriter.abort()` + `finish()` finally 关闭句柄；`diagnostic.ts` catch 先 `abort()` 再删；`backup.ts` `createBackup` 写失败 `abort()` + 删半截 zip + 重抛（成功路径与 `finally` 删 `tempDb` 不变）；`zip.test.ts` ≥3、`diagnostic.test.ts` +≥2。
8. **故障注入**：`finals.faults.test.ts` ≥4（ENOSPC / EACCES / copy ENOSPC / ENOENT 全部失败）按 §3.7 断言（中文原因 + 无 `.part` 残留 + 其余张继续 / 全军覆没抛错）；`volumes.test.ts` ≥4（库盘离线 / 插回、导入目录盘离线 / 插回、不重复回调、`stopVolumeWatch` 复位）；生产代码无测试专用分支。
9. **README 两版**：FAQ 各加 1 条（标题 / 正文 / 导出诊断包 / 设置 → 关于 → 诊断日志可再次导出）；信息一致；无旧名新增。
10. **单测与守卫**：新增 ≥32 用例（session ≥8 / fsErrors ≥5 / finals.faults ≥4 / volumes ≥4 / zip ≥3 / diagnostic +2 / manifest +4 / bundle +2）；文件 88 → **93**；`npm test` 全过（总用例 ≥676，报实际）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上升）/ `build` 全绿。
11. **截图 20 场景**：新增 `20-crash-recovery`（§3.8；基线图人工复核：弹窗标题「上次运行异常退出」+ 错误摘要 + 提示 + 打开日志目录 / 知道了 / 导出诊断包…）；其余 **19 场景 0 差异**（`13` 既有日期差异 <0.05%）；`update:screenshots --scene 20-crash-recovery` 后复跑 **20 场景通过**；`manifest.json` 20 场景。
12. **真机走查与交付**：① 正常退出再启动 → 不弹引导；② 强制结束进程（任务管理器结束 / `taskkill /F`，进程来不及走 `before-quit`）后重启 → 弹「上次运行异常退出」通用正文（无错误摘要）→ 点「知道了」→ 关闭；再重启 → 不再弹；③ 再强制结束后重启 → 点「导出诊断包…」→ 保存框选位置 → 提示 `已导出到 …（…）`；zip 只含 `framepick.log*` 与 `diagnostic.json`（无照片 / 配置 / 数据库）；取消保存框不提示；④ 设置 → 关于 → 诊断日志 仍可正常导出诊断日志 / 打开日志目录；⑤ 导出到被删掉的目标目录（真机）：结果面板失败列表显示 `目标文件或磁盘不可用（ENOENT）` 之类中文原因（可用资源管理器删除目标文件夹后点导出复现，做不做均可，单测已覆盖）。交付说明：commit hash、文件、行数前后、测试数、截图归因、走查记录；一个 commit（「批次 5-D」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：异常退出可解释（弹窗说明 + 错误摘要 + 诊断包出口）；错误原因说人话（`describeFsError`）。
- II 用户数据：诊断包只含脱敏日志与运行环境、不自动上传；写失败不留半截文件、不误标已交付；不改任何既有数据语义。
- III 迁移：不触 schema（12）与配置结构；`session.json` 为新增运行时标记（非用户数据，`before-quit` 删除）。
- IV 验证：纯函数单测（session / fsErrors / verifyBundleManifest）+ 故障注入（finals / bundle / diagnostic / zip）+ 卷监控假定时器单测 + 20 场景截图 + 守卫 + 真机走查（强制结束 / 导出诊断包 / 正常退出）。
- V 本地优先：全部本机；零新依赖；零网络新增。
