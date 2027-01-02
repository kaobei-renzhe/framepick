# Change 提案 · localize-settings-shell-appearance（批次 6-C · i18n 设置域首段：设置壳 + 外观页 + 皮肤 / 清晰度文案 key 化 + `05-settings` 英文基线）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P1 设置域。原 6-C「`localize-settings`（设置壳 + 6 页）」实测约 **440 裸中文行 / 30 个源文件 / 预计 300+ key**（≈ 6-B 的 5–6 倍），一次做完风险过高 → **按页拆成 3 个 change**，本篇先做「设置壳 + 外观页 + 共享数据表文案 key 化」立设置域迁移范式（copy.ts 的处理方式、`skins.ts` / `thumbs.ts` 的 key 字段、设置页英文截图与跨语言定位钩子），后两份沿用同一范式。
> **批次 6 拆法（更新 · 8 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ 6-B `localize-welcome-onboarding` ✅（`c6be410`）→ **6-C `localize-settings-shell-appearance`（本篇）**：设置壳（标题 / 关闭 / 6 tab label+hint / `data-settings-tab` / `#settings-close`）+ `settings/shared.tsx`（`Collapsible` 默认「高级设置」）+ `AppearancePanel` 全量迁移 + `skins.ts` / `thumbs.ts` 展示文案 key 化 + `copy.ts` 的 `APPEARANCE_*` 组迁出 + `05-settings` 英文基线 → 6-D `localize-settings-ai-pages`（大模型页 + AI 助手接入页：`settings.llm.*` / `settings.agent.*`、`llmHint.ts`、`agentConnection.ts`、`Llm*` / `Agent*` 组件与 hooks、`copy.ts` 的 `LLM_*` / `AGENT_*` 组）→ 6-E `localize-settings-data-pages`（语义搜图页 + 存储位置页 + 关于页：`settings.semantic.*` / `settings.storage.*` / `settings.about.*`、`metricsView.ts`、`Semantic*` / `Storage*` / `About*` 组件与 hooks、`copy.ts` 其余组、`THUMB_CACHE_LIMIT_OPTIONS` 的「不限」）→ 6-F `localize-shell-chrome`（主进程菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 快捷键帮助 / 关于对话框 / 系统对话框 / `errorHint` key 化）→ 6-G `localize-main-flows`（导入 / 画廊筛选 / 灯箱 / 挑片台 / 选片交付 / 选片册 / 导出 / 备份诊断 + 20 场景中英双套）→ 6-H `localize-content-data`（P3）→ 6-I `i18n-acceptance`（P4）。**批次 6 全部完成（6-I）前不发版。**
> 基线：`feat/pc-local` @ 6-B 归档后 HEAD（**`c6be410`**）；工作区干净；测试 **97 文件 / 717 用例**；中文截图 **20 场景** + 英文基线 **2 场景**（01 / 08）；`check:i18n` 基线 **285 文件 / 4,653 行**、字典 **69 key**（`zh-CN.ts` 76 / `en-US.ts` 84 非空）；快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **设置域的第一刀，先立范式**：设置 6 页是全应用文案最密集的区域（`settings/copy.ts` 172 行集中文案 + 6 个 panel + 11 个 hooks + `agentConnection` / `metricsView` 两个纯函数模块）。先把**壳 + 外观页**（唯一有现成截图场景 `05-settings` 的页面，也是用户切 English 后立刻能看到英文效果的页面）迁完，就能把三件难事一次定死：① `copy.ts` 迁移后怎么处理（`APPEARANCE_*` 组删除、`copy.ts` 其余保留；key 命名规范 `settings.<页>.<名>`）；② `shared/skins.ts`、`shared/thumbs.ts` 里**数据表自带的展示文案**怎么迁（`name/hint/label` → `nameKey/hintKey/labelKey/hintKey: MessageKey`，shared 同层 `import type` 合法）；③ 设置页英文截图与跨语言定位钩子（`data-settings-tab` / `#settings-close` / 字典取等待文本）。
- **外观页是设置里最「重数据」的一页**：它同时依赖 `SKINS`（4 套皮肤 name/hint）、`THUMB_QUALITY_OPTIONS`（4 档 label/hint）、3 个主题选项、2 个使用方式选项、6 段说明与 2 个高级细节——迁完外观页，6-D / 6-E 的每一页都只是「照表替换 + 子组件同法」。
- **中文一个字都不能变**：zh 字典值逐字复制现有字面量与 `copy.ts` 常量 → 中文 20 场景（含 `05-settings`）0 差异、中文基线 PNG 0 diff。
- **05 是唯一「能直接看见英语设置页」的场景**：`--locale en` 下开启 `05-settings` 后，设置壳 6 tab、外观页全部内容、语言段（6-A 已迁）都会是英文——一张图同时验收壳 + 外观 + 共享数据表 + 语言段，英文基线从 2 场景变 3 场景。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（76 → ≈124 非空）+ `en-US.ts`（84 → ≈138） | 新增 **55 个 key**（总 **124**）：`settings.title` / `settings.close` / `settings.advanced`（3）、`settings.tab.<id>.{label,hint}`（12：appearance / llm / agent / semantic / storage / about）、`settings.appearance.*`（40：purpose / themeSection / theme 3×2 / themeDesc / skinSection / skinCurrent / skin 4×2 / skinDesc / thumbSection / thumb 4×2 / thumbDesc / thumbDetailTitle / thumbDetail / usecaseSection / usecase 2×2 / usecaseDesc / usecaseDetailTitle / usecaseDetail）——全文见 §3.1 表；**zh 值与现有字面量 / `copy.ts` 常量逐字一致** |
| `src/shared/skins.ts`（53 → ≤56 非空） | `SkinDefinition` 的 `name: string` / `hint: string` → **`nameKey: MessageKey` / `hintKey: MessageKey`**（`import type { MessageKey } from './i18n'`）；4 套皮肤各指向 `settings.appearance.skin.<id>.name` / `.hint`；`id` / `mode` / `base` / `swatches` / `DEFAULT_SKIN` / `isSkinId` / `findSkin` 不动（`main/index.ts` / `ipc.ts` / `titlebar.ts` 只用 mode / base / swatches） |
| `src/shared/thumbs.ts`（86 → ≤90 非空） | `ThumbQualityOption` 的 `label` / `hint` → **`labelKey` / `hintKey: MessageKey`**；`THUMB_QUALITY_OPTIONS` 4 项（auto / low / mid / high）指向 `settings.appearance.thumb.<id>.label` / `.hint`；`THUMB_CACHE_LIMIT_OPTIONS`（`'不限'` 1 行）**不动**（6-E 随存储位置页迁）；其余导出不动 |
| `src/renderer/src/components/SettingsDialog.tsx`（173 → ≤185 非空） | `TABS` 改 `{ id, labelKey: MessageKey, hintKey: MessageKey, Icon }`（6 项字面量 key）；`const { t } = useI18n()`；标题 `t('settings.title')`；关闭按钮 `aria-label={t('settings.close')}` 且加 **`id="settings-close"`**（`IconButton` 透传 `id`，不改 ui-kit）；tab 按钮加 **`data-settings-tab={id}`**（保留 `aria-current`）；tab label / hint 改 `t(labelKey)` / `t(hintKey)`；结构 / 类名 / 顺序 / 图标 / props 不变 |
| `src/renderer/src/components/settings/shared.tsx`（103 → ≤112 非空） | `Collapsible`：`title` 默认值 `'高级设置'` 删除 → 内部 `const { t } = useI18n()`，渲染 `{title ?? t('settings.advanced')}`；其余（`PanelIntro` / `Section` / `Card` / `Note`）不动 |
| `src/renderer/src/components/settings/AppearancePanel.tsx`（234 → ≤250 非空） | `const { t } = useI18n()`；`THEME_OPTIONS` / `USE_CASE_OPTIONS` 改 `labelKey / hintKey: MessageKey`；`PanelIntro` → `t('settings.appearance.purpose')`；各 `Section title` / `hint`（`当前：{name}` → `t('settings.appearance.skinCurrent', { name: t(activeSkin.nameKey) })`）/ `Note` / 折叠内两标题与两细节全部 `t()`；`SKINS` 用 `t(item.nameKey)` / `t(item.hintKey)`、`THUMB_QUALITY_OPTIONS` 用 `t(item.labelKey)` / `t(item.hintKey)`；移除 `./copy` 的 6 个常量 import；DOM / 类名 / 交互不变 |
| `src/renderer/src/components/settings/copy.ts`（165 → ≤158 非空） | **只删 7 个导出**：`APPEARANCE_PURPOSE`（未被引用，PanelIntro 原为同文字面量）/ `APPEARANCE_THEME_DESC` / `APPEARANCE_SKIN_DESC` / `APPEARANCE_THUMB_DESC` / `APPEARANCE_THUMB_DETAIL` / `APPEARANCE_USECASE_DESC` / `APPEARANCE_USECASE_DETAIL`；`LLM_*` / `AGENT_*` / `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` **一字不动** |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数量断言 `69` → **`124`**（其余用例不变） |
| `src/shared/skins.test.ts`（76 行） | **+1 用例**（英文用例名、无裸中文）：`SKINS` 每项 `nameKey` / `hintKey` 在 `zh-CN` / `en-US` 字典都有非空值且 zh ≠ en（`translate('zh-CN', key)` / `translate('en-US', key)`）；既有用例 0 改动 |
| `src/shared/thumbs.test.ts`（79 行） | **+1 用例**（英文用例名、无裸中文）：`THUMB_QUALITY_OPTIONS` 每项 `labelKey` / `hintKey` 双语非空且 zh ≠ en；既有用例 0 改动 |
| `scripts/check-screenshots.mjs`（1616 → ≤1640 非空） | `SCENES` 的 `05-settings` 加 **`en: true`**（EN_SCENE_IDS = 01 / 05 / 08）；05 外观 tab 等待文本 `界面风格` → `DICT['settings.appearance.skinSection']`；18 切「关于」tab 的 `nav button` 文本查找 → `dialog.querySelector('[data-settings-tab="about"]')`；19 切「AI 助手接入」→ `[data-settings-tab="agent"]`；设置关闭按钮 `button[aria-label="关闭"]` → `#settings-close`（三处均在设置 dialog 内）；其余 20 场景流程 / 等待 / 断言 0 改动 |
| `tests/visual/baseline-en/` | `npm run update:screenshots:en` 新增 **`05-settings.png`**；`manifest.json` scenes 变 3 条（`01-welcome`、`05-settings`、`08-onboarding-steps`，按 SCENES 顺序），`locale: "en-US"` 不变；**中文 `tests/visual/baseline/`（20 张 PNG + manifest.json）0 diff** |
| `scripts/i18n-baseline.json` | `--update` 下调（只降）：移出 `SettingsDialog.tsx`（8）/ `settings/shared.tsx`（1）/ `settings/AppearancePanel.tsx`（13）/ `shared/skins.ts`（8），`settings/copy.ts` 109 → 99，`shared/thumbs.ts` 6 → 1 → 预期 **281 文件 / 4,608 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁移**其余五页及其一切依赖：`LlmPanel` / `LlmAdvancedSection` / `LlmCacheSummary` / `LlmCapabilitiesSection` / `LlmModelForm` / `LlmModelsSection` / `LlmUsageSummary` / `AgentPanel` / `AgentAuditSection` / `agentConnection.ts` / `SemanticPanel` / `SemanticCategoriesSection` / `SemanticScopeSection` / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `useAboutSettings` / `useAgentAccess` / `useAiScope` / `useAppearanceSettings`（含 1 行注释外 0 改动）/ `useConfigTransfer` / `useLlmSettings` / `useLlmUsage` / `useSemanticCategories` / `useSemanticModels` / `useStorageSettings` / `useXmpSettings` / `lib/llmHint.ts` / `copy.ts` 的 LLM / AGENT / SEMANTIC / STORAGE / ABOUT 组 / `settingsCopy.test.ts` / `agentConnection.test.ts` / `metricsView.test.ts`；`LanguageSection.tsx`（6-A 已迁）0 diff；`THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'` 不迁（6-E）。
- 不改 `App.tsx`（2431）/ `SettingsDialog` 的 props 签名 / `SettingsTab` 联合类型 / tab 顺序与图标 / `initialTab` 行为；`data-settings-tab` 与 `id="settings-close"` 只是新增属性（无视觉变化）。
- 不改 `components/ui/*`（ui-kit）任何文件；不改 `src/main/**`（`skins.ts` 字段改名后 main 只用 mode / base / swatches，`typecheck` 须仍绿）。
- 中文基线 20 张 PNG 0 diff（`05-settings` 中文 0 差异是「zh 逐字一致 + 结构不变」的直接证据）；**不**为其余 17 场景生成英文图；`baseline/manifest.json` 0 diff。
- 不改 `i18n-baseline.json` 的规则 / 白名单；不新增依赖（`package-lock.json` 无 diff）；不改 `CURRENT_SCHEMA`（12）/ `productName` / appId / `lunaris:*` / `build.yml` / `build-mac.yml` / README / `package.json`（scripts 已齐）。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典新增 55 个 key（总 124）

> `zh-CN` 列**必须与现有源码字面量 / `copy.ts` 常量逐字一致**（连 `…`、`：`、`「」`、`·`、`——`、全角括号都不能差）→ 中文 20 场景 0 差异。

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.title` | `设置` | `Settings` |
| `settings.close` | `关闭` | `Close` |
| `settings.advanced` | `高级设置` | `Advanced settings` |
| `settings.tab.appearance.label` | `外观` | `Appearance` |
| `settings.tab.appearance.hint` | `主题与界面风格` | `Theme and interface style` |
| `settings.tab.llm.label` | `大模型` | `AI models` |
| `settings.tab.llm.hint` | `给拾帧内部 AI 接模型服务` | `Model services for built-in AI` |
| `settings.tab.agent.label` | `AI 助手接入` | `AI assistants` |
| `settings.tab.agent.hint` | `外部助手连接拾帧图库` | `Connect external assistants to your library` |
| `settings.tab.semantic.label` | `语义搜图` | `Semantic search` |
| `settings.tab.semantic.hint` | `本地模型与自动归类` | `Local models and auto-categorization` |
| `settings.tab.storage.label` | `存储位置` | `Storage` |
| `settings.tab.storage.hint` | `索引、缓存与备份` | `Index, cache and backups` |
| `settings.tab.about.label` | `关于` | `About` |
| `settings.tab.about.hint` | `版本、目录与诊断` | `Version, folders and diagnostics` |
| `settings.appearance.purpose` | `调整拾帧的界面外观与使用方式。` | `Adjust how Framepick looks and works.` |
| `settings.appearance.themeSection` | `主题` | `Theme` |
| `settings.appearance.theme.system.label` | `跟随系统` | `Follow system` |
| `settings.appearance.theme.system.hint` | `系统换成深色或浅色时，我也跟着变` | `Follows the dark or light mode of the system` |
| `settings.appearance.theme.dark.label` | `深色模式` | `Dark mode` |
| `settings.appearance.theme.dark.hint` | `深灰背景，夜里看图不刺眼` | `Dark gray background — easy on the eyes at night` |
| `settings.appearance.theme.light.label` | `浅色模式` | `Light mode` |
| `settings.appearance.theme.light.hint` | `亮色背景，白天看着更清爽` | `Bright background — crisp and clear by day` |
| `settings.appearance.themeDesc` | `选择后立即生效，下次启动沿用本次选择。` | `Applies immediately and is remembered next launch.` |
| `settings.appearance.skinSection` | `界面风格` | `Interface style` |
| `settings.appearance.skinCurrent` | `当前：{name}` | `Current: {name}` |
| `settings.appearance.skin.classic.name` | `默认` | `Default` |
| `settings.appearance.skin.classic.hint` | `跟随系统深浅` | `Follows system dark/light` |
| `settings.appearance.skin.night.name` | `深色` | `Dark` |
| `settings.appearance.skin.night.hint` | `常驻深色` | `Always dark` |
| `settings.appearance.skin.paper.name` | `浅色` | `Light` |
| `settings.appearance.skin.paper.hint` | `常驻浅色 · 暖纸感` | `Always light · warm paper tone` |
| `settings.appearance.skin.contrast.name` | `高对比` | `High contrast` |
| `settings.appearance.skin.contrast.hint` | `无障碍 · 高辨识度` | `Accessible · high legibility` |
| `settings.appearance.skinDesc` | `除「默认」外，其余风格会固定深/浅，上方主题开关对它们不起作用。` | `Except for "Default", each style locks dark or light; the theme switch above does not affect them.` |
| `settings.appearance.thumbSection` | `照片清晰度` | `Photo quality` |
| `settings.appearance.thumb.auto.label` | `自动` | `Auto` |
| `settings.appearance.thumb.auto.hint` | `按卡片大小和屏幕像素密度选档；缩略图拉大、竖构图会自动上高清` | `Picks a tier from card size and screen pixel density; enlarged thumbnails and portrait shots go high automatically` |
| `settings.appearance.thumb.low.label` | `低` | `Low` |
| `settings.appearance.thumb.low.hint` | `260px，最省资源；卡片放大后会偏糊，适合超大图库快速过图` | `260px, lightest on resources; soft when enlarged — good for quickly browsing huge libraries` |
| `settings.appearance.thumb.mid.label` | `中` | `Medium` |
| `settings.appearance.thumb.mid.hint` | `720px，固定中档；小卡片够用，竖构图或拉大后仍会偏软` | `720px, fixed mid tier; fine for small cards, still soft for portrait or enlarged cards` |
| `settings.appearance.thumb.high.label` | `高` | `High` |
| `settings.appearance.thumb.high.hint` | `1440px，最锐利；首次显示会生成缓存，更占磁盘` | `1440px, sharpest; first display generates cache and uses more disk` |
| `settings.appearance.thumbDesc` | `只影响瀑布流小图，点开来看的始终是原图。` | `Affects only gallery thumbnails; opening a photo always shows the original.` |
| `settings.appearance.usecaseSection` | `使用方式` | `Usage` |
| `settings.appearance.usecase.manage.label` | `整理照片` | `Organize photos` |
| `settings.appearance.usecase.manage.hint` | `导入、搜索、打标签；摄影工作台先收进「更多」` | `Import, search and tag; the portrait workspace stays under "More" for now` |
| `settings.appearance.usecase.pro.label` | `拍片接单` | `Client shoots` |
| `settings.appearance.usecase.pro.hint` | `人像工作台、选片交付、客户反馈都放出来` | `Portrait workspace, client picks and client feedback are all available` |
| `settings.appearance.usecaseDesc` | `切换后只调整入口的摆放位置，功能不会减少。` | `Switching only moves entries around; no features are removed.` |
| `settings.appearance.thumbDetailTitle` | `照片清晰度细节` | `Photo quality details` |
| `settings.appearance.thumbDetail` | `选「自动」会按卡片大小与屏幕像素密度挑档，缩略图拉大或竖构图自动上高清；切换后立刻重新加载，偏好自动记住。` | `With "Auto", the tier is picked from card size and screen pixel density; enlarged thumbnails or portrait shots go high automatically. Changes reload right away and the preference is remembered.` |
| `settings.appearance.usecaseDetailTitle` | `使用方式细节` | `Usage details` |
| `settings.appearance.usecaseDetail` | `「整理照片」只是把摄影工作台入口收进侧栏的「更多」，用过一次后自动回到导航，功能不会少。` | `"Organize photos" only tucks the portrait workspace entry under "More" in the sidebar; it returns to the navigation after one use, and nothing is lost.` |

- 核对：既有 69 key 不动；新增 55 个 → 共 **124 key**；zh / en 一一对应；占位符只有 `settings.appearance.skinCurrent` 的 `{name}`（两侧一致）；en 无 CJK（**无撇号**，避免转义；英文引号用 `"…"`）；`settings.appearance.purpose` 的 zh 与 `copy.ts` 原 `APPEARANCE_PURPOSE` 及 `AppearancePanel` 原 `PanelIntro` 字面量三者逐字一致（`调整拾帧的界面外观与使用方式。`）。
- 字典内按区块排列：`settings.title / close / advanced` → `settings.tab.*`（6 组）→ `settings.appearance.*`（与 `settings.language.*` 同属设置域，可放 `settings.language.*` 之后或文件末尾——**不改既有 69 行的内容与顺序**，新 key 追加在 `time.*` 之后即可）。
- 命名约定（6-D / 6-E 沿用）：`settings.<页>.<camelCase>`；section 标题 `…Section`；说明 `…Desc`；细节 `…Detail`；选项 `.label` / `.hint`；共享数据表用 `settings.appearance.skin.<id>.{name,hint}` / `settings.appearance.thumb.<id>.{label,hint}`。

### 3.2 组件改造（只换文案来源，DOM 结构与视觉不变）

- **`SettingsDialog.tsx`**：
  - `import type { MessageKey } from '@shared/i18n'`；`import { useI18n } from '../hooks/useI18n'`（如无既有 import 行可合并）；
  - `TABS` 改 `Array<{ id: SettingsTab; labelKey: MessageKey; hintKey: MessageKey; Icon: typeof Monitor }>`，6 项逐字对应 §3.1：`appearance → settings.tab.appearance.{label,hint}` … `about → settings.tab.about.{label,hint}`；
  - 组件内 `const { t } = useI18n()`（放在 `useModalFocus` / `useState` 之后即可）；
  - 标题 `<span id="settings-title">{t('settings.title')}</span>`；
  - 关闭按钮 `<IconButton aria-label={t('settings.close')} id="settings-close" size="sm" …>`（`IconButton` 已透传 `...rest`，勿改 `IconButton.tsx`）；
  - `TABS.map(({ id, labelKey, hintKey, Icon }) => …)`：`<button key={id} data-settings-tab={id} … aria-current={active ? 'page' : undefined}>`，label `{t(labelKey)}`，hint `title={t(hintKey)}` 与文本 `{t(hintKey)}`；其余类名 / 结构 / 顺序 / 图标不变。
- **`settings/shared.tsx`**：`import { useI18n } from '../../hooks/useI18n'`；`Collapsible({ title, defaultOpen = false, children })`（不再有默认中文）；函数体顶部 `const { t } = useI18n()`；`<span>{title ?? t('settings.advanced')}</span>`；`aria-expanded` / `aria-controls` / 其余类名不变。
- **`AppearancePanel.tsx`**：
  - `import type { MessageKey } from '@shared/i18n'`；`import { useI18n } from '../../hooks/useI18n'`；**删除** `import { APPEARANCE_… } from './copy'` 整块；
  - `const { t } = useI18n()`；
  - `THEME_OPTIONS`：`labelKey` / `hintKey`（`settings.appearance.theme.system|dark|light.{label,hint}`）；`USE_CASE_OPTIONS`：`labelKey` / `hintKey`（`settings.appearance.usecase.manage|pro.{label,hint}`）；类型 `labelKey: MessageKey; hintKey: MessageKey`；
  - `<PanelIntro>{t('settings.appearance.purpose')}</PanelIntro>`；
  - `<Section title={t('settings.appearance.themeSection')}>`、`Note` → `{t('settings.appearance.themeDesc')}`；主题卡片 `{t(labelKey)}` / `{t(hintKey)}`；
  - `<Section title={t('settings.appearance.skinSection')} hint={t('settings.appearance.skinCurrent', { name: t(activeSkin.nameKey) })}>`；皮肤卡 `{t(item.nameKey)}` / `{t(item.hintKey)}`；`Note` → `{t('settings.appearance.skinDesc')}`；
  - `<Section title={t('settings.appearance.thumbSection')}>`；`THUMB_QUALITY_OPTIONS.map((item) => …)` 渲染 `{t(item.labelKey)}` / `{t(item.hintKey)}`（`key={item.id}` 不变）；`Note` → `{t('settings.appearance.thumbDesc')}`；
  - `<Section title={t('settings.appearance.usecaseSection')}>`；`{t(labelKey)}` / `{t(hintKey)}`；`Note` → `{t('settings.appearance.usecaseDesc')}`；
  - 折叠内两标题：`{t('settings.appearance.thumbDetailTitle')}` / `{t('settings.appearance.usecaseDetailTitle')}`；两细节：`{t('settings.appearance.thumbDetail')}` / `{t('settings.appearance.usecaseDetail')}`；
  - **DOM 结构 / 类名 / 交互零变化**；行数 ≤250 非空。
- **`shared/skins.ts`**：`import type { MessageKey } from './i18n'`；`SkinDefinition { id; nameKey: MessageKey; hintKey: MessageKey; mode; base; swatches }`；4 项逐项替换 `name: '默认'` → `nameKey: 'settings.appearance.skin.classic.name'` 等（hint 同）；`findSkin` / `isSkinId` / `DEFAULT_SKIN` 不动。
- **`shared/thumbs.ts`**：`import type { MessageKey } from './i18n'`；`ThumbQualityOption { id; labelKey: MessageKey; hintKey: MessageKey }`；`THUMB_QUALITY_OPTIONS` 4 项改 `labelKey` / `hintKey` 字面量；`THUMB_CACHE_LIMIT_OPTIONS` 保持 `label`（含 `'不限'`，6-E 再迁）。
- **`settings/copy.ts`**：删除文件头 7 个 `APPEARANCE_*` 导出（3–12 行附近）与多余空行；其余导出（`LLM_*` 起至 `ABOUT_METRICS_PALETTE`）**逐字不动**。

### 3.3 快照与边界

- 快照 29 条**不上调**（本批不涉及任何快照文件）。
- 行数上限（非空）：`SettingsDialog.tsx` 173 → **≤185**；`settings/shared.tsx` 103 → **≤112**；`settings/AppearancePanel.tsx` 234 → **≤250**；`settings/copy.ts` 165 → **≤158**（删 7 个导出）；`shared/skins.ts` 53 → **≤56**；`shared/thumbs.ts` 86 → **≤90**；`zh-CN.ts` 76 → **≤128**；`en-US.ts` 84 → **≤142**；`scripts/check-screenshots.mjs` 1616 → **≤1640**；两个测试文件新增用例 ≤350 内。
- **0 diff 清单**：`App.tsx`（2431）/ `SettingsDialogProps` 与 `SettingsTab` 签名 / `settings/Llm*` × 7 / `AgentPanel` / `AgentAuditSection` / `agentConnection.ts` / `Semantic*` × 3 / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `use*` × 11 / `lib/llmHint.ts` / `LanguageSection.tsx` / `settingsCopy.test.ts` / `agentConnection.test.ts` / `metricsView.test.ts` / `copy.ts` 的 LLM·AGENT·SEMANTIC·STORAGE·ABOUT 组（逐字）/ `components/ui/*` / `src/main/**` / `lib/format.ts` / `lib/errorHint.ts` / `platform.ts` / `shared/menu.ts` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README` / `CURRENT_SCHEMA = 12`。
- `package.json` 无 diff；`tests/visual/baseline/**`（20 PNG + manifest）0 diff。

### 3.4 截图机制与 `05-settings` 英文基线（`scripts/check-screenshots.mjs` + `tests/visual/baseline-en/`）

- **`SCENES`**：`05-settings` 条目加 `en: true`（原 01 / 08 保留）→ `EN_SCENE_IDS = {01-welcome, 05-settings, 08-onboarding-steps}`；`--locale en --scene 05-settings` 变为合法。
- **05 外观 tab 等待文本**（941 行附近）：`document.body.innerText.includes('界面风格')` → `document.body.innerText.includes(${js(DICT['settings.appearance.skinSection'])})`（zh `界面风格` / en `Interface style`）。
- **18 切「关于」tab**（953 行附近）：`[...dialog.querySelectorAll('nav button')].find((b) => b.textContent.includes('关于'))` → `dialog.querySelector('[data-settings-tab="about"]')`。
- **19 切「AI 助手接入」tab**（1008 行附近）：同上 → `dialog.querySelector('[data-settings-tab="agent"]')`。
- **关闭设置**（1082 行附近）：`querySelector('button[aria-label="关闭"]')` → `document.querySelector('#settings-title')?.closest('[role="dialog"]')?.querySelector('#settings-close')`。
- 其余等待 / 文本 / 操作（打开设置的「更多操作」→ 菜单项 `设置`、关于页的 `启动 12 次 …` 断言、AI 页的 `开启 AI 助手接入` title 等）属**未迁移区域**（`TitleBar`/菜单、关于页、AI 页 6-D/6-E 才迁），**不改**；`en` 模式下这些步骤仍按中文定位（UI 仍中文）。
- **manifest**：`baseline-en/manifest.json` 的 `scenes` 由 `SCENES.filter((s) => s.en)` 自动得 3 条（`01-welcome`、`05-settings`、`08-onboarding-steps`，按 SCENES 顺序），`locale: "en-US"`；中文 `baseline/manifest.json` 不变（20 条）。
- **英文基线内容（人工复核要点，`baseline-en/05-settings.png`）**：
  - 弹层标题 `Settings`、右上关闭按钮（`aria-label="Close"`）；
  - 左侧 6 tab 全英文：`Appearance`（激活）/ `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About`，各带英文 hint；**不得在 172px 侧栏里换行成两行或被裁成不可读**（允许 truncate 的 hint 截断；label 若放不下优先缩短 en 译文，例如 `AI assistants`）；
  - 外观页：`Adjust how Framepick looks and works.`、`Theme` 三卡（`Follow system` / `Dark mode` / `Light mode` + 英文 hint）、`Language` 段三卡（`Follow system` / `中文` / `English`，激活 `English`——`中文` 是 6-A 白名单里的语言自称，属预期）、`Interface style`（`Default` / `Dark` / `Light` / `High contrast` + hint，hint 行右侧 `Current: Default`）、`Photo quality` 四行（`Auto` / `Low` / `Medium` / `High` + hint）、`Usage` 两卡（`Organize photos` / `Client shoots` + hint）、底部折叠标题 `Advanced settings`；
  - 背景（侧栏 / 顶栏 / 瀑布流）仍中文（外壳 6-F 未迁）→ **预期混合态**；
  - 英文 1.3–1.6 倍：卡片内文案允许换行，**不得横向溢出 / 被裁切**；撑破时优先微调 en 译文措辞（同步 `en-US.ts` + 重录 en 05），zh 不动。
- **命令与顺序**：`npm run update:screenshots:en`（生成 `baseline-en/05-settings.png` + 更新 `baseline-en/manifest.json` 3 场景）→ 人工复核 → `npm run check:screenshots:en`（**3 场景 0 差异**）→ `npm run check:screenshots`（**20 场景 0 差异**，`13` 允许既有 ~0.02–0.04% 日期差异；中文 `05-settings` 0 差异）。

### 3.5 `check:i18n` 基线下调

- 末尾 `node scripts/check-i18n.mjs --update`：预期 `SettingsDialog.tsx`（8→0，移出）、`settings/shared.tsx`（1→0，移出）、`settings/AppearancePanel.tsx`（13→0，移出）、`shared/skins.ts`（8→0，移出）、`settings/copy.ts`（109→99）、`shared/thumbs.ts`（6→1，剩 `'不限'`）→ **预期 281 文件 / 4,608 行**（以实际为准；`git diff` 只应删除 / 变小）。
- 新增测试（`skins.test.ts` / `thumbs.test.ts`）用英文用例名与 `translate()` 断言，**不得给基线内文件增加裸中文行**；`i18n.test.ts` 改 1 行数字不增中文行。
- `npm run check:i18n`（I1 124/124、I2 0、I3 未超）+ `--self-test` 通过。

### 3.6 测试矩阵（新增 2 用例；文件 97 不变；总 719）

| 文件 | 新增用例 |
| --- | --- |
| `src/shared/skins.test.ts`（+1） | `it('skin text keys resolve in both locales', …)`：`SKINS` 每项 `nameKey` / `hintKey` → `translate('zh-CN', key)` 与 `translate('en-US', key)` 均非空且 zh ≠ en（英文断言、无中文行） |
| `src/shared/thumbs.test.ts`（+1） | `it('thumb quality text keys resolve in both locales', …)`：`THUMB_QUALITY_OPTIONS` 每项 `labelKey` / `hintKey` 同上 |

- 完成条件：`npm test` 全过、**97 文件 / 719 用例**（报实际）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典**：`zh-CN.ts` / `en-US.ts` 新增 55 key 与 §3.1 表逐字一致（总 124）；zh 值与现有字面量 / `copy.ts` 常量逐字相同；`settings.appearance.skinCurrent` 占位符 `{name}` 两侧一致；en 无 CJK；`i18n.test.ts` 既有用例全过（key 数量 124）。
2. **设置壳迁移**：`SettingsDialog.tsx` `TABS` 改 `labelKey` / `hintKey`（顺序 / 图标 / 6 项不变，类型 `MessageKey`）；标题 / 关闭按钮走 `t()`（`settings.title` / `settings.close`）；关闭按钮带 `id="settings-close"`；tab 按钮带 `data-settings-tab={id}`（`aria-current` 保留）；DOM 结构 / 类名 / props 不变；非空 **≤185**；`IconButton.tsx` 0 diff。
3. **共享组件**：`settings/shared.tsx` 的 `Collapsible` 默认标题走 `t('settings.advanced')`（显式 `title` prop 仍可覆盖）；`aria-expanded` / `aria-controls` / 结构不变；非空 ≤112。
4. **外观页迁移**：`AppearancePanel.tsx` 全部文案走 `t()`（purpose / 4 个 section 标题 / 3 主题选项 / 2 使用方式选项 / 6 Note / 皮肤名与 hint / 清晰度 4 档 label 与 hint / `skinCurrent` / 折叠两标题两细节）；不再 import `./copy`；DOM / 类名 / 交互不变；非空 ≤250。
5. **共享数据表 key 化**：`shared/skins.ts` `name/hint` → `nameKey/hintKey: MessageKey`（4 套）；`shared/thumbs.ts` `ThumbQualityOption.label/hint` → `labelKey/hintKey`（4 档）；`THUMB_CACHE_LIMIT_OPTIONS` 不动（`'不限'` 保留）；`skins.ts` / `thumbs.ts` 其余导出与 `main` 对它们的引用（mode / base / swatches）不变。
6. **`copy.ts`**：仅删 7 个 `APPEARANCE_*` 导出；`LLM_*` / `AGENT_*` / `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字不动；`settingsCopy.test.ts` 0 diff 且全过。
7. **测试**：`skins.test.ts` +1、`thumbs.test.ts` +1（英文用例名、无新增中文行）；`npm test` **97 文件 / 719 用例**全过（报实际）。
8. **截图机制**：`05-settings` 标 `en: true`；05 外观 tab 等待取 `DICT['settings.appearance.skinSection']`；18 / 19 切 tab 用 `[data-settings-tab="about"|"agent"]`；设置关闭用 `#settings-close`；`--locale en --scene 05-settings` 合法；其余 20 场景流程 0 改动。
9. **英文基线**：`tests/visual/baseline-en/` 新增 `05-settings.png`，`manifest.json` 3 场景（`locale: "en-US"`）；`npm run update:screenshots:en` 生成后 `npm run check:screenshots:en` **3 场景 0 差异**；人工复核 `05-settings.png`：设置壳 + 外观页 + 语言段全英文、无横向溢出 / 裁切；背景侧栏与顶栏仍中文属预期（6-F）；`中文` 语言自称属预期（6-A 白名单）。
10. **中文基线不回归**：`npm run check:screenshots` **20 场景 0 差异**（`05-settings` 0 差异；`13-pick-export-pdf` 允许既有日期差异）；`tests/visual/baseline/*.png` 20 张 **0 diff**；`tests/visual/baseline/manifest.json` 0 diff。
11. **守卫与行数**：`npm run check:i18n` 通过（I1 **124/124**、I2 0、I3 未超；基线经 `--update` 只降为 **281 文件 / 4,608 行** 或更少）；`--self-test` 通过；`check:architecture` 绿（305 非测试文件、快照 29 不上调）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
12. **边界与走查**：§3.3 的 0 diff 清单全部成立；零新依赖（`package-lock.json` 无 diff）；`CURRENT_SCHEMA = 12`；`package.json` 无 diff；不生成其余 17 场景英文基线；走查：① `--locale en` 启动截 `05-settings` 即英文外观页真机证据；② 中文 20 场景 0 差异证明中文外观页一字未变；③ 即时切换沿用 6-A/6-B 链路（`SettingsDialog` / `AppearancePanel` / `shared` 均订阅 `useI18n`）；④ 交付说明含 commit hash、文件、行数前后（`SettingsDialog` 173 → ?、`AppearancePanel` 234 → ?、`copy.ts` 165 → ?）、测试数、中英文基线归因、`i18n-baseline.json` 前后（285/4653 → 281/4608）、走查记录；一个 commit（「批次 6-C」）；不建 tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：设置域只迁「壳 + 外观」；其余五页与 hooks 完全不动并在验收 / 归档如实记录未迁范围；`copy.ts` 保留其余组、测试断言不变。
- II 用户数据：不改图库 / 索引 / `lunaris:*` 键；`config.json` 不动（语言已由 6-A 管）；`skins.ts` / `thumbs.ts` 只改展示字段名，不碰色值 / 尺寸 / 缓存参数。
- III 迁移：不改 schema（12）；无 DB 迁移；旧配置原样可读。
- IV 验证：共享字典单测 + 皮肤 / 缩略图数据表双语 key 单测 + 中文 20 场景 0 差异 + 英文 3 场景基线 + `check:i18n` 基线只降 + 真机英文外观页截图复核。
- V 本地优先：零依赖、零网络变化；英文截图仍仅本地必跑。
