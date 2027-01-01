# Delta 规格 · workspace-ux（add-local-metrics）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 5-B）。设置「关于」页新增「本地使用统计」段（6 行摘要 + 导出 JSON… / 导出 CSV… / 清空统计两段式确认）；新增截图场景 `18-about-metrics`（17 → 18 场景）；不改六 tab 结构与既有文案。

---

## ADDED Requirements

### Requirement: 关于页「本地使用统计」段（`components/settings/AboutPanel.tsx` + `useAboutSettings.ts` + `metricsView.ts`）

- 位置：`AboutPanel.tsx` 中「诊断日志」`</Section>` 之后、`<Note>{ABOUT_UNINSTALL_NOTE}</Note>` 之前，新增 `<Section title="本地使用统计">`（`<Card className="space-y-2">`）；`SettingsDialog.tsx`（173 非空）**0 diff**；`AboutPanel` ≤300 非空、`useAboutSettings` ≤160、`copy.ts` ≤160、`metricsView.ts` ≤350；
- 内容：
  1. 说明 `<Note>{ABOUT_METRICS_DESC}</Note>`：数字只保存在这台电脑的 `metrics.json`，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容；
  2. 6 行摘要（`metrics === null` 时显示单行 `正在读取本地统计…`；否则每行 `<div data-metrics-line={key} className="fs-2 text-[var(--text)]">{text}</div>`，顺序固定）：
     - `launches`：`启动 {total} 次 · 使用 {activeDays} 天 · 回访 D1 {是|否|待观察} · D7 {是|否|待观察}`；
     - `startup`：`启动耗时：首次 {firstMs} ms · 中位 {medianMs} ms`（`firstMs === null` → `启动耗时：尚未记录`）；
     - `imports`：`首次导入：{已开始|未开始} · {已完成|未完成}（累计导入 {itemsAdded} 张）`；
     - `cull`：`挑片分析：开始 {started} 次 · 完成 {completed} 次`；
     - `pickbook`：`选片册：生成 {exports} 次 · 回传率 {replyRate === null ? '暂无' : Math.round(replyRate * 100) + '%'}`（0.33 → `33%`）；
     - `palette`：`命令面板：打开 {opened} 次 · 执行 {executed} 次`；
  3. 按钮行：`导出 JSON…`、`导出 CSV…`（`disabled={metricsBusy}`，点击 `exportMetrics('json' | 'csv')`）、`清空统计`（`ghost`；**两段式确认**：首击文案变 `确认清空？` 且 4 秒后自动复原，期间再点才调用 `resetMetrics()`）；
  4. 提示行（同诊断日志样式）：`metricsMsg`（成功 `已导出到 {path}（{size}）` / `已清空本地统计`；失败 `导出失败：{explainError}` 用 `--danger-text`）；
- `useAboutSettings.ts`：新增 `metrics` / `metricsMsg` / `metricsError` / `metricsBusy` 与 `exportMetrics(format)` / `resetMetrics()`；挂载时 `window.api.metricsSummary()`（失败保持 `null`）；导出返回 `null`（用户取消保存）不提示；`resetMetrics` 成功后用返回的新报告刷新 `metrics`；
- 纯函数 `metricsView.ts` 的 `metricsLines(report)` 返回 6 行 `{ key, text }`（文案模板在 `copy.ts`，`metricsView.ts` / 新 tsx 不写裸中文）；`settingsCopy.test.ts` 新增断言（`ABOUT_METRICS_DESC` 含「不会上传」、按钮文案存在）；
- 样式：纯灰阶（沿用 `Card` / `Note` / `Button` / `fs-2` / `--text` / `--danger-text`）；不新增颜色 / 不改布局其它段 / 不改既有文案（`ABOUT_PURPOSE` / `ABOUT_DIAG_DESC` / `ABOUT_UNINSTALL_NOTE` 不动）；L1 动效、`prefers-reduced-motion`；不新增设置项 / 不改六 tab 名称、顺序、图标。

#### Scenario: 关于页展示与导出

- **WHEN** 打开 设置 → 关于，`metricsSummary` 返回 §3.7 种子报告（launches 12 / activeDays 4 / D1 true / D7 true / firstMs 900 / medianMs 900 / imports 2·1·24 / cull 2·1 / pickbook 3·3·1·0.33 / palette 7·4）
- **THEN** 「本地使用统计」段显示 6 行：`启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是`、`启动耗时：首次 900 ms · 中位 900 ms`、`首次导入：已开始 · 已完成（累计导入 24 张）`、`挑片分析：开始 2 次 · 完成 1 次`、`选片册：生成 3 次 · 回传率 33%`、`命令面板：打开 7 次 · 执行 4 次`；三个按钮齐全
- **WHEN** 点「导出 JSON…」并选择保存位置
- **THEN** 调 `metricsExport('json')`；成功提示 `已导出到 <路径>（<大小>）`；取消保存框不提示；失败显示红色 `导出失败：…`
- **WHEN** 先点「清空统计」（变 `确认清空？`）再点一次
- **THEN** 调 `metricsReset()` 并提示 `已清空本地统计`；4 秒内不点第二次则按钮文案自动复原

### Requirement: 视觉回归基线（截图场景 17 → 18）

- `scripts/check-screenshots.mjs`：
  - 启动 Electron 前（`userData` 目录建好后、`spawn` 前）写 `userData/metrics.json` 种子：`{ schema: 1, firstLaunchAt: 1766400000000, launches: 11, days: [今天-10, 今天-9, 今天-3, 今天], startupSamples: [900 × 50], imports: { started: 2, completed: 1, itemsAdded: 24 }, cull: { started: 2, completed: 1 }, pickbook: { exports: 3, exportedSessions: [11,12,13], repliedSessions: [11] }, palette: { opened: 7, executed: 4 } }`（`days` 用脚本本地日期动态生成 `YYYY-MM-DD`；应用启动后 `recordLaunch()` 使 `launches = 12`、`days` 不变，`recordStartup()` 后 `startupSamples` 仍 50 条且中位仍为 900）；
  - 05-settings 截完后（设置弹层仍开着）：点左侧「关于」tab → 等 `[data-metrics-line="launches"]` 出现且正文含 `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是`、`启动耗时：首次 900 ms · 中位 900 ms`、`回传率 33%` → `waitStableText` + 移开鼠标 + `settle` → 截图 **`18-about-metrics`** → 再按既有流程关闭设置继续后续场景；
  - `SCENES` 追加 `18-about-metrics`（description / state 写明种子与断言）；其余 **17 场景 0 差异**（05-settings 仍为默认外观 tab）；`manifest.json` 18 场景。

#### Scenario: 18 场景通过

- **WHEN** `npm run update:screenshots` 并人工复核 `18-about-metrics.png` 后复跑 `npm run check:screenshots`
- **THEN** 18 场景通过（新基线 0 差异；`13-pick-export-pdf` 允许既有日期差异；其余 16 场景 0）；`18-about-metrics.png` 可见「本地使用统计」段：6 行数字与种子一致 + 导出 JSON… / 导出 CSV… / 清空统计三个按钮

### Requirement: 硬约束补充（新增 25）

25. 关于页「本地使用统计」段（批次 5-B）：只读 `metricsSummary` / 调 `metricsExport` / `metricsReset`（**不新增其它 IPC**）；6 行摘要用 `data-metrics-line={key}`、顺序固定、文案按 `metricsView.metricsLines`（待观察 / 暂无 / 尚未记录 / 33%）；说明必须含「不会上传」与「不含照片、文件名、路径、账号或会话内容」；清空统计必须两段式确认（`确认清空？` 4 秒复原）；文案全部进 `components/settings/copy.ts`（新 ts/tsx 无裸中文字面量）；`components/settings/**` 每文件 ≤350 非空；`SettingsDialog.tsx` 0 diff；纯灰阶、L1 动效、`prefers-reduced-motion`；既有文案（`ABOUT_PURPOSE` / `ABOUT_DIAG_DESC` / `ABOUT_UNINSTALL_NOTE`）与六 tab 结构不得改动；截图 18 场景（新增 `18-about-metrics` + 其余 17 场景 0 差异）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `metricsView.ts` + `copy.ts`：`metricsLines` 6 行与 §3.6 一致（含 `待观察` / `暂无` / `尚未记录` / `33%`）；`metricsView.test.ts` ≥8；`settingsCopy.test.ts` +≥2 断言；新 ts/tsx 无裸中文字面量。
- [ ] `AboutPanel.tsx`（≤300）/ `useAboutSettings.ts`（≤160）：本地使用统计 Section、6 行 `data-metrics-line`、三个按钮（导出 JSON… / 导出 CSV… / 清空统计两段式）、提示行、加载态；`SettingsDialog.tsx` 0 diff；六 tab 与既有文案不变；纯灰阶。
- [ ] `check:screenshots` 18 场景通过（新增 `18-about-metrics`、其余 17 场景 0 差异、`13` 既有日期差异）；`manifest.json` 18 场景；基线图人工复核。
- [ ] `typecheck` / `test` / 守卫 / `build` 全绿。
