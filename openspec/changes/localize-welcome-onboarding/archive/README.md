# 归档说明 · localize-welcome-onboarding（批次 6-B：i18n P1 首段——欢迎页 + 首启引导 + 首启二选一 + 自愈入口按钮 + 相对时间 + `--locale en` 英文截图基线起步）

**归档日期**：2027-01-02
**施工方**：Trae（commit `8d20c40 feat(i18n): 批次 6-B 落地欢迎页与首启引导 i18n 迁移 + --locale en 英文截图基线起步`，18 文件 +383/−121；测试 **97 文件 / 717 用例**，+5 用例）
**提案方 / 验收方**：WorkBuddy（四件套 `67f50ee`；验收含全套命令复跑、字典逐字核对、源码 diff 审阅、守卫与 `--self-test` 复核、中文 20 场景 0 差异、英文 2 场景 0 差异、两张英文基线人工复核、行数与边界核对）
**结果**：**12/12 条验收通过** → 本 change 归档；3 份 delta 已合入 `i18n` / `workspace-ux` / `platform-packaging`；快照 29 条无变化（`Welcome.tsx` **435 持平**）；字典 8 → **69 key**；`check:i18n` 基线 **290 文件 / 4,706 行 → 285 文件 / 4,653 行**；中文基线 20 张 PNG **0 diff**；新增英文基线 `tests/visual/baseline-en/`（2 场景）。
**性质**：第一个真正的文案迁移 change——把用户第一眼看到的**欢迎页**（空态 / 列表态 / 卡片计数与状态 / 菜单 / 确认框 / notice 块 / 脚注）、**首启三步引导**、**首启二选一**、**欢迎页自愈入口按钮**、`formatRelative` 全部改由类型化字典 `t()` 提供；**zh 值与迁移前字面量逐字一致 → 中文视觉一字不变**；首次落地 `_one` / `_other` 复数对；建立 `--locale zh|en` 双语截图机制与英文基线目录。**零新依赖、不改 schema（仍 12）、`App.tsx` / `SettingsDialog.tsx` / 外壳与设置 6 页 / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` 0 diff、`package-lock.json` 无 diff、`build.yml` / `build-mac.yml` 未改。**
**批次 6 拆法（现行 7 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ **6-B `localize-welcome-onboarding` ✅（本篇）** → 6-C `localize-settings`（设置壳 + 6 页）→ 6-D `localize-shell-chrome`（主进程菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 快捷键帮助 / 关于 / 系统对话框 / `errorHint` key 化）→ 6-E `localize-main-flows`（主链路 + 20 场景中英双套）→ 6-F `localize-content-data`（P3）→ 6-G `i18n-acceptance`（P4）。**批次 6 全部完成（6-G）前不发版。**

---

## 交付物（commit `8d20c40`）

| 类型 | 文件 / 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（13 → **76** 非空） | 新增 61 key（总 **69**）：`app.name`（`拾帧`）、`welcome.*`（29：backTo / backCurrent / loading / tagline / newLibrary / openLibrary / openExistingShort / footnote.line1 / line2 / inline / pickOrCreate / count_one / count_other / missing.driveOffline / missing.gone / indexMissing / relocate / relocateFailed / actions / rename / removeFromList / deleteIndex / deleteIndexConfirmTitle / deleteIndexConfirmBody / removeConfirmTitle / removeConfirmBody / notice.title / notice.body / avatarFallback）、`welcome.heal.*`（5）、`onboarding.step.{build,import,rate}.{title,hint}` + `onboarding.dismiss`（7）、`firstRun.*`（7）、`time.*`（12，含 5 组 `_one` / `_other`）；**zh 值与旧字面量逐字一致**（`…`、`–`（`1–5`）、`「」`、`·`、两行脚注无句号 vs 行内脚注有句号、`——`）；既有 8 个 `settings.language.*` 不动；仍无任何 import、`as const` → `MessageKey` |
| `src/shared/i18n/en-US.ts`（13 → **84** 非空） | 同步 61 key 英文译文（`Framepick` / `New library` / `Open existing library` / `Delete the index data for "{name}"?` / `{n} photo(s)` / `{n} minute(s) ago` 等）；`Record<MessageKey, string>` 编译期对齐；en 无 CJK；占位符 `{name}` / `{n}` 与 zh 同集合 |
| `src/renderer/src/components/Welcome.tsx`（**435 持平**，快照 ≤435） | `const { t, locale } = useI18n()`；`initial(name, fallback)` 调用 `initial(entry.name, t('welcome.avatarFallback'))`；计数 `{t(entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other', { n: entry.itemCount })} · {formatRelative(entry.lastOpened, locale)}`；`forget` 两处 `window.api.confirm(...)` 标题 + 正文走 `t(..., { name: entry.name })`；`relocate` 兜底 `t('welcome.relocateFailed')`；`backButton` / loading / 空态（h1 `t('app.name')` + tagline + 两按钮 + 两行脚注）/ 列表页头 + pickOrCreate / 卡片状态 / 重新定位 / 菜单 `title` + 三项 / 尾部小卡按钮 / notice 块（title + body）/ 行内脚注全部替换；DOM 结构 / 类名 / 交互不变 |
| `src/renderer/src/components/SelfHealEntry.tsx`（50 → **50** 非空） | `useI18n()`；5 条文案改 `t('welcome.heal.restoreBackup' / 'rebuildFromXmp' / 'corruptTitle' / 'corruptBody' / 'repair')`；`SelfHealDialog` 调用与 props 不变（对话框本体仍中文） |
| `src/renderer/src/features/onboarding/onboardingState.ts`（45 → **46** 非空） | `import type { MessageKey } from '@shared/i18n'`；`ONBOARDING_STEPS` 改 `{ titleKey, hintKey }`（`as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`，顺序 `build → import → rate` 不变）；状态机 / `lunaris:onboarding:v1` 键不变 |
| `src/renderer/src/features/onboarding/OnboardingSteps.tsx`（67 → **70** 非空） | `useI18n()`；`key={step.titleKey}`、`{t(step.titleKey)}`、`{t(step.hintKey)}`；关闭按钮加 **`data-onboarding-close`**（纯测试钩子，无视觉变化），`title` / `aria-label` = `t('onboarding.dismiss')`；`data-onboarding` 根节点 / 类名 / `flex-wrap` 不变 |
| `src/renderer/src/components/FirstRunDialog.tsx`（67 → **67** 非空） | `useI18n()`；`firstRun.title / body / manage.title / manage.body / pro.title / pro.body / hint` 7 处替换；`role="dialog"` / `aria-modal` / `useModalFocus` 不变 |
| `src/renderer/src/lib/format.ts`（70 → **82** 非空） | `import { getLocale } from './i18n'` + `import { translate, type Locale, type MessageKey } from '@shared/i18n'`；`agoKey(unit, n)` 返回 `time.*Ago_one|_other` **字面量 key**（三元 + `switch`，不拼接字符串）；`formatRelative(ms, locale: Locale = getLocale())`：`!ms` → `time.neverOpened`、`< 60_000` → `time.justNow`、分钟 `< 60` / 小时 `< 24` / 天 `< 30` / 月 `< 12` / 年（阈值与旧实现一致）；`COLOR_OPTIONS` 色名与 `formatBytes` / `formatDate` / `thumbUrl` / `photoUrl` / `folderName` / `samePath` 不动 |
| `src/renderer/src/lib/format.test.ts`（75 → **94** 非空） | **+4** 用例（英文用例名、无裸中文）：`formatRelative(0, 'en-US') === 'Never opened'`；`'Just now'`；单复数（`1 minute ago` / `5 minutes ago` / `3 hours ago` / `1 day ago`）；月·年档（`2 months ago` / `1 year ago` 等）；既有中文用例 0 改动 |
| `src/renderer/src/features/onboarding/onboardingState.test.ts`（76 → **101** 非空） | **+1** 用例：`ONBOARDING_STEPS` 3 步的 `titleKey` / `hintKey` 在 zh / en 字典均有非空值且 zh ≠ en（`translate('zh-CN', key)` / `translate('en-US', key)`），顺序与 3 步一致；英文用例名、无裸中文 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数量断言更新为 **69**（其余 14 用例不变） |
| `scripts/check-screenshots.mjs`（1578 → **1667** 行 / 1616 非空） | `--locale zh|en`（默认 `zh`；非法值报错退出；解析先于目录常量）；`BASELINE_DIR = tests/visual/baseline[-en]`、`DIFF_DIR = .cache/screenshot-diff[-en]`、`LOCALE_ID = zh-CN | en-US`；`SCENES` 的 `01-welcome` / `08-onboarding-steps` 标 `en: true` + `EN_SCENE_IDS` + `shouldCapture(id)`（`--scene` 非 en 场景 + `--locale en` 早退报错）；spawn 前写 `userData/config.json { language: LOCALE_ID }`；欢迎页等待文本动态 `import` 字典取 `DICT['welcome.newLibrary']`；08 关闭按钮选择器改 `[data-onboarding] [data-onboarding-close]`；manifest 顶层加 `locale`（en 写 `baseline-en/manifest.json`，scenes 只收 `en: true`） |
| `package.json`（147 → **149**，仅 scripts） | 增 `check:screenshots:en`（`--check --locale en`）与 `update:screenshots:en`（`--update --locale en`）；依赖 0 改动 |
| `tests/visual/baseline/manifest.json` | 顶层仅 +`"locale": "zh-CN"`（1 行）；`tests/visual/baseline/*.png` 20 张 **0 diff** |
| **新增** `tests/visual/baseline-en/` | `01-welcome.png`（37,001 B）、`08-onboarding-steps.png`（48,363 B）、`manifest.json`（`locale: "en-US"`、2 场景、`state` 字段同 zh 基线）；由 `npm run update:screenshots:en` 生成 |
| `scripts/i18n-baseline.json` | `--update` 下调：移出 `Welcome.tsx`（29）/ `SelfHealEntry.tsx`（5）/ `OnboardingSteps.tsx`（2）/ `onboardingState.ts`（3）/ `FirstRunDialog.tsx`（7），`lib/format.ts` 18 → 11（保留 `COLOR_OPTIONS` 色名）→ **285 文件 / 4,653 行**（只降） |

**行数核对**：`Welcome.tsx` **435（快照持平，≤435）** / `SelfHealEntry.tsx` 50（≤60）/ `OnboardingSteps.tsx` 70（≤75）/ `onboardingState.ts` 46（≤52）/ `FirstRunDialog.tsx` 67（≤72）/ `lib/format.ts` 82（≤82）/ `zh-CN.ts` 76 / `en-US.ts` 84 / `format.test.ts` 94 / `onboardingState.test.ts` 101 / `i18n.test.ts` 115（新测试均 ≤350）；快照 29 条无上调；边界 0 diff：`App.tsx` 2431 / `SettingsDialog.tsx` 173 / `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `selfheal/RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts`；`package-lock.json` 无 diff；`CURRENT_SCHEMA = 12`（`src/main/db.ts` 未改）；`productName` / appId / `lunaris:*` 未动。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 字典 | ✅ 审阅 `zh-CN.ts`（76 非空，69 key = 8 + 61，zh 值与 proposal §3.1 表逐字一致、无 import、`as const`）与 `en-US.ts`（84 非空，69 key、`Record<MessageKey, string>`、en 无 CJK、`welcome.avatarFallback` = `L`、占位符 `{name}` / `{n}` 同集合）；复数对 `welcome.count_one/other` + 5 组 `time.*Ago_one/other` 齐备；`i18n.test.ts` 69 key 用例全过（`npm test` 中 14 用例） |
| 2 | 欢迎页迁移 | ✅ 审阅 `Welcome.tsx` diff（+72/−? 行；**435 非空持平**）：`useI18n()` 取 `{ t, locale }`；`initial(name, fallback)` + `t('welcome.avatarFallback')`；计数 `welcome.count_one/other` 字面量三元 + `formatRelative(entry.lastOpened, locale)`；`forget` 两处 confirm 标题 / 正文；`relocate` 兜底；`backButton` / loading / 空态 / 列表页 / 卡片状态 / 菜单 / 尾部小卡 / notice 块 / 行内脚注全部走 `t()`；DOM 结构与类名不变 |
| 3 | 首启三步引导迁移 | ✅ `onboardingState.ts` 审阅：`ONBOARDING_STEPS` 改 `{ titleKey, hintKey }`（`satisfies` 约束、顺序不变、存储键与状态机不动）；`OnboardingSteps.tsx` 审阅：`key={step.titleKey}`、`t(titleKey/hintKey)`、关闭按钮 `data-onboarding-close` + `title` / `aria-label` = `t('onboarding.dismiss')`；`onboardingState.test.ts` +1 用例通过 |
| 4 | 首启二选一与自愈入口 | ✅ `FirstRunDialog.tsx` 7 处 `t('firstRun.*')`、`SelfHealEntry.tsx` 5 处 `t('welcome.heal.*')` 审阅通过；两文件结构与无障碍属性不变；`SelfHealDialog.tsx` / `RebuildSection.tsx` 0 diff |
| 5 | `formatRelative` 词典化 | ✅ `format.ts` 审阅：`agoKey` 返回字面量 key（switch + 三元，无字符串拼接）；`formatRelative(ms, locale = getLocale())` 阈值 60_000 / 60 / 24 / 30 / 12 与旧实现一致；`COLOR_OPTIONS` 等其余导出未动；既有中文用例全过（默认 locale = zh-CN）+ 英文新增 4 用例通过 |
| 6 | 测试 | ✅ `npm test` **97 文件 / 717 用例**全过（基线 712，+5：`format.test.ts` +4、`onboardingState.test.ts` +1）；新增用例均英文用例名 / 英文断言、无裸中文行（`check:i18n` 基线未新增条目） |
| 7 | `--locale en` 机制 | ✅ `check-screenshots.mjs`（1667 行）审阅：`--locale zh|en` 解析在目录常量前、非法值退出；`BASELINE_DIR` / `DIFF_DIR` / `LOCALE_ID` 切换；`en: true` + `EN_SCENE_IDS` + `shouldCapture`；非 en `--scene` 早退；`userData/config.json { language }` 种子；`DICT['welcome.newLibrary']` 动态 import；`[data-onboarding] [data-onboarding-close]`；manifest 顶层 `locale`；`package.json` 仅 +2 scripts（依赖 0 diff） |
| 8 | 英文基线 | ✅ `tests/visual/baseline-en/` 含 `01-welcome.png`、`08-onboarding-steps.png`、`manifest.json`（`locale: "en-US"`，2 场景）；`npm run check:screenshots:en` **2 场景 0 差异**；人工复核：`01-welcome.png` 显示 `Framepick` / `Local-first photo library — photos, cameras and words, all in one place` / `New library` / `Open existing library` / 两行英文脚注，无横向溢出；`08-onboarding-steps.png` 引导条三步英文 `Create library · Create or open a library → Drop in photos · Drag folders or photos into the window → Rate a photo · Select a photo and press 1–5, or click a star` 完整显示、无溢出；顶栏 / 菜单仍中文（预期，6-D 迁移） |
| 9 | 中文基线不回归 | ✅ `npm run check:screenshots` **20 场景 0 差异**（`13-pick-export-pdf` 461 px / 0.0339% 属既有日期差异）；`tests/visual/baseline/*.png` **0 diff**；`baseline/manifest.json` 仅顶层 +`"locale": "zh-CN"` |
| 10 | 守卫与行数 | ✅ `npm run check:i18n` ✓（I1 **69/69** key、I2 **0** 未使用、I3 **285 文件 / 4,653 行**未超）；`--self-test` 19 PASS；`git diff scripts/i18n-baseline.json` 只降（删 5 文件、format 18→11）；`check:architecture` ✓（**305** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词；`Welcome.tsx` 435 持平）；`typecheck` ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`build` ✓ |
| 11 | 边界 | ✅ 18 个改动文件全部在允许清单内；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` / `package-lock.json` / `build.yml` / `build-mac.yml` / `README` 0 diff；零新依赖；`CURRENT_SCHEMA = 12`；不生成其余 18 场景英文基线 |
| 12 | 真机走查与交付 | ✅ commit `8d20c40`（含「批次 6-B」）；走查方式：`npm run update:screenshots:en` 以 `userData/config.json { language: 'en-US' }` 真实启动应用并截图（`01-welcome` / `08-onboarding-steps` 英文渲染 + 人工复核），等同英文态欢迎页与首启引导的真机验证；中文 20 场景 0 差异证明中文默认态一字未变；即时切换链路沿用 6-A 已验证的 `LanguageSection → saveLanguage → applyLanguageState → setLocale → useI18n`（`useI18n` 订阅 `subscribeLocale`，Welcome / OnboardingSteps / FirstRunDialog / SelfHealEntry 均订阅），本次未重复交互式切换走查；`FirstRunDialog` 英文未进截图场景，由源码审阅 + `onboardingState.test.ts`（zh/en 非空且不同）+ `en-US.ts` 译文核对覆盖；未建 tag / 未 push / 未归档（本文件与 3 域合入由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **中文 0 差异的根因**：zh 字典值逐字复制旧字面量，迁移只换文案来源（`t()`），DOM / 类名 / 布局 / 状态机零改动 → 20 场景 PNG 0 diff 是「中文一字不改」的逐像素证据。
- **`Welcome.tsx` 435 持平**：替换文案来源后行数未涨（diff 净变化恰为 0 非空行），快照未动；`OnboardingSteps.tsx` 67 → 70（+3：`useI18n` import、`t` 取值、关闭按钮属性拆行）；`onboardingState.ts` 45 → 46；`format.ts` 70 → 82（+12：`agoKey` + import）。
- **`data-onboarding-close` 纯测试钩子**：无视觉变化；让 08 场景在 zh / en 下都能稳定定位引导关闭按钮（不再依赖中文 `aria-label`）。
- **英文基线是「混合态」**：01 / 08 两张图顶栏与菜单仍中文（6-D 才迁外壳）→ 6-D 翻译顶栏 / 菜单后需重录这两张英文基线（预期内的重录，不是回归）。
- **`--locale en` 仍跑完整 20 场景流程**（仅截图 / 比对 `en: true` 场景）：其余阶段依赖未迁移区域的中文等待文本（`图库还是空的`、`上次运行异常退出`、设置菜单等），英文模式下仍是中文，故不必改；后续迁移到哪个场景，就把该场景加进 `en: true` 并在 `update:screenshots:en` 补录。
- **`i18n-baseline.json` 只降 6 处**：5 个文件清零移出 + `format.ts` 18 → 11；`i18n.test.ts`（原基线内文件）改 1 行数字未增加中文行，`--update` 后计数不变。
- **`FirstRunDialog` 英文未直接截图**：该弹窗由 `useCase` 缺省触发，截图脚本未覆盖；本批以单测 + 字典核对 + 源码审阅覆盖，6-E 主链路迁移时再纳入真实走查。
- **`check:screenshots.mjs` 1578 → 1667 行（+89 净增）**：少于提案预留的 `+~130`；脚本非源码、无行数 ratchet。
- **未做（按计划）**：不迁移外壳 / 设置 / 主链路 / 内容数据；不改 `App.tsx` / `SettingsDialog.tsx`；不动 `formatBytes` / `formatDate`；不引依赖；不改 README（6-G 统一）；不重录任何中文 PNG。

---

## 对后续批次的意义

- **批次 6 进度**：6-A ✅ → **6-B ✅（欢迎页 + 首启三件套 + `--locale en` 英文基线起步）** → 6-C `localize-settings`（设置壳 + 6 页：`SettingsDialog` 壳文案 / 6 tab label 与 hint / `settings/copy.ts` / `AppearancePanel` / `LlmPanel` 系 / `AgentPanel` 系 / `SemanticPanel` 系 / `StoragePanel` 系 / `AboutPanel` 系 / hooks 内文案 / `formatBytes` 与 `formatDate` 按界面迁 `Intl`）。
- 当前基线：测试 **97 文件 / 717 用例**；`check:i18n` **285 文件 / 4,653 行**、字典 **69 key**；中文截图 **20 场景** + 英文基线 **2 场景**；`CURRENT_SCHEMA = 12`；能力域 19 个；快照 29 条。
- 后续迁移 change 可直接复用：① 字典成对加 key（zh 值先与现有字面量逐字对齐 → 该界面中文基线 0 差异）；② 组件 `const { t } = useI18n()`；③ 新场景加 `en: true` 并 `npm run update:screenshots:en` 补录英文基线（人工复核）→ `npm run check:screenshots:en` 与 `npm run check:screenshots` 双双 0 差异；④ 末尾 `node scripts/check-i18n.mjs --update` 下调基线（只降不涨）。
