# Delta 规格 · i18n（localize-settings-shell-appearance）

> 变更类型：MODIFIED + ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-C · i18n 设置域首段）。字典 69 key → **124 key**（新增 55：设置壳 3 + 6 tab 12 + 外观页 40）；`skins.ts` / `thumbs.ts` 的展示文案改 `MessageKey` 字段；`copy.ts` 的 `APPEARANCE_*` 组迁出；`check:i18n` 基线下调（285 文件 / 4,653 行 → 281 / 4,608）；英文基线加 `05-settings`（3 场景）。

---

## ADDED Requirements

### Requirement: 字典第三批 key（设置壳 + 外观页 + 皮肤 / 清晰度文案）

- `zh-CN.ts` / `en-US.ts` 新增 **55** 个 key（总 124），全文以 proposal §3.1 表为准：`settings.title` / `settings.close` / `settings.advanced`（3）；`settings.tab.<id>.{label,hint}`（12：appearance / llm / agent / semantic / storage / about）；`settings.appearance.*`（40：`purpose` / `themeSection` / `theme.{system,dark,light}.{label,hint}` / `themeDesc` / `skinSection` / `skinCurrent` / `skin.{classic,night,paper,contrast}.{name,hint}` / `skinDesc` / `thumbSection` / `thumb.{auto,low,mid,high}.{label,hint}` / `thumbDesc` / `thumbDetailTitle` / `thumbDetail` / `usecaseSection` / `usecase.{manage,pro}.{label,hint}` / `usecaseDesc` / `usecaseDetailTitle` / `usecaseDetail`）。
- 硬性口径：**zh 值必须与现有源码字面量 / `copy.ts` 常量逐字一致**（`…`、全角 `：`（`当前：{name}`）、`「」`、`·`、`——`；`thumb.auto.hint` 的「会自动上高清」与 `thumbDetail` 的「自动上高清」、`「自动」会按…` 等差异不得混）；占位符仅 `settings.appearance.skinCurrent` 的 `{name}`（zh / en 一致）；en 无 CJK、**无撇号**（英文引号用 `"…"`）；既有 69 key 不动（内容与顺序）。
- 命名约定（6-D / 6-E 沿用）：`settings.<页>.<camelCase>`；section 标题 `…Section`；说明 `…Desc`；细节 `…Detail`；选项 `.label` / `.hint`；共享数据表 `settings.appearance.skin.<id>.{name,hint}` / `settings.appearance.thumb.<id>.{label,hint}`。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'settings.title')` / `translate('en-US', 'settings.title')`
- **THEN** `设置` / `Settings`
- **WHEN** `translate('zh-CN', 'settings.appearance.skinCurrent', { name: '默认' })` / `translate('en-US', 'settings.appearance.skinCurrent', { name: 'Default' })`
- **THEN** `当前：默认` / `Current: Default`

### Requirement: 共享数据表展示文案 key 化（`src/shared/skins.ts` · `src/shared/thumbs.ts`）

- `skins.ts`：`SkinDefinition` 的 `name: string` / `hint: string` → `nameKey: MessageKey` / `hintKey: MessageKey`（`import type { MessageKey } from './i18n'`，shared 同层 type-only 合法）；4 套皮肤（classic / night / paper / contrast）逐项指向 `settings.appearance.skin.<id>.{name,hint}`；`id` / `mode` / `base` / `swatches` / `DEFAULT_SKIN` / `isSkinId` / `findSkin` 不动（`main/index.ts` / `ipc.ts` / `titlebar.ts` 只用 mode / base / swatches，0 diff）。
- `thumbs.ts`：`ThumbQualityOption` 的 `label` / `hint` → `labelKey: MessageKey` / `hintKey: MessageKey`；`THUMB_QUALITY_OPTIONS` 4 项（auto / low / mid / high）指向 `settings.appearance.thumb.<id>.{label,hint}`；**`THUMB_CACHE_LIMIT_OPTIONS` 的 `label`（含 `'不限'`）不动**（6-E 随存储位置页迁）；其余导出不动。
- `skins.test.ts` / `thumbs.test.ts` 各 +1 用例（英文用例名、无裸中文）：每项 key 在 zh / en 字典均非空且 zh ≠ en；既有用例 0 改动。

#### Scenario: 数据表 key 双语非空

- **WHEN** 对 `SKINS` 每项 `translate('zh-CN', skin.nameKey)` / `translate('en-US', skin.nameKey)` 与 `THUMB_QUALITY_OPTIONS` 每项 `labelKey` / `hintKey` 取双语值
- **THEN** 均为非空字符串且 zh ≠ en

### Requirement: 英文基线新增 `05-settings`（设置壳 + 外观页）

- `tests/visual/baseline-en/` 新增 `05-settings.png`；`manifest.json` scenes 变 **3 条**（`01-welcome`、`05-settings`、`08-onboarding-steps`，`locale: "en-US"`）。
- 英文 05 内容：弹层标题 `Settings`；左侧 6 tab 全英文（`Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About` + 英文 hint）；外观页全英文（`Adjust how Framepick looks and works.` / `Theme` / `Language`（`Follow system` / `中文` / `English`，激活 `English`）/ `Interface style`（`Default` / `Dark` / `Light` / `High contrast`、`Current: Default`）/ `Photo quality` / `Usage` / `Advanced settings`）；背景侧栏 / 顶栏仍中文（外壳 6-F 未迁）属预期混合态；`中文` 为 6-A 白名单语言自称。
- 英文比中文长 1.3–1.6 倍：允许卡片内换行，**不得横向溢出 / 裁切**；撑破时优先微调 en 译文措辞（zh 不动）。

#### Scenario: 3 场景英文基线通过

- **WHEN** `npm run update:screenshots:en` 并人工复核 `05-settings.png` 后 `npm run check:screenshots:en`
- **THEN** 01 / 05 / 08 三场景 0 差异；`npm run check:screenshots`（中文）20 场景 0 差异且 `tests/visual/baseline/*.png` 与 `baseline/manifest.json` 无 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（69 key → 124 key）

- 原：69 key（6-A 8 + 6-B 61）。
- 新：**124 key**（追加 6-C 55）；`zh-CN.ts` 76 → ≈124 非空 / `en-US.ts` 84 → ≈138 非空；`zh-CN.ts` 仍无 import、`as const` → `MessageKey`；`en-US.ts` 仍 `Record<MessageKey, string>`；`i18n.test.ts` key 数量断言 69 → 124。

### Requirement: `check:i18n` 基线下调（285 文件 / 4,653 行 → 281 文件 / 4,608 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 `SettingsDialog.tsx`（8→0）/ `settings/shared.tsx`（1→0）/ `settings/AppearancePanel.tsx`（13→0）/ `shared/skins.ts`（8→0）；`settings/copy.ts` 109 → 99（删 7 个 `APPEARANCE_*` 导出）；`shared/thumbs.ts` 6 → 1（剩 `THUMB_CACHE_LIMIT_OPTIONS` 的 `'不限'`）；预期 **281 文件 / 4,608 行**（以实际为准）。
- 新增测试用英文用例名 + `translate()` 断言，不给基线内文件增裸中文行；`i18n.test.ts` 改 1 行数字。

### Requirement: i18n 域硬约束（追加 6-C 条）

- **只迁设置壳 + 外观页 + 皮肤 / 清晰度数据表**：LLM / Agent / Semantic / Storage / About 五页、全部 hooks、`agentConnection.ts` / `metricsView.ts` / `lib/llmHint.ts`、`copy.ts` 其余组 0 diff；`SettingsDialogProps` / `SettingsTab` / tab 顺序与图标不变。
- **`copy.ts` 只删 7 个 `APPEARANCE_*` 导出**（其余组逐字不动，`settingsCopy.test.ts` 0 diff）；`AppearancePanel` 不再 import `./copy`。
- **数据表只改展示字段**：`skins.ts` `name/hint` → `nameKey/hintKey`、`thumbs.ts` `ThumbQualityOption.label/hint` → `labelKey/hintKey`；不动色值 / 尺寸 / 缓存参数；`THUMB_CACHE_LIMIT_OPTIONS` 不动。
- **设置壳稳定钩子**：tab 按钮 `data-settings-tab={id}`、关闭按钮 `id="settings-close"`（不改 `ui/IconButton.tsx`、不依赖中文 `aria-label` / tab 文本）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 字典 124 key（新增 55 与 §3.1 逐字一致、占位符一致、en 无 CJK 无撇号）；新增 key 都被非测试源码使用（I2 = 0）。
- [ ] `skins.ts` / `thumbs.ts` key 字段；`skins.test.ts` +1、`thumbs.test.ts` +1 通过；`i18n.test.ts` 124。
- [ ] `copy.ts` 仅删 7 个 `APPEARANCE_*`；其余组逐字不动；`settingsCopy.test.ts` 0 diff 全过。
- [ ] `check:i18n` 基线经 `--update` 只降（281 / 4,608 或更少）；`check:i18n` 与 `--self-test` 通过。
- [ ] `baseline-en/` 3 场景 + `05-settings.png` 人工复核（壳 + 外观 + 语言段全英文、无溢出）+ `check:screenshots:en` 3 场景 0 差异；`check:screenshots` 20 场景 0 差异且中文基线（PNG + manifest）0 diff。
- [ ] `typecheck` / `test`（97 文件 719）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上调）/ `check:i18n` / `build` 全绿。
