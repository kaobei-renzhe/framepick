# Delta 规格 · workspace-ux（localize-welcome-onboarding）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-B · i18n P1 首段）。欢迎页、首启三步引导、首启二选一、欢迎页自愈入口按钮的文案改由字典 `t()` 提供（**中文视觉一字不变**）；`formatRelative` 双语化；新增英文视觉基线 `tests/visual/baseline-en/`（`01-welcome`、`08-onboarding-steps`）。

---

## ADDED Requirements

### Requirement: 欢迎页与首启引导 i18n 化（批次 6-B）

- **`components/Welcome.tsx`**（**≤435 非空，快照只降不涨**）：`const { t, locale } = useI18n()`；全部界面文案改 `t('welcome.*')` / `t('app.name')`（见 `i18n` 域 §3.1 表）：
  - `backButton`：`t('welcome.backTo', { name: backLabel })` / `t('welcome.backCurrent')`；
  - 加载 `t('welcome.loading')`；空态 `<h1>{t('app.name')}</h1>` + 副题 `t('welcome.tagline')` + 按钮 `t('welcome.newLibrary')` / `t('welcome.openLibrary')` + 两行脚注 `t('welcome.footnote.line1')` / `line2`；
  - 列表页头 `t('app.name')` + `t('welcome.pickOrCreate')`；卡片：`initial(entry.name, t('welcome.avatarFallback'))`（`initial(name, fallback)`）、计数 `{t(n === 1 ? 'welcome.count_one' : 'welcome.count_other', { n })} · {formatRelative(entry.lastOpened, locale)}`、状态 `entry.driveMissing ? t('welcome.missing.driveOffline') : t('welcome.missing.gone')` / `t('welcome.indexMissing')`、`t('welcome.relocate')`、操作按钮 `title={t('welcome.actions')}`、菜单 `t('welcome.rename')` / `t('welcome.removeFromList')` / `t('welcome.deleteIndex')`、尾部小卡 `t('welcome.newLibrary')` / `t('welcome.openExistingShort')`；页脚 `t('welcome.footnote.inline')`；
  - `forget`：`window.api.confirm(t('welcome.deleteIndexConfirmTitle', { name }), t('welcome.deleteIndexConfirmBody'))` / `t('welcome.removeConfirmTitle', { name })` + `t('welcome.removeConfirmBody')`；`relocate` 兜底 `result.message ?? t('welcome.relocateFailed')`；
  - `notice` 块：`t('welcome.notice.title')` + `t('welcome.notice.body')`；`errorBlock` 仍 `explainError`（`errorHint` 未迁移）。
  - **DOM 结构 / 类名 / 交互逻辑 / 状态零变化**（只换文案来源）；中文视觉与原版逐像素一致。
- **`components/SelfHealEntry.tsx`**（50 → ≤60）：`useI18n()`；`t('welcome.heal.restoreBackup')` / `rebuildFromXmp` / `corruptTitle` / `corruptBody` / `repair`；`SelfHealDialog` 调用不变（对话框本体仍中文，留给后续）。
- **`features/onboarding/onboardingState.ts`**（45 → ≤52）：`ONBOARDING_STEPS` = `{ titleKey, hintKey }`（顺序 `build → import → rate` 不变；`as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`）；其余导出 / 存储键 `lunaris:onboarding:v1` 不变。
- **`features/onboarding/OnboardingSteps.tsx`**（67 → ≤75）：`useI18n()`；`key={step.titleKey}`、`{t(step.titleKey)}`、`{t(step.hintKey)}`；关闭按钮加 `data-onboarding-close`（纯测试钩子，无视觉变化）且 `title` / `aria-label` = `t('onboarding.dismiss')`；`data-onboarding` 根节点 / 类名 / `flex-wrap` 结构不变。
- **`components/FirstRunDialog.tsx`**（67 → ≤72）：`useI18n()`；`firstRun.title` / `body` / `manage.title` / `manage.body` / `pro.title` / `pro.body` / `hint`；`role="dialog"` / `aria-modal` / `useModalFocus` 结构不变。
- **`lib/format.ts`**（70 → ≤82）：`formatRelative(ms, locale = getLocale())` 词典化（`time.*` + `_one/_other`；阈值不变）；`COLOR_OPTIONS` 等其余导出不动。
- 未迁移（0 diff）：`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `TitleBar.tsx` / `Toolbar.tsx` / `Sidebar.tsx` / `LibrarySwitcher.tsx`（其 `formatRelative` 调用沿用默认 locale，文件不改）/ `SelfHealDialog.tsx` / `selfheal/RebuildSection.tsx` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts`。

#### Scenario: 切换语言后欢迎页与首启引导

- **WHEN** 中文默认态（`language: 'system'` 且系统中文）打开欢迎页
- **THEN** 页面文字、按钮、脚注、首启引导三步与切换前逐字一致（`01-welcome` / `08-onboarding-steps` 中文基线 0 差异）
- **WHEN** 设置为 `English` 后回到欢迎页（空态）
- **THEN** 显示 `Framepick` / `Local-first photo library — photos, cameras and words, all in one place` / `New library` / `Open existing library` / 两行英文脚注；清 `lunaris:onboarding:v1` 后首启引导条三步为英文（`Create library` / `Drop in photos` / `Rate a photo` + 英文 hint），关闭按钮 `aria-label="Dismiss guide"` 且带 `data-onboarding-close`；顶栏 / 菜单仍中文（预期，6-D）
- **WHEN** 删去 `config.json` 的 `useCase` 后进入图库（English）
- **THEN** 首启二选一弹窗 7 条文案为英文（`What will you mainly use Framepick for?` / `Organize my photos and references` / `Shoot for clients and deliver to them` / `You can change this later in Settings → Appearance → Usage` 等）
- **WHEN** 欢迎页列表态（多个图库，English）
- **THEN** 计数 `{n} photo` / `{n} photos` 按单复数、相对时间英文（`Just now` / `5 minutes ago` / `Never opened`）；索引异常卡片按钮英文

### Requirement: 英文视觉基线起步（`tests/visual/baseline-en/`）

- 脚本：`scripts/check-screenshots.mjs` 支持 `--locale zh|en`（默认 `zh`）：
  - `BASELINE_DIR = tests/visual/{baseline | baseline-en}`、`DIFF_DIR = .cache/{screenshot-diff | screenshot-diff-en}`、`LOCALE_ID = zh-CN | en-US`；
  - `SCENES` 中仅 `01-welcome`、`08-onboarding-steps` 标 `en: true`；en 模式下只截图 / 只比对 `en: true` 场景（`shouldCapture(id)` 取代 20 处 `if (!onlyScene || onlyScene === '<id>')`）；`--scene <非 en 场景> --locale en` 早退报错；
  - 启动前写 `userData/config.json` = `{ "language": "zh-CN" | "en-US" }`（不依赖系统语言）；欢迎页等待文本取字典 `welcome.newLibrary`（动态 import `zh-CN.ts` / `en-US.ts`）；08 关闭按钮选 `[data-onboarding] [data-onboarding-close]`；
  - manifest 顶层 `locale`：中文 `tests/visual/baseline/manifest.json` 仅加 `"locale": "zh-CN"`（20 场景不变）；英文 `tests/visual/baseline-en/manifest.json` = `{ version, locale: "en-US", viewport, theme, skin: "classic", scenes: [01-welcome, 08-onboarding-steps] }`；
  - `package.json`：`check:screenshots:en`（`--check --locale en`）/ `update:screenshots:en`（`--update --locale en`）。
- 英文场景（2）：`01-welcome`（欢迎页主体英文；顶栏 / 菜单仍中文属预期）、`08-onboarding-steps`（欢迎页主体 + 英文三步引导条；`flex-wrap` 允许换行、不得横向溢出 / 裁切）。
- 中文基线：`tests/visual/baseline/*.png` **20 张 0 diff**（不重录）；`check:screenshots` 20 场景 0 差异（`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）。

#### Scenario: 双套基线通过

- **WHEN** `npm run update:screenshots:en` 并人工复核两张英文基线后，依次 `npm run check:screenshots:en` 与 `npm run check:screenshots`
- **THEN** 英文 2 场景 0 差异；中文 20 场景 0 差异（`13` 既有日期差异）；`tests/visual/baseline/*.png` 无 diff

### Requirement: 硬约束补充（新增 29）

29. i18n 迁移 UI 约束（批次 6-B · 欢迎页与首启引导）：只换文案来源不改 DOM 结构 / 类名 / 交互（中文 20 场景 0 差异是硬证据）；`Welcome.tsx` **≤435 非空（快照只降不涨）**；新 tsx / 改动的 ts 文案全部走 `t()`（无裸中文；`onboardingState.ts` 只存 key）；`ONBOARDING_STEPS` 改 `titleKey / hintKey`（顺序 / 步数不变）；`OnboardingSteps` 关闭按钮加 `data-onboarding-close`（纯测试钩子）；`Welcome` 的 `initial(name, fallback)`、计数 `_one/_other` 字面量选择、`formatRelative(ms, locale)`（默认 `getLocale()`）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / 其它 `copy.ts` 0 diff；英文基线只含 `en: true` 场景（`tests/visual/baseline-en/`：01 / 08 + manifest `locale`）；中文基线 PNG 0 diff、`baseline/manifest.json` 仅 +`locale` 一行；`check:i18n` 基线只降（285 文件 / 4,653 行或更少）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（补充英文基线）

- 中文基线：`tests/visual/baseline/` 20 场景不变；`manifest.json` 顶层增 `"locale": "zh-CN"`（仅此 1 行）；`SCENES` 的 `01-welcome` / `08-onboarding-steps` 增 `en: true`（不改变中文 manifest 的字段）。
- 新增英文基线：`tests/visual/baseline-en/`（`01-welcome.png`、`08-onboarding-steps.png`、`manifest.json` 带 `locale: "en-US"`）；命令行 `--locale en`；npm `check:screenshots:en` / `update:screenshots:en`；英文运行仍走完整流程，但只截图 / 比对 `en: true` 场景（其余阶段依赖未迁移中文文案，保持中文）。
- 确定性措施追加：启动前 `userData/config.json` 写 `{ "language": … }`（不依赖系统语言）；欢迎页等待文本与引导关闭按钮从字典 / `data-onboarding-close` 取值（跨语言稳定）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `Welcome.tsx`（≤435）/ `SelfHealEntry.tsx` / `OnboardingSteps.tsx` / `onboardingState.ts` / `FirstRunDialog.tsx` 全部文案走 `t()`（0 裸中文）；结构 / 类名 / 交互不变；`data-onboarding-close` 已加。
- [ ] `format.ts` `formatRelative(ms, locale = getLocale())` 词典化，zh 输出不变、en 单复数正确。
- [ ] 英文基线：`baseline-en/` 2 场景 + manifest（`locale: en-US`）生成并经人工复核（无溢出 / 裁切）；`check:screenshots:en` 2 场景 0 差异。
- [ ] 中文基线：`check:screenshots` 20 场景 0 差异；`tests/visual/baseline/*.png` 0 diff；`manifest.json` 仅 +`"locale": "zh-CN"`。
- [ ] `typecheck` / `test` / 守卫 / `check:i18n` / `build` 全绿。
