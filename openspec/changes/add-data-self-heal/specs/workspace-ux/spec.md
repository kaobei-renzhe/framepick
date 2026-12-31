# Delta 规格 · workspace-ux（add-data-self-heal）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。欢迎页两个自愈入口与损坏提示；不改默认欢迎态视觉结构。

---

## ADDED Requirements

### Requirement: 欢迎页索引自愈入口

`Welcome.tsx` SHALL 在现有 `index-missing` 状态（notice 卡片）追加两个按钮：「从备份恢复…」「用 XMP 重建索引…」，分别打开 `SelfHealDialog` 并默认停在对应模式。打开图库失败且错误消息以 `INDEX_CORRUPT` 开头时，SHALL 显示危险色「图库索引已损坏」卡片（说明「原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。」+「修复索引…」按钮）而非原始 SQLite 错误；点击打开 `SelfHealDialog`（默认「从备份恢复」）。自愈完成后 SHALL 走既有 `onReady(dir)` 进入图库。`SelfHealDialog` 须 `role="dialog"`、焦点循环与归还（`useModalFocus` 或等价）、Esc 可关；三模式（从备份恢复 / 用 XMP 重建 / 保留损坏文件并新建空库）文案清晰、不承诺恢复 AI 评分 / 语义索引 / 缩略图、无旧品牌名。SHALL NOT 修改 `App.tsx`；`Welcome.tsx` 非空行不增。

#### Scenario: 两类入口均可达

- **WHEN** 图库索引丢失（`index-missing`）与打开损坏库（`INDEX_CORRUPT`）两种状态分别出现
- **THEN** 前者显示两条自愈按钮；后者显示损坏说明卡片 + 「修复索引…」；点击均打开 `SelfHealDialog` 且默认模式正确；完成任一路径后进入图库

### Requirement: 批次 2-C 视觉回归不变

本 change 默认态不应改变 6 个截图场景：`npm run check:screenshots` SHALL 6 场景 0 差异（`index-missing` / 损坏卡片 / 向导不在 6 个截图场景内）。若 `01-welcome` 变化，须逐张复核并归因为默认态新增元素方可 `update:screenshots`；不得盲目更新。

#### Scenario: 六场景零差异

- **WHEN** 执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** 6 场景 0 差异；若 `01-welcome` 有变化，交付说明写明归因与处置
