# Delta 规格 · workspace-ux（refine-copy-and-naming）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。仅文案与标签命名；不改布局、组件结构与交互。

---

## ADDED Requirements

### Requirement: 设置页六个标签的名称与副题

设置页 SHALL 保持 6 个标签（`appearance` / `llm` / `agent` / `semantic` / `storage` / `about`）的 id、顺序、图标与数量不变，仅使用下列 label / hint：

| id | label | hint |
| --- | --- | --- |
| `appearance` | 外观 | 主题与界面风格 |
| `llm` | 大模型 | 给拾帧内部 AI 接模型服务 |
| `agent` | AI 助手接入 | 外部助手连接拾帧图库 |
| `semantic` | 语义搜图 | 本地模型与自动归类 |
| `storage` | 存储位置 | 索引、缓存与备份 |
| `about` | 关于 | 版本、目录与诊断 |

本 change SHALL NOT 新增标签、设置项或改变设置持久化与页面结构（设置信息分层、配置备份迁移、自绘下拉、连接状态行归批次 2）。

#### Scenario: 六标签文案逐项一致

- **WHEN** 打开设置弹层查看左侧标签导航
- **THEN** 6 个标签显示的标题与副题与上表逐项一致；标签图标、顺序、点击行为与设置项数量不变；界面不再出现「外部 Agent」旧称

## MODIFIED Requirements

### Requirement: 视觉回归基线随预期文案变化更新

批次 1 改动了设置弹层内可见的标签 / 副题与皮肤提示语，**仅 `05-settings` 场景** SHALL 发生预期变化；其余 5 个场景（`01-welcome`、`02-empty-library`、`03-gallery`、`04-lightbox`、`06-pick-delivery`）SHALL 保持 0 差异。更新基线须显式执行 `npm run update:screenshots` 并人工复核 `05-settings.diff`，确认差异仅来自本次文案；SHALL NOT 在出现其它场景变化时直接更新基线。

#### Scenario: 仅设置场景因文案变化而更新基线

- **WHEN** 完成批次 1 文案改动后执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** 仅 `05-settings` 报差异且差异区域为标签导航与皮肤提示语；更新基线后复跑 6 场景 0 差异，`git status` 仅 `tests/visual/baseline/05-settings.png` 变化
