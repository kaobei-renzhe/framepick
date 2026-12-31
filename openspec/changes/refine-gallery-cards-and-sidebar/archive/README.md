# 归档说明 · refine-gallery-cards-and-sidebar（批次 2-B：卡片交互 + 侧栏行样式 + 视觉 CI 尝试与 perf 小修）

**归档日期**：2026-12-31
**施工方**：Trae（commit `e3abbd6 feat(gallery): 批次 2-B 卡片交互与侧栏行样式重构`，9 文件 +147/−57）
**提案方 / 验收方**：WorkBuddy（change 四件套 `4b1be43`；验收含逐文件 diff 审阅、行数与快照核对、全套命令复跑、基线图人工复核、`perf:check` 自动化 shell 实测、GitHub Actions 首次真实触发）
**结果**：**10/11 条通过；AC7（视觉 CI 接入）按预先约定的 cut line 降级**——首次 CI 运行 6 场景全部差异（0.13%–2.31%，渲染环境差非代码回归），不改基线/阈值，已撤回 `visual.yml`，结论「**视觉回归仅本地必跑**」→ 本 change 归档；两份 specs delta 已合入 `workspace-ux` 与 `platform-packaging`（均按实际结论修订）。
**性质**：主图库卡片与侧栏行样式视觉重构（纯 CSS + 少量 TSX 结构）；`perf-check.mjs` 一处 env 小修；零逻辑 / 零数据 / 零主进程改动。

---

## 交付物（commit `e3abbd6` + 验收撤回）

| 文件 | 改动 |
| --- | --- |
| `src/renderer/src/styles.css`（+81 行） | `.card-thumb`：去 `--shadow-1/2`、去 `translateY(-1px)`；默认 `inset 0 0 0 1px var(--border)`；`:hover` `inset 1px var(--accent-border)`；`.selected` / `.selected:hover` `inset 0 0 0 2px var(--accent)`（不叠加）；新增 `.card-thumb .card-image` 裁切容器；`.card-thumb img` `transition: transform var(--motion)` + `:hover img { scale(1.02) }`；`@media (hover: none)`：`.card-actions` 常驻、取消 hover 描边/放大。侧栏：`.side-item` 38 → **34**、`.section-title` 28 → **30**；`.side-item.active` 透明底 + `var(--text)` + `::before` 2px×18px `var(--accent-emphasis)` 竖条；`.active .count` 改 `var(--muted)` |
| `src/renderer/src/components/Gallery.tsx`（22 行改） | 新增 `FOOTER_H = 24`：瀑布流 `h = Math.round(colWidth * ratio) + FOOTER_H` 计入图下信息条；`pickThumbQuality` 的 ratio 用 `box.h - FOOTER_H`；Card：`card-image` 包裹图片与徽章、删除 42% 渐变遮罩与 hover-only 文件名、底部新增 `h-6` 常驻文件名条（`fs-1 text-[var(--muted)] truncate`）；`card-actions` 类挂右下徽章容器。选择/拖拽/右键/双击/键盘/`aria-*` 未动 |
| `src/renderer/src/components/Sidebar.tsx`（34 行改） | 折叠箭头改 `<SidebarChevron open=… />`（12 处）；行内展开按钮热区 `w-3 h-3` → `-mx-1.5 h-6 w-6 grid place-items-center`（24×24）；分组标题整行可点不变 |
| **新增** `src/renderer/src/components/SidebarChevron.tsx` | 13 非空行（14 总行）：`ChevronDown/Right size={8} strokeWidth={2}`；单独成文件以保持 `Sidebar.tsx` 非空行不增（R3） |
| `scripts/perf-check.mjs`（15 行改） | spawn 前从 env 按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（与 check-screenshots 同处理） |
| `.github/workflows/visual.yml`（新增 → **已撤回**） | 首次 CI 尝试：`workflow_dispatch` 独立 workflow（windows-latest：npm ci → Electron 二进制兜底 → build → check:screenshots）；失败后按 cut line `git rm`（见 AC7 记录） |
| `tests/visual/baseline/02-empty-library.png` | 62,634 → 64,043 B（侧栏行样式） |
| `tests/visual/baseline/03-gallery.png` | 463,750 → 446,640 B（卡片去投影/去遮罩 + 图下文件名 + 侧栏） |
| `tests/visual/baseline/05-settings.png` | 278,464 → 279,342 B（弹层背景侧栏变化；设置弹层自身未改） |
| 未变 | `01-welcome.png`、`04-lightbox.png`、`06-pick-delivery.png`、`manifest.json` |

**行数核对**：`Gallery.tsx` 非空 **524**（与快照一致，未增）；`Sidebar.tsx` **1449**（不变）；`SidebarChevron.tsx` 13（新文件 ≤350）；`architecture-baseline.json` 未改（无上调）；`check:architecture` 206 文件全绿（R1 0 环 / R2 无越界 / R3 快照 30 未超 / R4 禁用词 0）。

---

## 验收证据（11 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 卡片规则落地 | ✅ `.card-thumb` 不引用 `--shadow-1/2`、无 `translateY`、无 3.5px 内环/黑边；默认 1px `--border`、hover 1px `--accent-border` + `img scale(1.02)`、selected/selected:hover 2px `--accent` inset 不叠加；全局 `:focus-visible`（2px + offset 2px）仍在 |
| 2 | 文件名与遮罩 | ✅ Gallery 中 42% 渐变遮罩与 hover-only 文件名已删；图下 24px 常驻文件名条（`truncate fs-1 muted`）；`FOOTER_H` 计入 `box.h` 并修正 `pickThumbQuality` 的 ratio；`@media (hover: none)` 规则存在（`.card-actions` 常驻、取消 hover 描边/放大） |
| 3 | 交互零变化 | ✅ `role="option"` / `aria-selected` / `aria-label` / `tabIndex` / `data-gallery-id` / `draggable` / `onDragStart` / `onClick` / `onDoubleClick` / `onContextMenu`（先聚焦）/ Enter·Space / `item.error`·`missing` 呈现均未改；`PortraitWorkspace.tsx` 无 diff |
| 4 | 侧栏行样式 | ✅ `.side-item` 34、`.section-title` 30；`.side-item.active` 透明底 + 文字提亮（`var(--text)`）+ `::before` 2px×18px `var(--accent-emphasis)` 竖条；`.active .count` 为 `var(--muted)`；chevron 视觉 8×8（`SidebarChevron`）、行内展开按钮热区 `h-6 w-6`；侧栏条目 / 排序 / 折叠语义 / aria 未动；IA 未动 |
| 5 | 行数守卫 | ✅ Gallery 524、Sidebar 1449 不增；新文件 SidebarChevron 13 非空；`check:architecture` 全绿（206 文件，快照 30 条未超）；无 `--snapshot` 改动 |
| 6 | 视觉回归 | ✅ `npm run build` + `check:screenshots`（WorkBuddy 复跑）6 场景 **0 差异**；变更基线为 `02-empty-library` / `03-gallery` / `05-settings` 三张，均归因为侧栏/卡片样式（看图确认：卡片无投影 + 图下文件名；侧栏选中左竖条 + 行高 34；05 只是背景侧栏变化）；`01-welcome` / `04-lightbox` / `06-pick-delivery` 未变 |
| 7 | CI 接入 | ⚠️ **首次真实触发失败 → 按 cut line 降级**（见下节）。`build.yml` 无 diff；`visual.yml` 已 `git rm`；结论「视觉回归仅本地必跑」入 `platform-packaging` 规格与本文档 |
| 8 | perf-check 小修 | ✅ `scripts/perf-check.mjs` spawn 前按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`；`ELECTRON_RUN_AS_NODE=1 npm run perf:check` 实测 **exit 0（83.1s）**，输出报告目录正常；普通环境行为不变 |
| 9 | 边界遵守 | ✅ 9 个改动文件全部在允许范围（无 `src/main/**` / `preload` / `shared` / 设置页 / `components/ui` / `PortraitWorkspace` / `Lightbox`）；无新依赖、`package-lock.json` 无 diff；不改任何 token 值 |
| 10 | 全套回归与走查 | ✅ `typecheck` ✓；`npm test` 58 文件 / **339** 用例 ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓；`check:screenshots` ✓ 6 场景 0 差异；`build` ✓。基线图人工复核：03 卡片四态与侧栏、02 侧栏选中态符合口径 |
| 11 | 交付记录 | ✅ 施工 commit `e3abbd6`（消息含「批次 2-B」）；未建 `v*` tag；归档由 WorkBuddy 执行（本文件 + 规格合入 + 撤回 `visual.yml` 的归档 commit） |

---

## AC7 记录：视觉回归 CI 首次尝试（2026-12-31 16:16–16:24）

**前置发现**：`workflow_dispatch` 要求 workflow 文件位于默认分支（`main`）——`visual.yml` 原只在 `feat/pc-local` 时 Actions 页不显示该 workflow。为执行验证，先把本地 `main` 快进到 `e3abbd6`（与 `feat/pc-local` 同点）并 push；随后 `visual` 出现在 Actions，经浏览器（已登录 GitHub 会话）手动触发：

- **Run #1**：`https://github.com/kaobei-renzhe/framepick/actions/runs/52930059788`（job `163870407157`）
  - 触发：2026-12-31 08:17:53Z（16:17 北京时间）· `main @ e3abbd6` · `workflow_dispatch`
  - 步骤：Setup job / Checkout / Setup Node / Install dependencies（1m14s）/ Ensure Electron binary / Build 全部 ✅ → **Visual regression check ❌（2m5s，exit code 1）**
  - 失败输出（`check:screenshots` 报 6 个场景全部超阈值 0.05%）：

    | 场景 | 差异像素 / 总像素 | 占比 |
    | --- | --- | --- |
    | `01-welcome` | 10,029 / 1,361,600 | 0.7366% |
    | `02-empty-library` | 16,461 / 1,361,600 | 1.2089% |
    | `03-gallery` | 21,984 / 1,361,600 | 1.6146% |
    | `04-lightbox` | 1,790 / 1,361,600 | 0.1315% |
    | `05-settings` | 31,421 / 1,361,600 | 2.3077% |
    | `06-pick-delivery` | 13,218 / 1,361,600 | 0.9708% |

- **判定**：同一 commit 本地 `check:screenshots` 复跑 6 场景 **0 差异**；CI 上连与 2-B 改动完全无关的 `01-welcome` / `04-lightbox` / `06-pick-delivery` 也变，且全场景 0.13%–2.31% 的小幅差异 → **CI runner（Windows Server，无真机显示器/不同字体与抗锯齿）渲染环境差，不是代码回归**。
- **处置（按 proposal §3.4 / specs cut line）**：① 不改本地基线、不调阈值、不为 CI 写第二套基线；② 撤回 `.github/workflows/visual.yml`（`git rm`，`build.yml` 未动）；③ 结论「**视觉回归仅本地必跑**」入 `platform-packaging` 规格；④ 失败 run 记录保留在 GitHub Actions 历史（可复查）。
- **后续再评估的前提**（记录，不在本批）：先解决 CI 渲染一致性（字体打包/系统字体对齐、`--force-device-scale-factor`/CDP deviceMetricsOverride、软件渲染 vs GPU、窗口尺寸上限），取得连续 2 次稳定通过证据后再谈接 CI。**未再触发第 2 次**（首次失败已满足「任一次失败即降级」的约定）。

---

## 观察与后续（非阻塞）

- `@media (hover: none)` 里 `.card-select-mark` 选择器在 TSX 中暂无对应 class（残留无害规则，可留给后续卡片选择标记使用；`.card-actions` 已生效）。
- `pickThumbQuality` 的 `shownW = Math.min(box.w, box.h * ratio)` 仍用整盒 `box.h`（含 24px 信息条）；数学上始终被 `box.w` 截断（`box.h*ratio ≥ box.w`），实际结果无偏差；`ratio` 分支已改为 `box.h - FOOTER_H`。
- 05-settings 基线因弹层背景侧栏变化而 +878 B（设置弹层自身无改动）；2-C 若改欢迎页入口，注意 01-welcome 默认态保持 0 差异。
- 人像工作台（`PortraitWorkspace`）卡片例外不变（无环、仅 26px 勾徽标）。
- `main` 已被快进到 `e3abbd6`（为触发 CI）；本归档 commit 之后将再次快进 `main` 到归档点。

## 对后续批次的意义

- 主图库卡片与侧栏视觉定稿（无投影、描边分层、图下文件名、透明选中 + 2px 竖条、34/30 行高、8×8 箭头 + 24×24 热区）；批次 3 的三模式/挑片台 UI 在其上叠加，不改这些规则。
- 视觉回归继续由 `npm run check:screenshots` 本地把守（6 场景、0.05% 阈值、受保护基线）；CI 接入暂缓（观察记录在 `platform-packaging` 规格）。
