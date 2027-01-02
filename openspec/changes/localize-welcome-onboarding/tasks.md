# 施工单 · localize-welcome-onboarding（批次 6-B · i18n P1 首段：欢迎页 + 首启引导 + 首启二选一 + 自愈入口按钮 + 相对时间 + `--locale en` 英文截图基线起步）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 3 份 delta（`i18n` / `workspace-ux` / `platform-packaging`）；写入前先读现状：`src/renderer/src/components/{Welcome.tsx,SelfHealEntry.tsx,FirstRunDialog.tsx}`、`src/renderer/src/features/onboarding/{OnboardingSteps.tsx,onboardingState.ts,onboardingState.test.ts}`、`src/renderer/src/lib/{format.ts,format.test.ts}`、`src/renderer/src/lib/i18n.ts`、`src/renderer/src/hooks/useI18n.ts`、`src/shared/i18n/{zh-CN.ts,en-US.ts}`、`scripts/check-screenshots.mjs`（15–35 行常量 / args、585–730 行种子 + 固定主题 + 01/08 场景、1455–1500 行 manifest / update 写出）、`scripts/i18n-baseline.json`、`scripts/check-i18n.mjs`、`package.json`。
> 基线：HEAD = **`3a1589b`**（6-A 归档后）；工作区干净。实际：`zh-CN.ts` 13 / `en-US.ts` 13（8 key）；`Welcome.tsx` **435（快照）** / `SelfHealEntry.tsx` 50 / `OnboardingSteps.tsx` 67 / `onboardingState.ts` 45 / `onboardingState.test.ts` 76 / `FirstRunDialog.tsx` 67 / `lib/format.ts` 70 / `format.test.ts` 75 / `App.tsx` 2431（快照，0 diff 目标）/ `SettingsDialog.tsx` 173；`scripts/check-screenshots.mjs` 1578；测试 **97 文件 / 712 用例**；中文截图 **20 场景**；`check:i18n` 基线 **290 文件 / 4,706 行**；快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有字面量逐字一致 → 中文 20 场景 0 差异、基线 PNG 0 diff）；只迁首启三件套 + 自愈入口按钮 + `formatRelative`；`App.tsx` / `SettingsDialog.tsx` 0 diff；快照文件只降不涨；新测试不写裸中文；新依赖零。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`3a1589b`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对 `scripts/check-screenshots.mjs` 中 4 处 `新建图库` 等待（619 / 632 / 644 / 697 行附近）、08 关闭按钮选择器（705 行附近）、20 处 `captured.set(...)`、`BASELINE_DIR` / `DIFF_DIR` 常量（17–18 行）与 args 解析位置；不改代码；记录写入交付说明。

## ① 字典

- [ ] **T2 · 扩 `src/shared/i18n/zh-CN.ts`（13 → ≈80 非空）+ `en-US.ts`（13 → ≈80）**：按 proposal §3.1 表**逐字**新增 61 个 key（`app.name` 1、`welcome.*` 29、`welcome.heal.*` 5、`onboarding.step.*` + `onboarding.dismiss` 7、`firstRun.*` 7、`time.*` 12）；**zh 值必须与现有源码字面量完全一致**（对照 §3.1 表逐字符复制：`…`、`–`（en dash，`1–5`）、`「」`、`·`、两行脚注无句号 vs 行内脚注有句号、`——` 等）；en 值按表（无 CJK；`welcome.avatarFallback` en = `L`）；保持既有 8 个 `settings.language.*` key 不动；文件 ≤80 非空上限放宽到 ≤350 内即可（原 ≤80 为 6-A 对新文件目标，现可随内容增长；`en-US.ts` 仍 `Record<MessageKey, string>`）。

## ② 渲染层：欢迎页 / 自愈入口 / 首启引导 / 首启二选一 / 相对时间

- [ ] **T3 · 改 `src/renderer/src/components/Welcome.tsx`（435 → ≤435，快照只降不涨）**：按 proposal §3.2：
  - `const { t, locale } = useI18n()`（从 `../hooks/useI18n`）；逐处替换为 §3.1 的 `t('welcome.…')` / `t('app.name')`；
  - `initial` 改 `(name: string, fallback: string): string => name.trim().charAt(0) || fallback`，调用 `initial(entry.name, t('welcome.avatarFallback'))`；
  - 计数行 `{t(entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other', { n: entry.itemCount })} · {formatRelative(entry.lastOpened, locale)}`；
  - `forget` 的 `window.api.confirm(...)` 两处用 `t('welcome.deleteIndexConfirmTitle' | 'welcome.removeConfirmTitle', { name: entry.name })` 与对应 body；`relocate` 兜底 `result.message ?? t('welcome.relocateFailed')`；
  - `backButton` / loading / 空态 h1 + 副题 + 两按钮 + 两行脚注 / 列表页头 + pickOrCreate / 卡片状态行 / 重新定位 / 卡片菜单 title + 三项 / 列表尾部小卡按钮 / notice 块（`title` + `body`）/ 列表页脚注（inline）全部替换；
  - 注意 JSX 文本空白：`<ArrowLeft size={14} /> 返回…` 这类保留一个空格（`<ArrowLeft size={14} /> {t(...)}`）；`<AlertTriangle size={14} />{' '}` 等既有写法原样保留；**行数 ≤435**（超出就合并短行 / 精简换行；若下降 ≥5 行，跑 `node scripts/check-architecture.mjs --snapshot` 下调快照并记入交付说明）。
- [ ] **T4 · 改 `SelfHealEntry.tsx`（50 → ≤60）+ `onboardingState.ts`（45 → ≤52）+ `OnboardingSteps.tsx`（67 → ≤75）+ `FirstRunDialog.tsx`（67 → ≤72）**：
  - `SelfHealEntry.tsx`：`useI18n()`；`t('welcome.heal.restoreBackup')` / `t('welcome.heal.rebuildFromXmp')` / `t('welcome.heal.corruptTitle')` / `t('welcome.heal.corruptBody')` / `t('welcome.heal.repair')`；`SelfHealDialog` 调用与 props 不变；
  - `onboardingState.ts`：`import type { MessageKey } from '@shared/i18n'`；`ONBOARDING_STEPS = [ { titleKey: 'onboarding.step.build.title', hintKey: 'onboarding.step.build.hint' }, { titleKey: 'onboarding.step.import.title', hintKey: 'onboarding.step.import.hint' }, { titleKey: 'onboarding.step.rate.title', hintKey: 'onboarding.step.rate.hint' } ] as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`；其余导出不动；
  - `OnboardingSteps.tsx`：`useI18n()`；`key={step.titleKey}`、`{t(step.titleKey)}`、`{t(step.hintKey)}`；关闭按钮加 `data-onboarding-close`，`title={t('onboarding.dismiss')}`、`aria-label={t('onboarding.dismiss')}`；其余类名 / 结构不变；
  - `FirstRunDialog.tsx`：`useI18n()`；`firstRun.title / body / manage.title / manage.body / pro.title / pro.body / hint` 7 处替换；结构不变。
- [ ] **T5 · 改 `src/renderer/src/lib/format.ts`（70 → ≤82）**：按 proposal §3.2 的 `agoKey` + `formatRelative(ms, locale: Locale = getLocale())` 实现（`import { getLocale } from './i18n'`、`import { translate, type Locale, type MessageKey } from '@shared/i18n'`）；阈值 `60_000 / 60 / 24 / 30 / 12` 与旧实现一致；`COLOR_OPTIONS` / `formatBytes` / `formatDate` / `thumbUrl` / `photoUrl` / `folderName` / `samePath` 不动。
- [ ] **T6 · 测试：`format.test.ts` +4 + `onboardingState.test.ts` +1**：按 proposal §3.6：`format.test.ts` 新增英文用例（`neverOpened` / `justNow` / `1 minute ago` / `5 minutes ago` / `3 hours ago` / `1 day ago` / 月·年档，至少覆盖单复数各一处）；`onboardingState.test.ts` 新增 1 条（英文用例名：3 步的 `titleKey` / `hintKey` 在 zh 与 en 字典都有非空值且互不相同，用 `translate('zh-CN', key)` / `translate('en-US', key)`）；**新增断言与用例名不得含中文**（基线内文件不得增加裸中文行，否则 `--update` 会拒涨）；既有用例 0 改动。

## ③ 截图机制与英文基线

- [ ] **T7 · 改 `scripts/check-screenshots.mjs`（1578 → ~1700）**：按 proposal §3.4：
  - args 解析先做：`--locale zh|en`（默认 `zh`；其它值 `console.error` 用法并 `process.exit(1)`）；把 `locale` 解析放在 `BASELINE_DIR` / `DIFF_DIR` 定义之前；`BASELINE_DIR = tests/visual/${locale === 'en' ? 'baseline-en' : 'baseline'}`、`DIFF_DIR = .cache/${locale === 'en' ? 'screenshot-diff-en' : 'screenshot-diff'}`、`LOCALE_ID = locale === 'en' ? 'en-US' : 'zh-CN'`；
  - `SCENES` 的 `01-welcome` 与 `08-onboarding-steps` 加 `en: true`；`EN_SCENE_IDS`；`if (onlyScene && locale === 'en' && !EN_SCENE_IDS.has(onlyScene))` → 报错（列出当前 en 场景）退出；
  - `shouldCapture(id)` 替换 20 处 `if (!onlyScene || onlyScene === '<id>')` 捕获条件；
  - spawn 前写 `userData/config.json`：`JSON.stringify({ language: LOCALE_ID }, null, 2)`（与 metrics / session 种子同处）；
  - 动态 `import(pathToFileURL(join(ROOT, 'src/shared/i18n/zh-CN.ts')).href)` 与 `en-US.ts` 取 `DICT`（如 `const enMod = await import(...)`；顶层 await 可）；4 处 `includes('新建图库')` → `includes(${js(DICT['welcome.newLibrary'])})`；705 行附近关闭按钮选择器 → `[data-onboarding] [data-onboarding-close]`；
  - manifest：顶层加 `locale: LOCALE_ID`；`scenes`：en → `SCENES.filter((s) => s.en)`，zh → 全部 20 条；`update` 写 `BASELINE_DIR/manifest.json`；`check` 的缺失提示按 locale 给命令（zh `npm run update:screenshots` / en `npm run update:screenshots:en`）；ensure `BASELINE_DIR` 已 mkdir（已有循环）。
- [ ] **T8 · 改 `package.json`（仅 scripts）+ 生成/复核英文基线**：
  - `package.json`：`scripts` 加 `"check:screenshots:en": "node scripts/check-screenshots.mjs --check --locale en"` 与 `"update:screenshots:en": "node scripts/check-screenshots.mjs --update --locale en"`（放在 check/update screenshots 之后；依赖 0 改动）；
  - 中文 manifest 更新：跑一次 `npm run update:screenshots` 会重写 20 张 png（**不要**）→ 只允许 `manifest.json` 顶层加 `"locale": "zh-CN"`：可手工加这一行（或临时只改 manifest 写出逻辑后检查 20 张 png 字节不变）；**验证 `tests/visual/baseline/*.png` 20 张 `git diff` 为空**；`tests/visual/baseline/manifest.json` `git diff` 仅 +`"locale": "zh-CN"` 一行；
  - `npm run update:screenshots:en` → 生成 `tests/visual/baseline-en/01-welcome.png`、`08-onboarding-steps.png`、`manifest.json`（`locale: 'en-US'`，2 场景）；
  - 人工复核两张英文基线（§3.4 要点：主体英文、无横向溢出 / 裁切；顶栏 / 菜单仍中文属预期）；若英文文案撑破容器，优先微调 **en 译文措辞**（同步改 `en-US.ts` + 重新生成 en 基线），保持 zh 不动。

## ④ 守卫、文档、回归与交付

- [ ] **T9 · 下调 `check:i18n` 基线**：所有代码 / 测试落定后跑 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` **只降不涨**（预期移除 `Welcome.tsx` / `SelfHealEntry.tsx` / `OnboardingSteps.tsx` / `onboardingState.ts` / `FirstRunDialog.tsx`，`lib/format.ts` 18→11；总 **285 文件 / 4,653 行** 或更少，报实际）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T10 · 全套回归 + 走查 + 交付**：
  - `npm run check:screenshots` → **20 场景 0 差异**（`13` 允许既有日期差异）；`npm run check:screenshots:en` → **2 场景 0 差异**；
  - `typecheck` / `test`（97 文件 ≥717）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上调）/ `check:i18n`（含 `--self-test`）/ `build` 全过；
  - 行数与边界核对（proposal §④.11 + §3.3）；`App.tsx` / `SettingsDialog.tsx` / `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` 0 diff；`package-lock.json` 无 diff；
  - 按 proposal §④.12 真机走查（中文原样 / 切 English 后欢迎主体 + 首启引导条 + 首启二选一 + 相对时间英文 / 切回中文恢复）；
  - 交付说明：commit hash、文件、行数前后（`Welcome.tsx` 435 → ?、`check-screenshots.mjs`、快照是否下调）、测试数、中英文截图归因（中文 0 差异、en 新增 2 张 + 人工复核结论）、`i18n-baseline.json` 前后、走查记录；一个 commit（「批次 6-B」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `App.tsx`（2431）与 `SettingsDialog.tsx`（173）任何一行；不改 `Welcome.tsx` 以外任何欢迎页无关组件；**不迁移** `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `selfheal/RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` / `ImportDialog` / 任何 `settings/*` 文件。
- 快照文件非空行不增（`Welcome.tsx` ≤435 / `App.tsx` 2431）；新改动文件行数在 §3.3 上限内；`git --no-pager diff --stat` 中不得出现上述 0 diff 清单里的文件。
- 新测试 / 新代码无裸中文（测试用英文用例名与英文断言或 `translate()`）；`check:i18n` 基线只降不涨。
- 不改中文基线任何 PNG（`tests/visual/baseline/*.png` 0 diff）；不改 `13-pick-export-pdf` 既有日期差异；不生成其余 18 场景英文图。
- 不改 `formatBytes` / `formatDate` / `COLOR_OPTIONS` / `formatRelative` 的阈值；不改 `lunaris:onboarding:v1` 键与状态机语义；不改 `ONBOARDING_STEPS` 顺序 / 步数。
- 零新依赖 / 不改 `package-lock.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `lunaris:*`；不改 `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
