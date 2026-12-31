# Delta 规格 · workspace-ux（add-mode-shell-and-command-palette）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。三模式外壳、命令面板、首启三步与 feature folder 约定；不改业务数据与 IPC。

---

## ADDED Requirements

### Requirement: 三模式外壳（图库 / 挑片台 / 交付）

顶栏 SHALL 提供三模式切换 `<nav aria-label="主导航">`：**图库 / 挑片台 / 交付**（按钮 `aria-current="page"`、`data-mode="library|cull|deliver"`），位于「拾帧」标题旁；`⌘K`（Windows 显示 `Ctrl K`）命令按钮与既有 ⚙ 保留。`ShellMode` 初始从 `localStorage['lunaris:shell-mode']` 读取（缺失/非法 → `library`），切换写回。侧栏（资源树）与右侧详情面板 SHALL 只在图库模式渲染；挑片台 / 交付模式不渲染。渲染分支：`library` = 现状（`Sidebar` + `Toolbar` + `Gallery` + inspector）；`cull` = 3-A 占位 `CullModePlaceholder`（3-C 由 `CullWorkspace` 接管）；`deliver` = `DeliverMode`（`PickDelivery`）。

**交付模式**：复用现有 `PickDelivery`（原 `pickDeliveryOpen` 视图）——草稿/回传/导出/删除/返回图库全部保留；无选片单时 SHALL 显示空态「先在项目里创建选片单」+ 次级说明（项目随批次 4 上线）；「项目」占位入口标「即将上线」，不假装可用。侧栏「更多 → 选片交付」入口改为切到交付模式（不出现两份实现）。

**人像工作台**：保留为图库模式内子视图（`portraitOpen`），从侧栏入口进入；不再绑定全局键。

**挑片台占位（3-A）**：标题「挑片台」+ 一句「把上千张原片挑成值得交付的几百张」+「导入照片后，这里会出现挑片建议」+「回到图库」；不得出现假按钮/假数据。

#### Scenario: 三模式切换与侧栏归属

- **WHEN** 点击顶栏三段或按 `mod+1/2/3`
- **THEN** 主区域在 图库（带侧栏）/ 挑片台占位 / 交付之间切换；非图库模式下无侧栏与详情面板；刷新或重启后回到上次模式（非法值回 library）；图库模式内部行为与之前一致

### Requirement: 命令面板（`Ctrl/Cmd+K`）

SHALL 提供命令面板（`features/palette/CommandPalette.tsx` + 纯函数 `paletteItems.ts`）：

- 打开：`mod+K`（**输入框/文本域内也生效**；设置/灯箱等 modal 打开时不响应）；关闭：Esc、点击外部、执行条目后（焦点归还触发元素）。
- 结构：`role="dialog"` + `aria-modal="true"` + `useModalFocus`；输入框自动聚焦；条目区 `role="listbox"`、条目 `role="option"` + `aria-selected`；分组「模式 / 动作 / 照片」；空结果「没有匹配的条目」；底部 `↑↓ 选择 · ↵ 执行 · Esc 关闭` 提示。
- 键盘：↑↓ 移高亮（跳过禁用项）、Enter 执行、Esc 关闭。
- **条目（定稿）**：
  - 模式：切到图库（`⌘1`）/ 切到挑片台（`⌘2`）/ 切到交付（`⌘3`）；
  - 动作：打开设置（`⌘,`）/ 导入照片… / 刷新图库 / 切换图库… / 备份图库 / 导出素材清单 / 自动备份设置 / 设备与搭配 / 打开帮助；
  - 照片：查询非空时出现「在照片中搜索 “<query>”」→ 把 query 写入图库筛选并切到图库模式。
- 匹配：标题 / `keywords` 子串、大小写不敏感；空查询显示「模式 + 动作」；`ctx` 不可用的动作不生成（不出现点了没反应的条目）；不引入第三方命令面板库。

#### Scenario: 键盘走通命令面板

- **WHEN** 在图库（或输入框聚焦时）按 `mod+K`，输入「设置」并 Enter
- **THEN** 面板打开且输入框聚焦；列表过滤为「打开设置」等匹配项；↑↓ 可移动高亮；Enter 执行并关闭面板；Esc 关闭并归还焦点；设置弹窗打开时按 `mod+K` 不触发面板

### Requirement: 首启三步引导

SHALL 以持久三步引导替代一次性 `FirstImportHint`（App 中不再渲染）：

- 状态：`localStorage['lunaris:onboarding:v1']`（`{ steps: [boolean, boolean, boolean], done: boolean }` 或等价，`parseOnboarding` 纯函数可测）；三步由真实行为驱动——① **建库**（`library !== null`）、② **拖入**（首次导入完成且新增 >0）、③ **打第一颗星**（首次给照片设 ≥1 星；旗标不算）。
- 行为：三步全完自动 `done=true` 隐藏；用户点 × → `done=true`；**无任何自动消失计时（超时不算已消费）**；显示位置为欢迎页 / 图库模式顶部（非模态、不抢焦点；modal 打开时不显示或压在其下）；动效仅 L1，`prefers-reduced-motion` 下禁用；纯灰阶。

#### Scenario: 三步依次点亮并可关闭

- **WHEN** 清除 onboarding localStorage 后首次走「建库 → 导入 → 打第一颗星」；另一轮在建库后点 × 关闭
- **THEN** 三步依次勾选，全部完成后引导自动消失不再出现；点 × 后同样不再出现；无自动消失定时器；`FirstImportHint` 不再出现

### Requirement: feature folder 与壳层切片

新壳层代码 SHALL 放 `src/renderer/src/features/{shell,palette,onboarding}/`（每文件 ≤350 非空行）；`App.tsx` 只做接线（`mode` 状态、`<ModeTabs>` 一行、三模式渲染分支、面板/引导接入），非空行 SHALL ≤2,492（只降）。`PickDelivery` 的 JSX 与回调集合 SHALL 抽到 `features/shell/DeliverMode.tsx`。本 change SHALL NOT 改 `src/main/**` / `src/preload/**` / `src/shared/**`（零 IPC）、设置键、schema、依赖或 `theme-token` 值。

#### Scenario: 架构守卫与零 IPC

- **WHEN** 运行 `npm run check:architecture` 与 `git diff`
- **THEN** 新文件均 ≤350 非空行、`App.tsx` 非空行不增；守卫全绿；diff 不含 `src/main`、`src/preload`、`src/shared`

## MODIFIED Requirements

### Requirement: 视觉回归基线（新增 4 场景 + 顶栏变化）

批次 3-A 顶栏新增模式切换，现有 6 个场景（01–06）SHALL 全部预期变化（逐张复核差异仅来自顶栏/引导条）；SHALL 新增 4 个场景：`07-command-palette`（gallery 态打开 `Ctrl+K` 面板）、`08-onboarding-steps`（清 onboarding 键 + 空库/欢迎态的三步引导）、`09-cull-placeholder`（挑片台占位）、`10-deliver-empty`（交付空态）。更新须 `npm run update:screenshots` 并人工复核全部 diff；复跑 `check:screenshots` **10 场景 0 差异**；出现与顶栏/引导条无关的差异时不得更新基线。

#### Scenario: 10 场景通过

- **WHEN** 完成 3-A 后执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** 01–06 的 diff 仅含顶栏/引导条；07–10 新基线生成；复跑 10 场景 0 差异；`manifest.json` 更新为新场景集
