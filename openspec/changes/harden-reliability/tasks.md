# 施工单 · harden-reliability（批次 5-D：可靠性收尾——崩溃后诊断包引导 + 磁盘满 / 权限拒绝 / 外接盘拔出故障注入 + 导出写后回读补全）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/`（`data-recovery` / `workspace-ux` / `platform-packaging` / `local-metrics` 的 `ipc.ts` 注册行写法）、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 4 份 delta（新域 `reliability` / `workspace-ux` / `platform-packaging` / `data-recovery`）。
> 基线：HEAD = **`4ef1775`**（5-C 归档后）；工作区干净。实际：`crash.ts` 64 / `index.ts` 326 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `SettingsDialog.tsx` 173 / `TitleBarWithModes.tsx` 50 / `finals.ts` 243 / `delivery/bundle.ts` 135 / `delivery/manifest.ts` 110 / `zip.ts` 185 / `diagnostic.ts` 66 / `backup.ts` 189 / `volumes.ts` 98 / `scheduler.ts` 90 / `logger.ts` 101；测试 **88 文件 / 644 用例**；截图 **19 场景**；`CURRENT_SCHEMA = 12`；快照 29 条。
> 原则：崩溃后引导只读 `crashReport` / `crashAck` + 复用既有 `exportDiagnostic` / `openLogDir`；**不自动上传、不自动重启**；故障注入一律在测试内 `vi.mock` 局部替换（生产代码无测试分支）；写失败不留半截文件、不误标已交付；不改 schema / 设置项 / 依赖 / 网络；快照文件非空行不增（等量置换）；新文件 ≤350 非空。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`4ef1775`、工作区干净；记录行数（见上）；通读 `src/main/{crash.ts,index.ts,zip.ts,diagnostic.ts,backup.ts,finals.ts,volumes.ts,ipc.ts}`（`ipc.ts` 合并 import 行 77 行附近、注册行 362 行附近）、`src/main/delivery/{bundle.ts,manifest.ts,bundle.test.ts,manifest.test.ts}`、`src/main/diagnostic.test.ts`、`src/preload/index.ts`（`diag:*` 所在行）、`src/shared/types.ts`（`Api` 的 diag 方法附近、`DiagnosticExportResult`）、`src/renderer/src/features/shell/TitleBarWithModes.tsx`、`src/renderer/src/features/agent/{AgentConfirmHost.tsx,copy.ts}`、`src/renderer/src/components/ui/{Modal.tsx,Button.tsx}`、`src/renderer/src/lib/{errorHint.ts,format.ts}`、`scripts/check-screenshots.mjs`（525–560 行种子与 spawn、600–640 行固定主题 / reload、1455–1490 行 manifest / update 写出）、两份 README「常见问题」段。不改代码；记录写入交付说明。

## ① 主进程：会话标记 / 错误文案 / 写后回读 / 半截清理

- [ ] **T2 · 新建 `src/main/reliability/session.ts`（≤140 非空，不引 electron）**：按 proposal §3.1：
  - 状态：`let activeDir: string | null = null`、`let previous: CrashReport | null = null`、`let startedAtIso = ''`；`SESSION_FILE = 'session.json'`；
  - `configureReliability(dir: string | null)`（空白 → null；同时重置 `previous` / `startedAtIso`）；未配置时其余函数全 no-op、不建目录不抛错；
  - `initSession(options?: { now?: number; isAlive?: (pid: number) => boolean })`：读旧标记 → 判定（无文件 null；坏标记 `{ fatal: false }`；`!fatal && pid > 0 && pid !== process.pid && isAlive(pid)` → null；否则 `{ fatal, startedAt?, summary?(仅 fatal) }`）→ `startedAtIso = ISO(now ?? Date.now())` → 覆盖写 `{ pid: process.pid, startedAt: startedAtIso }`（`mkdirSync` 递归 + `writeFileSync`，异常吞掉）；
  - `markCleanExit()`（`rmSync` force，吞错）；`markFatalExit(summary)`（覆盖写 `{ pid, startedAt: startedAtIso || now, fatal: true, summary: String(summary).slice(0, 300) }`，吞错）；
  - `getCrashReport()`（返回浅拷贝或 null）；`ackCrash()`（`previous = null`）；默认 `isAlive` 用 `process.kill(pid, 0)`（`EPERM` 也算存活）。
- [ ] **T3 · 新建 `src/main/reliability/ipc.ts`（≤50 非空）+ 改 `src/main/ipc.ts`（1599 持平）**：`registerReliabilityIpc()` 注册 `reliability:crash-report`（→ `getCrashReport()`）与 `reliability:crash-ack`（→ `ackCrash()`）；根 `ipc.ts` 合并 import 行追加 `; import { registerReliabilityIpc } from './reliability/ipc'`、注册行追加 `; registerReliabilityIpc()`（0 新行）。
- [ ] **T4 · 改 `src/main/crash.ts`（64 → ≤72）+ `src/main/index.ts`（326 → ≤334）**：`crash.ts` import `markFatalExit`；`handleFatal` 在 `log.error` 后、`flushLogs()` 前 `markFatalExit(typeof info.message === 'string' ? info.message : '未知错误')`；其余不变。`index.ts`：userData 路径确定（`if (customUserData) … else migrateLegacyUserData()`）之后模块顶层 `configureReliability(app.getPath('userData'))` + `initSession()`；`before-quit` 回调开头（`log.info` 之后）加 `markCleanExit()`；import 合并或 +1 行。
- [ ] **T5 · 改 `src/shared/types.ts`（1307 持平）+ `src/preload/index.ts`（366 持平）**：`CrashReport { fatal: boolean; startedAt?: string; summary?: string }`；`Api` + `crashReport: () => Promise<CrashReport | null>` / `crashAck: () => Promise<void>`；preload `crashReport` / `crashAck`（invoke `reliability:crash-report` / `reliability:crash-ack`）——压行 / 合并短 interface 等量置换，列前后非空行。
- [ ] **T6 · 新建 `src/main/fsErrors.ts`（≤40 非空）+ 改 `src/main/finals.ts`（243 → ≤250）+ `src/main/delivery/bundle.ts`（135 → ≤180）+ `src/main/delivery/manifest.ts`（110 → ≤135）**：
  - `fsErrors.ts`：`describeFsError(error)` 按 proposal §3.5 映射表（ENOSPC/EDQUOT → `磁盘空间不足（{code}）`；EACCES/EPERM/EROFS → `没有权限写入该位置（{code}）`；ENOENT/ENOTDIR/EIO/EBUSY/ENXIO → `目标文件或磁盘不可用（{code}）`；无 code 的 Error → `message`；其它 `String(error)`；`null`/空 → `'未知错误'`）；
  - `finals.ts`：外层 `catch (error)` → `const message = describeFsError(error)` → `failed.push({ id: source.id, name: source.name, message })`，`log.warn` 同用 `message`；
  - `manifest.ts`：`verifyBundleManifest(jsonText, txt, fileCount): { ok: boolean; reason: string | null }`（顺序：`txt.trim()` 为空 → `交付清单.txt 为空`；`JSON.parse` 失败 → `交付清单.json 无法解析`；`!Array.isArray(parsed.files)` → `交付清单.json 缺少文件列表`；`parsed.files.length !== fileCount` → `交付清单.json 张数不一致`；否则 `{ ok: true, reason: null }`；全程不抛错）；
  - `bundle.ts`：`import { readFileSync } from 'node:fs'` + `verifyBundleManifest` + `describeFsError`；导出段 catch 与清单段 catch 都 `rmSync(dir, …)` 后 `throw new Error(describeFsError(error))`；清单段按 proposal §3.6 写两份 → `readFileSync` 回读 → `verifyBundleManifest` → 失败 `throw new Error(\`写后回读失败：${readback.reason ?? '未知原因'}\`)` → 成功才 `setDelivered`。
- [ ] **T7 · 改 `src/main/zip.ts`（185 → ≤205）+ `src/main/diagnostic.ts`（66 → ≤72）+ `src/main/backup.ts`（189 → ≤205）**：
  - `zip.ts`：`private closed = false`；`private close()`（幂等、try closeSync catch）；`finish()` 整体 `try { …原逻辑（删末尾 `closeSync(this.fd)` 那一行）… } finally { this.close() }`；新增 `abort(): void { this.close() }`；
  - `diagnostic.ts`：catch 第一行 `writer.abort()`（再 `rmSync(targetZip, { force: true })`、`throw error`）；
  - `backup.ts` `createBackup`：`writer` 的 `addFile` / `finish` 包 `try { … } catch (error) { writer.abort(); try { rmSync(targetZip, { force: true }) } catch { /* 清理失败不掩盖原始错误 */ } throw error }`；成功 `return` 与 `finally` 删 `tempDb` 不变。

## ② 渲染层：崩溃后诊断包引导

- [ ] **T8 · 新建 `src/renderer/src/features/reliability/copy.ts`（≤60 非空）+ `CrashGuide.tsx`（≤140 非空）+ 改 `features/shell/TitleBarWithModes.tsx`（50 → ≤54）**：按 proposal §3.4：
  - `copy.ts`：`CRASH_GUIDE_COPY`（标题 `上次运行异常退出`、`bodyFatal` / `bodyGeneric` / `summaryLabel` `错误摘要` / `hint`（含「脱敏」「不含照片、图库路径、API Key 与数据库文件」）/ `exportAction` `导出诊断包…` / `exporting` `导出中…` / `openLogDir` `打开日志目录` / `close` `知道了` / `exported(path, size)` / `exportFailed(message)` / `openFailed(message)`，逐字按 proposal）；
  - `CrashGuide.tsx`：挂载 `crashReport()`（卸载安全）；无报告 `return null`；`<div data-crash-guide><Modal open title onClose={close}>`：正文（fatal ? bodyFatal : bodyGeneric）+ fatal 且有 `summary` 时「错误摘要」卡片（`break-all select-text fs-1`，`--panel-2`）+ `hint`（`--muted`）+ 按钮行（`打开日志目录` ghost / `知道了` ghost / `导出诊断包…` primary `disabled={busy}`、busy 文案 `exporting`）+ 底部提示行（成功 `--accent-text` / 失败 `--danger-text`，`break-all select-text fs-2`）；`close()` → `crashAck()`（catch 静默）+ `setReport(null)`；`runExport()` 调 `exportDiagnostic()`（`null` 不提示；成功 `exported(result.path, formatBytes(result.bytes))`；失败 `exportFailed(explainError(error))`）；`runOpenLogDir()` 调 `openLogDir()`（失败 `openFailed(explainError(error))`）；新 tsx 无裸中文字面量、用 `explainError`、纯灰阶；
  - `TitleBarWithModes.tsx`：import + 在 `<AgentConfirmHost />` 之后渲染 `<CrashGuide />`；`App.tsx` / `SettingsDialog.tsx` 0 diff。

## ③ 文档、测试、截图与回归

- [ ] **T9 · 改 `README.md` + `README.zh.md`**：常见问题 / FAQ 各加 1 条（`重新打开时提示「上次运行异常退出」？` / 英文对应）：说明上次没有正常退出（崩溃 / 强制结束 / 断电）、图库数据仍在磁盘上、弹窗「导出诊断包…」只含脱敏运行日志与运行环境、之后可在「设置 → 关于 → 诊断日志」再次导出；不新增旧名「存照 / photocoffer」。
- [ ] **T10 · 单测（新增 ≥32；文件 88 → 93）**：按 proposal §3.7 矩阵：
  - 新 `src/main/reliability/session.test.ts`（≥8）：首次启动 / 遗留标记 / 正常退出 / 致命退出（含截断 300 与 `startedAt` 保留）/ 另一实例存活不误报 / 坏标记 / ack / 未配置 no-op（且不建目录）/ `pid === process.pid` 按异常退出；每个用例新临时目录 + `configureReliability`；afterEach `configureReliability(null)` + 清理；
  - 新 `src/main/fsErrors.test.ts`（≥5）：全映射表 + 无 code Error 回退 message + 非 Error / null / 空串；
  - 新 `src/main/finals.faults.test.ts`（≥4）：部分 mock `node:fs/promises`（`writeFile` / `copyFile` 对 `.part` 目标按 fault 抛 `ENOSPC` / `EACCES` / `ENOENT`）；两张源图（sharp 生成）→ ENOSPC：`failed[0].message === '磁盘空间不足（ENOSPC）'`、无 `.part` 残留、另一张成功 `count === 1`；EACCES → `没有权限写入该位置（EACCES）`；copy 模式 ENOSPC；全部 `ENOENT` → reject `所有照片都没能导出` 且目录无残留；
  - 新 `src/main/volumes.test.ts`（≥4）：mock `electron`（`powerMonitor`）、`./db`（`getLibraryPath`）、`./repo`（`listSources`）、部分 mock `node:fs` 的 `existsSync`（离线盘根返回 false；在线 `Z:\\…` 虚拟返回 true；其它走 actual）+ `vi.useFakeTimers()` 推进 5000ms：库盘离线 → `libraryOffline:true`、插回 → `libraryRecovered:true`；导入目录盘离线 → `offlineSources` 列出、插回 → `recoveredSources` 列出；状态不变不重复回调；`stopVolumeWatch()` 后不再回调且 `volumeStatus()` 复位；
  - 新 `src/main/zip.test.ts`（≥3）：`abort()` 后 `rmSync` 不抛且文件消失（Windows 句柄未关会失败）；`abort()` 幂等；正常 `finish()` 后文件可删且 `listZipEntries` 可读；
  - `src/main/diagnostic.test.ts` +≥2：部分 mock `node:fs` 的 `writeSync`（`vi.hoisted` 计数，第 2 次抛 `ENOSPC`）→ `exportDiagnostic` 抛出、target 不存在、目录无 `.zip` 残留；目标父目录不存在 → 抛出且无文件；
  - `src/main/delivery/manifest.test.ts` +≥4：`verifyBundleManifest` 正常 / 空 txt / 坏 JSON / 缺 `files` / 张数不符；
  - `src/main/delivery/bundle.test.ts` +≥2：顶部对 `node:fs` 做部分 mock（默认透传；`vi.hoisted` fault 开关在用例内开、`afterEach` 复位）——写 `交付清单.json` 抛 `ENOSPC` → reject `磁盘空间不足（ENOSPC）`；`readFileSync` 对 `交付清单.txt` 返回 `'   '` → reject `写后回读失败：交付清单.txt 为空`；两次都断言 `parentDir` 无 `拾帧交付_*` 残留、`getProject(id).deliveredAt === null`；
  - 完成条件：`npm test` 全过、**93 文件 / ≥676 用例**（报实际）。
- [ ] **T11 · 截图 20 场景**：`scripts/check-screenshots.mjs` 按 proposal §3.8：spawn 前写 `userData/session.json` 种子（`fatal: true` + 固定 `summary`）；固定主题后的 reload 之后、`01-welcome` 之前：`waitFor` `[data-crash-guide]` + 标题 → `waitFor` 错误摘要 / `TypeError: Cannot read properties of undefined (reading "id")` / 三按钮 → `waitStableText` + 移鼠标 + `settle` → 截图 `20-crash-recovery` → 点「知道了」→ `waitFor` `!document.querySelector('[data-crash-guide]')` → 继续既有流程；`SCENES` 追加 `20-crash-recovery`；**只跑 `npm run update:screenshots --scene 20-crash-recovery`**（写 `20-crash-recovery.png` + `manifest.json` 20 条；不要跑全量 update，避免动 19 张旧基线）；再 `npm run check:screenshots` 全量 **20 场景通过**（19 张旧基线 0 差异；`13` 既有日期差异）；人工复核 `20-crash-recovery.png`。
- [ ] **T12 · 全套回归 + 走查 + 交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全过；行数与边界核对（proposal §④.10 / §② 硬边界，列前后非空行）；按 proposal §④.12 真机走查（正常退出不弹 / 强制结束后重启弹通用正文 / 导出诊断包成功与取消 / 关于页诊断日志仍可用）；交付说明：commit hash、文件、行数前后（快照 1599 / 366 / 1307 / 2431 持平 + 其余）、测试数、截图归因、走查记录；一个 commit（「批次 5-D」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `volumes.ts`（98）/ `scheduler.ts`（90）/ `logger.ts`（101）/ `db.ts` / `settings.ts` / `importer.ts` / `pick*` / `pickbook/**` / `projects/**` / `delivery/{verify,ipc}.ts` / `metrics/**` / `agent/**` / `cull/**` / `selfheal/**` / `App.tsx`（2431 0 diff）/ `SettingsDialog.tsx`（173 0 diff）/ `AboutPanel.tsx` / `useAboutSettings.ts` / `components/settings/**` / `package*.json`。
- 不改 `diag:*` / `volumes:*` / 其它既有 IPC 语义；只新增 `reliability:crash-report` / `reliability:crash-ack` 两个通道；`crash.ts` 既有渲染进程崩溃系统弹窗与 `child-process-gone` 日志不改；`unhandledRejection` 不写 fatal。
- 快照文件非空行不增（`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431）；`index.ts` ≤334；`crash.ts` ≤72；`TitleBarWithModes` ≤70（现 50 → ≤54）；`finals.ts` ≤250；`bundle.ts` ≤180；`manifest.ts` ≤135；`zip.ts` ≤205；`diagnostic.ts` ≤72；`backup.ts` ≤205；新文件（`reliability/*`、`fsErrors.ts`、`features/reliability/*`、新测试）≤350。
- 新 tsx / 新 ts 无裸中文字面量（渲染层文案走 `copy.ts`）；弹层用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc）；渲染层错误统一 `explainError`；纯灰阶、无新动效。
- 诊断包仍然只含脱敏日志 + `diagnostic.json`；不自动上传、不自动重启；不新增设置项 / 依赖 / 网络；`CURRENT_SCHEMA = 12`。
- 不建 `v*` tag、不 push、不归档；不在产品文案里承诺未验证能力。
