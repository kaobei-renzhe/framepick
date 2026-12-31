# 施工单 · add-ui-kit-and-settings-panels（批次 2-A：UI kit 1.0 + 设置 6 页拆分与信息分层）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（尤其 §② 硬边界与 §③ 目标口径）与五份 specs delta。
> 基线：HEAD = `1701354`（工作区应干净）。
> 原则：**只做 UI 基座与设置页拆分/信息分层**；不改设置项、设置键、保存逻辑、权限闸与 schema；不改 `src/main/**`、`src/preload/**`、`src/shared/types.ts`（零新增 IPC）。拿不准就先停下来回报。
> 行数红线（`architecture-baseline.json` 的 R3 ratchet）：**快照内文件非空行只许降不许涨**（含 `SettingsDialog.tsx` 2768、`App.tsx` 2492、`ipc.ts` 1601 等）；**新文件（非测试）非空行 ≤350**。本批不应触碰 `App.tsx` / `ipc.ts` 等其它快照文件。

---

## ⓪ 施工前确认

- [ ] **T1 · 现状登记**：记录 `npm run stats` / `npm run check:architecture` 输出；抄录 `SettingsDialog.tsx` 当前非空行（2768）与 `TABS` 6 项；确认工作区干净、HEAD = `1701354`。完成条件：不改代码。

## ① UI kit 1.0 与设计 token

- [ ] **T2 · 原语目录与导出**：新建 `src/renderer/src/components/ui/`，每个原语一个文件（≤350 非空行），`index.ts` 统一导出。`SearchInput.tsx` 保留原位置并在 `index.ts` 兼容再导出/登记（不强制搬文件、不改调用点）。完成条件：目录与导出存在；无业务依赖（不 import store/ipc/main 相关）。
- [ ] **T3 · Button / IconButton**：`Button` 支持 `variant: primary | ghost | danger | danger-solid`、`size: sm | md | lg` → 高度 **28 / 32 / 38**（不得出现第 4 档）；`IconButton` 方形同三档、必填 `aria-label`；沿用现有 `.btn*` 视觉，`focus-visible` 走全局 token。完成条件：组件可被设置页替换使用；图鉴页将展示全部变体/档位/禁用态。
- [ ] **T4 · Field / FieldRow / SwitchRow**：`Field`（label + 说明 + 控件）；`FieldRow`（左侧标题+说明 12px 行高 1.5–1.6 / 右侧控件，说明不挤控件）；`SwitchRow` 沿用现有 `button[aria-pressed]` 开关写法（不换原生 checkbox）；间距按 proposal 3.2（功能项 10–12px、标题与说明 4–6px、分组 16–20px）。完成条件：设置页各 panel 使用原语渲染表单行；无视觉回归以外的行为变化。
- [ ] **T5 · Select（自绘下拉）**：受控组件（`value/onChange/options({value,label,disabled?})`、`aria-label`/`id` 透传）；`aria-haspopup="listbox"` + `aria-expanded` + `aria-selected` + `role="option"`；键盘 ↑↓ / Enter / Space / Esc（关闭并归还焦点到 trigger）/ Home / End；打开时焦点落当前项；点击外部关闭；面板用 `--panel-2`/`--panel-3` + `--border` + 既有圆角/阴影 token；选中项/悬停底色用 3.5 的新 token（不得写死蓝色或 accent 底）。**替换设置页全部 3 处原生 `<select>`**（原 `SettingsDialog.tsx` 986 / 1759 / 2401 附近；选项、默认值、onChange 行为逐一对齐原逻辑）。完成条件：设置页范围内原生 `<select>` 0 处；键盘可完成选择；`aria-selected` 正确。
- [ ] **T6 · Menu**：弹出菜单原语（可复用 Select 的定位/键盘逻辑）；若设置页无自然落点，只在图鉴页展示，不强行造菜单。完成条件：原语与导出存在。
- [ ] **T7 · Modal 壳**：`role="dialog"` + `aria-modal="true"` + `useModalFocus`（焦点循环与归还）+ Esc/遮罩关闭回调 + 标题语义；不强制迁移既有全部弹层（避免大范围回归）；设置页内若有编辑弹层用它，若现有编辑表单是内联则保持内联。完成条件：`check:ui-guards` 的 role="dialog" 守卫通过；图鉴页有示例。
- [ ] **T8 · Toast 原语**：提供 Toast 呈现组件或 `useToast`（不改 `App.tsx` 现有 toast 调用路径）；图鉴页有示例；设置页可继续用 `onNotify`。完成条件：原语存在且不影响既有 toast。
- [ ] **T9 · 设计 token（styles.css + check-contrast）**：
  - `--focus-ring` 五个主题块统一 `#8A8E96`；
  - `.input:focus-visible`：保留 `outline: none`，改 1px 中性灰描边（`var(--focus-ring)`）+ 外发光 `color-mix(in srgb, var(--focus-ring) 12%, transparent)`（10–14% 内取一个统一值）；不再用 `--accent-strong` 22% 3px；
  - 新增 `--select-hover` / `--select-selected` / `--select-selected-text`：深/night/contrast 用 `#2E2E2E / #3A3A3A / #F0F0F0`，浅/paper 用 `#F1F2F4 / #E7E9EC / #1C1C1E`；
  - 全局 `:focus-visible` 的 `outline: 2px solid var(--focus-ring); outline-offset: 2px` 保留；
  - `scripts/check-contrast.mjs` 追加断言：`focus-ring/bg ≥ 3.0`、`focus-ring/panel ≥ 3.0`、`select-selected-text/select-selected ≥ 4.5`；若 `#8A8E96` 在某主题不足 3:1，按中性灰微调该主题值并在交付说明记录（断言必须全绿）。
  - 完成条件：`npm run check:contrast` 全绿；未改其它既有 token 值。
- [ ] **T10 · 组件图鉴页**：新建 `src/renderer/kit.html` + `src/renderer/src/dev/kit.tsx` + `src/renderer/src/dev/KitGallery.tsx`；`electron.vite.config.ts` renderer 增加多页入口（`index` + `kit`）；展示 Button（4 变体 × 3 档 × 禁用）/ IconButton / Field / FieldRow / SwitchRow / Select（收起/展开/选中/悬停说明）/ Menu / Modal 示例 / Toast 示例 / SearchInput / 焦点环样例；不接 IPC、不依赖图库；**不改 `App.tsx`**；文件头部注释写访问方式（build 后 `out/renderer/kit.html`；dev 下 `/kit.html`）。完成条件：`npm run build` 后 `out/renderer/kit.html` 存在；打开无控制台报错（自测记录写入交付说明）。

## ② 设置页物理拆分（六 panel + 壳）

- [ ] **T11 · 拆分骨架**：把 `SettingsDialog.tsx` 拆为「壳 + 6 panel + 共享 hooks/子组件」：
  - 壳保留：dialog 容器、左侧 6 tab 导航、`SettingsTab` 类型、当前 tab 状态、`initialTab` 跳转、公共 props 透传、`onClose`；
  - `src/renderer/src/components/settings/AppearancePanel.tsx`、`LlmPanel.tsx`、`AgentPanel.tsx`、`SemanticPanel.tsx`、`StoragePanel.tsx`、`AboutPanel.tsx`；
  - 共享件（如 `shared.tsx` 的 `Section` / `InfoHint` / `Collapsible`，`useLlmSettings.ts` / `useAgentAccess.ts` 等）按需拆文件，**每个文件 ≤350 非空行**；
  - `SettingsDialogProps` 契约不变（`theme / onChange / skin / onSkin / useCase / onUseCase / thumbQuality / onThumbQuality / folders / library / onNotify / onClose / initialTab`），`App.tsx` 调用处不动。
  - 完成条件：先做**纯搬迁、不改行为**，`typecheck` + `test` + `build` 通过；`npm run stats` 记录每文件非空行（`SettingsDialog.tsx` ≤350、各 panel/子组件 ≤350）。
- [ ] **T12 · 三段式与折叠原语**：六页统一「页首一句用途 → 主区 → 高级设置折叠（默认折叠）」。折叠实现用可访问方式（原生 `<details>/<summary>` 或 `button[aria-expanded]` 控制区块；键盘可达；不得用 `aria-hidden`/`inert` 隐藏任何可交互控件）；六页间距按 proposal 3.2 落地。完成条件：六页都能看到「高级设置」折叠入口且默认收起；`check:ui-guards` 通过。
- [ ] **T13 · AppearancePanel（§5.1）**：四组与全部选项保留（主题 3 / 皮肤 4 / 清晰度 4 / 使用方式 2）；主区每类只留一句说明（主题「选择后立即生效，下次启动沿用本次选择。」；风格「除「默认」外，其余风格会固定深/浅，上方主题开关对它们不起作用。」；清晰度「只影响瀑布流小图，点开来看的始终是原图。」；使用方式「切换后只调整入口的摆放位置，功能不会减少。」）；清晰度细节（自动选档、竖构图自动上高清、切换重载并记住偏好）与使用方式细节（摄影工作台收进侧栏「更多」、用过一次自动回导航）收进 `title` 提示或展开区（不得删除）。不改 `ThemeMode`/`SkinId`/`ThumbQualityPref`/`AppUseCase` 类型与保存逻辑。完成条件：四组功能逐项可操作；文案与说明可见。
- [ ] **T14 · LlmPanel（§5.2）**：
  - 主区：总开关（说明「默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。」；「本机模型不联网、外部模型才会发送图片」进提示；系统加密不可用红提示保留原文案）+ 模型列表卡（显示名 / 默认 / 视觉 / 本机外部 / Key 状态徽章 + 测试 / 设为默认 / 编辑 / 删除；厂商、协议、模型名、接口地址等明细收进编辑表单；http/https 校验警告保留）+ 功能分配五能力行（标题 + 短说明 + 路由下拉（自绘 Select）+ 能力开关；短说明按 proposal 3.3 表；状态行「一次最多 N 张」「当前模型 · 额度」「模型看不了图」保留为 11–12px 次要说明；自动归类路由补充说明进提示）。
  - 高级 / 编辑表单：厂商预设、显示名、模型名、接口地址、超时（秒，5–300）、**回答灵活度**（说明「越低越稳定，越高越有变化；评分与后期建议这类场景建议保持较低灵活度。」占位「评分 0.2 / 研读 0.65」）、**单次回答长度上限**（说明「限制模型一次最多生成多少内容；不是照片数量，也不是固定生成字数。」占位「评分 400 / 建议 800」）、能看图、支持 JSON 模式、API Key 粘贴/保存/清除；字段名（`temperature` / `maxOutputTokens`）、范围、步进、留空默认、旧值 0.3/1200 按留空、保存/重试/超时/配额/缓存逻辑**一律不动**。
  - 能力与数据去向三条 + 外发/本机标识；用量与限额（主区今日已用/进度条/熔断提示/重置今日用量；三阈值输入收进展开区；说明三条保留）；结果缓存（主区条数/命中/清除；明细收进展开区；三条失效说明保留）；底部链路说明保留。
  - 完成条件：现有大模型全部功能仍可用（保存/测试/默认/删除/路由/开关/阈值/重置/清除缓存）；无逻辑改动；`src/main/llm/config.test.ts` 等全过。
- [ ] **T15 · AgentPanel（§5.3 + proposal 3.4）**：
  - 主区：标题「让 AI 助手管理图库」；对照说明段（按 proposal 3.3 原文）；**连接状态行**（三态 + 最近一次成功调用；数据仅来自 `agentAccessGet` + `agentAuditRecent` + `library` prop；不新增 IPC、不显示 token/端口、不联网）；总开关「允许外部助手连接拾帧」（说明「打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。」）；写入开关「允许整理照片信息」（说明「允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。」+ 关闭时提示「当前仅可查看和搜索；整理类操作会被拒绝。」）；客户端入口（Trae / WorkBuddy / Codex / 其他支持 MCP 的客户端，按专篇 §4.3 一句一个）；保留 `changeAgentAccess` toast 文案（批次 1 的「已开启 AI 助手接入（…）」口径保持）。
  - 高级设置（默认折叠）：MCP 配置片段 `<pre>` + 复制按钮（反馈沿用「已复制」）；旧配置提示（`cunzhao` → 0.10.0 起 `framepick`，无旧中文名）；本机通信说明；端口与 token（每次启动重新生成、配置不用改、token 不显示）；换机说明（含本机安装路径）；
  - 最近调用（审计列表）保留字段；空态文案改为「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；错误码保留 tooltip/详情。
  - 完成条件：两开关状态与持久化行为不变；状态行三态在 `enabled × library` 四种组合下正确；片段生成/复制行为不变；未改 `src/main/agent/**`、`src/main/mcp/**`。
- [ ] **T16 · SemanticPanel（§5.4）**：五组保留（语义模型 / 人像检测模型 / 自动索引 / 分类类目 / AI 作用的照片）；各自主区一句说明 + 细节进提示/展开（proposal 3.3 列出的全部规则文案保留：换模型不删旧索引但需重建、SigLIP 2 中文弱建议小范围对比、人像只取 `person` 的范围约束与兼容边界、模型来源提示、自动索引 2 分钟/16 张/2 线程、分类类目上限 30 与 12 字/改名同步/删除保留手动同名标签/至少一个、AI 作用范围三组说明与计数）；选项、开关、下拉、类目增删改与保存逻辑不变；人像文案不得出现车辆/动物/家具/通用物体。完成条件：功能与文案逐项保留可见。
- [ ] **T17 · StoragePanel（§5.5）**：四组（图库目录与索引缓存 / 缩略图缓存 / 写入照片信息（.xmp）/ 数据管理与备份恢复）：
  - 前两组与 XMP 组：功能、按钮、确认/回执与全部影响说明保留（proposal 3.3 列出的要点）；
  - 「数据管理与备份恢复」新组：① 自动备份入口按钮 → 打开现有 `AutoBackupDialog`（不改其表单与文案）；说明「自动备份只打包图库数据文件（标签、评分、备注、文件夹、堆叠），不含原图与缩略图，体积很小」；② **配置导出 / 导入（整组从 AboutPanel 迁入）**：按钮「导出配置」「导入配置」、回执、导入后的「重新载入界面」按钮与全部行为不变；③ 边界说明（图库 zip 备份/从备份恢复仍在侧栏维护菜单，不重复放；XMP 导出见上组）。
  - 完成条件：配置导出/导入在存储位置页可用（逐按钮核对与原实现一致）；自动备份按钮能打开 `AutoBackupDialog`。
- [ ] **T18 · AboutPanel（§5.6）**：只保留版本与更新（全部状态文案）、数据目录（图库目录 / 索引与缩略图（不同时）/ 应用设置 / AI 模型 + 打开目录）、诊断日志（导出诊断日志、打开日志目录、说明「脱敏运行日志压缩包；不含照片、图库路径、API Key 与数据库文件」）、卸载提示原文。**移除「配置备份」整组**（已迁 T17）。完成条件：`grep` 关于页无「导出配置 / 导入配置」；诊断功能可用。
- [ ] **T19 · HelpDialog 路径核对**：grep `HelpDialog.tsx` 中「设置」「配置备份」「关于」「外部 Agent」等表述：过时的设置路径（如「关于 → 配置备份」）改为现行位置；其余文案与批次 1 后的标签一致；有则改、0 处则记录在交付说明。不改其他帮助内容。

## ③ 测试、快照、截图与回归

- [ ] **T20 · 测试补充**：至少覆盖：① 自绘 Select 的键盘/选中索引逻辑（可抽纯函数或 hook 测）；② 连接状态行三态推导 + 最近成功调用选取（可抽纯函数测）；③ 新增关键文案断言（如「回答灵活度」「单次回答长度上限」「让 AI 助手管理图库」「允许外部助手连接拾帧」「允许整理照片信息」「还没有 AI 助手调用记录」在各 panel 或导出常量中）；不删不跳过既有断言；完成条件：`npm test` 全过，文件/用例数 ≥55 / ≥325 且增加。
- [ ] **T21 · 快照与行数**：跑 `node scripts/check-architecture.mjs --snapshot` 更新 `scripts/architecture-baseline.json`；核对 `git diff scripts/architecture-baseline.json` **只有下降没有上调**（`SettingsDialog.tsx` 2768 → ≤350；其它文件如有微降也可，但不得有升）；`npm run check:architecture` 全绿；`npm run stats` 输出新数字写入交付说明（前后对比）。
- [ ] **T22 · 截图基线**：`npm run build` → `npm run check:screenshots`：预期**只有 `05-settings` 差异**（六页重排后默认外观页）；逐张查看 `.cache/screenshot-diff/*.diff.png` 确认差异来源仅设置弹层；执行 `npm run update:screenshots`；`git status` 只应有 `tests/visual/baseline/05-settings.png`（`manifest.json` 不应变）；复跑 `npm run check:screenshots` 6 场景 0 差异。若出现其它场景差异：**不得更新基线**，先查明并还原误改。完成条件：以上过程写入交付说明。
- [ ] **T23 · 全套回归 · 真机走查 · 交付**：`npm run typecheck`、`npm test`、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run check:screenshots`、`npm run build` 全过。真机走查：六个 tab 逐页（功能逐项点一遍：主题/皮肤/清晰度/使用方式；模型测试/默认/编辑/保存/路由/开关/阈值/缓存清除；AI 助手两开关/复制片段/状态行三态；语义模型列表/人像/自动索引/类目增删改/范围；存储位置：更改位置按钮存在、缩略图清理/重建按钮存在、XMP 开关/导出/检查、自动备份打开对话框、配置导出/导入；关于：检查更新按钮存在、打开目录、导出诊断日志）+ 键盘 Tab 穿越六页 + 下拉键盘选择 + 折叠开合 + 深浅两主题可读性。交付说明列出：改动文件清单、各文件非空行（前后）、快照 diff 摘要、基线说明、图鉴页打开方式与自测、旧文案/路径核对结果、走查记录；一个 change 一个 commit（消息注明「批次 2-A」），不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改任何设置项数量 / 设置键 / 默认值 / 持久化 / 保存逻辑 / 权限闸 / 网关 / 审计 / 片段生成 / LLM 路由与配额 / 语义模型逻辑 / 检测逻辑；不改 schema / 依赖 / `package-lock.json`。
- 不改 `src/main/**`、`src/preload/**`、`src/shared/types.ts`、`src/main/settings.ts`（零新增 IPC；连接状态行只用现有接口 + `library` prop）。
- 不改 `App.tsx` 与其它快照文件（`architecture-baseline.json` 中的 31 个文件）；不得让任何快照内文件非空行上涨；新文件非空行 ≤350。
- 不做 2-B（卡片/侧栏/截图 CI/perf-check）与 2-C（数据自愈）；不做批次 3+（三模式/挑片台/项目/PDF/命令面板）。
- 不引入蓝色高亮、不恢复暖米黄、不改 `--bg` / `--panel` / accent 五变量 / `--star` / `--success` / `--warn`；不新增动画库与 npm 依赖。
- 不删除任何「关键信息清单」里的说明文案；不为了精简而删除功能控件。
- 不删 / 改既有测试断言（只允许新增；既有断言因本批文案变化失效时同步更新且数量不减）。
- 不建 `v*` tag、不 push、不归档。
