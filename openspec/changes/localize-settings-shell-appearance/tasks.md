# 施工单 · localize-settings-shell-appearance（批次 6-C · i18n 设置域首段：设置壳 + 外观页 + 皮肤 / 清晰度文案 key 化 + `05-settings` 英文基线）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 3 份 delta（`i18n` / `workspace-ux` / `platform-packaging`）；写入前先读现状：`src/renderer/src/components/SettingsDialog.tsx`、`src/renderer/src/components/settings/{AppearancePanel.tsx,shared.tsx,copy.ts,LanguageSection.tsx}`、`src/shared/{skins.ts,thumbs.ts,skins.test.ts,thumbs.test.ts}`、`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/renderer/src/components/ui/IconButton.tsx`（只读，确认透传 `...rest`）、`scripts/check-screenshots.mjs`（`SCENES` 05 条目 80–84 行附近 / 05 外观 tab 等待 938–947 行 / 18 切 tab 950–957 行 / 19 切 tab 1005–1018 行 / 关闭设置 1078–1087 行 / `DICT` 定义 42–50 行）、`scripts/i18n-baseline.json`、`scripts/check-i18n.mjs`、`package.json`。
> 基线：HEAD = **`c6be410`**（6-B 归档后）；工作区干净。实际：`zh-CN.ts` 76 非空（69 key）/ `en-US.ts` 84 非空；`SettingsDialog.tsx` **173 非空**（182 行）/ `settings/shared.tsx` **103 非空** / `settings/AppearancePanel.tsx` **234 非空** / `settings/copy.ts` **165 非空**（109 裸中文行）/ `shared/skins.ts` **53 非空**（8 中文行）/ `shared/thumbs.ts` **86 非空**（6 中文行）/ `scripts/check-screenshots.mjs` **1616 非空**（1667 行）/ `i18n.test.ts` 115 非空；`App.tsx` 2431（0 diff 目标）；测试 **97 文件 / 717 用例**；中文截图 **20 场景** + 英文基线 **2 场景**（01 / 08）；`check:i18n` 基线 **285 文件 / 4,653 行**；快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有字面量 / `copy.ts` 常量逐字一致 → 中文 20 场景 0 差异、中文基线 PNG 0 diff）；只迁设置壳 + 外观页 + 皮肤 / 清晰度数据表文案；五页（LLM / Agent / Semantic / Storage / About）与全部 hooks 0 diff；快照文件只降不涨；新测试不写裸中文；新依赖零。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`c6be410`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对 `SettingsDialog.tsx` 的 `TABS`（37–42 行）、`#settings-title`（102 行）、关闭 `IconButton`（105 行）、`Collapsible` 默认 `title = '高级设置'`（`shared.tsx` 78 行）、`copy.ts` 的 7 个 `APPEARANCE_*` 导出（3–12 行）与 `AppearancePanel.tsx` 的 6 个常量 import（8–15 行）、`skins.ts` 4 套 `name` / `hint`、`thumbs.ts` `THUMB_QUALITY_OPTIONS` 4 项；核对 `scripts/check-screenshots.mjs` 的 `EN_SCENE_IDS` / `shouldCapture` / `DICT`（已有 `js(DICT['welcome.newLibrary'])` 用法）；不改代码；记录写入交付说明。

## ① 字典

- [ ] **T2 · 扩 `src/shared/i18n/zh-CN.ts`（76 → ≈124 非空）+ `en-US.ts`（84 → ≈138）**：按 proposal §3.1 表**逐字**新增 55 个 key（`settings.title` / `settings.close` / `settings.advanced` 3；`settings.tab.*` 12；`settings.appearance.*` 40）；**zh 值必须与现有源码字面量 / `copy.ts` 常量逐字一致**（`…`、`：`（全角冒号，如 `当前：{name}`）、`「」`、`·`、`——`、`自动上高清` 与 `会自动上高清` 的差别、`选「自动」会按…` 等）；en 按表（**无撇号、无 CJK**；英文引号 `"…"`）；既有 69 key **内容与顺序都不动**，新增 key 追加在 `time.*` 之后；`zh-CN.ts` 仍无任何 import、`as const`；`en-US.ts` 仍 `Record<MessageKey, string>`。

## ② 设置壳 / 共享组件 / 外观页 / 数据表

- [ ] **T3 · 改 `src/renderer/src/components/SettingsDialog.tsx`（173 → ≤185 非空）**：按 proposal §3.2：
  - `import type { MessageKey } from '@shared/i18n'` + `import { useI18n } from '../hooks/useI18n'`；
  - `TABS` 改 `Array<{ id: SettingsTab; labelKey: MessageKey; hintKey: MessageKey; Icon: typeof Monitor }>`，6 项逐字用 §3.1 的 key（顺序 / 图标 / id 不变）；
  - 组件内 `const { t } = useI18n()`；
  - 标题 `<span id="settings-title">{t('settings.title')}</span>`；
  - 关闭 `IconButton`：`aria-label={t('settings.close')}` + **`id="settings-close"`**（`IconButton` 已 `...rest` 透传，不改 `ui/IconButton.tsx`）；
  - `TABS.map(({ id, labelKey, hintKey, Icon }) => …)`：tab `<button>` 加 **`data-settings-tab={id}`**（保留 `key` / `type` / `className` / `aria-current` / `onClick`），label `{t(labelKey)}`，hint 的 `title={t(hintKey)}` 与文本 `{t(hintKey)}`；其余 0 改动。
- [ ] **T4 · 改 `settings/shared.tsx`（103 → ≤112）+ `AppearancePanel.tsx`（234 → ≤250）+ `settings/copy.ts`（165 → ≤158）**：
  - `shared.tsx`：`import { useI18n } from '../../hooks/useI18n'`；`Collapsible({ title, defaultOpen = false, children })` 去掉默认 `'高级设置'`；函数体顶部 `const { t } = useI18n()`；渲染 `{title ?? t('settings.advanced')}`；其余类名 / `aria-expanded` / `aria-controls` / 结构不变；
  - `AppearancePanel.tsx`：`import type { MessageKey } from '@shared/i18n'` + `import { useI18n } from '../../hooks/useI18n'`；**删除** `./copy` 的 6 个常量 import（8–15 行）；`const { t } = useI18n()`；`THEME_OPTIONS` / `USE_CASE_OPTIONS` 改 `labelKey` / `hintKey`（字面量 key，类型 `MessageKey`）并卡片渲染 `{t(labelKey)}` / `{t(hintKey)}`；`<PanelIntro>{t('settings.appearance.purpose')}</PanelIntro>`；4 个 `<Section title={t('settings.appearance.themeSection' | 'skinSection' | 'thumbSection' | 'usecaseSection')}>`；`skinSection` 的 `hint` → `t('settings.appearance.skinCurrent', { name: t(activeSkin.nameKey) })`；皮肤卡 `{t(item.nameKey)}` / `{t(item.hintKey)}`；清晰度卡 `{t(item.labelKey)}` / `{t(item.hintKey)}`；4 个 Note → `t('settings.appearance.themeDesc' | 'skinDesc' | 'thumbDesc' | 'usecaseDesc')`；折叠内两标题 `t('settings.appearance.thumbDetailTitle' | 'usecaseDetailTitle')`、两细节 `t('settings.appearance.thumbDetail' | 'usecaseDetail')`；**DOM / 类名 / key / 交互零变化**；
  - `copy.ts`：只删 7 个 `APPEARANCE_*` 导出（`APPEARANCE_PURPOSE` / `THEME_DESC` / `SKIN_DESC` / `THUMB_DESC` / `THUMB_DETAIL` / `USECASE_DESC` / `USECASE_DETAIL`）与随之多出的空行；`LLM_*` 起其余全部**逐字不动**。
- [ ] **T5 · 改 `src/shared/skins.ts`（53 → ≤56）+ `src/shared/thumbs.ts`（86 → ≤90）**：
  - `skins.ts`：`import type { MessageKey } from './i18n'`；`SkinDefinition` 的 `name: string` / `hint: string` → `nameKey: MessageKey` / `hintKey: MessageKey`；4 套皮肤逐项指向 `settings.appearance.skin.classic|night|paper|contrast.{name,hint}`；`id` / `mode` / `base` / `swatches` / `DEFAULT_SKIN` / `isSkinId` / `findSkin` 不动；
  - `thumbs.ts`：`import type { MessageKey } from './i18n'`；`ThumbQualityOption` 的 `label` / `hint` → `labelKey: MessageKey` / `hintKey: MessageKey`；`THUMB_QUALITY_OPTIONS` 4 项（auto / low / mid / high）指向 `settings.appearance.thumb.<id>.{label,hint}`；`THUMB_CACHE_LIMIT_OPTIONS`（含 `'不限'`）与其余导出**不动**。

## ③ 测试

- [ ] **T6 · 测试：`i18n.test.ts` + `skins.test.ts` +1 + `thumbs.test.ts` +1**：
  - `src/shared/i18n/i18n.test.ts`：`expect(Object.keys(zhCN)).toHaveLength(69)` → **`124`**（其余 0 改动）；
  - `src/shared/skins.test.ts`：+1 用例（**英文用例名、无裸中文**）：`SKINS` 每项 `nameKey` / `hintKey` 的 `translate('zh-CN', key)` 与 `translate('en-US', key)` 非空且 zh ≠ en（`import { translate } from './i18n'`）；既有用例 0 改动；
  - `src/shared/thumbs.test.ts`：+1 用例（同法，`THUMB_QUALITY_OPTIONS` 的 `labelKey` / `hintKey`）；既有用例 0 改动。

## ④ 截图机制与英文基线

- [ ] **T7 · 改 `scripts/check-screenshots.mjs`（1616 → ≤1640 非空）**：按 proposal §3.4：
  - `SCENES` 的 `05-settings` 条目加 **`en: true`**（`EN_SCENE_IDS` 自动含 05；01 / 08 保留）；
  - 05 外观 tab 等待（941 行附近）：`document.body.innerText.includes('界面风格')` → `document.body.innerText.includes(${js(DICT['settings.appearance.skinSection'])})`；
  - 18 切「关于」tab（953 行附近）：`[...dialog.querySelectorAll('nav button')].find((b) => b.textContent.includes('关于'))` → `dialog.querySelector('[data-settings-tab="about"]')`（`if (btn) btn.click()` 结构保留）；
  - 19 切「AI 助手接入」tab（1008 行附近）：同上 → `dialog.querySelector('[data-settings-tab="agent"]')`；
  - 关闭设置（1082 行附近）：`querySelector('button[aria-label="关闭"]')` → `querySelector('#settings-close')`；
  - **不改**其它选择器 / 等待文本 / 断言（打开设置的菜单项 `设置`、关于页 `启动 12 次 …`、AI 页 `开启 AI 助手接入` 属未迁移区域，en 模式下仍中文）。
- [ ] **T8 · 生成 / 复核英文基线 `05-settings`**：
  - `npm run update:screenshots:en` → 新增 `tests/visual/baseline-en/05-settings.png`；`tests/visual/baseline-en/manifest.json` 变为 3 场景（`01-welcome`、`05-settings`、`08-onboarding-steps`，`locale: "en-US"`）；
  - 人工复核 `05-settings.png`（§3.4 要点：标题 `Settings`；左侧 6 tab 全英文 `Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About` 不换行不裁切；外观页 `Adjust how Framepick looks and works.` / `Theme` / `Language`（`Follow system` / `中文` / `English`）/ `Interface style`（`Default` / `Dark` / `Light` / `High contrast`，`Current: Default`）/ `Photo quality` / `Usage` / `Advanced settings`；背景侧栏与顶栏仍中文属预期）；若英文撑破容器，优先微调 **en 译文措辞**（同步改 `en-US.ts` + 重新生成 en 基线），zh 不动；
  - `npm run check:screenshots:en` → **3 场景 0 差异**；
  - `npm run update:screenshots` **不要跑**；确认 `tests/visual/baseline/*.png` 20 张 **0 diff**、`tests/visual/baseline/manifest.json` 0 diff。

## ⑤ 守卫、文档、回归与交付

- [ ] **T9 · 下调 `check:i18n` 基线**：所有代码 / 测试落定后跑 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` **只降不涨**（预期移除 `SettingsDialog.tsx` / `settings/shared.tsx` / `settings/AppearancePanel.tsx` / `shared/skins.ts`，`settings/copy.ts` 109→99，`shared/thumbs.ts` 6→1；总 **281 文件 / 4,608 行** 或更少，报实际）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T10 · 全套回归 + 走查 + 交付**：
  - `npm run check:screenshots` → **20 场景 0 差异**（`05-settings` 0 差异；`13` 允许既有日期差异）；`npm run check:screenshots:en` → **3 场景 0 差异**；
  - `typecheck` / `test`（97 文件 ≥719）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上调）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 行数与边界核对（proposal §3.3）；`App.tsx` / 五页 + 全部 hooks / `LanguageSection` / `settingsCopy.test.ts` / `components/ui/*` / `src/main/**` / `lib/format.ts` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `package-lock.json` / `package.json` / `build*.yml` / `README` 0 diff；
  - 走查（§④.12）：`--locale en` 实机截 `05-settings`（英文外观页 + 英文 tab）已由 T8 覆盖；中文 20 场景 0 差异即中文外观页一字未变；交付说明写明三处即时切换订阅（`SettingsDialog` / `AppearancePanel` / `Collapsible` 均 `useI18n`）；
  - 交付说明：commit hash、文件、行数前后（`SettingsDialog.tsx` 173 → ?、`shared.tsx` 103 → ?、`AppearancePanel.tsx` 234 → ?、`copy.ts` 165 → ?、`skins.ts` 53 → ?、`thumbs.ts` 86 → ?、`check-screenshots.mjs`）、测试数（期望 97 / 719）、英文基线 3 场景 + 人工复核结论、`i18n-baseline.json` 前后（285/4653 → 281/4608）、走查记录；一个 commit（「批次 6-C」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `App.tsx`（2431）/ `SettingsDialogProps` / `SettingsTab` / tab 顺序与图标 / `initialTab` 行为；不改 `components/ui/*`（含 `IconButton.tsx`）；不改 `src/main/**`。
- **不迁移**五页与 hooks：`Llm*` × 7 / `AgentPanel` / `AgentAuditSection` / `agentConnection.ts` / `Semantic*` × 3 / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `use*` × 11 / `lib/llmHint.ts` / `LanguageSection.tsx` / `settingsCopy.test.ts` / `agentConnection.test.ts` / `metricsView.test.ts` 0 diff；`copy.ts` 的 `LLM_*` 起其余导出逐字不动；`THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'` 不迁。
- 快照 29 条不上调；行数在 proposal §3.3 上限内；`git --no-pager diff --stat` 中不得出现 0 diff 清单里的文件。
- 新测试 / 新代码无裸中文（英文用例名 + `translate()` 断言）；`check:i18n` 基线只降不涨。
- 不改中文基线任何 PNG（`tests/visual/baseline/*.png` 0 diff）与 `baseline/manifest.json`；不生成其余 17 场景英文图；不改 `13-pick-export-pdf` 既有日期差异。
- 不改 `skins.ts` 的 `mode` / `base` / `swatches` / `DEFAULT_SKIN` / `findSkin`；不改 `thumbs.ts` 的尺寸 / 后缀 / 质量 / 上限选项；不改 `lunaris:*` 键与 `settings.language.*` 8 key；改写 `settings.language.desc` 的「仍在逐步完善中」不属本批。
- 零新依赖 / 不改 `package.json` / `package-lock.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
