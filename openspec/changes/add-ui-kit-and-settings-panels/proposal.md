# Change 提案 · add-ui-kit-and-settings-panels（批次 2-A：UI kit 1.0 + 设置 6 页拆分与信息分层）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 2（2026-12-31 按序开工，本批共 3 个 change：**2-A 本篇** / 2-B `refine-gallery-cards-and-sidebar` / 2-C `add-data-self-heal`）。
> 设计依据（`E:\doubao_store\`，只读参考、按 change 摘录）：
> - 《拾帧_设置页整体改造说明.md》§1–§5、§8、§9（**主依据**：六页信息分层、逐页口径、搬迁项）
> - 《拾帧_AI助手接入页改造说明.md》§3–§4（对照说明、主区/高级/连接状态行/客户端入口）
> - 《拾帧_设置页选中态与焦点态修改说明.md》（自绘下拉、焦点环弱化、间距）
> 基线：`feat/pc-local` @ `1701354`（v0.10.1 + 批次 0 守卫 + 批次 1 口径）。
> 定位：**UI 基座（原语 + 自绘下拉 + 焦点环弱化 + 图鉴页）与设置页的物理拆分 + 信息分层**。不改设置项、设置键、默认值、保存逻辑、权限闸与 schema。

---

## ① Why（为什么改）

1. **设置页是最大枢纽**：`SettingsDialog.tsx` 非空 2,768 行（总行 2,887），占 `architecture-baseline.json` 快照第一。批次 3（三模式/挑片台/命令面板）与批次 6（i18n）都要再动设置页——先拆成壳 + 6 个 panel（每个 ≤350 非空行），后续只改 panel 不改壳。
2. **信息密度挡在用户面前**：六页都是「一屏文字墙」，常用设置与技术细节混排；大模型页与 AI 助手接入页是两条独立链路却讲不清；「温度 / 逐项参数」已更名（批次 1）但还没收进编辑表单与高级区。
3. **控件不统一**：原生 `<select>` 在深浅主题下是系统蓝色选中底；输入框聚焦 3px 高对比外发光；按钮 28/32/38 三档高度散落在各文件；弹层焦点管理已有 `useModalFocus` 但没有可复用的 Modal 壳。批次 3+ 需要一套可复用原语（Button / IconButton / Field / Select / Menu / Modal / Toast / SearchInput）。
4. **搬迁项与细节**：配置导出/导入还在「关于」页（按专篇移到「存储位置 → 数据管理与备份恢复」）；自动备份入口未在设置页出现；AI 助手接入页缺连接状态行与客户端入口说明。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/renderer/src/components/ui/` | UI kit 1.0 原语（每文件 ≤350 非空行）：`Button.tsx`（三档高度 sm 28 / md 32 / lg 38 + 变体）、`IconButton.tsx`、`Field.tsx`（Field / FieldRow / SwitchRow）、`Select.tsx`（自绘下拉）、`Menu.tsx`、`Modal.tsx`（`role="dialog"` + `useModalFocus` 壳）、`Toast.tsx`（呈现原语）、`index.ts`。`SearchInput.tsx` 保留原位置并登记为既有原语（改从 `ui/index.ts` 兼容再导出亦可，不强制搬文件） |
| **新增** `src/renderer/src/dev/KitGallery.tsx` + `src/renderer/kit.html` + `src/renderer/src/dev/kit.tsx` | 开发者组件图鉴页：**独立 HTML 入口**（renderer 多页构建），不改 `App.tsx`、不加应用内导航入口；展示每个原语的三档/变体/禁用/焦点/开合状态与下拉选中/悬停态 |
| `electron.vite.config.ts` | renderer 增加多页入口 `kit`（`build.rollupOptions.input`: `index` + `kit`）；CSP 注入对两页均生效 |
| **新增** `src/renderer/src/components/settings/` | 6 个 panel：`AppearancePanel.tsx`、`LlmPanel.tsx`、`AgentPanel.tsx`、`SemanticPanel.tsx`、`StoragePanel.tsx`、`AboutPanel.tsx`；共享件（如 `shared.tsx` 的 Section / InfoHint / Collapsible、`useLlmSettings.ts`、`useAgentAccess.ts` 等 hooks，命名可视实现调整）。每个文件 ≤350 非空行 |
| `SettingsDialog.tsx` | 收敛为壳：dialog 容器 + 左侧 6 tab 导航 + 共享 props / tab 切换 / `initialTab` 行为；非空行从 2,768 降到 **≤350**（降幅 ≥87%）。props 契约（`theme / onChange / skin / onSkin / useCase / onUseCase / thumbQuality / onThumbQuality / folders / library / onNotify / onClose / initialTab`）不变 |
| `src/renderer/src/styles.css` | `--focus-ring` 5 套主题统一 `#8A8E96`（见硬边界与 theme-token delta）；`.input:focus-visible` 改 1px 中性灰描边 + 外发光 10–14%；新增下拉 token `--select-hover` / `--select-selected` / `--select-selected-text`（5 套主题：深/高对比/night 一组，浅/paper 一组）；不改任何现有其他 token 值 |
| `scripts/check-contrast.mjs` | 新增断言：`focus-ring / bg` 与 `focus-ring / panel` ≥ 3.0:1；`select-selected-text / select-selected` ≥ 4.5:1（若某主题 `#8A8E96` 不达 3:1，允许按中性灰微调该主题 `--focus-ring` 并在此记录，断言必须全绿） |
| **搬迁** 配置导出 / 导入 | 从「关于」页整组移到「存储位置」页「数据管理与备份恢复」组；功能、文件内容、IPC 不变；「关于」页不再保留该组 |
| AI 助手接入页（AgentPanel） | 主区：标题「让 AI 助手管理图库」+ 与大模型页的对照说明 + **连接状态行**（新增，三态）+ 总开关「允许外部助手连接拾帧」+ 写入开关「允许整理照片信息」+ 客户端入口（Trae / WorkBuddy / Codex / 其他 MCP 客户端）；高级设置（默认折叠）：MCP 片段 + 复制、旧键 `cunzhao` 提示、本机通信说明、端口/token 说明、换机说明；最近调用保留（空态文案统一「AI 助手」口径） |
| 存储位置页（StoragePanel） | 四组：图库目录与索引缓存 / 缩略图缓存 / 写入照片信息（.xmp）/ **数据管理与备份恢复**（自动备份入口按钮 → 打开现有 `AutoBackupDialog`；配置导出 / 导入（迁入）；图库 zip 备份与恢复仍在侧栏维护菜单，不重复放） |
| 大模型页（LlmPanel） | 三段式：主区（总开关、模型卡片状态徽章与管理按钮、功能分配五能力「标题 + 一句短说明 + 路由下拉 + 能力开关」）→ 高级 / 编辑表单（厂商、显示名、模型名、接口地址、超时（秒）、**回答灵活度**、**单次回答长度上限**、能看图、JSON 模式、API Key 粘贴/保存/清除）→ 细化项（能力与数据去向三条、用量与限额（阈值三输入收进展开）、结果缓存（明细收进展开）、底部链路说明）。字段 / 范围 / 步进 / 留空默认 / 旧值 0.3·1200 按留空 / 保存逻辑全部不变 |
| 外观 / 语义 / 关于 三个 panel | 外观：四组保留，说明合并为每类一句、细节收进提示或展开（专篇 §5.1）。语义：五组（语义模型 / 人像检测模型 / 自动索引 / 分类类目 / AI 作用的照片）按专篇 §5.4 做「主区一句 + 细节进提示/展开」；人像只取 `person` 口径不得越界。关于：版本与更新 / 数据目录 / 诊断日志 / 卸载提示；配置备份组移除 |
| `src/renderer/src/components/HelpDialog.tsx` | 核对设置路径表述（如帮助 FAQ 里「设置 → 关于 → 配置备份」类路径按实际页面更新；其余标签名与批次 1 后一致）；有则改，无则交付说明写 0 处 |
| `src/renderer/src/styles.css` 外无其他样式文件 | 组件级样式如需新增，只允许写进 `styles.css`（不新增 css 文件也行，但不得引入第二份全局样式） |
| `tests/**` | 新增测试（自绘 Select 键盘 / aria 状态逻辑、连接状态行推导、面板关键文案断言等，可抽纯函数/hook 测）；现有 325 用例不删不跳过 |
| `tests/visual/baseline/05-settings.png` | **预期变化**：设置弹层六页重排后默认外观页截图变化 → 人工复核后 `npm run update:screenshots` 更新；其余 5 张场景必须 0 差异 |
| `scripts/architecture-baseline.json` | 施工末尾跑 `--snapshot` 下调（`SettingsDialog.tsx` 大降；只许降不许升，验收核对 diff） |

**明确不做（硬边界）**：

- **不改任何设置项 / 设置键 / 默认值 / 保存逻辑 / 权限闸 / 网关 / 工具 / 审计 / 片段生成 / 语义与检测逻辑**；不改 schema / 依赖 / `package-lock.json`。
- **不新增 IPC、不改 `src/main/**`、`src/preload/**`、`src/shared/types.ts`**（连接状态行的数据完全由现有 `agentAccessGet` + `agentAuditRecent` + SettingsDialog 既有 `library` prop 推导；不得为状态行加 IPC 或改主进程）。
- **不改任何 `architecture-baseline.json` 快照文件的非空行向上**（`SettingsDialog.tsx` 必降；`App.tsx`、`ipc.ts` 等其余快照文件本批不应被改；如确需触碰，只能等量置换或净减）。
- 不改 `theme-token` 里已定案的值（accent 五变量、`--bg`、`--panel`、`--star`、`--success`、`--warn` 等一律不动）；不恢复暖米黄；不引入蓝色高亮；**不做浅色冷白画布**（未获批准）。
- 不做卡片交互、侧栏行样式（2-B）；不做数据自愈（2-C）；不做三模式 / 挑片台 / 项目 / PDF / 命令面板（批次 3/4）。
- 不新建 CSS 动画库、不新增 npm 依赖、不引入图标库以外的组件库（lucide-react 已有）。
- 不新增设置项、不做「图标风格」设置；不改按钮既有变体的视觉语义。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 设置页六 tab 与文件对应（标签/副题已由批次 1 定，勿改）

| id | label | hint | panel 文件 |
| --- | --- | --- | --- |
| `appearance` | 外观 | 主题与界面风格 | `AppearancePanel.tsx` |
| `llm` | 大模型 | 给拾帧内部 AI 接模型服务 | `LlmPanel.tsx` |
| `agent` | AI 助手接入 | 外部助手连接拾帧图库 | `AgentPanel.tsx` |
| `semantic` | 语义搜图 | 本地模型与自动归类 | `SemanticPanel.tsx` |
| `storage` | 存储位置 | 索引、缓存与备份 | `StoragePanel.tsx` |
| `about` | 关于 | 版本、目录与诊断 | `AboutPanel.tsx` |

`SettingsTab` 类型、id、顺序、图标与 `initialTab` 跳转（AI 弹窗「去设置」落 `llm`）全部不变。

### 3.2 六页统一「三段式」（每页都按此组织）

1. **页首一句用途**：说明「这一页是干什么、影响什么」的一句话（如外观页可写「调整拾帧的界面外观与使用方式」）。
2. **主区（默认可见）**：常用项（开关、模型选择、范围选择、状态与结果）+ 每项一句短说明（12px、行高 1.5–1.6）。
3. **高级设置 / 展开区（默认折叠）**：技术细节、阈值、逐项明细；折叠用可访问实现（原生 `<details>/<summary>` 或 `button[aria-expanded]` 控制区块），键盘可达，展开/收起状态在页面内保留（切换 tab 不强求记忆）。

间距口径：功能项之间 10–12px；标题与说明 4–6px；分组之间 16–20px 或低对比分隔线。字号只用 `fs-1/2/3/4`（11 / 12 / 13.5 / 15px）。

### 3.3 逐页改造要点（细节按专篇 §5 执行，以下为验收锚点）

**外观（§5.1）**：四组与选项全部保留（主题 3 项、皮肤 4 套、照片清晰度 4 档、使用方式 2 项）。主区每类只留一句说明：主题「选择后立即生效，下次启动沿用本次选择。」；风格「除「默认」外，其余风格会固定深/浅，上方主题开关对它们不起作用。」；清晰度「只影响瀑布流小图，点开来看的始终是原图。」；使用方式「切换后只调整入口的摆放位置，功能不会减少。」。清晰度与使用方式的细节（自动选档规则、竖构图自动上高清、切换重载并记住偏好；摄影工作台收进侧栏「更多」、用过一次自动回导航）收进 `title` 提示或展开区，**不得删除**。

**大模型（§5.2）**：
- 主区：① 总开关（说明：「默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。」；「本机模型不联网、外部模型才会发送图片」进提示；系统加密不可用红提示保留文案）；② 模型列表（每张卡保留显示名、默认标记、视觉标记、本机/外部标记、Key 状态徽章，以及测试 / 设为默认 / 编辑 / 删除按钮；**厂商 / 协议 / 模型名 / 接口地址等明细收进编辑表单**，主区留一行可辨识模型名；http/https 警告逻辑与文案保留）；③ 功能分配五能力行：标题 + 一句短说明 + 路由下拉（跟随默认 / 指定模型）+ 能力开关：
  | 能力 id | 标题 | 短说明 |
  | --- | --- | --- |
  | `photo.quality` | 照片质量评分 | 给构图、曝光、色彩、清晰度打分并写一句总评。 |
  | `photo.advice` | 后期优化建议 | 针对一张照片给出修图方向、参数调整和风格参考。 |
  | `photo.smartFilter` | 智能筛选 | 用一句话描述想挑什么图，AI 从一批里选出来并说明理由。 |
  | `photo.socratic` | 读片对话 | 对着照片提问，AI 先反问引导，最多两轮再讲解。 |
  | `photo.autoTag` | AI 分类（自定义模型） | 让当前模型判断照片属于哪个类目；默认分类仍走本机零样本。 |
  - 状态行（一次最多 N 张 / 当前模型·额度 / 模型看不了图等）作为 11–12px 次要说明保留；自动归类路由的补充说明进提示。
- 高级 / 编辑表单：厂商预设、显示名、模型名、接口地址、超时（秒）、**回答灵活度**（说明：「越低越稳定，越高越有变化；评分与后期建议这类场景建议保持较低灵活度。」占位「评分 0.2 / 研读 0.65」）、**单次回答长度上限**（说明：「限制模型一次最多生成多少内容；不是照片数量，也不是固定生成字数。」占位「评分 400 / 建议 800」）、能看图、支持 JSON 模式；API Key 粘贴 / 保存 / 清除在编辑表单内。**字段名、范围（0–2 步进 0.05；16–32000 步进 64；超时 5–300）、留空默认、旧值 0.3 / 1200 按留空、保存/重试/超时/配额/缓存逻辑不动**。
- 能力与数据去向：三条（语义/人像本机不上传；自动归类默认本机零样本、自定义模型最多上传 12 张；评分/建议/筛选/研读跟模型分配）保留，外发/本机标识保留。
- 用量与限额：主区保留今日已用（张）+ 进度条 + 熔断提示 + 「重置今日用量」；三阈值输入（单次提醒 5–50 默认 10、今日提醒 20–200 默认 50、今日上限 50–500 默认 100）收进展开区；说明三条（只统计外部、本机不计、达到上限需等次日 0 点或重置）保留。
- 结果缓存：主区保留条数、命中次数、「清除缓存」；各能力明细收进展开区；三条失效说明保留（重复评分复用、改照片/换模型失效、批量评分整批匹配）。
- 底部链路说明：支持 OpenAI 兼容与 Anthropic；请求在主进程发出、界面拿不到密钥和原图；本机/外发标识一致。

**AI 助手接入（§5.3）**：
- 主区：① 页面标题「让 AI 助手管理图库」；② 一段对照说明：「这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。」；③ **连接状态行**（见 3.4）；④ 总开关「允许外部助手连接拾帧」（说明：「打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。」）；⑤ 写入开关「允许整理照片信息」（说明：「允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。」关闭时提示：「当前仅可查看和搜索；整理类操作会被拒绝。」）；⑥ 客户端入口（Trae / WorkBuddy / Codex / 其他支持 MCP 的客户端各一句，见专篇 §4.3；配置片段统一放高级设置）。
- 高级设置（默认折叠）：MCP 配置片段 `<pre>` + 复制按钮（复制成功反馈沿用「已复制」）；旧配置提示（键名 `cunzhao`，0.10.0 起 `framepick`，不出现旧中文产品名）；本机通信说明（只在这台电脑内部通信、不经过互联网；关闭开关不再监听）；端口与 token（每次启动重新生成、客户端配置不用改、token 不显示在界面）；换机说明（片段含本机安装路径，另一台电脑需重新打开本页复制）；审计错误人话化，原始错误码（`disabled / forbidden / unknown_tool / invalid_params / not_found / timeout / internal`）放 tooltip 或详情。
- 最近调用（审计列表）：字段不变（时间、工具名、成功/失败、耗时；悬停参数摘要与错误）；空态文案统一为「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；成功/失败颜色沿用现有（无蓝色）。
- **不改**：`snippet.ts` 片段格式与复制 IPC、`agent:access:*`、`agent:audit:recent`、权限闸、网关、13 工具、审计。**不新增 IPC**。

**3.4 连接状态行（新增，零 IPC）**

数据来源：现有 `agentAccessGet()`（`enabled / allowWrite`）、现有 `agentAuditRecent()`（最近 20 条，取第一条 `ok: true` → 时间 + 工具名）、SettingsDialog 既有 `library: string | null` prop（是否已打开图库）。不新增 IPC、不联网、不显示 token / 端口。

| 条件 | 状态行显示 |
| --- | --- |
| `enabled === false` | 未开放外部连接 |
| `enabled === true` 且 `library === null` | 已开启，但需要先打开一个图库 |
| `enabled === true` 且已打开图库 | 本机连接已就绪 · 最近一次成功调用：`HH:mm` + 工具名（无成功记录时「还没有调用记录」） |

状态行位置在主区说明之后、总开关之前；`aria-live="polite"` 可选（不得依赖颜色单独表达）。

**语义搜图（§5.4）**：五组保留——语义模型（列表/中文强度/速度/已索引 x/总数/切换或下载并使用；主区一句「语义搜图与找相似用本机模型完成，照片不上传。」；换模型不删旧索引但需重建、SigLIP 2 中文弱建议小范围对比 → 提示）、人像检测模型（状态 已就绪/未导入、可选·约 43 MB、选择文件/移除；主区一句「不导入也能用人像工作台，跑过一次自动归类后会按「人像」类目粗筛；导入专用检测模型后判断更精确。」；只取 `person` 的范围约束与兼容边界保留；模型来源 Xenova/detr-resnet-50 → 提示）、自动索引（开关；一句「空闲且插电后自动开始，你一操作就暂停。」；细节 2 分钟 / 每批 16 张 / 2 线程 / 手动点侧栏一次跑完 → 提示）、分类类目（列表、改名/删除、新增；主区一句「管理自动归类使用的摄影分类」；上限 30、12 字、按图库隔离、改名同步、删除保留手动同名标签、至少保留一个 → 提示保留）、AI 作用的照片（星级范围默认 ★★★、文件夹范围、范围计数、说明：「只处理达到这个星级的照片，没标星的算不达标」「不选就是所有文件夹」「范围内的照片才会出现 AI 按钮；已有的评分和笔记照常能看」）。

**存储位置（§5.5）**：四组——图库目录与索引缓存（只读路径 + 更改位置… + 放回图库目录（仅不同目录时）+ 立即生效/迁移说明「只移动索引和缩略图，原图不动；索引大时要等一会儿，期间不要关闭程序」）、缩略图缓存（三档统计 260/720/1440、高清上限 不限/1/2/5/10 GB 默认 2 GB、清理高清缓存、全部重建；影响说明全部保留：只删 1440 档、重建后首次浏览重新生成、任何清理不动原图；确认/回执保留）、写入照片信息（.xmp）（启用写入 .xmp（默认关）、忽略外部修改（仅启用后可用）、导出全部 XMP、检查外部修改；「只写人的判断，不写 AI 评分」「开启后导入新照片会读取同名 XMP」保留）、**数据管理与备份恢复**（① 自动备份入口按钮 → 打开现有 `AutoBackupDialog`（不改其表单）；说明「自动备份只打包图库数据文件（标签、评分、备注、文件夹、堆叠），不含原图与缩略图，体积很小」；② 配置导出 / 导入（从关于页迁入，整组搬，按钮文案、回执、「重新载入界面」按钮行为不变）；③ 一句边界：图库 zip 备份与从备份恢复仍在侧栏维护菜单，设置页不重复放；XMP 导出见上组）。

**关于（§5.6）**：版本与更新（拾帧 + 版本号；检查更新/检查中…/重启安装与全部状态文案保留）、数据目录（图库目录、索引与缩略图（不同时）、应用设置、AI 模型 + 打开目录按钮与空态）、诊断日志（导出诊断日志、打开日志目录；说明「出问题时导出脱敏运行日志压缩包；不含照片、图库路径、API Key 与数据库文件」）、保留卸载提示（「卸载拾帧不会删除以上任何文件。整理成果（标签、分类、笔记、评分）保存在图库索引里，备份图库目录就等于备份了全部整理结果。」）。**配置备份组已迁出，「关于」页不得再出现该组**。

### 3.5 UI kit 1.0 契约（最低要求）

| 原语 | 契约 |
| --- | --- |
| `Button` | `variant: 'primary' \| 'ghost' \| 'danger' \| 'danger-solid'`（对应现有 `.btn*` 变体）、`size: 'sm' \| 'md' \| 'lg'` → 高度 **28 / 32 / 38**（与现有 `.btn-sm / .btn / .btn-lg` 一致，**不得出现第 4 档高度**）；`icon?: ReactNode`；其余透传原生 button 属性 |
| `IconButton` | 方形三档（28 / 32 / 38，与 Button 同档），必须 `aria-label`；ghost 风格；用于设置页图标按钮与模型卡片操作 |
| `Field` / `FieldRow` / `SwitchRow` | 表单行：标题 + 说明（12px、行高 1.5–1.6）+ 控件；`SwitchRow` 统一「标题 + 说明 + 开关（`aria-pressed`）」的既有开关写法（沿用现有 `button[aria-pressed]` 结构，不换成原生 checkbox） |
| `Select`（自绘下拉） | 受控 `value/onChange/options({value,label,disabled?})`；`aria-haspopup="listbox"`、`aria-expanded`、`aria-selected`、`role="option"`；键盘 ↑↓ / Enter（确认）/ Esc（关闭并归还焦点）/ Home / End；打开时焦点落到当前项；点击外部关闭；面板 `--panel-2`/`--panel-3` 底 + `--border` 细边框 + 既有圆角/阴影 token；选中项底/字与悬停底用新 token（见 theme-token）；**替换设置页全部 3 处原生 `<select>`（`SettingsDialog.tsx` 原 986 / 1759 / 2401 行附近：路由下拉等）**，选项、默认值、保存逻辑不变 |
| `Menu` | 弹出菜单原语（可复用 `Select` 的定位与键盘逻辑）；本批若设置页无自然落点，至少在图鉴页展示并被后续批次使用（不强行造菜单） |
| `Modal` | 壳：`role="dialog"` + `aria-modal="true"` + `useModalFocus`（焦点循环与归还）+ Esc/遮罩关闭回调 + 标题语义；不强制把设置页或既有弹层全部迁移到它（避免大面积回归）；本批用于设置页内的编辑弹层（若某编辑表单现为内联则维持内联，不强行弹窗化） |
| `Toast` | 呈现原语或 `useToast`：不改现有 `App.tsx` 的 toast 调用路径；本批用于设置页内操作反馈的可选统一（若成本高，仅提供组件 + 图鉴页示例，设置页沿用现有 `onNotify`） |
| `SearchInput` | 既有组件（`components/SearchInput.tsx`）登记为 UI kit 原语，样式与其余原语一致（focus 弱化由全局 token 生效）；不强制搬文件 |

自绘下拉颜色（**只用中性灰**，不得出现系统蓝或强调色底）：

| token | 深色 / night / 高对比 | 浅色 / paper |
| --- | --- | --- |
| `--select-hover` | `#2E2E2E` | `#F1F2F4` |
| `--select-selected` | `#3A3A3A` | `#E7E9EC` |
| `--select-selected-text` | `#F0F0F0` | `#1C1C1E` |

### 3.6 焦点环弱化（theme-token）

- `--focus-ring` 五套主题（`:root`、`[data-theme='light']`、`[data-skin='night']`、`[data-skin='paper']`、`[data-skin='contrast']`）统一改为 `#8A8E96`。
- 全局 `:where(button, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }` **保留 2px 与 offset**（a11y 硬约束）。
- `.input:focus-visible`：`outline: none` 保留；改为 `border-color: var(--focus-ring)`（或等价 1px 中性灰描边）+ `box-shadow: 0 0 0 3px color-mix(in srgb, var(--focus-ring) 12%, transparent)`（10–14% 区间内取值，统一一个值）；不再使用 `--accent-strong` 22% 的 3px 高对比光晕。
- 鼠标点击不出现焦点环（`:focus-visible` 语义不变）。
- `check-contrast.mjs` 追加断言（见 ②）；`#8A8E96` 对 `--bg` `#FAF6EE` 对比约 3.04:1、对 `#171818` 约 5.4:1、对 `#0A0A0A` 更高；若某皮肤的 `--panel` 上不足 3.0，允许把该皮肤（或全部）`--focus-ring` 微调为保持中性灰的更深/更浅一档并记录在交付说明，**断言全绿为最终标准**。

### 3.7 开发者组件图鉴页

- 入口：`src/renderer/kit.html` → `src/renderer/src/dev/kit.tsx` → `KitGallery.tsx`；`electron.vite.config.ts` renderer 多页（`input: { index, kit }`）；构建后 `out/renderer/kit.html` 存在。
- 内容：Button（4 变体 × 3 档 × 禁用）、IconButton、Field/FieldRow/SwitchRow、Select（收起 / 展开 / 选中 / 悬停注释）、Menu、Modal 触发示例、Toast 示例、SearchInput 示例、焦点环样例；可切换深/浅主题预览（可选，用 `document.documentElement.dataset.theme`）。
- 不接 IPC / 不依赖图库；不进入 App 主界面（无导航入口、不改 App.tsx）。
- 访问方式写进 `src/renderer/src/dev/KitGallery.tsx` 顶部注释：`npm run build` 后打开 `out/renderer/kit.html`，或 dev 下访问 `/kit.html`。

---

## ④ Acceptance Criteria（验收标准 · 13 条）

1. **拆分与行数**：`SettingsDialog.tsx` 非空行 ≤350（原 2,768，降幅 ≥87%）；`components/settings/` 与 `components/ui/` 下每个非测试文件 ≤350 非空行（`check:architecture` R3）；`architecture-baseline.json` 经 `--snapshot` 更新后 diff **只有下降、无上调**。
2. **架构守卫四规则全绿**：R1 无环、R2 依赖方向（renderer 不引 main/node）、R3 行数、R4 禁用词 0。
3. **设置功能零损失**：6 个 tab 与全部设置项 / 控件 / 按钮 / 输入仍在且可用；`src/main/**`、`src/preload/**`、`src/shared/**`、`electron.vite.config.ts` 之外的配置无改动；未改设置键 / 默认值 / 保存逻辑；`npm test` 全过（≥55 文件 / ≥325 用例 + 新增）。
4. **三段式与折叠落地**：六页均具备「页首一句用途 → 主区 → 高级设置折叠（默认折叠）」；折叠键盘可达；`③ 3.3` 与 3.4 中所有「保留 / 不得删除」的关键说明逐条可查（验收按清单 grep 抽查：加密不可用提示、http/https 警告、五能力状态行、额度三条、缓存三条、13=7+6 边界句、旧键 `cunzhao`、端口/token 每次重启、换机说明、错误码详情、换模型需重建、SigLIP2 中文弱、自动索引 2 分钟/16 张/2 线程、分类上限 30/12 字、XMP 只写人的判断、缩略图三档/上限默认 2 GB/清理仅 1440/重建全删、诊断包不含照片/路径/Key/DB、卸载提示）。
5. **UI kit 原语齐全**：`components/ui/` 内 Button / IconButton / Field / Select / Menu / Modal / Toast 文件与导出索引存在；设置页使用 Button / IconButton / Field（或 SwitchRow）/ Select；按钮高度仅 3 档（28 / 32 / 38，grep/评审确认无第 4 档）。
6. **自绘下拉**：`SettingsDialog` 与 `components/settings/` 内**无原生 `<select>`**（grep 0 命中）；下拉选中/悬停为 3.5 的中性灰 token（无蓝/强调色底）；↑↓ / Enter / Esc 可用；`aria-selected` / `aria-expanded` 存在；点击外关闭。（至少 1 个单元测试覆盖键盘状态机或等价逻辑）
7. **焦点环弱化**：五个主题块 `--focus-ring: #8A8E96`（或按 3.6 记录的微调值）；全局 `:focus-visible` 仍有 `outline` + `outline-offset`；`.input:focus-visible` 为 1px 中性描边 + 10–14% 外发光；`check:contrast` 新断言全绿。
8. **迁移与文案**：配置导出/导入在「存储位置」页且功能不变（导出/导入按钮、回执、重新载入按钮仍在）；「关于」页无「配置导出 / 导入配置」；HelpDialog 无过时的「关于 → 配置备份」类路径（有则改，0 处）；AgentPanel 主区有标题「让 AI 助手管理图库」、对照说明、连接状态行、总开关「允许外部助手连接拾帧」、写入开关「允许整理照片信息」、客户端入口；高级折叠内有片段 + 复制 + 旧键提示 + 本机通信 + 端口/token + 换机说明；空态文案统一「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」。
9. **零 IPC 边界**：`git diff` 不含 `src/main/**`、`src/preload/**`、`src/shared/types.ts`；连接状态行三态与最近成功调用完全由现有接口 + `library` prop 推导；界面不出现 token / 端口实际值；无网络请求。
10. **大模型页**：展示名仍为「回答灵活度」「单次回答长度上限」（带 title/说明），技术字段与 API Key 在编辑表单内；主区含总开关、模型卡片（状态徽章 + 测试/默认/编辑/删除）、五能力行（标题+短说明+路由下拉+开关）；用量阈值与缓存明细在展开区；字段 / 范围 / 步进 / 留空默认 / 旧值按留空 / 保存逻辑无变化（`config.test.ts` 等全过）。
11. **视觉回归**：`npm run build` 后 `check:screenshots` 预期**仅 `05-settings`** 变化；逐张复核差异来源是本次重排（不得有其它场景变化；有则查明还原）；`npm run update:screenshots` 后 `git status` 仅 `tests/visual/baseline/05-settings.png` 变化；复跑 6 场景 0 差异。
12. **图鉴页可用**：`npm run build` 后 `out/renderer/kit.html` 存在；打开后无控制台错误（交付说明给出打开方式与自测截图/记录）。
13. **全套回归与交付**：`typecheck`、`test`（≥55 文件 / ≥325 用例）、`check:contrast`、`check:ui-guards`、`check:icon`、`check:architecture`、`check:screenshots`、`build` 全过；真机走查：六页逐页、键盘 Tab 顺序、下拉键盘操作、折叠开合、深浅两主题可读、AI 助手页开关与状态行、存储位置页自动备份与配置导入导出、关于页；交付说明列出改动文件、六页行数前后对比、快照 diff、截图基线说明、走查记录；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：不改任何联网路径与模型调用逻辑；连接状态行不联网、不新增 IPC。
- II 用户数据：设置键、默认值、持久化格式均不动；配置导入导出文件内容与语义不变（只换位置）。
- III 迁移：无 schema / appId / 存储键 / 备份格式变更；无迁移步骤。
- IV 验证：架构守卫、测试、对比度、UI 守卫、视觉回归全绿；05-settings 基线更新有据可查。
- V 本地优先：零新增依赖；不引入外部组件库/动画库；图鉴页为本地静态入口。
