# Change 提案 · localize-welcome-onboarding（批次 6-B · i18n P1 首段：欢迎页 + 首启引导 + 首启二选一 + 自愈入口按钮 + 相对时间 + `--locale en` 英文截图基线起步）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P1 外壳阶段；主人 2027-01-02 指示「6-B 先拆首启引导和欢迎」——把原「P1 外壳」拆成多步，本篇只做**首启三件套（欢迎页 / 首启三步引导 / 首启二选一）**及其直接依赖（自愈入口按钮、`formatRelative`）。
> **批次 6 拆法（更新）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ **6-B `localize-welcome-onboarding`（本篇）**：欢迎页 + 首启三步引导 + 首启二选一 + 欢迎页自愈入口按钮 + `formatRelative` 词典化 + `--locale en` 英文截图基线机制与首批英文基线（`01-welcome` / `08-onboarding-steps`）→ 6-C `localize-settings`（设置壳 + 6 页）→ 6-D `localize-shell-chrome`（主进程菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 快捷键帮助 / 关于 / 系统对话框 / `errorHint` key 化）→ 6-E `localize-main-flows`（导入 / 画廊筛选 / 灯箱 / 挑片台 / 选片交付 / 选片册 / 导出 / 备份诊断 + 20 场景中英双套）→ 6-F `localize-content-data`（P3）→ 6-G `i18n-acceptance`（P4）。**批次 6 全部完成（6-G）前不发版**。
> 基线：`feat/pc-local` @ 6-A 归档后 HEAD（**`3a1589b`**）；工作区干净；测试 **97 文件 / 712 用例**；中文截图 **20 场景**；`check:i18n` 基线 **290 文件 / 4,706 行**、字典 **8 key**；快照 29 条（含 `Welcome.tsx` 435 / `App.tsx` 2431）；`CURRENT_SCHEMA = 12`。

---

## ① Why（为什么改）

- **第一个真正的迁移 change**：6-A 只做了地基与「语言」段（8 key）。要证明整套字典 / `useI18n` / 守卫 / 截图链路能承接真实界面，最自然的起点就是**用户第一次打开应用看到的欢迎页与首启三步引导**——它同时也是「英文用户第一眼」的门面（`Framepick` 品牌词、新建 / 打开图库、三步引导）。
- **中文一个字都不能变**：迁移必须做到「中文默认态与 6-A 逐像素一致」（20 场景 0 差异、不重录任何中文基线）；这需要 zh 字典值与现有字面量**逐字一致**（含 `1–5` 的 en dash、`·` 分隔符、两行脚注与行内脚注的标点差异等）。
- **英文截图基线要起步**：现在只有中文基线；6-B 顺手把 `--locale en` 机制与 `tests/visual/baseline-en/` 建起来，先把两个欢迎页场景（`01-welcome` / `08-onboarding-steps`）纳入英文基线——后续每个迁移 change 只需把新覆盖的场景加进 `en` 名单并重录对应英文基线（未迁移区域仍中文，故英文基线会随外壳/主链路迁移逐批更新，这是预期）。
- **相对时间是共享工具**：欢迎页图库卡片显示 `{n} 张 · 刚刚 / N 分钟前…`，`formatRelative` 目前是中文硬编码，且是 `lib/format.ts` 里唯一带数词变体的文案——正好用它落地 6-A 立下的**复数成对 key**（`..._one` / `..._other`）约定。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（13 → ≈80 非空）+ `en-US.ts`（13 → ≈80） | 新增 **61 个 key**（总 69）：`app.name`（1）、`welcome.*`（29）、`welcome.heal.*`（5）、`onboarding.step.*` / `onboarding.dismiss`（7）、`firstRun.*`（7）、`time.*`（12，含 5 组 `_one` / `_other` 复数对）——全文见 §3.1 表；**zh 值与现有字面量逐字一致** |
| `src/renderer/src/components/Welcome.tsx`（**435 非空，快照 ≤435**） | 全部界面文案改 `t('welcome.…')`（`useI18n()` → `{ t, locale }`）；`initial(name)` 的 `'库'` 兜底改 `t('welcome.avatarFallback')`；`forget` 的两个 `window.api.confirm(...)` 标题 / 正文改 `t(..., { name: entry.name })`；卡片计数改 `t(count === 1 ? 'welcome.count_one' : 'welcome.count_other', { n: count })` + `formatRelative(entry.lastOpened, locale)`；`noticeBlock` / `errorBlock` / `backButton` 同表；**行数只降不涨（≤435）**；`explainError` / `errorText` 调用不变 |
| `src/renderer/src/components/SelfHealEntry.tsx`（50 → ≤60） | 5 条按钮 / 卡片文案改 `t('welcome.heal.*')`（`useI18n()`）；`SelfHealDialog` 本体不动（仍中文，留给备份诊断 / 设置迁移） |
| `src/renderer/src/features/onboarding/onboardingState.ts`（45 → ≤52） | `ONBOARDING_STEPS` 由 `{ title, hint }` 改为 `{ titleKey, hintKey }`（`as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`），**不再存界面文案**；状态机 / 解析 / 存储键 `lunaris:onboarding:v1` 不变 |
| `src/renderer/src/features/onboarding/OnboardingSteps.tsx`（67 → ≤75） | `useI18n()`；`t(step.titleKey)` / `t(step.hintKey)`、`key={step.titleKey}`；关闭按钮 `title` / `aria-label` → `t('onboarding.dismiss')`，并加 **`data-onboarding-close`** 属性（纯测试钩子，无视觉变化，供截图脚本跨语言定位）；`data-onboarding` 根节点与结构不变 |
| `src/renderer/src/components/FirstRunDialog.tsx`（67 → ≤72） | 7 条文案改 `t('firstRun.*')`（`useI18n()`）；`role="dialog"` / `aria-modal` / `useModalFocus` / 结构不变 |
| `src/renderer/src/lib/format.ts`（70 → ≤82） | `formatRelative(ms, locale: Locale = getLocale())` 词典化（`time.*` 键 + 复数对）；`COLOR_OPTIONS` 的中文色名与 `formatBytes` / `formatDate` / `thumbUrl` / `photoUrl` / `folderName` / `samePath` 不动；`formatRelative(0)` 等 zh 输出与旧实现逐字一致 |
| `src/renderer/src/lib/format.test.ts`（75 → +~14） | 新增英文用例（`neverOpened` / `justNow` / 分钟单复数 / 小时·天单复数）：`formatRelative(ts, 'en-US')`；既有中文用例不改（默认 locale = `getLocale()` → zh-CN） |
| `src/renderer/src/features/onboarding/onboardingState.test.ts`（76 → +~8） | +1 用例（英文用例名、无裸中文）：`ONBOARDING_STEPS` 每个 `titleKey` / `hintKey` 在 zh / en 字典都有非空译文且 zh ≠ en；既有用例不改 |
| `scripts/check-screenshots.mjs`（1578 → +~130） | **`--locale zh\|en`**（默认 `zh`）：中文目录 `tests/visual/baseline` + `.cache/screenshot-diff`；英文目录 `tests/visual/baseline-en` + `.cache/screenshot-diff-en`；`SCENES` 的 `01-welcome` / `08-onboarding-steps` 标 `en: true`；启动前写 `userData/config.json` `{ "language": "zh-CN" \| "en-US" }`（不依赖系统语言）；脚本动态 `import` 字典取 `welcome.newLibrary` 做欢迎页等待（4 处 `新建图库` 文本改 `dict['welcome.newLibrary']`）；08 关闭按钮改选 `[data-onboarding] [data-onboarding-close]`；20 处截图条件改 `shouldCapture(id)`（en 模式只截图 / 比对 `en: true` 场景）；清单顶层加 `locale`（`zh-CN` / `en-US`）；`manifest-en.json`/`manifest.json` 结构见 §3.4 |
| `tests/visual/baseline/manifest.json` | 顶层加 `"locale": "zh-CN"`（仅 1 行变化；场景清单与各 `state` 不变）；**`tests/visual/baseline/*.png` 20 张全部不动（中文 20 场景 0 差异）** |
| **新增** `tests/visual/baseline-en/` | `01-welcome.png`、`08-onboarding-steps.png`、`manifest.json`（`{ version: 1, locale: 'en-US', viewport, theme, skin: 'classic', scenes: [01, 08] }`）——由 `npm run update:screenshots:en` 生成 |
| `package.json`（146 → **148**，仅 scripts） | 增 `"check:screenshots:en": "node scripts/check-screenshots.mjs --check --locale en"`、`"update:screenshots:en": "node scripts/check-screenshots.mjs --update --locale en"`；依赖 0 改动 |
| `scripts/i18n-baseline.json`（290 文件 / 4,706 行 → ≤285 文件 / ≤4,653 行） | 末尾 `node scripts/check-i18n.mjs --update` 下调：`Welcome.tsx`（29→0 删除）、`SelfHealEntry.tsx`（5→0）、`OnboardingSteps.tsx`（2→0）、`onboardingState.ts`（3→0）、`FirstRunDialog.tsx`（7→0）、`lib/format.ts`（18→11，保留 `COLOR_OPTIONS` 色名）；**只降不涨** |
| 测试（新增 ≥5；文件 97 不变） | `format.test.ts` +4、`onboardingState.test.ts` +1 → `npm test` **97 文件 / ≥717 用例**（§3.6） |

**明确不做（硬边界）**：

- **不迁移**欢迎页以外的任何界面：`App.tsx`（2431）/ `TitleBar` / `Toolbar` / `Sidebar` / 菜单（`platform.ts`、`shared/menu.ts`）/ `SettingsDialog` 与设置 6 页 / `LibrarySwitcher`（仅 `formatRelative` 行为随默认 locale 变化，文件不改）/ `SelfHealDialog.tsx` / `selfheal/RebuildSection.tsx` / `ImportDialog` / `errorHint.ts`（`explainError` 仍返回中文，欢迎页错误行在英文模式暂为中文——留给 6-D）/ 其它一切「copy.ts」与组件。
- 不改 `App.tsx`（2431）与 `SettingsDialog.tsx`（173）任何一行；`Welcome.tsx` **≤435**（快照不得上调）；不改 `lunaris:onboarding:v1` 键与状态机语义；不改 `ONBOARDING_STEPS` 长度 / 顺序。
- 不改 `formatBytes` / `formatDate`（6-C 起再按界面迁 `Intl`）；不改 `COLOR_OPTIONS` 色名（仍中文，6-E 内容层再议）。
- 不换品牌：英文界面显示 **Framepick**（`app.name` 的 en 值），`productName` / appId / `lunaris:*` 键 / userData 不改。
- 不新增依赖 / 不改 `package-lock.json` / 不改 `CURRENT_SCHEMA`（12）/ 不改 `build.yml`、`build-mac.yml`（截图仍仅本地必跑，CI 不跑截图）；不改 README（6-G 统一）。
- 不改中文基线任何一张 PNG（`tests/visual/baseline/*.png` 0 diff）；英文基线只含已迁移的 2 个场景，**不**为其余 18 场景生成英文图（它们仍是中文界面）。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典新增 61 个 key（总 69）

> `zh-CN` 列**必须与现有源码字面量逐字一致**（连标点 / 空格 / `…` / `–` / `「」` / `·` 都不能差）→ 中文 20 场景 0 差异。

| key | zh-CN | en-US |
| --- | --- | --- |
| `app.name` | `拾帧` | `Framepick` |
| `welcome.backTo` | `返回「{name}」` | `Back to {name}` |
| `welcome.backCurrent` | `返回当前图库` | `Back to current library` |
| `welcome.loading` | `正在读取图库…` | `Loading libraries…` |
| `welcome.tagline` | `本地优先的照片素材库 · 照片、相机与文字都归在这里` | `Local-first photo library — photos, cameras and words, all in one place` |
| `welcome.newLibrary` | `新建图库` | `New library` |
| `welcome.openLibrary` | `打开已有图库` | `Open existing library` |
| `welcome.openExistingShort` | `打开已有` | `Open existing` |
| `welcome.footnote.line1` | `图库就是一个普通文件夹` | `A library is just a regular folder` |
| `welcome.footnote.line2` | `里面保存图库的数据文件与缩略图缓存，原图仍留在原位置` | `It stores the library data and thumbnail cache; originals stay where they are` |
| `welcome.footnote.inline` | `图库就是一个普通文件夹，里面保存图库的数据文件与缩略图缓存，原图仍留在原位置。` | `A library is just a regular folder. It stores the library data and thumbnail cache; originals stay where they are.` |
| `welcome.pickOrCreate` | `选择一个图库，或新建一个` | `Pick a library, or create a new one` |
| `welcome.count_one` | `{n} 张` | `{n} photo` |
| `welcome.count_other` | `{n} 张` | `{n} photos` |
| `welcome.missing.driveOffline` | `所在磁盘未连接，接上后重试` | `Drive not connected — reconnect and retry` |
| `welcome.missing.gone` | `目录不见了` | `Folder not found` |
| `welcome.indexMissing` | `索引丢失（原图还在）` | `Index missing (originals are still here)` |
| `welcome.relocate` | `重新定位` | `Relocate` |
| `welcome.relocateFailed` | `重新定位失败` | `Relocate failed` |
| `welcome.actions` | `图库操作` | `Library actions` |
| `welcome.rename` | `重命名` | `Rename` |
| `welcome.removeFromList` | `从列表移除` | `Remove from list` |
| `welcome.deleteIndex` | `删除索引数据` | `Delete index data` |
| `welcome.deleteIndexConfirmTitle` | `删除「{name}」的索引数据？` | `Delete the index data for "{name}"?` |
| `welcome.deleteIndexConfirmBody` | `会删除索引、缩略图和预览缓存，原图一张都不会动。` | `This deletes the index, thumbnails and preview cache. Originals are not touched.` |
| `welcome.removeConfirmTitle` | `从列表移除「{name}」？` | `Remove "{name}" from the list?` |
| `welcome.removeConfirmBody` | `只从列表移除，磁盘上的图库、原图和标签都保持不变。` | `This only removes it from the list. The library, originals and tags on disk stay as they are.` |
| `welcome.notice.title` | `找不到这个图库的数据文件：` | `Cannot find the data file for this library:` |
| `welcome.notice.body` | `索引可能被移动或删除了。原图都还在图库里——打开图库后点「刷新图库」就能重建索引，但标签、评分等元数据无法恢复。` | `The index may have been moved or deleted. Your originals are still in the library — open the library and refresh it to rebuild the index, but tags, ratings and other metadata cannot be recovered.` |
| `welcome.avatarFallback` | `库` | `L` |
| `welcome.heal.restoreBackup` | `从备份恢复…` | `Restore from backup…` |
| `welcome.heal.rebuildFromXmp` | `用 XMP 重建索引…` | `Rebuild index from XMP…` |
| `welcome.heal.corruptTitle` | `图库索引已损坏` | `Library index is corrupted` |
| `welcome.heal.corruptBody` | `原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。` | `Your originals are untouched. You can restore the index from a backup, or rebuild it from your originals and XMP.` |
| `welcome.heal.repair` | `修复索引…` | `Repair index…` |
| `onboarding.step.build.title` | `建库` | `Create library` |
| `onboarding.step.build.hint` | `新建或打开一个图库` | `Create or open a library` |
| `onboarding.step.import.title` | `拖入照片` | `Drop in photos` |
| `onboarding.step.import.hint` | `把文件夹或照片拖进窗口` | `Drag folders or photos into the window` |
| `onboarding.step.rate.title` | `打第一颗星` | `Rate a photo` |
| `onboarding.step.rate.hint` | `选中照片按 1–5 或点星` | `Select a photo and press 1–5, or click a star` |
| `onboarding.dismiss` | `关闭引导` | `Dismiss guide` |
| `firstRun.title` | `你主要用拾帧做什么？` | `What will you mainly use Framepick for?` |
| `firstRun.body` | `这决定侧栏先露出哪些功能，不会限制你能用的东西，以后随时能改。` | `This decides which features the sidebar shows first. Nothing is locked — you can change it anytime.` |
| `firstRun.manage.title` | `整理自己的照片和灵感图` | `Organize my photos and references` |
| `firstRun.manage.body` | `导入、搜索、打标签、拖出去用。人像工作台和客户交付先收进「更多」。` | `Import, search, tag and drag out to use. The portrait workspace and client delivery stay under "More" for now.` |
| `firstRun.pro.title` | `拍片接单，要交付给客户` | `Shoot for clients and deliver to them` |
| `firstRun.pro.body` | `人像工作台、选片交付、客户反馈全部放出来。` | `Portrait workspace, client picks and client feedback are all available right away.` |
| `firstRun.hint` | `以后可在 设置 → 外观 → 使用方式 里改` | `You can change this later in Settings → Appearance → Usage` |
| `time.neverOpened` | `从未打开` | `Never opened` |
| `time.justNow` | `刚刚` | `Just now` |
| `time.minutesAgo_one` | `{n} 分钟前` | `{n} minute ago` |
| `time.minutesAgo_other` | `{n} 分钟前` | `{n} minutes ago` |
| `time.hoursAgo_one` | `{n} 小时前` | `{n} hour ago` |
| `time.hoursAgo_other` | `{n} 小时前` | `{n} hours ago` |
| `time.daysAgo_one` | `{n} 天前` | `{n} day ago` |
| `time.daysAgo_other` | `{n} 天前` | `{n} days ago` |
| `time.monthsAgo_one` | `{n} 个月前` | `{n} month ago` |
| `time.monthsAgo_other` | `{n} 个月前` | `{n} months ago` |
| `time.yearsAgo_one` | `{n} 年前` | `{n} year ago` |
| `time.yearsAgo_other` | `{n} 年前` | `{n} years ago` |

- 核对：`zh-CN.ts` 现有 8 个 `settings.language.*` key 不动；新增 61 个 → 共 **69 key**，zh / en 一一对应、占位符一致（`{name}` / `{n}`）、en 无 CJK（`welcome.avatarFallback` en 为 `L`）。
- 复数：`welcome.count_*` 与 `time.*Ago_*` 按 6-A 约定成对；**调用方必须用字面量 key 选择**（`n === 1 ? 'welcome.count_one' : 'welcome.count_other'` / `switch` 返回字面量），不得拼接字符串（否则 I2 报未使用 key）。

### 3.2 组件改造（只换文案来源，DOM 结构与视觉不变）

- **`Welcome.tsx`**：`const { t, locale } = useI18n()`；逐处替换（全部走 §3.1 表）：
  - `backButton`：`t('welcome.backTo', { name: backLabel })` / `t('welcome.backCurrent')`（`<ArrowLeft size={14} />` 后接文本的 JSX 空白与原实现视觉一致：注意原实现是 `<ArrowLeft size={14} /> 返回{…}`，替换后保留 `{' '}` 或同结构空格，以中文 20 场景 0 差异为准）；
  - loading：`t('welcome.loading')`；空态：`<h1>` `t('app.name')`、副题 `t('welcome.tagline')`、两按钮 `t('welcome.newLibrary')` / `t('welcome.openLibrary')`、两行脚注 `t('welcome.footnote.line1')` / `line2`；列表页头 `t('app.name')` + `t('welcome.pickOrCreate')`；空态与列表页脚注分别 `footnote.line1/line2`（`<br />` 拆行）与 `footnote.inline`；
  - 卡片：`initial(entry.name, t('welcome.avatarFallback'))`（`initial` 改 `(name: string, fallback: string): string => name.trim().charAt(0) || fallback`）；计数行：`{t(entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other', { n: entry.itemCount })} · {formatRelative(entry.lastOpened, locale)}`；状态 `entry.driveMissing ? t('welcome.missing.driveOffline') : t('welcome.missing.gone')`、`t('welcome.indexMissing')`、`t('welcome.relocate')`；卡片菜单按钮 `title={t('welcome.actions')}`、三项 `t('welcome.rename')` / `t('welcome.removeFromList')` / `t('welcome.deleteIndex')`；列表尾部小卡按钮 `t('welcome.newLibrary')` / `t('welcome.openExistingShort')`；
  - `forget`：`window.api.confirm(t('welcome.deleteIndexConfirmTitle', { name: entry.name }), t('welcome.deleteIndexConfirmBody'))` 与 `t('welcome.removeConfirmTitle', { name: entry.name })` + `t('welcome.removeConfirmBody')`；
  - `relocate`：`result.message ?? t('welcome.relocateFailed')`；
  - `noticeBlock`：`t('welcome.notice.title')`（原 `找不到这个图库的数据文件：` 后接 `<span>{notice}</span>`）+ `<div>` 内 `t('welcome.notice.body')`；`errorBlock` 不变（`explainError` 仍中文）。
  - **行数 ≤435**：替换后若行数持平 / 下降即可；不得上调（`check:architecture` R3）；若下降 ≥5 行可按惯例 `node scripts/check-architecture.mjs --snapshot` 下调快照。
- **`SelfHealEntry.tsx`**：`const { t } = useI18n()`；`t('welcome.heal.restoreBackup')` / `t('welcome.heal.rebuildFromXmp')` / `t('welcome.heal.corruptTitle')` / `t('welcome.heal.corruptBody')` / `t('welcome.heal.repair')`；结构 0 变化。
- **`onboardingState.ts`**：`import type { MessageKey } from '@shared/i18n'`；`ONBOARDING_STEPS` 改为 `{ titleKey, hintKey }`（3 步顺序不变，`as const satisfies ReadonlyArray<{ titleKey: MessageKey; hintKey: MessageKey }>`）；其它导出（`freshOnboarding` / `parseOnboarding` / `completeOnboardingStep` / `dismissOnboarding` / `activeOnboardingStep` / `ONBOARDING_KEY`）不动。
- **`OnboardingSteps.tsx`**：`const { t } = useI18n()`；`key={step.titleKey}`、`{t(step.titleKey)}`、`{t(step.hintKey)}`；关闭按钮 `title={t('onboarding.dismiss')}`、`aria-label={t('onboarding.dismiss')}`、**加 `data-onboarding-close`**；其余类名 / 结构 / `data-onboarding` 不变。
- **`FirstRunDialog.tsx`**：`const { t } = useI18n()`；`firstRun.title` / `body` / `manage.title` / `manage.body` / `pro.title` / `pro.body` / `hint`；结构 / 无障碍属性不变。
- **`lib/format.ts`**：
  ```ts
  import { getLocale } from './i18n'
  import { translate, type Locale, type MessageKey } from '@shared/i18n'

  function agoKey(unit: 'minute' | 'hour' | 'day' | 'month' | 'year', n: number): MessageKey {
    const one = n === 1
    switch (unit) {
      case 'minute': return one ? 'time.minutesAgo_one' : 'time.minutesAgo_other'
      case 'hour': return one ? 'time.hoursAgo_one' : 'time.hoursAgo_other'
      case 'day': return one ? 'time.daysAgo_one' : 'time.daysAgo_other'
      case 'month': return one ? 'time.monthsAgo_one' : 'time.monthsAgo_other'
      default: return one ? 'time.yearsAgo_one' : 'time.yearsAgo_other'
    }
  }
  export function formatRelative(ms: number, locale: Locale = getLocale()): string {
    if (!ms) return translate(locale, 'time.neverOpened')
    const diff = Date.now() - ms
    if (diff < 60_000) return translate(locale, 'time.justNow')
    const minutes = Math.floor(diff / 60_000)
    if (minutes < 60) return translate(locale, agoKey('minute', minutes), { n: minutes })
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return translate(locale, agoKey('hour', hours), { n: hours })
    const days = Math.floor(hours / 24)
    if (days < 30) return translate(locale, agoKey('day', days), { n: days })
    const months = Math.floor(days / 30)
    if (months < 12) return translate(locale, agoKey('month', months), { n: months })
    const years = Math.floor(months / 12)
    return translate(locale, agoKey('year', years), { n: years })
  }
  ```
  （分界阈值与旧实现完全一致：`< 60_000` / `< 60` / `< 24` / `< 30` / `< 12`；`format.ts` 的 `COLOR_OPTIONS` 等其余导出 0 改动。）

### 3.3 快照与边界

- `Welcome.tsx` 435（**≤435，只降不涨**）；`SelfHealEntry.tsx` 50 → ≤60；`OnboardingSteps.tsx` 67 → ≤75；`onboardingState.ts` 45 → ≤52；`FirstRunDialog.tsx` 67 → ≤72；`format.ts` 70 → ≤82；`format.test.ts` / `onboardingState.test.ts` ≤350；`App.tsx` 2431 / `SettingsDialog.tsx` 173 / `TitleBar.tsx` / `Toolbar.tsx` / `Sidebar.tsx` / `LibrarySwitcher.tsx` / `SelfHealDialog.tsx` / `selfheal/RebuildSection.tsx` / `errorHint.ts` / 其它 `copy.ts` **0 diff**；`package-lock.json` 无 diff；`CURRENT_SCHEMA = 12`。

### 3.4 `--locale en` 截图机制与英文基线（`scripts/check-screenshots.mjs` + `tests/visual/baseline-en/`）

- **参数**：`--locale zh|en`（默认 `zh`；其它值报错退出并提示用法）。解析顺序：先解析 `args` 得到 `locale`，再定义目录常量。
- **目录**：
  - `BASELINE_DIR = tests/visual/${locale === 'en' ? 'baseline-en' : 'baseline'}`；
  - `DIFF_DIR = .cache/${locale === 'en' ? 'screenshot-diff-en' : 'screenshot-diff'}`；
  - `LOCALE_ID = locale === 'en' ? 'en-US' : 'zh-CN'`。
- **场景名单**：`SCENES` 中仅 `01-welcome`、`08-onboarding-steps` 加 `en: true`；`EN_SCENE_IDS = new Set(SCENES.filter((s) => s.en).map((s) => s.id))`（本轮 en 场景 = 这 2 个）；`--scene` 指定了非 en 场景且 `--locale en` → 早退报错并列出当前 en 场景。
- **截图 / 比对范围**：定义 `shouldCapture(id) = (!onlyScene || onlyScene === id) && (locale === 'zh' || EN_SCENE_IDS.has(id))`，把 20 处 `if (!onlyScene || onlyScene === '<id>') captured.set(...)` 改为 `if (shouldCapture('<id>')) …`；`sceneList = SCENES.filter((s) => captured.has(s.id))` 不变 → en 模式只写 / 只比 2 张。
- **确定性**：启动前写 `userData/config.json` = `{ "language": "zh-CN" | "en-US" }`（不依赖本机系统语言；之后脚本里的 `saveTheme/saveSkin/saveUseCase` 走 `updateConfig` 合并，不动 `language`）。
- **脚本里的跨语言文本**：动态 `await import(pathToFileURL(join(ROOT, 'src/shared/i18n/zh-CN.ts')).href)` 与 `en-US.ts`（同 `check-i18n` 做法；Node ≥ 22.18 类型擦除；MODULE_TYPELESS 警告无害），`const DICT = locale === 'en' ? enUS : zhCN`；4 处欢迎页等待 `document.body.innerText.includes('新建图库')` → `includes(${js(DICT['welcome.newLibrary'])})`（`welcome.newLibrary` 英文 `New library`）；08 关闭按钮选择器 `[data-onboarding] button[aria-label="关闭引导"]` → `[data-onboarding] [data-onboarding-close]`。其余等待文本（`图库还是空的`、`上次运行异常退出`、设置菜单等）属未迁移区域，英文模式下仍为中文，不改。
- **清单（manifest）**：顶层加 `locale`：zh = `"zh-CN"`（`tests/visual/baseline/manifest.json` 仅加这一行）、en = `"en-US"`；`manifest.scenes`：zh 仍 20 条不变；en 取 `SCENES.filter((s) => s.en)`（2 条，字段同 zh：`id/file/description/state`）。`update` 模式写 `BASELINE_DIR/manifest.json`（en 写到 `baseline-en/manifest.json`）；`check` 模式从 `BASELINE_DIR/manifest.json` 读；缺失时报错并提示对应命令（zh：`npm run update:screenshots`；en：`npm run update:screenshots:en`）。
- **npm scripts**：`check:screenshots:en` / `update:screenshots:en`（见 §②）；既有 `check:screenshots` / `update:screenshots` 行为不变（等价 `--locale zh`）。
- **英文基线内容（人工复核要点）**：
  - `baseline-en/01-welcome.png`：欢迎页主体英文——`Framepick`（大标题）、`Local-first photo library — photos, cameras and words, all in one place`、`New library` / `Open existing library`、脚注两行英文；**顶栏 / 菜单（拾帧 文件 设置 帮助 图库 挑片台 交付 Ctrl K）此时仍中文**（属 6-D 外壳，未迁移）→ 预期中的混合态，后续 6-D 翻译顶栏后会重录本基线；
  - `baseline-en/08-onboarding-steps.png`：顶部引导条英文三步 `Create library · Create or open a library → Drop in photos · Drag folders or photos into the window → Rate a photo · Select a photo and press 1–5, or click a star` + 英文欢迎页主体；引导条 `flex-wrap` 允许换行，不得横向溢出；
  - 英文文案比中文长 1.3–1.6 倍：`01-welcome` 副题可能由 1 行变 2 行、脚注可能换行——允许换行，**不得出现横向滚动条 / 文字被裁切**；如个别文案撑破容器，优先微调**en 译文措辞**（保持意思）而非改布局 / 中文文案（若必须改布局，在交付说明写明并说明中文 20 场景仍 0 差异的理由）。
- **命令与顺序**：
  1. `npm run update:screenshots:en`（首次生成 `tests/visual/baseline-en/{01-welcome,08-onboarding-steps}.png` + `manifest.json`；**不要**跑全量中文 `update:screenshots`）；
  2. `npm run check:screenshots:en` → **2 场景 0 差异通过**；
  3. `npm run check:screenshots` → **20 场景 0 差异**（`13-pick-export-pdf` 允许既有 ~0.02% 日期差异；中文 20 张基线 PNG 均未改）。

### 3.5 `check:i18n` 基线下调

- 施工末尾 `node scripts/check-i18n.mjs --update`：预期 `Welcome.tsx`（29→0）、`SelfHealEntry.tsx`（5→0）、`OnboardingSteps.tsx`（2→0）、`onboardingState.ts`（3→0）、`FirstRunDialog.tsx`（7→0）从基线**移除**，`lib/format.ts`（18→11）下调；**预期结果：285 文件 / 4,653 行**（以实际为准；`git diff scripts/i18n-baseline.json` 只应有删除 / 数字变小）。
- 新测试（`format.test.ts`、`onboardingState.test.ts`）用英文用例名与英文断言 / `translate()`，**不得给基线内文件增加裸中文行**（否则 `--update` 会拒绝上涨，需要先改测试写法）。
- `npm run check:i18n`（I1 69/69、I2 0、I3 未超）+ `--self-test` 全部通过；`build.yml` 无需改（CI 已跑 `npm run check:i18n`）。

### 3.6 测试矩阵（新增 ≥5 用例；文件 97 不变；总 ≥717）

| 文件 | 新增用例 |
| --- | --- |
| `src/renderer/src/lib/format.test.ts`（+4） | `formatRelative(0, 'en-US') === 'Never opened'`；`formatRelative(Date.now() - 10_000, 'en-US') === 'Just now'`；单复数：`formatRelative(Date.now() - 60_000, 'en-US') === '1 minute ago'`、`- 5 * 60_000` → `'5 minutes ago'`、`- 3 * 3600_000` → `'3 hours ago'`、`- 1 * 86400_000` → `'1 day ago'`；≥30 天 / 年档英文（如 2 个月前 `'2 months ago'`、1 年前 `'1 year ago'`，用固定 `Date.now` mock 或宽松匹配）；默认 locale 仍 zh（既有中文用例已覆盖，不改）。 |
| `src/renderer/src/features/onboarding/onboardingState.test.ts`（+1） | 英文用例名：`ONBOARDING_STEPS` 3 步的 `titleKey` / `hintKey` 在 zh / en 字典均有非空值且 zh ≠ en（`translate('zh-CN', key)` / `translate('en-US', key)`）；顺序与 3 步一致。 |

- 完成条件：`npm test` 全过、**97 文件 / ≥717 用例**（报实际）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典**：`zh-CN.ts` / `en-US.ts` 新增 61 key 与 §3.1 表逐字一致（总 69）；zh 值与旧字面量逐字相同；占位符一致；en 无 CJK；复数对 `welcome.count_*` 与 5 组 `time.*Ago_*` 齐备；`i18n.test.ts` 既有 14 用例仍全过。
2. **欢迎页迁移**：`Welcome.tsx` 所有界面文案走 `t('welcome.*')` / `t('app.name')`（含 `backButton`、空态、列表页、卡片计数 / 状态 / 菜单、`confirm` 标题正文、notice 块、`initial` 兜底）；`useI18n()` 取 `{ t, locale }`；`formatRelative(entry.lastOpened, locale)`；**非空 ≤435（快照不上调）**；DOM 结构与中文视觉不变。
3. **首启三步引导迁移**：`onboardingState.ts` 的 `ONBOARDING_STEPS` 改 `titleKey` / `hintKey`（不再含文案，顺序不变，类型 `MessageKey`）；`OnboardingSteps.tsx` 用 `t()`、`key={step.titleKey}`、关闭按钮 `title` / `aria-label` 走 `onboarding.dismiss` 并带 `data-onboarding-close`；`data-onboarding` 根节点 / 类名 / `lunaris:onboarding:v1` 语义不变。
4. **首启二选一与自愈入口**：`FirstRunDialog.tsx` 7 条文案走 `t('firstRun.*')`；`SelfHealEntry.tsx` 5 条走 `t('welcome.heal.*')`；两文件结构 / 无障碍属性不变；`SelfHealDialog.tsx` 与 `RebuildSection.tsx` 0 diff。
5. **`formatRelative` 词典化**：`formatRelative(ms, locale = getLocale())` 用 `time.*` 键 + `_one` / `_other` 字面量 key 选择（`agoKey` 返回字面量，不拼接）；分界阈值与旧实现一致；`format.ts` 其余导出 0 改动（`COLOR_OPTIONS` 仍中文）；zh 输出与旧实现逐字一致（`format.test.ts` 既有中文用例不改且全过）。
6. **测试**：`format.test.ts` +≥4、`onboardingState.test.ts` +1（英文用例名 / 无新增中文行）；`npm test` **97 文件 / ≥717 用例**全过（报实际）。
7. **`--locale en` 机制**：`scripts/check-screenshots.mjs` 支持 `--locale zh|en`（默认 zh，非法值报错）；`BASELINE_DIR` / `DIFF_DIR` / `LOCALE_ID` 按 locale 切换；`01-welcome` / `08-onboarding-steps` 标 `en: true`，`shouldCapture` 控制捕获；`--locale en --scene <非 en 场景>` 早退报错；启动前写 `userData/config.json` `{ "language": … }`；欢迎页等待用字典 `welcome.newLibrary`；08 关闭按钮选 `data-onboarding-close`；manifest 顶层 `locale`（zh `"zh-CN"` 写入 `tests/visual/baseline/manifest.json` 仅 +1 行 / en `"en-US"`）；`package.json` 增 `check:screenshots:en` / `update:screenshots:en`（仅 scripts，依赖无 diff）。
8. **英文基线**：`tests/visual/baseline-en/` 含 `01-welcome.png`、`08-onboarding-steps.png`、`manifest.json`（2 场景 + `locale: "en-US"`）；`npm run update:screenshots:en` 生成后 `npm run check:screenshots:en` **2 场景 0 差异通过**；人工复核两张英文基线：欢迎页主体英文（`Framepick` / 副题 / `New library` / `Open existing library` / 脚注）且无横向溢出 / 裁切；08 引导条三步英文完整显示；顶栏 / 菜单仍中文属预期（6-D 迁移）。
9. **中文基线不回归**：`npm run check:screenshots` → **20 场景 0 差异**（`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）；`tests/visual/baseline/*.png` 20 张 **0 diff**；`tests/visual/baseline/manifest.json` 仅顶层加 `"locale": "zh-CN"`。
10. **守卫与行数**：`npm run check:i18n` 通过（I1 69/69、I2 0、I3 未超；基线经 `--update` 下调为 **285 文件 / 4,653 行** 或更少，`git diff` 只降）；`node scripts/check-i18n.mjs --self-test` 通过；`check:architecture` 绿（快照 29 不上调；`Welcome.tsx` ≤435）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
11. **边界**：`App.tsx` 2431 / `SettingsDialog.tsx` 173 / `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher` / `SelfHealDialog` / `selfheal/RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` 0 diff；零新依赖（`package-lock.json` 无 diff）；`CURRENT_SCHEMA = 12`；`productName` / appId / `lunaris:*` 键未动；不生成其余 18 场景英文基线。
12. **真机走查与交付**：① dev 模式（或临时 userData）启动：中文态欢迎页与原版逐字一致；设置 → 外观 → 语言切 `English`：欢迎页主体立刻变英文（`Framepick` / `New library` / `Open existing library` / 脚注），顶栏仍中文（预期）——首启引导条（清 `lunaris:onboarding:v1` 后）三步英文；首启二选一弹窗（删 `config.json` 的 `useCase` 后进库）英文；`Welcome` 卡片相对时间英文（`Just now` / `5 minutes ago`）；② 切回 `中文` 全部恢复；③ `npm run check:screenshots:en` 与 `npm run check:screenshots` 通过；④ 交付说明：commit hash、文件、行数前后（快照 / 基线前后）、测试数、中英文基线归因、`i18n-baseline.json` 前后（290/4706 → 285/4653）、走查记录；一个 commit（「批次 6-B」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：英文界面从第一眼（欢迎 / 首启）开始落地；未迁移区域保持中文并在验收 / 归档如实记录。
- II 用户数据：不改图库 / 索引 / `lunaris:*` 键；`lunaris:onboarding:v1` 结构不变；`config.json` 只由 `language` 字段参与（6-A 已加）。
- III 迁移：不改 schema（12）；旧配置 / 旧 onboarding 进度原样可读；无 DB 迁移。
- IV 验证：共享字典单测 + `formatRelative` 双语 / 单复数单测 + 引导步骤 key 单测 + `check:i18n`（基线只降）+ 中文 20 场景 0 差异 + 英文 2 场景基线 + 真机走查（即时切换 / 豁免项确认）。
- V 本地优先：零依赖、零网络变化；英文截图仍仅本地必跑。
