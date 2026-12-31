# 施工单 · add-mode-shell-and-command-palette（批次 3-A：三模式外壳 + 命令面板 + 首启三步）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 2 份 specs delta（workspace-ux / viewer-shortcuts）。
> 基线：HEAD = **`a9aa2bc`**（批次 2 已全部归档、工作区干净）。
> 原则：**只做壳层**（三模式 / 命令面板 / 首启三步 / 快捷键）；不改 `src/main/**`、`src/preload/**`、`src/shared/**`；不改业务逻辑、设置、schema、依赖。
> 行数红线：`App.tsx`（快照 2,492）非空行**只许降**；新文件每个 ≤350 非空行；其余快照文件不动。

---

## ⓪ 开工前确认

- [ ] **T1 · 键位冲突检查 + 现状登记**：全仓 grep `keydown` 监听（`useGlobalKeys` / `useShortcuts` / `useLightbox` / 组件内监听），确认：`mod+K` 未被占用（`useShortcuts` 对自定义键有 `ctrl/meta/alt return` 拦截）；`mod+1/2/3` 现状只在 `useGlobalKeys`（图库/人像/交付）；`mod+F` / `mod+,` / F11 / F5 现状。记录 `App.tsx` 非空行（2,492）、`useGlobalKeys.ts`（65）与 `FirstImportHint.tsx` 现状；跑一次 `npm run check:screenshots` 确认 6 场景 0 差异。完成条件：不产生非本批修改；冲突检查结果写入交付说明。

## ① 三模式外壳（features/shell）

- [ ] **T2 · `features/shell/useShellMode.ts`**：`ShellMode = 'library' | 'cull' | 'deliver'`；`parseShellMode(raw)` 纯函数（非法/缺失 → `'library'`）；初始读 `localStorage['lunaris:shell-mode']`，`setMode` 写回。完成条件：可单测；不引入 IPC。
- [ ] **T3 · `features/shell/ModeTabs.tsx`**：顶栏 `<nav aria-label="主导航">` 三段按钮（图库 / 挑片台 / 交付；`aria-current="page"`；`data-mode`；图标 + 文字，纯灰阶样式，激活态与 hover 沿用既有 token）；放在 `titleBar` 的「拾帧」标题右侧；右侧 `⌘K` 命令按钮（按平台显示 `⌘K` / `Ctrl K`，点击打开命令面板——回调由外部传入）与现有 ⚙ 保留。完成条件：点击/键盘可切换；样式不引蓝色。
- [ ] **T4 · `features/shell/CullModePlaceholder.tsx`**（3-A 占位）：空态标题「挑片台」+「把上千张原片挑成值得交付的几百张」+「导入照片后，这里会出现挑片建议」+「回到图库」按钮（`setMode('library')`）；无任何假功能按钮。完成条件：切到挑片台模式可见；可退回图库。
- [ ] **T5 · `features/shell/DeliverMode.tsx` + `PickDelivery` 迁移接线**：
  - 交付模式渲染现有 `PickDelivery`（原 `pickDeliveryOpen` 视图）：把 App 中 `<PickDelivery …/>` 的 JSX 与回调集合（`onBack` / `onOpenImport` / `onViewSession` / `onDeleted` / `onExportFinals` / `onExportDraft` / `onPickNew` / `refreshTick`）抽到 `DeliverMode`，由 App 以最少 props 传入；
  - 无选片单时（`PickDelivery` 现有空态或 `sessions.length === 0`）显示空态「**先在项目里创建选片单**」+ 次级说明（项目功能随批次 4 上线，当前可在图库中选好照片后创建选片单）；
  - 「项目」占位入口（`即将上线` 徽标 / 禁用态说明，不假装可用）；
  - 侧栏「更多 → 选片交付」入口（Sidebar 中 `onPickDelivery` 类回调）改为 `setMode('deliver')`；不再同时存在独立 `pickDeliveryOpen` overlay 与交付模式两份实现（保留 `PickDelivery` 组件本身与其全部能力）。
  - 完成条件：`PickDelivery` 草稿/回传/导出/删除/返回图库全部可用；空态文案正确；侧栏入口跳交付模式。
- [ ] **T6 · App.tsx 模式分支**：新增 `mode` 状态（`useShellMode`）；`titleBar` 中接入 `<ModeTabs>`；渲染分支：`library` 维持现状（`Sidebar` + `Toolbar` + `Gallery` + inspector）；`cull` → `CullModePlaceholder`（无 Sidebar、无 inspector）；`deliver` → `DeliverMode`（无 Sidebar）；`portraitOpen`（人像工作台）保留为图库内子视图。完成条件：三模式切换无残留元素（侧栏/详情面板不在非图库模式出现）。

## ② 命令面板（features/palette）

- [ ] **T7 · `features/palette/paletteItems.ts`**（纯函数）：类型 `PaletteItem { id, group: 'mode' | 'action' | 'photo', title, keywords?, shortcut?, run(ctx), disabled? }`；`buildPaletteItems(ctx)` 按 §3.2 表生成：
  - 模式 3 项：切到图库（⌘1）/ 切到挑片台（⌘2）/ 切到交付（⌘3）
  - 动作 9 项：打开设置（⌘,）/ 导入照片… / 刷新图库 / 切换图库… / 备份图库 / 导出素材清单 / 自动备份设置 / 设备与搭配 / 打开帮助
  - 照片：query 非空时 1 项「在照片中搜索 “<query>”」
  - `filterPaletteItems(items, query)`：标题 / keywords 子串（大小写不敏感），保持分组顺序；空 query → 模式 + 动作全部；无结果 → []。
  - 当 `ctx` 不可用（如无图库时）不生成对应动作（不出现点了没反应的条目）。完成条件：有单测。
- [ ] **T8 · `features/palette/CommandPalette.tsx`**：`role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc（关闭）；输入框自动聚焦（`autoFocus` 或 effect）；条目区 `role="listbox"`、条目 `role="option"` + `aria-selected`（高亮项）；↑↓ 移动（跳过 disabled）、Enter 执行、点击执行、点击外部关闭；分组标签（模式 / 动作 / 照片）；空结果「没有匹配的条目」；底部 kbd 提示；执行后关闭并归还焦点。完成条件：键盘全流程可用；无可访问性反模式（不用 `aria-hidden`/`inert`）。
- [ ] **T9 · 接线 & `mod+K`**：`features/shell/useCommandPalette.ts`（或等价）：`open/close`、`runItem` 分发（`setMode`、`openSettings`、`onImportClick`、`onRefresh`、`openLibrarySwitcher`、`onBackup`、`onExportCsv`、`openAutoBackup`、`openEquipment`、`openHelp`、`onSearch(query)` → `setFilter({ ...filter, query })` + `setMode('library')`）；`useGlobalKeys`：`mod+1/2/3` → `onMode('library'|'cull'|'deliver')`；`mod+K` → `onPalette()`（**INPUT/TEXTAREA 内也响应**：判断提前到 tagName 排除之前；modal 打开时 `enabled=false` 已挡）；移除原 `onView('portrait')` 绑定。完成条件：⌘K 在输入框内也弹出；设置/灯箱打开时按 ⌘K 无反应。

## ③ 首启三步（features/onboarding）

- [ ] **T10 · `features/onboarding/useOnboarding.ts`**：localStorage `lunaris:onboarding:v1` → `{ steps: [boolean, boolean, boolean], done: boolean }`（可读/写/容错）；`parseOnboarding(raw)` 纯函数；状态信号：① `library !== null`；② 首次导入完成（`useImport` 的导入完成 / `ImportProgress` 终态且 `added > 0`）；③ 用户首次给照片设 ≥1 星（rating 变更路径，旗标不算）；三步全完自动 `done=true`；`dismiss()` → `done=true`；**无任何自动消失的 setTimeout**。完成条件：可单测（步骤推导/合并逻辑）；localStorage 键与格式写入交付说明。
- [ ] **T11 · `features/onboarding/OnboardingSteps.tsx`** + 替代 `FirstImportHint`：三步条（「① 建库 → ② 拖入照片 → ③ 打第一颗星」+ 每步一句说明 + 当前步高亮 + 已完成 ✓ + × 关闭）；显示条件 `!done`（欢迎页/图库模式；modal 打开时不显示或压在其下）；`prefers-reduced-motion` 下无过渡；纯灰阶。移除 App 中 `FirstImportHint` 渲染（文件可删；如删除需确保无引用与 noUnused 编译通过）。完成条件：首次建库→导入→打星全流程三步依次点亮并自动消失；主动 × 关闭后不再出现。

## ④ 快捷键 / 帮助 / 截图 / 回归

- [ ] **T12 · `HelpDialog` 快捷键说明**：同步 `mod+1/2/3` = 三模式、`mod+K` = 命令面板、人像工作台无全局键；`npm run check:ui-guards` 通过（「帮助快捷键文案与实现一致」）。完成条件：真机按 `?`（或帮助入口）查看一致。
- [ ] **T13 · 截图基线：现有 6 张 + 新增 4 张**：
  - `scripts/check-screenshots.mjs` 增加场景：`07-command-palette`（在 gallery 状态触发 `Ctrl+K` 后截图）、`08-onboarding-steps`（清除 `lunaris:onboarding:v1` + 空库/欢迎页态）、`09-cull-placeholder`（切挑片台）、`10-deliver-empty`（切交付、无会话）；各场景的操作步骤写进脚本（与既有场景同风格、确定性措施一致）；
  - `npm run build` → `check:screenshots`：现有 01–06 因顶栏模式切换预期变化 → 逐张复核 diff 归因（只允许顶栏/引导条差异）→ `npm run update:screenshots`；生成 4 张新基线 PNG + 更新 `manifest.json`；
  - 复跑 `check:screenshots` 10 场景 0 差异；若 01–06 出现与顶栏无关的差异：先还原误改不得更新。
  - 完成条件：差异归因与基线清单写入交付说明。
- [ ] **T14 · 测试**：新增单测：`paletteItems`（过滤大小写/关键词/分组顺序/无 query 分支）、`parseShellMode`（合法/非法/缺失）、onboarding 步骤推导（各种持久化组合）；`npm test` 全过，用例数 ≥59 文件 / ≥349 且增加；不删不跳过既有断言。完成条件：结果写入交付说明。
- [ ] **T15 · 行数与守卫**：`App.tsx` 非空行 ≤2,492（列前后对比）；新 `features/**` 每文件 ≤350 非空；若 App.tsx 下降 → `node scripts/check-architecture.mjs --snapshot` 下调（核对无上调）；`npm run check:architecture` 全绿（R1–R4）。完成条件：数字与快照 diff 写入交付说明。
- [ ] **T16 · 全套回归 · 真机走查 · 交付**：`npm run typecheck`、`npm test`、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run check:screenshots`（10 场景 0 差异）、`npm run build` 全过。真机走查：三模式切换 + 持久化；⌘K 面板键盘全流程（含输入框内触发、搜照片跳转、执行设置/导入/帮助等）；首启三步（清 localStorage 后：建库→拖入→打星→自动完成；另一轮回：建库后点 × 不再出现）；交付模式（空态、有会话的草稿/回传/导出/删除、侧栏「选片交付」入口跳交付模式）；人像工作台从侧栏进入正常；图库模式零回归（选片/灯箱/搜索）。交付说明列出：commit hash、改动文件、App.tsx 非空行前后、快照 diff、冲突检查与基线归因、新场景说明、走查记录；一个 change 一个 commit（消息注明「批次 3-A」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `src/main/**`、`src/preload/**`、`src/shared/**`（零 IPC）；不改设置键 / schema / 依赖 / `package-lock.json`；不改 `theme-token` 值；不引蓝色/暖米黄。
- 不做挑片分析 / 挑片台功能 / 报告卡（3-C）；不做 worker 池（3-B）；不做项目 / PDF / 成片回填（批次 4）；不假装「项目」可用。
- 不改 `SettingsDialog` / `components/settings/**` / `components/ui/**`（只用不改）；不改 `TitleBar.tsx` / `Toolbar.tsx`（模式段放在 App 的 `titleBar` JSX 中，一行接入）；不改灯箱 / Gallery / Sidebar 的既有行为（侧栏「选片交付」入口的回调目标可改为切模式）。
- 不删除既有功能入口与能力（`PickDelivery` 全部能力保留；人像工作台保留侧栏入口）。
- 不新增 npm 依赖、不引命令面板库、不加动画库；新动效仅 L1（opacity/transform，120–180ms，尊重 `prefers-reduced-motion`）。
- 快照文件（`App.tsx` 等）非空行只许降不许涨；新文件 ≤350 非空行。
- 不删 / 改既有测试断言（只允许新增）；不建 `v*` tag、不 push、不归档。
