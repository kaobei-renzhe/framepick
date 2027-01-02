# Delta 规格 · i18n（localize-welcome-onboarding）

> 变更类型：MODIFIED + ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-B · i18n P1 首段）。字典 8 key → **69 key**（新增 61：`app.name` / `welcome.*` / `welcome.heal.*` / `onboarding.*` / `firstRun.*` / `time.*`）；**zh 值与旧字面量逐字一致**；首次落地 `_one` / `_other` 复数对与 `formatRelative` 词典化；`check:i18n` 基线下调（290 文件 / 4,706 行 → 285 / 4,653）；引入 `--locale en` 英文截图基线约定。

---

## ADDED Requirements

### Requirement: 字典第二批 key（欢迎页 / 首启引导 / 首启二选一 / 相对时间）

- `zh-CN.ts` / `en-US.ts` 新增 **61** 个 key（总 69），全文以 proposal §3.1 表为准（`app.name` 1、`welcome.*` 29、`welcome.heal.*` 5、`onboarding.step.*` + `onboarding.dismiss` 7、`firstRun.*` 7、`time.*` 12）。
- 硬性口径：**zh 值必须与迁移前源码字面量逐字一致**（含 `…`、`–`（`1–5` en dash）、`「」`、`·`、`——`；`welcome.footnote.line1` / `line2` 无句号、`welcome.footnote.inline` 有句号）；占位符 `{name}` / `{n}` zh / en 同集合；en 无 CJK（`welcome.avatarFallback` en = `L`；`onboarding` 提示中的 `1–5` 同样为 en dash）；既有 8 个 `settings.language.*` 不动。
- `app.name`：zh `拾帧` / en `Framepick`（英文界面品牌词，`productName` 不改）。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'welcome.newLibrary')` / `translate('en-US', 'welcome.newLibrary')`
- **THEN** `新建图库` / `New library`
- **WHEN** `translate('en-US', 'welcome.deleteIndexConfirmTitle', { name: 'Trip' })`
- **THEN** `Delete the index data for "Trip"?`

### Requirement: 复数成对 key 首次落地（`_one` / `_other`）

- 约定（6-A 已立）：可数名词用成对 key `..._one` / `..._other`，调用方按 `n === 1` 选择并传 `{ n }`；**key 以字符串字面量写在调用处**（三元 / `switch` 返回字面量 / 映射表），不得拼接（否则 I2 未使用 key 报错）。
- 本批复数对：`welcome.count_one` / `welcome.count_other`（zh 均 `{n} 张`；en `{n} photo` / `{n} photos`）；`time.{minutes,hours,days,months,years}Ago_one` / `_other`（zh 均 `{n} …前`；en 单数无 s / 复数加 s）。
- 调用方：`Welcome.tsx` 卡片计数 `entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other'`；`lib/format.ts` 的 `agoKey(unit, n)` 返回字面量 key。

#### Scenario: 单复数

- **WHEN** `formatRelative(Date.now() - 60_000, 'en-US')` / `formatRelative(Date.now() - 5 * 60_000, 'en-US')`
- **THEN** `1 minute ago` / `5 minutes ago`
- **WHEN** `formatRelative(Date.now() - 4 * 86400_000, 'zh-CN')`
- **THEN** `4 天前`

### Requirement: `formatRelative` 词典化（`src/renderer/src/lib/format.ts`）

- 签名：`formatRelative(ms: number, locale: Locale = getLocale()): string`（默认取 `renderer lib/i18n` 的当前 locale；`Welcome` 显式传 `locale`，`LibrarySwitcher` 沿用默认值不改文件）。
- 实现：`!ms` → `time.neverOpened`；`< 60_000` → `time.justNow`；分钟 `< 60` / 小时 `< 24` / 天 `< 30` / 月 `< 12` / 年，阈值与旧实现一致；`agoKey(unit, n)` 返回 `time.*Ago_one|_other` 字面量；`translate(locale, key, { n })`。
- `format.ts` 的 `COLOR_OPTIONS` 色名（仍中文）与 `formatBytes` / `formatDate` / `thumbUrl` / `photoUrl` / `folderName` / `samePath` 不动。
- zh 输出与旧实现逐字一致（`format.test.ts` 既有中文用例不改且全过）；新增 en 用例（`Never opened` / `Just now` / `1 minute ago` / `5 minutes ago` / `3 hours ago` / `1 day ago` / 月·年档单复数）。

#### Scenario: 默认 locale 与显式 locale

- **WHEN** 未调 `setLocale`（默认 `zh-CN`）时 `formatRelative(0)`
- **THEN** `从未打开`
- **WHEN** `formatRelative(0, 'en-US')`
- **THEN** `Never opened`

### Requirement: 英文截图基线的语言口径（`tests/visual/baseline-en/`）

- 英文基线目录 `tests/visual/baseline-en/` 与中文基线 `tests/visual/baseline/` 平级；`manifest.json` 顶层带 `"locale": "en-US"`（中文基线 manifest 同步加 `"locale": "zh-CN"`）；英文 `scenes` 只收录**已迁移且标 `en: true`** 的场景（本批：`01-welcome`、`08-onboarding-steps`），未迁移场景不生成英文图。
- 截图脚本 `--locale en` 时：启动前写 `userData/config.json` `{ "language": "en-US" }`（不依赖系统语言；`--locale zh` 写 `zh-CN`）；脚本内跨语言定位文本从字典动态读取（如 `welcome.newLibrary`），不重复维护字面量；`data-onboarding-close` 作为引导关闭按钮的稳定钩子。
- 英文原文比中文长 1.3–1.6 倍：允许换行（`01-welcome` 副题 / 脚注可两行；`08` 引导条 `flex-wrap`），**不得横向溢出 / 裁切**；撑破时优先微调 en 译文措辞，zh 不动。顶栏 / 菜单在 6-B 仍为中文（属 6-D 外壳），英文基线含未迁移顶栏属预期，6-D 翻译后重录。

#### Scenario: 2 个英文场景通过

- **WHEN** `npm run update:screenshots:en` 后人工复核两张英文基线，再 `npm run check:screenshots:en`
- **THEN** `01-welcome` / `08-onboarding-steps` 0 差异；`npm run check:screenshots`（中文）20 场景 0 差异且 `tests/visual/baseline/*.png` 无 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（P0 初始 8 key → 现状 69 key）

- 原：P0 初始字典恰 8 个 `settings.language.*` key（全部被 `LanguageSection` 使用）。
- 新：6-B 后共 **69 key**（8 + 61，§3.1 表）；`zh-CN.ts` / `en-US.ts` 仍保持 `as const` → `MessageKey` / `Record<MessageKey, string>` 不变；`zh-CN.ts` 仍无任何 import；en 白名单仍只有 `settings.language.zh.label`（本批新增 key 的 en 值均不含 CJK）。

### Requirement: `check:i18n` 基线下调（290 文件 / 4,706 行 → 285 文件 / 4,653 行）

- 6-B 迁移后 `node scripts/check-i18n.mjs --update` 下调：`Welcome.tsx`（29→0，移出基线）、`SelfHealEntry.tsx`（5→0）、`OnboardingSteps.tsx`（2→0）、`onboardingState.ts`（3→0）、`FirstRunDialog.tsx`（7→0）、`lib/format.ts`（18→11，保留 `COLOR_OPTIONS` 色名）；预期 **285 文件 / 4,653 行**（以实际为准）。
- `git diff scripts/i18n-baseline.json` 只许出现删除条目或数字变小；`format.test.ts` / `onboardingState.test.ts` 新增用例不得增加裸中文行（英文用例名 / `translate()` 断言）。
- `npm run check:i18n`（I1 69/69、I2 0、I3 未超）+ `--self-test` 通过。

### Requirement: i18n 域硬约束（追加 6-B 条）

- **zh 一字不改**：字典 zh 值 = 迁移前字面量（中文 20 场景 0 差异是硬证据）；迁移只换「文案来源」，不改 DOM 结构 / 类名 / 布局 / 状态机语义。
- **不越界迁移**：本批只迁「欢迎页 + 自愈入口按钮 + 首启三步 + 首启二选一 + `formatRelative`」；`App.tsx` / `SettingsDialog.tsx` / `SelfHealDialog.tsx` / `RebuildSection.tsx` / `errorHint.ts` / 外壳（TitleBar/Toolbar/Sidebar/菜单）0 diff。
- **英文基线范围**：只生成已迁移场景（`en: true`）的英文图；不预生成未迁移场景。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 字典 69 key（zh / en 逐字一致、占位符一致、en 无 CJK）；新增 61 key 都被非测试源码使用（I2 = 0）。
- [ ] `formatRelative` 词典化（`agoKey` 字面量 key + 默认 `getLocale()`）；zh 输出不变；en 单复数测试 +4 全过。
- [ ] `ONBOARDING_STEPS` 改 key（类型 `MessageKey`、顺序不变）；`OnboardingSteps.test` 新增 1 条（zh / en 非空且不同）全过。
- [ ] `check:i18n` 基线经 `--update` 只降（285 / 4,653 或更少）；`check:i18n` 与 `--self-test` 通过。
- [ ] `tests/visual/baseline-en/` 2 场景 + manifest（`locale: en-US`）+ npm scripts；`check:screenshots:en` 2 场景 0 差异；`check:screenshots` 20 场景 0 差异且中文基线 PNG 0 diff；`tests/visual/baseline/manifest.json` 仅 +`"locale": "zh-CN"`。
- [ ] `typecheck` / `test`（97 文件 ≥717）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（`Welcome.tsx` ≤435、快照不上调）/ `check:i18n` / `build` 全绿。
