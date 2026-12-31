# 归档说明 · add-ui-kit-and-settings-panels（批次 2-A：UI kit 1.0 + 设置六页拆分与信息分层）

**归档日期**：2026-12-31
**施工方**：Trae（commit `4a27044 feat(settings): 批次 2-A UI kit 1.0 与设置六页拆分分层`，53 文件 +5,247/−2,786）
**提案方 / 验收方**：WorkBuddy（change 四件套 `4b1be43`；验收含全套命令复跑、逐文件行数核对、文案与迁移抽查、图鉴页浏览器实测）
**结果**：**13/13 条验收全部通过** → 本 change 归档；五份 specs delta 已合入 `ui-kit`（新建域）/ `theme-token` / `workspace-ux` / `external-agent-access` / `llm-capability`。
**性质**：UI 基座（原语 + 自绘下拉 + 焦点环弱化 + 图鉴页）与设置页物理拆分 + 信息分层；**零主进程 / 零 IPC / 零设置键 / 零 schema / 零依赖改动**。

---

## 交付物（commit `4a27044`）

| 类型 | 文件 |
| --- | --- |
| UI kit 1.0（新） | `src/renderer/src/components/ui/`：`Button.tsx`（variant primary/ghost/danger/danger-solid；size sm/md/lg → `.btn-sm/.btn/.btn-lg` 28/32/38，无第四档）、`IconButton.tsx`（方形同三档、必填 aria-label）、`Field.tsx`（Field / FieldRow / SwitchRow）、`Select.tsx`（自绘下拉）+ `selectLogic.ts` + `selectLogic.test.ts`、`Menu.tsx`、`Modal.tsx`（role=dialog + aria-modal + useModalFocus）、`Toast.tsx`（Toast + useToast，不接 App.tsx）、`index.ts`（含 `SearchInput` 兼容再导出） |
| 组件图鉴页（新） | `src/renderer/kit.html` + `src/renderer/src/dev/kit.tsx` + `KitGallery.tsx`（273 非空行）；`electron.vite.config.ts` renderer 多页 `input: { index, kit }`；`out/renderer/kit.html` + `assets/kit-*.js` 16.4 kB；**不改 App.tsx** |
| 设计 token（改） | `styles.css`：`--focus-ring` 5 主题统一 `#8A8E96`；新增 `--select-hover / --select-selected / --select-selected-text`（深/高对比/night `#2E2E2E / #3A3A3A / #F0F0F0`，浅/paper `#F1F2F4 / #E7E9EC / #1C1C1E`）；`.input:focus-visible` 改 1px `--focus-ring` 描边 + 12% 外发光；全局 `:focus-visible`（2px + offset 2px）保留 |
| 对比度守卫（改） | `scripts/check-contrast.mjs` 新增 `focus-ring/bg ≥ 3.0`、`focus-ring/panel ≥ 3.0`、`select-selected-text/select-selected ≥ 4.5` 三条断言 |
| 设置拆分（改+新） | `SettingsDialog.tsx` 2,768 非空行 → **173**（−93.7%）：壳（dialog 容器 + 6 tab 导航 + `initialTab` + 数据 hooks 托管）；`components/settings/` 26 个文件：6 panel（Appearance 232 / LlmPanel 61 + LlmModelsSection 165 + LlmModelForm 226 + LlmCapabilitiesSection 90 + LlmAdvancedSection 113 + LlmUsageSummary 64 + LlmCacheSummary 43 / AgentPanel 169 + AgentAuditSection 63 + agentConnection 49 / SemanticPanel 205 + SemanticCategoriesSection 147 + SemanticScopeSection 95 / StoragePanel 257 + StorageDataSection 78 / AboutPanel 205）+ hooks + `shared.tsx`（PanelIntro / Section / Card / Note / Collapsible）+ `copy.ts`（135 行集中文案）+ `types.ts` + `llmDraft.ts` |
| 自绘下拉替换 | 3 处原生 `<select>`（原 986 / 1759 / 2401）→ `<Select>`：`LlmCapabilitiesSection.tsx:64`（路由）、`LlmModelForm.tsx:56`、`StoragePanel.tsx:125`（高清上限）；settings 生产代码原生 `<select>` **0 处**（`settingsCopy.test.ts` 断言把守） |
| 迁移与文案 | 配置导出 / 导入 / 重新载入整组 → `StorageDataSection.tsx`（存储位置）且 `AboutPanel.tsx` 无该组；自动备份入口 → 打开既有 `AutoBackupDialog`；`AgentPanel`：标题「让 AI 助手管理图库」/ 对照说明 / 连接状态行（`deriveAgentConnection` 三态 + `findLastSuccess` + `formatClock`，零 IPC）/ 总开关「允许外部助手连接拾帧」/ 写入开关「允许整理照片信息」/ 客户端入口（Trae / WorkBuddy / Codex / 其他）/ 高级折叠（片段+复制、旧键 `cunzhao`、本机通信、端口/token、换机说明、错误码 chips）；空态「还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。」；`HelpDialog` 未改（0 处过时路径：仍为「关于 → 导出诊断日志」「设置 → 存储位置」） |
| 测试（新） | `ui/selectLogic.test.ts`（87 行）、`settings/agentConnection.test.ts`（71 行）、`settings/settingsCopy.test.ts`（60 行，含防旧称/防原生 select 断言）：测试 **55→58 文件、325→339 用例**（+3 / +14） |
| 视觉基线 | `tests/visual/baseline/05-settings.png`（282,496 → 278,464 B）；`manifest.json` 未变；其余 5 张未动 |
| 快照（改） | `scripts/architecture-baseline.json`：移除 `SettingsDialog.tsx`（2768）条目（降到 350 以下自动出快照），其余 30 条无上调；`generatedAtCommit` → `4b1be43` |

---

## 验收证据（13 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 拆分与行数 | ✅ `SettingsDialog.tsx` 非空 173（≤350，原 2,768）；`components/settings/**`（26 文件）、`components/ui/**`（10 文件）、`dev/**`（2 文件 + KitGallery 273）逐一统计，最大 273（KitGallery）/ 257（StoragePanel）/ 232（AppearancePanel）均 ≤350；快照 diff 仅删除 SettingsDialog 一条，无上调 |
| 2 | 架构守卫四规则 | ✅ `check:architecture`：205 非测试文件，R1 0 环、R2 无越界、R3 快照 30 文件全未超、R4 禁用词 0 |
| 3 | 设置功能零损失 | ✅ `git show --stat` 无 `src/main/**`、`src/preload/**`、`src/shared/**`、`App.tsx`、`Welcome.tsx`；设置键/默认值/保存逻辑未动；`typecheck` ✓；`test` 58 文件 / 339 用例全过 |
| 4 | 三段式与折叠 | ✅ 6 个 panel 均含 `PanelIntro`（页首一句）+ `Collapsible`（`button[aria-expanded]` + `aria-controls`，默认收起）；`copy.ts` 集中保留全部关键口径（系统加密不可用红提示、http:// 警告（LlmModelsSection:117）、五能力短说明与状态行、额度三条、缓存三条、链路两条、13=7+6 边界句、旧键、端口/token、换机、错误码 7 个、SigLIP 弱/换模型需重建、自动索引 2 分钟/16 张/2 线程、分类 30/12 字、XMP 只写人的判断、缩略图三档/上限/清理 1440/重建、诊断包不含照片·路径·Key·DB、卸载提示）；阈值三输入在 `LlmAdvancedSection`（高级折叠内） |
| 5 | UI kit 原语齐全 | ✅ `ui/index.ts` 导出 Button / IconButton / Field(FieldRow, SwitchRow) / Select / Menu / Modal / Toast(useToast) / SearchInput；Button 三档经 `.btn-sm/.btn/.btn-lg`（28/32/38），IconButton 方形同三档；设置页使用 Button / IconButton / Field(FieldRow, SwitchRow) / Select |
| 6 | 自绘下拉 | ✅ 设置页生产代码 0 处原生 `<select>`（唯一 grep 命中是 `settingsCopy.test.ts` 的防回归断言）；3 处 `<Select>` 对应原三处 select；`selectLogic.ts` 纯函数 + 93 行测试；选中/悬停用 `--select-selected / --select-hover / --select-selected-text` 中性灰（无蓝/强调底）；`aria-haspopup` / `aria-expanded` / `aria-selected` / ↑↓ Enter Esc Home End / 外点关闭见 `Select.tsx` |
| 7 | 焦点环弱化 | ✅ 5 主题块 `--focus-ring: #8A8E96`；全局 `:focus-visible` 仍为 2px + `outline-offset: 2px`；`.input:focus-visible` 为 1px `--focus-ring` 描边 + 12% 外发光；`check:contrast` 新增 3 条断言全绿 |
| 8 | 迁移与文案 | ✅ `StorageDataSection.tsx`：自动备份按钮 + 导出配置 / 导入配置 / 重新载入界面 + 边界说明；`AboutPanel` 无「导出配置 / 导入配置 / 重新载入」；`AgentPanel` 主区/高级口径逐项与 proposal 3.3/3.4 一致；空态新文案；`HelpDialog` 0 处过时；settings 下「外部 Agent」「温度（」「单次回复长度」仅存在于测试断言 |
| 9 | 零 IPC 边界 | ✅ `git diff` 不含 `src/main/**` / `src/preload/**` / `src/shared/types.ts`；`agentConnection.ts` 纯函数三态（disabled / no-library / ready + last success）由 `enabled / library / agentAudit` 推导，含 `formatClock`；界面不显示 token/端口实际值；无网络请求 |
| 10 | 大模型页 | ✅ `LlmPanel` 主区：开关（说明原文）+ 加密提示 + 模型卡（`LlmModelsSection`）+ 能力行（`LlmCapabilitiesSection`，短说明来自 `LLM_CAPABILITY_SHORT`；「一次最多 N 张」「看不了图」状态行保留）+ 用量概览 + 缓存概览 + 高级折叠（`LlmAdvancedSection`：阈值三输入）；`LlmModelForm` 用 `LLM_TEMPERATURE_LABEL / LLM_MAX_TOKENS_LABEL` + 说明 `…_DESC` + 占位 `…_PLACEHOLDER`，字段仍 `form.temperature` / `form.maxOutputTokens`；`config.test.ts` 等全过 |
| 11 | 视觉回归 | ✅ `npm run build` 后 `check:screenshots` 6 场景 0 差异（WorkBuddy 复跑）；变更仅 `tests/visual/baseline/05-settings.png`，`manifest.json` 未变 |
| 12 | 图鉴页可用 | ✅ `out/renderer/kit.html`（0.75 kB）与 `assets/kit-*.js` 存在；Playwright 打开 `kit.html`：页面标题「拾帧 · 组件图鉴」，渲染完整（Button 各态 / Field / Select 展开态（选中深灰 #3A3A3A + 悬停）/ Menu / Modal / Toast / SearchInput / 焦点环样例）；无脚本错误（唯一 console 条目为本地 http.server 的 `favicon.ico` 404，非应用资源） |
| 13 | 全套回归与交付 | ✅ `typecheck` ✓、`test` **58 文件 / 339 用例** ✓、`check:contrast` ✓（含 3 条新断言）、`check:ui-guards` ✓（5 项）、`check:icon` ✓（五项判定）、`check:architecture` ✓、`check:screenshots` ✓（6 场景 0 差异）、`build` ✓；工作区干净；未建 `v*` tag、未 push、未归档（归档由 WorkBuddy 执行，本文件） |

---

## 观察与后续（非阻塞）

- `Menu` / `Modal` / `Toast` 三个原语本批未在设置页直接落调用点（按 tasks 允许：图鉴页展示、后续批次使用）；`SearchInput` 以 `default as SearchInput` 兼容再导出（不搬文件、不改调用点）。
- `Modal` 为壳，未强制迁移既有弹层（避免大面积回归）；计划在 2-C `SelfHealDialog` 与批次 3 的弹层中使用（2-C tasks 已写 `role="dialog"` + `useModalFocus` 要求，可直接用 `ui/Modal`）。
- `--select-*` token 已进 5 套主题并纳入 `check-contrast`；后续新增下拉场景直接用原语，不再写原生 `<select>`。
- `SettingsDialog.tsx` 从快照移除后按「新文件 ≤350 非空行」规则继续受 R3 约束（当前 173）。
- `HelpDialog` 本批未改（无过时路径）；批次 3 若调整设置结构需再次核对帮助 FAQ 文案。
- 2-A 已完成，批次 2 剩余 2-B（`refine-gallery-cards-and-sidebar`）与 2-C（`add-data-self-heal`）按序开工。

## 对后续批次的意义

- 批次 3+ 的所有设置相关改动只需进 `components/settings/*Panel.tsx` 与 `ui/` 原语，不再触碰 2,768 行的巨石文件；表格/表单行/折叠/下拉/提示均有统一原语与口径（`copy.ts` + `settingsCopy.test.ts` 断言护航）。
- 批次 6 i18n 可围绕 `copy.ts`（设置页集中文案）与 `ui/` 原语起步。
