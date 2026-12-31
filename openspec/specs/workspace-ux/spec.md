# 规格 · workspace-ux（工作台与选中态）

> 当前事实规格（初稿）。选中态在网格与瀑布流中**表现不同**，这是已确认决策，不要统一化。

---

## ① 当前事实

### 选中态

| 视图 | 选中表现 | 明确禁止 |
| --- | --- | --- |
| 网格 | **外环**（ring）标识选中 | — |
| 瀑布流 | **仅 26px 勾徽标** | 无外环、无描边、无位移、无 `transition` |

> 瀑布流的勾徽标是唯一选中信号。给瀑布流卡片加 ring、border、transform 或过渡动画均视为回归。

### 工作台结构

- 工作台为**三层结构**；删去"全部"开关（不要再引入"全部"这一类总览开关）。
- 主窗口快捷键与查看器快捷键分层处理（见 `viewer-shortcuts` 域）。
- 选中逻辑集中在 hooks/components，网格与瀑布流共用同一份状态，只呈现方式不同。
- 装饰性品牌标：`Logo.tsx` 支持 `decorative?: boolean`（默认 `false`），为 true 时不输出 `role` / `aria-label`；`Welcome.tsx` 两处紧邻可见「拾帧」标题的 `<Logo>` 传入 `decorative`，读屏只播报一次。

### 设置页六个标签（2026-12-31 批次 1）

设置弹层保持 6 个标签，id / 顺序 / 图标 / 数量不变，label 与 hint 固定为：

| id | label | hint |
| --- | --- | --- |
| `appearance` | 外观 | 主题与界面风格 |
| `llm` | 大模型 | 给拾帧内部 AI 接模型服务 |
| `agent` | AI 助手接入 | 外部助手连接拾帧图库 |
| `semantic` | 语义搜图 | 本地模型与自动归类 |
| `storage` | 存储位置 | 索引、缓存与备份 |
| `about` | 关于 | 版本、目录与诊断 |

设置信息分层与折叠、配置备份从关于迁到存储位置、自绘中性灰下拉、焦点环弱化、`agent` 连接状态行、6 panel 物理拆分归批次 2，不在本批做。

### 视觉回归基线（2026-12-31）

- 脚本：`scripts/check-screenshots.mjs`（`npm run check:screenshots` 校验 / `npm run update:screenshots` 重写），Electron + CDP 截图，sharp 逐像素 diff（通道差 >16 计差异像素；任一场景差异占比 >0.05% 判失败并产出 `.cache/screenshot-diff/report.json` 与 `*.diff.png`）。
- 基线：`tests/visual/baseline/` 6 张 1480×920、DPR 1、classic 皮肤 + 深色主题 PNG + `manifest.json`：`01-welcome`、`02-empty-library`、`03-gallery`（24 张确定性 fixture 瀑布流）、`04-lightbox`（**方案 B 锁定常显态**：反引号切出沉浸后断言工具条 1 / 顶部信息 0.72 / 右箭头 0.45 再截）、`05-settings`（默认外观 tab）、`06-pick-delivery`（固定空态）。
- 确定性措施：临时 userData/图库；sharp 生成固定 24 张 fixture；固定主题/皮肤；`prefers-reduced-motion`；`--disable-features=OverlayScrollbar` + 会话内固定滚动容器；子进程 env 删除 `ELECTRON_RUN_AS_NODE`；`Page.bringToFront` + `Emulation.setFocusEmulationEnabled`。
- 本批为**本地必跑**，未接入 CI（待批次 2 在真实 CI 稳定 2 次后再评估）；脚本为 Windows 路径，mac 未实机验证。

---

## ② 硬约束

1. 网格选中环保持既有样式与粗细；不得改色值（跟随 `theme-token` 的 accent-border / accent，禁止写死金色）。
2. 瀑布流选中态只渲染 26px 勾徽标；不得出现外环、描边、位移、`transition` 属性或动画。
3. 工作台保持三层；不新增"全部"开关或等价的总览入口。
4. 样式改动不得同时改布局、字号、间距（纯灰阶施工说明的前提）。
5. 视觉改动必须给网格与瀑布流两种视图、深色与浅色两套截图。
6. 禁止用 `aria-hidden` / `inert` 隐藏控件或装饰元素（含 `Logo`）；需要让装饰性 SVG 不进入无障碍树时，通过省略 `role` / `aria-label` 实现。
7. 视觉回归基线（`tests/visual/baseline/*.png` + `manifest.json`）是受保护资产：改任何可见样式 / 文案前后必须运行 `npm run check:screenshots`；只有确认是预期改动才可 `npm run update:screenshots` 并人工复核新基线；不得通过提高 diff 阈值、删场景或改确定性参数来绕过拦截。
8. 设置页六个标签的名称与副题以「设置页六个标签」表为准（不得再出现「外部 Agent」等旧称）；不得减少 / 新增标签或改变 id、顺序、图标与设置项数量。

---

## ③ 判定 / 验收

- [ ] 网格视图：选中卡片有外环，未选中无外环；截图为证。
- [ ] 瀑布流视图：选中只出现 26px 勾徽标；DOM 中无 ring/border/transform/transition 的选中态样式。
- [ ] 工作台三层结构不变；搜索全量源码与文案无"全部"开关残留。
- [ ] 深色 / 浅色截图各一组；`npm run typecheck` 与 `npm test` 全绿。
- [ ] 欢迎页 Logo 旁有同名可见文字时只播报一次「拾帧」；`npm run check:ui-guards` 全绿且无 `aria-hidden` / `inert` 新增。
- [ ] UI 类 change 交付前 `npm run check:screenshots` 连续两次通过（6 场景 0 差异）；如有预期视觉变化，已 `npm run update:screenshots` 更新基线并人工复核、在 change 中说明原因。
- [x] 设置弹层 6 个标签的 label / hint 与表逐项一致，id / 顺序 / 图标 / 设置项数量不变，界面无「外部 Agent」旧称（2026-12-31 批次 1）。
- [x] 批次 1（`refine-copy-and-naming`）仅 `05-settings` 场景因文案预期更新基线（3,523 px / 0.2587%，全部来自 tab 副题与皮肤提示语），其余 5 场景 0 差异；更新后复跑 6 场景 0 差异（2026-12-31）。
