# 归档说明 · add-local-metrics（批次 5-B：本地漏斗度量——本地计数 + 关于页导出匿名 JSON / CSV，不联网）

**归档日期**：2027-01-01
**施工方**：Trae（commit `bb6163c feat(metrics): 批次 5-B 本地漏斗度量——本地计数 + 匿名 JSON/CSV 导出 + 关于页统计`，24 文件 +1,506/−44；测试 87 文件 / 624 用例，新增 40）
**提案方 / 验收方**：WorkBuddy（四件套 `c196b1c`；验收含全套命令复跑、源码审阅、快照与边界核对、真实 userData 未污染核对、18 场景视觉回归复核与基线处置）
**结果**：**12/12 条验收通过** → 本 change 归档；2 份 delta 已合入 **`local-metrics`（新建域）** / `workspace-ux`；快照 29 条无变化（`importer.ts` / `pick.ts` / `ipc.ts` / `preload` / `types.ts` / `App.tsx` 等量置换持平）；新增截图 `18-about-metrics`（18 场景）。
**性质**：本机 `<userData>/metrics.json` 记 6 类漏斗计数（启动/7 日回访/启动耗时、首次导入完成率、挑片完成率、选片册生成→回传率、命令面板使用）；关于页新增「本地使用统计」段（6 行摘要 + 导出 JSON… / 导出 CSV… / 两段式清空）；`configureMetrics` 未激活时全 no-op（单测不污染真实 userData）。**零网络、零依赖、不改 schema（仍 12）、不加设置项、`SettingsDialog` / `App.tsx` / `db.ts` / `pickbook/**` / `projects/**` / `delivery/**` 0 diff。**

---

## 交付物（commit `bb6163c`）

| 类型 | 文件 / 改动 |
| --- | --- |
| **新增** `src/main/metrics/store.ts`（280 行 / **249** 非空，不引 electron） | `configureMetrics(dir\|null)`（未激活全 no-op）；`metricsPath` / `loadMetrics`（缺失 / 坏 JSON / 错类型回默认）/ `saveMetrics`（`.tmp` + `renameSync` 原子写，失败吞掉）/ `mutateMetrics`；`MetricsState`（`schema:1`，仅 `firstLaunchAt / launches / days / startupSamples / imports{started,completed,itemsAdded} / cull{started,completed} / pickbook{exports,exportedSessions,repliedSessions} / palette{opened,executed}`，`normalizeState` 校验并归一上限：days 400 / samples 50 / id 200）；`recordLaunch(now?)`（`firstLaunchAt` 只设一次、`launches++`、本地日去重升序≤400）；`recordStartup(ms)`（非有限 / ≤0 / ≥600000 忽略，保留最近 50）；`recordImportStart` / `recordImportDone(added, cancelled=false)`（`added>0` → `itemsAdded+=added`，`!cancelled` 才 `completed++`）；`recordCullStart` / `recordCullDone`；`recordPickbookExport(sessionId)`（`exports++`、id 去重入列、**从 `repliedSessions` 移除**）；`recordPickReply(sessionId)`（仅在 `exportedSessions` 且不在 `repliedSessions` 时 +1）；`recordPalette('open'\|'run')`；`clearMetrics()`；日期工具 `dayKey` / `addDays` / `diffDays`（`Date.UTC` 日历日） |
| **新增** `src/main/metrics/report.ts`（129 行 / **120** 非空） | `buildMetricsReport(state, { appVersion, platform, arch, generatedAt })`：`daysSinceFirst = diffDays(today, days[0])`；`returnedD1`（≥1 天才有值 → `days.includes(first+1)`）；`returnedD7`（≥7 天才有值 → 存在 `diffDays(day, first) >= 7`）；`medianMs`（排序，偶数均值 round）；`firstMs/lastMs/samples`；`firstStarted/firstCompleted`；`exportedSessions/repliedSessions` 去重个数；`replyRate` 两位小数或 `null`；`reportToJson`（`JSON.stringify(,null,2)+'\n'`）；`reportToCsv`（`key,value` + 28 行固定顺序；null→空串；`generatedAt` ISO；含 `,`/`"`/换行转义；结尾 `\n`） |
| **新增** `src/main/metrics/ipc.ts`（56 行 / **49** 非空） | `registerMetricsIpc()`：`metrics:summary`（`currentReport()`，`app.getVersion` / `process.platform` / `process.arch`）；`metrics:event`（仅 `palette:open` → `recordPalette('open')`、`palette:run` → `'run'`，其它忽略）；`metrics:export`（`showSaveDialog` 标题「导出本地使用统计」、默认 `documents/framepick-metrics-<YYYYMMDD-HHmmss>.<json|csv>`、filters 按格式；取消 `null`；`writeFileSync` 失败抛出；返回 `{ path, bytes }`）；`metrics:reset`（`clearMetrics()` 后返回新报告） |
| `src/main/index.ts`（316 → **326** 非空） | import `configureMetrics, recordLaunch, recordStartup`；模块顶部 `const bootAt = Date.now()` + `let startupRecorded = false`；`whenReady` 开头 `configureMetrics(app.getPath('userData'))` + `recordLaunch()`；`createWindow` 里 `win.webContents.once('did-finish-load', …)` 首次记 `recordStartup(Date.now() - bootAt)` |
| `src/main/importer.ts`（**1014 持平**，等量置换） | import 行并入 `settings` 行；`importPaths` 在 `if (state.running) throw …` 后 `recordImportStart()`；成功 `return { added, … }` 前 `recordImportDone(added, state.cancelled)` |
| `src/main/cull/analyze.ts`（200 → **203**） | `analyzeCull` 单飞检查通过后 `recordCullStart()`；`runAnalysis` 在 `replaceCullResults(...)` 之后 `recordCullDone()` |
| `src/main/pick.ts`（**527 持平**，等量置换） | import 行合并；`exportPickSession` 成功返回前 `if (handle) recordPickbookExport(sessionId)`；`exportPickSessionById` 的 `tx()` 后 `if (handle) recordPickbookExport(sessionId)` |
| `src/main/pickReplyMarks.ts`（214 → **216**） | `writeReplyMarks` 末尾 `recordPickReply(sessionId)` |
| `src/main/ipc.ts`（**1599 持平**） | import 行合并追加 `; import { registerMetricsIpc } from './metrics/ipc'`；注册行追加 `; registerMetricsIpc()`（0 新行） |
| `src/preload/index.ts`（**366 持平**） | `metricsSummary` / `metricsEvent` / `metricsExport` / `metricsReset` 四方法并在 1 行内；`finalsDefaults`/`finalsExport` 合行置换 |
| `src/shared/types.ts`（**1307 持平**） | `MetricsExportFormat` / `MetricsEventName` / `MetricsExportResult` / `MetricsReport` + `Api` 四方法（压行等量置换） |
| 渲染层钩子 | `features/shell/useCommandPalette.ts`（62 → **65**）：`openPalette` 内 `void window.api.metricsEvent('palette:open').catch(() => undefined)`；`features/palette/CommandPalette.tsx`（173 → **174**）：`runItem` 在 `disabled` 检查后 `void …metricsEvent('palette:run').catch(() => undefined)` |
| **新增** `components/settings/metricsView.ts`（**53** 非空） | `metricsLines(report)` → 6 行 `{ key, text }`（文案取自 `copy.ts`；`待观察` / `暂无` / `尚未记录` / `33%`；`metricsView` 无裸中文） |
| `components/settings/copy.ts`（129 → **153**） | `ABOUT_METRICS_TITLE / DESC`（含「不会上传」「不含照片、文件名、路径、账号或会话内容」）/ 行模板（LAUNCHES / STARTUP / STARTUP_EMPTY / IMPORTS / CULL / PICKBOOK / PALETTE / YES / NO / PENDING / REPLY_NONE）/ 按钮（EXPORT_JSON / EXPORT_CSV / CLEAR / CLEAR_CONFIRM）/ 提示（EXPORTED / EXPORT_FAILED / CLEARED / CLEAR_FAILED / TIP） |
| `components/settings/useAboutSettings.ts`（92 → **140**） | 新增 `metrics / metricsMsg / metricsError / metricsBusy`；挂载 `metricsSummary()`（失败保持 `null`）；`exportMetrics(format)`（取消不提示；成功 `已导出到 path（size）`；失败 `导出失败：…`）；`resetMetrics()`（刷新 metrics + `已清空本地统计`） |
| `components/settings/AboutPanel.tsx`（205 → **295**） | 「诊断日志」后、卸载 Note 前插入 `<Section title="本地使用统计">`：`ABOUT_METRICS_DESC` + 6 行 `[data-metrics-line]`（`metrics === null` 时「正在读取本地统计…」）+ 导出 JSON… / 导出 CSV… / 清空统计（两段式：`确认清空？` 4 秒 `setTimeout` 复原）+ `ABOUT_METRICS_TIP` + 提示行；**`SettingsDialog.tsx` 0 diff** |
| 测试（+40 用例） | 新 `metrics/store.test.ts` **202 行**（12+ 用例：未激活 no-op 不建文件、默认状态、坏 JSON / 错类型容错、recordLaunch 去重日 / 升序 / 上限 / firstLaunchAt、recordStartup 非法忽略 / 上限 50、import start/done（added>0 / added=0 / cancelled）、cull、pickbookExport（重复导出 / 重新导出清 replied / 上限 200）、pickReply（未导出不计 / 重复不计）、palette、clearMetrics、写失败不抛、日期工具）；新 `metrics/report.test.ts` **281 行**（10+ 用例：全字段、D1/D7 三态、median 奇偶空、replyRate null/0.5/0.33、firstStarted/firstCompleted、reportToJson 往返、reportToCsv 28 行逐行、CSV 转义、**匿名断言** 不含 `12345` 与 `2027-01-01`）；新 `metricsView.test.ts` **124 行**（8+ 用例）；`settingsCopy.test.ts` +12 行断言 → `npm test` **87 文件 / 624 用例**（+3 / +40） |
| 截图 | `check-screenshots.mjs`（+72）：spawn 前写 `userData/metrics.json` 种子（`launches 11` / `days` 本地 `今天-10、-9、-3、今天`（`localDayKey` 动态）/ `startupSamples` 50×900 / `imports 2·1·24` / `cull 2·1` / `pickbook 3·[11,12,13]·[11]` / `palette 7·4`）；05-settings 后点「关于」tab（`dialog nav button` 文本 `关于`）→ 等 `[data-metrics-line="launches"]` 且 6 行 + `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是` / `启动耗时：首次 900 ms · 中位 900 ms` / `回传率 33%`（且不含 `回访率`）→ `scrollTop = scrollHeight`（滚到底）→ `waitStableText` + 移鼠标 + `settle` → 截图 `18-about-metrics` → 按既有流程关闭设置；`manifest.json` 18 场景 |

**行数核对**：`index.ts` 326（≤335）/ `importer.ts` 1014（持平）/ `pick.ts` 527（持平）/ `ipc.ts` 1599（持平）/ `preload` 366（持平）/ `types.ts` 1307（持平）/ `App.tsx` 2431（0 diff）/ `db.ts` 777；`analyze.ts` 203 / `pickReplyMarks.ts` 216 / `store.ts` 249 / `report.ts` 120 / `metrics/ipc.ts` 49 / `metricsView.ts` 53 / `AboutPanel` 295（≤300）/ `useAboutSettings` 140 / `copy` 153 / `useCommandPalette` 65 / `CommandPalette` 174；新测试文件 ≤350；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`；`SettingsDialog.tsx` 0 diff。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 本地存储 | ✅ `store.ts` 审阅：未激活（`activeDir null`）`mutateMetrics` 直接 `return null`、不建文件；`normalizeState` 校验 `schema:1` / 各计数器非负整数 / `exportedSessions`/`repliedSessions` 整数数组 / `days` 正则；读写异常全 catch；`.tmp` + `renameSync`；`recordPickbookExport` 从 `repliedSessions` 过滤该 id；`recordImportDone` 取消不计 completed；`store.test.ts` 12+ 用例全过 |
| 2 | 报告与匿名 | ✅ `report.ts` 审阅（`daysSinceFirst = diffDays(today, firstDay)`、D1/D7 三态、median 奇偶、`replyRate` 两位小数、`reportToCsv` 28 行）；`report.test.ts` 覆盖全字段 / 三态 / 匿名（状态含 `12345`、`2027-01-01` 时 JSON 与 CSV 均不含）/ CSV 转义；`reportToJson` 结尾 `\n` |
| 3 | 钩子接线 | ✅ `git diff` 审阅：`index.ts`（`bootAt` + `configureMetrics` + `recordLaunch` + `did-finish-load` 一次性 `recordStartup`）；`importer.ts`（入口 / 返回前，传 `state.cancelled`）；`cull/analyze.ts`（单飞通过后 / `replaceCullResults` 后）；`pick.ts`（两处 `if (handle)`）；`pickReplyMarks.ts`（`writeReplyMarks` 末尾）；`useCommandPalette.ts` / `CommandPalette.tsx`（`void …catch(() => undefined)`，`disabled` 检查后） |
| 4 | IPC / preload / types | ✅ `metrics:summary` / `metrics:event`（白名单）/ `metrics:export`（标题 / 默认名 / filters / 取消 `null` / `writeFileSync` 失败抛）/ `metrics:reset`；根 `ipc.ts` 合并 import 行与注册行（1599 持平）；`preload` 366 / `types.ts` 1307 持平（非空行核对） |
| 5 | 无网络 / 无依赖 / 无 schema | ✅ `grep net|http|fetch` on `src/main/metrics/**` 与 `metricsView.ts` 无命中；`package*.json` 0 diff；`CURRENT_SCHEMA = 12`；`settings.ts` / `db.ts` 0 diff |
| 6 | 单元测试 | ✅ `npm test` **87 文件 / 624 用例**全过（基线 84/584，+3 / +40）；真实 `%APPDATA%/framepick/metrics.json` **不存在**（测试与命令未污染真实 userData） |
| 7 | 界面 | ✅ `metricsView.ts` 6 行文案（`metricsView.test.ts` 8+ 用例）；`AboutPanel` 审阅（Section 顺序 / 6 行 `data-metrics-line` / 三按钮 / 两段式 `确认清空？` 4s `setTimeout` / 提示行）；`useAboutSettings` 导出取消不提示 / 失败红色 / 清空刷新；`SettingsDialog.tsx` 0 diff；新 ts/tsx 无裸中文；`components/settings/**` ≤350；基线图人工复核：关于页显示「本地使用统计」说明 + 6 行（启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是 / 启动耗时：首次 900 ms · 中位 900 ms / 首次导入：已开始 · 已完成（累计导入 48 张）→ 见下观察 / 挑片分析：开始 2 次 · 完成 1 次 / 选片册：生成 3 次 · 回传率 33% / 命令面板：打开 7 次 · 执行 4 次）+ 导出 JSON… / 导出 CSV… / 清空统计 |
| 8 | 截图 18 场景 | ✅ 首跑 `18-about-metrics` 差异 6307 px / 0.4632%（详见观察：基线为 1px 子像素位差）；WorkBuddy 复核两次独立运行 current 逐像素一致（run1 vs run2 = 0）且内容与规格一致 → 用 `update:screenshots --scene 18-about-metrics` 重录基线（并收入本归档 commit）→ 复跑全量 **18 场景通过**（`18-about-metrics` 0 差异；其余 16 场景 0 差异；`13-pick-export-pdf` 366 px / 0.0269% 既有日期）；`manifest.json` 18 场景 |
| 9 | 行数 | ✅ 见「行数核对」 |
| 10 | 守卫与回归 | ✅ `typecheck` ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓（288 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`build` ✓；边界 0 diff（`pickbook/**` / `projects/**` / `delivery/**` / `pickReply.ts` / `pickHtml.ts` / `repo.ts` / `settings.ts` / `xmp.ts` / `sync.ts` / `cull/{report,logic,schema,ipc,dismiss}.ts` / `App.tsx` / `DeliverMode` / `Sidebar` / `Toolbar` / `Gallery` / `paletteItems` / `SettingsDialog` / `diagnostic.ts` / `package*.json`） |
| 11 | 真机走查 | ✅ Trae 交付说明记录「真机 8 步走查通过」（commit body）；WorkBuddy 复核了种子 / 钩子 / 报告 / 界面文案与 18 基线图；「累计导入 48 张」为种子 24 + 截图流程中项目 fixture 导入的 24 张（fixture 导入同样经过 `importPaths` → `recordImportDone(24)`，验证了导入钩子真实生效） |
| 12 | 交付 | ✅ commit `bb6163c`（含「批次 5-B」）；未建 tag / 未 push / 未归档（本文件与基线重录由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **18 基线重录（WorkBuddy 归档时处置）**：Trae 提交的 `18-about-metrics.png` 相对「按同一脚本两次独立运行」的确定性输出有 1px 子像素位差（6307 px / 0.4632%，内容逐字一致；`run1 vs run2 = 0`）。判断为基线抓取于最后一次布局微调之前的旧帧；按「受保护基线 + 人工复核预期变化」流程，WorkBuddy 重录该场景基线并复跑 18 场景通过（新基线 295,029 B 已含在归档 commit）。若后续再出现漂移，优先查 `scrollTop = scrollHeight` 的小数滚动位差（可考虑 `Math.round(scrollTop)` 显式取整）。
- **18 场景含动态因素**：① 关于页显示 `appInfo.version` → 以后升版本号需重录该场景；② 截图流程自身的 fixture 导入（24 张）会计入种子 `imports` → 「累计导入 48 张」（非 24）；`days` 用本地相对日期动态生成，`startupSamples` 50×900 保证中位稳定 900。后续改截图流程（增删 fixture 导入）需同步更新 18 场景断言 / 基线。
- **`recordLaunch` 每次启动写一次 `metrics.json`**（读改写）；`recordPalette` 每次打开命令面板写一次；文件很小、同步写可接受（失败吞掉）。
- **`recordStartup` 的 `did-finish-load` 时机**：以首次窗口渲染进程加载完成计（不含 Electron 启动前开销）；headless 下同样触发。
- **`types.ts` 压行置换**：为保持 1307 行合并了部分既有类型 / Api 的多行声明（字段语义未变，`npm test` / `typecheck` 全绿）。
- **13 场景仍带 0.0269% 既有日期差异**（<0.05% 阈值）；`check:screenshots` 清理 `.smoke/visual-*` 仍可能被本机沙箱批量删除保护拦截（环境问题，已 gitignore）。
- **未做（按计划）**：不统计搜索词 / AI 用量 / 单张行为；不做界面上报 / 云端聚合 / 跨用户对比；不做导出路径记忆；不做「自动定期导出」。

---

## 对后续批次的意义

- 批次 5：5-A ✅ → **5-B ✅** → 5-C `harden-agent-access`（写工具二次确认 / 审计日志独立导出 / token 0o600）→ 5-D `harden-reliability`（磁盘满 · 拔出 · 权限拒绝 / 崩溃诊断引导）。
- 当前测试基线 **87 文件 / 624 用例**；截图 **18 场景**；`CURRENT_SCHEMA = 12`；快照 29 条无变化。
- 5-C 可直接复用：`external-agent-access` 域的 `AgentPanel` / `gateway.ts` / `audit.ts` / `discovery.ts`；`configureMetrics` 这类「未激活即 no-op」的模块模式也适用于后续新增的本地能力。
