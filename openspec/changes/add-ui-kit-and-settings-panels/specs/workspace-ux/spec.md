# Delta 规格 · workspace-ux（add-ui-kit-and-settings-panels）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工。设置页物理拆分与信息分层；不改设置项、保存逻辑或交互语义。

---

## ADDED Requirements

### Requirement: 设置页六面板物理拆分

`SettingsDialog.tsx` SHALL 收敛为壳（dialog 容器 + 左侧 6 tab 导航 + tab 状态 + `initialTab` 跳转 + 公共 props 透传 + `onClose`）；六页内容 SHALL 拆入 `src/renderer/src/components/settings/` 的 6 个 panel 文件（`AppearancePanel` / `LlmPanel` / `AgentPanel` / `SemanticPanel` / `StoragePanel` / `AboutPanel`）及按需拆分的共享子组件 / hooks。`SettingsDialogProps` 契约与 `SettingsTab` 类型、id、顺序、图标、数量（6 个）SHALL 保持不变；`App.tsx` 调用处不动。

行数上限：`SettingsDialog.tsx` 非空行 SHALL ≤350（原 2,768，降幅 ≥87%）；`components/settings/**` 与 `components/ui/**` 下每个非测试文件非空行 SHALL ≤350（architecture 守卫 R3）；`scripts/architecture-baseline.json` 只许下调，不得上调任何条目。

#### Scenario: 拆分后行为不变

- **WHEN** 打开设置弹层并切换 6 个 tab
- **THEN** 每个 tab 的全部设置项 / 控件 / 按钮 / 输入可正常操作且保存行为与拆分前一致；`npm run typecheck` / `npm test` / `npm run build` 通过；`npm run check:architecture` 全绿

### Requirement: 六页三段式信息分层

每个 panel SHALL 按「页首一句用途 → 主区（常用项，默认可见）→ 高级设置 / 展开区（技术细节，默认折叠）」组织；折叠 SHALL 键盘可达（原生 `<details>/<summary>` 或 `button[aria-expanded]`），SHALL NOT 用 `aria-hidden` / `inert` 隐藏交互控件。功能项间距 10–12px、标题与说明 4–6px、分组 16–20px；说明文字 12px、行高 1.5–1.6；字号只用 `fs-1/2/3/4`。

信息分层 SHALL NOT 删除任何既有说明信息：以下关键信息必须仍可在主区、`title` 提示或展开区找到——

- 大模型：系统加密不可用提示；外部模型 http/https 校验警告；五能力状态行（一次最多 N 张 / 当前模型 · 额度 / 模型看不了图）；额度三条（只统计外部、本机不计、达上限等次日 0 点或重置今日用量）；缓存三条（重复评分复用、改照片/换模型失效、批量评分整批匹配）；两条链路独立说明；模型技术字段（厂商、显示名、模型名、接口地址、超时 5–300、回答灵活度 0–2 步进 0.05 留空推荐、单次回答长度上限 16–32000 步进 64 留空推荐、能看图、JSON 模式）与 API Key 管理在编辑表单 / 高级区；
- AI 助手接入：13 工具 = 7 读 + 6 写；只改图库索引（星级/旗标/标签/文件夹/备注/智能文件夹）；不动磁盘原图、不写 XMP、不进撤销栈、每次调用有审计；不提供导入/同步/删除/导出/文件读写/LLM；旧配置键 `cunzhao` 提示（0.10.0 起 `framepick`）；本机通信说明；端口与 token 每次启动重新生成且不显示；换机说明（含本机安装路径）；错误码（disabled / forbidden / unknown_tool / invalid_params / not_found / timeout / internal）保留在详情；
- 语义搜图：换模型不删旧索引但需重建、SigLIP 2 中文分类偏弱建议小范围对比；人像只取 `person` 的范围约束与兼容边界（不得出现车辆/动物/家具/通用物体承诺）；模型来源提示；自动索引 2 分钟 / 每批 16 张 / 2 线程 / 手动一次跑完；分类类目上限 30、名称 ≤12 字、按图库隔离、改名同步、删除保留手动同名标签、至少保留一个；AI 作用范围的星级/文件夹/计数口径与「没标星的算不达标」；
- 存储位置：只移动索引与缩略图、原图不动、索引大时要等一会儿且期间不要关闭程序；缩略图三档 260/720/1440、高清上限默认 2 GB（不限/1/2/5/10 GB）、清理只删 1440 档、重建三档全删按需重生、任何清理不动原图；XMP 只写人的判断不写 AI 评分、忽略外部修改（仅启用后可用）、开启后导入新照片会读取同名 XMP；自动备份只打包图库数据文件、不含原图与缩略图；
- 关于：脱敏诊断日志不含照片/图库路径/API Key/数据库文件；卸载提示原文（卸载拾帧不会删除以上任何文件……备份图库目录就等于备份了全部整理结果）。

#### Scenario: 逐页三段式与折叠

- **WHEN** 打开设置任一页
- **THEN** 页首有一句用途；常用项在主区直接可见；「高级设置」折叠默认收起且可键盘展开；上列关键说明逐项可查（`grep` 抽查）

### Requirement: 配置导出导入迁移至存储位置页

「配置导出 / 导入」整组 SHALL 从「关于」页移到「存储位置」页的「数据管理与备份恢复」组（功能、文件内容、回执、「重新载入界面」按钮行为不变）；「关于」页 SHALL NOT 再保留该组。存储位置页该组 SHALL 提供自动备份入口按钮（打开现有 `AutoBackupDialog`，不重做其表单）与边界说明（图库 zip 备份 / 从备份恢复仍在侧栏维护菜单，XMP 导出在「写入照片信息」组）。`HelpDialog` 中过时的设置路径表述 SHALL 同步更新（0 处过时）。

#### Scenario: 搬迁后功能不变

- **WHEN** 在「设置 → 存储位置 → 数据管理与备份恢复」点击「导出配置」/「导入配置」/「自动备份」
- **THEN** 导出的配置文件与行为与原「关于」页一致；自动备份打开既有 `AutoBackupDialog`；「关于」页无配置备份按钮；帮助中无「关于 → 配置备份」类路径

### Requirement: 大模型页主区 / 高级分层

大模型页 SHALL 按专篇 §5.2 分层：主区包含总开关、模型列表卡片（状态徽章 + 测试/设为默认/编辑/删除）、功能分配五能力行（标题 + 一句短说明 + 路由下拉 + 能力开关；短说明口径：质量评分「给构图、曝光、色彩、清晰度打分并写一句总评。」/ 后期优化建议「针对一张照片给出修图方向、参数调整和风格参考。」/ 智能筛选「用一句话描述想挑什么图，AI 从一批里选出来并说明理由。」/ 读片对话「对着照片提问，AI 先反问引导，最多两轮再讲解。」/ AI 分类「让当前模型判断照片属于哪个类目；默认分类仍走本机零样本。」）；厂商、模型名、接口地址、超时、回答灵活度、单次回答长度上限、能看图、JSON 模式与 API Key 收进编辑表单 / 高级区；用量三阈值与各能力缓存明细收进展开区；能力与数据去向三条、用量与限额说明、结果缓存说明、底部链路说明保留。展示名仍为「回答灵活度」「单次回答长度上限」；字段、范围、步进、留空默认、旧值 0.3/1200 按留空、保存/重试/超时/配额/缓存逻辑 SHALL NOT 改变。

#### Scenario: 字段与保存行为不变

- **WHEN** 编辑任一模型并保存
- **THEN** 写出的配置仍为 `temperature` / `maxOutputTokens` 等原字段；`src/main/llm/config.test.ts` 等既有测试全过；主区不出现「温度」「单次回复长度」旧展示名

### Requirement: AI 助手接入页主区与高级折叠

AI 助手接入页 SHALL 按专篇 §5.3 分层：主区依次为页面标题「让 AI 助手管理图库」、与大模型页的对照说明（「这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。」）、连接状态行、总开关「允许外部助手连接拾帧」、写入开关「允许整理照片信息」、客户端入口（Trae / WorkBuddy / Codex / 其他支持 MCP 的客户端各一句）；高级设置默认折叠：MCP 配置片段与复制、旧配置键提示、本机通信说明、端口与 token 说明、换机说明；最近调用（审计列表）保留，空态文案「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；错误码保留在 tooltip / 详情。布局 SHALL NOT 新增 IPC 或联网上报；片段生成 / 复制 / 权限 / 网关 / 审计逻辑不变。

**连接状态行**（零 IPC）：数据只来自现有 `agentAccessGet()`、`agentAuditRecent()` 与既有 `library: string | null` prop；SHALL NOT 显示 token 或端口实际值。

| 条件 | 显示 |
| --- | --- |
| `enabled === false` | 未开放外部连接 |
| `enabled === true` 且 `library === null` | 已开启，但需要先打开一个图库 |
| `enabled === true` 且已打开图库 | 本机连接已就绪 · 最近一次成功调用：时间 `HH:mm` + 工具名（无成功记录时「还没有调用记录」） |

#### Scenario: 状态行三态与零 IPC

- **WHEN** 分别切换总开关、关闭/打开图库后查看 AI 助手接入页
- **THEN** 状态行按上表显示；「最近一次成功调用」取自最近 20 条审计中第一条成功记录；`git diff` 不含 `src/main/**`、`src/preload/**`、`src/shared/types.ts`

## MODIFIED Requirements

### Requirement: 视觉回归基线随预期文案变化更新

批次 2-A 重排设置弹层后，**仅 `05-settings` 场景** SHALL 发生预期变化；其余 5 个场景（`01-welcome`、`02-empty-library`、`03-gallery`、`04-lightbox`、`06-pick-delivery`）SHALL 保持 0 差异。更新基线须显式执行 `npm run update:screenshots` 并人工复核 `05-settings.diff`，确认差异来自设置页重排；若出现其它场景变化，SHALL NOT 直接更新基线，须查明原因并还原。

#### Scenario: 仅设置场景变化

- **WHEN** 完成批次 2-A 后执行 `npm run build` 与 `npm run check:screenshots`
- **THEN** 仅 `05-settings` 报差异；`npm run update:screenshots` 后 `git status` 仅 `tests/visual/baseline/05-settings.png` 变化；复跑 6 场景 0 差异
