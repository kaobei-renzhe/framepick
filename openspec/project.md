# 项目上下文 · 拾帧（framepick）

> 本文件是 SDD 工程的入口上下文。任何施工开始前先读本文件、`constitution.md` 与相关能力域 `specs/*/spec.md`。
> 建立日期：2026-11-29。

---

## ① 身份与技术栈

| 项 | 事实 |
| --- | --- |
| 产品名 | 拾帧（framepick）——本地优先的图片素材库：照片、相机与文字都归在这里 |
| 版本 | 0.10.1（`package.json`） |
| 壳 | Electron 45 + electron-vite 6 + electron-builder 26 |
| 界面 | React 19 + TypeScript 7 + Tailwind CSS 4 |
| 数据 | SQLite（`better-sqlite3` 13），结构化版本 `CURRENT_SCHEMA = 12`（`src/main/db.ts`） |
| 检索 | FTS5 trigram 虚表 + 触发器；语义向量用本地 ONNX（CLIP） |
| 测试 | Vitest；基线 **101 文件 / 737 测试全绿**（2027-01-02 核实） |
| Node | `>=22`（见 `.nvmrc`） |

**品牌标识**

- 正式 appId：`com.silvermoon.cunzhao`（`package.json → build.appId`）
- 内部代号：`lunaris`（localStorage 键前缀、历史 userData 目录名均可见）
- Logo：三原色拍立得造型——品牌资产属 `brand-identity` 能力域，不得随 UI 配色改动漂移

**历史命名**：`砚白` / `片匣` / `月相` / `lunaris` / `月巢` / `moonnest` / `image-nest` / `存照` / `photocoffer` 均为迁移链中的旧目录名，见 `LEGACY_APP_DIRS`（2026-12-16 由 存照 / photocoffer 更名为 拾帧 / framepick）。

**userData 目录**：Windows `%APPDATA%\framepick`、macOS `~/Library/Application Support/framepick`（改名前的 `photocoffer` 目录由首次启动的迁移链自动搬到新目录）。

---

## ② 三角色分工（SDD 闭环）

```
WorkBuddy 出规范  →  Trae 施工  →  WorkBuddy 验证
    openspec/          src/           typecheck / test / 截图
```

1. **WorkBuddy（规范方）**：维护 `openspec/` 与 `AGENTS.md`；写 change 四件套；基于事实给判定标准；不直接改 `src/`。
2. **Trae（施工方）**：读 `AGENTS.md` + 对应 change 的 `tasks.md` 施工；只改契约允许的文件；自测后交付。
3. **WorkBuddy（验证方）**：跑 `npm run typecheck`、`npm test`，比对 spec 的验收条款与截图/断言；通过后把 change 归档到 `archive/`。

> 手工跑通闭环阶段：**不建任何自动化任务**。归档由人确认后执行。

---

## ③ 目录约定

| 路径 | 用途 |
| --- | --- |
| `openspec/project.md` | 项目事实基线（本文件） |
| `openspec/constitution.md` | 5 条宪章，最高优先级，不可由 change 修改 |
| `openspec/specs/<能力域>/spec.md` | 当前事实规格；19 个能力域（2026-12-31/2027-01-01/2027-01-02 新增 `ui-kit`、`data-recovery`、`cull`、`pickbook`、`projects`、`pick-reply`、`delivery`、`local-metrics`、`reliability`、`i18n`） |
| `openspec/changes/<change-id>/` | 单次变更四件套：`proposal.md` / `tasks.md` / `specs/…/spec.md` / `archive/` |
| `AGENTS.md` | 给 Trae 的施工合同（Identity / Commands / Testing / Project Structure / Code Style / Git Workflow + 三层边界） |
| `docs/_internal/plans/` | 历史施工说明（被 gitignore），是 spec 的事实来源之一，不当作规范本体 |
| `design/` | 视觉资产（被 gitignore），与 spec 冲突时以 spec 的决策为准 |

---

## ④ 当前事实速查（施工前必须复核）

- `CURRENT_SCHEMA = 12`：1 基础表 / 2 数据安全与配对 / 3 文件夹与批次 / 4 人像检测缓存 / 5 人工纠错 override 三列 / 6 AI 评分物化 / 7 分类类目跟图库 / 8 `auto_tags(category)` 索引 / 9 `llm_cache` 结果缓存 / 10 `cull_*` 五表（`cull_groups` / `cull_group_items` / `cull_item_flags` / `cull_dismissals` / `cull_meta`）/ 11 项目 `projects` + `project_items` / 12 回传标记 `pick_reply_marks`。
- 默认外观已定案为**纯灰阶**（2026-11-23），G 案暖金 `#FDC75D` 已被取代；施工说明：`docs/_internal/plans/施工说明-纯灰阶默认外观.md`。任何配色改动前先读 `specs/theme-token/spec.md`。
- 人像模型的获取方式是**本地导入**，不提供下载入口。
- 更新源默认 GitHub Releases `releases/latest/download`（generic feed，`DEFAULT_FEED_URL`）；`FRAMEPICK_UPDATE_URL`（旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 仍兼容）可覆盖；`FRAMEPICK_UPDATE_URL=off`（或 `none` / `0`）完全关闭；开发模式不检查；发版说明必须中英双语（`docs/release/release-notes-<version>.md`，`scripts/release-body.mjs` 校验）。
- 外部 AI 助手接入（MCP）默认只读（`enabled:false / allowWrite:false`）；写权限关→开须经应用内 `Modal` 二次确认（无「不再提示」）；破坏性写操作（`set_note` / `save_smart_folder` / `tag_photos action=remove`）每次调用都要应用内「允许这一次」确认（拒绝 / 20 秒超时 / 无窗口 / 网关停止 → `403 confirm_denied`，不落库）；审计日志可逐字节导出 `.jsonl`（不含 token）；`agent-gateway.json` 写入 0o600（POSIX）。
- 可靠性（2027-01-02 批次 5-D）：会话标记 `<userData>/session.json`（`initSession` 启动判定 → `before-quit` `markCleanExit` 删除；主进程致命错误 `markFatalExit` 写摘要）→ 上次异常退出时启动弹 `CrashGuide`（导出诊断包 / 打开日志目录 / 知道了；不自动上传、不自动重启）；文件系统错误统一 `describeFsError` 中文原因；打包清单写后回读 `verifyBundleManifest`；`ZipWriter.abort()` + `finish()` finally 关句柄（诊断包 / 自动备份写失败不留半截 zip）。
- 国际化（2027-01-02 批次 6-A 地基 ✅ + 6-B 首启迁移 ✅ + 6-C 设置壳/外观迁移 ✅ + 6-D 设置 AI 两页迁移 ✅ + 6-E 设置数据三页迁移 ✅ + 6-F 外壳迁移 ✅ + 6-G1 项目/交付/选片册/崩溃引导/助手确认文案迁移 ✅ + 6-G2 挑片台/导入迁移 ✅ + 6-G3 选片交付/导出/草稿迁移 ✅）：类型化字典 `src/shared/i18n/{zh-CN,en-US,index,intl}.ts`（**1636 key**；`zh-CN` 是 `MessageKey` 唯一来源（6-E 起入口只 import 同目录 `zh/*.ts` 纯数据分片，分片无 import；`zh|en` 各 `common` / `settings-ai` / `settings-data` / `shell` / `sidebar` / `toolbar` / `dialogs` / `flow-projects` / `flow-delivery` / `flow-pickbook` / `flow-crash` / `flow-agent` / `flow-cull` / `flow-import` / `flow-pick` / `flow-export` 十六分片，新片各 ≤170）；`en-US: Record<MessageKey, string>` 编译期对齐；`translate` / `interpolate` 的 `{name}` 缺参保留；`resolveLocale`：`zh*` → zh-CN，其它 → en-US；可数名词成对 key `..._one` / `..._other`，调用方以字面量 key 选择；设置域命名 `settings.<页>.<camelCase>`）；语言设置 `config.json.language`（`system` / `zh-CN` / `en-US`，默认 `system`；`settings:language:get/save` → `LanguageState`；随配置导出 / 导入）；渲染层 `lib/i18n.ts` + `hooks/useI18n.ts`（即时生效、`document.documentElement.lang` 与 `document.title` 跟随、首屏缓存 `lunaris:locale`）与设置 → 外观「语言」段；6-B 已迁：欢迎页（`Welcome.tsx` 435 持平）/ 欢迎页自愈入口按钮（`SelfHealEntry.tsx`）/ 首启三步（`onboardingState.ts` 的 `ONBOARDING_STEPS` 改 `titleKey/hintKey`、`OnboardingSteps.tsx` 关闭按钮带 `data-onboarding-close`）/ 首启二选一（`FirstRunDialog.tsx`）/ `lib/format.ts` 的 `formatRelative(ms, locale = getLocale())`（`time.*` 复数对；阈值不变）；6-C 已迁：设置壳（`SettingsDialog.tsx` 的 `TABS` 改 `labelKey/hintKey`、tab `data-settings-tab={id}`、关闭 `#settings-close`、标题 / 关闭 `t()`）/ `settings/shared.tsx` 的 `Collapsible` 默认「高级设置」/ `AppearancePanel.tsx` 全量 `t()` / `shared/skins.ts` 与 `shared/thumbs.ts` 展示文案改 `nameKey/hintKey` / `labelKey/hintKey` / `settings/copy.ts` 删 7 个 `APPEARANCE_*`；6-D 已迁：大模型页 7 组件 + `useLlmSettings` / `useLlmUsage`、AI 助手接入页 `AgentPanel` / `AgentAuditSection` + `agentConnection` / `useAgentAccess`、`llmText.ts`（能力标题 / 短描述映射）、`lib/llmHint.ts` 9 条、`copy.ts` 删 38 个 LLM / AGENT 导出；6-E 已迁：语义搜图 / 存储位置 / 关于三页（`Semantic*` × 3 / `Storage*` × 2 / `AboutPanel` / `metricsView` / `semanticText.ts` / `useSemanticModels` / `useSemanticCategories` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings`）、`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`、`copy.ts` 清零删除（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）、字典拆入口 + 三分片（`tsconfig.json` + `allowImportingTsExtensions`）、截图 23 / 24 / 25 + 18 英文；6-F 已迁：外壳 chrome（`shared/menu.ts` `labelKey` + `main/platform.ts` `installAppMenu(locale)` 切语言重装 + `main/index.ts` title + `main/ipc.ts` `tr('dialog.*')` 系统对话框 / 窗口标题 / `settings:language:save` 重装、TitleBar / ModeTabs / HelpDialog / paletteItems + CommandPalette / LibrarySwitcher / Sidebar / Toolbar / AppDialogHost / Logo / ContextMenu / UpdatePill（删 `features/update/copy.ts`）/ `ui/{Field,Modal,Select}` 默认文案 / `lib/errorHint.ts` `hintKey` + 默认 locale 参数 / `lib/i18n.ts` title）、新增 4 对分片 `shell` 153 / `sidebar` 111 / `toolbar` 120 / `dialogs` 49、截图 26-help-dialog + 07 英文（脚本 8 类外壳选择器本地化）；6-G1 已迁：主链路第一批 5 个 feature `copy.ts` 清零删除（projects / delivery / pickbook / reliability / agent，261 中文行 → 266 key：`flow.projects.*` 158 / `flow.delivery.*` 52 / `flow.pickbook.*` 36 / `flow.crash.*` 12 / `flow.agent.*` 8，5 对分片 `flow-{projects,delivery,pickbook,crash,agent}` 161 / 55 / 39 / 15 / 11 非空；`projectView` / `delivery/view` / `pickbook/view` 加 `locale: Locale = getLocale()` 默认参数 + 6 张字面量 key 映射；25 个消费文件 `t()` / 传 `locale`、`DeliverMode` 仅 6 处、`PickExportDialog` 394 → 391 只换 6 处；截图脚本 15 处选择器本地化 + 06 / 10 / 14 / 15 / 17 / 20 加英文）；6-G2 已迁：挑片台 `features/cull/*` 6 文件 61 行 + 导入 `useImport` / 3 组件 68 行 → 124 key（`flow.cull.*` 56 / `flow.import.*` 68，2 对分片 `flow-cull` / `flow-import` 59 / 71 非空）、`cullView` 删 `CULL_EMPTY_TEXT` + 4 函数 `locale` 默认参数、`FLAG_ACTIONS` 改 `labelKey`、`useCull` / `useImport` 改 `useI18n()`、`useCullKeys` 用 `translate(getLocale(), …)`；截图脚本 3 处选择器本地化 + 09 / 11 / 12 加英文（旧 18 张不重录）；6-G3 已迁：选片交付 6 文件 216 行（`PickDelivery` 79 / `PickImportDialog` 34 / `PickExportDialog` 自身 28 / `FinalsExportDialog` 47 / `DraftPhotoPicker` 21 / `DeliverMode` 自身 7）→ 220 key（`flow.pick.*` 74 / `flow.pickimport.*` 28 / `flow.draft.*` 23 / `flow.deliver.*` 7 / `flow.pickexport.*` 33 / `flow.finals.*` 55，2 对分片 `flow-pick` / `flow-export` 132 / 88，非空 135 / 91）、`PickDelivery` `STATE_LABEL_KEY` + `daysAgo` / `listTimestamp` `locale` 默认参数、`PickImportDialog` 删 `SAMPLE`、两导出弹窗 `POSITION_LABEL_KEY` 映射 + `EDGES` / naming / collision / mode（copy）改 `labelKey`、`DeliverMode` 自身 7 key（parts 拼接）；截图脚本 5 个替换点本地化 + 13 / 16 加英文（旧 21 张不重录）；`shared/pick.ts` 的 `PICK_WATERMARK_POSITIONS[].label` 仍中文且 UI 已不读（留 6-H）；**zh 值与旧字面量逐字一致 → 中文 0 差异**；截图脚本 `--locale zh|en`（`check:screenshots:en` / `update:screenshots:en`）与英文基线 `tests/visual/baseline-en/`（**23 场景**：`01-welcome` / `05-settings` / `06-pick-delivery` / `07-command-palette` / `08-onboarding-steps` / `09-cull-placeholder` / `10-deliver-empty` / `11-cull-report` / `12-cull-compare` / `13-pick-export-pdf` / `14-project-detail` / `15-pairing` / `16-reply-preview` / `17-delivery-bundle` / `18-about-metrics` / `19-agent-write-confirm` / `20-crash-recovery` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about` / `26-help-dialog`；manifest 顶层 `locale`）；中文截图 **26 场景**（6-F 新增 26-help-dialog）；守卫 `npm run check:i18n`（I1 字典对齐 / I2 未使用 key / I3 裸中文 ratchet 基线 `scripts/i18n-baseline.json` **237 文件 / 3,784 行**（6-A 时 290 / 4,706 → 6-B 后 285 / 4,653 → 6-C 后 281 / 4,611 → 6-D 后 268 / 4,406 → 6-E 后 254 / 4,182 → 6-F 后 237 / 3,784 → 6-G1 后 232 / 3,523 → 6-G2 后 222 / 3,394 → 6-G3 后 216 / 3,178）；`--update` 只降、`--self-test`；CI `I18n guard`）。**新界面文案必须进字典，不得在 ts / tsx 写裸中文；批次 6 现行拆法：6-A ✅ → 6-B ✅ → 6-C ✅ → 6-D ✅ → 6-E ✅ → 6-F ✅ → **6-G 拆细（2027-01-02）：6-G1 `localize-feature-copies` ✅ → 6-G2 `localize-cull-and-import` ✅ → 6-G3 `localize-pick-and-export` ✅ → 6-G4 `localize-workspace-ui`** → 6-H `localize-content-data` → 6-I `i18n-acceptance`；6-I 前不发版**。

---

## ⑤ 基线验证命令

```
npm run typecheck
npm test
npm run dist          # Windows NSIS（package.json 现名，无 dist:win 别名）
npm run dist:mac      # macOS dmg，需真机验证
```

---

## ⑥ 报告与需求文档的落点（WorkBuddy 资料库）

2026-11-30 最终决策：AI 生成的报告与需求文档统一收敛回 **WorkBuddy 资料库 / 存照 · SDD 工作流**；本地 `openspec/` 与 git 继续承载规范与实施产物。分工如下：

| 内容 | 落点 |
| --- | --- |
| 规范真相源 / `constitution` / `specs` / `changes` / `tasks.md` | 本地 `openspec/`（**不变**） |
| 实施文档（`tasks.md`、施工细节、测试用例、验证日志） | 本地 `openspec/` 与 git（**不变**） |
| AI 生成的报告 / brief（评分、方案简报、对话简报、规范审计、交付总结） | WorkBuddy 资料库 / 存照 · SDD 工作流 / brief |
| 需求文档全文（需求卡片 + 正文） | WorkBuddy 资料库 / 存照 · SDD 工作流 / 需求文档 |
| 需求索引表 | WorkBuddy 资料库「需求索引」表（database） |
| 界面截图 / 临时产物 | 本地 `.cache/`（**不变**） |
| 存量文档 | 原地保留，**不迁移、不删除** |

资料库侧沿用 11-29 已规划的节点结构：**需求文档** / **brief** / **需求索引表**（database），均在「存照 · SDD 工作流」目录下。

**边界（重要）**：资料库（云端）文档是**报告层**，用于人读与追溯；`openspec/` 下的 `project.md` / `constitution.md` / `specs/` 是**契约层**，是唯一真相源。

- 两者冲突时**以本地 `openspec/` 为准**，并回头修订资料库文档。
- 报告层文档写于方案阶段，其中的基线数字（版本 / `CURRENT_SCHEMA` / 测试数）会随代码演进过期；施工前一律按 ⑤ 的验证命令**实测**，不采信文档里的旧数字。
- 例：方案文档记 `CURRENT_SCHEMA = 8`、测试 155–156 条，落库时实际已是 9 / 240 条。
- **自动化节点硬规则**：自动化（定时任务 / 工作流）要写入的资料库节点，**必须在当前会话里先由人建好，再把节点挂给任务**；不得把「节点不存在就创建」的逻辑写进定时任务 prompt。
- **决策轨迹**：2026-11-30 晚曾短暂把落点改为飞书云盘（理由：资料库会持续膨胀），随即反悔、明确要求收敛回 WorkBuddy 资料库；最终**回到 11-29 原方案**。飞书侧临时建的两个空文件夹不再使用，此处不登记其资源标识。
- **公开仓库纪律**：内部方案、决策依据、复盘文档在此只登记路径名与用途，**不把私有空间链接写进本仓库任何文件，也不写飞书 token 等私有资源标识**。
