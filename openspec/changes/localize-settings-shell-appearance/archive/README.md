# 归档说明 · localize-settings-shell-appearance（批次 6-C：i18n 设置域首段——设置壳 + 外观页 + 皮肤 / 清晰度文案 key 化 + `05-settings` 英文基线）

**归档日期**：2027-01-02
**施工方**：Trae（commit `f50f9be feat(i18n): 批次 6-C 落地设置壳与外观页 i18n 迁移 + 05-settings 英文基线`，15 文件 +247/−119；测试 **97 文件 / 719 用例**，+2 用例）
**提案方 / 验收方**：WorkBuddy（四件套 `bcfc4bd`；验收含全套命令复跑、字典 55 key 与旧 69 key 逐值脚本核对、源码 diff 审阅、守卫与 `--self-test` 复核、中文 20 场景 0 差异、英文 3 场景 0 差异、`05-settings.png` 英文基线人工复核、行数与边界核对）
**结果**：**12/12 条验收通过** → 本 change 归档；3 份 delta 已合入 `i18n` / `workspace-ux` / `platform-packaging`；快照 29 条无变化；字典 69 → **124 key**；`check:i18n` 基线 **285 文件 / 4,653 行 → 281 文件 / 4,611 行**；中文基线 20 张 PNG + manifest **0 diff**；英文基线新增 `05-settings.png`（3 场景）。
**性质**：设置域的第一刀——把**设置弹层壳**（标题 / 关闭 / 6 tab label 与 hint）、`settings/shared.tsx` 的 `Collapsible` 默认标题、**外观页**（主题 / 语言段两侧 / 界面风格 / 照片清晰度 / 使用方式 / 折叠细节）全部改由字典 `t()` 提供；`shared/skins.ts` 与 `shared/thumbs.ts` 的**数据表展示文案**改 `MessageKey` 字段（`name/hint` → `nameKey/hintKey`、`label/hint` → `labelKey/hintKey`）；`settings/copy.ts` 只删 7 个 `APPEARANCE_*` 导出（其余组逐字不动）；首次把 `05-settings` 纳入英文基线并给设置页加跨语言稳定钩子（`data-settings-tab` / `#settings-close`）。**零新依赖、不改 schema（仍 12）、其余五页 + 11 个 hooks + `copy.ts` 其余组 + `LanguageSection` + `settingsCopy.test.ts` + `components/ui/*` + `src/main/**` + `App.tsx` 0 diff、`package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` 0 diff。**
**批次 6 拆法（现行 8 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ 6-B `localize-welcome-onboarding` ✅（`c6be410`）→ **6-C `localize-settings-shell-appearance` ✅（本篇）** → 6-D `localize-settings-ai-pages`（大模型 + AI 助手接入）→ 6-E `localize-settings-data-pages`（语义搜图 + 存储位置 + 关于）→ 6-F `localize-shell-chrome` → 6-G `localize-main-flows` → 6-H `localize-content-data` → 6-I `i18n-acceptance`。**批次 6 全部完成（6-I）前不发版。**

---

## 交付物（commit `f50f9be`）

| 类型 | 文件 / 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（76 → **128** 非空） | 新增 55 key（总 **124**）：`settings.title`（`设置`）/ `settings.close`（`关闭`）/ `settings.advanced`（`高级设置`）；`settings.tab.{appearance,llm,agent,semantic,storage,about}.{label,hint}`（12）；`settings.appearance.*`（40：purpose / themeSection / theme.{system,dark,light}.{label,hint} / themeDesc / skinSection / skinCurrent `当前：{name}` / skin.{classic,night,paper,contrast}.{name,hint} / skinDesc / thumbSection / thumb.{auto,low,mid,high}.{label,hint} / thumbDesc / thumbDetailTitle / thumbDetail / usecaseSection / usecase.{manage,pro}.{label,hint} / usecaseDesc / usecaseDetailTitle / usecaseDetail）；**zh 值与旧字面量 / `copy.ts` 常量逐字一致**（脚本核对 55/55）；既有 69 key 值 0 改动（3 处既有折行被 prettier 合并为单行，值未变）；仍无 import、`as const` → `MessageKey` |
| `src/shared/i18n/en-US.ts`（84 → **139** 非空） | 追加 55 条英文译文（`Settings` / `Close` / `Advanced settings` / `Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About` / `Adjust how Framepick looks and works.` / `Theme` / `Interface style` / `Current: {name}` / `Default` / `Dark` / `Light` / `High contrast` / `Photo quality` / `Auto` / `Low` / `Medium` / `High` / `Usage` / `Organize photos` / `Client shoots` 等）；无撇号、无 CJK、占位符 `{name}` 与 zh 一致 |
| `src/shared/skins.ts`（53 → **54** 非空） | `import type { MessageKey } from './i18n'`；`SkinDefinition` 的 `name` / `hint` → `nameKey: MessageKey` / `hintKey: MessageKey`；4 套皮肤指向 `settings.appearance.skin.{classic,night,paper,contrast}.{name,hint}`；`mode` / `base` / `swatches` / `DEFAULT_SKIN` / `isSkinId` / `findSkin` 不动 |
| `src/shared/thumbs.ts`（86 → **83** 非空） | `import type { MessageKey } from './i18n'`；`ThumbQualityOption` 的 `label` / `hint` → `labelKey` / `hintKey: MessageKey`；`THUMB_QUALITY_OPTIONS` 4 项指向 `settings.appearance.thumb.<id>.{label,hint}`；`THUMB_CACHE_LIMIT_OPTIONS`（含 `'不限'`）与其余导出不动 |
| `src/renderer/src/components/SettingsDialog.tsx`（173 → **183** 非空） | `TABS` 改 `{ id, labelKey: MessageKey, hintKey: MessageKey, Icon }`（6 项字面量 key，顺序 / 图标不变）；`const { t } = useI18n()`；标题 `t('settings.title')`；关闭 `IconButton` `aria-label={t('settings.close')}` + **`id="settings-close"`**（透传 `id`，`ui/IconButton.tsx` 0 diff）；tab `<button>` 加 **`data-settings-tab={id}`**（`aria-current` 保留）；label `t(labelKey)`、hint `title={t(hintKey)}` + 文本 `t(hintKey)` |
| `src/renderer/src/components/settings/shared.tsx`（103 → **105** 非空） | `Collapsible` 去掉默认 `title = '高级设置'` → `title` 可选，内部 `const { t } = useI18n()` 渲染 `{title ?? t('settings.advanced')}`；`aria-expanded` / `aria-controls` / 结构不变 |
| `src/renderer/src/components/settings/AppearancePanel.tsx`（234 → **221** 非空） | `const { t } = useI18n()`；`THEME_OPTIONS` / `USE_CASE_OPTIONS` 改 `labelKey` / `hintKey`（类型 `MessageKey`）；`PanelIntro` → `t('settings.appearance.purpose')`；4 个 `Section` 标题、`skinCurrent`（`t('…', { name: t(activeSkin.nameKey) })`）、皮肤卡 `t(item.nameKey/hintKey)`、清晰度卡 `t(item.labelKey/hintKey)`、4 个 `Note`、折叠两标题两细节全 `t()`；移除 `./copy` 的 6 个常量 import；DOM / 类名 / 交互不变 |
| `src/renderer/src/components/settings/copy.ts`（165 → **155** 非空） | 只删 7 个 `APPEARANCE_*` 导出（`PURPOSE` / `THEME_DESC` / `SKIN_DESC` / `THUMB_DESC` / `THUMB_DETAIL` / `USECASE_DESC` / `USECASE_DETAIL`）；`LLM_*` / `AGENT_*` / `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字不动 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数量断言 69 → **124** |
| `src/shared/skins.test.ts`（54 → 61 非空） | **+1** 用例 `skin text keys resolve in both locales`（英文用例名、无裸中文）：每项 `nameKey` / `hintKey` 的 `translate('zh-CN', key)` / `translate('en-US', key)` 非空且 zh ≠ en |
| `src/shared/thumbs.test.ts`（79 → 83 非空） | **+1** 用例 `thumb quality text keys resolve in both locales`：每项 `labelKey` / `hintKey` 同上 |
| `scripts/check-screenshots.mjs`（1616 → **1617** 非空 / 1668 行） | `SCENES` 的 `05-settings` 加 **`en: true`**（EN_SCENE_IDS = 01 / 05 / 08）；05 外观 tab 等待文本 → `DICT['settings.appearance.skinSection']`；18 切 about tab → `[data-settings-tab="about"]`；19 切 agent tab → `[data-settings-tab="agent"]`；关闭设置 `button[aria-label="关闭"]` → `#settings-close` |
| **新增** `tests/visual/baseline-en/05-settings.png`（**289,514 B**）+ `manifest.json`（3 场景，972 B） | `scenes` = `01-welcome`、`05-settings`、`08-onboarding-steps`（`locale: "en-US"`） |
| `scripts/i18n-baseline.json` | `--update` 下调：移出 `SettingsDialog.tsx`（8）/ `settings/shared.tsx`（1）/ `settings/AppearancePanel.tsx`（13）/ `shared/skins.ts`（8）；`settings/copy.ts` 109 → **102**（−7）；`shared/thumbs.ts` 6 → **1**（−5，剩 `'不限'`）→ **281 文件 / 4,611 行**（只降） |

**行数核对**：`SettingsDialog.tsx` **183**（≤185）/ `settings/shared.tsx` **105**（≤112）/ `settings/AppearancePanel.tsx` **221**（≤250，比原 234 还降 13）/ `settings/copy.ts` **155**（≤158）/ `shared/skins.ts` **54**（≤56）/ `shared/thumbs.ts` **83**（≤90）/ `zh-CN.ts` **128**（≤128）/ `en-US.ts` **139**（≤142）/ `check-screenshots.mjs` **1617**（≤1640）/ `i18n.test.ts` 115；快照 29 条无上调；边界 0 diff：`App.tsx` 2431 / `SettingsDialogProps` 与 `SettingsTab` / `Llm*` × 7 / `AgentPanel` / `AgentAuditSection` / `agentConnection.ts` / `Semantic*` × 3 / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `use*` × 11 / `lib/llmHint.ts` / `LanguageSection.tsx` / `settingsCopy.test.ts` / `agentConnection.test.ts` / `metricsView.test.ts` / `components/ui/*` / `src/main/**` / `lib/format.ts` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README`；`CURRENT_SCHEMA = 12`（`src/main/db.ts` 未改）。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 字典 | ✅ 脚本核对：新增 55 key 的 zh / en 与 proposal §3.1 表**零差异**（zh 55/55 逐字 = 旧源码 / `copy.ts`）；旧 69 key 值 **0 改动**；`zh-CN.ts` 128 / `en-US.ts` 139 非空、key 各 124；占位符仅 `{name}`（两侧一致）；en 无 CJK 无撇号；`i18n.test.ts` 124 用例通过 |
| 2 | 设置壳迁移 | ✅ 审阅 `SettingsDialog.tsx` diff：`TABS` → `labelKey / hintKey`（6 项顺序 / 图标 / 类型不变）；`useI18n()`；标题 `t('settings.title')`；关闭 `IconButton aria-label={t('settings.close')} id="settings-close"`；tab `<button data-settings-tab={id}>` + `aria-current` 保留；label / hint 走 `t()`；**183 非空（≤185）**；`ui/IconButton.tsx` 0 diff |
| 3 | 共享组件 | ✅ 审阅 `shared.tsx` diff：`Collapsible` 去默认中文 title → `{title ?? t('settings.advanced')}`；`aria-expanded` / `aria-controls` / 类名不变；**105 非空（≤112）** |
| 4 | 外观页迁移 | ✅ 审阅 `AppearancePanel.tsx` diff：全部文案 `t()`（purpose / 4 section 标题 / 3 主题 / 2 使用方式 / 4 Note / 皮肤名与 hint / 清晰度 4 档 / `skinCurrent` / 折叠两标题两细节）；`THEME_OPTIONS` / `USE_CASE_OPTIONS` 改 key；移除 `./copy` import；DOM / 类名 / 交互不变；**221 非空（≤250）** |
| 5 | 共享数据表 key 化 | ✅ 审阅 `skins.ts` diff：`name/hint` → `nameKey/hintKey: MessageKey`（4 套），`mode/base/swatches` 不动；`thumbs.ts` diff：`ThumbQualityOption.label/hint` → `labelKey/hintKey`（4 档），`THUMB_CACHE_LIMIT_OPTIONS`（`'不限'`）不动；`skins.test.ts` +1、`thumbs.test.ts` +1 通过（英文用例名、无新增中文行） |
| 6 | `copy.ts` | ✅ diff 仅删 7 个 `APPEARANCE_*` 导出（`LLM_*` 起逐字未动）；`settingsCopy.test.ts` 0 diff 且全过 |
| 7 | 测试 | ✅ `npm test` **97 文件 / 719 用例**全过（+2：skins.test +1、thumbs.test +1）；`i18n.test.ts` 69 → 124；新增用例无裸中文行 |
| 8 | 截图机制 | ✅ 审阅 `check-screenshots.mjs` diff（5 处）：`05-settings` 加 `en: true`；05 外观 tab 等待取 `DICT['settings.appearance.skinSection']`；18 → `[data-settings-tab="about"]`；19 → `[data-settings-tab="agent"]`；关闭 → `#settings-close`；其余 20 场景流程 0 改动；`--locale en --scene 05-settings` 实跑合法 |
| 9 | 英文基线 | ✅ `baseline-en/` 新增 `05-settings.png`（289,514 B），`manifest.json` 3 场景（`01-welcome`、`05-settings`、`08-onboarding-steps`，`locale: "en-US"`，972 B）；`npm run check:screenshots:en` **3 场景 0 差异**；人工复核 `05-settings.png`：标题 `Settings`；6 tab 全英文 `Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About`（label 完整不裁切；hint 因 `truncate` 显示省略号，`title` 含全文）；外观页 `Adjust how Framepick looks and works.` / `Theme`（`Follow system` / `Dark mode` / `Light mode`）/ `Language`（`Follow system` / `中文` / `English`，English 激活）/ `Interface style` + `Current: Default`（`Default` / `Dark` / `Light` 可见，第 4 张在滚动区视口外）/ `Theme` 说明等全英文、无横向溢出；背景侧栏与顶栏仍中文（预期，6-F）；`中文` 为 6-A 语言自称白名单 |
| 10 | 中文基线不回归 | ✅ `npm run check:screenshots` **20 场景 0 差异**（`05-settings` 0 差异；`13-pick-export-pdf` 431 px / 0.0317% 既有日期差异）；`git diff bcfc4bd HEAD --stat -- tests/visual/baseline` 为空（20 PNG + manifest **0 diff**） |
| 11 | 守卫与行数 | ✅ `npm run check:i18n` ✓（I1 **124/124**、I2 **0**、I3 **281 文件 / 4,611 行**未超）；`--self-test` 全 PASS；`git diff` 基线只降（−4 文件 / −42 行：AppearancePanel 13 / shared 1 / SettingsDialog 8 / skins 8 移出，copy −7，thumbs −5）；`check:architecture` ✓（**305** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`typecheck` ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`build` ✓ |
| 12 | 边界与走查 | ✅ 15 个改动文件全部在允许清单内；边界 0 diff（见行数核对清单）；零新依赖（`package.json` / `package-lock.json` 无 diff）；`CURRENT_SCHEMA = 12`；不生成其余 17 场景英文基线；走查：`--locale en` 实机启动截 `05-settings`（英文设置壳 + 外观页 + 语言段真机证据）+ 中文 20 场景 0 差异证明中文外观页一字未变 + 即时切换沿用 6-A/6-B 已验证链路（`SettingsDialog` / `AppearancePanel` / `Collapsible` 均订阅 `useI18n`）；未建 tag / 未 push / 未归档（本文件与 3 域合入由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **基线实际 281 文件 / 4,611 行（proposal 预估 281 / 4,608，差 3 行）**：`copy.ts` 删除 7 个 `APPEARANCE_*` 导出只降 **7 行中文**（`APPEARANCE_SKIN_DESC =` / `APPEARANCE_THUMB_DETAIL =` / `APPEARANCE_USECASE_DETAIL =` 三条多行声明的 `export const … =` 行本就不含中文，prettier 折行不计中文行）→ 109 → 102（不是 99）。`--update` 结果只降不涨（285/4,653 → 281/4,611，−4 文件 / −42 行），以实际为准。
- **`zh-CN.ts` 既有 69 key 的格式变化**：3 处多行值（`settings.language.desc` / `welcome.footnote.inline` / `welcome.notice.body`）被 prettier 合并为单行、`time.yearsAgo_other` 补逗号——**值逐字节未变**（脚本逐 key 比对 69/69 相同）。
- **英文 05 截图里 tab hint 被省略号截断**：左侧栏宽 172px，6 条英文 hint（`Theme and interface style` 等）都超出 → 既有 `truncate` 生效显示 `…`（`title` 属性含全文）。label 全部完整（`AI assistants` / `Semantic search` 不换行不裁切）。属既有设计（中文 hint 恰好放得下），本批不判不通过；若后续想让英文 hint 也完整显示，可在 `en-US.ts` 缩短 6 条 tab hint（例如 `Theme & style` / `Built-in AI` / `External assistants` / `Local models` / `Index & cache` / `Version & folders`）并重录 en 05（zh 不动）——记入待议。
- **英文 05 外观页出现滚动条**：英文文案更长，外观页内容超出弹层 560px 高度（第四张皮肤卡 `High contrast` 在视口下沿外，需滚动）；这是内容滚动的正常表现，非溢出 / 裁切。中文外观页同样可滚动。
- **背景侧栏 / 顶栏仍中文**：`TitleBar` / 菜单 / 侧栏属 6-F 外壳；届时 05 英文基线需重录（英文界面更完整）。侧栏顶部 "Library" 为既有英文标签，中文基线同样如此（05 中文 0 差异）。
- **语言段说明仍含「English interface is still being completed」**：6-A 的如实说明，等 6-I 前（或 6-H）改写 `settings.language.desc`，会带动 05 中英基线重录。
- **跨语言钩子**：设置页现有 3 个稳定钩子——`#settings-title`（既有）、`data-settings-tab={id}`（本批新增）、`#settings-close`（本批新增）；后续 6-D / 6-E 新增设置页截图场景时直接复用，不再按文本定位 tab。
- **`AppearancePanel.tsx` 234 → 221（−13）**：删 6 常量 import + 两 options 数组改紧凑写法 + 折叠两标题拆行；仍在 ≤250 上限内。
- **未做（按计划）**：其余五页与 hooks、`copy.ts` 其余组、`THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'`、`LanguageSection`、`src/main/**`、README；不新增场景（05 已覆盖壳 + 外观）。

---

## 对后续批次的意义

- **批次 6 进度**：6-A ✅ → 6-B ✅ → **6-C ✅（设置壳 + 外观 + 数据表 key 化 + 05 英文基线）** → 6-D `localize-settings-ai-pages`（大模型 + AI 助手接入：`settings.llm.*` / `settings.agent.*`、`LLM_*` / `AGENT_*` 组、`Llm*` / `Agent*` 组件与 hooks、`llmHint.ts`、`agentConnection.ts`）→ 6-E `localize-settings-data-pages`（语义搜图 + 存储位置 + 关于：`settings.semantic.*` / `settings.storage.*` / `settings.about.*`、`SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 组、`metricsView.ts`、三页组件与 hooks、`THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'`）。
- 当前基线：测试 **97 文件 / 719 用例**；`check:i18n` **281 文件 / 4,611 行**、字典 **124 key**；中文截图 **20 场景** + 英文基线 **3 场景**（01 / 05 / 08）；`CURRENT_SCHEMA = 12`；快照 29 条；非测试源码 305 文件。
- **6-D / 6-E 直接复用**：① 字典 `settings.<页>.<camelCase>`（`…Section` / `…Desc` / `…Detail` / `.label` / `.hint`）；② `copy.ts` 按组分批迁出（迁一组删一组导出，其余组不动；带参函数模板改为 `t('key', { a, b })` 或字面量 key 映射表）；③ 数据表展示文案 `…Key: MessageKey` 字段；④ 设置页截图跨语言钩子（`data-settings-tab` / `#settings-close` / 等待文本取字典）；⑤ 新页加入 `en: true` 并 `update:screenshots:en` 补录。
