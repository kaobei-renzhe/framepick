# Change 提案 · add-mode-shell-and-command-palette（批次 3-A：三模式外壳 + 命令面板 + 首启三步）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 3 第 1、5、6、8 条；《拾帧_产品路线图_v0.1.md》§2.1 信息架构 / Phase 1；《拾帧_吸引力判断一页纸》主心智「把上千张原片，挑成值得交付的几百张」。
> 批次 3 共 3 个 change，开工顺序：**3-A 本篇** → 3-B `add-utility-process-pool` → 3-C `add-cull-analysis-and-picker`。
> 基线：`feat/pc-local` @ `a9aa2bc`（批次 2 全部归档：UI kit / 设置拆分 / 卡片侧栏 / 数据自愈）。
> 定位：**应用壳层改版**——顶栏三模式（图库 / 挑片台 / 交付）、命令面板 `Ctrl/Cmd+K`、首启三步引导、快捷键统一。不改主进程、不改数据与 schema、不加依赖。

---

## ① Why（为什么改）

1. **主心智换代**：从「本地图片素材库」换成「本地 AI 挑片助手」——导航必须从单一大图库变为「**图库 / 挑片台 / 交付**」三模式；侧栏资源树与工具属于图库模式，不再在三个模式里平铺。
2. **入口太多记不住**：侧栏 20+ 入口。用 `Ctrl/Cmd+K` 命令面板把「跳模式、搜照片、执行常用动作、开设置」变成可搜索动作（路线图 Phase 1 最小版）。
3. **首启没有可记住的路径**：首次导入现在只有 30 秒自动收起的 `FirstImportHint`（超时自毁、不记已读）——改成持久的「**建库 → 拖入 → 打第一颗星**」三步引导，超时不算已消费。
4. **快捷键需要换代**：`useGlobalKeys` 现在是 `mod+1/2/3` = 图库 / 人像工作台 / 交付；三模式上线后 `mod+1/2/3` 改绑三模式，人像工作台回归侧栏入口；`mod+K` 给命令面板（需先做冲突检查）。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/renderer/src/features/` | feature folder 约定首次落地：`shell/`、`palette/`、`onboarding/`（每文件 ≤350 非空行；纯函数/pure 逻辑与组件分文件，便于单测） |
| `features/shell/ModeTabs.tsx` | 顶栏三段 `[图库] [挑片台] [交付]`（`<nav aria-label="主导航">` + 按钮 `aria-current="page"`；每项 `data-mode`；图标 + 文字；激活态沿用纯灰阶 token；放 `titleBar`「拾帧」标题旁） |
| `features/shell/useShellMode.ts` | `ShellMode = 'library' \| 'cull' \| 'deliver'`；初始从 `localStorage['lunaris:shell-mode']` 读（缺失/非法 = `library`），切换写回；纯函数 `parseShellMode(raw)` 可测 |
| `features/shell/CullModePlaceholder.tsx` | 3-A 的挑片台**占位**（3-C 由 `CullWorkspace` 接管）：空态标题「挑片台」+ 一句「把上千张原片挑成值得交付的几百张」+ 说明「导入照片后，这里会出现挑片建议」+「回到图库」按钮；**不假装有分析功能** |
| `features/shell/DeliverMode.tsx` | 交付模式：复用现有 `PickDelivery`（原 `pickDeliveryOpen` 视图，回调经 props 透传）；无选片单时显示空态「**先在项目里创建选片单**」+ 次级说明（项目功能随批次 4 上线）；「项目」占位入口（`即将上线` 徽标，不假装可用）。侧栏「更多 → 选片交付」入口改为切到交付模式（不是两份） |
| `features/palette/paletteItems.ts` | 纯函数：`buildPaletteItems(ctx)` + `filterPaletteItems(items, query)`；分组「模式 / 动作 / 照片」；匹配 = 标题/关键词子串（大小写不敏感） |
| `features/palette/CommandPalette.tsx` | `role="dialog"` + `aria-modal="true"` + `useModalFocus`；输入框自动聚焦；`role="listbox"` / `option`（或 button 列表）分组渲染；↑↓ 选择、Enter 执行、Esc 关闭；点击外部关闭；空态「没有匹配的条目」；底部 kbd 提示（`↑↓ 选择 · ↵ 执行 · Esc 关闭`） |
| `features/shell/useCommandPalette.ts`（或等价） | 接线：打开/关闭状态 + 执行分发（跳模式 / 动作 / 搜照片）；`mod+K` 由 `useGlobalKeys` 通知打开 |
| `features/onboarding/useOnboarding.ts` | 首启三步状态（`localStorage['lunaris:onboarding:v1']` → `{ steps, done }`）：① 建库（`library !== null`）② 拖入（首次导入完成，`import:progress` 终态 / 导入新增 >0）③ 打第一颗星（用户首次给照片设 ≥1 星或旗标）——**由真实行为驱动**；三步全完或用户主动关闭 → `done=true` 永不再现；**无自动消失计时**（超时不算已消费） |
| `features/onboarding/OnboardingSteps.tsx` | 三步卡片/条：「① 建库 → ② 拖入照片 → ③ 打第一颗星」+ 当前步高亮 + 已完成勾 + × 关闭；显示条件 `!done`（欢迎页与图库模式、无 modal 时）；**替代 `FirstImportHint`**（App 中不再渲染该组件；其文件可删） |
| `src/renderer/src/hooks/useGlobalKeys.ts` | `mod+1` → 图库、`mod+2` → 挑片台、`mod+3` → 交付（**原 `portrait` 绑定移除**，人像工作台走侧栏入口）；新增 `mod+K` → 命令面板（**输入框内也响应**：在 INPUT/TEXTAREA 排除前先判断 `mod+k`；modal 打开时 `enabled=false` 已挡住）；`mod+F` 搜索、`mod+,` 设置、F11、F5 保留 |
| `src/renderer/src/App.tsx` | 仅接线：`mode` 状态（hook）、`<ModeTabs>` 一行进 `titleBar`、三模式渲染分支（library = 现状；cull = 占位；deliver = DeliverMode）、命令面板与 onboarding 接线；**非空行 ≤ 2,492（只许降，目标下降 ≥150）**——把 `PickDelivery` 的 JSX + 回调集合、命令面板/首启逻辑抽到 `features/` |
| `src/renderer/src/components/HelpDialog.tsx` | 快捷键说明同步：`mod+1/2/3` 三模式、`mod+K` 命令面板；`check:ui-guards` 的「帮助快捷键文案与实现一致」通过 |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 现有 6 张因**顶栏模式切换**全部预期变化（逐张复核归因）；新增场景：`07-command-palette`、`08-onboarding-steps`、`09-cull-placeholder`、`10-deliver-empty`（4 张新基线 + manifest 更新）；复跑全部 0 差异 |
| `tests/**` | 新增单测：`paletteItems`（过滤/排序/分组）、`parseShellMode`、onboarding 步骤推导；不删不跳过既有用例 |

**明确不做（硬边界）**：

- **不改 `src/main/**`、`src/preload/**`、`src/shared/**`**（零 IPC：模式切换/命令面板/首启全在前端；搜照片沿用现有筛选与搜索；首启状态存 localStorage `lunaris:*` 内部键）。
- **不做挑片分析 / 挑片台 / 报告卡**（3-C）；**不做项目 / PDF / 成片回填**（批次 4）；**不做 worker 池**（3-B）；不做 `Ctrl/Cmd+Shift+P` 等其他入口。
- 不改任何业务逻辑 / 设置键 / schema / 依赖 / `package-lock.json`；不改 `theme-token` 值（纯灰阶；不引入蓝色/强调色底）；不新增动画库（新动效只允许 L1：opacity/transform、120–180ms、尊重 `prefers-reduced-motion`）。
- 不删除既有功能入口：图库（侧栏资源树、筛选、网格/瀑布流、灯箱、信息面板）、人像工作台（侧栏入口）、设置、设备与搭配、备份、语义搜图、选片交付（作为交付模式内容）全部保留可达。
- 不改 `theme-token` / `SettingsDialog` / `components/settings/**` / `components/ui/**`（除非只在 `features/` 内组合使用原语）；`TitleBar.tsx` / `Toolbar.tsx` 不改（模式段放在 `titleBar` 现有 JSX 的「拾帧」旁，由 App 一行接入）。
- `architecture-baseline.json` 快照只许降不许涨（`App.tsx` 必降；其它快照文件本批不应变）；新文件 ≤350 非空行。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 三模式与顶栏

- 顶栏（`titleBar`）从左到右：`拾帧` 标题/Logo → **`[图库] [挑片台] [交付]`** → 右侧保留现有（⌘K 按钮可作命令面板入口 + ⚙ 设置 + 窗口控制）。`⌘K` 按钮：显示 `⌘K`/`Ctrl K`（按平台）小 kbd 样式，点击打开命令面板。
- `aria-current="page"` 标当前模式；`data-mode="library|cull|deliver"`。
- **模式渲染**：
  - `library`：现状不变（`Sidebar` + `Toolbar` + `Gallery` + 右侧 `PhotoInspector` 等）。
  - `cull`：`CullModePlaceholder`（3-C 替换为 `CullWorkspace`）。
  - `deliver`：`DeliverMode`（`PickDelivery`；无会话空态「先在项目里创建选片单」；项目占位入口标「即将上线」）。
- **侧栏只在图库模式**渲染；挑片台 / 交付模式不显示 Sidebar 与详情面板。
- 模式持久化：刷新/重启后回到上次模式（`localStorage['lunaris:shell-mode']`；非法值回退 `library`）。
- 人像工作台（`portraitOpen`）保留为图库模式内的子视图；**不再占 `mod+2`**。
- 侧栏「更多 → 选片交付」入口改为 `setMode('deliver')`（同一份 `PickDelivery`，不出现两个入口两份实现）。

### 3.2 命令面板（`Ctrl/Cmd+K`）

- 打开：`mod+K`（`event.key.toLowerCase()==='k'`），**输入框/文本域内也生效**；设置/灯箱等 modal 打开时不响应（沿用 `useGlobalKeys` 的 `enabled`）；关闭：Esc、点击外部、选中条目后。
- 键盘：↑↓ 移高亮（跳过禁用项）、Enter 执行、Esc 关闭；打开时焦点进输入框；关闭归还焦点（`useModalFocus`）。
- 结构：`role="dialog" aria-modal="true"` + 输入框（`role="combobox"` 可选，或普通 input + `aria-activedescendant`）；条目区域 `role="listbox"`，条目 `role="option"` + `aria-selected`。
- **条目清单（本批定稿）**：

  | 组 | 条目 | 执行 |
  | --- | --- | --- |
  | 模式 | 切到图库（`⌘1`）/ 切到挑片台（`⌘2`）/ 切到交付（`⌘3`） | `setMode(...)` |
  | 动作 | 打开设置（`⌘,`） | 打开 `SettingsDialog` |
  | 动作 | 导入照片… | 打开现有导入入口 |
  | 动作 | 刷新图库 | 触发现有刷新/同步 |
  | 动作 | 切换图库…（打开图库列表） | 打开现有 `LibrarySwitcher` |
  | 动作 | 备份图库 | 触发现有备份 |
  | 动作 | 导出素材清单 | 触发现有导出 CSV |
  | 动作 | 自动备份设置 | 打开现有 `AutoBackupDialog` |
  | 动作 | 设备与搭配 | 打开现有 `EquipmentDialog` |
  | 动作 | 打开帮助 | 打开 `HelpDialog` |
  | 照片 | `在照片中搜索 “<query>”` | query：把 `query` 写入图库筛选并切到图库模式（沿用现有搜索路径） |

  - 搜照片：输入框有内容（≥1 字符）即显示该条；无 query 时不显示照片组；「项目」条目本批不出现（批次 4 再补）；禁用/未接入的条目（如未打开图库时的图库类动作）不出现在列表（由 `ctx` 决定），不做「点了没反应」的假条目。
  - 过滤：标题与 `keywords` 子串（大小写不敏感）；空查询显示「模式 + 动作」全量；无结果显示「没有匹配的条目」。
- 不引入任何命令面板库（不新增依赖）；组件复用 `ui-kit` 的 `useModalFocus` / 既有样式类。

### 3.3 首启三步

- 状态：`localStorage['lunaris:onboarding:v1']` → `{ steps: [bool, bool, bool], done: boolean }`（或等价结构）；`parseOnboarding(raw)` 可测。
- 三步定义与真实信号：
  1. **建库**：`library !== null`（新建或打开图库）；
  2. **拖入**：首次导入完成（`useImport` 的导入记录 `added > 0` 或 `ImportProgress` 终态）；
  3. **打第一颗星**：用户首次在照片上点星级 ≥1（或按 `1–5`）——只认星级（旗标不算），由现有 rating 更新路径触发。
- 行为：
  - 三步全完 → 自动 `done=true` 隐藏；用户点 × → `done=true`（消费）；**无任何自动消失计时**（不写 `setTimeout` 自毁）。
  - 显示位置：欢迎页与图库模式主区域顶部（非模态，不抢焦点；modal 打开时不显示或 z-index 低于 modal）；文案「① 建库 → ② 拖入照片 → ③ 打第一颗星」+ 每步一句话说明 + 当前步高亮 + 已完成 ✓。
  - 替代 `FirstImportHint`：App 中不再渲染 `FirstImportHint`（可删除该组件文件与其样式引用）。
  - 纯灰阶；动效仅 L1（120–180ms，`prefers-reduced-motion` 下禁用）。

### 3.4 快捷键（`viewer-shortcuts` 域）

| 键 | 旧行为 | 新行为 |
| --- | --- | --- |
| `Ctrl/Cmd+1` | 图库 | **图库模式**（不变） |
| `Ctrl/Cmd+2` | 人像工作台 | **挑片台模式** |
| `Ctrl/Cmd+3` | 交付 | **交付模式**（不变） |
| `Ctrl/Cmd+K` | — | **打开命令面板**（新） |
| `Ctrl/Cmd+F` | 搜索 | 不变 |
| `Ctrl/Cmd+,` | 设置 | 不变 |
| `F11` / `F5` | 全屏 / 重载 | 不变 |
| 人像工作台 | `mod+2` | 不再有全局键（侧栏入口） |

- `HelpDialog` 快捷键清单同步（模式键 + 命令面板键）；`npm run check:ui-guards` 通过。
- 冲突自检（写入交付说明）：全仓 keydown 监听里 `mod+k` 未占用（`useShortcuts` 对自定义键有 `if (ctrl/meta/alt) return` 拦截；`useGlobalKeys` 无 `k`）；`mod+1/2/3` 只改绑定。

### 3.5 feature folder 与行数

- 新代码只进 `src/renderer/src/features/<domain>/`（`shell` / `palette` / `onboarding`）；每文件 ≤350 非空行（R3 新文件上限）。
- `App.tsx`：非空行 ≤2,492（只降）；`--snapshot` 可下调 App.tsx 条目；其余快照文件不动。
- 无新依赖；不新增 `src/main` / `preload` / `shared` 改动（零 IPC）。

### 3.6 截图场景

- 现有 6 张（01–06）：顶栏新增模式切换导致**全部预期变化** → 逐张查看 diff 确认差异只来自顶栏/引导条，人工复核后 `update:screenshots`。
- 新增 4 场景（`check-screenshots.mjs` 加定义 + `tests/visual/baseline/` 新 PNG + manifest）：
  - `07-command-palette`：在 `03-gallery` 状态下按 `Ctrl+K` 打开面板（截面板 + 高亮第一项）。
  - `08-onboarding-steps`：清掉 onboarding localStorage 且空图库状态（或欢迎页）显示三步引导。
  - `09-cull-placeholder`：切到挑片台模式的占位空态。
  - `10-deliver-empty`：切到交付模式（无会话）的空态。
- 复跑 `check:screenshots` 全部 10 场景 0 差异；若旧场景出现与顶栏无关的差异，不得更新基线。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **三模式外壳**：顶栏 `[图库][挑片台][交付]` 存在、`aria-current` 正确、`data-mode` 可驱动；点击与 `mod+1/2/3` 可切换；模式持久化（重启后回原模式，非法值回 library）；挑片台占位 / 交付（PickDelivery + 空态「先在项目里创建选片单」+ 项目占位）均可达。
2. **侧栏归属**：侧栏与详情面板只在图库模式渲染；挑片台 / 交付模式无侧栏；图库模式内部一切照旧。
3. **命令面板**：`mod+K` 在任何 tab（含输入框内）打开、modal 打开时不触发；条目覆盖「模式 3 + 动作 9 + 搜照片（≥1 字符）」；↑↓/Enter/Esc 可用；`role="dialog"` + `aria-modal` + `useModalFocus`；点击外部关闭；无匹配空态；无新依赖。
4. **快捷键**：`mod+1/2/3` 三模式、`mod+K` 面板；`mod+2` 不再开人像工作台；`mod+F`/`mod+,`/F11/F5 仍工作；`HelpDialog` 与实现一致（`check:ui-guards` 通过）；冲突自检结果写入交付说明。
5. **首启三步**：①建库 ②拖入 ③打第一颗星由真实行为点亮；全完/点 × 后不再显示；**无自动消失定时器**（代码评审确认）；`FirstImportHint` 不再渲染（文件可删）；localStorage 键 `lunaris:onboarding:v1`。
6. **文案与可达性**：模式、面板、引导文案全中文、无旧品牌名、无「即将上线」之外的越界承诺；新交互键盘可达；无 `inert`/`aria-hidden` 隐藏控件（`check:ui-guards` 绿）；动效仅 L1 且尊重 `prefers-reduced-motion`。
7. **feature folder 与行数**：新代码在 `features/shell|palette|onboarding`；每文件 ≤350 非空行；`App.tsx` 非空行 ≤2,492（交付说明列前后对比）；`--snapshot` 仅下调；`check:architecture` 全绿（R1–R4）。
8. **零 IPC 边界**：`git diff` 不含 `src/main/**`、`src/preload/**`、`src/shared/**`；不改设置键 / schema / 依赖 / `package-lock.json`；`theme-token` 值未改。
9. **既有功能零损失**：图库（选片/灯箱/搜索/筛选/拖放）、人像工作台（侧栏入口）、设置、设备与搭配、备份、语义搜图、选片交付（作为交付模式）全部可走；交付模式不丢 `PickDelivery` 的任何能力（草稿/回传/导出/删除/返回图库）。
10. **测试**：新增单测（palette 过滤/分组、parseShellMode、onboarding 推导）；`npm test` 全过，用例数 ≥59 文件 / ≥349 用例且增加；不删不跳过既有断言。
11. **视觉回归**：现有 6 场景逐张复核（差异仅顶栏/引导条）后更新；新增 `07-command-palette` / `08-onboarding-steps` / `09-cull-placeholder` / `10-deliver-empty` 四场景基线；`check:screenshots` 10 场景 0 差异；`build` 通过。
12. **全套回归与交付**：`typecheck`、`test`、`check:contrast`、`check:ui-guards`、`check:icon`、`check:architecture`、`check:screenshots`、`build` 全过；真机走查（三模式切换、⌘K 面板键盘全流程、首启三步从建库走到打星、交付空态与选片单、图库模式零回归）；一个 change 一个 commit（消息注明「批次 3-A」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：零 IPC、零联网；新引导/面板不改变任何数据流向。
- II 用户数据：不改数据与设置；首启/模式偏好只存 `lunaris:*` 本地键。
- III 迁移：无 schema 变更、无迁移步骤。
- IV 验证：架构 / 对比度 / UI 守卫 / 视觉回归（更新 + 新场景）/ 单测全绿。
- V 本地优先：无新依赖，纯前端壳层。
