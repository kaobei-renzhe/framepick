# 规格 · workspace-ux（工作台与选中态）

> 当前事实规格（初稿）。选中态在网格与瀑布流中**表现不同**，这是已确认决策，不要统一化。

---

## ① 当前事实

### 选中态（2026-12-31 批次 2-B 澄清三类对象）

| 对象 | 选中表现 | 明确禁止 |
| --- | --- | --- |
| 网格 | **外环**（ring）标识选中 | — |
| 主图库瀑布流卡片（`Gallery.tsx` 的 `Card`，`role="option"`，`.card-thumb`） | **2px `var(--accent)` 内描边**（inset）；悬停为 1px `var(--accent-border)` + 图片 `scale(1.02)`；默认 1px `var(--border)` 细描边、无投影 | 黑色投影（`--shadow-1/2`）、悬停整卡上浮（`translateY`）、选中 3.5px 内环 + 1px 黑边、悬停与选中描边叠加两层 |
| 人像工作台瀑布流卡片（`PortraitWorkspace`，例外） | **仅 26px 勾徽标** | 无外环、无描边、无位移、无 `transition` |

> 人像工作台的勾徽标仍是唯一选中信号（S3 例外）；主图库卡片规则见「主图库卡片交互与侧栏行样式」小节。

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

设置信息分层与折叠、配置备份从关于迁到存储位置、自绘中性灰下拉、焦点环弱化、`agent` 连接状态行、6 panel 物理拆分归批次 2（**2-A 已于 2026-12-31 落地，见下节**）。

### 设置页六面板拆分与信息分层（2026-12-31 批次 2-A）

**文件结构**：`SettingsDialog.tsx` 收敛为壳（dialog 容器 + 左侧 6 tab 导航 + tab 状态 + `initialTab` 跳转 + 公共 props 透传 + 数据 hooks 托管；非空行 **173**，原 2,768，降 93.7%）；六页内容在 `src/renderer/src/components/settings/`：`AppearancePanel.tsx` / `LlmPanel.tsx`（+ `LlmModelsSection` · `LlmModelForm` · `LlmCapabilitiesSection` · `LlmAdvancedSection` · `LlmUsageSummary` · `LlmCacheSummary`）/ `AgentPanel.tsx`（+ `AgentAuditSection` · `agentConnection.ts`）/ `SemanticPanel.tsx`（+ `SemanticCategoriesSection` · `SemanticScopeSection`）/ `StoragePanel.tsx`（+ `StorageDataSection`）/ `AboutPanel.tsx`，以及按域拆分的 hooks（`useLlmSettings` / `useAgentAccess` / `useSemanticModels` / `useStorageSettings` 等）、`shared.tsx`（`PanelIntro` / `Section` / `Card` / `Note` / `Collapsible`）与 `copy.ts`（集中文案，测试断言）。`SettingsDialogProps` / `SettingsTab` / 6 tab 顺序与图标 / `initialTab` 行为不变；`App.tsx` 调用处未改；全部新文件 ≤350 非空行。

**六页三段式**：页首一句用途（`PanelIntro`）→ 主区（常用项）→ 高级设置折叠（`Collapsible`：`button[aria-expanded]` + `aria-controls`，默认收起）。间距：功能项 10–12px、标题与说明 4–6px、分组 16–20px；说明 12px / 行高 1.55；字号只用 `fs-1/2/3/4`。

**迁移与分层事实**：

- 「导出配置 / 导入配置 / 重新载入界面」整组从「关于」移到「存储位置 → 数据管理与备份恢复」（`StorageDataSection`）；同组含自动备份入口（打开既有 `AutoBackupDialog`）与边界说明（图库 zip 备份仍在侧栏维护菜单）；`AboutPanel` 不再含该组。
- 大模型页：主区 = 总开关（+ 系统加密不可用红提示）+ 模型列表卡片（`LlmModelsSection`）+ 功能分配五能力行（`LlmCapabilitiesSection`：标题 + 短说明 + 路由下拉 + 能力开关 + 状态行）+ 用量概览（`LlmUsageSummary`）+ 缓存概览（`LlmCacheSummary`）；高级折叠（`LlmAdvancedSection`）= 用量三阈值（单次提醒 / 今日提醒 / 今日上限）等；模型技术字段（厂商、显示名、模型名、接口地址、超时、回答灵活度、单次回答长度上限、能看图、JSON 模式、API Key 管理）在 `LlmModelForm`；五能力短说明集中在 `copy.ts` 的 `LLM_CAPABILITY_SHORT`。
- AI 助手接入页主区结构见 `external-agent-access` 域（标题 / 对照说明 / 连接状态行 / 两个开关 / 客户端入口；高级折叠 = 片段 + 复制 + 旧键提示 + 本机通信 + 端口/token + 换机说明；最近调用保留）；连接状态行为零 IPC 推导（`agentConnection.ts` 纯函数 + `agentConnection.test.ts`）。
- 语义搜图 / 存储位置 / 关于页保留全部功能与既有说明（文案迁入 `copy.ts`）；关键口径不得因分层被删除（清单见 change `add-ui-kit-and-settings-panels/archive/proposal.md` §3.3–3.4）。
- 新增测试：`settingsCopy.test.ts`（关键文案存在 + 防「外部 Agent」旧称 + 防原生 `<select>`）、`agentConnection.test.ts`；`ui/selectLogic.test.ts` 见 `ui-kit` 域。

### 主图库卡片交互与侧栏行样式（2026-12-31 批次 2-B）

**主图库卡片（`Gallery.tsx` `Card` / `.card-thumb`）**：默认无投影、1px `var(--border)` 细描边；悬停 1px `var(--accent-border)` 描边 + 图片 `scale(1.02)`（`transition: transform var(--motion)`，`--r-3` 圆角与 `overflow: hidden` 裁切），不上浮整卡；选中与选中 + 悬停均为 2px `var(--accent)` inset 描边（不叠加悬停 1px）；键盘焦点沿用全局 `:focus-visible` 2px `--focus-ring` + offset 2px。**文件名**：移除 42% 整图渐变遮罩；图下常驻 24px 信息条（`FOOTER_H = 24`，计入瀑布流 `box.h`；`pickThumbQuality` 的 ratio 用 `box.h - FOOTER_H`；`fs-1`、`var(--muted)`、单行 truncate）。**触屏**：`@media (hover: none)` 下 `.card-actions` 常驻、取消 hover 描边与放大。选择 / 拖拽 / 右键 / 双击 / 键盘 Enter·Space / `aria-*` / 数据源未改；`PortraitWorkspace` 不动。

**侧栏行样式（`Sidebar.tsx` / `styles.css` / `SidebarChevron.tsx`）**：`.side-item` 行高 **34**（原 38）；`.section-title` 高度 **30**（原 28）；`.side-item.active` 透明底 + `var(--text)` 提亮（粗体保留）+ `::before` **2px 竖条**（高 18px、圆角 1px、`var(--accent-emphasis)`）；`.active .count` 用 `var(--muted)`；未选中 hover 保持 `panel-2` 底；折叠箭头视觉 **8×8**（`SidebarChevron.tsx`：`size={8} strokeWidth={2}`，单独成文件保 `Sidebar.tsx` 非空行不增），行内展开按钮热区 **24×24**（`h-6 w-6`），分组标题整行可点；图标、标签 / 分类行不加图标、拖放提示（ring / inset shadow）与 IA 均不变（顶层三区 / 三模式留批次 3）。

**行数与快照**：`Gallery.tsx` 非空 524、`Sidebar.tsx` 1449（与快照持平，未增）；`SidebarChevron.tsx` 13 非空（新文件 ≤350）。

### 欢迎页索引自愈入口（2026-12-31 批次 2-C）

- `Welcome.tsx` 在 `index-missing` 的 notice 卡片追加「从备份恢复…」「用 XMP 重建索引…」两按钮（`SelfHealEntry kind="notice"`）；打开图库失败且错误文本以 `INDEX_CORRUPT` 开头（`errorText(err).startsWith('INDEX_CORRUPT')`）→ 显示危险色「图库索引已损坏」卡片（说明「原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。」+「修复索引…」按钮，`SelfHealEntry kind="corrupt"`）而非原始 SQLite 错误。
- `SelfHealDialog`：`role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc（`!modalBusy` 时关闭）；三种模式：从备份恢复（`healBackups` 列表 + 「选择其他备份文件…」）/ 用 XMP 重建（`RebuildSection`：选文件夹 → 进度 → 报告）/ 新建空库（二次确认）；完成后 `onRecovered(dir)` → Welcome 走既有 `onReady(dir)`；错误用 `explainError`。
- `library:last` 的 `indexMissing` 现在在「索引就在库目录但缺失」时返回 `config.library`（relocated 时为 mapped 索引目录），供 notice 卡片与自愈入口取库路径（`libraryDir = libraries?.[0]?.path ?? notice`）。
- 默认态（无 index-missing、无损坏）视觉不变：6 个截图场景 0 差异（`SelfHealEntry.tsx` 只在两类状态里渲染）；`Welcome.tsx` 非空行 439 → 435（快照下调）。
- 自愈逻辑与规则见 `data-recovery` 域。

### 三模式外壳、命令面板与首启三步（2026-12-31 批次 3-A）

**三模式外壳**：顶栏 `<nav aria-label="主导航">` 三段按钮（`features/shell/ModeTabs.tsx`）：**图库 / 挑片台 / 交付**（`data-mode="library|cull|deliver"`、`aria-current="page"`）；右侧 `CommandPaletteButton`（按平台显示 `⌘K` / `Ctrl K`、`aria-label="打开命令面板"`）。`features/shell/TitleBarWithModes.tsx` 以叠层（`pointer-events-none` 外框 + `no-drag`）叠在既有 `TitleBar` 上——**`TitleBar.tsx` 未改**；偏移为硬编码（Win 左 220px / 右 156px；mac 左 420px / right-3）。`features/shell/useShellMode.ts`：`ShellMode`、`parseShellMode`、`localStorage['lunaris:shell-mode']`（缺失/非法 → library）。**渲染**：`library` = 现状（Sidebar + Toolbar + Gallery + inspector）；`cull` = 3-A 占位 `CullModePlaceholder`（「挑片台」/「把上千张原片挑成值得交付的几百张」/「导入照片后，这里会出现挑片建议」/「回到图库」；3-C 由 `CullWorkspace` 接管）；`deliver` = `DeliverMode`（`PickDelivery` 全套 props + 空态「先在项目里创建选片单」+ 标题旁「项目 · 即将上线」徽标）。侧栏与详情面板只在图库模式渲染；侧栏「选片交付」入口 `onPickDelivery` → `setMode('deliver')`；`portraitOpen`（人像工作台）保留为图库内子视图；`useShortcuts` 在非图库模式让位（App 传 `pickDeliveryOpen: mode !== 'library'`）。

**命令面板**（`features/palette/`）：`CommandPalette.tsx` 为 `role="dialog"` + `aria-modal="true"` + `aria-label="命令面板"` + `useModalFocus`；输入框 `role="combobox"` 自动聚焦；列表 `role="listbox"` + `role="option"` + `aria-selected`；↑↓ 移动（跳过禁用）、Enter 执行、Esc 关闭、点击外部关闭；空结果提示与 kbd 提示。`paletteItems.ts` 条目：**模式 3**（切到图库 ⌘1 / 切到挑片台 ⌘2 / 切到交付 ⌘3）+ **动作 9**（打开设置 ⌘, / 导入照片… / 刷新图库 / 切换图库… / 备份图库 / 导出素材清单 / 自动备份设置 / 设备与搭配 / 打开帮助）+ **照片**（query 非空时「在照片中搜索 “…”.」→ 写入 `filter.query` 并 `setMode('library')`）；匹配为标题/keywords 子串（大小写不敏感）；`useCommandPalette.ts` 负责 open/close/分发；`mod+K` 由 `useGlobalKeys` 通知（输入框内也响应；modal 打开时 `enabled=false` 不响应）。不引入第三方命令面板库。

**首启三步**（`features/onboarding/`）：`onboardingState.ts`（`ONBOARDING_KEY = 'lunaris:onboarding:v1'`；`parseOnboarding` / `completeOnboardingStep` / `dismissOnboarding` / `activeOnboardingStep`）；`useOnboarding.ts`（`libraryReady` → ①、`importAdded`（`importResult.added > 0`）→ ②、`markRated`（rating ≥1 的更新路径）→ ③；写 localStorage；**无任何 setTimeout/setInterval**；`done` 后隐藏不再现）；`OnboardingSteps.tsx`（`data-onboarding` 条、三步标题/提示/当前高亮/✓、`aria-label="关闭引导"` × 按钮、`motion-reduce` 无过渡）。App 渲染条件 `!done && !modalOpen && mode==='library'`（欢迎页与图库主界面顶部）。**`FirstImportHint.tsx` 已删除**（App 不再引用）。

**行数**：新 `features/**` 14 文件 + 3 测试，最大 173 非空（`CommandPalette.tsx`，全部 ≤350）；`App.tsx` 2,492 → **2,434**；`PickDelivery.tsx` 607 → **601**。

### 挑片台模式、报告卡与对比（2026-12-31 批次 3-C）

- **挑片台接管 `mode === 'cull'`**：3-A 的 `CullModePlaceholder.tsx` 已删除；App（无图库/有图库两分支）渲染 `<CullWorkspace cull={cull} onExit={…} />`（`features/cull/CullWorkspace.tsx` 336 非空 + `CullFilmstrip` 42 + `CullCompare` 140 + `useCullKeys` 88 + `useCull` 237 + `cullView` 66 + `cullPrefs` 16）。布局：无侧栏/无 inspector；中心大图 + 顶部精简动作条（保留 / 淘汰 / 清除标记 / 星级 0–5 / 对比 / 退出）+ 底部胶片条（当前高亮、点击跳转）+ AI 建议角标（`建议保留` / `相似组 · 共 N 张` / `连拍组 · 共 N 张` / `疑似模糊`）；工具条按需浮出；`prefers-reduced-motion` 无过渡；纯灰阶。进入三态：空态 +「开始分析」/ 分析中进度 / 有结果定位第一张有建议的照片。
- **键位与让位**：`useCullKeys` 接管 `0–5 / P / X / U / J / K / Space / Esc`（详见 `viewer-shortcuts` 域）；App 传 `modalOpen: modalOpen || mode === 'cull'` 让 `useShortcuts` 让位；`mod+1/2/3`、`mod+K` 仍可用。用户动作走既有 `flag`/`rating` 路径（乐观更新）。
- **对比视图**（`CullCompare`）：同组 ≤4 并排（2 → 2-up；3–4 → 4-up）；`←/→` 选高亮、`Enter`/「采纳推荐」= `keepItemId` 保留 + 同组其余淘汰；`Space`/`Esc` 回单张。
- **报告卡**（`CullReportCard`，库模式顶部、onboarding 条之前）：导入完成（新增 >0）自动 `cull:analyze` → 分析中「正在分析… done/total」+ 取消；完成后「这 N 张里：相似 A 组 / 建议保留 B 张 / 疑似模糊 C 张 / 连拍 D 组」（实验开关关闭隐藏疑似模糊项）+「进入挑片台」+「重新分析」+ 关闭（本次会话不再自动弹）。
- **实验开关**：`localStorage['lunaris:cull:experimental']`（默认开，`'0'` 关）；无新设置项。
- **截图**：12 场景——`09-cull-placeholder` 更新为挑片台画面；新增 `11-cull-report`、`12-cull-compare`；其余 10 张 0 差异；`manifest.json` 更新。
- 算法 / 数据 / IPC/ 行数见 `cull` 与 `data-schema` 域。

### 选片导出弹窗的 PDF 选片册选项、进度与取消（2026-12-31 批次 4-C）

- `PickExportDialog`（**394** 非空，3 行下降）接入 `features/pickbook/` 新组件：`ExportFormatPicker`（格式两选一「浏览页 HTML（默认）/ 选片册 PDF」`aria-pressed`；PDF 语言「中文（默认）/ English」；PDF 说明「A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致」；>300 张分册提示——只提示，不禁用提交）、`ExportRunPanel`（阶段文案：render「正在处理照片 done / total」/ compose「正在生成 PDF…」/ write「正在写入文件…」+ 进度条 + **PDF 导出中「取消」**→ `window.api.pickExportCancel()`，点击后「正在取消…」）、`ExportResultPanel`（PDF「已生成 N 张的选片册 · X MB · P 页」+ 路径 + 分册提示 `count > 300 || bytes > 20 MB` + 失败列表；HTML 同现状）。
- 标题 / 主按钮随格式切换（「生成浏览页」/「生成选片册 PDF」）；`payload` 传 `format` / `lang`；取消按 `isExportCancelled`（message 含 `EXPORT_CANCELLED`）不显示红色错误，提示「已取消」回到可导出状态。
- 成功 notice（`App.tsx` 2431 / `DeliverMode.tsx`）改 `pickExportNotice(result)`：HTML 原文案不变；PDF「已生成选片册 · N 张 · X MB · P 页」。
- 文案 key 化：新增文案全部 `features/pickbook/copy.ts`（`PICKBOOK_UI_COPY`），新 tsx 无裸中文字面量；格式 / 语言仅每次导出选项，不持久化、不新增设置项；弹层既有约束不变（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc，导出中不可关）。
- 截图：新增 `13-pick-export-pdf`（库内选 2 张 → 导出弹窗 → 切「选片册 PDF」）；其余 12 场景 0 差异；详见 `pickbook` 域。

### 项目视图、交付子页签与未分组（2027-01-01 批次 4-A）

- **交付模式子页签**：顶部一条「**项目**（默认）| 选片单」（`data-deliver-tab="projects" | "sessions"`、`aria-pressed`、`role="group"`；纯灰阶按钮组）；「项目」→ `ProjectList`（列表）/ `ProjectDetail`（详情）；「选片单」→ 既有 `PickDelivery` + 三弹层（`PickImportDialog` / `PickExportDialog` / `FinalsExportDialog`）原样保留、能力不减。无图库空态：「先打开图库」+ 说明 + 「回到图库」（删去「项目功能随批次 4 上线」旧文案）。
- **项目列表**（`features/projects/ProjectList.tsx`）：标题「项目」+ 共 N 个项目 +「新建项目」；项目行（名称 / 客户 / 统计行「入围 N · 已修 M · 已选 K · 已交付 J」/ 已交付徽标，`[data-project-id]`）；空态「还没有项目」+「新建第一个项目」；**未分组行**「未分组 N 张」+ 说明（N>0 给「去图库看看」→ 切回图库；N=0 显示「照片都已归入项目」）。
- **项目详情**（`ProjectDetail.tsx`）：返回「项目」、名称、客户、标记 / 取消已交付、编辑、删除（二次确认，说明只删项目不删照片）；**进度四步** 入围 / 已修 / 已选 / 已交付；**筛选 chips** 原片 / 成片 / 待修 / 已交付（`[data-project-chip]`，默认原片）；`ProjectPhotoGrid`（缩略图 + 文件名 + 缺失标记 + 移出项目 → toast「已移出项目，照片仍在图库」）；各 chip 空态；本批无「回填成片」按钮（4-B 加）。
- **新建项目弹窗**（`NewProjectDialog.tsx`）：名称（必填 ≤120）/ 客户 / 备注（≤500）；来源二选一——「从图库选照片」（搜索 + 最近照片网格多选，已选 N 张）→ `projects:create`；「从文件夹导入」（`pickFolder` → 显示路径 → `projects:createFromFolder` + `onImportProgress` 进度）→ 成功后进入新项目详情；空名 / 未选照片 / 未选目录时提交禁用；失败显示错误不关弹窗；复用 `components/ui` 的 `Modal` / `Button` / `Field`。
- **i18n 预留**：项目新文案全部 `features/projects/copy.ts`（`PROJECTS_COPY`），新 tsx 无裸中文字面量；`PickDelivery` 去「项目 · 即将上线」徽标与旧空态文案（601 → 600 非空，外层由 `fixed` 改 `relative flex h-full min-h-0` 适配子页签容器）；`App.tsx` 2431 **0 diff**。数据口径 / 存储 / IPC 见 `projects` 与 `data-schema` 域。
- **截图**：更新 `06-pick-delivery`、`10-deliver-empty`（默认项目页签空态 + 子页签条 + 未分组 24 张）；新增 `14-project-detail`（直插 DB fixture：项目「冬日街拍」/ 客户「林小满」/ 6 张原片其中 3 张 `flag=1` → 入围 6 · 已修 0 · 已选 3 · 已交付 0 + 四 chips + 缩略图）；`13-pick-export-pdf.png` 一并重录（该场景含当天日期文案，见 `changes/add-projects/archive/README.md` 观察）。

### 成片回填弹窗与人工配对页（2027-01-01 批次 4-B）

- **项目详情联动**（`ProjectDetail.tsx` 343 非空）：头部新增「回填成片」按钮（`stats.originals === 0` 时禁用 + 提示「先往项目里加原片」）；成片 chip 有待配对时显示提示条「N 张成片待配对」+「去配对」；`ProjectPhotoGrid`（111）：成片来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）、原片「成片 ×N」角标（≥2 张成片）、待配对成片卡「去配对」；回填 / 配对弹层打开状态经 `ProjectDetail` 的 `onDialogChange` 接入 4-A 的 `projectDialogOpen` → `modalOpen` → `onModalChange`（`DeliverMode.tsx` 0 diff）。
- **回填弹窗**（`RetouchedBackfillDialog.tsx` 168，`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）：步骤 1 认领（「选择成片文件夹…」`pickFolder` + 拖入区域：`getPathForFile(file)` 取路径且 `preventDefault` + `stopPropagation` 阻止 App 全局拖入导入）→ 步骤 2 执行（`onImportProgress` 进度 / 匹配中）→ 步骤 3 摘要（`BackfillReport`：「认领 N 张成片：显式 a · 基名 b · EXIF c」「待配对 p 张（歧义 x · 无候选 y）」「原片还缺成片 m 张」「同一原片多张成片 k 处」+「去配对（p）」/「完成」）；空结果 / 失败提示；重复回填显示跳过数；成功后刷新项目详情。
- **人工配对页**（`PairingPage.tsx` 230 全屏弹层 + `PairingCandidates.tsx` 121 + `PairingPairedList.tsx` 165 + `usePairing.ts` 206；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）：顶栏「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 | 已配对」+ 关闭；待配对视图 = 左列待配对成片列表（当前高亮）+ 成片大图 + 线索行（「与原片 <名字> 同名」/「EXIF 与 1 张原片一致」/「没有匹配线索」）+ 候选原片网格（候选为空 → 全部原片 + 搜索；候选带「已有 N 张成片」角标）；点选原片 = `pair`（manual）并自动下一张；「跳过」留在待配对；完成态 +「返回项目」；已配对视图 = 成片 ↔ 原片 + 方式徽标（显式 / 基名 / EXIF / 人工）+「改配」/「取消配对」；空态「没有待配对的成片」；关闭后刷新项目详情。
- 新增文案全部 `features/projects/copy.ts`（103 → 178 行）；新 tsx / ts 无裸中文字面量；纯灰阶、L1 动效、`prefers-reduced-motion`。
- **截图**：新增 `15-pairing`（待配对 1 / 6、候选「已有 2 张成片」角标、线索行「与原片同名（2 张候选）」+ 跳过）；更新 `14-project-detail`（回填后：入围 6 · 已修 4 · 已选 3 · 已交付 0；成片 chip 6 张 + 来源徽标 显式 / 基名 / EXIF / 人工 / 待配对 / 基名；提示条「1 张成片待配对」+ 去配对）；`manifest.json` 15 场景。

### 回传解析弹窗更新（2027-01-01 批次 4-D）

- **`PickImportDialog.tsx`**（234 → **243** 非空）：预览卡 —— `✓ 要的 X 张`（最终 keep）/ `要修 Y 张`（最终 fix）/ `不要 Z 张`（最终 reject，含显式 `不要` + `其余`；`Z = 0` 且 `!rejectRest` 时显示「其余照片保持未处理」）；`preview.paired > 0` → 「同时挂到原片与成片：额外 N 张」；`preview.fixQueue?.total > 0` → 「补修队列 M 张原片（要修 a · 成片加选反查 b）」；提交按钮启用条件纳入 `preview.reject.length`；输入提示「只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认」；底部提示改「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」（不再出现「不会动你自己的旗标」旧文案）；`SAMPLE` 追加 `要：1、3-4；要修：5；不要：6`。
- **`DeliverMode.tsx`**（199 → **201** 非空）：`onApplied` notice 原文案保留，追加 `paired > 0 → ' · 同时挂到原片与成片 N 张'`、`fixQueue.total > 0 → ' · 补修队列 M 张'`；`App.tsx` 2431 **0 diff**；`PickDelivery.tsx` 600 **0 diff**。
- 解析 / 落库 / 补修队列口径见 `pick-reply` 与 `data-schema` 域；新增文案直接写在 `PickImportDialog.tsx`（沿用旧弹窗直写中文，不做 copy.ts）。
- **截图**：新增 `16-reply-preview`（选片单「冬日街拍选片」6 张 + 项目内 3 张成片配对 → 交付 → 选片单子页签 → 粘贴反馈 → `要：1、3-4；要修：5；不要：6` → 解析 → 预览卡：要的 3 张 / 要修 1 张 / 不要 1 张 / 同时挂到原片与成片：额外 3 张 / 补修队列 1 张原片（要修 1 · 成片加选反查 0））；`manifest.json` 16 场景。

### 导出校验报告与项目打包交付（2027-01-01 批次 4-E）

- **导出结果面板**：`components/FinalsExportDialog.tsx`（470 → **440** 非空，快照下调）的结果分支替换为 `<FinalsResultPanel result={result} />`（`features/delivery/FinalsResultPanel.tsx`，65 非空）：成功卡保留「已导出 N 张 · 大小」「没有导出新文件」「重名已加序号」「重名已跳过」与目录；新增写后回读行（`data-verify-line`，`写后回读全部通过（N 张）` / `写后回读未通过 K 张（已移除）`）；新增文件明细（`文件明细（N 张）`，最多 8 行 `file · size · W×H/原件`，超出 `另有 N 张见文件夹`）；失败区保留（`N 张没能导出` + 前 5 条 `name · message`）。选项 / 进度 / 错误 / 底部「打开文件夹」「完成」不变；`App.tsx` 2431 / `DeliverMode.tsx` 201 0 diff。
- **项目头部动作区**：抽出 `features/projects/ProjectHeaderActions.tsx`（69 非空）：无原片提示 → 回填成片（primary）→ **打包交付**（ghost，`Package` 图标，`data-project-action="bundle"`，`stats.retouched === 0` 禁用 + `title`「先回填成片」）→ 标记 / 取消已交付 → 编辑 → 删除；`ProjectDetail.tsx` 343 → **315** 非空（`bundleOpen` 并入 `onModalOpenChange`；挂载 `ProjectDeliverDialog`）；`PROJECTS_COPY` + `bundleAction: '打包交付'` / `bundleNeedsRetouched: '先回填成片'`；`DeliverMode.tsx` / `useProjects.ts` 0 diff。
- **打包交付对话框**（`features/delivery/ProjectDeliverDialog.tsx`，260 非空；`createPortal`；`role="dialog"` + `aria-modal` + `aria-labelledby="project-deliver-title"` + `useModalFocus` + Esc / 遮罩仅 `!running` 可关）：`finalsDefaults` 读取态；交付范围两 radio（`data-delivery-scope="selected|all"`；`selected === 0` 时禁用 selected + 提示「客户还没有标记要的成片，将交付全部成片」且默认 all；否则提示「客户回传里标记「要」的成片」/「项目里的全部成片」）；导出设置摘要（`settingsSummary`，如 `JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS` / `原件复制 · 保留原文件`）+ 提示「导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。」；交付包说明「交付包会写入所选位置下的新建文件夹：成片/ + 交付清单.txt + 交付清单.json」；「打包完成后标记项目为已交付」默认勾选 + 提示「项目进度里的「已交付」会更新」；进度卡（`delivery:progress`，`交付打包进度`）；错误块（`打包失败：…`，不关弹窗）；取消目录选择（返回 `null`）回初始态；成功 `setResult` + `onDelivered()`（刷新项目）。
- **打包结果**（`BundleResultPanel.tsx`，60 非空）：`已交付 N 张 · 大小` + 目录 + `交付范围：客户要的成片 · N 张` / `交付范围：全部成片 · N 张` + `交付清单.txt / 交付清单.json 已写入交付文件夹` + `项目已交付` / `项目未标记交付`（按 `deliveredAt !== null`）+ 写后回读行 + 失败区（`N 张未能导出`）+ 「打开文件夹」「完成」。
- **纯函数 / 文案**：`features/delivery/view.ts`（55 非空：`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims`）+ `copy.ts`（60 非空，`DELIVERY_COPY`）；新 tsx 无裸中文字面量；`view.test.ts` 10 用例。口径 / 存储 / IPC 见 `delivery` 与 `projects` 域。
- **截图**：新增 `17-delivery-bundle`（16 场景后 Esc 关回传弹窗 → DB 将 2 张成片置 `flag = 1` → `[data-deliver-tab="projects"]` → 冬日街拍 → 点「打包交付」→ 初始态：默认选中「客户要的成片 · 2 张」/「全部成片 · 3 张」/ 设置摘要 / 已勾选标记已交付）；更新 `14-project-detail`（头部新增「打包交付」按钮）；`manifest.json` 17 场景。

### 标题栏更新胶囊（2027-01-01 批次 5-A）

- **`features/update/UpdatePill.tsx`**（60 非空）+ `copy.ts`（9 非空）：挂载读 `updateEnabled()` / `updateStatus()` + 订阅 `onUpdateStatus`（卸载退订）；`enabled !== true` 返回 `null`；三态：
  - `available` → `<span data-update-pill="available" role="status" aria-live="polite">发现新版本 v{version}，正在下载…</span>`（缺 version：`发现新版本，正在下载…`）；
  - `downloading` → `data-update-pill="downloading"` 同语义 `正在下载新版本 {percent}%`；
  - `downloaded` → `<button type="button" data-update-pill="downloaded" title="重启并安装新版本">新版本 v{version} 已就绪 · 重启安装</button>`（点击 `window.api.updateInstall()`）；
  - 其它（`idle` / `disabled` / `checking` / `latest` / `error`）→ `null`。
  文案全部 `UPDATE_COPY`（新 tsx 无裸中文字面量）；胶囊 `h-6 max-w-[240px] rounded-full border bg-[var(--panel-2)] fs-1 text-[var(--muted)]` 纯灰阶。
- **`features/shell/TitleBarWithModes.tsx`**（48 非空）：右侧集群 `flex items-center gap-2`，`<UpdatePill />` 在 `<CommandPaletteButton />` 左侧（同 `no-drag` + `pointer-events-auto` 容器，mac / win 偏移不变）；**`App.tsx`（2431）0 diff**；`AboutPanel` / `useAboutSettings` 0 diff（关于页「检查更新 / 重启安装」不变）。
- 开发态 / `FRAMEPICK_UPDATE_URL=off` 时 `updateEnabled=false` → 胶囊不渲染 → 17 场景基线 0 差异；`titleBar` 由 App 的 `const titleBar = <TitleBarWithModes … />` 在欢迎页与主界面共用。
- 更新源口径 / 状态日志 / 发版说明见 `platform-packaging` 域。

### 关于页「本地使用统计」（2027-01-01 批次 5-B）

- **`AboutPanel.tsx`**（205 → **295** 非空）：在「诊断日志」`</Section>` 之后、`<Note>{ABOUT_UNINSTALL_NOTE}</Note>` 之前插入 `<Section title="本地使用统计">`（`<Card className="space-y-2">`）：`ABOUT_METRICS_DESC`（「以下数字只保存在这台电脑的 metrics.json，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容。」）+ 6 行 `[data-metrics-line={key}]`（`metrics === null` 时单行「正在读取本地统计…」）+ 按钮 `导出 JSON…` / `导出 CSV…`（`disabled={metricsBusy}`）/ `清空统计`（`ghost`；两段式：首击变 `确认清空？` 且 4 秒 `setTimeout` 复原，再点调 `resetMetrics()`）+ `ABOUT_METRICS_TIP` + 提示行（成功 `--accent-text` / 失败 `--danger-text`）；`SettingsDialog.tsx`（173）**0 diff**；既有文案与六 tab 结构不变。
- **`metricsView.ts`**（**53** 非空）：`metricsLines(report)` 返回 6 行 `{ key, text }`（顺序 `launches` / `startup` / `imports` / `cull` / `pickbook` / `palette`）：
  - `启动 {total} 次 · 使用 {activeDays} 天 · 回访 D1 {是|否|待观察} · D7 {是|否|待观察}`；
  - `启动耗时：首次 {firstMs} ms · 中位 {medianMs} ms`（无样本 → `启动耗时：尚未记录`）；
  - `首次导入：{已开始|未开始} · {已完成|未完成}（累计导入 {itemsAdded} 张）`；
  - `挑片分析：开始 {started} 次 · 完成 {completed} 次`；
  - `选片册：生成 {exports} 次 · 回传率 {暂无 | NN%}`（0.33 → `33%`）；
  - `命令面板：打开 {opened} 次 · 执行 {executed} 次`。
  文案模板在 `components/settings/copy.ts`（`ABOUT_METRICS_*`，153 非空）；`metricsView.ts` / 新 tsx 无裸中文字面量；`metricsView.test.ts` **8+ 用例**。
- **`useAboutSettings.ts`**（92 → **140** 非空）：`metrics` / `metricsMsg` / `metricsError` / `metricsBusy`；挂载 `metricsSummary()`（失败保持 `null`）；`exportMetrics(format)`（取消保存框不提示；成功 `已导出到 {path}（{size}）`；失败 `导出失败：…`）；`resetMetrics()`（`metricsReset()` 后刷新 `metrics` 并提示 `已清空本地统计`）。
- 口径 / 存储 / IPC 见 `local-metrics` 域。
- **截图**：新增 `18-about-metrics`（启动前写 `userData/metrics.json` 种子：launches 11 / days 今天-10、-9、-3、今天 / startupSamples 50×900 / imports 2·1·24 / cull 2·1 / pickbook 3·[11,12,13]·[11] / palette 7·4；应用启动后 launches=12、中位仍 900；05-settings 截完后切「关于」tab → 等 `[data-metrics-line="launches"]` 且 6 行 / `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是` / `启动耗时：首次 900 ms · 中位 900 ms` / `回传率 33%` → 等布局稳定后滚到底（5-C 起为连滚三帧 + 断言，见下）→ 截图）；其余 17 场景 0 差异；`manifest.json` 18 场景。

### MCP 权限收尾界面（2027-01-01 批次 5-C）

- **写权限二次确认（`AgentPanel.tsx`，169 → 227 非空）**：写开关 `onChange`：`next === true` → 不直接保存，打开 `components/ui` 的 `Modal`（`open`、`title={AGENT_WRITE_CONFIRM_TITLE}` `允许 AI 助手整理照片信息？`、`onClose` → 取消）；正文 `AGENT_WRITE_CONFIRM_BODY`（开启后外部 AI 助手可改 6 类图库信息；只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计；破坏性操作还会每次在应用内单独确认）+ 6 类写能力清单 `AGENT_WRITE_CONFIRM_LIST`（标签 / 星级 / 旗标 / 文件夹归属 / 备注 / 智能文件夹）；按钮 `取消`（ghost → 关闭）与 `确认开启`（primary，`disabled={agentBusy}` → 关闭并 `changeAgentAccess({ allowWrite: true })`）；`next === false` 直接保存（不弹）；Esc / 遮罩 / 关闭按钮 = 取消（不保存，写开关保持关）；总开关（只读）不弹；**无「不再提示 / 总是允许」**；文案进 `components/settings/copy.ts`（`AGENT_WRITE_CONFIRM_*`，153 → 165 非空）。
- **最近调用「导出审计日志…」（`AgentAuditSection.tsx` 63 → 88 非空；`useAgentAccess.ts` 89 → 115 非空）**：Section 顶部 `Button`（`size="sm"`）文案 `AGENT_AUDIT_EXPORT`（`导出审计日志…`，`disabled={agentAuditBusy}`，点击 `exportAgentAudit()`）+ 消息行（成功 `--accent-text` / 失败 `--danger-text`，`break-all select-text`）；`exportAgentAudit()` 调 `window.api.agentAuditExport()`：取消 `null` 不提示；成功 `已导出到 path（size · count 条）`；失败 `导出失败：…`；空态 / 列表字段不变；`AGENT_ERROR_CODES` 8 个（+`confirm_denied`，高级设置错误码 chips 自动显示 8 个），`AGENT_ERROR_LABELS.confirm_denied = '破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）'`。
- **全局破坏性写确认宿主（`features/agent/AgentConfirmHost.tsx` 46 非空 + `copy.ts` 12 非空）**：挂 `TitleBarWithModes.tsx`（48 → 50 非空，根 `div` 内、不参与布局、不挡菜单 / 拖拽 / ⌘K）；订阅 `window.api.onAgentConfirmRequest`（卸载退订）→ 队列入队，同时只显示队首；`Modal`（`open`、`title: 'AI 助手请求确认'`、`onClose` → 拒绝）显示动作中文（`AGENT_CONFIRM_COPY.actions[tool] ?? tool`：`tag_photos: '移除照片标签'`、`set_note: '覆盖照片备注'`、`save_smart_folder: '保存或覆盖智能文件夹'`）+ 说明（只改图库索引，不改原图、不写 XMP、不进撤销栈；只对这一次生效，不会记住「总是允许」）+ `参数摘要` + `summary`（`break-all select-text`）；按钮 `拒绝`（ghost）/ `允许这一次`（primary）→ `void window.api.agentConfirmResponse(id, allow).catch(() => undefined)` → 出队；任一按钮 / 关闭 / Esc / 遮罩同样响应；根节点 `data-agent-confirm`；队列空不渲染 DOM；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff**。
- 逐次确认链路 / 错误码 `confirm_denied`（403）/ `exportAudit` / `writeDiscoveryFile`（0o600）见 `external-agent-access` 域。
- **截图**：新增 `19-agent-write-confirm`（18 截完、设置仍开着 → 点左侧导航 `AI 助手接入` → 等总开关 `title="开启 AI 助手接入"` → 点开并等 `aria-pressed="true"` 且写开关可点 → 点写开关（`title="允许整理照片信息（会改图库索引）"`）→ 等弹窗正文含 `允许 AI 助手整理照片信息？`、`确认开启`、6 类关键词、`不动磁盘原图、不写 XMP、不进撤销栈` → `waitStableText` + 移鼠标 + `settle` → 截图 → 点「取消」断言弹窗关闭且写开关 `aria-pressed="false"`）；`18-about-metrics` 滚动段改为「`waitStableText` 后再滚 → `requestAnimationFrame` 连滚三帧 `scrollTop = scrollHeight` → `waitFor` 断言 `|scrollTop + clientHeight − scrollHeight| ≤ 1`」（根治 5-B 起的滚动竞态，基线重录 295,029 B）；其余 17 场景 0 差异（`13` 既有日期差异）；`manifest.json` 19 场景。

### 崩溃后诊断包引导（2027-01-02 批次 5-D）

- **`features/reliability/copy.ts`**（14 非空，`CRASH_GUIDE_COPY`）：`title: '上次运行异常退出'`；`bodyFatal: '上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。'`；`bodyGeneric: '上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。'`；`summaryLabel: '错误摘要'`；`hint: '导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。'`；`exportAction: '导出诊断包…'` / `exporting: '导出中…'` / `openLogDir: '打开日志目录'` / `close: '知道了'`；`exported(path, size)` / `exportFailed(message)` / `openFailed(message)`。
- **`features/reliability/CrashGuide.tsx`**（94 非空）：挂载 `window.api.crashReport()`（卸载后不 setState；失败静默）；**`report === null` → 返回 `null`（不渲染任何 DOM）**；`close()` → `crashAck()`（catch 静默）+ `setReport(null)`；`runExport()`（`busy` 防重入）：`window.api.exportDiagnostic()` → 取消（`null`）不提示；成功 `setMsg(exported(result.path, formatBytes(result.bytes)))`（`--accent-text`）；失败 `setMsg(exportFailed(explainError(error)))`（`--danger-text`）；`runOpenLogDir()`：`window.api.openLogDir()` 失败 → `setMsg(openFailed(explainError(error)))`（红）；渲染 `<div data-crash-guide><Modal open title onClose={close}>`：正文（`report.fatal ? bodyFatal : bodyGeneric`）→ `report.fatal && report.summary` 时「错误摘要」卡片（`break-all select-text rounded-xl border border-[var(--border)] bg-[var(--panel-2)] px-2.5 py-2 fs-1 leading-4 text-[var(--muted)]`）→ `hint`（`fs-2 leading-[1.55] text-[var(--muted)]`）→ 按钮行（右对齐）：`打开日志目录`（ghost）/ `知道了`（ghost）/ `导出诊断包…`（primary，`disabled={busy}`，busy 时文案 `exporting`）→ 提示行（`msg` 存在时，`break-all select-text fs-2 leading-[1.55]`，颜色按 `msgError`）；`Modal` 自带 `role="dialog"` + `aria-modal` + 焦点循环 + Esc（Esc / 遮罩 / 关闭按钮 → `close()` = `crashAck`）；纯灰阶、无新动效；新 tsx 无裸中文字面量、错误统一 `explainError`；`formatBytes` 取自 `../../lib/format`、`Button` / `Modal` 取自 `../../components/ui`。
- **挂载点**：`features/shell/TitleBarWithModes.tsx`（50 → **52** 非空，≤70）：在 `<AgentConfirmHost />` 之后渲染 `<CrashGuide />`（不参与布局、不挡菜单 / 拖拽 / ⌘K）；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff**。
- 数据口径（`crashReport` / `crashAck` / 会话标记 / 何时弹）见 `reliability` 域；导出 / 打开日志目录复用既有 `exportDiagnostic` / `openLogDir`（`diag:*` 语义不变）。
- **截图**：新增 `20-crash-recovery`（启动前写 `userData/session.json` 种子 `{ pid: 424242, startedAt: '2027-01-01T00:00:00.000Z', fatal: true, summary: 'TypeError: Cannot read properties of undefined (reading "id")' }`；固定 dark / classic 的 reload 之后、`01-welcome` 之前：`waitFor` `[data-crash-guide]` + 标题 `上次运行异常退出` → `waitFor` `错误摘要` / 固定摘要 / `导出诊断包…` / `打开日志目录` / `知道了` → `waitStableText` + 移鼠标 + `settle` → 截图 → 点「知道了」→ `waitFor` `[data-crash-guide]` 消失 → 继续既有 `01-welcome` 流程（后续 reload 后 `crashReport()` 返回 `null`，不再出现））；`18` 基线回退为 5-C 归档版（295,029 B）；其余 18 场景 0 差异（`13` 既有日期差异）；`manifest.json` 20 场景。

### 外观页「语言」段（2027-01-02 批次 6-A）

- **`components/settings/LanguageSection.tsx`**（94 非空，默认导出、无 props）：`<Section title={t('settings.language.title')}>` → `grid grid-cols-3 gap-1.5` 三张选项卡（`system` / `zh-CN` / `en-US`，`data-language-option`、`aria-pressed`、`disabled={saving}`；类名同主题卡：`rounded-2xl border px-2.5 py-2.5 text-left transition-colors`，激活 `border-[var(--accent-border)] bg-[var(--accent-soft)]` / 非激活 `border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]`；label `span.fs-2`（激活 `--accent-text` / 非激活 `--text`）+ hint `div.mt-1 fs-1 leading-4`（激活 `--muted` / 非激活 `--faint`））+ `<Note>{t('settings.language.desc')}</Note>`；挂载 `window.api.getLanguage()` 回填 `setting`（卸载安全）；`pick(value)`：同值 / `saving` 忽略 → `window.api.saveLanguage(value)` → `setSetting(state.setting)` + `applyLanguageState(state)`（即时切换）→ `finally setSaving(false)`，异常吞掉保持旧值；**全部文案 `t('settings.language.*')`（8 个 key 见 `i18n` 域），0 裸中文**；纯灰阶、无动效、无 `inert` / `aria-hidden`。
- **挂载点**：`components/settings/AppearancePanel.tsx`（232 → **234** 非空）：在「主题」`</Section>` 之后、「界面风格」`<Section>` 之前渲染 `<LanguageSection />`（「语言」是外观页第二段）；其余区块与既有文案 0 改动；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）0 diff**（语言段自管状态，不经 App props）。
- 运行时 / 持久化 / `html lang` / 首屏缓存见 `i18n` 域（`lib/i18n.ts`、`hooks/useI18n.ts`、`theme-boot.js`、`settings:language:get/save`）。
- **截图**：`05-settings` 更新（外观 tab 在「主题」下方新增「语言」段：标题 `语言`、三张卡片 `跟随系统 / 中文 / English`（默认激活 `跟随系统`）、说明 Note `切换后立即生效，下次启动沿用这次选择。English 界面仍在逐步完善中。`；`SCENES` 05 的 `state` 描述已追加「主题下方含语言段」）；其余 19 场景 0 差异（`13` 既有日期差异）；`manifest.json` 仍 20 场景。

### 欢迎页、首启引导与首启二选一 i18n 化（2027-01-02 批次 6-B）

- **`Welcome.tsx`**（**435 非空，快照持平，≤435**）：`const { t, locale } = useI18n()`；全部界面文案改 `t('welcome.*')` / `t('app.name')`（backButton / loading / 空态 / 列表页头 + pickOrCreate / 卡片状态 / 重新定位 / 菜单 title + 三项 / 尾部小卡按钮 / confirm 标题正文 / notice 块 / 两行脚注与行内脚注）；`initial(name, fallback)` 调用 `initial(entry.name, t('welcome.avatarFallback'))`；卡片计数 `{t(entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other', { n: entry.itemCount })} · {formatRelative(entry.lastOpened, locale)}`；`relocate` 兜底 `t('welcome.relocateFailed')`；**DOM 结构 / 类名 / 交互逻辑 / 状态零变化**（中文视觉与原版逐像素一致，20 场景 0 差异）。
- **`SelfHealEntry.tsx`**（50）：`useI18n()`；`t('welcome.heal.restoreBackup')` / `rebuildFromXmp` / `corruptTitle` / `corruptBody` / `repair`；`SelfHealDialog` 调用不变（对话框本体仍中文，留给后续）。
- **`onboardingState.ts`**（45 → **46**）：`ONBOARDING_STEPS` 改 `{ titleKey, hintKey }`（`as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`，顺序 `build → import → rate` 不变）；`lunaris:onboarding:v1` 键与状态机语义不变。
- **`OnboardingSteps.tsx`**（67 → **70**）：`useI18n()`；`key={step.titleKey}`、`{t(step.titleKey)}`、`{t(step.hintKey)}`；关闭按钮加 **`data-onboarding-close`**（纯测试钩子，无视觉变化），`title` / `aria-label` = `t('onboarding.dismiss')`；`data-onboarding` 根节点 / 类名 / `flex-wrap` 不变。
- **`FirstRunDialog.tsx`**（67）：`useI18n()`；`firstRun.title / body / manage.title / manage.body / pro.title / pro.body / hint` 7 处替换；`role="dialog"` / `aria-modal` / `useModalFocus` 不变。
- **`lib/format.ts`**（70 → **82**）：`formatRelative(ms, locale = getLocale())` 词典化（`time.*` + `_one/_other` 字面量 key；阈值 `60_000 / 60 / 24 / 30 / 12` 不变）；`COLOR_OPTIONS` / `formatBytes` / `formatDate` 等其余导出不动。
- 未迁移（0 diff）：`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher`（其 `formatRelative` 沿用默认 locale，文件不改）/ `SelfHealDialog` / `selfheal/RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts`。
- 字典 69 key 与 `formatRelative` 口径见 `i18n` 域；切换 `English` 后欢迎页主体 / 首启引导三步 / 首启二选一为英文，顶栏与菜单仍中文（预期，6-D 外壳）。
- **截图**：中文 20 场景 0 差异且 20 张 PNG 0 diff（`baseline/manifest.json` 仅 +`"locale": "zh-CN"`）；新增英文基线 `tests/visual/baseline-en/` 2 场景（`01-welcome.png` 37,001 B / `08-onboarding-steps.png` 48,363 B + `manifest.json` `locale: "en-US"`）。

### 视觉回归基线（2026-12-31）

- 脚本：`scripts/check-screenshots.mjs`（`npm run check:screenshots` 校验 / `npm run update:screenshots` 重写），Electron + CDP 截图，sharp 逐像素 diff（通道差 >16 计差异像素；任一场景差异占比 >0.05% 判失败并产出 `.cache/screenshot-diff/report.json` 与 `*.diff.png`）。**6-B 起支持 `--locale zh|en`**（默认 `zh`；英文 `npm run check:screenshots:en` / `update:screenshots:en`）：英文读 `tests/visual/baseline-en/`、写 `.cache/screenshot-diff-en/`，只截图 / 比对 `en: true` 场景（当前 `01-welcome` / `08-onboarding-steps`），`--locale en --scene <非 en 场景>` 早退报错；manifest 顶层带 `locale`（zh `"zh-CN"` / en `"en-US"`）。
- 基线：`tests/visual/baseline/` **20 场景** 1480×920、DPR 1、classic 皮肤 + 深色主题 PNG + `manifest.json`：`01-welcome`、`02-empty-library`、`03-gallery`（24 张确定性 fixture 瀑布流）、`04-lightbox`（**方案 B 锁定常显态**：反引号切出沉浸后断言工具条 1 / 顶部信息 0.72 / 右箭头 0.45 再截）、`05-settings`（默认外观 tab；6-A 起在「主题」下方含「语言」段）、`06-pick-delivery`、`07-command-palette`、`08-onboarding-steps`、`09-cull-placeholder`（挑片台空态）、`10-deliver-empty`、`11-cull-report`、`12-cull-compare`、`13-pick-export-pdf`（4-C 新增：导出弹窗切「选片册 PDF」）、`14-project-detail`（4-A 新增 / 4-B 更新 / **4-E 更新**：项目详情 进度四步 + chips + 网格；头部含 回填成片 / 打包交付 / 标记已交付 / 编辑 / 删除）、`15-pairing`（4-B 新增：人工配对页）、`16-reply-preview`（4-D 新增：回传解析预览）、`17-delivery-bundle`（4-E 新增：项目打包交付对话框初始态）、`18-about-metrics`（5-B 新增：关于页「本地使用统计」段，种子见上；**两个执行环境各有确定性变体**——归档基线为本机 295,029 B，Trae 环境 6307 px / 0.4632% 差异属已知环境差异，不得再重录该场景基线）、`19-agent-write-confirm`（5-C 新增：AI 助手接入页写权限二次确认弹窗）、`20-crash-recovery`（5-D 新增：崩溃后诊断包引导弹窗，种子 `userData/session.json` `fatal: true` + 固定 `summary`，截图后点「知道了」关闭并继续 01–19 场景）。
- 确定性措施：临时 userData/图库；sharp 生成固定 24 张 fixture；固定主题/皮肤；`prefers-reduced-motion`；`--disable-features=OverlayScrollbar` + 会话内固定滚动容器；子进程 env 删除 `ELECTRON_RUN_AS_NODE`；`Page.bringToFront` + `Emulation.setFocusEmulationEnabled`；含滚动到底的场景（18）先 `waitStableText` 等布局稳定，再 `requestAnimationFrame` 连滚三帧并 `waitFor` 断言 `|scrollTop + clientHeight − scrollHeight| ≤ 1`（避免异步数据加载导致的滚动锚定 1px 位差）。启动前写 `userData/session.json` 种子（`fatal: true` + 固定 `summary`）供 20 场景；`CrashGuide` 在 `01-welcome` 截图前已点「知道了」关闭（后续 reload 后 `crashReport()` 返回 `null`，不再出现）；启动前写 `userData/config.json` `{ "language": "zh-CN" | "en-US" }`（6-B 起，不依赖系统语言）；欢迎页等待文本从字典动态 import 取 `welcome.newLibrary`，08 关闭按钮选 `[data-onboarding] [data-onboarding-close]`（6-B 起，跨语言稳定）。
- 英文基线（6-B 新增）：`tests/visual/baseline-en/`——`01-welcome.png`、`08-onboarding-steps.png` + `manifest.json`（`locale: "en-US"`，2 场景，字段同 zh：`id/file/description/state`）；只收已迁移且标 `en: true` 的场景，后续迁移 change 逐步补录；顶栏 / 菜单尚未迁移时英文基线含中文顶栏属预期（6-D 翻译外壳后重录这两张）。
- 本批为**本地必跑**，未接入 CI（待批次 2 在真实 CI 稳定 2 次后再评估）；脚本为 Windows 路径，mac 未实机验证。

---

## ② 硬约束

1. 网格选中环保持既有样式与粗细；不得改色值（跟随 `theme-token` 的 accent-border / accent，禁止写死金色）。
2. 人像工作台瀑布流（`PortraitWorkspace`）选中态只渲染 26px 勾徽标；不得出现外环、描边、位移、`transition` 属性或动画（主图库卡片规则见硬约束 11）。
3. 工作台保持三层；不新增"全部"开关或等价的总览入口。
4. 样式改动不得同时改布局、字号、间距（纯灰阶施工说明的前提）。
5. 视觉改动必须给网格与瀑布流两种视图、深色与浅色两套截图。
6. 禁止用 `aria-hidden` / `inert` 隐藏控件或装饰元素（含 `Logo`）；需要让装饰性 SVG 不进入无障碍树时，通过省略 `role` / `aria-label` 实现。
7. 视觉回归基线（`tests/visual/baseline/*.png` + `manifest.json`）是受保护资产：改任何可见样式 / 文案前后必须运行 `npm run check:screenshots`；只有确认是预期改动才可 `npm run update:screenshots` 并人工复核新基线；不得通过提高 diff 阈值、删场景或改确定性参数来绕过拦截。
8. 设置页六个标签的名称与副题以「设置页六个标签」表为准（不得再出现「外部 Agent」等旧称）；不得减少 / 新增标签或改变 id、顺序、图标；**设置项数量：批次 6 起仅允许新增「外观 → 语言」一项（批次 6-A，任务单唯一批准的新设置项），其余设置项不变**。
9. 设置页改动只进 `components/settings/` 面板 / hooks 或 `components/ui/` 原语（不得重建单文件巨石）；`SettingsDialog.tsx` 与 `components/settings/**` 每个非测试文件 ≤350 非空行（R3）；六页保持「用途 → 主区 → 高级折叠（`button[aria-expanded]`）」三段式，折叠不得用 `aria-hidden` / `inert` 隐藏交互控件。
10. 信息分层不得删除既有说明信息（加密提示、http 警告、五能力短说明与状态行、额度/缓存规则、两条链路独立、AI 助手 13=7+6 边界句、旧键与端口/token 与换机说明、人像只取 `person` 范围、自动索引细节、分类类目限制、XMP 只写人的判断、缩略图三档/上限/清理/重建影响、诊断包不含照片·路径·Key·DB、卸载提示等）；配置导出/导入仍可从「设置 → 存储位置」使用，「关于」页不得再出现该组。
11. 主图库卡片（`Gallery.tsx` `.card-thumb`）保持：无投影、默认 1px `--border`、悬停 1px `--accent-border` + `img scale(1.02)`、选中 / 选中+悬停 2px `--accent` inset（不叠加）、全局 `focus-visible` 焦点环保留；文件名保持图下常驻信息条（`FOOTER_H=24` 计入 `box.h`），不得恢复 42% 整图渐变遮罩或 hover-only 文件名；`hover: none` 下 `.card-actions` 常驻；不得改选择 / 拖拽 / 键盘 / aria 逻辑；`PortraitWorkspace` 例外不动。
12. 侧栏行样式保持：`.side-item` 34 / `.section-title` 30 / 选中透明底 + 文字提亮 + 2px 竖条（`--accent-emphasis`）/ `.active .count` muted / 折叠箭头 8×8 且热区 ≥24×24；不改侧栏条目、排序、分组、拖放、折叠语义与信息架构（顶层三区归批次 3）；`Gallery.tsx` / `Sidebar.tsx` 非空行只许降。
13. 欢迎页自愈入口保持：`index-missing` 的 notice 卡片含「从备份恢复…」「用 XMP 重建索引…」；`INDEX_CORRUPT` 错误显示损坏卡片 + 「修复索引…」；`SelfHealDialog` 保持 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc 与三模式（备份恢复 / XMP 重建 / 新建空库）；不承诺恢复 AI 评分 / 语义索引 / 缩略图；`App.tsx` 不改；默认欢迎态不得新增可见元素（6 场景 0 差异）。
14. 三模式外壳保持：顶栏 `nav[aria-label="主导航"]` 三项（`data-mode` / `aria-current="page"`）；非图库模式不渲染侧栏 / 详情面板；交付模式默认「项目」子页签（子页签「项目 | 选片单」，`data-deliver-tab`），项目为真实功能（列表 / 详情 / 新建），不得出现「即将上线」「批次 4 上线」类占位文案；「选片单」页签保留 `PickDelivery` 全部能力（草稿 / 回传 / 导出 / 删除 / 返回图库）；侧栏「选片交付」入口指向交付模式；`TitleBar.tsx` 不改（叠层组件方式，后续若改 TitleBar 布局需保证模式段与 ⌘K 按钮不重叠）。
15. 命令面板与首启三步保持：`mod+K` 在任何 tab（含输入框）可开、modal 打开时不响应；条目固定为 模式 3 + 动作 9 + 搜照片，不得引第三方命令面板库；面板 `role="dialog"` + `aria-modal` + `useModalFocus` + ↑↓/Enter/Esc；首启三步只由真实行为驱动、无自动消失计时、localStorage 键为 `lunaris:onboarding:v1`；新壳层代码进 `features/{shell,palette,onboarding}/`，`App.tsx` 非空行只降。
16. 挑片台 / 报告卡保持：`mode === 'cull'` 由 `CullWorkspace` 接管（无侧栏 / 无 inspector）；键位由 `useCullKeys` 接管、`useShortcuts` 让位；报告卡只在库模式顶部且可关闭、本次会话不重复弹；实验开关 `localStorage['lunaris:cull:experimental']` 关闭后不显示疑似模糊项/角标；文案只用「建议保留」「疑似模糊」「相似组」「连拍组」，不得写「已删除」类结论；`features/cull/**` 每个文件 ≤350 非空行。
17. 选片导出弹窗保持：HTML 为默认格式、行为与 4-A 之前一致（保存对话框 / 文件名 / 结果 / 会话）；PDF 选项含格式 / 语言 / 说明 / >300 张分册提示（不禁用）/ 阶段进度 / 取消 / 结果（页数）；导出中取消不报红；新增 UI 进 `features/pickbook/`（每文件 ≤350 非空），`PickExportDialog.tsx`（394）与 `App.tsx`（2431）非空行不增，新 tsx 无裸中文字面量。
18. 项目视图（交付模式）保持：默认「项目」子页签；`ProjectList`（统计行 + 已交付徽标 + 空态 + 未分组行）；`ProjectDetail`（进度四步 入围 / 已修 / 已选 / 已交付、四 chips 原片 / 成片 / 待修 / 已交付、网格移出、编辑、删除二次确认、标记 / 取消已交付）；`NewProjectDialog`（两来源 + 校验 + 导入进度）；弹层用 `components/ui` 原语（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）并合并进 `DeliverMode` 的 `onModalChange`；新代码进 `features/projects/`（每文件 ≤350 非空）；文案全部 `PROJECTS_COPY`（新 tsx 无裸中文字面量）；`App.tsx`（2431）0 diff、`PickDelivery.tsx`（600）非空行只减不增。
19. 成片回填界面保持：`ProjectDetail` 「回填成片」按钮（无原片禁用）+ 待配对提示条 +「去配对」；`RetouchedBackfillDialog`（`pickFolder` + 拖入 `getPathForFile` / `stopPropagation` → 进度 → 摘要「认领 N · 显式 a · 基名 b · EXIF c / 待配对 p / 缺成片 m / 多成片 k」+ 去配对 / 完成）；`PairingPage` 全屏弹层（待配对 | 已配对；成片大图 + 线索行 + 候选原片网格带「已有 N 张成片」角标；点选 = 配对并自动下一张；跳过；改配 / 取消配对；空态）；`ProjectPhotoGrid` 来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）与原片「成片 ×N」角标；全部新文案进 `features/projects/copy.ts`，新 tsx / ts 无裸中文字面量；`features/projects/**` 每文件 ≤350 非空；`DeliverMode.tsx` 0 diff。
20. 回传弹窗（`PickImportDialog`）保持：既有结构（选片单下拉、粘贴框、解析 / 确认导入、对不上编号提示、备注、Esc 关闭且解析 / 写入中不可关）不变；预览卡显示 要 / 要修 / 不要 最终计数（fix > reject > keep）、`paired` 行（「同时挂到原片与成片：额外 N 张」）、`fixQueue` 行（「补修队列 M 张原片（要修 a · 成片加选反查 b）」）——只读自 `preview`（缺省不显示，前端不重算）；提交启用含显式 `reject`；底部提示须与新旗标同步语义一致（不得再出现「不会动你自己的旗标」）；新文案直写 `PickImportDialog.tsx`（不做 copy.ts，非空行 ≤350）；`App.tsx` / `PickDelivery.tsx` 0 diff；`DeliverMode.tsx` 仅 notice 追加。
21. 导出校验与结果面板：`exportFinalsTo` 每张写出后必须写后回读（失败即 unlink 并计入 `failed`，`stage: 'verify'`，message 以「写后回读失败：」开头；`count` / `bytes` / `renamed` 不含失败；`files.length === count`）；`FinalsExportDialog.tsx` 非空行只减不增（≤440），结果区由 `features/delivery/FinalsResultPanel.tsx` 承载且保留「已导出 N 张」「重名已加序号」「重名已跳过」「N 张没能导出」「打开文件夹」「完成」；新 tsx 无裸中文字面量、纯灰阶、弹层既有约束不变；`App.tsx` / `DeliverMode.tsx` 0 diff。
22. 项目打包交付 UI：`ProjectDetail` 头部动作区抽至 `features/projects/ProjectHeaderActions.tsx`（新 ≤350），`ProjectDetail.tsx` 非空行只减不增（≤343，现 315）；「打包交付」按钮 `data-project-action="bundle"`、无成片禁用 + `title`「先回填成片」；`ProjectDeliverDialog` 保持 `role="dialog"` + `aria-modal` + `useModalFocus` + Esc（运行中不可关）、范围两选 `data-delivery-scope="selected|all"`（selected 为 0 时禁用且默认 all）、设置摘要只读（取自 `finalsDefaults`，命名固定原名 + 同名加序号）、「标记项目为已交付」默认勾选、进度（`delivery:progress`）、结果区（已交付 N 张 · 大小 · 目录 · 范围行 · 清单说明 · 交付状态行 · 写后回读行 · 失败列表）与「打开文件夹」；`features/delivery/**`、`ProjectHeaderActions.tsx` 每文件 ≤350；全部新文案进 `DELIVERY_COPY` / `PROJECTS_COPY`；`DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` / `App.tsx` 0 diff。
23. 截图 17 场景：新增 `17-delivery-bundle` + 更新 `14-project-detail`；其余 15 场景 0 差异；`manifest.json` 17 场景；`update:screenshots` 后复跑 17 场景通过；不得通过提高阈值 / 删场景绕过。
24. 更新胶囊与默认更新源 UI 约束（批次 5-A）：`UpdatePill` 只读既有 `updateEnabled / updateStatus / onUpdateStatus / updateInstall`（**不新增 IPC**、不显示更新 URL / token）；`updateEnabled=false` 不渲染任何 DOM；三态 `data-update-pill` 与 `role="status"` / `aria-live="polite"`（非交互态）/ 按钮（`downloaded`）按上表；新代码进 `features/update/`（每文件 ≤350 非空）、文案全部 `UPDATE_COPY`（新 tsx 无裸中文字面量）、纯灰阶、无新动效；`TitleBarWithModes.tsx` ≤70（现 48）；`App.tsx`（2431）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；`AboutPanel` / `useAboutSettings` 0 diff；17 场景 0 差异（不得用 `update:screenshots` 掩盖）。
25. 关于页「本地使用统计」段（批次 5-B）：只读 `metricsSummary` / 调 `metricsExport` / `metricsReset`（**不新增其它 IPC**）；6 行摘要用 `data-metrics-line={key}`、顺序固定、文案按 `metricsView.metricsLines`（`待观察` / `暂无` / `尚未记录` / `33%`）；说明必须含「不会上传」与「不含照片、文件名、路径、账号或会话内容」；清空统计必须两段式确认（`确认清空？` 4 秒复原）；文案全部进 `components/settings/copy.ts`（新 ts/tsx 无裸中文字面量）；`components/settings/**` 每文件 ≤350 非空（`AboutPanel` 295 / `useAboutSettings` 140 / `copy` 153 / `metricsView` 53）；`SettingsDialog.tsx` 0 diff；既有文案（`ABOUT_PURPOSE` / `ABOUT_DIAG_DESC` / `ABOUT_UNINSTALL_NOTE`）与六 tab 结构不得改动；纯灰阶、L1 动效、`prefers-reduced-motion`；截图 18 场景（新增 `18-about-metrics` + 其余 17 场景 0 差异；该场景含版本号，升版本需重录）。
26. MCP 权限收尾 UI 约束（批次 5-C）：写开关关→开必须经应用内 `Modal` 二次确认（标题 `允许 AI 助手整理照片信息？`、正文含 6 类写能力与边界、按钮 `取消` / `确认开启`；取消 / Esc / 遮罩不保存；关闭与总开关不弹；**无「不再提示 / 总是允许」**）；`AgentConfirmHost` 只读 `onAgentConfirmRequest` / 调 `agentConfirmResponse`（不新增其它 IPC）、队列逐个显示、用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc）、根节点 `data-agent-confirm`、纯灰阶；`AgentAuditSection` 按钮 `导出审计日志…` + 提示行；文案全部进 `components/settings/copy.ts` 与 `features/agent/copy.ts`（新 tsx 无裸中文字面量）；`components/settings/**` 与 `features/agent/**` 每文件 ≤350 非空（`AgentPanel` 227 / `AgentAuditSection` 88 / `useAgentAccess` 115 / `copy` 165 / `AgentConfirmHost` 46 / `features/agent/copy` 12）；`TitleBarWithModes.tsx` ≤70（现 50）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；`AGENT_ERROR_CODES` 8 个（+`confirm_denied`）；截图 19 场景（新增 `19-agent-write-confirm` + 其余 18 场景 0 差异；`18-about-metrics` 由滚动竞态修复重录）。
27. 崩溃后诊断包引导 UI 约束（批次 5-D）：`CrashGuide` 只读 `crashReport` / 调 `crashAck`（**不新增其它 IPC**）、导出复用 `exportDiagnostic`、打开日志目录复用 `openLogDir`；无报告不渲染任何 DOM；用 `components/ui` 的 `Modal`（`role="dialog"` + `aria-modal` + 焦点循环 + Esc）、根节点 `data-crash-guide`、纯灰阶；标题 `上次运行异常退出`、fatal 显示「错误摘要」、提示必须含「脱敏」与「不含照片、图库路径、API Key 与数据库文件」；按钮 `打开日志目录` / `知道了` / `导出诊断包…`（`busy` 时 `导出中…` 禁用）；关闭 / Esc / 遮罩 = `crashAck`；文案全部进 `features/reliability/copy.ts`（新 tsx 无裸中文字面量）；错误统一 `explainError`；`features/reliability/**` 每文件 ≤350 非空（`CrashGuide` 94 / `copy` 14）；`TitleBarWithModes.tsx` ≤70（现 52）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `ipc.ts`（1599）/ `preload`（366）/ `types.ts`（1307）0 diff；截图 20 场景（新增 `20-crash-recovery` + 其余 19 场景 0 差异；`18-about-metrics` 两个执行环境各有确定性变体，归档基线为本机 295,029 B）。
28. i18n P0 语言段 UI 约束（批次 6-A）：`LanguageSection` 只调 `getLanguage` / `saveLanguage`（**不新增其它 IPC**）、状态自管（`App.tsx` / `SettingsDialog.tsx` 0 diff）；三选项 `data-language-option="system|zh-CN|en-US"`、`aria-pressed`、`disabled={saving}`、激活样式同主题卡；全部文案 `t('settings.language.*')`（新 tsx 0 裸中文）；纯灰阶、无 `inert` / `aria-hidden`；`components/settings/**` 每文件 ≤350 非空（`LanguageSection` 94 / `AppearancePanel` 234）；`components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）0 diff；语言切换必须即时生效（订阅组件重渲）且默认 `system` 下中文界面除新增段外无变化；`05-settings` 基线更新、其余 19 场景 0 差异。
29. 欢迎页与首启引导 i18n 迁移 UI 约束（批次 6-B）：只换文案来源（`t()`）不改 DOM 结构 / 类名 / 交互（中文 20 场景 0 差异是硬证据）；`Welcome.tsx` **≤435 非空（快照只降不涨）**；改动 ts / tsx 文案全部走 `t()`（无裸中文；`onboardingState.ts` 只存 key）；`ONBOARDING_STEPS` 改 `titleKey / hintKey`（顺序 / 步数不变）；`OnboardingSteps` 关闭按钮加 `data-onboarding-close`（纯测试钩子）；`Welcome` 的 `initial(name, fallback)`、计数 `_one/_other` 字面量选择、`formatRelative(ms, locale)`（默认 `getLocale()`）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` 0 diff；英文基线只含 `en: true` 场景（`tests/visual/baseline-en/`：01 / 08 + manifest `locale: "en-US"`）；中文基线 PNG 0 diff、`baseline/manifest.json` 仅 +`"locale": "zh-CN"` 一行；`check:i18n` 基线只降（285 文件 / 4,653 行）。

---

## ③ 判定 / 验收

- [ ] 网格视图：选中卡片有外环，未选中无外环；截图为证。
- [ ] 人像工作台瀑布流视图：选中只出现 26px 勾徽标；DOM 中无 ring/border/transform/transition 的选中态样式。
- [ ] 工作台三层结构不变；搜索全量源码与文案无"全部"开关残留。
- [ ] 深色 / 浅色截图各一组；`npm run typecheck` 与 `npm test` 全绿。
- [ ] 欢迎页 Logo 旁有同名可见文字时只播报一次「拾帧」；`npm run check:ui-guards` 全绿且无 `aria-hidden` / `inert` 新增。
- [ ] UI 类 change 交付前 `npm run check:screenshots` 连续两次通过（6 场景 0 差异）；如有预期视觉变化，已 `npm run update:screenshots` 更新基线并人工复核、在 change 中说明原因。
- [x] 设置弹层 6 个标签的 label / hint 与表逐项一致，id / 顺序 / 图标 / 设置项数量不变，界面无「外部 Agent」旧称（2026-12-31 批次 1）。
- [x] 批次 1（`refine-copy-and-naming`）仅 `05-settings` 场景因文案预期更新基线（3,523 px / 0.2587%，全部来自 tab 副题与皮肤提示语），其余 5 场景 0 差异；更新后复跑 6 场景 0 差异（2026-12-31）。
- [x] 批次 2-A（`add-ui-kit-and-settings-panels`）落地：`SettingsDialog.tsx` 2,768 → 173 非空行；`components/settings/**` 26 文件与 `components/ui/**` 全部 ≤350 非空行；6 个 panel 均含 `PanelIntro` + `Collapsible`；配置导出/导入已在 `StorageDataSection` 且 `AboutPanel` 无该组；`check:architecture` 全绿、快照 30 条无上调；`npm test` 58 文件 / 339 用例全过（2026-12-31）。
- [x] 批次 2-A 视觉回归：仅 `05-settings.png` 预期更新（282,496 → 278,464 B），`manifest.json` 未变；复跑 6 场景 0 差异（2026-12-31）。
- [x] 批次 2-B（`refine-gallery-cards-and-sidebar`）：主图库卡片去投影 / 默认 1px / 悬停 1px + `scale(1.02)` / 选中 2px 不叠加；42% 渐变遮罩删除、图下 24px 文件名常驻（`FOOTER_H` 计入 `box.h`）；`@media (hover: none)` 常驻规则；`PortraitWorkspace` 无 diff（2026-12-31）。
- [x] 批次 2-B 侧栏：`.side-item` 34、`.section-title` 30、选中透明底 + `var(--text)` + `::before` 2px×18px 竖条、`.active .count` muted、`SidebarChevron` 8×8 + 热区 24×24；`Gallery.tsx` 524 / `Sidebar.tsx` 1449 非空行不增；`check:architecture` 206 文件全绿（2026-12-31）。
- [x] 批次 2-B 视觉基线：`02-empty-library`（62,634 → 64,043）、`03-gallery`（463,750 → 446,640）、`05-settings`（278,464 → 279,342）因侧栏 / 卡片预期更新，`01-welcome` / `04-lightbox` / `06-pick-delivery` 未变；复跑 6 场景 0 差异（2026-12-31）。
- [x] 批次 2-C（`add-data-self-heal`）入口：`SelfHealEntry`（notice 两按钮 / corrupt 卡片 + 修复索引…）、`SelfHealDialog` 三模式（备份列表 / 选 zip / XMP 重建进度与报告 / 新建空库二次确认）、`role="dialog"` + `aria-modal` + `useModalFocus` + Esc、错误 `explainError`、完成后 `onReady(dir)`；`Welcome.tsx` 439 → 435 非空行（已快照下调）；`App.tsx` 无 diff（2026-12-31）。
- [x] 批次 2-C 视觉回归：`npm run check:screenshots` 6 场景 0 差异（默认欢迎态未新增元素）；`npm run build` 通过（2026-12-31）。
- [x] 批次 3-A（`add-mode-shell-and-command-palette`）：三模式顶栏（`ModeTabs` `data-mode`/`aria-current`、`lunaris:shell-mode` 持久化）、`cull` 占位与 `deliver`（PickDelivery + 「先在项目里创建选片单」+ 项目「即将上线」占位）、侧栏只在图库模式、侧栏「选片交付」→交付模式；命令面板（`mod+K` 输入框可触发、3 模式 + 9 动作 + 搜照片、role=dialog + combobox/listbox + 键盘）；首启三步（`lunaris:onboarding:v1`、真实行为驱动、无定时器、`FirstImportHint` 已删）；`App.tsx` 2,434（−58）、`PickDelivery` 601（−6）、新 features 最大 173 非空（2026-12-31）。
- [x] 批次 3-A 视觉回归：现有 5 张更新（01/02/03/05/06；`04-lightbox` 未变）+ 新增 `07-command-palette` / `08-onboarding-steps` / `09-cull-placeholder` / `10-deliver-empty`（共 10 场景）；复跑 10 场景 0 差异，`manifest.json` 更新（2026-12-31）。
- [x] 批次 3-C（`add-cull-analysis-and-picker`）：`CullWorkspace` 接管 `mode==='cull'`（`CullModePlaceholder` 已删）、`useCullKeys` 键位与 `useShortcuts` 让位、`CullCompare` 2-up/4-up 采纳、`CullReportCard`（库模式顶部 + 自动分析 + 三态）、实验开关 `lunaris:cull:experimental`；`App.tsx` 2,434（不增）、新 `features/cull/**` 最大 336 非空（2026-12-31）。
- [x] 批次 3-C 视觉回归：`09-cull-placeholder` 更新为挑片台画面 + 新增 `11-cull-report` / `12-cull-compare`；其余 10 张 0 差异；复跑 **12 场景 0 差异**，`manifest.json` 更新（2026-12-31）。
- [x] 批次 4-C（`add-pdf-pickbook`）：导出弹窗新增格式切换（浏览页 HTML 默认 / 选片册 PDF）、PDF 语言（中文 / English）、PDF 说明、>300 张分册提示、阶段进度、PDF 取消（`pickExportCancel`，取消不报红提示「已取消」）、PDF 结果（页数 / 分册提示）；`pickExportNotice` 区分 HTML / PDF；新增 `features/pickbook/` 6 文件（最大 94 非空）；`PickExportDialog` 409 → 394、`App` 2434 → 2431；新 tsx 无裸中文字面量（2026-12-31）。
- [x] 批次 4-C 视觉回归：新增 `13-pick-export-pdf`（图库选 2 张 → 导出弹窗切「选片册 PDF」）；其余 12 场景 0 差异；复跑 **13 场景 0 差异**，`manifest.json` 更新（2026-12-31）。
- [x] 批次 4-A（`add-projects`）：交付模式子页签「项目（默认）| 选片单」；`ProjectList` / `ProjectDetail` / `ProjectDialogs`（编辑 + 删除确认）/ `NewProjectDialog`（从图库选照片 / 从文件夹导入）/ `ProjectPhotoGrid`；`features/projects/` 9 文件（最大 `NewProjectDialog` 333 非空）+ `copy.ts` 全 key、新 tsx 无裸中文字面量；`PickDelivery` 去「即将上线」徽标 + 新空态（601 → 600）；`App.tsx` 0 diff（2431）；无图库空态「先打开图库」（2027-01-01）。
- [x] 批次 4-A 视觉回归：`06-pick-delivery` / `10-deliver-empty` 更新为默认项目页签空态 + 子页签条 + 未分组 24 张；新增 `14-project-detail`（入围 6 · 已修 0 · 已选 3 · 已交付 0 + 四 chips + 网格）；`13-pick-export-pdf` 一并重录（日期文案，见观察）；复跑 **14 场景通过**，`manifest.json` 更新（2027-01-01）。
- [x] 批次 4-B（`add-retouched-backfill`）：`RetouchedBackfillDialog`（选文件夹 / 拖入 → 进度 → 摘要 + 去配对）、`PairingPage`（待配对 1 / 6 + 「已有 2 张成片」角标 + 线索行 + 跳过 + 已配对改配 / 取消配对）、`ProjectDetail`「回填成片」+ 待配对提示条、`ProjectPhotoGrid` 来源徽标 + ×N；`features/projects/` 新增 4 文件（`RetouchedBackfillDialog` 168 / `PairingPage` 230 / `PairingCandidates` 121 / `PairingPairedList` 165 / `usePairing` 206）全部 ≤350；`copy.ts` 103 → 178；`DeliverMode.tsx` 0 diff；新 tsx / ts 无裸中文字面量（2027-01-01）。
- [x] 批次 4-B 视觉回归：新增 `15-pairing`；更新 `14-project-detail`（已修 4、成片 6 张含来源徽标、待配对提示条）；复跑 **15 场景通过**（14 / 15 零差异；`13-pick-export-pdf` 380 px / 0.0279% 属既有日期问题），`manifest.json` 更新（2027-01-01）。
- [x] 批次 4-D（`extend-pick-reply`）：`PickImportDialog` 预览卡 要 / 要修 / 不要 计数 + 「同时挂到原片与成片：额外 N 张」+ 「补修队列 M 张原片（要修 a · 成片加选反查 b）」；提交启用含显式 `reject`；输入 / 底部提示更新（「回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）」）；`SAMPLE` 新格式；`DeliverMode` notice 追加配对 / 补修；`App.tsx` / `PickDelivery.tsx` 0 diff（2027-01-01）。
- [x] 批次 4-D 视觉回归：新增 `16-reply-preview`（选片单 6 张 + 3 张成片配对 → 粘贴反馈 `要：1、3-4；要修：5；不要：6` → 解析）；复跑 **16 场景通过**（`16-reply-preview` 0 差异；`13-pick-export-pdf` 398 px / 0.0292% 属既有日期问题），`manifest.json` 更新（2027-01-01）。
- [x] 批次 4-E（`add-delivery-bundle`）：`FinalsResultPanel` 抽出（写后回读行 + 文件明细 ≤8 行 + `另有 N 张见文件夹` + 失败区保留）；`FinalsExportDialog.tsx` 470 → **440**（只减）且 `--snapshot` 下调；`App.tsx` 2431 / `DeliverMode.tsx` 201 **0 diff**（2027-01-01）。
- [x] 批次 4-E：`ProjectHeaderActions.tsx`（回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除；`data-project-action="bundle"`，无成片禁用 + title「先回填成片」）；`ProjectDetail.tsx` 343 → **315**；`ProjectDeliverDialog`（260）/ `BundleResultPanel`（60）/ `view.ts`（55）/ `copy.ts`（60）（全部 ≤350）；`view.test.ts` 10 用例（`settingsSummary` 4 变体 / `verifyLine` 通过 + 回读失败 / `defaultScope` / `canSubmitBundle` / `scopeLabel` / `bundleScopeLine` / `finalsFileDims` / `retouchedSelectedCount`）（2027-01-01）。
- [x] 批次 4-E 视觉回归：新增 `17-delivery-bundle`（基线图人工复核：范围默认选中「客户要的成片 · 2 张」+「全部成片 · 3 张」+ 设置摘要 `JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS` + 已勾选「打包完成后标记项目为已交付」+ 取消 / 选择位置并打包）+ 更新 `14-project-detail`（头部新增「打包交付」按钮）；复跑 **17 场景通过**（新基线 0 差异；`13-pick-export-pdf` 394 px / 0.0289% 属既有日期问题），`manifest.json` 更新（2027-01-01）。
- [x] 批次 5-A（`enable-update-channel`）：`features/update/UpdatePill.tsx`（60）+ `copy.ts`（9）：`available` / `downloading` 为 `role="status"` + `aria-live="polite"` 文本胶囊、`downloaded` 为按钮（点击 `updateInstall`）、其它状态与 `updateEnabled=false` 返回 `null`；`data-update-pill` 三态；文案全走 `UPDATE_COPY`（新 tsx 无裸中文字面量）；`TitleBarWithModes.tsx` 48 非空（右侧 `flex items-center gap-2` 收容 `UpdatePill` + `CommandPaletteButton`）；`App.tsx` / `AboutPanel` / `useAboutSettings` 0 diff（2027-01-01）。
- [x] 批次 5-A 视觉回归：17 场景 **0 差异**（`13-pick-export-pdf` 392 px / 0.0288% 属既有日期问题；其余 16 场景 0）；未改基线、未改场景（开发态胶囊不渲染）（2027-01-01）。
- [x] 批次 5-B（`add-local-metrics`）：`metricsView.ts` `metricsLines` 6 行 + `copy.ts` `ABOUT_METRICS_*`；`AboutPanel.tsx` 205 → **295**（本地使用统计 Section：说明 + 6 行 `data-metrics-line` + 导出 JSON… / 导出 CSV… / 清空统计两段式 `确认清空？` 4 秒复原 + 提示行）；`useAboutSettings.ts` 92 → **140**（`metrics` / `exportMetrics` / `resetMetrics`）；`SettingsDialog.tsx` 0 diff；新 ts/tsx 无裸中文字面量；`metricsView.test.ts` 8+ 用例、`settingsCopy.test.ts` +≥2 断言（2027-01-01）。
- [x] 批次 5-B 视觉回归：新增 `18-about-metrics`（启动前写 `metrics.json` 种子 → 关于 tab → 断言 6 行 + `启动 12 次 · 使用 4 天 · 回访 D1 是 · D7 是` / `启动耗时：首次 900 ms · 中位 900 ms` / `回传率 33%` → 基线图人工复核：说明 + 6 行 + 导出 JSON… / 导出 CSV… / 清空统计）；首跑基线 1px 子像素位差（6307 px / 0.4632%，内容逐字一致；两次独立运行 current 逐像素一致）→ WorkBuddy 重录该场景基线并复跑 **18 场景通过**（`18-about-metrics` 0 差异；其余 16 场景 0；`13-pick-export-pdf` 366 px / 0.0269% 既有日期），`manifest.json` 18 场景（2027-01-01）。
- [x] 批次 5-C（`harden-agent-access`）：`AgentPanel.tsx` 169 → **227**（写开关关→开弹 `Modal`「允许 AI 助手整理照片信息？」：正文 + 6 类写能力清单 + `取消` / `确认开启`；取消 / Esc / 遮罩不保存；关闭与总开关不弹；无「不再提示」）；`AgentAuditSection.tsx` 63 → **88**（`导出审计日志…` 按钮 + 成功 / 失败提示行）；`useAgentAccess.ts` 89 → **115**（`agentAuditBusy / Msg / Error` + `exportAgentAudit()`）；`AgentConfirmHost.tsx`（46）+ `features/agent/copy.ts`（12）（队列 `Modal`、动作中文、参数摘要、拒绝 / 允许这一次、`data-agent-confirm`、`TitleBarWithModes` 48 → **50**）；`components/settings/copy.ts` 153 → **165**（`AGENT_WRITE_CONFIRM_*` / `AGENT_AUDIT_EXPORT*` / `AGENT_ERROR_CODES` 8 个 + `confirm_denied` 标签）；新 tsx 无裸中文字面量；`App.tsx` 2431 / `SettingsDialog.tsx` 173 0 diff（2027-01-01）。
- [x] 批次 5-C 视觉回归：新增 `19-agent-write-confirm`（基线图人工复核：标题「允许 AI 助手整理照片信息？」+ 6 类写能力 + 边界说明 + 取消 / 确认开启；背景 AI 助手接入页含「已开启 AI 助手接入（只读）：写工具会被拒绝」）；验收首跑 `18-about-metrics` 再出 6307 px 差异（Trae 重录为 321 行起 295,496 B，WorkBuddy 本机 current 320 行起 295,029 B，两次独立运行逐像素一致）→ 根因 `scrollTop = scrollHeight` 早于异步统计加载完成触发滚动锚定 1px 位差 → 修 `scripts/check-screenshots.mjs` 18 场景滚动段（`waitStableText` 后再滚 + 连滚三帧 + `waitFor` 断言到底）并重录 18 基线（295,029 B）→ 全量复跑 **19 场景通过**（`18` / `19` 0 差异；其余 16 场景 0；`13` 286 px / 0.0210% 既有日期），`manifest.json` 19 场景（2027-01-01）。
- [x] 批次 5-D（`harden-reliability`）：`features/reliability/copy.ts`（14）+ `CrashGuide.tsx`（94）（挂载 `crashReport()`；无报告返回 `null`；`Modal` + `data-crash-guide`；标题「上次运行异常退出」；`bodyFatal` / `bodyGeneric`；fatal 且有 summary 显示「错误摘要」卡；hint 含「脱敏」与「不含照片、图库路径、API Key 与数据库文件」；`打开日志目录` / `知道了` / `导出诊断包…`（busy 时 `导出中…` 禁用）；导出复用 `exportDiagnostic`（取消不提示 / 成功 `已导出到 path（size）` / 失败红）；打开日志目录失败红；关闭 / Esc / 遮罩 → `crashAck()` 后消失）；`TitleBarWithModes.tsx` 50 → **52**（`<AgentConfirmHost />` 后渲染 `<CrashGuide />`）；新 tsx 无裸中文字面量、`explainError`、纯灰阶；`App.tsx` 2431 / `SettingsDialog.tsx` 173 0 diff（2027-01-02）。
- [x] 批次 5-D 视觉回归：新增 `20-crash-recovery`（基线图人工复核：标题「上次运行异常退出」+ `错误摘要` 卡 `TypeError: Cannot read properties of undefined (reading "id")` + hint + 打开日志目录 / 知道了 / 导出诊断包…；背景欢迎页 dark classic）；验收首跑 `18-about-metrics` 差 6307 px / 0.4632%（Trae 环境把基线重录为 295,304 B，本机 current 295,029 B 与 5-C 归档基线逐字节一致；文本逐字一致、逐行 1px 字基取整差异，两个环境各自稳定；与滚动脚本改法无关）→ **回退 18 基线为 5-C 归档版（295,029 B）** 并约定：18 场景两环境各有一个确定性变体，Trae 侧再见约 6307 px 差异属已知环境差异、不得再重录 → 全量复跑 **20 场景通过**（`18` / `20` 0 差异；其余 17 场景 0；`13` 249 px / 0.0183% 既有日期），`manifest.json` 20 场景（2027-01-02）。
- [x] 批次 6-A（`add-i18n-foundation`）：`components/settings/LanguageSection.tsx`（94）：三选项 `跟随系统 / 中文 / English`（`data-language-option`、`aria-pressed`、`disabled={saving}`、激活样式同主题卡）、`<Note>`、挂载 `getLanguage()` 回填、`saveLanguage` → `applyLanguageState` 即时切换、同值与保存中忽略、异常吞掉；全部文案 `t('settings.language.*')`、0 裸中文、纯灰阶；挂 `AppearancePanel.tsx`（232 → **234**，「主题」后「界面风格」前）；`App.tsx` 2431 / `SettingsDialog.tsx` 173 / `settings/copy.ts` 165 / `settingsCopy.test.ts` 83 0 diff；六 tab 名称 / 顺序 / 图标 / 副题未动（2027-01-02）。
- [x] 批次 6-A 视觉回归：`05-settings` 更新（282,278 → **287,587** B；基线图人工复核：外观 tab「主题」下方新增「语言」段——标题 `语言` + 三张选项卡 `跟随系统`（激活高亮）/ `中文` / `English` + 说明 Note + 下方「界面风格」）；`SCENES` 05 `state` 与 `manifest.json` 同步；复跑 **20 场景通过**（`05` 0 差异；其余 18 场景 0 差异；`13-pick-export-pdf` 353 px / 0.0259% 既有日期），`manifest.json` 仍 20 场景（2027-01-02）。
- [x] 批次 6-B（`localize-welcome-onboarding`）：`Welcome.tsx`（**435 持平**）全部文案 `t()`（`initial(name, fallback)`、计数 `count_one/other` + `formatRelative(lastOpened, locale)`、confirm 标题正文、notice 块、菜单、脚注、backButton）；`SelfHealEntry.tsx`（50）5 条 `welcome.heal.*`；`onboardingState.ts`（46）`ONBOARDING_STEPS` → `titleKey / hintKey`；`OnboardingSteps.tsx`（70）`t()` + 关闭按钮 `data-onboarding-close`；`FirstRunDialog.tsx`（67）7 条 `firstRun.*`；`lib/format.ts`（82）`formatRelative(ms, locale = getLocale())` 词典化（`agoKey` 字面量 key，阈值不变）；DOM / 类名 / 交互不变；`App.tsx` 2431 / `SettingsDialog.tsx` 173 / 外壳 / 设置 / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` 0 diff；字典 69 key / 测试 97 文件 717 用例（`format.test.ts` +4、`onboardingState.test.ts` +1）（2027-01-02）。
- [x] 批次 6-B 视觉回归：中文 `check:screenshots` **20 场景 0 差异**（`13-pick-export-pdf` 461 px / 0.0339% 既有日期）且 `tests/visual/baseline/*.png` 0 diff、`baseline/manifest.json` 仅 +`"locale": "zh-CN"`；新增英文基线 `tests/visual/baseline-en/`（`01-welcome.png` 37,001 B / `08-onboarding-steps.png` 48,363 B / `manifest.json` `locale: "en-US"` 2 场景）经人工复核（`Framepick` / 副题 / `New library` / `Open existing library` / 两行脚注；三步引导英文完整无溢出；顶栏菜单仍中文属预期）；`check:screenshots:en` **2 场景 0 差异**（2027-01-02）。
