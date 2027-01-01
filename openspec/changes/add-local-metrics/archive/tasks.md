# 施工单 · add-local-metrics（批次 5-B：本地漏斗度量——本地计数 + 界面导出匿名 JSON / CSV，不联网）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/platform-packaging/spec.md`、本 change `proposal.md`（§② 硬边界 / §③ 口径 / §④ 12 条验收）、`tasks.md` 与 2 份 delta（新域 `local-metrics` / `workspace-ux`）。
> 基线：HEAD = **`416196b`**（5-A 归档后）；工作区干净。实际：`index.ts` 316 非空 / `importer.ts` 1014（快照）/ `pick.ts` 527（快照）/ `cull/analyze.ts` 200 / `pickReplyMarks.ts` 214 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `AboutPanel.tsx` 205 / `useAboutSettings.ts` 92 / `settings/copy.ts` 129 / `SettingsDialog.tsx` 173 / `useCommandPalette.ts` 62 / `CommandPalette.tsx` 173；测试 **84 文件 / 584 用例**；截图 **17 场景**；`CURRENT_SCHEMA = 12`。
> 原则：只存本地（`<userData>/metrics.json`）、**零网络**、导出匿名（不含 id / 日期串 / 路径 / 文件名 / 标题 / 客户 / token）；`configureMetrics` 未激活时 `record*` no-op（单测不污染真实 userData）；不改 schema、不加设置项、不加依赖；快照文件非空行不增（等量置换）；新文件 ≤350。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`416196b`、工作区干净；记录行数（见上）；通读 `src/main/index.ts`（`whenReady` / `createWindow` 135–175、`whenReady` 246–315）、`src/main/importer.ts`（`importPaths` 678 起，入口校验与成功 `return { added, skipped, failed, relinked, … }` 约 940–975 行）、`src/main/cull/analyze.ts`（`analyzeCull` / `runAnalysis`）、`src/main/pick.ts`（`exportPickSession` 210–265 / `exportPickSessionById` 360–420）、`src/main/pickReplyMarks.ts`（`writeReplyMarks`）、`src/main/ipc.ts`（74–78 行 import、362 行注册行）、`src/preload/index.ts`（`api` 对象）、`src/shared/types.ts`（`Api` 末尾）、`src/renderer/src/features/shell/useCommandPalette.ts`、`src/renderer/src/features/palette/CommandPalette.tsx`（`runItem`）、`src/renderer/src/components/settings/{AboutPanel.tsx,useAboutSettings.ts,copy.ts,settingsCopy.test.ts}`、`src/renderer/src/components/SettingsDialog.tsx`（tab 按钮结构，供截图定位「关于」）、`scripts/check-screenshots.mjs`（505–540 行 userData 建目录与 spawn、770–840 行 05-settings 场景）。不改代码；记录写入交付说明。

## ① 主进程：本地存储与匿名报告

- [ ] **T2 · 新建 `src/main/metrics/store.ts`（≤350，不引 electron）**：按 proposal §3.2：
  - `let activeDir: string | null = null`；`configureMetrics(dir: string | null)`；`metricsPath(dir)`；`loadMetrics()`（默认状态 / 坏文件容错）；`saveMetrics(state, dir)`（`mkdirSync` + 写 `.tmp` + `renameSync`）；`mutateMetrics(fn)`（未激活直接返回 null；读写异常吞掉返回 null）；
  - `MetricsState` 仅含 `schema:1 / firstLaunchAt / launches / days / startupSamples / imports{started,completed,itemsAdded} / cull{started,completed} / pickbook{exports,exportedSessions,repliedSessions} / palette{opened,executed}`；
  - `recordLaunch(now?)` / `recordStartup(ms)` / `recordImportStart()` / `recordImportDone(added, cancelled=false)` / `recordCullStart()` / `recordCullDone()` / `recordPickbookExport(sessionId)` / `recordPickReply(sessionId)` / `recordPalette(kind: 'open'|'run')` / `clearMetrics()`（均不抛错；返回最新状态或 null）；
  - 日期工具 `dayKey(ts)`（本地 `YYYY-MM-DD`）、`addDays(key, n)`、`diffDays(a, b)`（`Date.UTC` 计算，导出供 report 用）；
  - 上限：`days` 400（最近 400 个、升序去重）；`startupSamples` 50（丢最旧）；`exportedSessions` / `repliedSessions` 各 200（丢最旧）；`recordPickbookExport` 同时把该 id 从 `repliedSessions` 移除（重新生成后可再计回传）。
- [ ] **T3 · 新建 `src/main/metrics/report.ts`（≤350）**：按 proposal §3.1 / §3.3 / §3.4：`buildMetricsReport(state, meta: { appVersion, platform, arch, generatedAt })`（`daysSinceFirst` / `returnedD1` / `returnedD7` 三态；`medianMs` 奇偶；`replyRate` 两位小数；`firstStarted` / `firstCompleted`；只输出 §3.3 字段）；`reportToJson(report)`（`JSON.stringify(report, null, 2) + '\n'`）；`reportToCsv(report)`（`key,value` 表头 + 28 行，§3.4 顺序；null → 空串；`generatedAt` ISO；转义规则；结尾 `\n`）。
- [ ] **T4 · 新建 `src/main/metrics/ipc.ts`（≤350）+ 改 `src/main/ipc.ts`（1599 持平）**：
  - `registerMetricsIpc()`：`metrics:summary` / `metrics:event`（白名单 `palette:open` / `palette:run`，其它忽略不抛）/ `metrics:export`（`dialog.showSaveDialog` 标题 `导出本地使用统计`、默认 `join(app.getPath('documents'), 'framepick-metrics-<YYYYMMDD-HHmmss>.<json|csv>')`、filters 按格式；取消 null；写文件失败抛出；返回 `{ path, bytes }`）/ `metrics:reset`（`clearMetrics()` 后返回新报告）；`app.getVersion()` / `process.platform` / `process.arch` 在 ipc 层取；
  - 根 `ipc.ts`：import 行合并追加 `; import { registerMetricsIpc } from './metrics/ipc'`；注册行尾部追加 `; registerMetricsIpc()`（0 新行，非空仍 1599）。
- [ ] **T5 · 改 `src/shared/types.ts`（1307 持平）+ `src/preload/index.ts`（366 持平）**：`MetricsExportFormat` / `MetricsEventName` / `MetricsExportResult` / `MetricsReport` 与 `Api` 四方法；preload 四方法（尽量并 1–2 行）；压行等量置换，列前后非空行。

## ② 钩子接线

- [ ] **T6 · 改 `src/main/index.ts`（316 → ≤335）**：`import { configureMetrics, recordLaunch, recordStartup } from './metrics/store'`（1 行）；模块顶部 `const bootAt = Date.now()`；`whenReady` 开头 `configureMetrics(app.getPath('userData'))` 与 `recordLaunch()`（在 `registerIpc()` 之前）；`createWindow()` 中 `win` 创建后 `win.webContents.once('did-finish-load', …)` 首次窗口调用 `recordStartup(Date.now() - bootAt)`（模块级 `let startupRecorded = false` 防 `activate` 重复记）。
- [ ] **T7 · 改 `src/main/importer.ts`（1014 持平）**：import 行加 `recordImportStart, recordImportDone`（并 / 压 1 行）；`importPaths` 的 `if (state.running) throw …` 之后 `recordImportStart()`；成功 `return { added, skipped, failed, relinked, … }` 之前 `recordImportDone(added, state.cancelled)`；等量置换 3 行保持 1014。
- [ ] **T8 · 改 `src/main/cull/analyze.ts`（200 → ≤215）**：`analyzeCull` 在 `if (running) return { started: false }` 之后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults({…})` 之后 `recordCullDone()`。
- [ ] **T9 · 改 `src/main/pick.ts`（527 持平）+ `src/main/pickReplyMarks.ts`（214 → ≤225）**：`pick.ts`：`exportPickSession` 成功返回前 `if (handle) recordPickbookExport(sessionId)`；`exportPickSessionById` 的 `tx()` 之后 `if (handle) recordPickbookExport(sessionId)`；import 1 行 + 调用 2 行 → 等量置换 3 行保持 527；`pickReplyMarks.ts`：`writeReplyMarks` 写完 marks / 旗标之后 `recordPickReply(sessionId)`（+ import）。

## ③ 渲染层：命令面板计数与关于页「本地使用统计」

- [ ] **T10 · 改 `features/shell/useCommandPalette.ts`（62 → ≤68）+ `features/palette/CommandPalette.tsx`（173 → ≤180）**：`openPalette` 里 `void window.api.metricsEvent('palette:open').catch(() => undefined)`；`CommandPalette.runItem` 在 `if (item.disabled) return` 之后 `void window.api.metricsEvent('palette:run').catch(() => undefined)`。
- [ ] **T11 · 新建 `components/settings/metricsView.ts`（≤350）+ 改 `components/settings/copy.ts`（≤160）**：`metricsLines(report)` 返回 6 行（§3.6 文案，`待观察` / `暂无` / `尚未记录` / `33%`）；文案模板进 `copy.ts`（`ABOUT_METRICS_*`：`DESC` / `LOADING` / 行模板函数 / `EXPORT_JSON` / `EXPORT_CSV` / `CLEAR` / `CLEAR_CONFIRM` / `EXPORTED` / `EXPORT_FAILED` / `CLEARED` 等；`metricsView.ts` 不写裸中文）。
- [ ] **T12 · 改 `components/settings/useAboutSettings.ts`（92 → ≤160）+ `AboutPanel.tsx`（205 → ≤300）**：按 proposal §3.6 加状态 / `exportMetrics(format)` / `resetMetrics()`；AboutPanel 在「诊断日志」之后、卸载 `Note` 之前插入「本地使用统计」Section（说明 Note + `[data-metrics-line]` 6 行（null 时「正在读取本地统计…」）+ 按钮 导出 JSON… / 导出 CSV… / 清空统计（两段式：`确认清空？` 4 秒复原）+ 结果 / 错误行）；`SettingsDialog.tsx` 0 diff；纯灰阶；新 tsx 无裸中文字面量。

## ④ 测试、截图与回归

- [ ] **T13 · 单测（新增 ≥32 用例；文件 84 → 87）**：
  - `src/main/metrics/store.test.ts`（新，≥12）：未配置 no-op 不建文件；默认状态；坏 JSON / 错类型容错；`recordLaunch`（去重日 / 升序 / 上限 400 / `firstLaunchAt` 只设一次）；`recordStartup`（非法值忽略 / 上限 50 保留最近）；`recordImportStart` / `recordImportDone`（added>0 完成++、cancelled 不计、added 0 只 started）；`recordCullStart/Done`；`recordPickbookExport`（exports 每次 +1、id 去重、重新导出清 replied、上限 200）；`recordPickReply`（未导出不计、重复不计）；`recordPalette`；`clearMetrics`；写失败不抛（如 `metrics.json` 位置是目录 / 路径不可写）；日期工具 `dayKey/addDays/diffDays`。
  - `src/main/metrics/report.test.ts`（新，≥10）：`buildMetricsReport` 全字段；`daysSinceFirst` 0 / 1 / 10 与 `returnedD1` null/true/false；`returnedD7` null/true/false（含第 7 天整、之后回访）；`medianMs` 奇 / 偶 / 空；`firstMs/lastMs/samples`；`replyRate` null / 0.5 / 0.33；`firstStarted/firstCompleted`；`reportToJson` 结尾 `\n` + `JSON.parse` 往返；`reportToCsv` 逐行等于 §3.4（固定 meta 的 28 行）；**匿名**：state 含 id `12345`、日期 `2027-01-01` → 报告 JSON / CSV 均不含 `12345` 与 `2027-01-01`；CSV 转义（含逗号值）。
  - `src/renderer/src/components/settings/metricsView.test.ts`（新，≥8）：6 行文案正常值；D1/D7 待观察 / 是 / 否；`firstMs === null` → `启动耗时：尚未记录`；`replyRate === null` → `回传率 暂无`、`0.33` → `回传率 33%`；`firstStarted/firstCompleted` 已开始 / 已完成 与 未开始 / 未完成。
  - `settingsCopy.test.ts`：+≥2 断言（`ABOUT_METRICS_DESC` 含「不会上传」、导出 / 清空按钮文案存在）。
  - 完成条件：`npm test` 全过、**87 文件 / ≥616 用例**（报实际）；并确认跑完测试后真实 `%APPDATA%/framepick/metrics.json` 未被创建 / 修改（可先记录 `existsSync` 前后）。
- [ ] **T14 · 截图 18 场景**：`scripts/check-screenshots.mjs`：在 spawn 前向 `userData/metrics.json` 写 §3.7 种子（`days` 用本地日期动态生成 今天-10 / -9 / -3 / 今天；`startupSamples` 50×900；数值按 §3.7）；05-settings 截完后点「关于」tab（按 tab 文本定位 `关于`）→ `waitFor` `[data-metrics-line="launches"]` 且正文含 `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是`、`启动耗时：首次 900 ms · 中位 900 ms`、`回传率 33%` → `waitStableText` + 移开鼠标 + `settle` → 截图 `18-about-metrics` → 再按既有流程关闭设置；`SCENES` 追加 `18-about-metrics`（description / state）；`update:screenshots` 后复跑 `check:screenshots` **18 场景通过**（其余 17 场景 0 差异，含 `13-pick-export-pdf` 既有日期差异）；`manifest.json` 18 场景；人工复核 `18-about-metrics.png`。
- [ ] **T15 · 全套回归 + 走查 + 交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全过；行数与边界核对（proposal §④.9–10）；按 proposal §④.11 真机走查并记录（含导出 JSON / CSV 样本片段与匿名核对）；交付说明：commit hash、文件、行数前后（快照 6 个持平 + 等量置换说明）、测试数、种子与截图归因、走查记录；一个 commit（「批次 5-B」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `db.ts` / `pickbook/**` / `projects/**` / `delivery/**` / `pickReply.ts` / `pickHtml.ts` / `repo.ts` / `settings.ts` / `xmp.ts` / `sync.ts` / `cull/{report,logic,schema,ipc,dismiss}.ts` / `App.tsx`（2431 0 diff）/ `DeliverMode.tsx` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts` / `SettingsDialog.tsx` / `diagnostic.ts` / `package*.json`。
- 不联网（`metrics` 相关不 import `net`/`http`/`fetch`/`https`）；不新增依赖；不改 schema（`CURRENT_SCHEMA = 12`）；不改 `settings.json` / 不新增设置项 / 不改六 tab；不新增测试外的 `v*` tag。
- 快照文件非空行不增（`importer.ts` 1014 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431）；`index.ts` ≤335；新文件 ≤350；`components/settings/**` ≤350。
- 匿名边界：导出报告不得含 session id / 日期串 / 路径 / 文件名 / 标题 / 客户 / token；本地 `metrics.json` 仅 §3.2 字段。
- 渲染层所有 `metricsEvent` 调用 `void …catch(() => undefined)`，任何失败不打断交互；新 tsx / 新 ts 无裸中文字面量（`copy.ts` 承载）；纯灰阶、L1 动效、`prefers-reduced-motion`。
- 不建 `v*` tag、不 push、不归档；`scripts/release-body.mjs` 等 5-A 产物不动。
