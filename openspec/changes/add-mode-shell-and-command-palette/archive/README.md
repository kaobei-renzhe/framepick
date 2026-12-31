# 归档说明 · add-mode-shell-and-command-palette（批次 3-A：三模式外壳 + 命令面板 + 首启三步）

**归档日期**：2026-12-31
**施工方**：Trae（commit `14532f3 feat(shell): 三模式外壳 + 命令面板 + 首启三步（批次 3-A）`，31 文件 +1,531/−314）
**提案方 / 验收方**：WorkBuddy（change 四件套 `938b83b`；验收含全套命令复跑、行数/快照核对、新基线图人工复核、keymap 与组件语义抽查）
**结果**：**12/12 条验收全部通过** → 本 change 归档；两份 specs delta 已合入 `workspace-ux` 与 `viewer-shortcuts`。
**性质**：纯前端壳层改版（三模式 / 命令面板 / 首启三步 / 快捷键改绑）；**零主进程 / 零 preload / 零 shared / 零 IPC / 零依赖**。

---

## 交付物（commit `14532f3`）

| 类型 | 文件 / 改动 |
| --- | --- |
| 外壳（新 `features/shell/`） | `useShellMode.ts`（`ShellMode = 'library' \| 'cull' \| 'deliver'`、`parseShellMode`、`localStorage['lunaris:shell-mode']` 持久化 + 测试 19 行）；`ModeTabs.tsx`（`<nav aria-label="主导航">` 三项：图库 / 挑片台 / 交付；`data-mode`、`aria-current="page"`；`CommandPaletteButton` 按平台显示 `⌘K` / `Ctrl K`）；`TitleBarWithModes.tsx`（**`TitleBar.tsx` 未改**：叠层 `pointer-events-none` + `no-drag` 把模式段放左（Win 220px / mac 420px）、命令面板按钮放右（Win right 156px / mac right-3））；`CullModePlaceholder.tsx`（挑片台 3-A 占位：「把上千张原片挑成值得交付的几百张」+「导入照片后，这里会出现挑片建议」+「回到图库」）；`DeliverMode.tsx`（`PickDelivery` 全套 props 抽入）；`useCommandPalette.ts`（open/close/执行分发） |
| 命令面板（新 `features/palette/`） | `paletteItems.ts`（163 非空）：模式 3（切到图库/挑片台/交付）+ 动作 9（打开设置 / 导入照片… / 刷新图库 / 切换图库… / 备份图库 / 导出素材清单 / 自动备份设置 / 设备与搭配 / 打开帮助）+ 照片（query 非空时「在照片中搜索 “…”.」）；`filterPaletteItems` 大小写不敏感；`CommandPalette.tsx`（173 非空）：`role="dialog"` + `aria-modal="true"` + `aria-label="命令面板"` + `useModalFocus`；输入框 `role="combobox"`（自动聚焦）；列表 `role="listbox"` + `role="option"`；↑↓ 跳过禁用项、Enter 执行、Esc 关闭、点击外部关闭；空态与 kbd 提示；`paletteItems.test.ts` 127 行 |
| 首启三步（新 `features/onboarding/`） | `onboardingState.ts`（`ONBOARDING_KEY = 'lunaris:onboarding:v1'`；`parseOnboarding` / `completeOnboardingStep` / `dismissOnboarding` / `activeOnboardingStep` 纯函数）；`useOnboarding.ts`（`libraryReady` → 步 ①；`importAdded`（`importResult.added > 0`）→ 步 ②；`markRated`（rating ≥1 的既有更新路径）→ 步 ③；持久化 localStorage；**无任何 setTimeout/setInterval**（grep 0））；`OnboardingSteps.tsx`（67 非空，`data-onboarding` 条 + `aria-label="关闭引导"` × 按钮）；`onboardingState.test.ts` 76 行 |
| 快捷键（`hooks/useGlobalKeys.ts`，68 非空） | `mod+K`（`key.toLowerCase()==='k'`，**判断提前到 INPUT/TEXTAREA 排除之前**）→ `onPalette()`；`mod+1/2/3` → `onMode('library' \| 'cull' \| 'deliver')`；移除 `GlobalView` / `portrait` 绑定；`mod+F` / `mod+,` / F11 / F5 保留 |
| App 接线（`App.tsx` 2,492 → **2,434** 非空，−58） | `useShellMode`、`useCommandPalette`、`useOnboarding` 接入；`titleBar` 改 `<TitleBarWithModes …/>`；渲染分支：`library` 现状 / `cull` → `CullModePlaceholder` / `deliver` → `DeliverMode`（删去 `pickDeliveryOpen` state 与 `PickDelivery` 直渲，改用 `mode`）；侧栏 `onPickDelivery` → `setMode('deliver')`；`useShortcuts` 传 `pickDeliveryOpen: mode !== 'library'`（非图库模式让位）；`onboardingBar` 在欢迎页与图库主界面（`!done && !modalOpen && mode==='library'`）；删除 `FirstImportHint` 渲染 |
| `PickDelivery.tsx`（快照 607 → **601**） | props 解构合并为一行；空态改「先在项目里创建选片单」+ 说明（项目随批次 4 上线）+ 标题旁「项目 · 即将上线」占位徽标；能力与回调不变 |
| `HelpDialog.tsx`（5 行改） | `mod+1/2/3` 改「图库 / 挑片台 / 交付」、新增 `mod+K`「打开命令面板」、补一句「人像工作台从图库侧栏「人像」进入，不占用全局快捷键」；`check:ui-guards` 通过 |
| 删除 | `components/FirstImportHint.tsx`（52 行）——由 `OnboardingSteps` 取代 |
| 截图（`scripts/check-screenshots.mjs` + 基线） | 场景从 6 → **10**：`01-welcome`（先标 onboarding 已消费，只验证顶栏）、`06-pick-delivery`（定义改为「交付模式（侧栏入口切入）」）、**新增** `07-command-palette`（`Ctrl+K` 打开，高亮第一项）、`08-onboarding-steps`（清 localStorage → 欢迎页三步）、`09-cull-placeholder`、`10-deliver-empty`（顶栏「交付」切入）；`04-lightbox` 未变；`manifest.json` 更新 |
| 快照（`architecture-baseline.json`） | `App.tsx` 2492 → **2434**、`PickDelivery.tsx` 607 → **601**（只降）；`generatedAtCommit` → `938b83b` |

**行数核对**：新 `features/**` 最大 `CommandPalette.tsx` 173 非空（其余 ≤163），全部 ≤350；`App.tsx` 2434、`PickDelivery` 601（均降）；`useGlobalKeys.ts` 68、`HelpDialog` 117。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 三模式外壳 | ✅ `ModeTabs` 三按钮（`data-mode`/`aria-current`）在顶栏（新基线 03-gallery 复核：`拾帧 文件 设置 帮助 [图库][挑片台][交付] … Ctrl K`）；`useShellMode` localStorage 持久化 + `useShellMode.test.ts`；`cull` 占位、`deliver` 走 `DeliverMode`（空态文案「先在项目里创建选片单」+ 项目「即将上线」徽标） |
| 2 | 侧栏归属 | ✅ App 仅在 `mode==='library'` 时渲染 `Sidebar`/Toolbar/Gallery；`cull`/`deliver` 无侧栏（截图 09/10 复核）；侧栏「选片交付」→ `setMode('deliver')`（App:1891–1893） |
| 3 | 命令面板 | ✅ `mod+K` 在 INPUT/TEXTAREA 排除前判断（输入框可触发）、`enabled` 由全局 modal 状态控制；条目 3 模式 + 9 动作 + 搜照片（`photo-search`）；`role="dialog"`/`aria-modal`/`combobox`/`listbox`/`option` + `useModalFocus` + Esc + 点击外关（组件实现核对）；无新依赖 |
| 4 | 快捷键 | ✅ `useGlobalKeys`：`mod+1/2/3` → 三模式（`onMode`），`mod+K` → `onPalette`；`portrait` 不再占 `mod+2`（`GlobalView` 类型移除）；`mod+F`/`mod+,`/F11/F5 原样；`HelpDialog` 更新且 `check:ui-guards`「帮助快捷键文案与实现一致」通过 |
| 5 | 首启三步 | ✅ `onboardingState.ts` 纯函数 + `onboardingState.test.ts`（76 行）；`useOnboarding` 由 `libraryReady`/`importAdded`（`importResult.added > 0`）/`markRated`（rating ≥1）驱动；**无定时器**（`grep setTimeout\|setInterval` 0）；`done` 后隐藏；localStorage `lunaris:onboarding:v1`；`FirstImportHint.tsx` 已删、App 不再引用 |
| 6 | 文案与可达性 | ✅ 新文案全中文、无旧品牌名；`aria-label="关闭引导"`、`aria-label="命令面板"`、导轨 `aria-label="主导航"`；`check:ui-guards` 5 项全绿；动效用 `motion-reduce:transition-none`（`duration-150` 仅颜色过渡） |
| 7 | feature folder 与行数 | ✅ 新代码全在 `features/{shell,palette,onboarding}`（14 文件 + 3 测试，全部 ≤350 非空）；`App.tsx` 2434（−58）、`PickDelivery` 601（−6）；`architecture-baseline.json` 只降（App/PickDelivery 两处 + generatedAtCommit）；`check:architecture` 223 文件全绿（R1 0 环 / R2 无越界 / R3 快照 30 未超 / R4 0） |
| 8 | 零 IPC 边界 | ✅ `git show --name-only` 中 `src/main/**`、`src/preload/**`、`src/shared/**` 改动数 **0**；无 package / lockfile / theme-token 改动 |
| 9 | 既有功能零损失 | ✅ `PickDelivery` 全部能力保留（回调 props 未变；`DeliverMode` 透传）；`portraitOpen` 仍为图库内子视图；`useShortcuts` 传 `pickDeliveryOpen: mode !== 'library'` 让位；图库/灯箱/设置/工具栏等快照文件无 diff（除 PickDelivery 空态与帮助文案） |
| 10 | 测试 | ✅ `paletteItems.test.ts`、`onboardingState.test.ts`、`useShellMode.test.ts` 新增；`npm test` **62 文件 / 367 用例**（+3 文件 / +18 用例），全过 |
| 11 | 视觉回归 | ✅ 现有 5 张更新（01/02/03/05/06；**04 未变**）+ 新增 07/08/09/10 共 10 场景；WorkBuddy 复跑 `check:screenshots` **10 场景 0 差异**；`manifest.json` 更新为 10 场景；复核 03-gallery 新基线：顶栏模式段 + Ctrl K 正常、图库区无其它变化 |
| 12 | 全套回归与交付 | ✅ `typecheck` ✓、`test` 62·367 ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`check:architecture` ✓、`check:screenshots` ✓（10 场景 0 差异）、`build` ✓；commit `14532f3`（消息含「批次 3-A」）；工作区干净；未建 tag / 未 push / 未归档（归档由 WorkBuddy 执行，本文件） |

---

## 观察与后续（非阻塞）

- **顶栏叠层定位是硬编码像素**：`TitleBarWithModes` 用绝对定位把模式段与 `⌘K` 按钮叠在既有 `TitleBar` 上（Win：`left-[220px]` / `right-[156px]`；mac：`left-[420px]` / `right-3`）。当前 1480×920 与截图下无重叠、可拖拽/菜单正常；**窗口很窄或未来 TitleBar 菜单/内容宽度变化时可能错位**，后续改 `TitleBar` 时可改为在标题栏内部布局（该文件不在快照，随时可改）。
- **06-pick-delivery 与 10-deliver-empty 画面相同**（同尺寸 50,731 B）：分别验证「侧栏入口 → 交付模式」与「顶栏交付 tab → 交付模式」两条路最终落到同一空态；非重复错误（两条路径断言都保留）。
- **01-welcome 基线改为「引导已消费」状态**：`check-screenshots.mjs` 在截 01 前写入 `onboarding done`；首启引导由新场景 `08-onboarding-steps` 单独覆盖。若要复核真正「首启默认态」，看 08 即可。
- `useShortcuts` 的禁用开关复用既有 `pickDeliveryOpen: mode !== 'library'` 字段（语义变为「非图库模式让位」）；后续 3-C 的挑片台可沿用同一方式（另加自己的键位层）。
- `Palette` 的「搜照片」条目执行后仅写入 `filter.query` 并切到图库（`setMode('library')`）——与现有搜索行为一致；项目搜索按计划留到批次 4。
- `03-gallery` 新基线的顶栏冒号与 `Ctrl K` 按钮位置在非 Windows 字体下会略有不同（脚本固定 Windows），mac 真机需人工复核一次。

## 对后续批次的意义

- 3-B（`add-utility-process-pool`）与 3-C（`add-cull-analysis-and-picker`）可直接基于：`mode === 'cull'` 占位点（3-C 将 `CullModePlaceholder` 替换为 `CullWorkspace`）、`features/` 目录约定、`useGlobalKeys` 的三模式键、`paletteItems` 的槽位（3-C 可加挑片动作/跳转条目）。
- 壳层已具备「三模式 + 命令面板 + 首启三步」，批次 4 的「项目」占位入口与交付模式后续按 `DeliverMode`/`PickDelivery` 就位。
