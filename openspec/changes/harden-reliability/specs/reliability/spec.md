# Delta 规格 · reliability（harden-reliability）

> 变更类型：**ADDED（新建能力域 reliability：崩溃会话引导 + 文件系统故障可读报错 + 写后回读补全 + 故障注入护栏）**。归档时建立 `openspec/specs/reliability/spec.md`。
> 状态：待施工（批次 5-D）。核心不变式：**不自动上传诊断包、不自动重启**；会话标记 `<userData>/session.json` 只作崩溃判定、`before-quit` 删除；未配置 `configureReliability(null)` 时全 no-op；写失败**不留半截文件、不误标已交付**；故障注入只在测试内 `vi.mock`，生产代码无测试分支；不改 schema（仍 12）/ 设置项 / 依赖 / 网络。

---

## ADDED Requirements

### Requirement: 会话标记与崩溃判定（`src/main/reliability/session.ts`，不引 electron）

- 文件：`<userData>/session.json`（UTF-8 JSON；一个会话一个标记）。模块不 import `electron` / `net` / `http` / `fetch`。
- 模块状态：`activeDir: string | null`、`previous: CrashReport | null`、`startedAtIso: string`。
- `configureReliability(dir: string | null): void`：`activeDir = dir && dir.trim() ? dir : null`；**同时 `previous = null`、`startedAtIso = ''`**；**未配置时其余函数全部 no-op、不建目录、不抛错**。
- `initSession(options?: { now?: number; isAlive?: (pid: number) => boolean }): void`：
  1. `activeDir` 为空 → return；
  2. 读 `session.json`（读失败当不存在）：不存在 / 空 → `previous = null`；
  3. 有内容 → 判定：`JSON.parse` 失败或非对象 → `previous = { fatal: false }`；合法对象 → `fatal = marker.fatal === true`、`pid = Number.isInteger(marker.pid) && marker.pid > 0 ? marker.pid : 0`；**`!fatal && pid > 0 && pid !== process.pid && isAlive(pid)` → `previous = null`**（另一实例仍在运行）；否则 `previous = { fatal, ...(startedAt 为非空 string 时带 startedAt), ...(fatal 且 summary 为非空 string 时带 summary) }`；`pid === process.pid` 一律按异常退出处理；
  4. `startedAtIso = new Date(options.now ?? Date.now()).toISOString()`；覆盖写本次标记 `{ pid: process.pid, startedAt: startedAtIso }`（`mkdirSync(activeDir, { recursive: true })` + `writeFileSync`，异常吞掉）；
  5. 默认 `isAlive(pid)`：`process.kill(pid, 0)` 不抛 → `true`；抛且 `code === 'EPERM'` → `true`；其它 → `false`。
- `markCleanExit(): void`：`activeDir` 为空 no-op；`rmSync(sessionFile, { force: true })`（异常吞掉）。
- `markFatalExit(summary: string): void`：`activeDir` 为空 no-op；覆盖写 `{ pid: process.pid, startedAt: startedAtIso || ISO(now), fatal: true, summary: String(summary).slice(0, 300) }`（异常吞掉）。
- `getCrashReport(): CrashReport | null`（浅拷贝）；`ackCrash(): void`（`previous = null`，只清内存；磁盘标记是当前会话的，不删）。

#### Scenario: 首次启动 / 遗留标记 / 正常退出 / 致命退出

- **WHEN** 全新目录 `configureReliability(dir)` + `initSession({ now })`
- **THEN** `getCrashReport()` 为 `null`；`session.json` 为 `{ pid: process.pid, startedAt: ISO(now) }`
- **WHEN** 目录遗留 `{ pid: 999999, startedAt: '2027-01-01T00:00:00.000Z' }` 且 `initSession({ isAlive: () => false })`
- **THEN** `getCrashReport()` = `{ fatal: false, startedAt: '2027-01-01T00:00:00.000Z' }`；文件已被当前会话标记覆盖
- **WHEN** `initSession()` 后 `markCleanExit()`，再 `configureReliability(dir)` + `initSession({ isAlive: () => false })`
- **THEN** 两次之间 `session.json` 不存在；第二次后 `getCrashReport()` 为 `null`
- **WHEN** `initSession({ now })` 后 `markFatalExit('boom: x')`，再 `configureReliability(dir)` + `initSession({ isAlive: () => false })`
- **THEN** 第一次后文件含 `fatal: true`、`summary: 'boom: x'`；第二次后 `getCrashReport()` = `{ fatal: true, startedAt: ISO(now), summary: 'boom: x' }`，且新标记不含 `fatal`

#### Scenario: 另一实例 / 坏标记 / 未配置

- **WHEN** 遗留 `{ pid: 424242, startedAt }` 且 `initSession({ isAlive: (pid) => pid === 424242 })`
- **THEN** `getCrashReport()` 为 `null`
- **WHEN** `session.json` 内容为 `'{bad'` 时 `initSession()`
- **THEN** `getCrashReport()` = `{ fatal: false }`（无 `startedAt` / `summary`），文件被重写为合法 JSON
- **WHEN** `configureReliability(null)` 后调 `initSession()` / `markCleanExit()` / `markFatalExit('x')` / `ackCrash()`
- **THEN** 均不抛错、`getCrashReport()` 为 `null`、不创建任何文件或目录

### Requirement: 接线（`src/main/crash.ts` + `src/main/index.ts`）

- `crash.ts`：`handleFatal` 在 `await log.error('crash', '主进程未捕获异常，即将退出', info)` 之后、`await flushLogs()` 之前 `markFatalExit(typeof info.message === 'string' ? info.message : '未知错误')`；`unhandledRejection` 只记日志（不写 fatal）；`handleRendererGone`（系统弹窗「重新加载 / 退出」）与 `child-process-gone` 日志不变（渲染进程崩溃已由系统弹窗告知；用户选「退出」走 `app.quit()` → `before-quit` → `markCleanExit`，下次不弹引导）。
- `index.ts`：在 `if (customUserData) app.setPath('userData', customUserData)` / `else migrateLegacyUserData()` 之后模块顶层调 `configureReliability(app.getPath('userData'))` 与 `initSession()`；`app.on('before-quit', …)` 回调内调 `markCleanExit()`。
- 说明：操作系统关机 / 断电未触发 `before-quit` 时，下次启动按异常退出处理（通用正文，无错误摘要）；不做单实例锁，另一实例存活时 `initSession` 不误报。

#### Scenario: 致命退出链路

- **WHEN** 主进程未捕获异常 → `handleFatal` 写日志 → `markFatalExit(message)` → `flushLogs` → `checkpoint` → `app.exit(1)`（不走 `before-quit`）
- **THEN** 下次启动 `initSession()` 读到 `fatal: true` 标记 → `getCrashReport()` 带 `summary`；正常退出（`app.quit()` → `before-quit`）时 `markCleanExit()` 删除标记 → 下次不弹

### Requirement: 崩溃引导 IPC / preload / types

- 新通道（`src/main/reliability/ipc.ts` 的 `registerReliabilityIpc()`）：`reliability:crash-report` → `getCrashReport()`；`reliability:crash-ack` → `ackCrash()`（返回 void）。
- 根 `src/main/ipc.ts`：合并 import 行追加 `; import { registerReliabilityIpc } from './reliability/ipc'`；注册行追加 `; registerReliabilityIpc()`（**非空 1599 持平，0 新行**）。
- `shared/types.ts`（**1307 持平**）：`CrashReport { fatal: boolean; startedAt?: string; summary?: string }`；`Api`：`crashReport: () => Promise<CrashReport | null>`、`crashAck: () => Promise<void>`。
- `preload/index.ts`（**366 持平**）：`crashReport` → invoke `reliability:crash-report`；`crashAck` → invoke `reliability:crash-ack`。

#### Scenario: 无崩溃返回 null

- **WHEN** 渲染层调 `crashReport()` 且上次正常退出
- **THEN** 返回 `null`；`crashAck()` 仍可调用且不抛错

### Requirement: 文件系统错误文案（`src/main/fsErrors.ts`）

- `describeFsError(error: unknown): string`（纯函数）：

  | `error.code` | 返回 |
  | --- | --- |
  | `ENOSPC` / `EDQUOT` | `磁盘空间不足（{code}）` |
  | `EACCES` / `EPERM` / `EROFS` | `没有权限写入该位置（{code}）` |
  | `ENOENT` / `ENOTDIR` / `EIO` / `EBUSY` / `ENXIO` | `目标文件或磁盘不可用（{code}）` |
  | 无 `code` 的 `Error` | `error.message` 原样（如业务错误 `原文件不在了`） |
  | 其它 | `String(error)`；`null` / `undefined` / 空串 → `'未知错误'` |

- 使用：`finals.ts` 每张外层 `catch` → `failed[].message = describeFsError(error)`（`log.warn` 同用）；`delivery/bundle.ts` 两处 `catch` → `rmSync(dir, …)` 后 `throw new Error(describeFsError(error))`。
- 渲染层 `friendlyError`（`lib/errorHint.ts`）既有规则不变（关键字 `enospc` / `空间不足` / `eacces` 仍可命中中文消息里的错误码与「空间不足」）。

#### Scenario: 失败列表显示中文原因

- **WHEN** 导出成片写 `.part` 时抛 `ENOSPC`
- **THEN** `failed[i].message === '磁盘空间不足（ENOSPC）'`；不含原始 `ENOSPC: no space left on device, write`
- **WHEN** 源文件不存在（业务错误 `原文件不在了`，无 `code`）
- **THEN** `failed[i].message === '原文件不在了'`

### Requirement: 导出写后回读补全（`delivery/manifest.ts` + `delivery/bundle.ts`）

- `verifyBundleManifest(jsonText, txt, fileCount): { ok: boolean; reason: string | null }`（纯函数，不抛错）：`txt.trim()` 为空 → `交付清单.txt 为空`；`JSON.parse(jsonText)` 失败 → `交付清单.json 无法解析`；解析结果 `files` 非数组 → `交付清单.json 缺少文件列表`；`files.length !== fileCount` → `交付清单.json 张数不一致`；否则 `{ ok: true, reason: null }`。
- `bundle.ts`：两份清单写出后 `readFileSync` 回读并 `verifyBundleManifest(json, txt, manifest.files.length)`；失败 `throw new Error(\`写后回读失败：${reason ?? '未知原因'}\`)` → 进统一 catch（`rmSync(dir, { recursive: true, force: true })` + `throw new Error(describeFsError(error))`）；**未通过回读不调用 `setDelivered`**（项目不标记已交付）。

#### Scenario: 回读失败不标记已交付

- **WHEN** 打包交付写清单后回读的 `交付清单.txt` 为空（或 JSON 坏 / 张数不符）
- **THEN** `bundleProject` reject（消息以 `写后回读失败：` 开头）；新建的交付目录被整体删除；`getProject(id).deliveredAt` 仍为 `null`

### Requirement: 半截 zip 清理（`zip.ts` + `diagnostic.ts` + `backup.ts`）

- `ZipWriter`：`private closed`；`private close()`（幂等；`try closeSync`）；`finish()` 用 `try { …原逻辑（去掉原末尾 closeSync）… } finally { this.close() }`；新增 `abort(): void`（只关句柄；abort 后不得再 `addFile` / `finish`）。
- `diagnostic.ts` `exportDiagnostic`：catch 内先 `writer.abort()`，再 `rmSync(targetZip, { force: true })`，再 `throw error`（Windows 句柄关闭后才能真正删除半截 zip）。
- `backup.ts` `createBackup`：`writer` 的 `addFile` / `finish` 抛错时 `writer.abort()` → `try { rmSync(targetZip, { force: true }) }` → `throw error`；成功返回与 `finally` 删 `tempDb` 不变（调度器 `scheduler.ts` 不改）。
- 说明：备份包结构、`verifyBackupArchive` / `restoreBackup` 语义、`app:'photocoffer'` 兼容标记不变（见 `data-recovery` 域）。

#### Scenario: 磁盘满写 zip 中途失败

- **WHEN** `exportDiagnostic` 写入第 2 次 `writeSync` 时抛 `ENOSPC`
- **THEN** 调用抛出 `ENOSPC`；`targetZip` 不存在、目录内无 `.zip` 残留（句柄已关闭）
- **WHEN** `createBackup` 写 zip 中途抛错
- **THEN** 目标路径无半截 `image-nest-auto-*.zip` 残留；`tempDb` 被 `finally` 删除；错误原样抛出

### Requirement: 故障注入测试矩阵（批次 5-D）

| 场景 | 注入方式 | 必须断言 | 用例 |
| --- | --- | --- | --- |
| 会话标记（§3.1 两个 Scenario） | 临时目录 + `isAlive` 注入 + 直接写 `session.json` | 全部状态；不触碰真实 userData | 新 `src/main/reliability/session.test.ts`（≥8） |
| `describeFsError` 全表 | 直接构造带 `code` 对象 / Error | 映射表 + 回退 + `null` → `未知错误` | 新 `src/main/fsErrors.test.ts`（≥5） |
| 导出成片磁盘满 / 权限拒绝（render） | 部分 mock `node:fs/promises`：`writeFile` 对 `.part` 抛 `ENOSPC` / `EACCES` | 中文原因；无 `.part` 与目标残留；另一张仍成功 `count === 1` | 新 `src/main/finals.faults.test.ts`（≥4） |
| 导出原件磁盘满（copy） | 部分 mock `copyFile` 抛 `ENOSPC` | `磁盘空间不足（ENOSPC）`；无 `.part` 残留 | 同上 |
| 导出中途外接盘拔出 | 所有 `writeFile` 抛 `ENOENT` | reject `所有照片都没能导出`；无残留文件 | 同上 |
| 卷监控：图库盘 / 导入目录盘离线与插回 | mock `electron` `powerMonitor`、`./db`、`./repo`、部分 mock `node:fs.existsSync` + fake timers 5s | `libraryOffline` / `libraryRecovered`、`offlineSources` / `recoveredSources`、状态不变不重复回调、`stopVolumeWatch` 复位 | 新 `src/main/volumes.test.ts`（≥4） |
| ZipWriter 句柄 | 真实临时文件 | `abort()` 后可 `rmSync`（Windows 句柄未关会失败）；`abort()` 幂等；`finish()` 后可删可读 | 新 `src/main/zip.test.ts`（≥3） |
| 诊断包写入中途磁盘满 / 目标目录不存在 | 部分 mock `node:fs.writeSync` 第 2 次抛 `ENOSPC`；目标父目录不存在 | 抛出；target 不存在；目录无 `.zip` 残留 | `diagnostic.test.ts` +≥2 |
| 清单回读纯函数 | 直接调用 `verifyBundleManifest` | 正常 / 空 txt / 坏 JSON / 缺 `files` / 张数不符 | `delivery/manifest.test.ts` +≥4 |
| 打包交付清单写失败 / 回读失败 | `bundle.test.ts` 顶部部分 mock `node:fs`（默认透传；fault 开关用例内开、`afterEach` 复位） | reject 消息（`磁盘空间不足（ENOSPC）` / `写后回读失败：交付清单.txt 为空`）；`parentDir` 无 `拾帧交付_*` 残留；`deliveredAt === null` | `delivery/bundle.test.ts` +≥2 |

- 故障注入一律测试内 `vi.mock(..., async (importOriginal) => ({ ...(await importOriginal()), … }))` 局部替换 + `vi.hoisted` 开关注入；**生产代码不为测试加分支 / 环境变量**；测试文件不得用 `any` 破坏 `typecheck`。

#### Scenario: 导出成片磁盘满时其余张继续

- **WHEN** 两张源图，`writeFile` 对第一个 `.part` 抛 `ENOSPC`、其余正常
- **THEN** 返回 `count === 1`、`failed === [{ id: 第一张, name, message: '磁盘空间不足（ENOSPC）' }]`；输出目录无 `.part` 文件

### Requirement: reliability 域硬约束

1. **零网络 / 零依赖**：`reliability/*`、`fsErrors.ts`、`zip.ts` / `diagnostic.ts` / `backup.ts` 改动不 import 网络模块；`package*.json` 无 diff；`CURRENT_SCHEMA` 保持 12；不新增设置项。
2. **不自动动作**：崩溃引导只展示与用户主动点击（导出诊断包 / 打开日志目录 / 知道了）；**不自动上传、不自动重启、不自动导出**；诊断包内容不变（脱敏日志 + `diagnostic.json`；不含照片 / 图库路径 / API Key / DB / 审计）。
3. **无测试专用分支**：生产代码不得出现 `NODE_ENV === 'test'` / 环境变量开关之类的注入点；故障注入只在测试文件内。
4. **未配置 no-op**：`configureReliability(null)` 时 `session.ts` 全部函数不读写文件、不抛错（单测 / 其它模块导入不污染真实 userData）。
5. **不留半截**：写 zip / 写清单失败必须清理目标与句柄（`abort()` + `rmSync`）；写后回读失败不得标记已交付。
6. **行数**：`reliability/session.ts` ≤140、`reliability/ipc.ts` ≤50、`fsErrors.ts` ≤40、`features/reliability/CrashGuide.tsx` ≤140、`features/reliability/copy.ts` ≤60（均 ≤350）；`index.ts` ≤334；`crash.ts` ≤72；`finals.ts` ≤250；`bundle.ts` ≤180；`manifest.ts` ≤135；`zip.ts` ≤205；`diagnostic.ts` ≤72；`backup.ts` ≤205；`TitleBarWithModes.tsx` ≤70（现 ≤54）；快照 `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）。
7. **不改**：`volumes.ts`（98）/ `scheduler.ts`（90）/ `logger.ts`（101）/ `db.ts` / `settings.ts` / `importer.ts` / `pick*` / `pickbook/**` / `projects/**` / `delivery/{verify,ipc}.ts` / `metrics/**` / `agent/**` / `cull/**` / `selfheal/**` / `SettingsDialog.tsx` / `AboutPanel.tsx` / `useAboutSettings.ts` / `components/settings/**` / `package*.json`；既有 `diag:*` / `volumes:*` IPC 语义不变。

### Requirement: reliability 域判定 / 验收

- [ ] `session.test.ts` ≥8、`fsErrors.test.ts` ≥5、`finals.faults.test.ts` ≥4、`volumes.test.ts` ≥4、`zip.test.ts` ≥3、`diagnostic.test.ts` +≥2、`manifest.test.ts` +≥4、`bundle.test.ts` +≥2（新增 ≥32；文件 88 → 93；总 ≥676）；`npm test` 全过、真实 userData 无 `session.json` 残留（单测不污染）。
- [ ] 接线审阅：`crash.ts`（`handleFatal` 顺序）/ `index.ts`（`configureReliability` + `initSession` 位置在 userData 路径确定后；`before-quit` `markCleanExit`）/ `ipc.ts` 1599 持平 / `preload` 366 / `types.ts` 1307。
- [ ] 写后回读与半截清理：`verifyBundleManifest` / `bundle.ts` 回读接线 / `ZipWriter.abort` + `finish` finally / `diagnostic.ts` catch / `createBackup` 清理。
- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（20 场景）全绿；真机走查（§proposal ④.12）记录齐备。
