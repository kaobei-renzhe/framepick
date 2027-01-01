# Change 提案 · add-local-metrics（批次 5-B：本地漏斗度量——本地计数 + 界面导出匿名 JSON / CSV，不联网）

> 状态：**待施工**。建立日期：2027-01-01。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 5 第 3 条「本地漏斗度量：本地计数器（首启耗时、首次导入完成率、挑片完成率、选片册生成→回传率、7 日回访、命令面板使用）；数据只存本地；用户主动导出匿名 JSON / CSV；**不默认联网**」；《拾帧_产品路线图_v0.1.md》Phase 3「本地漏斗度量」+「度量合规：本地漏斗只能本地看；跨用户数据需用户主动导出」。
> 批次 5 顺序：5-A `enable-update-channel` ✅ → **5-B 本篇** → 5-C `harden-agent-access` → 5-D `harden-reliability`。
> 基线：`feat/pc-local` @ 5-A 归档后 HEAD（`416196b`）；测试 84 文件 / 584 用例；截图 17 场景；`CURRENT_SCHEMA = 12`。
> 定位：本机 `userData/metrics.json` 记 6 类漏斗计数（首启耗时 / 首次导入完成率 / 挑片完成率 / 选片册生成→回传率 / 7 日回访 / 命令面板使用）；**只有用户点「导出 JSON… / 导出 CSV…」才把匿名统计写到用户选的位置**；**无任何网络请求**；不改 schema、不改设置项。

---

## ① Why（为什么改）

- 批次 5 要求有「本地漏斗」看用户到底走没走通主链路（首启 → 首次导入 → 挑片 → 选片册 → 回传 → 回访、命令面板使用），但项目现在没有任何计数；也不能用云端遥测（宪章 V / 任务单「不做：云端遥测」）。
- 需要一个**只写本地、用户主动导出**的轻量度量：不引第三方分析 SDK、不发网络请求、导出物不含任何可识别信息（照片、文件名、路径、项目名、客户名、选片单标题、会话 id、日期、token 都不进导出）。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/metrics/store.ts`（≤350，**不引 electron**） | 本地状态机与文件 IO（§3.2）：`MetricsState` / `loadMetrics` / `saveMetrics`（`.tmp` + `renameSync` 原子写）/ `mutateMetrics` / `configureMetrics(dir: string \| null)`（默认未激活 → 所有 `record*` 直接 no-op，**单测导入业务模块不写盘、不污染真实 userData**）/ `clearMetrics`；事件写入：`recordLaunch(now?)` / `recordStartup(ms)` / `recordImportStart()` / `recordImportDone(added, cancelled?)` / `recordCullStart()` / `recordCullDone()` / `recordPickbookExport(sessionId)` / `recordPickReply(sessionId)` / `recordPalette('open' \| 'run')`；`dayKey(ts)` / `addDays` / `diffDays`（本地日历日，YYYY-MM-DD）；所有 `record*` 与 `loadMetrics` **不抛错**（坏文件 / 写失败静默降级） |
| **新增** `src/main/metrics/report.ts`（≤350） | `buildMetricsReport(state, meta): MetricsReport`（聚合 + 匿名化，§3.3）；`reportToJson(report)`（`JSON.stringify(report, null, 2) + '\n'`）；`reportToCsv(report)`（`key,value` 表，§3.4） |
| **新增** `src/main/metrics/ipc.ts`（≤350） | `registerMetricsIpc()`：`metrics:summary` / `metrics:event`（白名单 `palette:open` / `palette:run`，其它忽略）/ `metrics:export`（`dialog.showSaveDialog` + 写文件，取消返回 `null`）/ `metrics:reset`（清空后返回新报告）；electron 只在这个文件里出现 |
| `src/main/index.ts`（316 → ≤335 非空） | 顶部 `const bootAt = Date.now()`；whenReady 开头 `configureMetrics(app.getPath('userData'))` + `recordLaunch()`；`createWindow()` 首次窗口 `win.webContents.once('did-finish-load', () => { recordStartup(Date.now() - bootAt) })`（进程内只记一次，`activate` 新建窗口不重复记）；`App.tsx` 不涉及 |
| `src/main/importer.ts`（快照 **1014 持平**） | 引入 `recordImportStart` / `recordImportDone`（import 行 1 行，等量置换）；`importPaths` 的 `if (state.running) throw …` 之后 `recordImportStart()`；`return { added, … }` 之前 `recordImportDone(added, state.cancelled)` |
| `src/main/cull/analyze.ts`（200 → ≤210 非空） | `analyzeCull` 单飞检查通过（真正启动）后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults(...)` 之后 `recordCullDone()`（取消 / 失败不计完成） |
| `src/main/pick.ts`（快照 **527 持平**） | `exportPickSession` 成功返回前 `if (handle) recordPickbookExport(sessionId)`；`exportPickSessionById` 的 `tx()` 之后 `if (handle) recordPickbookExport(sessionId)`（仅 PDF 选片册 `handle != null` 计；HTML 浏览页不计）；import 1 行 + 调用 2 行 → 等量置换 3 行保持 527 |
| `src/main/pickReplyMarks.ts`（214 → ≤225 非空） | `writeReplyMarks` 写完 marks/旗标后 `recordPickReply(sessionId)`（每次 apply 都调；仅「该选片单曾生成过选片册且未计过」时 +1） |
| `src/shared/types.ts`（快照 **1307 持平**） | `MetricsExportFormat`、`MetricsEventName`、`MetricsExportResult`、`MetricsReport`（§3.3）；`Api` + `metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset`（多字段压行等量置换） |
| `src/preload/index.ts`（快照 **366 持平**） | 4 个方法（`metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset`，尽量并 1–2 行）→ 压行等量置换 |
| `src/main/ipc.ts`（快照 **1599 持平**） | import 行并入既有合并行（`import { registerProjectsIpc } from './projects/ipc'; import { registerDeliveryIpc } from './delivery/ipc'; import { registerMetricsIpc } from './metrics/ipc'`）；注册行追加 `; registerMetricsIpc()`（0 新行） |
| `src/renderer/src/features/shell/useCommandPalette.ts`（62 → ≤68） | `openPalette` 里 `void window.api.metricsEvent('palette:open').catch(() => undefined)` |
| `src/renderer/src/features/palette/CommandPalette.tsx`（173 → ≤180） | `runItem` 在 `item.disabled` 检查后 `void window.api.metricsEvent('palette:run').catch(() => undefined)`（执行任何可用条目都算；`disabled` 不算） |
| **新增** `src/renderer/src/components/settings/metricsView.ts`（≤350） | 纯函数 `metricsLines(report): Array<{ key: string; text: string }>` —— 6 行摘要（§3.6），文案取自 `copy.ts` |
| `src/renderer/src/components/settings/useAboutSettings.ts`（92 → ≤160） | 加 `metrics`（挂载 `metricsSummary()`）/ `metricsMsg` / `metricsError` / `metricsBusy` / `exportMetrics(format)` / `resetMetrics()`；其余不变 |
| `src/renderer/src/components/settings/AboutPanel.tsx`（205 → ≤300 非空） | 在「诊断日志」之后、卸载提示之前加 `<Section title="本地使用统计">`（§3.6）：说明 + 6 行摘要（`data-metrics-line={key}`）+ 「导出 JSON…」「导出 CSV…」「清空统计」（两段式确认）+ 结果 / 错误提示；**`SettingsDialog.tsx`（173）0 diff** |
| `src/renderer/src/components/settings/copy.ts`（129 → ≤160） | 新增本地使用统计相关文案（说明 / 按钮 / 行模板 / 提示），`settingsCopy.test.ts` 加断言 |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 在启动 Electron 前向 `userData/metrics.json` 写确定性种子（§3.7）；05-settings 截完后切「关于」tab 截图 **`18-about-metrics`**（18 场景）；其余 17 场景 0 差异；`manifest.json` 18 场景 |
| `tests/**` | 新 `src/main/metrics/store.test.ts` ≥12、`src/main/metrics/report.test.ts` ≥10、`src/renderer/src/components/settings/metricsView.test.ts` ≥8、`settingsCopy.test.ts` +≥2 断言（新增 ≥32 用例；文件 84 → 87） |

**明确不做（硬边界）**：

- **不联网**：`metrics` 任何模块不 import `net` / `fetch` / `http`；不上报、不云同步、不设遥测 SDK；不新增依赖（`package*.json` 无 diff）。
- **不改 schema / 设置项**：`CURRENT_SCHEMA` 保持 12；不写 `settings.json` / `config.json`；没有界面开关（本地计数始终记录，可一键清空）；不加新设置页 / 不加 tab / 不改六 tab 结构。
- **匿名边界**：本地 `metrics.json` 只允许 §3.2 列出的字段（计数器、整型 session id 列表、本地日期串 `YYYY-MM-DD`、耗时样本）；**导出报告不含**任何文件路径 / 文件名 / 照片 id / 项目名 / 客户名 / 选片单标题 / 会话 id / 日期字符串 / token / IP / 主机名；只含聚合数字、布尔、固定枚举（platform / arch / appVersion）。
- **不统计**：不记单张照片行为、不记搜索词、不记 AI 调用内容 / 用量（已有用量页不计入）、不记 UI 点击热键、不记崩溃 / 错误内容；不写 XMP / 不进撤销栈 / 不改照片文件。
- 不改 `db.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `pickReply.ts` / `pickHtml.ts` / `repo.ts` / `settings.ts` / `xmp.ts` / `sync.ts` / `cull/{report,logic,schema,ipc,dismiss}.ts` / `App.tsx`（2431 0 diff）/ `DeliverMode.tsx` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` / `SettingsDialog.tsx` / `diagnostic.ts`；不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 六类指标口径（本地计数定义）

| 指标 | 触发点（钩子） | 本地字段 | 报告字段 |
| --- | --- | --- | --- |
| 启动 / 7 日回访 | `main/index.ts`：whenReady → `recordLaunch()`；首次窗口 `webContents` `did-finish-load` → `recordStartup(Date.now() - bootAt)`（进程内一次） | `launches`++；`days` 加入本地 `YYYY-MM-DD`（去重升序，上限 400）；`firstLaunchAt ??= now`；`startupSamples` push `ms`（仅 `0 < ms < 600000` 且有限；保留最近 50 条） | `launches.{total, activeDays, daysSinceFirst, returnedD1, returnedD7}`；`startup.{firstMs, lastMs, medianMs, samples}` |
| 首次导入完成率 | `importer.ts`：`importPaths` 入口 `recordImportStart()`；成功返回前 `recordImportDone(added, state.cancelled)` | `imports.started`++；`recordImportDone`：`added > 0` 时 `itemsAdded += added`，且 `!cancelled` 时 `completed`++ | `imports.{started, completed, firstStarted, firstCompleted, itemsAdded}`（`firstStarted = started > 0`、`firstCompleted = completed > 0`；完成率 = completed / started，界面/报告给原始两数） |
| 挑片完成率 | `cull/analyze.ts`：`analyzeCull` 单飞通过后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults(...)` 之后 `recordCullDone()` | `cull.started`++ / `cull.completed`++ | `cull.{started, completed}` |
| 选片册生成→回传率 | `pick.ts`：两处 PDF 成功路径 `if (handle) recordPickbookExport(sessionId)`；`pickReplyMarks.ts`：`writeReplyMarks` 末尾 `recordPickReply(sessionId)` | `pickbook.exports`++；`exportedSessions` 去重加入 `sessionId`（上限 200，FIFO 淘汰最旧）；`recordPickReply`：若 `sessionId` 在 `exportedSessions` 且不在 `repliedSessions` → 加入 `repliedSessions`（上限 200） | `pickbook.{exports, exportedSessions, repliedSessions, replyRate}`（`exportedSessions` / `repliedSessions` 为**去重个数**；`replyRate = exportedSessions > 0 ? Math.round(repliedSessions / exportedSessions * 100) / 100 : null`） |
| 命令面板使用 | 渲染层：`useCommandPalette.openPalette` → `metricsEvent('palette:open')`；`CommandPalette.runItem`（非 disabled）→ `metricsEvent('palette:run')` | `palette.opened`++ / `palette.executed`++（IPC 白名单映射） | `palette.{opened, executed}` |

**派生口径（`report.ts`，纯函数；测试注入 `generatedAt`）**：

- 日运算用**本地日历日**（`YYYY-MM-DD`）：`daysSinceFirst = days.length ? diffDays(todayKey, days[0]) : null`（今天 − 首次启动日，天）；
- `returnedD1`：`daysSinceFirst === null || daysSinceFirst < 1` → `null`（待观察）；否则 `days.includes(addDays(days[0], 1))`（次日有启动 = true / 无 = false）；
- `returnedD7`：`daysSinceFirst === null || daysSinceFirst < 7` → `null`（待观察）；否则 `days.some(d => diffDays(d, days[0]) >= 7)`（第 7 天或之后回访过 = true / 否则 false）；
- `startup.firstMs = samples[0] ?? null`、`lastMs = samples.at(-1) ?? null`、`medianMs`：排序后取中位（偶数取中间两数均值后 `Math.round`；空 → `null`）、`samples = samples.length`；
- `activeDays = days.length`。

### 3.2 本地存储（`src/main/metrics/store.ts`）

- 文件：`<userData>/metrics.json`（UTF-8，`JSON.stringify(state)`；写用 `<file>.tmp` + `renameSync` 原子替换；目录不存在自动 `mkdirSync(recursive)`）；
- 激活：模块级 `let activeDir: string | null = null`；`configureMetrics(dir)` 设置，`src/main/index.ts` 在 `whenReady` 开头调 `configureMetrics(app.getPath('userData'))`；**未激活时所有 `record*` / `clearMetrics` 直接返回（no-op）** → 单测导入 `importer.ts` / `pick.ts` / `pickReplyMarks.ts` / `cull/analyze.ts` 触发钩子时不会写真实 userData；
- 容错：`loadMetrics()` 文件缺失 / JSON 坏 / 字段类型不符 → 返回默认状态（不抛）；`record*` 的读 / 写异常全部吞掉（不影响主流程）；`saveMetrics` 失败不抛；
- 本地状态（`MetricsState`，`schema: 1`；**只允许这些字段**）：
  ```ts
  interface MetricsState {
    schema: 1
    firstLaunchAt: number | null
    launches: number
    days: string[]                       // 本地 YYYY-MM-DD，去重升序，上限 400（超出丢最旧）
    startupSamples: number[]             // 上限 50（超出丢最旧）
    imports: { started: number; completed: number; itemsAdded: number }
    cull: { started: number; completed: number }
    pickbook: { exports: number; exportedSessions: number[]; repliedSessions: number[] } // id 上限 200
    palette: { opened: number; executed: number }
  }
  ```
- `recordLaunch(now = Date.now())`：`firstLaunchAt ??= now`；`launches += 1`；`days` 去重插入 `dayKey(now)` 并升序排序、截断到最近 400；
- `recordStartup(ms)`：非有限 / ≤0 / ≥600000 → 忽略；否则 push 并保留最近 50；
- `recordImportDone(added, cancelled = false)`：`added > 0` → `itemsAdded += added`；`added > 0 && !cancelled` → `completed += 1`；
- `recordPickbookExport(sessionId)`：`exports += 1`（**每次成功导出都 +1**，同一单多次导出多次计）；`exportedSessions` 若不含则 push 并在超过 200 时丢最旧；同时从 `repliedSessions` 移除该 id（重新生成后允许再次计回传）；`recordPickReply(sessionId)`：仅当 `exportedSessions` 含该 id 且 `repliedSessions` 不含时 push；
- `clearMetrics()`：删除/重置 `metrics.json` 为默认状态并返回默认状态；
- 日期工具：`dayKey(ts)`（本地 `YYYY-MM-DD`）、`addDays(key, n)`、`diffDays(a, b)`（b − a，本地日历日，用 `Date.UTC(y, m-1, d)` 计算避免 DST 误差）。

### 3.3 匿名报告（`shared/types.ts` + `report.ts`）

```ts
export type MetricsExportFormat = 'json' | 'csv'
export type MetricsEventName = 'palette:open' | 'palette:run'
export interface MetricsExportResult { path: string; bytes: number }
export interface MetricsReport {
  schema: 1
  app: 'framepick'
  generatedAt: number          // 生成时刻（ms）
  appVersion: string
  platform: string
  arch: string
  launches: { total: number; activeDays: number; daysSinceFirst: number | null; returnedD1: boolean | null; returnedD7: boolean | null }
  startup: { firstMs: number | null; lastMs: number | null; medianMs: number | null; samples: number }
  imports: { started: number; completed: number; firstStarted: boolean; firstCompleted: boolean; itemsAdded: number }
  cull: { started: number; completed: number }
  pickbook: { exports: number; exportedSessions: number; repliedSessions: number; replyRate: number | null }
  palette: { opened: number; executed: number }
}
```

- `buildMetricsReport(state, { appVersion, platform, arch, generatedAt })`：纯函数，不读环境 / 时间（`generatedAt` 由调用方传，测试可注入固定值）；只输出上表字段；
- **匿名硬约束**：`JSON.stringify(report)` 与 CSV 文本**不得出现**：任何 `sessionId` 数字（`exportedSessions` / `repliedSessions` 只输出数量）、任何 `YYYY-MM-DD` 日期串、任何路径 / 文件名 / 标题 / 客户 / token / 主机名。`platform` 只允许 `process.platform` 字符串，`arch` 只允许 `process.arch` 字符串。

### 3.4 导出格式（`reportToJson` / `reportToCsv`）

- **JSON**：`JSON.stringify(report, null, 2)` + 结尾 `\n`（UTF-8）；
- **CSV**：表头固定 `key,value`；随后 28 行数据（顺序固定，`null` → 空字符串、布尔 `true`/`false`、数值原样；`generatedAt` 用 `new Date(ms).toISOString()`）；行尾 `\n`，结尾 `\n`；简单转义（值含 `,` `"` 或换行时双引号包裹并把 `"` 写成 `""`）：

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

### 3.5 IPC / preload / types（行数持平）

- `metrics:summary`：`buildMetricsReport(loadMetrics(), { appVersion: app.getVersion(), platform: process.platform, arch: process.arch, generatedAt: Date.now() })`；未配置（不应发生）时返回默认空报告；
- `metrics:event`（`_e, name`）：`name === 'palette:open'` → `recordPalette('open')`；`name === 'palette:run'` → `recordPalette('run')`；其它值忽略（不抛）；返回 `undefined`；
- `metrics:export`（`_e, format`）：`fmt = format === 'csv' ? 'csv' : 'json'`；`dialog.showSaveDialog({ title: '导出本地使用统计', defaultPath: join(app.getPath('documents'), \`framepick-metrics-${stamp}.${fmt}\`), filters: fmt === 'csv' ? [{ name: 'CSV', extensions: ['csv'] }] : [{ name: 'JSON', extensions: ['json'] }] })`（`stamp` 本地 `YYYYMMDD-HHmmss`）；取消 → `null`；`report = buildMetricsReport(...)`；内容 = `reportToJson` / `reportToCsv`；`writeFileSync(picked.filePath, text, 'utf8')`；返回 `{ path, bytes: Buffer.byteLength(text, 'utf8') }`；写失败**抛出**（用户主动操作，不静默）；
- `metrics:reset`：`configureMetrics` 生效时 `clearMetrics()` → 返回新的 `buildMetricsReport(…)`；
- 根 `src/main/ipc.ts`：import 行合并 + 注册行 `registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc(); registerDeliveryIpc(); registerMetricsIpc()`（**1599 持平，0 新行**）；
- `preload/index.ts`（**366 持平**）：`metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset` 四个 `ipcRenderer.invoke`（合并 1–2 行，压行置换）；
- `types.ts`（**1307 持平**）：§3.3 类型 + `Api` 四方法（`metricsSummary: () => Promise<MetricsReport>`、`metricsEvent: (name: MetricsEventName) => Promise<void>`、`metricsExport: (format: MetricsExportFormat) => Promise<MetricsExportResult | null>`、`metricsReset: () => Promise<MetricsReport>`）。

### 3.6 界面（`components/settings/`，每文件 ≤350 非空）

- **`metricsView.ts` 纯函数** `metricsLines(report: MetricsReport): Array<{ key: 'launches' | 'startup' | 'imports' | 'cull' | 'pickbook' | 'palette'; text: string }>`，6 行文案（`待观察` 用于 null 的 D1/D7；`暂无` 用于 `replyRate === null`；`尚未记录` 用于无启动耗时样本）：
  1. `launches`：`启动 {total} 次 · 使用 {activeDays} 天 · 回访 D1 {是|否|待观察} · D7 {是|否|待观察}`；
  2. `startup`：`启动耗时：首次 {firstMs} ms · 中位 {medianMs} ms`（`firstMs === null` → `启动耗时：尚未记录`）；
  3. `imports`：`首次导入：{已开始|未开始} · {已完成|未完成}（累计导入 {itemsAdded} 张）`；
  4. `cull`：`挑片分析：开始 {started} 次 · 完成 {completed} 次`；
  5. `pickbook`：`选片册：生成 {exports} 次 · 回传率 {replyRate === null ? '暂无' : Math.round(replyRate * 100) + '%'}`（0.33 → `33%`）；
  6. `palette`：`命令面板：打开 {opened} 次 · 执行 {executed} 次`。
  文案模板放 `components/settings/copy.ts`（新增 `ABOUT_METRICS_*` 常量 / 函数），`metricsView.ts` 只拼装；
- **`AboutPanel.tsx`**：在「诊断日志」`</Section>` 之后、`<Note>{ABOUT_UNINSTALL_NOTE}</Note>` 之前插入：
  - `<Section title="本地使用统计">` → `<Card className="space-y-2">`：
    - `<Note>{ABOUT_METRICS_DESC}</Note>`（说明：数字只保存在这台电脑的 `metrics.json`，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容）；
    - 6 行摘要：每行 `<div data-metrics-line={key} className="fs-2 text-[var(--text)]">{text}</div>`（`metrics === null` 时显示「正在读取本地统计…」单行）；
    - 按钮行：`导出 JSON…`、`导出 CSV…`（`FileText` 或 `Download` 图标，`disabled={metricsBusy}`）、`清空统计`（`ghost`；两段式确认：首击文案变 `确认清空？` 并 4 秒后自动复原，期间再点才调用 `resetMetrics()`）；
    - 结果 / 错误提示行（同诊断日志样式：`metricsMsg`，`metricsError` 时 `--danger-text`）；
  - 说明行保持 `fs-2 leading-[1.55]`，不新增颜色 / 不改布局其它段；
- **`useAboutSettings.ts`**：新增 `metrics` / `metricsMsg` / `metricsError` / `metricsBusy` 状态与 `exportMetrics(format)`（`metricsExport` 返回 null 不提示；成功 `已导出到 ${path}（${formatBytes(bytes)}）`；失败 `导出失败：${explainError(error)}`）、`resetMetrics()`（成功后刷新 `metrics` 并提示 `已清空本地统计`）；挂载时 `metricsSummary()` 失败保持 `null`；
- 文案全部进 `components/settings/copy.ts`（`ABOUT_PURPOSE` 不变或可微调？**不改**既有文案；新增 `ABOUT_METRICS_*`）；`SettingsDialog.tsx` 0 diff；新 ts/tsx 无裸中文字面量（`metricsView.ts` 不写裸中文，走 `copy.ts`）；
- 纯灰阶、L1 动效、`prefers-reduced-motion`；不新增设置项 / tab。

### 3.7 截图（17 → 18 场景）

- 启动 Electron 前（`scripts/check-screenshots.mjs` 在 `userData` 建好后、`spawn` 之前）写确定性种子 `userData/metrics.json`：
  ```json
  {
    "schema": 1,
    "firstLaunchAt": 1766400000000,
    "launches": 11,
    "days": [<今天-10>, <今天-9>, <今天-3>, <今天>],
    "startupSamples": [900 × 50],
    "imports": { "started": 2, "completed": 1, "itemsAdded": 24 },
    "cull": { "started": 2, "completed": 1 },
    "pickbook": { "exports": 3, "exportedSessions": [11, 12, 13], "repliedSessions": [11] },
    "palette": { "opened": 7, "executed": 4 }
  }
  ```
  （`<今天±n>` 由脚本按本地日期动态生成 `YYYY-MM-DD`；应用启动后 `recordLaunch()` 把 `launches` 变成 12、`days` 不变（今天已在列）、`recordStartup()` 把样本保持 50 条且中位仍为 900）。
- 05-settings 截完后（设置弹层仍开着，当前「外观」tab）：点左侧「关于」tab（`SettingsDialog` 既有 tab 按钮，按文本 `关于` 定位）→ 等 `[data-metrics-line="launches"]` 出现且正文含 `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是`、`启动耗时：首次 900 ms · 中位 900 ms`、`回访率` 不出现而含 `回传率 33%` → `waitStableText` + 鼠标移开 + `settle` → 截图 **`18-about-metrics`** → 再按既有流程关闭设置（后续场景不变）。
- 期望可见：6 行摘要 + 3 个按钮（导出 JSON… / 导出 CSV… / 清空统计）；其余 **17 场景 0 差异**（05-settings 仍是默认外观 tab）；`manifest.json` 18 场景（`18-about-metrics` 的 description / state 写明种子与断言）。**注意**：关于页含版本号 `appInfo.version` → 以后升版本号需重录该场景（写入观察）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **本地存储**（`store.ts`，不引 electron）：`configureMetrics` 未激活时全部 `record*` no-op 且不创建文件；激活后 `metrics.json` 按 §3.2 结构落盘（`.tmp` + rename）；`loadMetrics` 对缺失 / 坏 JSON / 错类型字段返回默认状态不抛；`record*` 写失败（如路径不可写）不抛；`recordLaunch` 去重日 + 上限 400；`recordStartup` 上限 50 且非法值忽略；`recordImportDone` 的 `cancelled` 不计完成；`recordPickbookExport`（重复导出去重 id、重新导出清除已回传标记）/ `recordPickReply`（无导出不计、重复回传不重复计）；`recordPalette`；`clearMetrics` 回到默认。
2. **报告与匿名**（`report.ts`）：`buildMetricsReport` 口径逐项符合 §3.1（`daysSinceFirst` / `returnedD1` / `returnedD7` 的 null / true / false 三态；`medianMs` 奇偶；`replyRate` null / 0.5 / 0.33；`firstStarted` / `firstCompleted`）；`reportToJson` 结尾换行且可 `JSON.parse` 回等；`reportToCsv` 与 §3.4 28 行逐行一致（null → 空、布尔 / 数值 / ISO 时间）；**匿名断言**：种子状态含 session id `12345`、日期 `2027-01-01`、标题 / 路径字段（若有）时，`JSON.stringify(report)` 与 CSV 文本均不含 `12345`、日期串、路径 / 文件名。
3. **钩子接线**：`index.ts`（`configureMetrics` + `recordLaunch` + 首次窗口 `did-finish-load` 记一次启动耗时，进程内不重复）；`importer.ts`（入口 / 返回前，含 `state.cancelled`）；`cull/analyze.ts`（启动 / `replaceCullResults` 后）；`pick.ts`（两处 PDF 成功路径 `handle` 才记）；`pickReplyMarks.ts`（`writeReplyMarks` 末尾）；`useCommandPalette.ts`（打开）/ `CommandPalette.tsx`（执行、disabled 不计）；所有渲染层调用 `void …catch(() => undefined)` 不打断交互。
4. **IPC / preload / types**：`metrics:summary` / `metrics:event`（白名单，非法忽略）/ `metrics:export`（json / csv 保存框、取消 null、写失败抛出）/ `metrics:reset`；`ipc.ts` **1599 持平**（import 合并 + 同注册行追加）；`preload` **366 持平**；`types.ts` **1307 持平**（§3.3 类型 + `Api` 四方法）；通道全部走新 `src/main/metrics/ipc.ts` 的 `registerMetricsIpc()`。
5. **无网络 / 无依赖 / 无 schema**：`src/main/metrics/**` 与 `About` 相关改动无 `net` / `http` / `fetch` / `https` 调用；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`；`settings.ts` / `db.ts` / `config` 存储无 diff。
6. **单元测试**：新增 ≥32 用例 —— `metrics/store.test.ts` ≥12、`metrics/report.test.ts` ≥10、`components/settings/metricsView.test.ts` ≥8、`settingsCopy.test.ts` 新增 ≥2 断言（含「不会上传」「导出」等关键文案存在）；`npm test` 全过、文件 84 → 87、总数 ≥616（基线 84 / 584，报实际）；**既有测试不因钩子污染 userData**（未 `configureMetrics` 时 no-op，测试跑完真实 userData 无新建 metrics.json）。
7. **界面**（AboutPanel / useAboutSettings / metricsView / copy）：新增「本地使用统计」Section（说明 + 6 行 `data-metrics-line` 摘要 + 导出 JSON… / 导出 CSV… / 清空统计两段式确认 + 提示行）；`metricsLines` 6 行文案与 §3.6 一致（待观察 / 暂无 / 尚未记录 / 33% 等）；加载态「正在读取本地统计…」；导出成功显示路径与大小、失败红色原因；`SettingsDialog.tsx` 0 diff；文案全在 `copy.ts`；新 ts/tsx 无裸中文字面量；`components/settings/**` 每文件 ≤350 非空；纯灰阶、L1 动效、`prefers-reduced-motion`。
8. **截图 18 场景**：按 §3.7 写种子 + 新增 `18-about-metrics`（断言 6 行文案与默认选中 tab 无关）；其余 17 场景 0 差异；`update:screenshots` 后复跑 18 场景通过；`manifest.json` 18 场景；基线 `18-about-metrics.png` 人工复核（本地使用统计可见、6 行数字正确、按钮齐全）。
9. **行数**：`store.ts` / `report.ts` / `metrics/ipc.ts` / `metricsView.ts` / `metricsView.test.ts` / `store.test.ts` / `report.test.ts` 各 ≤350；`index.ts` ≤335；`cull/analyze.ts` ≤215；`pickReplyMarks.ts` ≤225；`AboutPanel` ≤300；`useAboutSettings` ≤160；`copy.ts` ≤160；`useCommandPalette` ≤68；`CommandPalette` ≤180；快照：`importer.ts` 1014 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 全持平（`--snapshot` 不上升）；边界 0 diff（§② 列表）。
10. **守卫与回归**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全绿；`package*.json` 无 diff。
11. **真机走查**：打包或 `npm run dev` 走一遍：① 启动后查看 `userData/metrics.json` 出现 `launches: 1` 与 `startupSamples` ≥1；② 导入一个文件夹（≥1 张成功）→ `imports.started` / `completed` / `itemsAdded` 增加；再导入同一文件夹（全部跳过 added=0）→ `started` +1、`completed` 不变；③ 挑片台点「开始分析」跑完 → `cull.started` / `completed` +1；④ 选片单生成 PDF 选片册 → `pickbook.exports` +1、`exportedSessions` 含该单 id；回传应用一次 → `repliedSessions` +1；再回传一次 → 不再增加；⑤ 打开命令面板并按 Enter 执行一项 → `palette.opened` / `executed` +1（只开不执行只 +opened）；⑥ 设置 → 关于 → 本地使用统计 6 行与导出 JSON / CSV（打开文件核对字段 / 行表，确认无 id、无日期、无路径）；⑦ 清空统计两段式确认 → 6 行归零、`metrics.json` 重置；⑧ 断开网络无影响（无任何网络请求）。走查记录写入交付说明。
12. **交付说明**：commit hash、文件、行数前后（含快照 6 个持平 + `importer.ts` / `pick.ts` 等量置换说明）、测试数、种子与截图归因、走查记录、匿名核对（导出样本文件片段）；一个 commit（「批次 5-B」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：统计口径全部公开（§3.1）、只存本地、导出必须由用户点击触发且保存位置由用户选；文案写明「不会上传」。
- II 用户数据：不统计照片内容 / 文件名 / 路径 / 客户 / 标题；`metrics.json` 可一键清空；不改照片、不写 XMP、不进撤销栈。
- III 迁移：不触 schema / settings；新增 `userData/metrics.json` 独立文件，缺失自动从默认开始。
- IV 验证：纯函数单测（store / report / metricsView）+ 钩子代码审阅 + 18 场景截图 + 守卫 + 真机走查（含导出文件核对与清空）。
- V 本地优先：零新依赖、零网络。
