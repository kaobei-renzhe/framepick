# 规格 · local-metrics（本地漏斗度量：本地计数与匿名导出）

> 当前事实规格（2027-01-01 批次 5-B · `add-local-metrics` 归档时建立）。
> 核心不变式：**只存本地**（`<userData>/metrics.json`，零网络、零依赖）；**导出仅由用户点击触发**且保存位置由用户选；**导出物匿名**（不含 session id、日期串、路径、文件名、标题、客户、token）；`configureMetrics` 未配置时 `record*` 全部 no-op（单测导入业务模块不写真实 userData）；不改 schema（仍 12）与设置项。

---

## ① 当前事实

### 存储与计数（`src/main/metrics/store.ts`，249 非空，不引 electron）

- 文件：`<userData>/metrics.json`（UTF-8；`.tmp` + `renameSync` 原子写；`mkdirSync` 递归创建；读 / 写异常全吞不抛）。
- 激活：模块级 `activeDir: string | null`；`configureMetrics(dir: string | null)`（空白 / null → 关闭）；`src/main/index.ts` 在 `whenReady` 开头调用 `configureMetrics(app.getPath('userData'))`（在 `registerIpc()` 之前）。**未激活时 `loadMetrics()` 返回默认状态、`mutateMetrics` / `clearMetrics` 直接返回 `null`，不建文件、不抛错。**
- 本地状态 `MetricsState`（`schema: 1`；只允许以下字段）：
  ```ts
  interface MetricsState {
    schema: 1
    firstLaunchAt: number | null
    launches: number
    days: string[]                       // 本地 YYYY-MM-DD，去重升序，上限 400（丢最旧）
    startupSamples: number[]             // 上限 50（丢最旧）
    imports: { started: number; completed: number; itemsAdded: number }
    cull: { started: number; completed: number }
    pickbook: { exports: number; exportedSessions: number[]; repliedSessions: number[] } // 各上限 200
    palette: { opened: number; executed: number }
  }
  ```
- `loadMetrics()`：经 `normalizeState` 校验（`schema === 1`、计数器为非负整数、`exportedSessions` / `repliedSessions` 为整数数组、`days` 匹配 `YYYY-MM-DD`、`startupSamples` 为有限数）；缺失 / 坏 JSON / 不合法 → 默认状态。
- 事件写入（返回最新状态或 `null`；均不抛错）：
  - `recordLaunch(now = Date.now())`：`firstLaunchAt ??= now`；`launches += 1`；`dayKey(now)` 去重插入 `days` 并升序，> 400 取最近 400；
  - `recordStartup(ms)`：非有限 / `<= 0` / `>= 600000` 忽略；否则 push 并保留最近 50；
  - `recordImportStart()`：`imports.started += 1`；
  - `recordImportDone(added, cancelled = false)`：`added > 0` → `itemsAdded += added`；`added > 0 && !cancelled` → `completed += 1`；
  - `recordCullStart()` / `recordCullDone()`：`cull.started` / `cull.completed` 各 +1；
  - `recordPickbookExport(sessionId)`：`exports += 1`（每次成功导出都 +1）；`exportedSessions` 去重加入（> 200 丢最旧）；**并从 `repliedSessions` 移除该 id**（重新生成后允许再次计回传）；
  - `recordPickReply(sessionId)`：仅当 `exportedSessions` 含该 id 且 `repliedSessions` 不含时加入 `repliedSessions`（> 200 丢最旧）；
  - `recordPalette(kind: 'open' | 'run')`：`palette.opened += 1` / `palette.executed += 1`（其它 kind 忽略）；
  - `clearMetrics()`：重置为默认状态并写回，返回默认状态。
- 日期工具：`dayKey(ts)`（本地 `YYYY-MM-DD`）、`addDays(key, n)`、`diffDays(a, b)`（a − b 天，`Date.UTC` 日历日避免 DST 误差）。

### 钩子接线

| 指标 | 位置 | 行为 |
| --- | --- | --- |
| 启动 / 回访 / 启动耗时 | `src/main/index.ts`（326 非空）：`const bootAt = Date.now()`（模块顶）+ `let startupRecorded = false`；`whenReady` 开头 `configureMetrics(app.getPath('userData'))` + `recordLaunch()`；`createWindow()` 里 `win.webContents.once('did-finish-load', …)` 首次窗口 `recordStartup(Date.now() - bootAt)`（`startupRecorded` 防 `activate` 重复） | 每次启动 1 条 launch + 1 条 startup 样本 |
| 导入 | `src/main/importer.ts`（**1014 持平**，等量置换）：`importPaths` 在 `if (state.running) throw …` 之后 `recordImportStart()`；成功 `return { added, skipped, failed, relinked, … }` 之前 `recordImportDone(added, state.cancelled)` | 取消 / 抛错 / 全部跳过（`added = 0`）不计 `completed`；取消时 `itemsAdded` 仍累加 |
| 挑片 | `src/main/cull/analyze.ts`（203 非空）：`analyzeCull` 单飞检查通过后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults(...)` 之后 `recordCullDone()` | 单飞拒绝（`started: false`）不计；取消 / 失败不计完成 |
| 选片册 → 回传 | `src/main/pick.ts`（**527 持平**，等量置换）：`exportPickSession` 成功返回前 `if (handle) recordPickbookExport(sessionId)`；`exportPickSessionById` 的 `tx()` 后 `if (handle) recordPickbookExport(sessionId)`；`src/main/pickReplyMarks.ts`（216 非空）：`writeReplyMarks` 末尾 `recordPickReply(sessionId)` | 仅 PDF 选片册（`handle != null`）计生成；HTML 浏览页不计；回传只在「曾生成过且未计过」时 +1 |
| 命令面板 | `features/shell/useCommandPalette.ts`（65 非空）：`openPalette` → `void window.api.metricsEvent('palette:open').catch(() => undefined)`；`features/palette/CommandPalette.tsx`（174 非空）：`runItem` 在 `if (item.disabled) return` 之后 → `metricsEvent('palette:run')` | 只开不执行只 +opened；disabled 条目不算 executed；调用失败静默 |

### 匿名报告与导出（`src/main/metrics/report.ts`，120 非空；`src/shared/types.ts`）

- `buildMetricsReport(state, { appVersion, platform, arch, generatedAt }): MetricsReport`（纯函数；`generatedAt` 由调用方传）：
  ```ts
  export type MetricsExportFormat = 'json' | 'csv'
  export type MetricsEventName = 'palette:open' | 'palette:run'
  export interface MetricsExportResult { path: string; bytes: number }
  export interface MetricsReport {
    schema: 1; app: 'framepick'; generatedAt: number; appVersion: string; platform: string; arch: string
    launches: { total: number; activeDays: number; daysSinceFirst: number | null; returnedD1: boolean | null; returnedD7: boolean | null }
    startup: { firstMs: number | null; lastMs: number | null; medianMs: number | null; samples: number }
    imports: { started: number; completed: number; firstStarted: boolean; firstCompleted: boolean; itemsAdded: number }
    cull: { started: number; completed: number }
    pickbook: { exports: number; exportedSessions: number; repliedSessions: number; replyRate: number | null }
    palette: { opened: number; executed: number }
  }
  ```
- 派生口径：`daysSinceFirst = days.length ? diffDays(dayKey(generatedAt), days[0]) : null`；`returnedD1`：`daysSinceFirst === null || < 1` → `null`，否则 `days.includes(addDays(days[0], 1))`；`returnedD7`：`daysSinceFirst === null || < 7` → `null`，否则 `days.some(d => diffDays(d, days[0]) >= 7)`；`activeDays = days.length`；`startup.firstMs = samples[0] ?? null`、`lastMs = samples.at(-1) ?? null`、`medianMs`（排序；偶数取中间两数均值 `Math.round`；空 → `null`）、`samples = samples.length`；`firstStarted = imports.started > 0`、`firstCompleted = imports.completed > 0`；`pickbook.exportedSessions` / `repliedSessions` 输出**去重个数**；`replyRate = exportedSessions > 0 ? Math.round(repliedSessions / exportedSessions * 100) / 100 : null`；
- **匿名硬约束**：`JSON.stringify(report)` 与 CSV 文本不得含任何 session id、任何 `YYYY-MM-DD` 日期串、任何路径 / 文件名 / 标题 / 客户 / token / 主机名；
- `reportToJson(report)` = `JSON.stringify(report, null, 2) + '\n'`；
- `reportToCsv(report)` = 表头 `key,value` + 28 行固定顺序（`schema`、`app`、`generatedAt`（ISO）、`appVersion`、`platform`、`arch`、`launches.total`、`launches.activeDays`、`launches.daysSinceFirst`、`launches.returnedD1`、`launches.returnedD7`、`startup.firstMs`、`startup.lastMs`、`startup.medianMs`、`startup.samples`、`imports.started`、`imports.completed`、`imports.firstStarted`、`imports.firstCompleted`、`imports.itemsAdded`、`cull.started`、`cull.completed`、`pickbook.exports`、`pickbook.exportedSessions`、`pickbook.repliedSessions`、`pickbook.replyRate`、`palette.opened`、`palette.executed`）；`null` → 空串；布尔 `true` / `false`；值含 `,` / `"` / 换行时双引号包裹并把 `"` 写成 `""`；行尾与结尾 `\n`。

### IPC / preload（`src/main/metrics/ipc.ts`，49 非空）

- `registerMetricsIpc()`（根 `ipc.ts` **1599 持平**：合并 import 行追加 `; import { registerMetricsIpc } from './metrics/ipc'`；注册行追加 `; registerMetricsIpc()`）：
  - `metrics:summary` → `buildMetricsReport(loadMetrics(), { appVersion: app.getVersion(), platform: process.platform, arch: process.arch, generatedAt: Date.now() })`；
  - `metrics:event`（`name`）：`'palette:open'` → `recordPalette('open')`；`'palette:run'` → `recordPalette('run')`；其它忽略（不抛）；
  - `metrics:export`（`format`）：`fmt = format === 'csv' ? 'csv' : 'json'`；`dialog.showSaveDialog({ title: '导出本地使用统计', defaultPath: join(app.getPath('documents'), \`framepick-metrics-${stamp}.${fmt}\`), filters })`（`stamp` 本地 `YYYYMMDD-HHmmss`）；取消 → `null`；`writeFileSync(path, text, 'utf8')` 失败**抛出**；返回 `{ path, bytes: Buffer.byteLength(text, 'utf8') }`；
  - `metrics:reset` → `clearMetrics()` 后返回 `currentReport()`；
- `preload/index.ts`（**366 持平**）：`metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset` 四方法（并在 1 行）；`shared/types.ts`（**1307 持平**）：`MetricsExportFormat` / `MetricsEventName` / `MetricsExportResult` / `MetricsReport` + `Api` 四方法。

### 界面（`components/settings/`，每文件 ≤350 非空；详见 `workspace-ux` 域）

- `metricsView.ts`（53 非空）：`metricsLines(report)` → 6 行 `{ key, text }`（`launches` / `startup` / `imports` / `cull` / `pickbook` / `palette`）；文案模板在 `copy.ts`（`ABOUT_METRICS_*`，153 非空）；`是` / `否` / `待观察`、`暂无`、`尚未记录`、`33%`。
- `AboutPanel.tsx`（295 非空）：在「诊断日志」后、卸载提示前插入 `<Section title="本地使用统计">`（说明含「不会上传」「不含照片、文件名、路径、账号或会话内容」+ 6 行 `data-metrics-line`（加载态「正在读取本地统计…」）+ 导出 JSON… / 导出 CSV… / 清空统计（两段式 `确认清空？` 4 秒复原）+ 提示 + 结果行）；`SettingsDialog.tsx` 0 diff；既有文案与六 tab 结构不变。
- `useAboutSettings.ts`（140 非空）：`metrics` / `metricsMsg` / `metricsError` / `metricsBusy` / `exportMetrics(format)` / `resetMetrics()`。

### 测试与截图

- 单测：`metrics/store.test.ts`（202 行）、`metrics/report.test.ts`（281 行）、`components/settings/metricsView.test.ts`（124 行）、`settingsCopy.test.ts`（+12 行断言）→ `npm test` **87 文件 / 624 用例**（2027-01-01）。
- 截图：`18-about-metrics`（18 场景；种子见 `workspace-ux` 域；关于页含版本号 → 升版本需重录）；其余 17 场景 0 差异（`13-pick-export-pdf` 既有日期差异 < 0.05%）。

### 硬约束

1. **零网络**：`src/main/metrics/**` 与渲染层 metrics 相关改动不 import / 调用 `net` / `http` / `https` / `fetch`；不上报、不云同步、不引依赖（`package*.json` 无 diff）。
2. **只存本地**：唯一持久化位置 `<userData>/metrics.json`（只允许 `MetricsState` 字段：计数器、整型 session id 列表、本地日期串、耗时样本）；不写 `settings.json` / `config.json` / 数据库；`CURRENT_SCHEMA` 保持 12；不加设置项。
3. **激活门**：`configureMetrics` 未调用 / 传 `null` 时所有写入 no-op、不建文件；`record*` / `loadMetrics` / `clearMetrics` 的 IO 与解析异常全吞，主流程（导入 / 挑片 / 选片册 / 回传 / 启动 / 命令面板）不因统计失败而报错或中断。
4. **匿名导出**：导出只来自 `buildMetricsReport`（不含 session id、日期串、路径、文件名、标题、客户、token）；导出仅由 `metrics:export`（用户点按钮 + 保存框）触发；导出写失败抛出（用户主动操作不静默）。
5. **可清空**：`metrics:reset` 回到默认状态；界面两段式确认（`确认清空？` 4 秒复原）。
6. **行数**：`src/main/metrics/{store,report,ipc}.ts`、`components/settings/metricsView.ts` 及新测试 ≤350 非空；`index.ts` ≤335（现 326）；`cull/analyze.ts` ≤215（203）；`pickReplyMarks.ts` ≤225（216）；`components/settings/*` 每文件 ≤350（`AboutPanel` 295 / `useAboutSettings` 140 / `copy` 153）；`useCommandPalette` ≤68（65）；`CommandPalette` ≤180（174）；快照 `importer.ts` 1014 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换，`--snapshot` 不上升）。
7. 不改 `db.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `pickReply.ts` / `pickHtml.ts` / `repo.ts` / `settings.ts` / `xmp.ts` / `sync.ts` / `cull/{report,logic,schema,ipc,dismiss}.ts` / `App.tsx` / `DeliverMode.tsx` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `SettingsDialog.tsx` / `diagnostic.ts`；渲染层 `metricsEvent` 调用一律 `void …catch(() => undefined)`；新 ts/tsx 无裸中文字面量（文案走 `copy.ts`）。
8. 不统计搜索词 / AI 用量 / 单张照片行为 / 错误内容；不做界面上报 / 云端聚合 / 跨用户对比；不做导出路径记忆 / 自动定期导出。

---

## ② 判定 / 验收

- [x] `store.ts`（249 非空，不引 electron）：`configureMetrics` 未激活全 no-op 不建文件；默认状态 / 坏 JSON / 错类型容错；`recordLaunch` 去重日 + 升序 + 上限 400 + `firstLaunchAt` 只设一次；`recordStartup` 非法忽略 + 上限 50；`recordImportDone(added, cancelled)` 语义（取消不计 completed）；`recordPickbookExport` / `recordPickReply`（未导出不计、重复不计、重新导出清 replied）；`recordPalette`；`clearMetrics`；写失败不抛（`store.test.ts` 12+ 用例）（2027-01-01 批次 5-B）。
- [x] `report.ts`（120 非空）：`buildMetricsReport` 口径（`daysSinceFirst` / `returnedD1` / `returnedD7` 三态 / `medianMs` 奇偶 / `replyRate` null·0.5·0.33 / `firstStarted`·`firstCompleted`）；`reportToJson` 结尾 `\n` + 往返；`reportToCsv` 与 28 行逐行一致（null → 空、`generatedAt` ISO、转义）；匿名断言（状态含 `12345`、`2027-01-01` 时 JSON / CSV 均不含）（`report.test.ts` 10+ 用例）（2027-01-01）。
- [x] 钩子接线：`index.ts`（`bootAt` + `configureMetrics` + `recordLaunch` + 首次 `did-finish-load` 记一次 `recordStartup`）；`importer.ts`（入口 / 返回前传 `state.cancelled`）；`cull/analyze.ts`（单飞通过 / `replaceCullResults` 后）；`pick.ts`（两处 `if (handle)`）；`pickReplyMarks.ts`（`writeReplyMarks` 末尾）；`useCommandPalette.ts` / `CommandPalette.tsx`（`void …catch(() => undefined)`，disabled 检查后）（2027-01-01）。
- [x] IPC / preload / types：`metrics:summary` / `metrics:event`（白名单）/ `metrics:export`（保存框标题 / 默认名 / filters / 取消 null / 写失败抛）/ `metrics:reset`；根 `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 持平；`App.tsx` 2431 0 diff（2027-01-01）。
- [x] 无网络 / 无依赖 / 无 schema：`src/main/metrics/**` 与 `metricsView.ts` 无 `net` / `http` / `fetch`；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`；`settings.ts` / `db.ts` 0 diff（2027-01-01）。
- [x] 界面：`metricsView.ts` `metricsLines` 6 行（`metricsView.test.ts` 8+ 用例）；`AboutPanel` 新增「本地使用统计」段（说明 + 6 行 `data-metrics-line` + 导出 JSON… / 导出 CSV… / 清空统计两段式 `确认清空？` 4s 复原 + 提示行）；`useAboutSettings` 导出 / 清空状态与提示；`SettingsDialog.tsx` 0 diff；新 ts/tsx 无裸中文；`settingsCopy.test.ts` +≥2 断言（2027-01-01）。
- [x] 测试：`npm test` **87 文件 / 624 用例**全过（+3 / +40）；真实 `%APPDATA%/framepick/metrics.json` 未被测试创建（未配置即 no-op）（2027-01-01）。
- [x] 截图 18 场景：新增 `18-about-metrics`（种子：launches 11 / days 今-10、-9、-3、今 / samples 50×900 / imports 2·1·24 / cull 2·1 / pickbook 3·[11,12,13]·[11] / palette 7·4；断言 6 行 + `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是` + `启动耗时：首次 900 ms · 中位 900 ms` + `回传率 33%`）；其余 17 场景 0 差异（`13` 366 px / 0.0269% 既有日期）；基线重录后复跑 **18 场景通过**（详见 `changes/add-local-metrics/archive/README.md` 观察）（2027-01-01）。
- [x] 回归：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（288 非测试文件、快照 29）/ `build` 全绿；边界 0 diff（2027-01-01）。
- [ ] **未做 / 留白**：不统计搜索词 / AI 用量 / 单张行为；不做界面上报 / 云端聚合 / 跨用户对比；不做导出路径记忆 / 自动定期导出；`18-about-metrics` 含版本号，升版本需重录；`13-pick-export-pdf` 日期确定性小修。