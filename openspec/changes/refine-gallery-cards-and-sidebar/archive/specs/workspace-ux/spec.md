# Delta 规格 · workspace-ux（refine-gallery-cards-and-sidebar）

> 变更类型：MODIFIED / ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。主图库卡片交互、侧栏行样式、视觉基线更新与视觉 CI 结论；不改交互逻辑与信息架构。

---

## MODIFIED Requirements

### Requirement: 选中态（澄清「瀑布流」范围 + 主图库卡片新规）

原「网格 / 瀑布流」选中态表 SHALL 澄清为三类对象，互不混用：

| 对象 | 选中表现 | 明确禁止 |
| --- | --- | --- |
| 网格 | 外环（ring）标识选中 | — |
| 主图库瀑布流卡片（`Gallery.tsx` `Card`，`role="option"`，`.card-thumb`） | **2px `var(--accent)` 内描边**（`inset`）；悬停为 1px `var(--accent-border)` 描边 + 图片 `scale(1.02)`；默认 1px `var(--border)` 细描边、无投影 | 黑色投影（`--shadow-1/2`）、悬停整卡上浮（`translateY`）、选中叠加 3.5px 内环 + 1px 黑边、悬停与选中描边叠加成两层 |
| 人像工作台瀑布流卡片（`PortraitWorkspace`，例外） | **仅 26px 勾徽标**（既有 S3 例外，不动） | 外环、描边、位移、`transition`、动画 |

键盘焦点独立分层：主图库卡片的键盘焦点 SHALL 沿用全局 `:focus-visible` 的 2px `var(--focus-ring)` 外环 + `outline-offset: 2px`，与悬停/选中描边互不替代；鼠标点击不出现焦点环。

#### Scenario: 主图库卡片四态可辨

- **WHEN** 在深色 / 浅色主题下观察主图库卡片的默认 / 悬停 / 选中 / 选中 + 悬停四种状态
- **THEN** 默认无投影且 1px 细边；悬停 1px 中性描边 + 图片放大 2%（不位移不投影）；选中 2px 描边；选中 + 悬停只有 2px 选中描边

## ADDED Requirements

### Requirement: 卡片文件名与触屏可见性

主图库卡片 SHALL 移除底部 42% 整图渐变遮罩；文件名 SHALL 显示在图片下方的信息条（常驻、不依赖 hover、单行截断；瀑布流布局把信息条高度计入卡片盒高）；若布局算法确难承载（须在 change 中说明），可退回「底部局部半透明 chip 常驻显示」——SHALL NOT 保留整图渐变遮罩或 hover-only 文件名。评分、旗标、星级、组 / 配对 / RAW 等徽章 SHALL 保持局部半透明底 chip。触屏 / 无 hover 设备（`@media (hover: none)`）下，选择 / 选中标记与操作层 SHALL 常驻可见，不依赖 `:hover`；`aria-selected` 与 `aria-label` 保留。选择逻辑、拖拽、右键、双击、键盘（Enter/Space/方向键）、持久化与缩略图加载 SHALL NOT 改变。

#### Scenario: 触屏与无 hover 下信息可见

- **WHEN** 以 `hover: none` 设备（或 DevTools 模拟）查看主图库卡片
- **THEN** 文件名、选中标记与操作层常驻可见；卡片内无整图渐变遮罩；`aria-label` 仍含文件名与状态

### Requirement: 侧栏行样式

侧栏行 SHALL 按下表调整（只改行 / 选中 / 折叠箭头 / 字号；不改侧栏条目、排序、分组、拖放、折叠语义与信息架构）：

| 项 | 目标 |
| --- | --- |
| `.side-item` 行高 | 34px（原 38） |
| `.section-title` 高度 | 30px（原 28） |
| `.side-item.active` | 底色透明（无整块填充）+ 文字提亮（`var(--text)`、粗体保留）+ 左侧 2px 细竖条（`::before`，高 16–20px、圆角 1px、色 `var(--accent-emphasis)`）；`.active .count` 用 `var(--muted)` 等可读色 |
| 未选中 hover | 保留 `panel-2` 底 + `text`（不新增边框） |
| 折叠箭头 | 视觉 8×8，点击热区 ≥24×24（覆盖侧栏内折叠触发点）；非折叠用途的 chevron 可保留原尺寸 |
| 图标 / 标签 / 分类行 | 图标保留；标签、分类行不加图标（不变） |
| 顶层 IA | 不动（三区 / 三模式归批次 3） |

拖放提示态（`into` / `before` / `after` 的 ring / inset shadow）SHALL 保留。`PortraitWorkspace` 不改。

#### Scenario: 侧栏选中与折叠

- **WHEN** 在深色 / 浅色主题下选中侧栏某行并折叠 / 展开一个分组
- **THEN** 选中行无填充底、文字提亮且左侧有 2px 细竖条；计数徽标可读；折叠箭头视觉 8×8 且点击热区 ≥24×24；折叠行为与 aria 不变

### Requirement: 批次 2-B 视觉基线更新

本 change 的截图基线变化 SHALL 仅来自卡片与侧栏样式：`01-welcome` 必须 0 差异；其它包含卡片或侧栏的场景（`03-gallery` 必有；`02-empty-library` / `04-lightbox` / `05-settings` / `06-pick-delivery` 以实际运行结果为准）如变化，须逐张人工复核 `.diff.png` 归因为卡片/侧栏样式后，方可 `npm run update:screenshots`；更新后复跑 6 场景 0 差异。出现与卡片/侧栏无关的变化时 SHALL NOT 更新基线，须查明并还原。

#### Scenario: 只更新预期场景

- **WHEN** 完成卡片与侧栏改动后执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** 每张变化的 diff 可归因为卡片/侧栏；`01-welcome` 0 差异；更新基线后复跑 0 差异；基线变更清单与归因记录在 change 交付说明
