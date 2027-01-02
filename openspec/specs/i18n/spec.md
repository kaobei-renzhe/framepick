# 规格 · i18n（国际化：类型化字典 + 语言设置 + `Intl` 工具 + 渲染层运行时 + `check:i18n` 守卫 + 英文截图基线口径）

> 当前事实规格（2027-01-02 批次 6-A `add-i18n-foundation` 归档时建立；**2027-01-02 批次 6-B `localize-welcome-onboarding` 归档时更新：字典 8 → 69 key、复数对首次落地、`formatRelative` 词典化、`--locale en` 英文截图基线口径、裸中文基线 285 文件 / 4,653 行**；**2027-01-02 批次 6-C `localize-settings-shell-appearance` 归档时更新：字典 69 → 124 key（设置壳 + 外观页 55）、皮肤 / 缩略图数据表 key 化、`copy.ts` 的 `APPEARANCE_*` 组迁出、英文基线 3 场景（+`05-settings`）、裸中文基线 281 文件 / 4,611 行**；**2027-01-02 批次 6-D `localize-settings-ai-pages` 归档时更新：字典 124 → 339 key（大模型页 + AI 助手接入页 + `llmHint` 215）、能力标题 / 短描述映射 `llmText.ts`、`llmHint` / `agentConnection` 双语、`copy.ts` 删 38 个 LLM / AGENT 导出、英文基线 6 场景（+19 / 21 / 22）、裸中文基线 268 文件 / 4,406 行**；**2027-01-02 批次 6-E `localize-settings-data-pages` 归档时更新：字典 339 → 593 key（语义搜图页 + 存储位置页 + 关于页 254），字典拆为入口 + `zh|en` 三分片（`common` / `settings-ai` / `settings-data`，`.ts` 后缀导入 + `tsconfig.json` `allowImportingTsExtensions`），嵌入模型元数据映射 `semanticText.ts`、`metricsView.ts` 双语、`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`、`copy.ts` 清零删除（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）、英文基线 10 场景（+18 / 23 / 24 / 25）、裸中文基线 254 文件 / 4,182 行**）。
> 核心不变式：**默认 `'system'`，中文系统上现有行为不变**；只支持 `zh-CN` / `en-US` 两种界面语言（系统语言 `zh*` → `zh-CN`，其它 → `en-US`）；`zh-CN.ts` 是 `MessageKey` 唯一来源，只 import 同目录 `zh/*.ts` 纯数据分片（分片无任何 import）；`en-US.ts` 用 `Record<MessageKey, string>` 编译期对齐；**key 必须写全、不得动态拼接**；字典只放界面文案，不改图库数据 / schema（12）/ `productName` / appId；零依赖（只用原生 `Intl`）；**中文一字不改**（迁移时 zh 字典值 = 迁移前源码字面量 → 中文视觉基线 0 差异）；批次 6 拆法（8 个 change）：6-A 地基 ✅ → 6-B 欢迎页与首启引导 ✅ → 6-C 设置壳与外观页 ✅ → 6-D 大模型页与 AI 助手接入页 ✅ → 6-E 语义搜图 / 存储位置 / 关于 ✅ → 6-F `localize-shell-chrome` → 6-G `localize-main-flows` → 6-H `localize-content-data` → 6-I `i18n-acceptance`；批次 6 全部完成（6-I）前不发正式版本。

---

## ① 当前事实

### 语言模型（`src/shared/i18n/index.ts`，42 非空）

```ts
export type Locale = 'zh-CN' | 'en-US'
export type LanguageSetting = 'system' | Locale
export interface LanguageState { setting: LanguageSetting; locale: Locale; systemLocale: Locale }
export function isLanguageSetting(value: unknown): value is LanguageSetting   // 'system' | 'zh-CN' | 'en-US'
export function resolveLocale(setting: LanguageSetting, systemLocale: string): Locale
```

- `resolveLocale`：`setting === 'zh-CN' | 'en-US'` → 原样返回；否则 `String(systemLocale ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'`（`zh` / `zh-CN` / `zh-TW` / `zh-Hans` / `ZH` → `zh-CN`；`en-US` / `en-GB` / `fr-FR` / `''` → `en-US`）。
- 默认值 `'system'`；`AppConfig.language` 的非法 / 缺失值在 `getLanguage()` 归一为 `'system'`；`saveLanguage(非法值)` 存 `'system'`。
- `LanguageState`：`setting`（存储值）/ `locale`（实际界面语言，`system` 时等于 `systemLocale`）/ `systemLocale`（`app.getLocale()` 的解析结果，供提示与测试用）。

### 类型化字典（入口 `zh-CN.ts` 6 非空 / `en-US.ts` 10 非空 + `zh|en` 三分片 · 共 **593 key**）

- 入口与分片（6-E 起）：`zh-CN.ts`（6 非空）只 `import { zhCommon } from './zh/common.ts'` + `zhSettingsAi` + `zhSettingsData`（**`.ts` 后缀**相对导入）并 `export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData } as const`、`export type MessageKey = keyof typeof zhCN`；`zh/common.ts`（127 非空，6-A/B/C 124 key）/ `zh/settings-ai.ts`（218 非空，6-D 215 key）/ `zh/settings-data.ts`（257 非空，6-E 254 key）为纯数据分片（无任何 import / 运行时代码、`as const`）；`en-US.ts`（10 非空）`import type { MessageKey } from './zh-CN'` + `./en/{common,settings-ai,settings-data}.ts`（131 / 218 / 257 非空，普通对象字面量、无 import）组合 `export const enUS: Record<MessageKey, string> = { ... }`；`tsconfig.json` 增 `"allowImportingTsExtensions": true`；R3 350 上限不放宽（6-D 末 `zh-CN.ts` 343 / `en-US.ts` 347 已逼近上限）。（缺 key / 多 key / 拼错 key → `typecheck` 报错；跨分片重复由 `i18n.test.ts` 精确 key 数 593 兜底。）
- 当前字典 **339 key** = 6-A 的 8 个 `settings.language.*` + 6-B 新增 61 个（`app.name` 1 / `welcome.*` 29 / `welcome.heal.*` 5 / `onboarding.step.*` + `onboarding.dismiss` 7 / `firstRun.*` 7 / `time.*` 12）+ 6-C 新增 55 个（`settings.title` / `settings.close` / `settings.advanced` 3、`settings.tab.*` 12、`settings.appearance.*` 40）+ 6-D 新增 215 个（`llm.hint.*` 9、`settings.llm.*` 131、`settings.agent.*` 75）+ 6-E 新增 254 个（`settings.semantic.*` 90、`settings.storage.*` 102、`settings.about.*` 62）；I2 不允许未使用 key。
- 6-A 的 8 个 `settings.language.*`（不变）：

  | key | zh-CN | en-US |
  | --- | --- | --- |
  | `settings.language.title` | `语言` | `Language` |
  | `settings.language.desc` | `切换后立即生效，下次启动沿用这次选择。English 界面仍在逐步完善中。` | `Changes apply immediately and are remembered next launch. The English interface is still being completed.` |
  | `settings.language.system.label` | `跟随系统` | `Follow system` |
  | `settings.language.system.hint` | `系统是中文就显示中文，其它语言显示 English` | `Chinese on Chinese systems, English otherwise` |
  | `settings.language.zh.label` | `中文` | `中文`（**en 字典唯一允许含中文的 key**，语言自称） |
  | `settings.language.zh.hint` | `始终显示简体中文` | `Always use Simplified Chinese` |
  | `settings.language.en.label` | `English` | `English` |
  | `settings.language.en.hint` | `始终显示英文（逐步完善中）` | `Always use English (still being completed)` |

- **6-B 新增 61 key**（zh 值 = 迁移前源码字面量逐字一致 → 中文 20 场景 0 差异；en 无 CJK；`welcome.avatarFallback` en = `L`）：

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

- **6-C 新增 55 key**（设置壳 + 外观页 + 皮肤 / 清晰度文案；zh 值 = 迁移前源码字面量 / `copy.ts` 常量逐字一致；en 无 CJK、无撇号；占位符仅 `settings.appearance.skinCurrent` 的 `{name}`）：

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

- 约定：占位符 `{name}`（`[a-zA-Z0-9_]+`），同 key 的 zh / en 占位符集合必须一致；可数名词用成对 key `..._one` / `..._other`，调用方按 `count === 1` 选择并传 `{ n }`（不引复数据引擎）；**key 必须写全、不得动态拼接**（按值选 key 用显式映射表 / 返回字面量 key）；`settings.language.desc` 的「仍在逐步完善中」为 P0–P3 期间的如实说明，6-I（P4）前改写（会带动 05 基线重录）。
- 设置域命名约定（6-C 起 · 6-D / 6-E 沿用）：`settings.<页>.<camelCase>`（页 = `language` / `appearance` / `llm` / `agent` / `semantic` / `storage` / `about`）；section 标题 `…Section`；说明 `…Desc`；细节 `…Detail`；选项 `.label` / `.hint`；共享数据表 `settings.appearance.skin.<id>.{name,hint}` / `settings.appearance.thumb.<id>.{label,hint}`。

#### 6-D 新增 215 key（大模型页 + AI 助手接入页 + `llmHint`）

**A. `llm.hint.*`（9，`lib/llmHint.ts`）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `llm.hint.not_configured` | `还没启用大模型或没填 API Key，去「设置 → 大模型」配一下` | `No model is enabled or no API key is set. Configure one in Settings → AI models.` |
| `llm.hint.auth` | `API Key 无效或没有权限，去设置里换一把` | `The API key is invalid or lacks permission. Replace it in Settings.` |
| `llm.hint.rate_limit` | `服务商限流了，等一会儿再试` | `The provider is rate-limiting requests. Try again in a moment.` |
| `llm.hint.timeout` | `这次等太久了，可以调大超时或换个小一点的模型` | `This took too long. Increase the timeout or pick a smaller model.` |
| `llm.hint.network` | `网络不通，检查代理或接口地址` | `Network unreachable. Check the proxy or the endpoint URL.` |
| `llm.hint.bad_request` | `请求被服务商拒绝了，可能是这个模型不支持看图` | `The provider rejected the request. This model may not support vision.` |
| `llm.hint.bad_response` | `模型返回的内容格式不对，再试一次通常就好` | `The model returned malformed content. Trying again usually works.` |
| `llm.hint.cancelled` | `这次调用被取消了` | `This call was cancelled.` |
| `llm.hint.quota_exceeded` | `今日 AI 额度已用完，明天自动恢复；也可在「设置 → 大模型 → 用量与限额」调高上限` | `The AI quota for today is used up and resets tomorrow. You can also raise the limit in Settings → AI models → Usage and limits.` |

**B. 能力标题与短描述（10，`llmText.ts` 映射）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.capability.quality.title` | `照片质量评分` | `Photo quality score` |
| `settings.llm.capability.advice.title` | `后期优化建议` | `Editing suggestions` |
| `settings.llm.capability.smartFilter.title` | `智能筛选` | `Smart filter` |
| `settings.llm.capability.socratic.title` | `读片对话` | `Photo Q&A` |
| `settings.llm.capability.autoTag.title` | `AI 分类（自定义模型）` | `AI tagging (custom model)` |
| `settings.llm.capability.quality.short` | `给构图、曝光、色彩、清晰度打分并写一句总评。` | `Scores composition, exposure, color and sharpness, with a one-line overall comment.` |
| `settings.llm.capability.advice.short` | `针对一张照片给出修图方向、参数调整和风格参考。` | `Suggests editing directions, parameter tweaks and style references for a photo.` |
| `settings.llm.capability.smartFilter.short` | `用一句话描述想挑什么图，AI 从一批里选出来并说明理由。` | `Describe what you want in one sentence; AI picks matching photos from a batch and explains why.` |
| `settings.llm.capability.socratic.short` | `对着照片提问，AI 先反问引导，最多两轮再讲解。` | `Ask about a photo; AI leads with counter-questions for up to two rounds, then explains.` |
| `settings.llm.capability.autoTag.short` | `让当前模型判断照片属于哪个类目；默认分类仍走本机零样本。` | `Lets the current model assign a category; default tagging still uses local zero-shot.` |

**C. `LlmPanel`（11）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.purpose` | `给拾帧内部的 AI 能力配置模型服务；默认关闭，只有你点 AI 按钮才会调用。` | `Configure model services for built-in AI. Off by default; only used when you click an AI button.` |
| `settings.llm.serviceSection` | `模型服务` | `Model services` |
| `settings.llm.keyEncrypted` | `密钥由系统加密保存` | `Keys are encrypted by the system` |
| `settings.llm.keyEncryptionUnavailable` | `系统加密不可用` | `System encryption unavailable` |
| `settings.llm.loadingConfig` | `读取配置中…` | `Loading configuration…` |
| `settings.llm.enableLabel` | `启用 AI 能力（本机或自定义模型）` | `Enable AI features (local or custom models)` |
| `settings.llm.mainSwitchDesc` | `默认关闭。关闭后相册里不出现 AI 按钮，也不会联网；开启后只有你点 AI 按钮才会调用。` | `Off by default. When off, no AI buttons appear in the library and nothing connects to the network; when on, calls happen only when you click an AI button.` |
| `settings.llm.mainSwitchTip` | `本机模型不联网，外部模型才会发送图片。` | `Local models stay offline; only external models send photos.` |
| `settings.llm.toggleOff` | `关闭大模型能力` | `Turn off AI features` |
| `settings.llm.toggleOn` | `开启大模型能力` | `Turn on AI features` |
| `settings.llm.encryptionBlocked` | `系统加密不可用，已拒绝保存明文密钥；请先在系统里启用凭据保护。` | `System encryption is unavailable, so plaintext keys were refused. Enable credential protection in your system first.` |

**D. `LlmModelsSection`（19）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.noModels` | `还没有模型，点下面的「添加模型」加一个。` | `No models yet. Click "Add model" below to add one.` |
| `settings.llm.badgeDefault` | `默认` | `Default` |
| `settings.llm.visionOk` | `视觉 ✓` | `Vision ✓` |
| `settings.llm.visionUnavailable` | `视觉不可用` | `No vision` |
| `settings.llm.localUnmetered` | `本机 · 不计额度` | `Local · unmetered` |
| `settings.llm.externalMetered` | `外部 · 计入额度` | `External · metered` |
| `settings.llm.noKeyNeeded` | `无需 Key` | `No key needed` |
| `settings.llm.keySaved` | `已存 Key` | `Key saved` |
| `settings.llm.keyMissing` | `未存 Key` | `No key` |
| `settings.llm.testing` | `测试中…` | `Testing…` |
| `settings.llm.test` | `测试` | `Test` |
| `settings.llm.testTitle` | `先测文本，再发一张 32×32 照片确认能不能看图` | `Tests text first, then sends a 32×32 photo to check vision` |
| `settings.llm.setDefault` | `设为默认` | `Set as default` |
| `settings.llm.edit` | `编辑` | `Edit` |
| `settings.llm.delete` | `删除` | `Delete` |
| `settings.llm.modelNameEmpty` | `未填模型名` | `No model name` |
| `settings.llm.externalHttpsWarn` | `外部模型必须使用 https；http 只允许本机回环地址。` | `External models must use https; http is allowed only for local loopback addresses.` |
| `settings.llm.testResult` | `{message}（{ms} ms）` | `{message} ({ms} ms)` |
| `settings.llm.addModel` | `+ 添加模型` | `+ Add model` |

**E. `LlmModelForm`（26）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.custom` | `自定义` | `Custom` |
| `settings.llm.vendorProtocol` | `厂商：{vendor} · 协议：{protocol}` | `Vendor: {vendor} · Protocol: {protocol}` |
| `settings.llm.protocolOpenai` | `OpenAI 兼容` | `OpenAI-compatible` |
| `settings.llm.presetLabel` | `厂商预设` | `Vendor preset` |
| `settings.llm.displayNameLabel` | `显示名称` | `Display name` |
| `settings.llm.displayNamePlaceholder` | `例如 DeepSeek V3` | `e.g. DeepSeek V3` |
| `settings.llm.modelNameLabel` | `模型名` | `Model name` |
| `settings.llm.modelNamePlaceholder` | `例如 gpt-4o-mini / qwen-vl-max` | `e.g. gpt-4o-mini / qwen-vl-max` |
| `settings.llm.baseUrlLabel` | `接口地址` | `Endpoint URL` |
| `settings.llm.timeoutLabel` | `超时（秒）` | `Timeout (seconds)` |
| `settings.llm.temperatureLabel` | `回答灵活度（留空用推荐值）` | `Response flexibility (blank uses recommended)` |
| `settings.llm.temperatureDesc` | `越低越稳定，越高越有变化；评分与后期建议这类场景建议保持较低灵活度。` | `Lower is more consistent, higher is more varied; scoring and editing advice work best at lower flexibility.` |
| `settings.llm.temperaturePlaceholder` | `评分 0.2 / 研读 0.65` | `Scoring 0.2 / Study 0.65` |
| `settings.llm.maxTokensLabel` | `单次回答长度上限（留空用推荐值）` | `Max response length (blank uses recommended)` |
| `settings.llm.maxTokensDesc` | `限制模型一次最多生成多少内容；不是照片数量，也不是固定生成字数。` | `Caps how much a model generates in one reply; it is not a photo count or a fixed word count.` |
| `settings.llm.maxTokensPlaceholder` | `评分 400 / 建议 800` | `Scoring 400 / Advice 800` |
| `settings.llm.visionCheck` | `能看图` | `Can view images` |
| `settings.llm.jsonModeCheck` | `支持 JSON 模式` | `Supports JSON mode` |
| `settings.llm.keySavedPlaceholder` | `已保存 {hint}` | `Saved {hint}` |
| `settings.llm.keyPastePlaceholder` | `粘贴 API Key` | `Paste API key` |
| `settings.llm.save` | `保存` | `Save` |
| `settings.llm.clear` | `清除` | `Clear` |
| `settings.llm.localNoKeyNote` | `本机模型不需要 API Key；照片不会离开本机。` | `Local models do not need an API key; photos never leave this computer.` |
| `settings.llm.keyAfterSaveNote` | `保存模型后，可在编辑表单里粘贴 API Key。` | `After saving the model, you can paste its API key in the edit form.` |
| `settings.llm.cancel` | `取消` | `Cancel` |
| `settings.llm.saveModel` | `保存模型` | `Save model` |

**F. `LlmCapabilitiesSection`（17）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.routeSection` | `功能分配` | `Feature routing` |
| `settings.llm.routeNote` | `默认全部跟随默认模型；可以给单个功能换成本机或外部模型。看不了图的模型会被标出来。` | `Everything follows the default model by default; individual features can use a local or external model. Models that cannot view images are marked.` |
| `settings.llm.followDefault` | `跟随默认` | `Follow default` |
| `settings.llm.routeOption` | `{name}（{locality}）{suffix}` | `{name} ({locality}){suffix}` |
| `settings.llm.localityLocal` | `本机` | `Local` |
| `settings.llm.localityExternal` | `外部` | `External` |
| `settings.llm.routeNoVision` | ` · 无视觉` | ` · no vision` |
| `settings.llm.maxItemsSuffix` | ` · 一次最多 {n} 张` | ` · up to {n} photos at a time` |
| `settings.llm.autoTagRouteTip` | `这里的路由只影响自定义模型分类；默认分类仍走本机零样本。` | `This routing only affects custom-model tagging; default tagging still uses local zero-shot.` |
| `settings.llm.currentRoute` | `当前：{name} · {locality}` | `Current: {name} · {locality}` |
| `settings.llm.routeLocal` | `本机，不计额度` | `local, unmetered` |
| `settings.llm.routeExternal` | `外部，计入额度` | `external, metered` |
| `settings.llm.routeKeyMissing` | ` · 未存 Key` | ` · no key` |
| `settings.llm.visionBlocked` | `「{name}」看不了图，这个功能会不可用` | `"{name}" cannot view images, so this feature is unavailable` |
| `settings.llm.routeAria` | `{name} 路由` | `{name} routing` |
| `settings.llm.capabilityOff` | `关闭这个能力` | `Turn off this feature` |
| `settings.llm.capabilityOn` | `开启这个能力` | `Turn on this feature` |

**G. `LlmAdvancedSection`（24）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.dataDestTitle` | `能力与数据去向` | `Features and data destinations` |
| `settings.llm.dataDest.local` | `语义搜图 / 找相似、人像识别：本机运行，不上传。` | `Semantic search / similar photos, portrait detection: runs locally, nothing uploaded.` |
| `settings.llm.dataDest.autoTag` | `自动归类：默认本机零样本；自定义模型会上传图片，最多 12 张。` | `Auto-categorization: local zero-shot by default; custom models upload up to 12 photos.` |
| `settings.llm.dataDest.llm` | `评分 / 建议 / 筛选 / 研读：跟随上面的模型分配；本机不上传，外部会计入额度。` | `Scoring / advice / filter / study: follows the model routing above; local never uploads, external counts toward the quota.` |
| `settings.llm.dataOutLabel` | `☁️ 会外发` | `☁️ Sent out` |
| `settings.llm.dataOutBody` | `：上面这四项能力会把你配置的服务商调用起来，图片会发给该服务商。` | `: these four features call the provider you configured, and photos are sent to that provider.` |
| `settings.llm.dataLocalLabel` | `🖥 只在本机` | `🖥 Local only` |
| `settings.llm.dataLocalBody` | `：{note}` | `: {note}` |
| `settings.llm.chainLocalNote` | `语义搜图、自动归类与人像识别用的是本地模型，照片不会离开这台电脑。` | `Semantic search, auto-categorization and portrait detection use local models; photos never leave this computer.` |
| `settings.llm.quotaSection` | `用量阈值` | `Usage thresholds` |
| `settings.llm.softPerBatchLabel` | `单次提醒（张）` | `Per-batch warning (photos)` |
| `settings.llm.softDailyLabel` | `今日提醒（张）` | `Daily warning (photos)` |
| `settings.llm.hardDailyLabel` | `今日上限（张）` | `Daily limit (photos)` |
| `settings.llm.loadingUsage` | `正在读取用量…` | `Loading usage…` |
| `settings.llm.quotaNote` | `只统计外部服务调用；本机语义搜图、分类、人像识别与本机部署的模型不计入。达到今日上限后，需等到明天 0 点或点「重置今日用量」。` | `Counts external provider calls only; local semantic search, categorization, portrait detection and self-hosted models are not counted. Once the daily limit is reached, wait until midnight or click "Reset usage today".` |
| `settings.llm.cacheDetailTitle` | `各能力缓存明细` | `Cache details by feature` |
| `settings.llm.cacheRow` | `{title} · {entries} 条 / 命中 {hits} 次` | `{title} · {entries} entries / {hits} hits` |
| `settings.llm.cacheEmpty` | `暂无各能力缓存明细。` | `No per-feature cache entries yet.` |
| `settings.llm.loadingCache` | `正在读取缓存…` | `Loading cache…` |
| `settings.llm.cacheNote` | `同一张照片重复评分、生成建议会复用上次结果，不重复扣费。修改照片或切换模型后自动失效。加到批量评分时按整批组合匹配，换一批照片会重新请求。` | `Repeated scoring or advice on the same photo reuses the cached result without extra charges. Editing the photo or switching models invalidates it. Batch scoring matches the whole batch; a different batch triggers a new request.` |
| `settings.llm.chainNote` | `支持 OpenAI 兼容接口与 Anthropic。请求在主进程发出，界面拿不到密钥和原图。` | `Works with OpenAI-compatible endpoints and Anthropic. Requests are sent from the main process; the interface never sees keys or originals.` |
| `settings.llm.lastCall` | `上次调用：{status} · {ms} ms` | `Last call: {status} · {ms} ms` |
| `settings.llm.callOk` | `成功` | `Succeeded` |
| `settings.llm.callFailed` | `失败` | `Failed` |

**H. `LlmUsageSummary`（6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.usageSection` | `用量与限额` | `Usage and limits` |
| `settings.llm.circuitOpen` | `已熔断，稍后自动恢复` | `Paused after failures — resumes automatically` |
| `settings.llm.usedToday` | `今日已用` | `Used today` |
| `settings.llm.usedOf` | `{used} / {hard} 张` | `{used} / {hard} photos` |
| `settings.llm.usageProgress` | `今日 AI 用量` | `AI usage today` |
| `settings.llm.resetUsage` | `重置今日用量` | `Reset usage today` |

**I. `LlmCacheSummary`（5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.cacheSection` | `结果缓存` | `Result cache` |
| `settings.llm.cacheSaved` | `命中省下 {n} 次调用` | `{n} calls saved by cache hits` |
| `settings.llm.cacheLine` | `已缓存 {entries} 条 · 命中 {hits} 次` | `Cached: {entries} entries · {hits} hits` |
| `settings.llm.clearing` | `清理中…` | `Clearing…` |
| `settings.llm.clearCache` | `清除缓存` | `Clear cache` |

**J. `useLlmSettings`（10）+ `useLlmUsage`（3）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.llm.modelNameRequired` | `模型名称不能为空` | `Model name cannot be empty` |
| `settings.llm.deleteModelTitle` | `删除模型「{name}」？` | `Delete model "{name}"?` |
| `settings.llm.deleteModelBody` | `这些功能正在使用它：{names}。删除后会回退到默认模型。` | `These features use it: {names}. After deletion they fall back to the default model.` |
| `settings.llm.listSeparator` | `、` | `, ` |
| `settings.llm.modelUpdated` | `模型已更新` | `Model updated` |
| `settings.llm.modelAdded` | `模型已添加` | `Model added` |
| `settings.llm.modelDeleted` | `已删除模型` | `Model deleted` |
| `settings.llm.defaultSet` | `已设为默认模型` | `Set as default model` |
| `settings.llm.keySavedMsg` | `API Key 已保存` | `API key saved` |
| `settings.llm.keyClearedMsg` | `已清除 API Key` | `API key cleared` |
| `settings.llm.cacheCleared` | `已清理 {n} 条` | `Cleared {n} entries` |
| `settings.llm.cacheAlreadyEmpty` | `缓存本来就是空的` | `The cache was already empty` |
| `settings.llm.cacheClearFailed` | `清理失败，请稍后再试` | `Failed to clear, try again later` |

**K. `settings.agent.*` · 文案组（42）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.agent.pageTitle` | `让 AI 助手管理图库` | `Let AI assistants manage your library` |
| `settings.agent.intro` | `这里可以让 Trae、WorkBuddy、Codex 等 AI 助手直接查找和整理你的图库。注意：这和「大模型」设置页是两回事——大模型页配置的是拾帧内部 AI 能力用的模型；本页只控制外部助手能访问图库的哪些内容。` | `This page lets AI assistants like Trae, WorkBuddy and Codex search and organize your library. Note: this is separate from the "AI models" settings page — that page configures models for the built-in AI of Framepick; this page only controls what external assistants can access in your library.` |
| `settings.agent.enableLabel` | `允许外部助手连接拾帧` | `Allow external assistants to connect to Framepick` |
| `settings.agent.enableDesc` | `打开后，已支持 MCP 的 AI 助手可以查找和查看你的图库；关闭时不监听任何连接。需要先在拾帧里打开一个图库，连接才生效。` | `When on, MCP-capable assistants can search and view your library; when off, nothing listens for connections. A library must be open in Framepick for the connection to work.` |
| `settings.agent.writeLabel` | `允许整理照片信息` | `Allow organizing photo info` |
| `settings.agent.writeDesc` | `允许助手修改星级、旗标、标签、文件夹归属、备注和智能文件夹。这些改动只记录在图库索引里，不会改动磁盘原图，也不能用撤销键回退。` | `Lets assistants change ratings, flags, tags, folder membership, notes and smart folders. These changes are recorded only in the library index; original files on disk are never touched, and they cannot be undone with the undo key.` |
| `settings.agent.writeOffNotice` | `当前仅可查看和搜索；整理类操作会被拒绝。` | `Currently view and search only; organizing actions will be rejected.` |
| `settings.agent.boundary` | `共 13 个工具：7 个只读 + 6 个整理。只改图库索引（星级、旗标、标签、文件夹归属、备注、智能文件夹），不动磁盘原图、不写 XMP、不进撤销栈，每次调用记入审计。不提供导入、同步、删除、导出、文件读写与大模型调用。` | `13 tools in total: 7 read-only + 6 organizing. Only the library index changes (ratings, flags, tags, folder membership, notes, smart folders); originals on disk are untouched, XMP is not written, nothing enters the undo stack, and every call is audited. No import, sync, delete, export, file I/O or model calls.` |
| `settings.agent.emptyAudit` | `还没有 AI 助手调用记录。连接成功后，这里会显示最近 20 条调用。` | `No assistant calls yet. Once connected, the last 20 calls will show up here.` |
| `settings.agent.client.trae.name` | `Trae` | `Trae` |
| `settings.agent.client.trae.text` | `在 Trae 的 MCP / 工具配置中粘贴高级设置里的配置片段，保存后重启连接。` | `Paste the snippet from Advanced settings into the MCP / tools configuration of Trae, save and restart the connection.` |
| `settings.agent.client.workbuddy.name` | `WorkBuddy` | `WorkBuddy` |
| `settings.agent.client.workbuddy.text` | `在 WorkBuddy 的 MCP 配置中粘贴同一段配置片段，保存后重启连接。` | `Paste the same snippet into the MCP configuration of WorkBuddy, save and restart the connection.` |
| `settings.agent.client.codex.name` | `Codex` | `Codex` |
| `settings.agent.client.codex.text` | `按 Codex 自身的配置格式接入；本页片段可作为参数来源，格式需要转换。` | `Connect using the configuration format of Codex itself; the snippet on this page can serve as the source of parameters, but the format needs converting.` |
| `settings.agent.client.other.name` | `其他支持 MCP 的客户端` | `Other MCP-capable clients` |
| `settings.agent.client.other.text` | `均可使用同一段片段；要求客户端能以 ELECTRON_RUN_AS_NODE=1 启动桥进程（片段内已带该环境变量）。` | `The same snippet works for all of them; the client must be able to start the bridge process with ELECTRON_RUN_AS_NODE=1 (the snippet already includes this variable).` |
| `settings.agent.oldKeyNote` | `0.10.0 以前的旧配置（键名 cunzhao）需要重新复制一次片段；0.10.0 起配置键名为 framepick。` | `Configurations older than 0.10.0 (key name cunzhao) need the snippet copied again; since 0.10.0 the config key is framepick.` |
| `settings.agent.localNote` | `连接只在这台电脑内部通信，不经过互联网；关闭开关后不再监听任何连接。` | `The connection stays inside this computer and never goes over the internet; turning the switch off stops listening entirely.` |
| `settings.agent.portTokenNote` | `端口与 token 每次启动都会重新生成，客户端配置不用改；token 不显示在界面上。` | `The port and token are regenerated on every launch; client configuration needs no changes. The token is never shown in the interface.` |
| `settings.agent.switchMachineNote` | `片段里包含本机应用安装路径；把配置复制到另一台电脑前，需要在那台电脑上重新打开本页复制片段，路径不能照抄。` | `The snippet contains the app install path on this computer; before copying the config to another computer, open this page there and copy the snippet again — the path cannot be reused.` |
| `settings.agent.writeConfirmTitle` | `允许 AI 助手整理照片信息？` | `Allow AI assistants to organize photo info?` |
| `settings.agent.writeConfirmBody` | `开启后外部 AI 助手可以修改 6 类图库信息。只改图库索引，不动磁盘原图、不写 XMP、不进撤销栈；每次调用记审计。移除标签 / 覆盖备注 / 保存或覆盖智能文件夹这类破坏性操作还会每次在应用内单独确认。` | `When on, external AI assistants can change 6 kinds of library info. Only the library index changes; originals on disk are untouched, XMP is not written, nothing enters the undo stack, and every call is audited. Destructive actions such as removing tags, overwriting notes, or saving/overwriting smart folders are confirmed separately in the app every time.` |
| `settings.agent.writeItem.tags` | `标签` | `Tags` |
| `settings.agent.writeItem.rating` | `星级` | `Rating` |
| `settings.agent.writeItem.flag` | `旗标` | `Flag` |
| `settings.agent.writeItem.folder` | `文件夹归属` | `Folder membership` |
| `settings.agent.writeItem.note` | `备注` | `Note` |
| `settings.agent.writeItem.smartFolder` | `智能文件夹` | `Smart folder` |
| `settings.agent.writeConfirmCancel` | `取消` | `Cancel` |
| `settings.agent.writeConfirmOk` | `确认开启` | `Turn on` |
| `settings.agent.auditExport` | `导出审计日志…` | `Export audit log…` |
| `settings.agent.auditExported` | `已导出到 {path}（{size} · {count} 条）` | `Exported to {path} ({size} · {count} entries)` |
| `settings.agent.auditExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.agent.error.disabled` | `接入总开关没有开启` | `The access switch is off` |
| `settings.agent.error.forbidden` | `整理权限没有开启，只读模式下写操作会被拒绝` | `Organizing permission is off; write actions are rejected in read-only mode` |
| `settings.agent.error.unknown_tool` | `客户端请求了不存在的工具` | `The client requested a tool that does not exist` |
| `settings.agent.error.invalid_params` | `参数不符合工具要求` | `Parameters do not match the tool requirements` |
| `settings.agent.error.not_found` | `找不到对应的照片、标签或文件夹` | `Photo, tag or folder not found` |
| `settings.agent.error.timeout` | `工具执行超时` | `The tool timed out` |
| `settings.agent.error.internal` | `拾帧内部处理出错` | `Internal Framepick error` |
| `settings.agent.error.confirm_denied` | `破坏性操作没有在应用内确认（被拒绝、超时或未打开窗口）` | `The destructive action was not confirmed in the app (denied, timed out or no window open)` |

**L. `settings.agent.*` · 其余（33 = agentConnection 5 + AgentPanel 19 + AgentAuditSection 3 + useAgentAccess 6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.agent.connDisabled` | `未开放外部连接` | `External connections are off` |
| `settings.agent.connNoLibrary` | `已开启，但需要先打开一个图库` | `On, but a library needs to be open first` |
| `settings.agent.connReadyIdle` | `本机连接已就绪 · 还没有调用记录` | `Local connection ready · no calls yet` |
| `settings.agent.connReadyLast` | `本机连接已就绪 · 最近一次成功调用：{time} {tool}` | `Local connection ready · last successful call: {time} {tool}` |
| `settings.agent.callFailed` | `调用失败` | `Call failed` |
| `settings.agent.purpose` | `控制外部 AI 助手连接拾帧图库的开关、权限与接入方式。` | `Controls switches, permissions and setup for external AI assistants connecting to your library.` |
| `settings.agent.readingStatus` | `正在读取连接状态…` | `Reading connection status…` |
| `settings.agent.loading` | `正在读取…` | `Loading…` |
| `settings.agent.toggleEnableOff` | `关闭 AI 助手接入` | `Turn off assistant access` |
| `settings.agent.toggleEnableOn` | `开启 AI 助手接入` | `Turn on assistant access` |
| `settings.agent.toggleWriteToReadonly` | `改为只读` | `Switch to read-only` |
| `settings.agent.toggleWriteOn` | `允许整理照片信息（会改图库索引）` | `Allow organizing photo info (changes the library index)` |
| `settings.agent.clientsSection` | `客户端入口` | `Client setup` |
| `settings.agent.snippetTitle` | `MCP 配置片段` | `MCP configuration snippet` |
| `settings.agent.snippetNote` | `把这段 JSON 粘贴到支持 MCP 的客户端配置里。网关端口与 token 每次启动都会重新生成，客户端配置不用改。` | `Paste this JSON into the configuration of an MCP-capable client. The gateway port and token are regenerated on every launch; the client config needs no changes.` |
| `settings.agent.snippetGenerating` | `正在生成配置…` | `Generating configuration…` |
| `settings.agent.copied` | `已复制` | `Copied` |
| `settings.agent.copySnippet` | `复制配置` | `Copy snippet` |
| `settings.agent.loopbackNote` | `只在本机回环通信（127.0.0.1），不经过网络` | `Loopback only (127.0.0.1) — never goes over the network` |
| `settings.agent.oldKeyPrefix` | `旧配置提示：` | `Legacy config: ` |
| `settings.agent.localPrefix` | `本机通信：` | `Local traffic: ` |
| `settings.agent.portTokenPrefix` | `端口与 token：` | `Port and token: ` |
| `settings.agent.switchMachinePrefix` | `换机说明：` | `Moving computers: ` |
| `settings.agent.errorCodesNote` | `审计与连接错误会显示成人话；原始错误码保留在这里备查：` | `Audit and connection errors are shown in plain language; the raw error codes are kept here for reference:` |
| `settings.agent.recentSection` | `最近调用` | `Recent calls` |
| `settings.agent.auditOk` | `成功` | `OK` |
| `settings.agent.auditFail` | `失败` | `Failed` |
| `settings.agent.msgDisabled` | `已关闭 AI 助手接入，本机网关已停止监听` | `Assistant access turned off; the local gateway stopped listening` |
| `settings.agent.msgEnabledWrite` | `已开启 AI 助手接入（允许整理照片信息）` | `Assistant access turned on (organizing photo info allowed)` |
| `settings.agent.msgEnabledReadonly` | `已开启 AI 助手接入（只读）：写工具会被拒绝` | `Assistant access turned on (read-only): write tools will be rejected` |
| `settings.agent.saveFailed` | `保存失败：{message}` | `Save failed: {message}` |
| `settings.agent.notifyCopied` | `已复制 MCP 配置片段` | `MCP configuration snippet copied` |
| `settings.agent.notifyCopyFailed` | `复制失败：{message}` | `Copy failed: {message}` |


#### 6-E 新增 254 key（语义搜图页 + 存储位置页 + 关于页 + `metricsView` + 限档）

> 落在 `zh/settings-data.ts` / `en/settings-data.ts`（§3.1 A–N 顺序）。注：`settings.about.metricsLaunches` 的 en 实际实现为 `Launches {total} · active days {activeDays} · D1 return {d1} · D7 return {d7}`（表行 `D7 {d7}` 为笔误，实现与 §3.1 场景 / §3.4 期望串一致）。

**A. `settings.semantic.*` · 文案（原 `copy.ts` 的 `SEMANTIC_*` 12 个常量）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.purpose` | `管理本机语义模型、人像检测与自动归类范围。` | `Manage on-device semantic models, portrait detection and auto-categorization scope.` |
| `settings.semantic.modelDesc` | `语义搜图与找相似用本机模型完成，照片不上传。` | `Semantic search and similar-photo lookup run on a local model; photos are never uploaded.` |
| `settings.semantic.modelDetail` | `换模型不会删旧索引，但要重建后才能搜图和分类。SigLIP 2 的中文分类实测更弱，建议先小范围对比。` | `Switching models keeps the old index, but a new index is needed before searching and categorizing. In our tests SigLIP 2 categorizes Chinese prompts less accurately; compare on a small set first.` |
| `settings.semantic.portraitDesc` | `不导入也能用人像工作台：跑过一次「自动归类」后，会按「人像」类目做粗筛；导入专用检测模型后判断更精确。` | `The portrait workspace works even without an import: once auto-tagging has run, it pre-filters by the "Portrait" category; importing the dedicated model makes detection more precise.` |
| `settings.semantic.portraitScope` | `人像检测只筛选并使用 person（人像）类结果，不做 person 之外的其他类别识别；即使模型权重支持更多类别，也不会扩展产品功能范围，上传其他模型同样只取 person 类结果。` | `Portrait detection only filters and uses the person class. It does not recognize any class other than person; even if a model supports more classes, the feature scope stays the same, and other imported models also use only the person class.` |
| `settings.semantic.autoIndexDesc` | `空闲且插电后自动开始，你一操作就暂停。` | `Starts automatically when idle and plugged in; pauses as soon as you start working.` |
| `settings.semantic.autoIndexDetail` | `插电且空闲 2 分钟后开始，每批 16 张，只占 2 个 CPU 线程；手动点侧栏「语义搜图」会一次跑完剩余的，随时可以停。` | `Starts after 2 minutes idle while plugged in, 16 photos per batch, using only 2 CPU threads. Clicking "Semantic search" in the sidebar runs the rest in one pass, and you can stop it anytime.` |
| `settings.semantic.categoryDesc` | `管理自动归类使用的摄影分类。` | `Manage the photography categories used for auto-tagging.` |
| `settings.semantic.categoryDetail` | `类目按图库隔离，上限 30 个、名称最多 12 字；改名会同步已有标注；删除只删配置与自动关联，手动打的同名标签保留；至少要保留一个类目。` | `Categories are stored per library: up to 30, names up to 12 characters. Renaming updates existing auto-tags; deleting removes only the config and auto-tag associations while manual tags with the same name stay; at least one category must remain.` |
| `settings.semantic.scopeDesc` | `只处理达到这个星级的照片，没标星的算不达标；选「全部照片」就不限星级。` | `Only photos at or above this rating are processed; unrated photos do not qualify. Choose "All photos" for no rating limit.` |
| `settings.semantic.scopeFolderDesc` | `不选就是所有文件夹；选了以后，只有这些文件夹里的照片能用到 AI。` | `With none selected, all folders are included; once selected, only photos in those folders can use AI.` |
| `settings.semantic.scopeVisibleDesc` | `范围内的照片才会出现 AI 按钮；已有的评分和笔记照常能看。` | `AI buttons appear only on photos in scope; existing scores and notes remain visible as usual.` |

**B. `SemanticPanel`（29）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.modelSection` | `语义模型` | `Semantic models` |
| `settings.semantic.badgeActive` | `使用中` | `In use` |
| `settings.semantic.badgeNotDownloaded` | `未下载` | `Not downloaded` |
| `settings.semantic.modelMeta` | `{size} · {dim} 维` | `{size} · {dim} dimensions` |
| `settings.semantic.metaZh` | `中文` | `Chinese` |
| `settings.semantic.metaSpeed` | `速度` | `Speed` |
| `settings.semantic.metaBestFor` | `适合` | `Best for` |
| `settings.semantic.indexedCount` | `已索引 {indexed}/{total}` | `Indexed {indexed}/{total}` |
| `settings.semantic.useThisModel` | `切换使用` | `Use this model` |
| `settings.semantic.downloading` | `下载中…` | `Downloading…` |
| `settings.semantic.downloadAndUse` | `下载并使用` | `Download and use` |
| `settings.semantic.loading` | `正在读取…` | `Loading…` |
| `settings.semantic.portraitSection` | `人像检测模型` | `Portrait detection model` |
| `settings.semantic.badgeReady` | `已就绪` | `Ready` |
| `settings.semantic.badgeNotImported` | `未导入` | `Not imported` |
| `settings.semantic.portraitHint` | `可选 · 约 43 MB` | `Optional · about 43 MB` |
| `settings.semantic.processing` | `处理中…` | `Working…` |
| `settings.semantic.chooseFile` | `选择文件` | `Choose file` |
| `settings.semantic.remove` | `移除` | `Remove` |
| `settings.semantic.portraitFileMeta` | `.onnx · 43,102,531 字节` | `.onnx · 43,102,531 bytes` |
| `settings.semantic.autoIndexSection` | `自动索引` | `Auto indexing` |
| `settings.semantic.autoIndexLabel` | `空闲时自动建立索引` | `Build index automatically while idle` |
| `settings.semantic.autoIndexToggleOff` | `关闭空闲时自动建立索引` | `Turn off idle auto indexing` |
| `settings.semantic.autoIndexToggleOn` | `开启空闲时自动建立索引` | `Turn on idle auto indexing` |
| `settings.semantic.modelDetailTitle` | `语义模型细节` | `Semantic model details` |
| `settings.semantic.portraitScopeTitle` | `人像检测范围与模型来源` | `Portrait detection scope and model source` |
| `settings.semantic.portraitSourceNote` | `需要的话可以从 Xenova/detr-resnet-50 的 onnx/model_quantized.onnx 获取，放到本机任意位置后在这里选择即可。` | `If needed, download onnx/model_quantized.onnx from Xenova/detr-resnet-50, put it anywhere on this computer, and choose it here.` |
| `settings.semantic.autoIndexDetailTitle` | `自动索引细节` | `Auto indexing details` |
| `settings.semantic.categoryDetailTitle` | `分类类目细节` | `Category details` |

**C. 嵌入模型元数据（`semanticText.ts` 映射，8）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.model.chineseClip.note` | `中文原生、体积小；语义检索稳，零样本分类一般` | `Native Chinese model, small download; reliable semantic search, average zero-shot classification` |
| `settings.semantic.model.chineseClip.zhStrength` | `强` | `Strong` |
| `settings.semantic.model.chineseClip.speed` | `快` | `Fast` |
| `settings.semantic.model.chineseClip.bestFor` | `中文物体 / 场景` | `Chinese objects / scenes` |
| `settings.semantic.model.siglip2.note` | `多语言，通用基准更强；本地图库实测中文类目弱于 Chinese-CLIP，建议只做对比` | `Multilingual, stronger on general benchmarks; on local libraries its Chinese categories are weaker than Chinese-CLIP, so use it for comparison only` |
| `settings.semantic.model.siglip2.zhStrength` | `弱` | `Weak` |
| `settings.semantic.model.siglip2.speed` | `中` | `Medium` |
| `settings.semantic.model.siglip2.bestFor` | `多语言 / 零样本分类` | `Multilingual / zero-shot classification` |

**D. `SemanticCategoriesSection`（13）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.categorySection` | `分类类目` | `Categories` |
| `settings.semantic.categoryHint` | `{count} · 按当前图库保存` | `{count} · saved per library` |
| `settings.semantic.categoryNameAria` | `新类目名` | `New category name` |
| `settings.semantic.save` | `保存` | `Save` |
| `settings.semantic.cancel` | `取消` | `Cancel` |
| `settings.semantic.rename` | `改名` | `Rename` |
| `settings.semantic.delete` | `删除` | `Delete` |
| `settings.semantic.categoryKeepOneTitle` | `至少要保留一个类目` | `Keep at least one category` |
| `settings.semantic.categoryDeleteTitle` | `删除类目` | `Delete category` |
| `settings.semantic.categoryPlaceholder` | `新类目名（最多 {max} 字）` | `New category name (up to {max} characters)` |
| `settings.semantic.categoryLimitTitle` | `最多 {max} 个类目` | `Up to {max} categories` |
| `settings.semantic.categoryAddTitle` | `新增类目` | `Add category` |
| `settings.semantic.add` | `新增` | `Add` |

**E. `SemanticScopeSection`（12）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.scopeSection` | `AI 作用的照片` | `Photos AI applies to` |
| `settings.semantic.scopeAllPhotos` | `全部照片` | `All photos` |
| `settings.semantic.scopeSummary` | `当前有 {count}在范围内（星级：{rating}；文件夹：{folders}）` | `{count} in scope (rating: {rating}; folders: {folders})` |
| `settings.semantic.scopeCount` | `{matched} / {total} 张` | `{matched} / {total} photos` |
| `settings.semantic.scopeRatingAtLeast` | `≥ {n} 星` | `≥ {n} stars` |
| `settings.semantic.scopeRatingAny` | `不限` | `Any` |
| `settings.semantic.scopeFolderCount` | `{count} 个` | `{count} selected` |
| `settings.semantic.scopeFolderAll` | `全部` | `All` |
| `settings.semantic.scopeFolderSection` | `文件夹范围` | `Folder scope` |
| `settings.semantic.scopeAllFolders` | `全部文件夹` | `All folders` |
| `settings.semantic.folderChipTitle` | `{name} · {count} 张` | `{name} · {count} photo(s)` |
| `settings.semantic.scopeNoFolders` | `还没有文件夹。先在左侧新建文件夹，就能在这里限定范围` | `No folders yet. Create one in the sidebar to limit the scope here.` |

**F. `useSemanticModels`（11）+ `useSemanticCategories`（5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.semantic.msgSwitchedRebuild` | `已切换到 {label}：旧模型索引保留，随时能切回；新模型还有 {n} 张需要重建索引，点侧栏「语义搜图」或开启「闲时自动建立」慢慢跑。` | `Switched to {label}: the old model index is kept, so you can switch back anytime. Photos still to index with the new model: {n} — click "Semantic search" in the sidebar or turn on idle auto indexing to run it in the background.` |
| `settings.semantic.msgSwitchedReady` | `已切换到 {label}：旧模型索引保留，新模型的索引已就绪。` | `Switched to {label}: the old model index is kept, and the new model index is ready.` |
| `settings.semantic.msgSwitchFailed` | `切换失败：{message}` | `Switch failed: {message}` |
| `settings.semantic.msgDownloadedSwitched` | `已下载并切换到 {label}；旧模型索引保留。点侧栏「语义搜图」或等「闲时自动建立」跑完新索引后就能用` | `Downloaded and switched to {label}. The old model index is kept. Click "Semantic search" in the sidebar or wait for idle auto indexing to finish the new index.` |
| `settings.semantic.msgDownloadFailed` | `下载失败：{message}` | `Download failed: {message}` |
| `settings.semantic.confirmSwitchTitle` | `切换到 {label}？` | `Switch to {label}?` |
| `settings.semantic.confirmSwitchBody` | `旧模型的索引会保留，但新模型需要重新建立索引才能用于搜图与自动归类。` | `The old model index is kept, but the new model needs a fresh index before it can be used for semantic search and auto-categorization.` |
| `settings.semantic.portraitImported` | `已导入，人像检测立即生效` | `Imported — portrait detection is active now` |
| `settings.semantic.confirmRemovePortraitTitle` | `移除人像检测模型？` | `Remove the portrait detection model?` |
| `settings.semantic.confirmRemovePortraitBody` | `移除后会回到自动归类的降级筛选，已有人工判定与自动归类标签不受影响。` | `After removal, portrait filtering falls back to auto-categorization tags. Existing manual decisions and auto-tag labels are not affected.` |
| `settings.semantic.portraitRemoved` | `已移除，人像工作台回到自动归类筛选` | `Removed. The portrait workspace falls back to auto-categorization filtering.` |
| `settings.semantic.confirmRemoveCategoryTitle` | `删除类目「{name}」？` | `Delete category "{name}"?` |
| `settings.semantic.confirmRemoveCategoryBodyCount` | `「{name}」下有 {count} 张自动标注照片，删除后它们会变成未分类；手动打的同名标签会保留。自动标注数据仍保留在库里。` | `Auto-tagged photos under "{name}": {count}. Deleting it makes them uncategorized; manual tags with the same name are kept. Auto-tag data stays in the library.` |
| `settings.semantic.confirmRemoveCategoryBody` | `删除后这个类目会从列表里消失；手动打的同名标签会保留。` | `The category disappears from the list; manual tags with the same name are kept.` |
| `settings.semantic.categoryRemovedWithCount` | `已删除「{name}」，{removed} 张自动标注照片显示为未分类` | `Deleted "{name}"; auto-tagged photos now uncategorized: {removed}` |
| `settings.semantic.categoryRemoved` | `已删除「{name}」` | `Deleted "{name}"` |

**G. `settings.storage.*` · 文案（原 `copy.ts` 的 `STORAGE_*` 9 个常量）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.purpose` | `管理索引与缓存位置、照片信息写入和备份恢复。` | `Manage index and cache locations, photo metadata writing, and backup and restore.` |
| `settings.storage.indexDesc` | `只移动索引和缩略图，原图不动；索引大时要等一会儿，期间不要关闭程序。` | `Only the index and thumbnails move; originals stay put. A large index takes a while — do not close the app meanwhile.` |
| `settings.storage.thumbDesc` | `高清档按需生成，清掉最划算；超过上限会自动淘汰最久没看的。原图始终不动。` | `High-res thumbnails are generated on demand, so clearing them saves the most; when over the limit the least recently viewed ones are evicted automatically. Originals are never touched.` |
| `settings.storage.thumbDetail` | `低 260px / 中 720px / 高 1440px 三档：清理高清缓存只删 1440px 档，日常浏览不受影响；全部重建会把三档全删，之后按需重新生成，首次浏览会重新生成缓存；任何清理都不动原图。` | `Three tiers: low 260px, medium 720px, high 1440px. Clearing the high-res cache removes only the 1440px tier, so everyday browsing is unaffected. Rebuilding all deletes all three tiers; they are regenerated on demand, and the first view regenerates the cache. No cleanup ever touches originals.` |
| `settings.storage.xmpDesc` | `把星级、旗标、标签、短备注写到原图旁边的 .xmp；只写人的判断，不写 AI 评分。默认关闭。` | `Writes ratings, flags, tags and short notes to an .xmp file next to the original; only human decisions are written, never AI scores. Off by default.` |
| `settings.storage.xmpDetail` | `开启后导入新照片会读取同名 XMP；已有 .xmp 文件在关闭开关后不会删除。` | `When on, importing new photos reads matching XMP files; existing .xmp files are not deleted after turning the switch off.` |
| `settings.storage.autoBackupDesc` | `自动备份只打包图库数据文件（标签、评分、备注、文件夹、堆叠），不含原图与缩略图，体积很小。` | `Auto backup packages only the library data files (tags, ratings, notes, folders, stacks), without originals or thumbnails, so it is very small.` |
| `settings.storage.configDesc` | `备份主题、布局、缩略图偏好、AI 能力开关与设备清单。API Key、图库路径和照片不会写进文件。` | `Backs up theme, layout, thumbnail preference, AI feature switches and the device list. API keys, library paths and photos are never written to the file.` |
| `settings.storage.backupBoundary` | `图库 zip 备份与从备份恢复仍在侧栏维护菜单里，设置页不重复放；XMP 导出见上方「写入照片信息」组。` | `Library zip backup and restore from backup remain in the sidebar maintenance menu, so they are not repeated here; XMP export is in the "Write photo info" group above.` |

**H. `StoragePanel`（41）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.locationSection` | `图库目录与索引缓存` | `Library folder and index cache` |
| `settings.storage.loading` | `正在读取…` | `Loading…` |
| `settings.storage.libraryDirLabel` | `图库目录（原图所在）` | `Library folder (where originals live)` |
| `settings.storage.indexDirLabel` | `索引与缓存（图库的数据文件、缩略图、预览）` | `Index and cache (library data files, thumbnails, previews)` |
| `settings.storage.changeLocation` | `更改位置…` | `Change location…` |
| `settings.storage.moving` | `移动中…` | `Moving…` |
| `settings.storage.changeLocationTitle` | `把图库的数据文件和缩略图缓存搬到别的文件夹，原图不动` | `Move the library data files and thumbnail cache to another folder; originals stay put` |
| `settings.storage.resetLocation` | `放回图库目录` | `Move back to library folder` |
| `settings.storage.thumbSection` | `缩略图缓存` | `Thumbnail cache` |
| `settings.storage.thumbCounting` | `统计中…` | `Counting…` |
| `settings.storage.tierLow` | `低 260px` | `Low 260px` |
| `settings.storage.tierMid` | `中 720px` | `Medium 720px` |
| `settings.storage.tierHigh` | `高 1440px` | `High 1440px` |
| `settings.storage.thumbCount` | `{count} 张` | `{count} photo(s)` |
| `settings.storage.highLimitLabel` | `高清上限` | `High-res limit` |
| `settings.storage.highLimitTitle` | `超过上限时自动删最久没看的高清图` | `When over the limit, automatically delete the least recently viewed high-res images` |
| `settings.storage.clearing` | `清理中…` | `Clearing…` |
| `settings.storage.clearHighThumbs` | `清理高清缓存` | `Clear high-res cache` |
| `settings.storage.clearHighTitle` | `只删 1440px 那档，日常浏览不受影响` | `Deletes only the 1440px tier; everyday browsing is unaffected` |
| `settings.storage.rebuildAll` | `全部重建` | `Rebuild all` |
| `settings.storage.rebuildAllTitle` | `三档全删，之后按需重新生成` | `Deletes all three tiers; they are regenerated on demand` |
| `settings.storage.xmpSection` | `写入照片信息（.xmp）` | `Write photo info (.xmp)` |
| `settings.storage.xmpEnableLabel` | `启用写入 .xmp` | `Enable .xmp writing` |
| `settings.storage.xmpToggleOff` | `停止写入 .xmp` | `Stop writing .xmp` |
| `settings.storage.xmpToggleOn` | `开始写入 .xmp` | `Start writing .xmp` |
| `settings.storage.xmpIgnoreLabel` | `忽略外部修改` | `Ignore external changes` |
| `settings.storage.xmpIgnoreDesc` | `Lightroom 等软件改过 .xmp 时不再提示导入，拾帧保持自己的判断。` | `When other software such as Lightroom changes .xmp files, stop prompting to import; Framepick keeps its own decisions.` |
| `settings.storage.xmpPromptRestore` | `恢复外部修改提示` | `Restore external-change prompts` |
| `settings.storage.xmpPromptIgnore` | `忽略外部修改` | `Ignore external changes` |
| `settings.storage.exportAllXmp` | `导出全部 XMP` | `Export all XMP` |
| `settings.storage.exportAllXmpTitle` | `为所有照片生成 .xmp，用于迁移到 Lightroom 等软件` | `Generate .xmp files for all photos, for migrating to Lightroom and similar software` |
| `settings.storage.checkExternal` | `检查外部修改` | `Check external changes` |
| `settings.storage.checkExternalTitle` | `检查照片信息有没有被别的软件改过` | `Check whether photo info was changed by other software` |
| `settings.storage.xmpImportNote` | `开启后导入新照片会读取同名 XMP` | `When on, importing new photos reads matching XMP files` |
| `settings.storage.xmpProgressWriting` | `正在写 XMP` | `Writing XMP` |
| `settings.storage.xmpProgressChecking` | `正在检查外部修改` | `Checking external changes` |
| `settings.storage.xmpProgressLabel` | `写入 XMP 进度` | `XMP writing progress` |
| `settings.storage.thumbDetailTitle` | `缩略图缓存细节` | `Thumbnail cache details` |
| `settings.storage.xmpDetailTitle` | `写入 .xmp 细节` | `.xmp writing details` |
| `settings.storage.autoBackupEnabled` | `自动备份已开启 · 每 {days} 天 · 保留 {keep} 份` | `Auto backup on · interval {days} day(s) · retain {keep} backup(s)` |
| `settings.storage.autoBackupDisabled` | `自动备份已关闭` | `Auto backup off` |

**I. `StorageDataSection`（8）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.dataSection` | `数据管理与备份恢复` | `Data management and backup` |
| `settings.storage.autoBackup` | `自动备份` | `Auto backup` |
| `settings.storage.autoBackupSettings` | `自动备份设置` | `Auto backup settings` |
| `settings.storage.exporting` | `导出中…` | `Exporting…` |
| `settings.storage.exportConfig` | `导出配置` | `Export config` |
| `settings.storage.importing` | `导入中…` | `Importing…` |
| `settings.storage.importConfig` | `导入配置` | `Import config` |
| `settings.storage.reloadUi` | `重新载入界面` | `Reload interface` |

**J. `THUMB_CACHE_LIMIT_OPTIONS`（`shared/thumbs.ts`，5）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.limit.unlimited` | `不限` | `Unlimited` |
| `settings.storage.limit.1gb` | `1 GB` | `1 GB` |
| `settings.storage.limit.2gb` | `2 GB` | `2 GB` |
| `settings.storage.limit.5gb` | `5 GB` | `5 GB` |
| `settings.storage.limit.10gb` | `10 GB` | `10 GB` |

**K. `useStorageSettings`（15）+ `useXmpSettings`（18）+ `useConfigTransfer`（6）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.storage.msgLimitSetFreed` | `上限已设为 {label}，顺带清理了 {size}` | `Limit set to {label}; freed {size} along the way` |
| `settings.storage.msgLimitSet` | `上限已设为 {label}` | `Limit set to {label}` |
| `settings.storage.msgLimitFailed` | `设置上限失败，稍后再试` | `Failed to set the limit, try again later` |
| `settings.storage.confirmClearAllTitle` | `删除全部缩略图缓存？` | `Delete all thumbnail cache?` |
| `settings.storage.confirmClearAllBody` | `低 / 中 / 高三档都会被删掉，之后按需重新生成。图库很大时首次浏览会明显变慢，原图不受影响。` | `Low, medium and high tiers are all deleted and regenerated on demand. Browsing a large library for the first time will be noticeably slower; originals are not affected.` |
| `settings.storage.msgThumbsCleared` | `已清理 {count} 个文件，释放 {size}` | `Cleared {count} file(s), freed {size}` |
| `settings.storage.msgThumbsEmpty` | `没有需要清理的文件` | `No files needed clearing` |
| `settings.storage.msgThumbsFailed` | `清理失败，稍后再试` | `Cleanup failed, try again later` |
| `settings.storage.msgMoveFailed` | `移动失败` | `Move failed` |
| `settings.storage.msgMoveFailedWithReason` | `移动失败：{message}` | `Move failed: {message}` |
| `settings.storage.moveDetailFiles` | `{count} 个文件` | `{count} file(s)` |
| `settings.storage.moveDetailStale` | `旧文件没清理干净，可手动删除` | `Old files were not fully cleaned up and can be deleted manually` |
| `settings.storage.detailSeparator` | `，` | `, ` |
| `settings.storage.msgMoved` | `已移动到新位置` | `Moved to the new location` |
| `settings.storage.msgMovedWithDetail` | `已移动到新位置（{detail}）` | `Moved to the new location ({detail})` |
| `settings.storage.msgXmpDisabled` | `已关闭，已有 .xmp 文件不会删除` | `Turned off; existing .xmp files are not deleted` |
| `settings.storage.msgXmpEnabled` | `已开启，之后改星级/旗标/标签会自动写入` | `Turned on; rating, flag and tag changes will be written automatically from now on` |
| `settings.storage.msgSettingsSaved` | `设置已保存` | `Settings saved` |
| `settings.storage.msgXmpSaveFailed` | `保存 XMP 设置失败` | `Failed to save XMP settings` |
| `settings.storage.confirmExportXmpTitle` | `为所有照片写入 .xmp 文件？` | `Write .xmp files for all photos?` |
| `settings.storage.confirmExportXmpBody` | `会在原图旁边生成 .xmp 文件，不改原图；RAW + JPEG 配对只写 RAW。图库很大时需要等一会儿。` | `Generates .xmp files next to the originals without changing them; for RAW + JPEG pairs only the RAW file is written. A large library may take a while.` |
| `settings.storage.msgXmpExported` | `已写 {written} 张{skipped}{failed}` | `Wrote {written} photo(s){skipped}{failed}` |
| `settings.storage.msgXmpExportSkipped` | ` · 跳过 {count} 张` | ` · skipped {count}` |
| `settings.storage.msgXmpExportPartFailed` | ` · 失败 {count} 张（多为只读盘）` | ` · failed {count} (usually read-only drives)` |
| `settings.storage.msgXmpExportFailedWithReason` | `导出 XMP 失败：{message}` | `XMP export failed: {message}` |
| `settings.storage.msgXmpIgnored` | `已设置忽略外部修改，不再检查` | `External changes are set to be ignored, so nothing is checked` |
| `settings.storage.msgXmpChecked` | `检查了 {scanned} 张，没有发现外部修改` | `Checked {scanned} photo(s); no external changes found` |
| `settings.storage.confirmXmpImportTitle` | `发现 {count} 张在别的软件里改过，要导入吗？` | `{count} photo(s) changed in other software. Import them?` |
| `settings.storage.confirmXmpImportBody` | `会覆盖星级、旗标、备注，标签只增不减；不导入就保持拾帧现在的判断。` | `Ratings, flags and notes are overwritten, and tags are only added. Skip to keep the current Framepick values.` |
| `settings.storage.msgXmpSkippedImport` | `发现 {count} 张外部修改，已跳过` | `Found {count} external changes, skipped` |
| `settings.storage.msgXmpImported` | `已导入 {imported} 张{failed}` | `Imported {imported} photo(s){failed}` |
| `settings.storage.msgXmpImportPartFailed` | ` · {count} 张失败` | ` · {count} failed` |
| `settings.storage.msgXmpCheckFailed` | `检查外部修改失败：{message}` | `Failed to check external changes: {message}` |
| `settings.storage.msgConfigExported` | `已导出全部偏好与 {gear} 台设备：{path}` | `Exported all preferences and {gear} devices: {path}` |
| `settings.storage.msgConfigExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.storage.configSkipped` | `；跳过 {count} 项（图库路径或无效设备）` | `; skipped {count} items (library path or invalid devices)` |
| `settings.storage.configNeedsKey` | `。API Key 不随配置导出，请到「大模型」里重新填写` | `. API keys are not exported; enter them again in AI models` |
| `settings.storage.msgConfigImported` | `已导入 {imported} 项偏好、{gear} 台设备{skipped}{key}。主题与布局需要重新载入界面后生效。` | `Imported {imported} preferences and {gear} devices{skipped}{key}. Theme and layout take effect after reloading the interface.` |
| `settings.storage.msgConfigImportFailed` | `导入失败：{message}` | `Import failed: {message}` |

**L. `settings.about.*` · 文案（原 `copy.ts` 的 `ABOUT_*` 26 个常量 + 导入状态 4 个子 key）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.purpose` | `查看版本更新、数据目录与诊断日志。` | `View version updates, data folders and diagnostic logs.` |
| `settings.about.diagDesc` | `出问题时把这份压缩包发给开发者，里面是脱敏的运行日志；不含照片、图库路径、API Key 与数据库文件。` | `When something goes wrong, send this archive to the developer. It contains sanitized runtime logs, without photos, library paths, API keys or database files.` |
| `settings.about.uninstallNote` | `卸载拾帧不会删除以上任何文件。整理成果（标签、分类、笔记、评分）保存在图库索引里，备份图库目录就等于备份了全部整理结果。` | `Uninstalling Framepick does not delete any of the files above. Your work (tags, categories, notes, ratings) lives in the library index, so backing up the library folder backs up everything you organized.` |
| `settings.about.metricsTitle` | `本地使用统计` | `Local usage stats` |
| `settings.about.metricsDesc` | `以下数字只保存在这台电脑的 metrics.json，不会上传；导出的报告只含统计数字，不含照片、文件名、路径、账号或会话内容。` | `These numbers are stored only in metrics.json on this computer and are never uploaded; exported reports contain only aggregate numbers, without photos, file names, paths, accounts or session content.` |
| `settings.about.metricsLoading` | `正在读取本地统计…` | `Reading local stats…` |
| `settings.about.metricsExportJson` | `导出 JSON…` | `Export JSON…` |
| `settings.about.metricsExportCsv` | `导出 CSV…` | `Export CSV…` |
| `settings.about.metricsClear` | `清空统计` | `Clear stats` |
| `settings.about.metricsClearConfirm` | `确认清空？` | `Confirm clear?` |
| `settings.about.metricsExported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `settings.about.metricsExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.about.metricsCleared` | `已清空本地统计` | `Local stats cleared` |
| `settings.about.metricsClearFailed` | `清空失败：{message}` | `Clear failed: {message}` |
| `settings.about.metricsTip` | `点「导出」才会写出文件；导出的 JSON / CSV 只含汇总数字与版本 / 平台信息，不含会话编号或日期。` | `Nothing is written until you click Export; exported JSON / CSV files contain only summary numbers and version / platform info, without session IDs or dates.` |
| `settings.about.metricsLaunches` | `启动 {total} 次 · 使用 {activeDays} 天 · 回访 D1 {d1} · D7 {d7}` | `Launches {total} · active days {activeDays} · D1 return {d1} · D7 {d7}` |
| `settings.about.metricsYes` | `是` | `Yes` |
| `settings.about.metricsNo` | `否` | `No` |
| `settings.about.metricsPending` | `待观察` | `Pending` |
| `settings.about.metricsStartupEmpty` | `启动耗时：尚未记录` | `Startup: not recorded yet` |
| `settings.about.metricsStartup` | `启动耗时：首次 {firstMs} ms · 中位 {medianMs} ms` | `Startup: first {firstMs} ms · median {medianMs} ms` |
| `settings.about.metricsImports` | `首次导入：{started} · {completed}（累计导入 {itemsAdded} 张）` | `First import: {started} · {completed} ({itemsAdded} photos in total)` |
| `settings.about.metricsCull` | `挑片分析：开始 {started} 次 · 完成 {completed} 次` | `Culling · started: {started} · completed: {completed}` |
| `settings.about.metricsPickbook` | `选片册：生成 {exports} 次 · 回传率 {replyRate}` | `Pickbook · generated: {exports} · reply rate {replyRate}` |
| `settings.about.metricsReplyNone` | `暂无` | `None yet` |
| `settings.about.metricsPalette` | `命令面板：打开 {opened} 次 · 执行 {executed} 次` | `Command palette · opened: {opened} · executed: {executed}` |
| `settings.about.metricsStarted` | `已开始` | `Started` |
| `settings.about.metricsNotStarted` | `未开始` | `Not started` |
| `settings.about.metricsCompleted` | `已完成` | `Completed` |
| `settings.about.metricsNotCompleted` | `未完成` | `Not completed` |

**M. `AboutPanel`（28）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.versionSection` | `版本与更新` | `Version and updates` |
| `settings.about.version` | `版本 {version}` | `Version {version}` |
| `settings.about.loadingVersion` | `读取版本中…` | `Reading version…` |
| `settings.about.restartInstall` | `重启安装` | `Restart and install` |
| `settings.about.checkUpdateTitle` | `检查有没有新版本` | `Check for a new version` |
| `settings.about.checking` | `检查中…` | `Checking…` |
| `settings.about.checkUpdate` | `检查更新` | `Check for updates` |
| `settings.about.updateProgress` | `更新包下载进度` | `Update download progress` |
| `settings.about.updateDisabled` | `没有配置更新地址` | `No update URL configured` |
| `settings.about.updateChecking` | `正在检查更新…` | `Checking for updates…` |
| `settings.about.updateAvailable` | `发现新版本 {version}，开始下载…` | `New version {version} found, downloading…` |
| `settings.about.updateDownloading` | `正在下载新版本 {percent}%` | `Downloading new version {percent}%` |
| `settings.about.updateDownloaded` | `新版本 {version} 已下载，重启后生效` | `New version {version} downloaded; restart to apply` |
| `settings.about.updateLatest` | `已是最新版本` | `You are on the latest version` |
| `settings.about.updateError` | `检查更新失败，稍后再试` | `Update check failed, try again later` |
| `settings.about.diagSection` | `诊断日志` | `Diagnostic logs` |
| `settings.about.exporting` | `导出中…` | `Exporting…` |
| `settings.about.exportDiag` | `导出诊断日志` | `Export diagnostic log` |
| `settings.about.openLogDir` | `打开日志目录` | `Open log folder` |
| `settings.about.dataDirTitle` | `数据目录` | `Data folders` |
| `settings.about.pathUnavailable` | `暂不可用` | `Unavailable` |
| `settings.about.openFolder` | `打开这个目录` | `Open this folder` |
| `settings.about.dirLibrary` | `图库目录` | `Library folder` |
| `settings.about.dirLibraryEmpty` | `先打开一个图库` | `Open a library first` |
| `settings.about.dirIndex` | `索引与缩略图` | `Index and thumbnails` |
| `settings.about.dirAppSettings` | `应用设置` | `App settings` |
| `settings.about.loadingDir` | `正在读取…` | `Loading…` |
| `settings.about.dirAiModels` | `AI 模型` | `AI models` |

**N. `useAboutSettings`（4）**

| key | zh-CN | en-US |
| --- | --- | --- |
| `settings.about.msgOpenDirFailed` | `打不开 {path}：{message}` | `Cannot open {path}: {message}` |
| `settings.about.msgDiagExported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `settings.about.msgExportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `settings.about.msgOpenLogDirFailed` | `打开日志目录失败：{message}` | `Failed to open the log folder: {message}` |

- 复数对（6-B 首次落地）：`welcome.count_one` / `welcome.count_other`（zh 均 `{n} 张`；en `{n} photo` / `{n} photos`）与 5 组 `time.{minutes,hours,days,months,years}Ago_one` / `_other`（zh 均 `{n} …前`；en 单数无 s / 复数加 s）。调用方：`Welcome.tsx` 计数 `entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other'`；`lib/format.ts` 的 `agoKey(unit, n)` 返回字面量 key。
- 运行时（`index.ts`）：`DICTIONARIES: Record<Locale, Record<MessageKey, string>>`；`interpolate(template, params?)`（`{name}` 全量替换；`params` 缺失 / `undefined` / `null` 保留 `{name}` 原样；无 params 原样返回）；`translate(locale, key, params?)`（未知 key 运行时返回 `String(key)` 本身，不抛错）。

### `Intl` 工具（`src/shared/i18n/intl.ts`，29 非空）

- `formatNumber(value, locale, options?)`：`Intl.NumberFormat`；`!Number.isFinite(value)` → `''`。
- `formatDate(ts, locale)`：`Intl.DateTimeFormat(locale, { year:'numeric', month:'short', day:'numeric' })`；`!Number.isFinite(ts)` → `''`。
- `formatDateTime(ts, locale)`：同上 + `{ hour:'2-digit', minute:'2-digit', hour12: false }`；非有限 → `''`。
- P0 只提供工具与单测；既有调用点（`delivery/manifest.ts` 的 `formatDateTime`、`lib/format.ts` 的 `formatBytes` / `formatDate` 等）仍未迁移（6-C 起随界面迁）；6-B 的 `formatRelative` 走字典（未用 `Intl`，见下节）。

### 相对时间 `formatRelative` 词典化（`src/renderer/src/lib/format.ts` 82 非空 · 6-B）

- 签名：`formatRelative(ms: number, locale: Locale = getLocale()): string`（默认取 `renderer lib/i18n` 当前 locale；`Welcome.tsx` 显式传 `locale`，`LibrarySwitcher.tsx` 沿用默认值、文件不改）。
- 实现：`!ms` → `time.neverOpened`；`< 60_000` → `time.justNow`；分钟 `< 60` / 小时 `< 24` / 天 `< 30` / 月 `< 12` / 年（阈值与旧实现完全一致）；`agoKey(unit: 'minute'|'hour'|'day'|'month'|'year', n)` 用 `n === 1` 三元 + `switch` 返回 `time.*Ago_one|_other` **字面量 key**（不拼接字符串，否则 I2 报未使用 key）；`translate(locale, key, { n })`。
- `format.ts` 的 `COLOR_OPTIONS` 色名（仍中文）与 `formatBytes` / `formatDate` / `thumbUrl` / `photoUrl` / `folderName` / `samePath` 不动；zh 输出与旧实现逐字一致（`format.test.ts` 既有中文用例不改且全过）。
- 测试：`format.test.ts` +4（英文用例名、无裸中文）：`formatRelative(0, 'en-US') === 'Never opened'`、`'Just now'`、单复数（`1 minute ago` / `5 minutes ago` / `3 hours ago` / `1 day ago`）、月·年档（`2 months ago` / `1 year ago` 等）；`onboardingState.test.ts` +1（`ONBOARDING_STEPS` 3 步的 `titleKey` / `hintKey` 在 zh / en 字典均非空且 zh ≠ en）。

### 共享数据表展示文案 key 化（`src/shared/skins.ts` 54 非空 · `src/shared/thumbs.ts` 83 非空 · 6-C）

- `skins.ts`：`import type { MessageKey } from './i18n'`；`SkinDefinition` 的 `name` / `hint` → `nameKey: MessageKey` / `hintKey: MessageKey`，4 套皮肤（classic / night / paper / contrast）指向 `settings.appearance.skin.<id>.{name,hint}`；`id` / `mode` / `base` / `swatches` / `DEFAULT_SKIN` / `isSkinId` / `findSkin` 不动（`main/index.ts` / `ipc.ts` / `titlebar.ts` 只用 mode / base / swatches，0 diff）。
- `thumbs.ts`：`ThumbQualityOption` 的 `label` / `hint` → `labelKey: MessageKey` / `hintKey: MessageKey`，`THUMB_QUALITY_OPTIONS` 4 项（auto / low / mid / high）指向 `settings.appearance.thumb.<id>.{label,hint}`；**`THUMB_CACHE_LIMIT_OPTIONS` 的 `label`（含 `'不限'`）在 6-C/6-D 保留**，6-E 已改 `labelKey`（见 6-E 小节）；其余导出不动。
- 渲染层消费：`AppearancePanel` 用 `t(item.nameKey / item.hintKey / item.labelKey / item.hintKey)`；`skinCurrent` 传 `{ name: t(activeSkin.nameKey) }`（避免拼接）。
- 测试：`skins.test.ts` +1、`thumbs.test.ts` +1（英文用例名、无裸中文）：每项 key 的 `translate('zh-CN', key)` / `translate('en-US', key)` 非空且 zh ≠ en。

### 能力标题 / 短描述映射与 `llmHint` / `agentConnection` 双语（6-D）

- 能力标题 / 短描述（`src/renderer/src/components/settings/llmText.ts`，16 非空）：主进程 `llm.capabilities[].title` 仍中文（`src/main/**` 0 diff），渲染层 `CAPABILITY_TITLE_KEY` / `CAPABILITY_SHORT_KEY`（`Record<LlmCapabilityId, MessageKey>`，各 5 项字面量 key）按 `capability.id` 映射 `settings.llm.capability.<short>.{title,short}`；消费：`LlmCapabilitiesSection`（标题 / 短描述 / `routeAria`）、`LlmAdvancedSection`（缓存行标题，缺省回退 `row.capabilityId`）、`useLlmSettings`（删模型确认 `usedBy`）。
- `src/renderer/src/lib/llmHint.ts`（23 非空）：`HINT_KEYS: Partial<Record<LlmErrorCode, MessageKey>>` 9 项（`llm.hint.<code>`）；`llmHint(code, message, locale: Locale = getLocale())` → `translate(locale, key)`，未知 code 回退 `message`；4 个调用点（`App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog`）0 diff。
- `src/renderer/src/components/settings/agentConnection.ts`（75 非空）：`AGENT_ERROR_KEYS` 8 项 + `agentErrorKey(code): MessageKey`（未知回退 `settings.agent.callFailed`）；`deriveAgentConnection(enabled, library, audit, locale: Locale = getLocale())`（`connDisabled` / `connNoLibrary` / `connReadyIdle` / `connReadyLast` `{ time, tool }`）；`explainAgentError(error, locale = getLocale())`；`findLastSuccess` / `formatClock` 不动；既有 `agentConnection.test.ts` 0 改动（默认 locale = `'zh-CN'`）+ 1 英文用例。
- hooks：`useLlmSettings` / `useLlmUsage` / `useAgentAccess` 内 `const { t } = useI18n()`，消息走 `t()`（含 `{ name }` / `{ names }` + `listSeparator`、`{ path, size, count }` / `{ message }`）；`useLlmSettings` 的 `vendor: llmForm.vendor.trim() || '自定义'` 保留（数据兜底，基线剩 1 行）。
- 能力标题 zh 与主进程 `title`（`照片质量评分` / `后期优化建议` / `智能筛选` / `读片对话` / `AI 分类（自定义模型）`）逐字一致。

### 语义搜图 / 存储位置 / 关于页迁移与字典分片（6-E）

- 字典分片：`src/shared/i18n/zh-CN.ts`（6 非空）+ `zh/{common,settings-ai,settings-data}.ts`（127 / 218 / 257）与 `en-US.ts`（10 非空）+ `en/{common,settings-ai,settings-data}.ts`（131 / 218 / 257）；入口 `.ts` 后缀相对 import + `{ ...part } as const` / `Record<MessageKey, string>`；分片无任何 import；`tsconfig.json` +`allowImportingTsExtensions: true`（`noEmit: true` 下合法）；`index.ts` / `i18n.test.ts` / `check-i18n.mjs` / `check-screenshots.mjs` 导入路径与加载方式不变（`check-i18n.mjs` 0 改动）；I3 扫描排除 `src/shared/i18n/**` → 分片不进基线；5 条加载 / 校验路径实测通过（`tsc --noEmit`、Node 22 原生 `import()`、Vitest、electron-vite `build`）。
- 嵌入模型元数据映射（`src/renderer/src/components/settings/semanticText.ts`，18 非空）：主进程 `EMBEDDING_MODELS` 的 `note` / `zhStrength` / `speed` / `bestFor` 仍为中文数据（`src/main/**` 0 diff）；四张 `Record<EmbeddingModelId, MessageKey>`：`MODEL_NOTE_KEY` / `MODEL_ZH_STRENGTH_KEY` / `MODEL_SPEED_KEY` / `MODEL_BEST_FOR_KEY`（各 2 项：`'chinese-clip'` / `siglip2` → `settings.semantic.model.{chineseClip,siglip2}.{note,zhStrength,speed,bestFor}`）；`SemanticPanel` 消费（说明行 + 三标签 `{metaZh} {zhStrength}` / `{metaSpeed} {speed}` / `{metaBestFor} {bestFor}`）；`semanticText.test.ts` 2 用例。
- `src/renderer/src/components/settings/metricsView.ts`（79 非空）：`metricsLines(report: MetricsReport, locale: Locale = getLocale())`、`replyMark(value, locale)`；6 行 `translate(locale, 'settings.about.metrics*', …)`（`metricsLaunches` `{total, activeDays, d1, d7}` / `metricsStartupEmpty`·`metricsStartup` `{firstMs, medianMs}` / `metricsImports` `{started, completed, itemsAdded}`（子 key `metricsStarted` · `metricsNotStarted` · `metricsCompleted` · `metricsNotCompleted`）/ `metricsCull` / `metricsPickbook` `{exports, replyRate}` / `metricsPalette`）；文件无裸中文；`AboutPanel` 显式传 `locale`；既有 9 条用例与旧调用 0 diff + 1 英文用例。
- `src/shared/thumbs.ts`（83 非空）：`THUMB_CACHE_LIMIT_OPTIONS` 改 `Array<{ value: number; labelKey: MessageKey }>`（5 项 `settings.storage.limit.{unlimited,1gb,2gb,5gb,10gb}`，数值 / 顺序 / 默认 2048 不变）；`useStorageSettings.limitLabel`（未命中回退 `${mb} MB`）与 `StoragePanel.limitOptions` 走 `t(labelKey)`；`thumbs.test.ts` +1 英文用例。
- 三页组件与 hooks（全量 `t()`；DOM / 类名 / 交互不变；非空实录）：`SemanticPanel` 220 / `SemanticCategoriesSection` 147 / `SemanticScopeSection` 102 / `useSemanticModels` 146 / `useSemanticCategories` 108 / `StoragePanel` 266 / `StorageDataSection` 79 / `useStorageSettings` 138 / `useXmpSettings` 109 / `useConfigTransfer` 71 / `AboutPanel` 296 / `useAboutSettings` 153（含 `scopeSummary` / `categoryHint` / `folderChipTitle` / `modelMeta` / `indexedCount` / `msgMovedWithDetail` + `detailSeparator` / `msgXmpExported` `{skipped}{failed}` / `msgConfigImported` `{skipped}{key}` 等模板；`updateHintText(status, t)` 8 分支；`PathRow` 默认空态 `emptyHint ?? t('settings.about.pathUnavailable')`；品牌 `t('app.name')`）。
- `copy.ts` 清零删除：`src/renderer/src/components/settings/copy.ts`（47 中文行）47 个中文导出全部迁入字典后删除；`AGENT_ERROR_CODES` 迁入 `agentConnection.ts`（80 非空，`as const`，8 code 值 / 顺序不变）；`AgentPanel.tsx` 231（仅 import 合并 −1 行，其余 0 改动）；settings 目录 `from './copy'` 0 命中。
- 未迁移（0 diff）：`App.tsx`（2431）/ `SettingsDialog` / `settings/shared.tsx` / `LanguageSection` / `AppearancePanel` / `Llm*` × 7 / `llmText.ts` / `lib/llmHint.ts` / `AgentAuditSection` / `useLlmSettings` / `useLlmUsage` / `useAgentAccess` / `useAiScope.ts` / `shared/llm.ts` / `shared/skins.ts` / `shared/types.ts` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `components/ui/*` / `src/main/**`。
- **截图**：中文 22 → **25 场景**（新增 `23-settings-semantic.png` 289,824 B / `24-settings-storage.png` 289,000 B / `25-settings-about.png` 292,712 B（热修后重录），旧 22 张 PNG 0 diff；`manifest.json` 25 条）；英文 6 → **10 场景**（+`18-about-metrics.png` 299,194 B（热修后本机变体重录）/ `23-settings-semantic.png` 294,572 B / `24-settings-storage.png` 289,601 B / `25-settings-about.png` 293,636 B（热修后重录））；脚本新增 `tpl(key, params)` 与 `openSettingsTab` / `moveMouseToTop` / `scrollSettingsToBottom` 助手；流程 05 → 23 → 24 → 25 → 18 → 21 → 22 → 19；18 等待改 `tpl` 6 行 + `[data-metrics-line]` 逐行 `JSON.stringify` 比对（`itemsAdded: 48`）；`childEnv` 固定 `FRAMEPICK_UPDATE_URL: 'off'`（热修：关于页无更新入口，25 跨环境恒定）。

### 语言设置持久化与配置迁移（`main/language.ts` 23 非空 · `settings.ts` · `settingsTransfer.ts` 111 非空）

- `src/main/language.ts`：`getLanguage()`（读 `config.json.language`，非法 / 缺省 → `'system'`）；`saveLanguage(value)`（非法归一 `'system'` → `updateConfig({ language })` → 返回保存值）；`getLanguageState()`（`systemLocale = resolveLocale('system', app.getLocale())`；`locale = setting === 'system' ? systemLocale : setting`）。
- `src/main/settings.ts`（408 持平）：`AppConfig` 增 `language?: LanguageSetting`（`import type { LanguageSetting } from '../shared/i18n'`）。
- `src/shared/settingsTransfer.ts`：`SETTINGS_EXPORT_KEYS` 含 `'language'`（随配置导出 / 导入；非法值导入后由 `getLanguage()` 归一）。
- `CURRENT_SCHEMA` 保持 12；无 DB 迁移。

### IPC / preload / types（快照 1599 / 366 / 1307 持平）

- 根 `src/main/ipc.ts`：`settings:language:get` → `getLanguageState()`；`settings:language:save` → `(_e, value: LanguageSetting) => { saveLanguage(value); return getLanguageState() }`；import 合并行追加 `; import type { LanguageSetting } from '../shared/i18n'; import { getLanguageState, saveLanguage } from './language'`（合并在 `SUPPORTED_EXT_LIST` 行）；`settings:grownFeatures:save` 3 行并 1 行等量置换（非空仍 1599）。
- `src/shared/types.ts`（**1307 持平**）：`import type { LanguageSetting, LanguageState } from './i18n'`（合并在 `SkinId` 行）；`Api` + `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（`getTheme/saveTheme`、`getSkin/saveSkin` 各并一行置换）。
- `src/preload/index.ts`（**366 持平**）：`getLanguage` 并入 `getTheme` 行、`saveLanguage` 并入 `saveTheme` 行。
- `App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff；既有 `settings:*` IPC 语义不变；6-B 未改 `ipc.ts` / `preload` / `types.ts` / `settings.ts`（0 diff）。

### 渲染层运行时（`lib/i18n.ts` 41 非空 · `hooks/useI18n.ts` 15 非空 · `main.tsx` 14 · `theme-boot.js` 26）

- `src/renderer/src/lib/i18n.ts`（不引 React）：模块状态 `locale: Locale = 'zh-CN'` + `listeners: Set<() => void>`；`getLocale()`；`subscribeLocale(listener)`（返回退订）；`setLocale(next)`（仅接受 `zh-CN` / `en-US`，其它忽略；每次同步 `document.documentElement.lang = locale`（`typeof document !== 'undefined'` 时）与 `try localStorage.setItem('lunaris:locale', locale) catch {}`；**仅值变化才通知**)；`t(key, params?)` → `translate(locale, key, params)`；`applyLanguageState(state)` → `setLocale(state.locale)`；`initI18n()`（`try { applyLanguageState(await window.api.getLanguage()) } catch { /* 保持 zh-CN */ }`）。
- `src/renderer/src/hooks/useI18n.ts`：`useI18n(): { locale, t }`——`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t = useCallback((key, params) => translate(locale, key, params), [locale])`（语言切换时订阅组件即时重渲）。
- `src/renderer/src/main.tsx`：渲染前 `void initI18n()`。
- `src/renderer/public/theme-boot.js`：首屏读缓存 `lunaris:locale`（兼容 `moonnest:locale`），为 `zh-CN` / `en-US` 时 `document.documentElement.lang = <值>`（在既有 try 内）；`src/renderer/index.html` 保持 `lang="zh-CN"` 默认。
- 即时生效链路：`LanguageSection` 调 `saveLanguage` → 返回 `LanguageState` → `applyLanguageState` → `setLocale` → 通知订阅组件重渲 + 更新 `<html lang>` + 写缓存；重启由 `theme-boot.js`（首屏 lang）+ `initI18n()`（locale 状态）恢复。
- 实测（本机 Windows 中文环境，独立临时 userData 冒烟）：`getLanguage()` → `{ setting:'system', locale:'zh-CN', systemLocale:'zh-CN' }`；`saveLanguage('en-US')` → `{ setting:'en-US', locale:'en-US', systemLocale:'zh-CN' }` 且 `config.json` 写入 `"language": "en-US"`；`Page.reload` 后 `document.documentElement.lang === 'en-US'`、`localStorage['lunaris:locale'] === 'en-US'`；`saveLanguage('fr')` → 归一 `'system'`。
- 6-B 订阅方：`Welcome.tsx`（`{ t, locale }`）、`SelfHealEntry.tsx`、`OnboardingSteps.tsx`、`FirstRunDialog.tsx`（`{ t }`）；`lib/format.ts` 的 `formatRelative` 默认 `getLocale()`（非组件模块用 `translate(locale, key, params)`）。`LibrarySwitcher.tsx` 等未迁移组件不改文件。

### `check:i18n` 守卫与裸中文基线（`scripts/check-i18n.mjs` 550 非空 · `scripts/i18n-baseline.json`）

- 用法：`npm run check:i18n`（校验）/ `node scripts/check-i18n.mjs --update`（重写基线，**只许下调 / 删除**）/ `node scripts/check-i18n.mjs --self-test`（临时目录夹具自检，19 条 PASS）。
- 字典加载：`await import(pathToFileURL(…/zh-CN.ts))` 与 `en-US.ts`（Node ≥ 22.18 原生类型擦除；6-E 起入口只 import 同目录 `.ts` 分片（分片必须无任何 import / 运行时依赖）；Node 22 会打印 MODULE_TYPELESS 警告，无害）；失败输出解释 + 替代方案并 `exit 1`。
- **I1 字典对齐**：① zh 与 en key 集合一致；② 值非空（`trim()` 后非空）；③ 同 key 占位符集合一致；④ en 值不含 CJK（`/[\u3400-\u9fff]/`），白名单 `EN_CJK_ALLOW = new Set(['settings.language.zh.label'])`；⑤ 同一字典文件内无重复 key（文本扫描；6-E 起只扫入口文件，跨分片重复由 `i18n.test.ts` 精确 key 数 593 兜底）。
- **I2 未使用 key**：每个 zh key 必须在 `src/**` 非测试源码（排除 `src/shared/i18n/**`）中以字符串字面量出现（`'key'` 或 `"key"`，文本包含判定——注释里提到也会算「已出现」，略宽松）；否则报错并提示「写全 key，不要拼接」。
- **I3 裸中文 ratchet**：
  - 扫描 `src/**/*.{ts,tsx}`（**含测试文件**；排除 `src/shared/i18n/**`）；
  - `maskComments`（字符串 / 模板字面量与转义感知的注释掩码：行注释 `//` 到行尾、块注释 `/* … */` 抹成空格；字符串内 `//`、`/*` 不误判；正则字面量里的 `//` 不特殊处理——当前源码无影响）→ 逐行统计「含 CJK 的非空行数」；
  - 基线 `scripts/i18n-baseline.json`：`{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根 posix 路径>": <number> } }`（key 按 `localeCompare` 字典序、2 空格缩进、结尾 `\n`）；当前 **254 个文件 / 4,182 行**（6-E 后：移出 14 个文件（`settings/copy.ts` 47（已删除）/ `shared/thumbs.ts` 1 / `SemanticPanel` 26 / `SemanticCategoriesSection` 14 / `SemanticScopeSection` 9 / `StoragePanel` 38 / `StorageDataSection` 6 / `AboutPanel` 28 / `useSemanticModels` 11 / `useSemanticCategories` 5 / `useStorageSettings` 13 / `useXmpSettings` 16 / `useConfigTransfer` 6 / `useAboutSettings` 4，共 224 行），`settingsCopy.test.ts` 34 → 34、`metricsView.test.ts` 31 → 31、`thumbs.test.ts` 12 → 12；6-D 后 268 文件 / 4,406 行：移出 13 个文件（`LlmAdvancedSection` 17 / `LlmCacheSummary` 5 / `LlmCapabilitiesSection` 13 / `LlmModelForm` 24 / `LlmModelsSection` 13 / `LlmPanel` 9 / `LlmUsageSummary` 7 / `AgentPanel` 17 / `AgentAuditSection` 4 / `agentConnection.ts` 5 / `useLlmUsage` 2 / `useAgentAccess` 6 / `lib/llmHint.ts` 9），`useLlmSettings.ts` 9 → 1（`'自定义'` 数据兜底），`settings/copy.ts` 102 → 47，`settingsCopy.test.ts` 45 → 34；6-C 后 281 文件 / 4,611 行：移出 `SettingsDialog.tsx` 8 / `settings/shared.tsx` 1 / `settings/AppearancePanel.tsx` 13 / `shared/skins.ts` 8，`settings/copy.ts` 109 → 102（只降 7 行中文：3 条多行 `export const … =` 声明行本不含中文），`shared/thumbs.ts` 6 → 1（剩 `'不限'`）；6-B 后 285 文件 / 4,653 行：移出 `Welcome.tsx` 29 / `SelfHealEntry.tsx` 5 / `OnboardingSteps.tsx` 2 / `onboardingState.ts` 3 / `FirstRunDialog.tsx` 7，`lib/format.ts` 18 → 11 保留 `COLOR_OPTIONS` 色名；6-A 时 290 文件 / 4,706 行）；
  - 违规：① 文件不在基线但计数 > 0（新增裸中文文件）；② 计数 > 基线值（超过上限）；基线里的文件已不存在 → 仅提示可 `--update` 清理（不判失败）；计数 < 基线 → 通过并提示可 `--update` 下调；
  - `--update`：重算；若存在「不在旧基线且 > 0」或「> 旧基线值」→ **拒绝写入并 `exit 1`**；否则写回（重跑字节一致，已验证幂等）。
- 输出：`i18n 守卫检查（词典 zh-CN N key / en-US N key；扫描 M 个源文件）` + `✓ I1 …` / `✓ I2 …` / `✓ I3 …` + `i18n 守卫全部通过 ✓`；失败 `✗` 明细 + `exitCode = 1`。
- 接线：`package.json` scripts 含 `"check:i18n": "node scripts/check-i18n.mjs"`；`.github/workflows/build.yml` 在 `Architecture guard` 后增 `I18n guard`（`run: npm run check:i18n`）；`AGENTS.md` §2 Commands 补充说明含 `npm run check:i18n` 与「新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文」。
- 初始基线由 6-A 末尾 `--update` 生成：存量 290 文件 / 4,706 行（含 93 个测试文件）；6-A 新增非字典源 / 测试文件均为 0（不在基线）。
- 6-B 末尾再 `--update`：**290 / 4,706 → 285 / 4,653**（−6 文件 / −53 行，diff 只降）；`format.test.ts` / `onboardingState.test.ts` 新增用例英文用例名、无裸中文行；`i18n.test.ts`（基线内文件）改 1 行数字未增加中文行。
- 6-C 末尾再 `--update`：**285 / 4,653 → 281 / 4,611**（−4 文件 / −42 行，diff 只降）；`skins.test.ts` / `thumbs.test.ts` 新增用例英文用例名、无裸中文行（基线计数不变）。
- 6-D 末尾再 `--update`：**281 / 4,611 → 268 / 4,406**（−13 文件 / −205 行，diff 只降）；`llmHint.test.ts` / `agentConnection.test.ts` 新增用例英文用例名、无裸中文行；`settingsCopy.test.ts` 改写后中文行 45 → 34。
- 6-E 末尾再 `--update`：**268 / 4,406 → 254 / 4,182**（−14 文件 / −224 行，diff 只降）；`semanticText.test.ts` 新增用例英文用例名、无裸中文行；`settingsCopy.test.ts` 改写后中文行 34 → 34；字典分片目录 `src/shared/i18n/**` 仍被扫描排除。

### 英文截图基线的语言口径（6-B 起 · `tests/visual/baseline-en/`）

- 英文基线目录 `tests/visual/baseline-en/` 与中文 `tests/visual/baseline/` 平级；`manifest.json` 顶层带 `"locale": "en-US"`（中文基线 manifest 同步加 `"locale": "zh-CN"`，仅此 1 行）；英文 `scenes` 只收录**已迁移且标 `en: true`** 的场景（当前：`01-welcome` / `05-settings` / `08-onboarding-steps` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about`，10 场景），未迁移场景不生成英文图。
- 截图脚本 `scripts/check-screenshots.mjs`（1826 行 / 1766 非空）`--locale zh|en`（默认 `zh`，非法值报错退出；解析先于目录常量）：`BASELINE_DIR` = `tests/visual/{baseline|baseline-en}`、`DIFF_DIR` = `.cache/{screenshot-diff|screenshot-diff-en}`、`LOCALE_ID` = `zh-CN|en-US`；`SCENES` 条目可标 `en: true`（`EN_SCENE_IDS`）+ `shouldCapture(id)` 控制捕获 / 比对；`--locale en --scene <非 en 场景>` 早退报错；启动前写 `userData/config.json { "language": "zh-CN" | "en-US" }`（不依赖系统语言）。
- 脚本内跨语言定位：动态 `import` 字典取 `DICT['welcome.newLibrary']`（欢迎页等待文本）；引导关闭按钮用稳定钩子 `[data-onboarding] [data-onboarding-close]`（不再依赖中文 `aria-label`）；6-C 起：05 外观 tab 等待文本取 `DICT['settings.appearance.skinSection']`、18 / 19 切 tab 用 `[data-settings-tab="about"|"agent"]`、关闭设置用 `#settings-close`（`SettingsDialog` 的 `data-settings-tab={id}` 与 `id="settings-close"` 钩子）；6-D 起：19 的开关 title / 写确认弹窗 / 6 类写能力 / 正文 / 按钮全部取 `DICT['settings.agent.*']`（`WRITE_ITEM_TEXTS`），21 / 22 等待文本取 `DICT['settings.llm.enableLabel']` / `DICT['settings.agent.pageTitle']` / `DICT['settings.agent.enableLabel']`；6-E 起：新增 `tpl(key, params)` 模板助手；23 / 24 / 25 等待文本取 `DICT['settings.semantic.modelSection']` / `portraitSection` / `tpl('settings.semantic.indexedCount', …)`、`DICT['settings.storage.changeLocation']` / `highLimitLabel` / `xmpEnableLabel` / `dataSection`、`DICT['settings.about.versionSection']` / `diagSection`；18 等待改 `tpl` 算 6 行 + `[data-metrics-line]` 逐行 `JSON.stringify` 比对（`itemsAdded: 48`）；子进程 env 固定 `FRAMEPICK_UPDATE_URL=off`（关于页无更新入口，25 恒定）；其余未迁移阶段等待文本（仍中文）不改。
- npm scripts：`check:screenshots:en`（`--check --locale en`）/ `update:screenshots:en`（`--update --locale en`）；`check:screenshots` / `update:screenshots` 行为不变（等价 `--locale zh`）。
- 英文原文比中文长 1.3–1.6 倍：允许换行（`01-welcome` 副题 / 脚注；`08` 引导条 `flex-wrap`；`05` 外观卡片 hint 换行 / 内容可滚动），**不得横向溢出 / 裁切**；撑破时优先微调 en 译文措辞，zh 不动。顶栏 / 菜单 / 侧栏在 6-E 仍为中文（属 6-F）→ 英文基线含未迁移背景属预期，外壳迁移后重录英文基线（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）。英文 05 的 6 条 tab hint 在 172px 侧栏下按既有 `truncate` 显示省略号（`title` 含全文），label（`Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About`）完整不裁切。21 英文图里模型卡片名 `默认模型` 与 `Current:` 行的模型名来自主进程 `legacyModel()` 默认数据（非界面文案，归 6-H）；能力行 `up to {n} photo(s) at a time` 为通用写法（热修）。6-E：18 / 23 / 24 / 25 英文基线人工复核通过（23 模型说明 / 取舍标签 / 人像段全英文；24 滚到底无运行期路径；25 无更新入口）；18 英文基线为本机环境变体（18 两个执行环境变体已知，以本机为准）；25 曾出现一端有「检查更新」按钮的环境差异，热修 `FRAMEPICK_UPDATE_URL=off` 后重录 25 中英与 18 英文（`6dc9a95`）。
- 实测：6-C 时 `baseline-en/` 3 场景（01 / 05 / 08）；6-D 扩到 6 场景；**6-E 扩到 10 场景**：`01-welcome.png`（37,001 B）/ `05-settings.png`（289,611 B）/ `08-onboarding-steps.png`（48,363 B）/ `18-about-metrics.png`（299,194 B，热修后本机变体）/ `19-agent-write-confirm.png`（214,640 B）/ `21-settings-llm.png`（299,592 B）/ `22-settings-agent.png`（309,528 B）/ `23-settings-semantic.png`（294,572 B）/ `24-settings-storage.png`（289,601 B）/ `25-settings-about.png`（293,636 B，热修后重录）/ `manifest.json`（10 场景，5,306 B）；`check:screenshots:en` **10 场景 0 差异**；`check:screenshots` 中文 **25 场景 0 差异**（6-E 新增 `23-settings-semantic.png` 289,824 B / `24-settings-storage.png` 289,000 B / `25-settings-about.png` 292,712 B，旧 22 张 0 diff；`manifest.json` 25 条 10,935 B；`13` 525 px / 0.0386% 既有日期）。

---

## ② 硬约束

1. **分批迁移、中文一字不改**：6-A 只加地基（语言段是首个走字典的界面）；6-B 迁移欢迎页 + 自愈入口按钮 + 首启三步 + 首启二选一 + `formatRelative`；6-C 迁移设置壳 + 外观页 + 皮肤 / 清晰度数据表文案（+ `copy.ts` 的 `APPEARANCE_*` 组）——zh 字典值 = 迁移前源码字面量 / `copy.ts` 常量（中文 20 场景 0 差异是硬证据），迁移只换「文案来源」、不改 DOM 结构 / 类名 / 布局 / 状态机语义；6-D 迁移大模型页 + AI 助手接入页 + `llmHint` / `agentConnection`（+ `copy.ts` 的 LLM / AGENT 两组）；6-E 迁移语义搜图 / 存储位置 / 关于三页 + `metricsView` 双语 + `THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey` + 删除 `copy.ts`（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）+ 字典分片；后续 6-F（外壳）/ 6-G（主链路）/ 6-H（内容数据）迁移对应范围并下调基线。
2. **零新依赖 / 零网络**：不引 i18next 等；只用原生 `Intl`；`package-lock.json` 不改；不改 `build-mac.yml`。
3. **不改数据与身份**：`CURRENT_SCHEMA` 保持 12；不加 DB 迁移；`config.json` 只增 `language` 字段；`productName` / appId / `lunaris:*` 键不变。
4. **新 tsx 无裸中文**：新增 / 修改的 ts、tsx 不得含裸中文字面量（测试名用英文，断言走 `translate('zh-CN', key)` 或字典值）；字典是中文唯一来源；`check:i18n` 在 CI 拦截新增。
5. **key 写全、不拼接**；占位符 zh / en 同集合；en 不含中文（白名单 `settings.language.zh.label` 除外）；复数对 `_one` / `_other` 在调用处以字面量 key 选择（三元 / 返回字面量 `switch`）。
6. **行数**：字典入口 `zh-CN.ts` 6 / `en-US.ts` 10（≤20）；分片 `zh/common.ts` 127 / `zh/settings-ai.ts` 218 / `zh/settings-data.ts` 257 / `en/common.ts` 131 / `en/settings-ai.ts` 218 / `en/settings-data.ts` 257（均 ≤350）/ `index.ts` 42（≤130）/ `intl.ts` 29（≤60）/ `main/language.ts` 23（≤50）/ `lib/i18n.ts` 41（≤95）/ `hooks/useI18n.ts` 15（≤45）/ `LanguageSection.tsx` 94（≤150）/ `main.tsx` 14（≤15）/ `theme-boot.js` 26（≤32）/ `settingsTransfer.ts` 111 / `Welcome.tsx` **435（快照，只降不涨）** / `SelfHealEntry.tsx` 50 / `OnboardingSteps.tsx` 70 / `onboardingState.ts` 46 / `FirstRunDialog.tsx` 67 / `lib/format.ts` 82 / 6-C：`SettingsDialog.tsx` 183（≤185）/ `settings/shared.tsx` 105（≤112）/ `settings/AppearancePanel.tsx` 221（≤250）/ `shared/skins.ts` 54（≤56）/ 6-D：`llmText.ts` 16（≤30）/ `LlmPanel.tsx` 64（≤75）/ `LlmModelsSection.tsx` 171（≤185）/ `LlmModelForm.tsx` 228（≤245）/ `LlmCapabilitiesSection.tsx` 100（≤115）/ `LlmAdvancedSection.tsx` 121（≤140）/ `LlmUsageSummary.tsx` 66（≤78）/ `LlmCacheSummary.tsx` 46（≤55）/ `AgentPanel.tsx` 231（≤255）/ `AgentAuditSection.tsx` 89（≤105）/ `agentConnection.ts` 80（≤90）/ `useLlmSettings.ts` 183（≤210）/ `useLlmUsage.ts` 64（≤70）/ `useAgentAccess.ts` 124（≤140）/ `lib/llmHint.ts` 23（≤32）/ 6-E：`settings/copy.ts` **已删除** / `semanticText.ts` 18（≤40）/ `SemanticPanel.tsx` 220（≤240）/ `SemanticCategoriesSection.tsx` 147（≤170）/ `SemanticScopeSection.tsx` 102（≤120）/ `useSemanticModels.ts` 146（≤170）/ `useSemanticCategories.ts` 108（≤125）/ `StoragePanel.tsx` 266（≤295）/ `StorageDataSection.tsx` 79（≤95）/ `useStorageSettings.ts` 138（≤155）/ `useXmpSettings.ts` 109（≤145）/ `useConfigTransfer.ts` 71（≤90）/ `AboutPanel.tsx` 296（≤335）/ `metricsView.ts` 79（≤80）/ `useAboutSettings.ts` 153（≤165）/ `thumbs.ts` 83（≤88）/ `metricsView.test.ts` 154（≤155）/ `settingsCopy.test.ts` 72（≤85）/ `thumbs.test.ts` 98（≤100）/ `semanticText.test.ts` 39（≤40）/ `check-screenshots.mjs` 1766（≤1770）；快照 `settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）。
7. **不改**：`App.tsx`（2431）/ `SettingsDialog` 的 props 签名 / `SettingsTab` / `selfheal/RebuildSection.tsx` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `TitleBar` / `Toolbar` / `Sidebar` / `LibrarySwitcher.tsx` / `delivery/manifest.ts` / 其它 `copy.ts` / `README*.md` / `CURRENT_SCHEMA` / `package-lock.json` / `build.yml` / `build-mac.yml`；6-E 起：已迁三页与 hooks（`Semantic*` × 3 / `Storage*` × 2 / `AboutPanel` / `useSemanticModels` / `useSemanticCategories` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings` / `metricsView.ts` / `semanticText.ts`）/ `shared/thumbs.ts` 的 `labelKey` / `agentConnection.ts`（含 `AGENT_ERROR_CODES`）/ `settings/copy.ts` 已删除 / 字典入口与 `zh|en` 分片 / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `architecture-baseline.json` / `tsconfig.json`（仅 +`allowImportingTsExtensions`）/ `App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog`（`llmHint` 调用点）/ `shared/llm.ts`（`LLM_MODEL_PRESETS` 预设数据 / 品牌名归 6-H）/ `components/ui/*` / `src/main/**` / `lib/format.ts` 的 `formatBytes` / `formatDate` / `COLOR_OPTIONS` 均不动。
8. **守卫纪律**：`check:i18n` 规则不得放宽或绕过（不靠改白名单 / 改指标 / 删基线条目放行；宽限需在 change 中说明）；`--update` 只能下调；`i18n-baseline.json` 的 diff 只应下降。
9. **不越界迁移 + 英文基线范围**：每批只迁该 change 声明的范围；英文基线只生成已迁移场景（`en: true`）的英文图（6-B：01 / 08；6-C：01 / 05 / 08；6-D：01 / 05 / 08 / 19 / 21 / 22；6-E：01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25），不预生成未迁移场景；中文基线 6-C 起 20 → 6-D **22 场景** → 6-E **25 场景**（新增 23 / 24 / 25），旧 PNG 0 diff。
10. **设置域迁移约定（6-C 起）**：`copy.ts` 按组分批迁出（迁一组删一组导出；组内未迁的保留逐字不动；带参函数模板改为 `t('key', { a, b })` 或字面量 key 映射表）；共享数据表展示文案用 `…Key: MessageKey` 字段（`skins.ts` / `thumbs.ts`）而不是文本；设置页跨语言稳定钩子：`data-settings-tab={id}`（6 个 tab）、`#settings-close`（关闭按钮）、`#settings-title`（既有）——后续设置页脚本 / 截图不得按中文文本定位 tab。
11. **6-D 约定**：能力标题 / 短描述渲染层用 `llmText.ts` 映射（不改主进程 `title`）；`llmHint` / `deriveAgentConnection` / `explainAgentError` 用 `locale: Locale = getLocale()` 默认参数（4 个调用点与既有测试 0 diff），错误码统一走 `agentErrorKey`；`copy.ts` 按组删导出并保留非文案的 `AGENT_ERROR_CODES`；`shared/llm.ts` 预设（数据 / 品牌名）与 `useLlmSettings` 的 `'自定义'` vendor 兜底保留到 6-H；主进程 `legacyModel()` 的默认模型名 `默认模型` 属数据层中文（英文 21 残留），留 6-H 与预设一并处理；`settingsCopy.test.ts` 改写后中文行只降不涨（45 → 34）。
12. **6-E 约定**：字典按领域分片（入口 `zh-CN.ts` / `en-US.ts` 只 import 同目录 `.ts` 分片；分片纯数据无 import、各 ≤350；新 key 继续加新分片并在入口展开；`allowImportingTsExtensions` 只为 `.ts` 后缀导入；R3 350 上限不放宽、快照不新增字典条目）；主进程中文数据按 id 经渲染层映射表取字典（`llmText.ts` / `semanticText.ts`，不改主进程）；纯函数模块用 `locale: Locale = getLocale()` 默认参数保持旧调用 0 diff（`metricsLines`）；共享数据表展示文案改 `labelKey`（`THUMB_CACHE_LIMIT_OPTIONS`）；`copy.ts` 已删除，非文案常量（`AGENT_ERROR_CODES`）迁 `agentConnection.ts`；截图脚本 `tpl` 助手 + `childEnv` 固定 `FRAMEPICK_UPDATE_URL=off`（关于页无更新入口，25 不随环境变化）；`25-settings-about` 显示 `版本 0.10.1`（bump 后需单场景重录）；`23-settings-semantic` 依赖仓库开发模型目录 `models/chinese-clip`（`model_quantized.onnx` 190,842,404 B / `vocab.txt` 109,540 B，`.gitignore` 忽略）录制前须核对。

---

## ③ 判定 / 验收

- [x] 字典与类型对齐：`zh-CN.ts`（13，无 import、8 key 逐字一致）→ `MessageKey`；`en-US.ts`（13，`Record<MessageKey, string>`）；`i18n.test.ts` 14 用例全过（key 集合 / 非空 / 占位符 / en 无 CJK 白名单 / 8 key 双语 / 未知 key / interpolate 4 组 / resolveLocale 3 组 / isLanguageSetting）。
- [x] 运行时与 `Intl`：`index.ts`（42）与 `intl.ts`（29）审阅；`intl.test.ts` 6 用例（`1,234,567`、双语年份且不相等、24 小时制 `15:04`、非有限 `''`）。
- [x] 设置持久化与配置迁移：`main/language.ts`（23）、`AppConfig.language`（`settings.ts` 408 持平）、`settingsTransfer.ts`（111，`'language'` 入白名单）；`language.test.ts` 5 + `settingsTransfer.test.ts` +1 全过。
- [x] 快照与接线：`settings:language:get/save`（`ipc.ts` 1599 持平）；`preload` 366 持平（`getLanguage` / `saveLanguage`）；`types.ts` 1307 持平（`Api` 2 方法）；`App.tsx` 2431 / `SettingsDialog.tsx` 173 0 diff。
- [x] 渲染层运行时：`lib/i18n.ts`（41）/ `hooks/useI18n.ts`（15）/ `main.tsx`（14）/ `theme-boot.js`（26）；`lib/i18n.test.ts` 5 用例；真实应用冒烟（§① 渲染层运行时 实测）。
- [x] 语言设置 UI：`LanguageSection.tsx`（94）三选项 / `data-language-option` / `aria-pressed` / `disabled` / 激活样式 / `<Note>` / 回填 / 保存 + `applyLanguageState`；挂 `AppearancePanel.tsx`（234，主题后界面风格前）；0 裸中文；`05-settings.png` 更新（282,278 → 287,587 B）并人工复核（标题「语言」+ 三张卡 + 说明 Note）。UI 契约见 `workspace-ux` 域。
- [x] 守卫：`check:i18n` ✓（I1 8/8、I2 0、I3 290 文件 / 4706 行未超）；`--self-test` 19 PASS；`--update` 幂等；`package.json` scripts +1；`build.yml` 增 `I18n guard`；`AGENTS.md` 同步。
- [x] `npm test` **97 文件 / 712 用例**全过（+4 文件 / +31 用例）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（305 非测试文件、快照 29 未超、0/0/0）/ `check:i18n` / `build` / `check:screenshots`（20 场景：05 更新、其余 0 差异、13 既有日期 353 px / 0.0259%）全绿（2027-01-02 批次 6-A）。
- [x] 字典第二批 61 key（总 69，`zh-CN.ts` 76 / `en-US.ts` 84）：zh 值与旧字面量逐字一致、en 无 CJK、占位符同集合；复数对 `welcome.count_one/other` + 5 组 `time.*Ago_one/other` 首次落地（字面量 key 选择，I2 = 0）；`i18n.test.ts` 69 key 用例通过（2027-01-02 批次 6-B）。
- [x] 首次真实迁移 5 文件审阅：`Welcome.tsx`（435 持平，`initial(name, fallback)`、计数 / `formatRelative(lastOpened, locale)`、两处 confirm、notice 块、菜单、脚注全部 `t()`）/ `SelfHealEntry.tsx`（50）/ `OnboardingSteps.tsx`（70，`data-onboarding-close`）/ `onboardingState.ts`（46，`ONBOARDING_STEPS` → `titleKey` / `hintKey`）/ `FirstRunDialog.tsx`（67）；DOM / 类名 / 交互不变（2027-01-02 批次 6-B）。
- [x] `formatRelative(ms, locale = getLocale())` 词典化（`agoKey` 字面量 key，阈值不变）；`format.test.ts` +4（英文 `Never opened` / `Just now` / 分钟单复数 / 小时·天 / 月·年）；`onboardingState.test.ts` +1（zh / en 非空且不同）→ `npm test` **97 文件 / 717 用例**全过（2027-01-02 批次 6-B）。
- [x] 英文截图基线：`scripts/check-screenshots.mjs` `--locale zh|en` + `baseline-en/` + manifest `locale` + `config.json` 语言种子 + 字典动态 import + `data-onboarding-close`；`package.json` +2 scripts；`baseline-en/` 01（37,001 B）/ 08（48,363 B）+ manifest（`en-US`）人工复核无溢出；`check:screenshots:en` **2 场景 0 差异**；`check:screenshots` 中文 **20 场景 0 差异**（13 既有日期 461 px / 0.0339%）且中文 PNG 0 diff（2027-01-02 批次 6-B）。
- [x] 守卫与边界：`check:i18n` ✓（I1 69/69、I2 0、I3 **285 文件 / 4,653 行**未超，`--update` 只降 −6 文件 / −53 行）+ `--self-test` 19 PASS；`check:architecture` ✓（305 非测试文件、快照 29 未超、0/0/0）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；`App.tsx` 2431 / `SettingsDialog.tsx` 173 / 外壳 / 设置 / `SelfHealDialog` / `RebuildSection` / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / 其它 `copy.ts` / `package-lock.json` / `build.yml` / `build-mac.yml` 0 diff；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-B）。
- [x] 字典第三批 55 key（总 124，`zh-CN.ts` 128 / `en-US.ts` 139）：脚本核对 55/55 与 §3.1 逐字一致、旧 69 key 值 0 改动（3 处既有折行被 prettier 合并为单行，值未变）；en 无 CJK 无撇号；占位符仅 `{name}`；`i18n.test.ts` 124 用例通过（2027-01-02 批次 6-C）。
- [x] 设置壳、共享组件与外观页迁移审阅：`SettingsDialog.tsx`（173 → **183**；`TABS` `labelKey` / `hintKey`、tab `data-settings-tab={id}`、关闭 `id="settings-close"`、标题 / 关闭 `t()`）/ `settings/shared.tsx`（103 → **105**；`Collapsible` 默认标题 `t('settings.advanced')`）/ `AppearancePanel.tsx`（234 → **221**；全量 `t()`、去 `./copy` import）/ `copy.ts`（165 → **155**；删 7 个 `APPEARANCE_*`，其余组逐字不动）/ `shared/skins.ts`（53 → **54**；`nameKey` / `hintKey`）/ `shared/thumbs.ts`（86 → **83**；`labelKey` / `hintKey`，`'不限'` 保留）；DOM / 类名 / 交互不变；`skins.test.ts` +1、`thumbs.test.ts` +1（英文用例名、无裸中文）→ `npm test` **97 文件 / 719 用例**（2027-01-02 批次 6-C）。
- [x] 英文基线 3 场景：`baseline-en/05-settings.png`（**289,514 B**）+ `manifest.json` 3 场景（01 / 05 / 08，`locale: "en-US"`，972 B）人工复核（标题 `Settings`、6 tab 全英文 label 完整不裁切、外观页与语言段全英文、无横向溢出；tab hint 按既有 `truncate` 显示省略号、背景侧栏 / 顶栏中文属预期、`中文` 为语言自称白名单）；`check:screenshots:en` **3 场景 0 差异**；`check:screenshots` 中文 **20 场景 0 差异**（`13` 既有日期 431 px / 0.0317%）且中文 20 张 PNG + manifest 0 diff（2027-01-02 批次 6-C）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **124/124**、I2 0、I3 **281 文件 / 4,611 行**未超，`--update` 只降 −4 文件 / −42 行：移出 SettingsDialog 8 / shared 1 / AppearancePanel 13 / skins 8，copy 109 → 102，thumbs 6 → 1）+ `--self-test` 全 PASS；`check:architecture` ✓（305 非测试文件、快照 29 未超、0/0/0）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；五页 + 子组件 + hooks + `agentConnection` / `metricsView` / `llmHint` / `LanguageSection` / `settingsCopy.test.ts` / `components/ui/*` / `src/main/**` / `App.tsx` 2431 / `package.json` / `package-lock.json` / `build.yml` / `build-mac.yml` 0 diff；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-C）。
- [x] 字典第四批 215 key（总 339，`zh-CN.ts` 343 / `en-US.ts` 347）：脚本核对 215/215 与 §3.1 逐字一致、旧 124 key 值 0 改动；en 无 CJK 无撇号；占位符同集合；`i18n.test.ts` 339 用例通过（2027-01-02 批次 6-D）。
- [x] 大模型页 + AI 助手接入页迁移审阅：`llmText.ts`（16；`CAPABILITY_TITLE_KEY` / `CAPABILITY_SHORT_KEY` 各 5）；`LlmPanel` 64 / `LlmModelsSection` 171 / `LlmModelForm` 228 / `LlmCapabilitiesSection` 100 / `LlmAdvancedSection` 121 / `LlmUsageSummary` 66 / `LlmCacheSummary` 46 / `AgentPanel` 232 / `AgentAuditSection` 89 / `agentConnection.ts` 75（`agentErrorKey` + `locale = getLocale()`）/ `useLlmSettings` 183（`'自定义'` 兜底保留 1 行）/ `useLlmUsage` 64 / `useAgentAccess` 124 / `lib/llmHint.ts` 23（9 key、未知回退 message）/ `copy.ts` 71（删 38 导出，剩 48：`AGENT_ERROR_CODES` + SEMANTIC / STORAGE / ABOUT）；DOM / 类名 / 调用点不变（2027-01-02 批次 6-D）。
- [x] 测试：`i18n.test.ts` 339；`settingsCopy.test.ts` 改写（LLM / AGENT 断言 → `translate` / `CAPABILITY_*_KEY` / `agentErrorKey`，中文行 45 → 34）；`agentConnection.test.ts` +1 英文用例（既有 0 改动）；新增 `lib/llmHint.test.ts` 2 用例 → `npm test` **98 文件 / 722 用例**全过（2027-01-02 批次 6-D）。
- [x] 截图与基线：`SCENES` 新增 `21-settings-llm` / `22-settings-agent`（en: true）、`19-agent-write-confirm` en: true；18 后插入 21 / 22 流程、19 中文定位全改 `DICT`；中文 22 场景（新增 `21-settings-llm.png` 302,607 B / `22-settings-agent.png` 307,568 B，旧 20 张 0 diff，manifest 22 条）`check:screenshots` 0 差异（13 565 px / 0.0415%）；英文 6 场景（01 / 05 289,611 B / 08 / 19 214,640 B / 21 299,592 B / 22 309,528 B + manifest 6 条）`check:screenshots:en` 0 差异并人工复核 19 / 21 / 22；`maxItemsSuffix` en 热修 `photo(s)` 并重录 21 英文（`eb809d9`）（2027-01-02 批次 6-D）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **339/339**、I2 0、I3 **268 文件 / 4,406 行**未超，`--update` 只降 −13 文件 / −205 行）+ `--self-test` PASS；`check:architecture` ✓（**306** 非测试文件、快照 29 未超、0/0/0）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；边界 0 diff（见硬约束 7）；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-D）。
- [x] 字典分片（6-E）：入口 `zh-CN.ts` 6 / `en-US.ts` 10 非空 + `zh/{common,settings-ai,settings-data}.ts`（127 / 218 / 257）与 `en/*`（131 / 218 / 257）均 ≤350 非空、分片无任何 import；`tsconfig.json` 仅 +`"allowImportingTsExtensions": true`；`node -e "import('./src/shared/i18n/zh-CN.ts')"` 读出 593 key；`shared/i18n/index.ts` / `scripts/check-i18n.mjs` 0 diff；旧 339 key 逐字搬家（值 / 相对顺序 0 改动）；`node 22` 原生 import / `tsc --noEmit` / Vitest / `build` 均通过（2027-01-02 批次 6-E）。
- [x] 字典第五批 254 key（总 593，`zh-CN` 入口 6 + 分片 127/218/257；`en-US` 10 + 131/218/257）：脚本核对 254/254 与 §3.1 逐字一致（唯一差异：en `settings.about.metricsLaunches` 实现 `D7 return {d7}`，表行 `D7 {d7}` 为笔误，实现与 §3.1 场景 / §3.4 期望串一致）、旧 339 key 值 0 改动；en 无 CJK / 撇号 / 中文标点；占位符同集合；`i18n.test.ts` 593 通过（2027-01-02 批次 6-E）。
- [x] 语义 / 存储 / 关于三页迁移审阅：`semanticText.ts` 18（四表 8 key）；`SemanticPanel` 220 / `SemanticCategoriesSection` 147 / `SemanticScopeSection` 102 / `useSemanticModels` 146 / `useSemanticCategories` 108 / `StoragePanel` 266 / `StorageDataSection` 79 / `useStorageSettings` 138 / `useXmpSettings` 109 / `useConfigTransfer` 71 / `AboutPanel` 296 / `metricsView` 79（`metricsLines(report, locale = getLocale())`）/ `useAboutSettings` 153 / `thumbs.ts` 83（`THUMB_CACHE_LIMIT_OPTIONS` `labelKey`）/ `agentConnection.ts` 80（`AGENT_ERROR_CODES`）/ `AgentPanel.tsx` 231（仅 import 合并）/ `copy.ts` 已删除；DOM / 类名 / 交互不变（2027-01-02 批次 6-E）。
- [x] 测试：`i18n.test.ts` 593；`settingsCopy.test.ts` 改写（`translate('zh-CN', …)` + `metricsExported` 模板 + `AGENT_ERROR_CODES` 改从 `./agentConnection`，中文行 34 → 34，5 用例全过）；`metricsView.test.ts` 既有 9 条 0 改动 + 1 英文用例；`thumbs.test.ts` +1 英文用例；新增 `semanticText.test.ts` 2 用例 → `npm test` **99 文件 / 726 用例**全过（2027-01-02 批次 6-E）。
- [x] 截图与基线：`SCENES` 新增 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`（en: true）、`18-about-metrics` en: true（EN_SCENE_IDS 10 个）；脚本新增 `tpl` + 流程助手，流程 05 → 23 → 24 → 25 → 18 → 21 → 22 → 19，18 改 6 行 `[data-metrics-line]` JSON 逐行比对（`itemsAdded: 48`）；中文 25 场景（新增 `23-settings-semantic.png` 289,824 B / `24-settings-storage.png` 289,000 B / `25-settings-about.png` 292,712 B（热修后），旧 22 张 PNG 0 diff，`manifest.json` 25 条 10,935 B）`check:screenshots` 0 差异（`13` 525 px / 0.0386%）；英文 10 场景（01 / 05 289,611 B / 08 / 18 299,194 B（热修后本机）/ 19 / 21 / 22 / 23 294,572 B / 24 289,601 B / 25 293,636 B（热修后）+ manifest 10 条 5,306 B）`check:screenshots:en` 0 差异并人工复核 18 / 23 / 24 / 25；热修 `childEnv` 固定 `FRAMEPICK_UPDATE_URL=off` 并重录 25 中英与 18 英文（`6dc9a95`）（2027-01-02 批次 6-E）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **593/593**、I2 0、I3 **254 文件 / 4,182 行**未超，`--update` 只降 −14 文件 / −224 行）+ `--self-test` PASS；`check:architecture` ✓（**312** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；边界 0 diff（见硬约束 7）+ `tsconfig.json` 仅 +1 行；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-E）。
