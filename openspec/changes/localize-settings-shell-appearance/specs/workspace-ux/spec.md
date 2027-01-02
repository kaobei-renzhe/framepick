# Delta 规格 · workspace-ux（localize-settings-shell-appearance）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-C · i18n 设置域首段）。设置壳（标题 / 关闭 / 6 tab label+hint）与外观页（含皮肤 / 清晰度 / 使用方式选项）的文案改由字典 `t()` 提供（**中文视觉一字不变**）；`skins.ts` / `thumbs.ts` 的展示字段改 key；新增英文基线 `05-settings`（设置壳 + 外观页）。

---

## ADDED Requirements

### Requirement: 设置壳、共享组件与外观页 i18n 化（批次 6-C）

- **`components/SettingsDialog.tsx`**（**≤185 非空**）：`TABS` 改 `{ id, labelKey: MessageKey, hintKey: MessageKey, Icon }`（6 项：`settings.tab.<id>.label` / `.hint`；**id / 顺序 / 图标 / 类型不变**）；`const { t } = useI18n()`；弹层标题 `t('settings.title')`；关闭 `IconButton` `aria-label={t('settings.close')}` 且加 **`id="settings-close"`**（`IconButton` 透传 `id`，不改 `ui/IconButton.tsx`）；tab `<button>` 加 **`data-settings-tab={id}`**（`aria-current` 保留）；label `{t(labelKey)}`、hint `title={t(hintKey)}` 与文本 `{t(hintKey)}`；DOM 结构 / 类名 / props 不变。
- **`components/settings/shared.tsx`**（**≤112 非空**）：`Collapsible` 去掉默认 `title = '高级设置'`，内部 `const { t } = useI18n()` 并渲染 `{title ?? t('settings.advanced')}`（显式 `title` 仍可覆盖）；`aria-expanded` / `aria-controls` / 结构不变；`PanelIntro` / `Section` / `Card` / `Note` 不动。
- **`components/settings/AppearancePanel.tsx`**（**≤250 非空**）：`const { t } = useI18n()`；`THEME_OPTIONS` / `USE_CASE_OPTIONS` 改 `labelKey / hintKey: MessageKey`；`PanelIntro` → `t('settings.appearance.purpose')`；4 个 `Section` 标题 → `t('settings.appearance.{themeSection,skinSection,thumbSection,usecaseSection}')`；皮肤段 `hint` → `t('settings.appearance.skinCurrent', { name: t(activeSkin.nameKey) })`；皮肤卡 `t(item.nameKey)` / `t(item.hintKey)`；清晰度卡 `t(item.labelKey)` / `t(item.hintKey)`；4 个 `Note` → `t('settings.appearance.{themeDesc,skinDesc,thumbDesc,usecaseDesc}')`；折叠内两标题 `t('settings.appearance.{thumbDetailTitle,usecaseDetailTitle}')`、两细节 `t('settings.appearance.{thumbDetail,usecaseDetail}')`；**不再 import `./copy`**；DOM 结构 / 类名 / 交互零变化。
- **`shared/skins.ts`**（53 → ≤56）：`SkinDefinition.name/hint` → `nameKey/hintKey: MessageKey`（4 套皮肤 → `settings.appearance.skin.<id>.{name,hint}`）；`mode` / `base` / `swatches` / `findSkin` 不动。
- **`shared/thumbs.ts`**（86 → ≤90）：`ThumbQualityOption.label/hint` → `labelKey/hintKey: MessageKey`（4 档 → `settings.appearance.thumb.<id>.{label,hint}`）；`THUMB_CACHE_LIMIT_OPTIONS`（含 `'不限'`）与其余导出不动。
- **`components/settings/copy.ts`**（165 → ≤158）：只删 7 个 `APPEARANCE_*` 导出（`PURPOSE` / `THEME_DESC` / `SKIN_DESC` / `THUMB_DESC` / `THUMB_DETAIL` / `USECASE_DESC` / `USECASE_DETAIL`）；`LLM_*` / `AGENT_*` / `SEMANTIC_*` / `STORAGE_*` / `ABOUT_*` 逐字不动。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `SettingsDialogProps` 与 `SettingsTab` / `Llm*` × 7 / `AgentPanel` / `AgentAuditSection` / `agentConnection.ts` / `Semantic*` × 3 / `StoragePanel` / `StorageDataSection` / `AboutPanel` / `metricsView.ts` / `use*` × 11 / `lib/llmHint.ts` / `LanguageSection.tsx` / `settingsCopy.test.ts` / `agentConnection.test.ts` / `metricsView.test.ts` / `components/ui/*` / `src/main/**`。
- 字典 124 key 与命名约定见 `i18n` 域；切 `English` 后设置弹层标题、6 tab、外观页全部内容（含语言段、皮肤卡、清晰度、使用方式、折叠标题）为英文，背景侧栏与顶栏仍中文（预期，6-F 外壳）。

#### Scenario: 切换语言后设置弹层与外观页

- **WHEN** 中文默认态打开设置（默认外观 tab）
- **THEN** 标题「设置」、6 tab label / hint、外观页各段与切换前逐字一致（`05-settings` 中文基线 0 差异）
- **WHEN** 设置为 `English` 后打开设置
- **THEN** 标题 `Settings`、6 tab `Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About`（各带英文 hint）；外观页 `Adjust how Framepick looks and works.` / `Theme`（`Follow system` / `Dark mode` / `Light mode`）/ `Language`（`Follow system` / `中文` / `English`）/ `Interface style`（`Default` / `Dark` / `Light` / `High contrast`，`Current: Default`）/ `Photo quality`（`Auto` / `Low` / `Medium` / `High`）/ `Usage`（`Organize photos` / `Client shoots`）/ `Advanced settings`；关闭按钮 `aria-label="Close"` 且 `#settings-close` 可点

### Requirement: 设置域 i18n 迁移 UI 约束（硬约束 30）

30. 设置壳与外观页 i18n 迁移（批次 6-C）：只换文案来源（`t()`）不改 DOM 结构 / 类名 / 交互（中文 20 场景 0 差异是硬证据）；`SettingsDialog.tsx` ≤185 / `shared.tsx` ≤112 / `AppearancePanel.tsx` ≤250 / `copy.ts` ≤158 / `skins.ts` ≤56 / `thumbs.ts` ≤90 非空；`SettingsDialog` 的 `TABS` 改 `labelKey / hintKey`（6 项顺序 / 图标 / id 不变）；tab 按钮加 `data-settings-tab={id}`、关闭按钮加 `id="settings-close"`（稳定测试钩子，不改 `ui/IconButton.tsx`、不依赖中文文本）；`skins.ts` `name/hint` → `nameKey/hintKey`、`thumbs.ts` `ThumbQualityOption.label/hint` → `labelKey/hintKey`（`THUMB_CACHE_LIMIT_OPTIONS` 不动）；`copy.ts` 只删 7 个 `APPEARANCE_*` 导出、`LLM_*` 起逐字不动；五页 + 全部 hooks + `LanguageSection` + `settingsCopy.test.ts` + `src/main/**` 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 08 + manifest `locale: "en-US"`）；中文基线 PNG + manifest 0 diff；`check:i18n` 基线只降（281 文件 / 4,608 行）。

---

## MODIFIED Requirements

### Requirement: 设置页六个标签（label / hint 改由字典提供）

- 原：「设置弹层保持 6 个标签，id / 顺序 / 图标 / 数量不变，label 与 hint 固定为：`appearance 外观 / 主题与界面风格`、`llm 大模型 / 给拾帧内部 AI 接模型服务`、`agent AI 助手接入 / 外部助手连接拾帧图库`、`semantic 语义搜图 / 本地模型与自动归类`、`storage 存储位置 / 索引、缓存与备份`、`about 关于 / 版本、目录与诊断`」。
- 新（6-C）：id / 顺序 / 图标 / 数量仍不变；**label 与 hint 改由字典 key 提供**（`settings.tab.<id>.label` / `.hint`）；中文默认值逐字不变（上表 6 组即 zh 值），英文见 `settings.tab.*` en 值；tab 按钮加 `data-settings-tab={id}`。

### Requirement: 视觉回归基线（英文基线扩到 3 场景 + 跨语言定位钩子）

- `SCENES` 的 `05-settings` 增 `en: true`（EN_SCENE_IDS = `01-welcome` / `05-settings` / `08-onboarding-steps`）；`baseline-en/` 新增 `05-settings.png`，`manifest.json` 3 场景（`locale: "en-US"`）。
- 脚本跨语言定位：05 外观 tab 等待文本取 `DICT['settings.appearance.skinSection']`（zh `界面风格` / en `Interface style`）；18 / 19 切 tab 改 `[data-settings-tab="about"|"agent"]`；关闭设置改 `#settings-close`；其余步骤（打开设置的菜单项 `设置`、关于页 / AI 页文案）属未迁移区域不改。
- 中文基线：`tests/visual/baseline/` 20 张 PNG 与 `manifest.json` 0 diff；`check:screenshots` 20 场景 0 差异（05 0 差异）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `SettingsDialog.tsx` / `shared.tsx` / `AppearancePanel.tsx` 全部文案 `t()`（0 裸中文）；`data-settings-tab` 与 `id="settings-close"` 已加；结构 / 类名 / 交互不变；`IconButton.tsx` 与五页 + hooks 0 diff。
- [ ] `skins.ts` / `thumbs.ts` 展示字段 key 化；`copy.ts` 仅删 7 个 `APPEARANCE_*`；`settingsCopy.test.ts` 0 diff 全过。
- [ ] 英文基线：`baseline-en/` 3 场景 + `05-settings.png` 人工复核（壳 + 外观 + 语言段全英文、无溢出 / 裁切；背景中文属预期）；`check:screenshots:en` 3 场景 0 差异。
- [ ] 中文基线：`check:screenshots` 20 场景 0 差异；`tests/visual/baseline/*.png` 与 `manifest.json` 0 diff。
- [ ] `typecheck` / `test`（97 文件 719）/ 守卫 / `check:i18n` / `build` 全绿。
