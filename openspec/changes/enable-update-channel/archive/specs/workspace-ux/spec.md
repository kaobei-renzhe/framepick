# Delta 规格 · workspace-ux（enable-update-channel）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 5-A）。标题栏右侧新增「发现新版本」胶囊（`features/update/UpdatePill.tsx`，挂在 `TitleBarWithModes` 内）；`App.tsx` 0 diff；开发 / 关闭更新时不渲染 → **17 场景 0 差异**。

---

## ADDED Requirements

### Requirement: 标题栏「发现新版本」胶囊（`features/update/UpdatePill.tsx`）

- 位置：`features/shell/TitleBarWithModes.tsx` 右侧集群（原 `CommandPaletteButton` 所在的 `pointer-events-auto` + `no-drag` 容器）改为 `flex items-center gap-2`，`<UpdatePill />` 在 `<CommandPaletteButton />` 左侧；mac / Windows 的偏移值不变；不遮挡菜单、模式段、⌘K 按钮与窗口拖拽区；
- 数据：挂载时 `window.api.updateEnabled()`（`enabled`）与 `window.api.updateStatus()`（初始状态），并订阅 `window.api.onUpdateStatus`（卸载退订）；`enabled !== true` 时**不渲染任何 DOM**（`return null`）；
- 渲染表（`enabled === true`）：
  | `status.state` | 呈现 | 属性 |
  | --- | --- | --- |
  | `available` | 文本胶囊：`发现新版本 v{version}，正在下载…`（缺 version：`发现新版本，正在下载…`） | `data-update-pill="available"`、`role="status"`、`aria-live="polite"`、非交互 |
  | `downloading` | 文本胶囊：`正在下载新版本 {percent}%` | `data-update-pill="downloading"`、`role="status"`、`aria-live="polite"`、非交互 |
  | `downloaded` | **按钮**：`新版本 v{version} 已就绪 · 重启安装`（缺 version：`新版本已就绪 · 重启安装`）；点击 `window.api.updateInstall()` | `data-update-pill="downloaded"`、`type="button"`、`title="重启并安装新版本"` |
  | 其它（`idle` / `disabled` / `checking` / `latest` / `error`） | `null` | — |
- 外观：纯灰阶 token（`border-[var(--border)]`、`bg-[var(--panel-2)]`、`text-[var(--muted)]` / `text-[var(--text)]`、`fs-1`、胶囊圆角、高度约 24–26px）；不新增动效（L1 之内）；不遮挡、不挤动既有控件；
- 文案全部在 `features/update/copy.ts` 的 `UPDATE_COPY`（`available(version?)` / `downloading(percent)` / `downloaded(version?)` / `restartHint`）；新 tsx 无裸中文字面量；`UpdatePill.tsx` / `copy.ts` 各 ≤350 非空；`TitleBarWithModes.tsx` ≤70 非空；**`App.tsx`（2431）0 diff**；
- 既有「关于页 → 版本与更新」的检查更新 / 重启安装 / 状态说明 SHALL 保持不变（`AboutPanel.tsx` / `useAboutSettings.ts` 0 diff）。

#### Scenario: 发现新版本 → 下载 → 就绪

- **WHEN** 打包版启动后 10 秒检查发现新版本（`available`），随后进入 `downloading`（percent 42），下载完成进入 `downloaded`（version 0.11.0）
- **THEN** 标题栏右侧依次显示「发现新版本 v0.11.0，正在下载…」→「正在下载新版本 42%」→ 按钮「新版本 v0.11.0 已就绪 · 重启安装」；点击按钮调用 `updateInstall()`
- **WHEN** 开发模式或 `FRAMEPICK_UPDATE_URL=off`（`updateEnabled=false`）
- **THEN** `UpdatePill` 不渲染任何 DOM，标题栏与现状一致
- **WHEN** 状态为 `checking` / `latest` / `error` / `idle` / `disabled`
- **THEN** 不显示胶囊（错误不打扰用户）

### Requirement: 视觉回归不受影响（17 场景 0 差异）

- 开发态 `updateEnabled=false` → 胶囊不渲染 → `tests/visual/baseline/` **17 场景全部 0 差异**（不更新基线、不改 `check-screenshots.mjs` 场景）；若出现差异须排查（不得用 `update:screenshots` 掩盖）。

#### Scenario: 17 场景 0 差异

- **WHEN** `npm run build && npm run check:screenshots`
- **THEN** 17 个场景全部一致（`13-pick-export-pdf` 允许既有日期差异 <0.05% 阈值；其余 0）

### Requirement: 硬约束补充（新增 24）

24. 更新胶囊与默认更新源 UI 约束：`UpdatePill` 只读既有 `updateEnabled / updateStatus / onUpdateStatus / updateInstall`（**不新增 IPC**、不显示更新 URL / token）；`updateEnabled=false` 不渲染；三态 `data-update-pill` 与 `role="status"` / `aria-live="polite"`（非交互态）/ 按钮（`downloaded`）按上表；新代码进 `features/update/`（每文件 ≤350 非空）、文案全部 `UPDATE_COPY`（新 tsx 无裸中文字面量）、纯灰阶、无新动效；`TitleBarWithModes.tsx` ≤70；`App.tsx`（2431）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；`AboutPanel` / `useAboutSettings` 0 diff；17 场景 0 差异。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `features/update/UpdatePill.tsx` + `copy.ts`：三态文案 / `data-update-pill` / `role="status"` + `aria-live="polite"` / `downloaded` 按钮调 `updateInstall` / `updateEnabled=false` 返回 `null` / 其它状态 `null`；纯灰阶；新 tsx 无裸中文字面量。
- [ ] `TitleBarWithModes.tsx` 右侧收容（不遮挡菜单 / 模式段 / ⌘K / 拖拽）；`App.tsx` 2431 0 diff；`AboutPanel` / `useAboutSettings` 0 diff。
- [ ] `check:screenshots` 17 场景 0 差异（未改基线、未改场景）；`typecheck` / `test` / 守卫 / `build` 全绿。
