# Delta 规格 · local-metrics（add-local-metrics）

> 变更类型：**ADDED（新建能力域 local-metrics：本地漏斗计数与匿名导出）**。归档时建立 `openspec/specs/local-metrics/spec.md`。
> 状态：待施工（批次 5-B）。核心不变式：**只存本地**（`<userData>/metrics.json`，零网络、零依赖）；**导出仅由用户主动触发**且保存位置由用户选；**导出物匿名**（不含 session id、日期串、路径、文件名、标题、客户、token）；`configureMetrics` 未激活时 `record*` 全部 no-op（单测导入业务模块不写真实 userData）；不改 schema / 设置项。

---

## ADDED Requirements

### Requirement: 本地状态与计数口径（`src/main/metrics/store.ts`）

- 文件 `<userData>/metrics.json`（UTF-8；`.tmp` + `renameSync` 原子写；目录自动创建）；模块不 import `electron` / `net` / `http` / `fetch`；
- 激活：`configureMetrics(dir: string | null)`；`src/main/index.ts` 在 `whenReady` 开头调 `configureMetrics(app.getPath('userData'))`（在 `registerIpc()` 之前）；**未激活（`null`）时所有 `record*` / `clearMetrics` 直接 no-op、不建文件、不抛错**；
- 本地状态 `MetricsState`（`schema: 1`；**只允许以下字段**）：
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
- `loadMetrics()`：缺失 / 坏 JSON / 字段类型不符 → 返回默认状态，不抛错；`record*` 的读 / 写异常全部吞掉（不影响主流程）；
- 事件写入（全部不抛错，返回最新状态或 `null`）：
  - `recordLaunch(now = Date.now())`：`firstLaunchAt ??= now`；`launches += 1`；`days` 去重插入本地 `dayKey(now)` 并升序、截断最近 400；
  - `recordStartup(ms)`：非有限、`<= 0`、`>= 600000` 忽略；否则 push 并保留最近 50；
  - `recordImportStart()`：`imports.started += 1`；
  - `recordImportDone(added, cancelled = false)`：`added > 0` → `itemsAdded += added`；`added > 0 && !cancelled` → `completed += 1`；
  - `recordCullStart()` / `recordCullDone()`：`cull.started` / `cull.completed` 各 +1；
  - `recordPickbookExport(sessionId)`：`pickbook.exports += 1`；`exportedSessions` 去重加入（超 200 丢最旧）；**并从 `repliedSessions` 移除该 id**（重新生成后允许再次计回传）；
  - `recordPickReply(sessionId)`：仅当 `exportedSessions` 含该 id 且 `repliedSessions` 不含时加入 `repliedSessions`（超 200 丢最旧）；
  - `recordPalette(kind: 'open' | 'run')`：`palette.opened += 1` / `palette.executed += 1`；
  - `clearMetrics()`：把 `metrics.json` 重置为默认状态并返回默认状态；
- 日期工具：`dayKey(ts)`（本地 `YYYY-MM-DD`）、`addDays(key, n)`、`diffDays(a, b)`（b − a 天，用 `Date.UTC` 计算避免 DST 误差）。

#### Scenario: 未激活 no-op 与激活后落盘

- **WHEN** 未调用 `configureMetrics`（或传 `null`）时调用 `recordLaunch()` / `recordPalette('open')`
- **THEN** 不创建 / 不修改任何文件，不抛错（单测导入 `importer.ts` / `pick.ts` / `pickReplyMarks.ts` / `cull/analyze.ts` 并触发钩子时不污染真实 userData）
- **WHEN** `configureMetrics(tmpDir)` 后依次 `recordLaunch(t1)`、`recordLaunch(t2)`（同一天）
- **THEN** `metrics.json` 的 `launches = 2`、`days` 只有一个日期、`firstLaunchAt = t1`；坏 JSON / 把 `metrics.json` 设为目录导致写失败时调用 `record*` 不抛错

### Requirement: 六类指标钩子接线

| 指标 | 钩子位置 | 行为 |
| --- | --- | --- |
| 启动 / 回访 / 启动耗时 | `src/main/index.ts`：`const bootAt = Date.now()`；whenReady 开头 `configureMetrics(app.getPath('userData'))` + `recordLaunch()`（`registerIpc()` 之前）；`createWindow()` 首次窗口 `win.webContents.once('did-finish-load', …)` → `recordStartup(Date.now() - bootAt)`（模块级标记，进程内只记一次，`activate` 新建窗口不重复） | 每次启动 1 条 launch + 1 条 startup 样本 |
| 导入 | `src/main/importer.ts`：`importPaths` 的 `if (state.running) throw …` 之后 `recordImportStart()`；成功 `return { added, skipped, failed, relinked, … }` 之前 `recordImportDone(added, state.cancelled)` | 取消 / 抛错的导入仍计 `started`，不计 `completed`；`added = 0`（全部跳过）不计 `completed` |
| 挑片 | `src/main/cull/analyze.ts`：`analyzeCull` 单飞检查通过（真正启动）后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults(...)` 之后 `recordCullDone()` | 单飞拒绝（`started:false`）不计；取消 / 失败不计完成 |
| 选片册 → 回传 | `src/main/pick.ts`：`exportPickSession` 成功返回前 `if (handle) recordPickbookExport(sessionId)`；`exportPickSessionById` 的 `tx()` 之后 `if (handle) recordPickbookExport(sessionId)`；`src/main/pickReplyMarks.ts`：`writeReplyMarks` 写完 marks / 旗标后 `recordPickReply(sessionId)` | 仅 PDF 选片册（`handle != null`）计生成；HTML 浏览页不计；回传只在「曾生成过且未计过」时 +1 |
| 命令面板 | `features/shell/useCommandPalette.ts` 的 `openPalette` → `void window.api.metricsEvent('palette:open').catch(() => undefined)`；`features/palette/CommandPalette.tsx` 的 `runItem` 在 `disabled` 检查之后 → `metricsEvent('palette:run')` | 只开不执行只 +opened；disabled 条目不算 executed；调用失败静默 |

#### Scenario: 导入 / 挑片 / 选片册 / 命令面板计数

- **WHEN** 导入文件夹 A（成功 3 张）后再次导入 A（全部跳过，`added = 0`）
- **THEN** `imports = { started: 2, completed: 1, itemsAdded: 3 }`
- **WHEN** 选片单 S 生成 PDF 选片册后回传一次、再回传一次、再重新生成 PDF 后再回传一次
- **THEN** `pickbook.exports` 依次 1 → 1 → 1 → 2；`exportedSessions` 含 S 一次；`repliedSessions` 含 S 一次；第二次回传不再增加；重新生成后回传重新计 1 次

### Requirement: 匿名报告与导出格式（`src/main/metrics/report.ts`）

- `buildMetricsReport(state, { appVersion, platform, arch, generatedAt }): MetricsReport`（纯函数；`generatedAt` 由调用方传入）：
  ```ts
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
- 派生口径：`daysSinceFirst = days.length ? diffDays(todayKey, days[0]) : null`；`returnedD1`：`daysSinceFirst === null || daysSinceFirst < 1` → `null`，否则 `days.includes(addDays(days[0], 1))`；`returnedD7`：`daysSinceFirst === null || daysSinceFirst < 7` → `null`，否则 `days.some(d => diffDays(d, days[0]) >= 7)`；`activeDays = days.length`；`startup.firstMs = samples[0] ?? null`、`lastMs = samples.at(-1) ?? null`、`medianMs`（排序后偶数取中间两数均值并 `Math.round`；空 → `null`）、`samples = samples.length`；`firstStarted = imports.started > 0`、`firstCompleted = imports.completed > 0`；`exportedSessions` / `repliedSessions` 输出**去重个数**；`replyRate = exportedSessions > 0 ? Math.round(repliedSessions / exportedSessions * 100) / 100 : null`；
- **匿名硬约束**：`JSON.stringify(report)` 与 CSV 文本不得含任何 session id、任何 `YYYY-MM-DD` 日期串、任何路径 / 文件名 / 标题 / 客户 / token / 主机名；
- `reportToJson(report)` = `JSON.stringify(report, null, 2) + '\n'`；
- `reportToCsv(report)` = 表头 `key,value` + 28 行（固定顺序，`null` → 空串、布尔 `true`/`false`、`generatedAt` 用 `new Date(ms).toISOString()`；行尾与结尾 `\n`；值含 `,` / `"` / 换行时用双引号包裹并 `""` 转义）：

```
key,value
schema,1
app,framepick
generatedAt,<ISO>
appVersion,<version>
platform,<platform>
arch,<arch>
launches.total,12
launches.activeDays,4
launches.daysSinceFirst,10
launches.returnedD1,true
launches.returnedD7,true
startup.firstMs,900
startup.lastMs,1010
startup.medianMs,900
startup.samples,50
imports.started,2
imports.completed,1
imports.firstStarted,true
imports.firstCompleted,true
imports.itemsAdded,24
cull.started,2
cull.completed,1
pickbook.exports,3
pickbook.exportedSessions,3
pickbook.repliedSessions,1
pickbook.replyRate,0.33
palette.opened,7
palette.executed,4
```

#### Scenario: 回访三态与匿名校验

- **WHEN** `days = ['2027-01-01']`、今天 `2027-01-01` → `daysSinceFirst = 0`、`returnedD1 = null`、`returnedD7 = null`
- **WHEN** `days = ['2027-01-01','2027-01-02']`、今天 `2027-01-02` → `daysSinceFirst = 1`、`returnedD1 = true`、`returnedD7 = null`
- **WHEN** `days = ['2027-01-01','2027-01-08']`、今天 `2027-01-10` → `daysSinceFirst = 9`、`returnedD1 = false`、`returnedD7 = true`
- **WHEN** state 的 `exportedSessions = [12345]`、`days = ['2027-01-01']` 生成报告
- **THEN** 报告 JSON 与 CSV 文本均不含 `12345` 与 `2027-01-01`；`reportToCsv` 逐行等于上表（固定 meta）

### Requirement: IPC / preload / types

- 新通道（`src/main/metrics/ipc.ts` 的 `registerMetricsIpc()`）：
  - `metrics:summary` → `buildMetricsReport(loadMetrics(), { appVersion: app.getVersion(), platform: process.platform, arch: process.arch, generatedAt: Date.now() })`；
  - `metrics:event`（`name`）：`'palette:open'` → `recordPalette('open')`；`'palette:run'` → `recordPalette('run')`；其它忽略（不抛）；
  - `metrics:export`（`format`）：`fmt = format === 'csv' ? 'csv' : 'json'`；`dialog.showSaveDialog({ title: '导出本地使用统计', defaultPath: join(app.getPath('documents'), \`framepick-metrics-${stamp}.${fmt}\`), filters })`（`stamp` 本地 `YYYYMMDD-HHmmss`）；取消 → `null`；写文件失败**抛出**；返回 `{ path, bytes: Buffer.byteLength(text, 'utf8') }`；
  - `metrics:reset` → `clearMetrics()` 后返回新报告；
- 根 `src/main/ipc.ts`：import 行合并追加 `; import { registerMetricsIpc } from './metrics/ipc'`；注册行追加 `; registerMetricsIpc()`（**非空 1599 持平，0 新行**）；
- `preload/index.ts`（**366 持平**）：`metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset`；
- `shared/types.ts`（**1307 持平**）：`MetricsExportFormat = 'json' | 'csv'`、`MetricsEventName = 'palette:open' | 'palette:run'`、`MetricsExportResult { path; bytes }`、`MetricsReport`（见上）；`Api` 四方法：`metricsSummary: () => Promise<MetricsReport>`、`metricsEvent: (name: MetricsEventName) => Promise<void>`、`metricsExport: (format: MetricsExportFormat) => Promise<MetricsExportResult | null>`、`metricsReset: () => Promise<MetricsReport>`。

#### Scenario: 非法事件与导出取消

- **WHEN** `metrics:event` 收到 `'other:x'`
- **THEN** 不写入任何计数、不抛错
- **WHEN** 导出对话框点取消
- **THEN** 返回 `null`，不写文件、不改 `metrics.json`

### Requirement: local-metrics 域硬约束

1. **零网络**：`src/main/metrics/**` 与渲染层 metrics 相关改动不 import / 调用 `net` / `http` / `https` / `fetch`；不上报、不云同步、不引依赖；
2. **只存本地**：唯一持久化位置 `<userData>/metrics.json`（仅 §3.2 字段：计数器、整型 session id 列表、本地日期串、耗时样本）；不写 `settings.json` / `config.json` / 数据库；`CURRENT_SCHEMA` 保持 12；
3. **激活门**：`configureMetrics` 未调用或传 `null` 时所有写入 no-op → 单测导入业务模块不污染真实 userData；
4. **不抛错**：`record*` / `loadMetrics` / `clearMetrics` 的 IO 与解析异常全部吞掉；主流程（导入 / 挑片 / 选片册 / 回传 / 启动 / 命令面板）不因统计失败而报错或中断；
5. **匿名导出**：导出报告只来自 `buildMetricsReport`（不含 session id、日期串、路径、文件名、标题、客户、token）；导出仅由 `metrics:export`（用户点按钮 + 保存框）触发；
6. **可清空**：`metrics:reset` 一键回到默认状态（界面两段式确认）；
7. **行数**：`src/main/metrics/{store,report,ipc}.ts` 与 `components/settings/metricsView.ts`（及测试）≤350 非空；`index.ts` ≤335；`cull/analyze.ts` ≤215；`pickReplyMarks.ts` ≤225；`components/settings/*` 每文件 ≤350；快照 `importer.ts` 1014 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）；
8. 不改 `db.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `pickReply.ts` / `pickHtml.ts` / `repo.ts` / `settings.ts` / `xmp.ts` / `sync.ts` / `cull/{report,logic,schema,ipc,dismiss}.ts` / `App.tsx` / `DeliverMode.tsx` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `SettingsDialog.tsx` / `diagnostic.ts` / `package*.json`；不新增设置项 / 设置 tab。

### Requirement: local-metrics 域判定 / 验收

- [ ] `store.test.ts` ≥12、`report.test.ts` ≥10、`metricsView.test.ts` ≥8、`settingsCopy.test.ts` +≥2 断言（新增 ≥32；总文件 84 → 87，总用例 ≥616）；`npm test` 全过、跑完真实 userData 无新建 `metrics.json`；
- [ ] 钩子接线审阅（`index.ts` / `importer.ts` / `cull/analyze.ts` / `pick.ts` / `pickReplyMarks.ts` / `useCommandPalette.ts` / `CommandPalette.tsx`）与 Scenario 一致；
- [ ] `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `importer.ts` 1014 / `pick.ts` 527 / `App.tsx` 2431 持平；无新依赖；`CURRENT_SCHEMA = 12`；零网络（源码扫描 `metrics` 相关无 net/fetch/http）；
- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（18 场景）全绿；真机走查（§proposal ④.11）记录齐备。
