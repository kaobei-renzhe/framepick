# 施工单 · refine-gallery-cards-and-sidebar（批次 2-B：卡片交互 + 侧栏行样式 + 视觉 CI 与 perf 小修）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界与 §③ 目标口径）与两份 specs delta。
> 基线：HEAD = **2-A 归档后的 commit**（开工前确认 2-A `add-ui-kit-and-settings-panels` 已归档、工作区干净）。
> 原则：**只改视觉（CSS + 少量 TSX 结构）与验证脚本**；不改选择/拖拽/键盘/数据逻辑，不改设置页（2-A 产物）与 `PortraitWorkspace`。
> 行数红线：`Gallery.tsx`（快照 524）与 `Sidebar.tsx`（快照 1449）非空行**只许降不许涨**；新文件（非测试）≤350 非空行。

---

## ⓪ 开工确认

- [ ] **T1 · 基线确认**：`git log --oneline -1` 确认 2-A 已归档、`git status` 干净；跑一次 `npm run check:screenshots` 确认 6 场景 0 差异（当前基线）；记录当前 `Gallery.tsx` / `Sidebar.tsx` 非空行数。

## ① 卡片交互（Gallery）

- [ ] **T2 · `.card-thumb` 样式**（`styles.css`）：去掉 `box-shadow: var(--shadow-1)` 与 `:hover` 的 `translateY(-1px)` / `--shadow-2`；默认 `box-shadow: inset 0 0 0 1px var(--border)`（或 `border` 等价 1px 细描边，注意不改变盒尺寸）；`:hover` 描边 1px `var(--accent-border)`（`box-shadow: inset 0 0 0 1px var(--accent-border)`）；`.selected` 用 `inset 0 0 0 2px var(--accent)`（无黑边、无投影）；`.selected:hover` 维持 2px 选中描边（不叠加 1px hover 描边）；保留 `--r-3` 圆角、`--card` 底、`overflow: hidden`。完成条件：四态（默认/悬停/选中/选中+悬停）层次清晰且无投影。
- [ ] **T3 · 图片放大**：`.card-thumb img` 增加 `transition: transform var(--motion)`；`.card-thumb:hover img { transform: scale(1.02) }`；`object-fit: contain` 不变。完成条件：悬停放大 2% 且被卡片裁切，不引起布局位移。
- [ ] **T4 · 文件名与信息条（Gallery.tsx Card）**：移除 `h-[42%]` 渐变遮罩 div 与 hover-only 叠图文件名；实现**图下文件名信息条**：常驻（不依赖 hover）、单行 truncate、`fs-1`/`fs-2`、`var(--muted)`；瀑布流布局把信息条高度计入卡片盒高（`box.h` 中含信息条，图片区为剩余高度；检查 `Card` 的 `height: box.h` 与布局函数如何生成 `box.h`）；保留 `item.error` / `item.missing` / hover 操作层（如已有）与所有徽章。**fallback**：若信息条无法稳定融入瀑布流高度（说明原因），改用底部**局部半透明 chip**（小圆角底、非整图渐变）常驻显示文件名——二选一，不得保留 42% 整图渐变遮罩或 hover-only 文件名。完成条件：截图与真机（深浅两主题）下文件名常驻可读；`aria-label` 仍含文件名。
- [ ] **T5 · 触屏可见性**：`styles.css` 增加 `@media (hover: none)` 规则：卡片操作层/选择标记（若有 hover-only 元素）常驻可见；确保选中态 `.selected` 不依赖 hover、徽章与文件名不依赖 hover。完成条件：DevTools 模拟 `hover: none` 时无「必须悬停才出现」的关键信息。
- [ ] **T6 · 行为回归自检**：逐项确认以下未改：单击选中/多选（Ctrl/Cmd、Shift 范围）、拖拽、右键菜单（先聚焦卡片）、双击打开灯箱、Enter/Space 打开、方向键导航、`aria-selected`、`aria-label`、`data-gallery-id`、`role="option"`、`tabIndex={0}`、`item.error` 文案（「无法读取」）与 `missing` 置灰、评分徽章 title。完成条件：无相关 JSX 逻辑变化（diff 仅样式/结构）。

## ② 侧栏行样式（Sidebar）

- [ ] **T7 · 行高与分组**：`.side-item` 高度 38 → 34（padding / gap / 圆角 / 字号保持）；`.section-title` 高度 28 → 30。完成条件：侧栏整体行距收紧且不重叠、不截断；文本不换行溢出。
- [ ] **T8 · 选中态**：`.side-item.active` 改为 `background: transparent`（去掉 `accent-soft` 填充）+ `color: var(--text)`（粗体保留）+ `::before` 竖条（`position: absolute; left: 0; width: 2px; height: 16–20px; border-radius: 1px; background: var(--accent-emphasis)`，垂直居中）；`.side-item.active .count { color: var(--muted) }`（保证可读，可叠 opacity）；未选中 `:hover` 保留 `panel-2` 底；拖放提示类的 `ring` / `shadow-inset`（`zone === 'into' / 'before' / 'after'`）样式保留。完成条件：深/浅两主题下选中行文字提亮 + 细竖条清晰，无整块底；拖放提示仍可见。
- [ ] **T9 · 折叠箭头 8×8 / 热区 24×24**（`Sidebar.tsx`）：侧栏折叠触发处的 lucide chevron（现 `size={14}`）改视觉 8×8（`size={8}` 或 className 控制，stroke 保持清晰），包裹/扩展到 24×24 点击热区（`h-6 w-6 grid place-items-center` 仅放在按钮上，不挤行高 34）；覆盖：分组标题折叠、工具组、目录折叠、标签区折叠、分类折叠等侧栏内折叠点；非折叠用途的 chevron（如「展开全部 N 个」里的 `size={12}`）可保持原样。**注意非空行不增**（必要时把相同 chevron 抽成局部小组件/常量复用；若新增 `SidebarChevron.tsx` 新文件 ≤350）。完成条件：箭头视觉 8×8、点击热区 ≥24×24、折叠开合行为不变、`aria` 属性不变。
- [ ] **T10 · 不动清单核对**：确认未改侧栏条目、排序、分组结构、拖放逻辑、顶层三区/三模式、文字内容；未改 `PortraitWorkspace.tsx`。完成条件：`git diff` 核对。

## ③ 行数、截图、CI 与 perf

- [ ] **T11 · 行数与架构守卫**：确认 `Gallery.tsx` 非空行 ≤ 改动前（524）、`Sidebar.tsx` ≤ 改动前（1449）；若下降则 `node scripts/check-architecture.mjs --snapshot` 下调（核对 diff 无上调）；`npm run check:architecture` 全绿；`npm run check:ui-guards` 全绿。完成条件：输出写入交付说明。
- [ ] **T12 · 截图基线**：`npm run build` → `npm run check:screenshots`：记录每场景差异；逐张看 `.cache/screenshot-diff/*.diff.png` 确认差异来源仅为卡片/侧栏；`01-welcome` 必须 0 差异；`npm run update:screenshots`；`git status` 仅列应有的基线文件（如 `manifest.json` 变化须说明原因）；复跑 `npm run check:screenshots` 6 场景 0 差异。若出现与卡片/侧栏无关的场景变化：先还原误改，不得更新基线。完成条件：每张基线变化的归因写入交付说明。
- [ ] **T13 · `scripts/perf-check.mjs` 小修**：在 spawn Electron 之前，从传入 env 按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（参考 `scripts/check-screenshots.mjs` 的处理，保持代码风格一致）；不改其他逻辑。完成条件：`ELECTRON_RUN_AS_NODE=1 npm run perf:check` 可正常启动并完成（交付说明记录耗时/结果；exit 0）。
- [ ] **T14 · 新增 `.github/workflows/visual.yml`**：独立 workflow，`name: visual`，`on: workflow_dispatch`，`permissions: contents: read`；`runs-on: windows-latest`；步骤：checkout@v5 → setup-node@v5（node 22, cache npm）→ `npm ci` → 若 `node_modules/electron/dist` 缺失则 `node node_modules/electron/install.js`（`shell: bash`）→ `npm run build` → `npm run check:screenshots`。**不修改 `.github/workflows/build.yml`**。完成条件：YAML 语法正确（交付说明给出文件内容）；由 WorkBuddy/主人经 GitHub API 手动触发 2 次验证（见 T16）。
- [ ] **T15 · 全套回归**：`npm run typecheck`、`npm test`、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run check:screenshots`、`npm run build` 全过；现有 55 文件 / 325 用例不删不跳过。完成条件：结果写入交付说明。
- [ ] **T16 · 真机走查与交付**：真机走查（深/浅两主题）：卡片默认（无投影 + 1px 细边）/ 悬停（1px 描边 + 放大 2% + 操作层）/ 选中（2px 描边）/ 选中+悬停（只 2px）/ 键盘 Tab 焦点环（2px 外环 offset）/ 触屏模拟（DevTools `hover: none` 常驻可见）；侧栏选中/悬停/折叠箭头/行高。交付说明列出：commit hash、改动文件、行数前后、基线归因、CI 结论（2 次 run 结果，成功记链接/失败按 3.4 降级）、perf 结果、走查记录；一个 change 一个 commit（消息注明「批次 2-B」），不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `src/main/**`、`src/preload/**`、`src/shared/**`；不改 `SettingsDialog.tsx` / `components/settings/**` / `components/ui/**`（2-A 产物）；不改 `PortraitWorkspace.tsx`、`Lightbox.tsx`、`Toolbar.tsx`、inspector 系列。
- 不改任何 `theme-token` 值（`--shadow-1/2` 变量保留，只是 `.card-thumb` 不再使用）；不改 `--bg` / `--panel` / accent / `--star` / `--warn` / `--focus-ring`。
- 不改选择逻辑 / 持久化 / 拖拽 / 右键 / 双击 / 键盘 / 数据源；不加依赖、不改 `package-lock.json`；不加动画库。
- 不改 `build.yml`；不把 `visual.yml` 接入发布流水线阻断发版。
- 不建 `v*` tag、不 push、不归档。
