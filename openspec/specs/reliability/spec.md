# 规格 · reliability（可靠性：崩溃会话引导 + 文件系统故障可读报错 + 写后回读补全 + 故障注入护栏）

> 当前事实规格（2027-01-02 批次 5-D · `harden-reliability` 归档时建立）。
> 核心不变式：**不自动上传诊断包、不自动重启**；会话标记 `<userData>/session.json` 只作崩溃判定并 `before-quit` 删除；`configureReliability(null)` 时全 no-op；写失败**不留半截文件、不误标已交付**；故障注入只在测试内 `vi.mock`，生产代码无测试分支；不改 schema（仍 12）/ 设置项 / 依赖 / 网络。

---

## ① 当前事实

### 会话标记与崩溃判定（`src/main/reliability/session.ts`，105 非空，不引 electron）

- 文件：`<userData>/session.json`（UTF-8 JSON；一个会话一个标记）。模块不 import `electron` / 网络模块。
- 模块状态：`activeDir: string | null`、`previous: CrashReport | null`、`startedAtIso: string`；`SESSION_FILE = 'session.json'`。
- `configureReliability(dir: string | null)`：`activeDir = dir && dir.trim() ? dir : null`；**同时 `previous = null`、`startedAtIso = ''`**；未配置时其余函数全 no-op、不建目录、不抛错。
- `initSession(options?: { now?: number; isAlive?: (pid: number) => boolean })`：
  1. `activeDir` 为空 → return；
  2. 读 `session.json`（读失败当不存在）：不存在 / 空 → `previous = null`；
  3. 有内容 → `JSON.parse` 失败或非对象 / 数组 → `previous = { fatal: false }`；合法对象 → `fatal = marker.fatal === true`、`pid = Number.isInteger(marker.pid) && marker.pid > 0 ? marker.pid : 0`；**`!fatal && pid > 0 && pid !== process.pid && isAlive(pid)` → `previous = null`**（另一实例仍在运行，不误报）；否则 `previous = { fatal, ...(非空 startedAt), ...(fatal 且非空 summary) }`；`pid === process.pid` 一律按异常退出处理（真实重启必换 pid）；
  4. `startedAtIso = new Date(options.now ?? Date.now()).toISOString()`；覆盖写 `{ pid: process.pid, startedAt: startedAtIso }`（`mkdirSync` 递归 + `writeFileSync`，异常吞掉）；
  5. 默认 `isAlive(pid)`：`process.kill(pid, 0)` 不抛 → `true`；`EPERM` → `true`；其它 → `false`。
- `markCleanExit()`：`activeDir` 为空 no-op；`rmSync(sessionFile, { force: true })`（吞错）。
- `markFatalExit(summary: string)`：`activeDir` 为空 no-op；覆盖写 `{ pid, startedAt: startedAtIso || ISO(now), fatal: true, summary: String(summary).slice(0, 300) }`（吞错）。
- `getCrashReport()`：`previous ? { ...previous } : null`；`ackCrash()`：`previous = null`（只清内存；磁盘上的 `session.json` 是当前会话标记，不删）。
- 生命周期：`index.ts` 在 userData 路径确定后模块顶层 `configureReliability(app.getPath('userData'))` + `initSession()`；`app.on('before-quit')` 内 `markCleanExit()`；运行中 `session.json` 一直存在；操作系统关机 / 断电未触发 `before-quit` 时按异常退出处理（通用正文，无错误摘要）；不做单实例锁（另一存活实例由 `isAlive` 排除）。

### 接线（`src/main/crash.ts` + `src/main/index.ts`）

- `crash.ts`（67 非空）：`handleFatal(error)`：`const info = describe(error)` → `await log.error('crash', '主进程未捕获异常，即将退出', info)` → `markFatalExit(typeof info.message === 'string' ? info.message : '未知错误')` → `await flushLogs()` → `checkpoint()` → `app.exit(1)`（不走 `before-quit` → 标记保留）；`unhandledRejection` 只记日志（不写 fatal）；`handleRendererGone` 系统弹窗（重新加载 / 退出）与 `child-process-gone` 日志不变（渲染进程崩溃选「退出」→ `app.quit()` → `before-quit` → `markCleanExit`，下次不弹引导）。
- `index.ts`（329 非空）：userData 路径确定（`if (customUserData) app.setPath('userData', customUserData) else migrateLegacyUserData()`）之后 `configureReliability(app.getPath('userData'))` + `initSession()`；`before-quit` 回调内 `log.info` 后 `markCleanExit()`。

### IPC / preload / types（快照 1599 / 366 / 1307 持平）

- `src/main/reliability/ipc.ts`（8 非空）：`registerReliabilityIpc()` → `reliability:crash-report`（`getCrashReport()`）、`reliability:crash-ack`（`ackCrash()`，返回 void）。
- 根 `src/main/ipc.ts`：合并 import 行追加 `; import { registerReliabilityIpc } from './reliability/ipc'`；注册行追加 `; registerReliabilityIpc()`（0 新行，仍 **1599**）。
- `src/shared/types.ts`（**1307**）：`export interface CrashReport { fatal: boolean; startedAt?: string; summary?: string }`；`Api` + `crashReport: () => Promise<CrashReport | null>`、`crashAck: () => Promise<void>`（压行 / 合并短 interface 等量置换）。
- `src/preload/index.ts`（**366**）：`crashReport` → invoke `reliability:crash-report`；`crashAck` → invoke `reliability:crash-ack`。
- 既有 `diag:*` / `volumes:*` 语义不变；不自动上传 / 不自动导出。

### 文件系统错误文案（`src/main/fsErrors.ts`，19 非空）

- `describeFsError(error: unknown): string`（纯函数）：

  | 条件 | 返回 |
  | --- | --- |
  | `error.code` ∈ `ENOSPC` / `EDQUOT` | `磁盘空间不足（{code}）` |
  | `error.code` ∈ `EACCES` / `EPERM` / `EROFS` | `没有权限写入该位置（{code}）` |
  | `error.code` ∈ `ENOENT` / `ENOTDIR` / `EIO` / `EBUSY` / `ENXIO` | `目标文件或磁盘不可用（{code}）` |
  | 其它带 `code` 的错误对象 | `String(error)` |
  | 无 `code` 的 `Error`（业务错误如 `原文件不在了`） | `error.message` 原样 |
  | `null` / `undefined` / 空串 | `'未知错误'` |
  | 字符串 | 原样（空串 → `'未知错误'`）；数字等其它 | `String(error)` |

- 使用：`finals.ts`（245 非空）每张导出外层 `catch` → `const message = describeFsError(error)` → `failed.push({ id, name, message })` + `log.warn('finals', '导出跳过一张', { id, error: message })`（`writeAtomic` `.part` 清理 / `verifyWrittenFile` 写后回读 / 全部失败抛 `所有照片都没能导出` 不变）；`delivery/bundle.ts` 两处 catch（导出段 / 清单段）→ `rmSync(dir, { recursive: true, force: true })` 后 `throw new Error(describeFsError(error))`。
- 渲染层 `friendlyError`（`lib/errorHint.ts`）既有规则不变（关键字 `enospc` / `空间不足` / `eacces` 仍可命中中文消息里的错误码与「空间不足」）。

### 导出写后回读补全（`delivery/manifest.ts` 128 非空 + `delivery/bundle.ts` 142 非空）

- `verifyBundleManifest(jsonText: string, txt: string, fileCount: number): { ok: boolean; reason: string | null }`（纯函数，不抛错）：`txt.trim()` 为空 → `交付清单.txt 为空`；`JSON.parse(jsonText)` 失败 → `交付清单.json 无法解析`；解析结果 `files` 非数组 → `交付清单.json 缺少文件列表`；`files.length !== fileCount` → `交付清单.json 张数不一致`；否则 `{ ok: true, reason: null }`。
- `bundleProject`：写两份清单（`交付清单.json` / `交付清单.txt`）后 `readFileSync` 回读并 `verifyBundleManifest(json, txt, manifest.files.length)`；失败 `throw new Error(\`写后回读失败：${reason ?? '未知原因'}\`)` → 进统一 catch（删新建交付目录 + `throw new Error(describeFsError(error))`）；**未通过回读不调用 `setDelivered`**（项目不标记已交付）。

### 半截 zip 清理（`zip.ts` 204 非空 + `diagnostic.ts` 67 非空 + `backup.ts` 199 非空）

- `ZipWriter`：`private closed`；`addFile` / `finish` 开头 `if (this.closed) throw new Error('zip 写入已中止')`；`finish()` 整体 `try { …原逻辑（去掉原末尾 closeSync）… } finally { this.close() }`；`private close()`（幂等，`try closeSync` catch）；`abort()`（只 `close()`，供写失败清理；abort 后不得再 `addFile` / `finish`）。
- `diagnostic.ts` `exportDiagnostic`：catch 第一行 `writer.abort()` → `rmSync(targetZip, { force: true })` → `throw error`（`new ZipWriter(targetZip)` 构造失败直接抛出，无 fd 泄漏 / 无文件）。
- `backup.ts` `createBackup`：`writer` 的 `addFile` / `finish` 包 `try { … } catch (error) { writer.abort(); try { rmSync(targetZip, { force: true }) } catch { /* 清理失败不掩盖原始错误 */ } throw error }`；成功 `return { path, size: statSync(targetZip).size }` 与 `finally` 删 `tempDb` 不变；`scheduler.ts`（90）不改。
- 备份包结构、`verifyBackupArchive` / `restoreBackup` 语义、`app: 'photocoffer'` 兼容标记不变（见 `data-recovery` 域）。

### 故障注入测试（新增 5 文件 / +37 用例；总 93 文件 / 681 用例）

| 场景 | 注入方式 | 断言 | 用例 |
| --- | --- | --- | --- |
| 会话标记 | 临时目录 + `isAlive` / `now` 注入 + 直接写 `session.json` | 首次 / 遗留 / 正常退出 / 致命退出（保留 startedAt+summary、截断 300）/ 另一实例存活不误报 / 同 pid 视异常 / 坏标记与空文件 / ack 只清内存 / 未配置 no-op 不建目录 | `src/main/reliability/session.test.ts` 10 |
| `describeFsError` | 直接构造 | 全映射表 + 无 code 回退 message + 未知 code / 空值 | `src/main/fsErrors.test.ts` 6 |
| 导出成片磁盘满 / 权限拒绝 / 拔出 | 部分 mock `node:fs/promises`（`writeFile` / `copyFile` 按 fault 抛 `ENOSPC` / `EACCES` / `ENOENT`） | render ENOSPC → `磁盘空间不足（ENOSPC）`、无 `.part` / 目标残留、另一张成功；render EACCES → `没有权限写入该位置（EACCES）`；copy ENOSPC；全部 ENOENT → reject `所有照片都没能导出` 且目录无残留 | `src/main/finals.faults.test.ts` 4 |
| 卷监控（外接盘拔出 / 插回） | mock `electron.powerMonitor`、`./db`、`./repo`、部分 mock `node:fs.existsSync` + fake timers 5s | 库盘离线 → 插回（`libraryOffline` / `libraryRecovered`，不重复回调）；导入目录盘离线 / 插回（`offlineSources` / `recoveredSources`）；状态不变零通知；`stopVolumeWatch` 复位并移除 resume 监听 | `src/main/volumes.test.ts` 4 |
| `ZipWriter` 句柄 | 真实临时文件 | `abort()` 后立即 `rmSync` 不抛且文件消失（Windows 句柄未关会失败）；`abort()` 幂等且之后 addFile / finish 抛错；正常 `finish()` 后可删可读 | `src/main/zip.test.ts` 3 |
| 诊断包写入中途磁盘满 / 目标目录不存在 | 部分 mock `node:fs.writeSync` 第 2 次抛 `ENOSPC`；父目录不存在 | 抛出；target 不存在；目录无 `.zip` 残留 | `diagnostic.test.ts` 3 → 5 |
| 清单回读纯函数 | 直接调用 | 正常 + 4 类 reason | `delivery/manifest.test.ts` 7 → 12 |
| 打包交付清单写失败 / 回读失败 | `bundle.test.ts` 顶部部分 mock `node:fs`（默认透传；fault 开关用例内开、`afterEach` 复位） | reject `磁盘空间不足（ENOSPC）` / `写后回读失败：交付清单.txt 为空`；`parentDir` 无 `拾帧交付_*` 残留；`deliveredAt === null` | `delivery/bundle.test.ts` 9 → 11 |
| 备份写 zip 中途失败 | spy `ZipWriter.prototype.addFile` 抛 `ENOSPC` | 抛错；半截 zip 与 `backup-temp.db` 均清理 | `backup.test.ts` 5 → 6 |

---

## ② 硬约束

1. **零网络 / 零依赖**：`reliability/*`、`fsErrors.ts`、`zip.ts` / `diagnostic.ts` / `backup.ts` 改动不 import 网络模块；`package*.json` 无 diff；`CURRENT_SCHEMA` 保持 12；不新增设置项。
2. **不自动动作**：崩溃引导只展示与用户主动点击（导出诊断包 / 打开日志目录 / 知道了）；不自动上传、不自动重启、不自动导出；诊断包内容不变（脱敏日志 + `diagnostic.json`；不含照片 / 图库路径 / API Key / DB / 审计）。
3. **无测试专用分支**：生产代码不得出现 `NODE_ENV === 'test'` / 环境变量开关之类的注入点；故障注入只在测试文件内（`vi.mock(..., importOriginal)` 局部替换 + `vi.hoisted` 开关）。
4. **未配置 no-op**：`configureReliability(null)` 时 `session.ts` 全部函数不读写文件、不抛错（单测 / 其它模块导入不污染真实 userData）。
5. **不留半截**：写 zip / 写清单失败必须清理目标与句柄（`abort()` + `rmSync`）；写后回读失败不得标记已交付。
6. **行数**：`reliability/session.ts` 105（≤140）、`reliability/ipc.ts` 8（≤50）、`fsErrors.ts` 19（≤40）、`features/reliability/CrashGuide.tsx` 94（≤140）、`features/reliability/copy.ts` 14（≤60）；`index.ts` 329（≤334）；`crash.ts` 67（≤72）；`finals.ts` 245（≤250）；`bundle.ts` 142（≤180）；`manifest.ts` 128（≤135）；`zip.ts` 204（≤205）；`diagnostic.ts` 67（≤72）；`backup.ts` 199（≤205）；`TitleBarWithModes.tsx` 52（≤70）；快照 `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）。
7. **不改**：`volumes.ts`（98）/ `scheduler.ts`（90）/ `logger.ts`（101）/ `db.ts` / `settings.ts` / `importer.ts` / `pick*` / `pickbook/**` / `projects/**` / `delivery/{verify,ipc}.ts` / `metrics/**` / `agent/**` / `cull/**` / `selfheal/**` / `SettingsDialog.tsx` / `AboutPanel.tsx` / `useAboutSettings.ts` / `components/settings/**` / `package*.json`；既有 `diag:*` / `volumes:*` IPC 语义不变。

---

## ③ 判定 / 验收

- [x] 会话标记与判定：`session.ts` 审阅 + `session.test.ts` 10 用例（首次 / 遗留 / 正常退出 / 致命退出保留 startedAt 与截断 300 / 另一实例存活不误报 / 同 pid 视异常 / 坏标记与空文件 / ack 只清内存 / 未配置 no-op）。
- [x] 接线：`crash.ts` `handleFatal`（log → `markFatalExit` → flushLogs → checkpoint → `app.exit(1)`；`unhandledRejection` 只记日志）；`index.ts` `configureReliability` + `initSession` + `before-quit` `markCleanExit`；`crash.ts` 67 / `index.ts` 329。
- [x] IPC / preload / types：`reliability:crash-report` / `reliability:crash-ack`；`reliability/ipc.ts` 8；根 `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平。
- [x] 文件系统错误文案：`describeFsError` 全表（`fsErrors.test.ts` 6）+ `finals.ts` / `bundle.ts` 接线。
- [x] 写后回读：`verifyBundleManifest`（`manifest.test.ts` 7 → 12）+ `bundle.ts` 回读 / 清理 / 不标记已交付（`bundle.test.ts` 9 → 11）。
- [x] 半截 zip 清理：`ZipWriter.abort()` / `finish()` finally 关闭句柄；`diagnostic.ts` catch `abort()`；`createBackup` 写失败 `abort()` + 删半截 zip + 重抛（`zip.test.ts` 3 / `diagnostic.test.ts` 3 → 5 / `backup.test.ts` 5 → 6）。
- [x] 故障注入：`finals.faults.test.ts` 4（ENOSPC / EACCES / copy ENOSPC / 全部 ENOENT）；`volumes.test.ts` 4（库盘 / 导入目录盘离线→插回、不重复回调、stop 复位）。
- [x] `npm test` 93 文件 / 681 用例全过（+5 文件 / +37 用例）；真实 `%APPDATA%/framepick/` 无 `session.json` / `metrics.json`；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（297 非测试文件、快照 29 未超、0/0/0）/ `build` / `check:screenshots`（20 场景）全绿（2027-01-02 批次 5-D）。
