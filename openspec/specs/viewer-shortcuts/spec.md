# 规格 · viewer-shortcuts（查看器与快捷键）

> 当前事实规格（初稿）。交互契约：查看器工具栏默认按需浮出（四边 68px 边缘带唤出，离开 3 秒退隐）；按反引号 `` ` `` 切换沉浸（Tab 留给焦点导航），背景用 `opacity` + `pointer-events-none` 处理（禁止 inert，见 §② 第 2 条裁决）。

---

## ① 当前事实

- **按需浮出**：查看器默认沉浸；工具栏与左右箭头不常驻，指针进入窗口上下左右任一 68px 边缘带（或键盘聚焦 / 框选 / 档案面板打开）时唤出，离开 3 秒后收回。判定集中在 chromeVisibility.ts。
- **沉浸切换 + 视觉降级**：按反引号 `` ` `` 切换沉浸态（**Tab 留给焦点导航**，灯箱内用 useModalFocus 做焦点环：Tab 在灯箱控件间环形循环，不会漏到背后的主界面）；沉浸时背景内容用 `opacity` + `pointer-events-none` 做视觉降级，**保持 DOM 与 a11y 树完整**；退出后恢复，焦点归位。
- 快捷键分两层：
  - **查看器 16 条**（在查看器上下文生效）
  - **主窗口全局键**（`useGlobalKeys.ts`，2026-12-31 批次 3-A 起）：`Ctrl/Cmd+1` 图库、`Ctrl/Cmd+2` 挑片台、`Ctrl/Cmd+3` 交付、`Ctrl/Cmd+K` 命令面板（输入框内也响应；modal 打开时不响应）、`Ctrl/Cmd+F` 搜索、`Ctrl/Cmd+,` 设置、`F11` 全屏、`F5` 重载；**人像工作台不占全局键**（从图库侧栏「人像」进入）
  - 网格方向 / 星级 / 旗标由 `useShortcuts` 处理（`modalOpen`，以及 `portraitOpen` / `pickDeliveryOpen`（3-A 起 App 传 `mode !== 'library'`）/ `helpOpen` 时让位）
- **挑片台键位层**（2026-12-31 批次 3-C，`mode === 'cull'` 时由 `features/cull/useCullKeys.ts` 接管；App 传 `modalOpen: modalOpen || mode === 'cull'` 让 `useShortcuts` 让位）：`0–5` 星级 / `P` 保留 / `X` 淘汰 / `U` 清除旗标 / `J` 下一张 / `K` 上一张 / `Space` 单张 ⇄ 对比（当前照片属于 ≥2 成员分组时）/ `Esc`（对比中退对比；否则退出挑片台回图库）。对比视图内 `←/→` 选高亮、`Enter` 采纳推荐（keep 保留 + 同组其余淘汰）。`mod+1/2/3`、`mod+K` 在挑片台仍可用（`mod+1` 退出到图库）。`HelpDialog` 增补 `挑片台 0–5 / P·X·U / J·K / Space·Esc` 说明。
- 键盘事件监听在 `useShortcuts` / `useGlobalKeys` 等 hooks 中注册并在卸载时移除。

---

## ② 硬约束

1. 工具栏按需浮出：四边 68px 边缘带可唤出、离开 3 秒退隐；禁止任意 pointermove 唤出（手抖误触）。
2. **禁止用 `inert` / `aria-hidden` 隐藏控件**（2026-12-01 裁决，与 `.trae/rules/20-界面与样式.md` 对齐）：那会把控件从 Tab 序列和读屏中删掉，是无障碍硬伤。沉浸态只允许 `opacity` + `pointer-events-none`，并靠 `:focus-within` 让控件浮出。原「沉浸时设 inert」条款作废。
3. 新增/调整快捷键必须同时更新两层计数与用户可见的快捷键说明（帮助/菜单），并保证不与既有键位冲突。
4. 查看器内按键不要泄漏到主窗口导致双重响应；主窗口 hook 在查看器打开时应让位。
5. 不改动菜单已有的键位（宪章 IV：改动需给断言或截图）。

---

## ③ 判定 / 验收

- [ ] 打开灯箱为沉浸态（工具条与箭头隐藏）；指针进入上下左右任一 68px 边缘带 → 出现；离开 3 秒收回；键盘聚焦 / 框选 / 档案面板打开时强制常显。
- [ ] ` 进入沉浸：背景用 `opacity` + `pointer-events-none` 视觉降级且仍在 a11y 树内（无 `inert` / `aria-hidden`），焦点留在查看器；再按 ` 退出，样式恢复，焦点回到触发元素。
- [ ] Tab 在灯箱内正常移动焦点（能 Tab 到左右箭头 / 工具条按钮 / 档案面板的标签页），在灯箱内环形循环不漏到背后主界面；Shift+Tab 反向同理。
- [ ] 查看器 16 条、主窗口 14 条快捷键逐条可用，无冲突、无双重触发；帮助文案与实现一致。
- [ ] 事件监听在组件卸载后正确移除（无残留监听）。
- [ ] `npm run typecheck` 与 `npm test` 全绿；附交互断言或录屏/截图。
- [x] 2026-12-31 批次 3-A：`mod+1/2/3` = 图库 / 挑片台 / 交付（`GlobalView` 类型移除；`mod+2` 不再开人像工作台）；`mod+K` = 命令面板（INPUT/TEXTAREA 排除**之前**判断，modal 时不响应）；`mod+F` / `mod+,` / F11 / F5 不变；`HelpDialog` 同步且 `check:ui-guards`「帮助快捷键文案与实现一致」通过。
- [x] 2026-12-31 批次 3-C：挑片台键位层（`0–5 / P / X / U / J / K / Space / Esc` + 对比内 `←/→` 高亮、`Enter` 采纳）由 `useCullKeys` 接管；挑片台模式 `useShortcuts` 让位（`modalOpen || mode === 'cull'`）；`mod+1/2/3` 与 `mod+K` 在挑片台仍可用；`HelpDialog` 增补挑片台键位、`check:ui-guards` 通过。

> 2026-12-14 裁定：原「禁止自动隐藏」条款作废，改为按需浮出。
>
> 2026-12-15 裁定：沉浸键改回反引号 `` ` ``，**Tab 归还焦点导航**（灯箱内 Tab 可到达按钮与档案面板控件，焦点环由 useModalFocus 提供，不再劫持 Tab）。
