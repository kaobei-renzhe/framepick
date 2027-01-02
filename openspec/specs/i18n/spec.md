# 规格 · i18n（国际化：类型化字典 + 语言设置 + `Intl` 工具 + 渲染层运行时 + `check:i18n` 守卫 + 英文截图基线口径）

> 当前事实规格（2027-01-02 批次 6-A `add-i18n-foundation` 归档时建立；**2027-01-02 批次 6-B `localize-welcome-onboarding` 归档时更新：字典 8 → 69 key、复数对首次落地、`formatRelative` 词典化、`--locale en` 英文截图基线口径、裸中文基线 285 文件 / 4,653 行**；**2027-01-02 批次 6-C `localize-settings-shell-appearance` 归档时更新：字典 69 → 124 key（设置壳 + 外观页 55）、皮肤 / 缩略图数据表 key 化、`copy.ts` 的 `APPEARANCE_*` 组迁出、英文基线 3 场景（+`05-settings`）、裸中文基线 281 文件 / 4,611 行**；**2027-01-02 批次 6-D `localize-settings-ai-pages` 归档时更新：字典 124 → 339 key（大模型页 + AI 助手接入页 + `llmHint` 215）、能力标题 / 短描述映射 `llmText.ts`、`llmHint` / `agentConnection` 双语、`copy.ts` 删 38 个 LLM / AGENT 导出、英文基线 6 场景（+19 / 21 / 22）、裸中文基线 268 文件 / 4,406 行**；**2027-01-02 批次 6-E `localize-settings-data-pages` 归档时更新：字典 339 → 593 key（语义搜图页 + 存储位置页 + 关于页 254），字典拆为入口 + `zh|en` 三分片（`common` / `settings-ai` / `settings-data`，`.ts` 后缀导入 + `tsconfig.json` `allowImportingTsExtensions`），嵌入模型元数据映射 `semanticText.ts`、`metricsView.ts` 双语、`THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey`、`copy.ts` 清零删除（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）、英文基线 10 场景（+18 / 23 / 24 / 25）、裸中文基线 254 文件 / 4,182 行**；**2027-01-02 批次 6-F `localize-shell-chrome` 归档时更新：字典 593 → 1026 key（外壳 chrome 433），新增 4 对纯数据分片 `shell` / `sidebar` / `toolbar` / `dialogs`（入口 + 七分片），`shared/menu.ts` 改 `labelKey`、`installAppMenu(locale)` 随切语言重装 + 窗口标题跟随、`main/ipc.ts` 系统对话框 / 用户可见报错走 `tr('dialog.*')`、`errorHint` 改 `hintKey` + 默认 locale 参数、命令面板关键词双语别名、截图脚本 8 类外壳选择器本地化 + `07` 英文 + 新增 `26-help-dialog`（英文基线 12 场景）、裸中文基线 237 文件 / 3,784 行**；**2027-01-02 批次 6-G1 `localize-feature-copies` 归档时更新：字典 1026 → 1292 key（主链路第一批 266：`flow.projects.*` 158 / `flow.delivery.*` 52 / `flow.pickbook.*` 36 / `flow.crash.*` 12 / `flow.agent.*` 8），新增 5 对纯数据分片 `flow-projects` / `flow-delivery` / `flow-pickbook` / `flow-crash` / `flow-agent`（入口 + 十二分片），5 个 feature `copy.ts` 清零删除、3 个 view 模块加 `locale: Locale = getLocale()` 默认参数 + 字面量 key 映射、25 个消费文件改 `t()` / 传 `locale`、`PickExportDialog` 394 → 391、截图脚本 15 处选择器本地化 + `06` / `10` / `14` / `15` / `17` / `20` 加英文（英文基线 18 场景，中文 26 场景 0 差异）、裸中文基线 232 文件 / 3,523 行**；**2027-01-02 批次 6-G2 `localize-cull-and-import` 归档时更新：字典 1292 → 1416 key（主链路第二批 124：`flow.cull.*` 56 / `flow.import.*` 68），新增 2 对纯数据分片 `flow-cull` / `flow-import`（入口 + 十四分片），挑片台 `features/cull/*` 6 文件 61 行 + 导入 `useImport` / 3 组件 68 行 CJK 归零、`CULL_EMPTY_TEXT` 删除、`cullView` 4 函数加 `locale: Locale = getLocale()` 默认参数、`FLAG_ACTIONS` 改 `labelKey: MessageKey`、`useCull` / `useImport` 改 `useI18n()`、`useCullKeys` 用 `translate(getLocale(), 'flow.cull.notInGroup')`，截图脚本 3 处选择器本地化 + `09` / `11` / `12` 加英文（英文基线 21 场景，旧 18 张不重录；中文 26 场景 0 差异）、裸中文基线 222 文件 / 3,394 行**；**2027-01-02 批次 6-G3 `localize-pick-and-export` 归档时更新：字典 1416 → 1636 key（主链路第三批 220：`flow.pick.*` 74 / `flow.pickimport.*` 28 / `flow.draft.*` 23 / `flow.deliver.*` 7 / `flow.pickexport.*` 33 / `flow.finals.*` 55），新增 2 对纯数据分片 `flow-pick` / `flow-export`（入口 + 十六分片），选片交付主链路 6 文件 216 行（`PickDelivery` 79 / `PickImportDialog` 34 / `PickExportDialog` 自身 28 / `FinalsExportDialog` 47 / `DraftPhotoPicker` 21 / `DeliverMode` 自身 7）CJK 归零、`PickDelivery` `STATE_LABEL_KEY` + `daysAgo` / `listTimestamp` 加 `locale` 默认参数、`PickImportDialog` 删除 `SAMPLE`、两导出弹窗 `POSITION_LABEL_KEY` 字面量映射 + `EDGES` / naming / collision / mode（copy）改 `labelKey`、`DeliverMode` 自身 7 key（parts 拼接），截图脚本 5 个替换点本地化 + `13` / `16` 加英文（英文基线 23 场景，旧 21 张不重录；中文 26 场景 0 差异）、裸中文基线 216 文件 / 3,178 行**）。
> 核心不变式：**默认 `'system'`，中文系统上现有行为不变**；只支持 `zh-CN` / `en-US` 两种界面语言（系统语言 `zh*` → `zh-CN`，其它 → `en-US`）；`zh-CN.ts` 是 `MessageKey` 唯一来源，只 import 同目录 `zh/*.ts` 纯数据分片（分片无任何 import）；`en-US.ts` 用 `Record<MessageKey, string>` 编译期对齐；**key 必须写全、不得动态拼接**；字典只放界面文案，不改图库数据 / schema（12）/ `productName` / appId；零依赖（只用原生 `Intl`）；**中文一字不改**（迁移时 zh 字典值 = 迁移前源码字面量 → 中文视觉基线 0 差异）；批次 6 拆法（2027-01-02 拆细）：6-A 地基 ✅ → 6-B 欢迎页与首启引导 ✅ → 6-C 设置壳与外观页 ✅ → 6-D 大模型页与 AI 助手接入页 ✅ → 6-E 语义搜图 / 存储位置 / 关于 ✅ → 6-F `localize-shell-chrome` ✅ → **6-G1 `localize-feature-copies` ✅** → **6-G2 `localize-cull-and-import` ✅** → **6-G3 `localize-pick-and-export` ✅** → 6-G4 `localize-workspace-ui` → 6-H `localize-content-data` → 6-I `i18n-acceptance`；批次 6 全部完成（6-I）前不发正式版本。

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

### 类型化字典（入口 `zh-CN.ts` 19 非空 / `en-US.ts` 36 非空 + `zh|en` 十六分片 · 共 **1636 key**）

- 入口与分片（6-E 起单文件、6-F 起 4 对第二批分片、6-G1 起 5 对第三批分片、6-G2 起 2 对第四批分片、6-G3 起 2 对第五批分片）：`zh-CN.ts`（19 非空）只 `import` 同目录 16 个纯数据分片（`./zh/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs,flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent,flow-cull,flow-import,flow-pick,flow-export}.ts`，**`.ts` 后缀**相对导入）并 `export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData, ...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs, ...zhFlowProjects, ...zhFlowDelivery, ...zhFlowPickbook, ...zhFlowCrash, ...zhFlowAgent, ...zhFlowCull, ...zhFlowImport, ...zhFlowPick, ...zhFlowExport } as const`、`export type MessageKey = keyof typeof zhCN`；`zh/common.ts`（127 非空，6-A/B/C 124 key）/ `zh/settings-ai.ts`（218 非空，6-D 215 key）/ `zh/settings-data.ts`（257 非空，6-E 254 key）/ `zh/shell.ts`（156 非空，6-F 153 key）/ `zh/sidebar.ts`（114 非空，6-F 111 key）/ `zh/toolbar.ts`（123 非空，6-F 120 key）/ `zh/dialogs.ts`（52 非空，6-F 49 key）/ `zh/flow-projects.ts`（161 非空，6-G1 158 key）/ `zh/flow-delivery.ts`（55 非空，6-G1 52 key）/ `zh/flow-pickbook.ts`（39 非空，6-G1 36 key）/ `zh/flow-crash.ts`（15 非空，6-G1 12 key）/ `zh/flow-agent.ts`（11 非空，6-G1 8 key）/ `zh/flow-cull.ts`（59 非空，6-G2 56 key）/ `zh/flow-import.ts`（71 非空，6-G2 68 key）/ `zh/flow-pick.ts`（135 非空，6-G3 132 key）/ `zh/flow-export.ts`（91 非空，6-G3 88 key）为纯数据分片（无任何 import / 运行时代码、`as const`）；`en-US.ts`（36 非空）`import type { MessageKey } from './zh-CN'` + `./en/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs,flow-projects,flow-delivery,flow-pickbook,flow-crash,flow-agent,flow-cull,flow-import,flow-pick,flow-export}.ts`（131 / 218 / 257 / 156 / 114 / 123 / 52 / 161 / 55 / 39 / 15 / 11 / 59 / 71 / 135 / 91 非空，普通对象字面量、无 import）组合 `export const enUS: Record<MessageKey, string> = { ... }`；`tsconfig.json` 增 `"allowImportingTsExtensions": true`；R3 350 上限不放宽（6-D 末 `zh-CN.ts` 343 / `en-US.ts` 347 已逼近上限 → 6-E/6-F/6-G1/6-G2/6-G3 分片）。缺 key / 多 key / 拼错 key → `typecheck` 报错；跨分片重复由 `i18n.test.ts` 精确 key 数 1636 兜底。
- 当前字典 **1636 key** = 6-A 的 8 个 `settings.language.*` + 6-B 新增 61 个（`app.name` 1 / `welcome.*` 29 / `welcome.heal.*` 5 / `onboarding.step.*` + `onboarding.dismiss` 7 / `firstRun.*` 7 / `time.*` 12）+ 6-C 新增 55 个（`settings.title` / `settings.close` / `settings.advanced` 3、`settings.tab.*` 12、`settings.appearance.*` 40）+ 6-D 新增 215 个（`llm.hint.*` 9、`settings.llm.*` 131、`settings.agent.*` 75）+ 6-E 新增 254 个（`settings.semantic.*` 90、`settings.storage.*` 102、`settings.about.*` 62）+ 6-F 新增 433 个（`common.*` 6、`shell.menu.*` 20、`shell.mode.*` 3、`shell.modeTabs.*` 4、`shell.help.*` 57、`shell.palette.*` 33、`shell.library.switch` 1、`shell.librarySwitcher.*` 17、`shell.contextMenu.*` 1、`shell.update.*` 6、`error.hint.*` 5、`shell.sidebar.*` 111、`shell.toolbar.*` 120、`dialog.*` 49）+ 6-G1 新增 266 个（`flow.projects.*` 158：含 `steps.*` 4 / `chips.*` 4 / `photosEmpty.*` 4 / `sourceBadges.*` 5；`flow.delivery.*` 52：含 `modeLabels.*` 4；`flow.pickbook.*` 36；`flow.crash.*` 12；`flow.agent.*` 8：含 `actions.*` 3）+ 6-G2 新增 124 个（`flow.cull.*` 56：含 `badge.*` 4 / `report.*` 4 / `progress.*` 2 / `flag.*` 3 / `compare.*` 9 / `reportCard.*` 4 / `notify.*` 7；`flow.import.*` 68：含 `status.*` 13 / `progress.*` 3 / `stat.*` 5 / `summary.*` 6 / `resume.*` 8 / `notify.*` 18）+ 6-G3 新增 220 个（`flow.pick.*` 74：含 `state.*` 3 / `time.*` 3 / `action.*` 4 / `group.*` 3 / `stat.*` 4 / `rowStat.*` 2 / `meta.*` 3 / `step.*` 3；`flow.pickimport.*` 28；`flow.draft.*` 23；`flow.deliver.*` 7；`flow.pickexport.*` 33：含 `pos*` 5；`flow.finals.*` 55：含 `edge.*` 5 / `pos*` 5）；I2 不允许未使用 key。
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


#### 6-F 新增 433 key（外壳 chrome：原生菜单 / 标题栏 / 侧栏 / 工具栏 / 帮助弹窗 / 命令面板 / 库切换器 / 系统对话框 / `errorHint`）

> 新增 4 对纯数据分片：`zh|en/shell.ts`（153）/ `sidebar.ts`（111）/ `toolbar.ts`（120）/ `dialogs.ts`（49）；表内顺序即分片内顺序；`shell.help.notes` 值内各含 1 个反引号字符（沉浸键），`shell.palette.kw.*` 以英文逗号 `,` 分隔。
##### shell 分片（common / shell.menu / shell.mode / shell.modeTabs / shell.help / shell.palette / shell.library / shell.librarySwitcher / shell.contextMenu / shell.update / error.hint）（153）

| key | zh-CN | en-US |
| --- | --- | --- |
| `common.save` | `保存` | `Save` |
| `common.close` | `关闭` | `Close` |
| `common.closeEsc` | `关闭（Esc）` | `Close (Esc)` |
| `common.pleaseSelect` | `请选择` | `Please select` |
| `common.toggleOn` | `开启` | `On` |
| `common.toggleOff` | `关闭` | `Off` |
| `shell.menu.file` | `文件` | `File` |
| `shell.menu.settings` | `设置` | `Settings` |
| `shell.menu.help` | `帮助` | `Help` |
| `shell.menu.importFiles` | `导入照片…` | `Import photos…` |
| `shell.menu.importFolder` | `导入文件夹…` | `Import folder…` |
| `shell.menu.switchLibrary` | `切换图库…` | `Switch library…` |
| `shell.menu.quit` | `退出` | `Quit` |
| `shell.menu.appearance` | `外观` | `Appearance` |
| `shell.menu.llm` | `大模型` | `AI models` |
| `shell.menu.semantic` | `语义搜图` | `Semantic search` |
| `shell.menu.storage` | `存储位置` | `Storage` |
| `shell.menu.about` | `关于拾帧` | `About Framepick` |
| `shell.menu.userGuide` | `使用说明` | `User guide` |
| `shell.menu.edit` | `编辑` | `Edit` |
| `shell.menu.undo` | `撤销` | `Undo` |
| `shell.menu.redo` | `重做` | `Redo` |
| `shell.menu.cut` | `剪切` | `Cut` |
| `shell.menu.copy` | `复制` | `Copy` |
| `shell.menu.paste` | `粘贴` | `Paste` |
| `shell.menu.selectAll` | `全选` | `Select All` |
| `shell.mode.library` | `图库` | `Library` |
| `shell.mode.cull` | `挑片台` | `Cull` |
| `shell.mode.deliver` | `交付` | `Deliver` |
| `shell.modeTabs.navAria` | `主导航` | `Main navigation` |
| `shell.modeTabs.paletteTitleMac` | `命令面板（⌘K）` | `Command palette (⌘K)` |
| `shell.modeTabs.paletteTitle` | `命令面板（Ctrl K）` | `Command palette (Ctrl K)` |
| `shell.modeTabs.paletteAria` | `打开命令面板` | `Open command palette` |
| `shell.help.title` | `使用说明` | `User guide` |
| `shell.help.quickStart` | `三分钟上手` | `Get started in three minutes` |
| `shell.help.quickStart1` | `新建图库：选一个文件夹，索引文件会放在里面（也可以在「设置 → 存储位置」改到别处）。` | `Create a library: pick a folder and the index files are stored inside it (you can move them later in Settings → Storage).` |
| `shell.help.quickStart2` | `导入照片：把文件夹拖进窗口，或点左下角「导入照片」。` | `Import photos: drag a folder into the window, or click "Import photos" at the bottom left.` |
| `shell.help.quickStart3` | `开始看：单击选中，双击或空格打开大图。` | `Start browsing: click to select, double-click or press Space to open the large view.` |
| `shell.help.shortcutsSection` | `常用快捷键` | `Keyboard shortcuts` |
| `shell.help.sc.arrows.key` | `方向键` | `Arrow keys` |
| `shell.help.sc.arrows.action` | `按画面位置移动选择` | `Move selection by position on screen` |
| `shell.help.sc.prevNext.key` | `J / K` | `J / K` |
| `shell.help.sc.prevNext.action` | `上一张 / 下一张` | `Previous / next photo` |
| `shell.help.sc.open.key` | `空格` | `Space` |
| `shell.help.sc.open.action` | `打开大图` | `Open the large view` |
| `shell.help.sc.rate.key` | `0–5` | `0–5` |
| `shell.help.sc.rate.action` | `打星` | `Set rating` |
| `shell.help.sc.flag.key` | `P / X / U` | `P / X / U` |
| `shell.help.sc.flag.action` | `留用 / 淘汰 / 清除旗标` | `Pick / reject / clear flag` |
| `shell.help.sc.selectAll.key` | `{mod} + A` | `{mod} + A` |
| `shell.help.sc.selectAll.action` | `全选当前已加载的照片` | `Select all loaded photos` |
| `shell.help.sc.undo.key` | `{mod} + Z` | `{mod} + Z` |
| `shell.help.sc.undo.action` | `撤销上一步` | `Undo the last step` |
| `shell.help.sc.modes.key` | `{mod} + 1 / 2 / 3` | `{mod} + 1 / 2 / 3` |
| `shell.help.sc.modes.action` | `切换 图库 / 挑片台 / 交付` | `Switch Library / Cull / Deliver` |
| `shell.help.sc.palette.key` | `{mod} + K` | `{mod} + K` |
| `shell.help.sc.palette.action` | `打开命令面板` | `Open the command palette` |
| `shell.help.sc.search.key` | `{mod} + F` | `{mod} + F` |
| `shell.help.sc.search.action` | `搜索` | `Search` |
| `shell.help.sc.settings.key` | `{mod} + ,` | `{mod} + ,` |
| `shell.help.sc.settings.action` | `打开设置` | `Open settings` |
| `shell.help.sc.refresh.key` | `F5` | `F5` |
| `shell.help.sc.refresh.action` | `刷新` | `Refresh` |
| `shell.help.sc.fullscreen.key` | `F11` | `F11` |
| `shell.help.sc.fullscreen.action` | `全屏` | `Full screen` |
| `shell.help.sc.remove.key` | `Delete` | `Delete` |
| `shell.help.sc.remove.action` | `从图库移出（原图不动）` | `Remove from library (originals stay)` |
| `shell.help.sc.close.key` | `Esc` | `Esc` |
| `shell.help.sc.close.action` | `关闭大图 / 取消选择` | `Close the large view / clear selection` |
| `shell.help.sc.cullRate.key` | `挑片台 0–5` | `Cull 0–5` |
| `shell.help.sc.cullRate.action` | `当前照片打星（0 清除）` | `Rate the current photo (0 clears)` |
| `shell.help.sc.cullFlag.key` | `挑片台 P / X / U` | `Cull P / X / U` |
| `shell.help.sc.cullFlag.action` | `保留 / 淘汰 / 清除旗标` | `Keep / reject / clear flag` |
| `shell.help.sc.cullNav.key` | `挑片台 J / K` | `Cull J / K` |
| `shell.help.sc.cullNav.action` | `下一张 / 上一张` | `Next / previous photo` |
| `shell.help.sc.cullCompare.key` | `挑片台 Space / Esc` | `Cull Space / Esc` |
| `shell.help.sc.cullCompare.action` | `单张 ⇄ 对比 / 退出对比或退出挑片台` | `Single ⇄ compare / leave compare or leave cull` |
| `shell.help.notes` | `大图里：滚轮或 + / − 缩放 · 0 适应窗口 · R / Shift + R 旋转 · N 开关档案 · F 开关框选 · ` 切换沉浸（隐藏 / 显示工具条）；Tab 在控件间移动焦点。 人像工作台从图库侧栏「人像」进入，不占用全局快捷键。macOS 上把 Ctrl 换成 Cmd。` | `In the large view: scroll or + / − to zoom · 0 to fit · R / Shift + R to rotate · N toggles the profile · F toggles the selection box · ` toggles immersive mode (hides / shows the toolbar); Tab moves focus between controls. Start the portrait workspace from "Portrait" in the library sidebar; it uses no global shortcuts. On macOS, use Cmd instead of Ctrl.` |
| `shell.help.faq` | `常见问题` | `FAQ` |
| `shell.help.faq.remove.q` | `删除会删掉原图吗？` | `Does deleting remove the original files?` |
| `shell.help.faq.remove.a` | `不会。只是从图库移出，硬盘上的文件原样保留，Ctrl / Cmd + Z 可以撤销。` | `No. The photo is only removed from the library; the file on disk stays untouched, and Ctrl / Cmd + Z undoes it.` |
| `shell.help.faq.upload.q` | `照片会被上传吗？` | `Are my photos uploaded?` |
| `shell.help.faq.upload.a` | `不会。除了你在设置里开了大模型后手动点的那些操作，其余全在本机完成。` | `No. Everything runs on this computer except the actions you explicitly trigger after enabling AI models in Settings.` |
| `shell.help.faq.raw.q` | `RAW 能调色吗？` | `Can I edit RAW colors?` |
| `shell.help.faq.raw.a` | `不能。拾帧只读 RAW 内嵌的预览图，负责看和挑，不代替 Lightroom。` | `No. Framepick only reads the preview embedded in RAW files for browsing and culling; it does not replace Lightroom.` |
| `shell.help.faq.index.q` | `索引文件能删吗？` | `Can I delete the index files?` |
| `shell.help.faq.index.a` | `能，删了重新导入即可。但标签、评分、笔记都存在索引里，删之前先备份。` | `Yes, delete them and import again. But tags, ratings and notes live in the index, so back it up first.` |
| `shell.help.faq.logs.q` | `出问题了怎么把日志发给开发者？` | `How do I send logs to the developer when something goes wrong?` |
| `shell.help.faq.logs.a` | `设置 → 关于 → 导出诊断日志，会生成一个 zip 压缩包，里面是脱敏的运行日志。把压缩包发给开发者即可，日志不含照片、图库路径与 API Key。` | `Go to Settings → About → Export diagnostic log. It creates a zip archive of sanitized runtime logs that you can send to the developer; the logs contain no photos, library paths or API keys.` |
| `shell.help.openDocs` | `在浏览器中打开完整文档 ↗` | `Open the full guide in your browser ↗` |
| `shell.palette.group.mode` | `模式` | `Mode` |
| `shell.palette.group.action` | `动作` | `Actions` |
| `shell.palette.group.photo` | `照片` | `Photos` |
| `shell.palette.item.modeLibrary` | `切到图库` | `Switch to Library` |
| `shell.palette.item.modeCull` | `切到挑片台` | `Switch to Cull` |
| `shell.palette.item.modeDeliver` | `切到交付` | `Switch to Deliver` |
| `shell.palette.item.settings` | `打开设置` | `Open settings` |
| `shell.palette.item.import` | `导入照片…` | `Import photos…` |
| `shell.palette.item.refresh` | `刷新图库` | `Refresh library` |
| `shell.palette.item.switchLibrary` | `切换图库…` | `Switch library…` |
| `shell.palette.item.backup` | `备份图库` | `Back up library` |
| `shell.palette.item.exportCsv` | `导出素材清单` | `Export photo list` |
| `shell.palette.item.autoBackup` | `自动备份设置` | `Auto backup settings` |
| `shell.palette.item.equipment` | `设备与搭配` | `Gear and kits` |
| `shell.palette.item.help` | `打开帮助` | `Open help` |
| `shell.palette.item.photoSearch` | `在照片中搜索 “{query}”` | `Search photos for "{query}"` |
| `shell.palette.kw.modeLibrary` | `图库,library,gallery,模式` | `library,gallery,mode` |
| `shell.palette.kw.modeCull` | `挑片台,挑片,cull,模式` | `cull,pick,mode` |
| `shell.palette.kw.modeDeliver` | `交付,选片,deliver,模式` | `deliver,delivery,mode` |
| `shell.palette.kw.settings` | `设置,偏好,settings,选项` | `settings,preferences,options` |
| `shell.palette.kw.import` | `导入,拖入,import` | `import,drag` |
| `shell.palette.kw.refresh` | `刷新,同步,scan,sync,refresh` | `refresh,sync,rescan,scan` |
| `shell.palette.kw.switchLibrary` | `切换图库,打开图库,图库列表,library,switch` | `switch,library,open library,libraries` |
| `shell.palette.kw.backup` | `备份,backup` | `backup,archive` |
| `shell.palette.kw.exportCsv` | `导出,素材清单,csv,export` | `export,csv,list` |
| `shell.palette.kw.autoBackup` | `自动备份,备份设置,auto backup` | `auto backup,schedule,automatic` |
| `shell.palette.kw.equipment` | `设备,器材,搭配,gear,equipment` | `gear,equipment,kit,kit list` |
| `shell.palette.kw.help` | `帮助,使用说明,快捷键,help` | `help,guide,shortcuts` |
| `shell.palette.title` | `命令面板` | `Command palette` |
| `shell.palette.placeholder` | `搜索模式、动作或照片…` | `Search modes, actions or photos…` |
| `shell.palette.listAria` | `命令列表` | `Command list` |
| `shell.palette.empty` | `没有匹配的条目` | `No matching items` |
| `shell.palette.footer` | `↑↓ 选择 · ↵ 执行 · Esc 关闭` | `↑↓ to select · ↵ to run · Esc to close` |
| `shell.library.switch` | `切换图库` | `Switch library` |
| `shell.librarySwitcher.count` | `{count} 个` | `{count} total` |
| `shell.librarySwitcher.loading` | `正在读取…` | `Loading…` |
| `shell.librarySwitcher.searchAria` | `搜索图库名或路径` | `Search library name or path` |
| `shell.librarySwitcher.searchPlaceholder` | `搜库名或路径…` | `Search name or path…` |
| `shell.librarySwitcher.loadingList` | `正在读取图库…` | `Loading libraries…` |
| `shell.librarySwitcher.emptyNoMatch` | `没有匹配的图库` | `No matching libraries` |
| `shell.librarySwitcher.empty` | `还没有其他图库` | `No other libraries yet` |
| `shell.librarySwitcher.current` | `当前` | `Current` |
| `shell.librarySwitcher.driveMissing` | `磁盘未连接` | `Drive not connected` |
| `shell.librarySwitcher.dirMissing` | `目录不见了` | `Folder not found` |
| `shell.librarySwitcher.indexMissing` | `索引丢失` | `Index missing` |
| `shell.librarySwitcher.meta` | `{count} 张 · {when}` | `{count} photo(s) · {when}` |
| `shell.librarySwitcher.relocate` | `重新定位` | `Relocate` |
| `shell.librarySwitcher.relocateFailed` | `重新定位失败` | `Relocation failed` |
| `shell.librarySwitcher.create` | `新建图库` | `New library` |
| `shell.librarySwitcher.footer` | `↑↓ 选择 · Enter 切换 · Esc 关闭` | `↑↓ to select · Enter to switch · Esc to close` |
| `shell.librarySwitcher.openOther` | `打开其他图库…` | `Open another library…` |
| `shell.contextMenu.aria` | `操作菜单` | `Actions menu` |
| `shell.update.availableVersion` | `发现新版本 v{version}，正在下载…` | `New version v{version} found, downloading…` |
| `shell.update.available` | `发现新版本，正在下载…` | `New version found, downloading…` |
| `shell.update.downloading` | `正在下载新版本 {percent}%` | `Downloading new version {percent}%` |
| `shell.update.downloadedVersion` | `新版本 v{version} 已就绪 · 重启安装` | `New version v{version} is ready · restart to install` |
| `shell.update.downloaded` | `新版本已就绪 · 重启安装` | `New version is ready · restart to install` |
| `shell.update.restartHint` | `重启并安装新版本` | `Restart and install new version` |
| `error.hint.heic` | `HEIC 需要系统解码器：Windows 设置 → 应用 → 可选功能 → 安装「HEIF 图像扩展」` | `HEIC needs a system decoder: Windows Settings → Apps → Optional features → install "HEIF Image Extensions"` |
| `error.hint.noSpace` | `磁盘空间不够，清理后再试` | `Not enough disk space; free some space and try again` |
| `error.hint.permission` | `没有权限访问这个位置，换个目录或检查文件占用` | `No permission to access this location; choose another folder or check whether a file is in use` |
| `error.hint.modelDownload` | `模型下载失败，检查网络后重试；也可换镜像源` | `Model download failed; check your network and try again, or switch to a mirror` |
| `error.hint.network` | `连不上服务，检查网络或代理后重试` | `Cannot reach the service; check your network or proxy and try again` |

##### sidebar 分片（shell.sidebar.*）（111）

| key | zh-CN | en-US |
| --- | --- | --- |
| `shell.sidebar.dir.collapse` | `折叠 {name}` | `Collapse {name}` |
| `shell.sidebar.dir.expand` | `展开 {name}` | `Expand {name}` |
| `shell.sidebar.folder.title` | `{name}{note}（右键更多操作；拖动可排序或改层级）` | `{name}{note} (right-click for more; drag to reorder or change level)` |
| `shell.sidebar.folder.collapseChildren` | `折叠子文件夹` | `Collapse subfolders` |
| `shell.sidebar.folder.expandChildren` | `展开子文件夹` | `Expand subfolders` |
| `shell.sidebar.folder.clearAria` | `取消选中文件夹 {name}` | `Clear folder selection: {name}` |
| `shell.sidebar.folder.clearTitle` | `取消选中（不删除文件夹）` | `Clear selection (folder is kept)` |
| `shell.sidebar.tag.title` | `{name}（右键删除；拖到另一个标签上可归为子级）` | `{name} (right-click to delete; drag onto another tag to nest it)` |
| `shell.sidebar.tag.expand` | `展开标签 {name}` | `Expand tag {name}` |
| `shell.sidebar.tag.collapse` | `折叠标签 {name}` | `Collapse tag {name}` |
| `shell.sidebar.tag.expandChildren` | `展开子标签` | `Expand subtags` |
| `shell.sidebar.tag.collapseChildren` | `折叠子标签` | `Collapse subtags` |
| `shell.sidebar.tag.clearAria` | `取消选中标签 {name}` | `Clear tag selection: {name}` |
| `shell.sidebar.tag.clearTitle` | `取消选中（不删除标签）` | `Clear selection (tag is kept)` |
| `shell.sidebar.facet.titlePicked` | `{name}：已选 {count} 个取值，点一下收起` | `{name}: {count} values selected, click to collapse` |
| `shell.sidebar.facet.titleExpand` | `{name}：展开后按取值筛选` | `{name}: expand to filter by value` |
| `shell.sidebar.facet.collapseAria` | `收起 {name}` | `Collapse {name}` |
| `shell.sidebar.facet.expandAria` | `展开 {name}` | `Expand {name}` |
| `shell.sidebar.facet.collapseValues` | `收起取值` | `Collapse values` |
| `shell.sidebar.facet.expandValues` | `展开取值` | `Expand values` |
| `shell.sidebar.facet.valueTitle` | `{facet}：{value}（同一分类多选取并集）` | `{facet}: {value} (multiple picks in one group combine with OR)` |
| `shell.sidebar.facet.empty` | `还没有取值，可在人像工作台里添加` | `No values yet — add them in the portrait workspace` |
| `shell.sidebar.nav.clientPicked` | `浏览页已选` | `Client page picks` |
| `shell.sidebar.nav.clientPickedTitle` | `最近一次浏览页里「要的 + 要修的」照片` | `Photos marked "wanted + to fix" on the latest client page` |
| `shell.sidebar.nav.delivery` | `选片交付` | `Client delivery` |
| `shell.sidebar.nav.deliveryTitle` | `从选片到交付在一屏走完：生成浏览页、粘贴反馈、导出成品` | `From client picks to delivery on one screen: create the client page, paste feedback and export finals` |
| `shell.sidebar.nav.allPhotos` | `全部照片` | `All photos` |
| `shell.sidebar.nav.portrait` | `人像` | `Portrait` |
| `shell.sidebar.nav.portraitTitle` | `按景别、光线、氛围等人像分类筛选与打标` | `Filter and tag by portrait categories such as framing, light and mood` |
| `shell.sidebar.nav.missing` | `文件丢失` | `Missing files` |
| `shell.sidebar.nav.missingTitle` | `原文件已经不在记录里的路径了，可以重新定位接回` | `The originals are no longer at the recorded paths; relocate to reconnect them` |
| `shell.sidebar.nav.errors` | `导入异常` | `Import errors` |
| `shell.sidebar.nav.errorsTitle` | `损坏或无法识别的文件，修好后重新导入即可` | `Damaged or unrecognized files; fix them and import again` |
| `shell.sidebar.nav.trash` | `回收站` | `Trash` |
| `shell.sidebar.nav.trashTitle` | `软删除的照片还能恢复；彻底删除只删记录和缩略图，不动原图` | `Soft-deleted photos can be restored; permanent deletion removes only records and thumbnails, never originals` |
| `shell.sidebar.more.collapse` | `收起更多功能` | `Collapse more features` |
| `shell.sidebar.more.expand` | `展开：选片交付等` | `Expand: client delivery and more` |
| `shell.sidebar.more.title` | `更多` | `More` |
| `shell.sidebar.more.itemTitle` | `{title}（点开后会固定在导航里）` | `{title} (opens once and stays pinned in the navigation)` |
| `shell.sidebar.sourceDirs.collapse` | `折叠源目录` | `Collapse source folders` |
| `shell.sidebar.sourceDirs.expand` | `展开源目录` | `Expand source folders` |
| `shell.sidebar.sourceDirs.title` | `源目录` | `Source folders` |
| `shell.sidebar.sourceDirs.hint` | `导入文件夹后按原目录归档` | `Imported folders are grouped by their original directory` |
| `shell.sidebar.folders.collapse` | `折叠文件夹；把文件夹拖到这里可移回顶层` | `Collapse folders; drop a folder here to move it back to the top level` |
| `shell.sidebar.folders.expand` | `展开文件夹；把文件夹拖到这里可移回顶层` | `Expand folders; drop a folder here to move it back to the top level` |
| `shell.sidebar.folders.title` | `文件夹` | `Folders` |
| `shell.sidebar.folders.new` | `新建文件夹` | `New folder` |
| `shell.sidebar.folders.newIn` | `在「{name}」下新建，回车确认` | `New folder inside "{name}", press Enter to confirm` |
| `shell.sidebar.folders.newName` | `文件夹名称，回车确认` | `Folder name, press Enter to confirm` |
| `shell.sidebar.folders.cancel` | `取消，建到顶层` | `Cancel, create at top level` |
| `shell.sidebar.folders.empty` | `还没有文件夹` | `No folders yet` |
| `shell.sidebar.tags.collapse` | `折叠标签；把标签拖到这里可移回顶层` | `Collapse tags; drop a tag here to move it back to the top level` |
| `shell.sidebar.tags.expand` | `展开标签；把标签拖到这里可移回顶层` | `Expand tags; drop a tag here to move it back to the top level` |
| `shell.sidebar.tags.title` | `标签` | `Tags` |
| `shell.sidebar.tags.collapseAll` | `收起标签` | `Collapse tags` |
| `shell.sidebar.tags.expandAll` | `展开全部标签` | `Expand all tags` |
| `shell.sidebar.tags.all` | `全部 {count} 个标签` | `All {count} tags` |
| `shell.sidebar.tags.portraitMoved` | `人像分类已收进「更多」` | `Portrait categories moved into "More"` |
| `shell.sidebar.tags.empty` | `在右侧详情里给照片打标签` | `Tag photos in the details panel on the right` |
| `shell.sidebar.smarts.collapse` | `折叠智能文件夹` | `Collapse smart folders` |
| `shell.sidebar.smarts.expand` | `展开智能文件夹` | `Expand smart folders` |
| `shell.sidebar.smarts.title` | `智能文件夹` | `Smart folders` |
| `shell.sidebar.smarts.itemTitle` | `{name}（右键可删除）` | `{name} (right-click to delete)` |
| `shell.sidebar.smarts.clearAria` | `取消选中智能文件夹 {name}` | `Clear smart folder selection: {name}` |
| `shell.sidebar.smarts.clearTitle` | `取消选中（不删除智能文件夹）` | `Clear selection (smart folder is kept)` |
| `shell.sidebar.smarts.empty` | `筛选后可在顶部保存` | `Apply filters, then save from the top bar` |
| `shell.sidebar.tools.collapse` | `收起工具` | `Collapse tools` |
| `shell.sidebar.tools.expand` | `展开工具：设备与搭配、备份、语义搜图等` | `Expand tools: gear, backup, semantic search and more` |
| `shell.sidebar.tools.title` | `工具` | `Tools` |
| `shell.sidebar.tools.equipment` | `设备与搭配` | `Gear and kits` |
| `shell.sidebar.tools.equipmentTitle` | `管理机身、镜头、三脚架等设备，按拍摄场景挑搭配` | `Manage camera bodies, lenses, tripods and other gear, and pick kits by shooting scenario` |
| `shell.sidebar.tools.semantic` | `语义搜图` | `Semantic search` |
| `shell.sidebar.tools.semanticTitle` | `为照片建立本地语义向量，用于自然语言搜图和找相似` | `Build local semantic vectors for photos, for natural-language search and similar-photo lookup` |
| `shell.sidebar.tools.semanticNotDownloaded` | `未下载模型` | `Model not downloaded` |
| `shell.sidebar.tools.semanticRunning` | `进行中…` | `In progress…` |
| `shell.sidebar.tools.autoTag` | `自动归类` | `Auto-categorization` |
| `shell.sidebar.tools.autoTagTitle` | `用本地模型把照片自动归到风景、人像等分类标签` | `Use a local model to assign photos to categories such as landscape and portrait` |
| `shell.sidebar.tools.relocate` | `重新定位` | `Relocate` |
| `shell.sidebar.tools.relocateTitleLast` | `上次定位：{dir}` | `Last relocated: {dir}` |
| `shell.sidebar.tools.relocateTitle` | `文件搬家后，按目录结构和内容接回丢失的照片` | `After files move, reconnect missing photos by folder structure and content` |
| `shell.sidebar.tools.backup` | `备份图库` | `Back up library` |
| `shell.sidebar.tools.backupTitle` | `把图库的数据文件打包成 zip` | `Package the library data files into a zip` |
| `shell.sidebar.tools.restore` | `从备份恢复` | `Restore from backup` |
| `shell.sidebar.tools.restoreTitle` | `从 zip 备份恢复到一个新文件夹` | `Restore from a zip backup into a new folder` |
| `shell.sidebar.tools.autoBackup` | `自动备份` | `Auto backup` |
| `shell.sidebar.tools.autoBackupTitle` | `设置定时自动备份` | `Schedule automatic backups` |
| `shell.sidebar.tools.exportCsv` | `导出素材清单` | `Export photo list` |
| `shell.sidebar.tools.exportCsvTitle` | `导出 CSV 素材清单` | `Export a CSV photo list` |
| `shell.sidebar.import.first` | `导入第一张照片` | `Import your first photo` |
| `shell.sidebar.import.more` | `继续导入照片` | `Import more photos` |
| `shell.sidebar.import.button` | `导入照片` | `Import photos` |
| `shell.sidebar.moreActions` | `更多操作` | `More actions` |
| `shell.sidebar.more.sync` | `刷新图库` | `Refresh library` |
| `shell.sidebar.more.syncTitle` | `重新扫描源目录：补上新照片、标记已删除、刷新被覆盖修改的照片` | `Rescan source folders: add new photos, mark deleted ones and refresh photos that were modified` |
| `shell.sidebar.more.importFolder` | `导入文件夹` | `Import folder` |
| `shell.sidebar.more.importFolderTitle` | `选择一个文件夹导入` | `Choose a folder to import` |
| `shell.sidebar.more.rescan` | `扫描` | `Scan` |
| `shell.sidebar.more.rescanTitle` | `重新扫描当前图库` | `Rescan the current library` |
| `shell.sidebar.more.duplicates` | `查找重复` | `Find duplicates` |
| `shell.sidebar.more.duplicatesTitle` | `按内容找出重复照片` | `Find duplicate photos by content` |
| `shell.sidebar.more.settings` | `设置` | `Settings` |
| `shell.sidebar.more.settingsTitle` | `外观、大模型、语义搜图与存储位置` | `Appearance, AI models, semantic search and storage` |
| `shell.sidebar.stats` | `{tags} 个标签 · {folders} 个文件夹` | `{tags} tags · {folders} folders` |
| `shell.sidebar.folderMenu.newChild` | `新建子文件夹` | `New subfolder` |
| `shell.sidebar.folderMenu.rename` | `重命名…` | `Rename…` |
| `shell.sidebar.folderMenu.setCover` | `把当前照片设为封面` | `Use current photo as cover` |
| `shell.sidebar.folderMenu.delete` | `删除文件夹` | `Delete folder` |
| `shell.sidebar.clearHint` | `× 只取消选中` | `× clears selection only` |
| `shell.sidebar.kind.tag` | `标签` | `tag` |
| `shell.sidebar.kind.smart` | `智能文件夹` | `smart folder` |
| `shell.sidebar.deleteKind` | `删除{kind}` | `Delete {kind}` |

##### toolbar 分片（shell.toolbar.*）（120）

| key | zh-CN | en-US |
| --- | --- | --- |
| `shell.toolbar.semanticTitleActiveProgress` | `正在用画面语义搜索（已索引 {indexed}/{total}），点此切回普通搜索` | `Searching by image content (indexed {indexed}/{total}); click to switch back to normal search` |
| `shell.toolbar.semanticTitleActive` | `正在用画面语义搜索，点此切回普通搜索` | `Searching by image content; click to switch back to normal search` |
| `shell.toolbar.semanticTitle` | `用自然语言描述画面来找图（本地模型，不上传）` | `Describe the scene in plain words to find photos (local model, nothing uploaded)` |
| `shell.toolbar.searchAriaSemantic` | `描述画面搜图` | `Describe the scene to search` |
| `shell.toolbar.searchAria` | `搜索照片` | `Search photos` |
| `shell.toolbar.searchPlaceholderSemantic` | `描述画面，比如「海边的日落」…` | `Describe the scene, e.g. "sunset by the sea"…` |
| `shell.toolbar.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search file names, tags, notes…` |
| `shell.toolbar.filtersCollapse` | `收起筛选条件` | `Collapse filters` |
| `shell.toolbar.filtersExpand` | `展开筛选条件` | `Expand filters` |
| `shell.toolbar.filters` | `筛选` | `Filters` |
| `shell.toolbar.visionBlockedTitle` | `当前模型看不了图。到设置 → 大模型里换一个视觉模型后，AI 入口会恢复。` | `The current model cannot view images. Switch to a vision model in Settings → AI models to restore the AI entry points.` |
| `shell.toolbar.visionBlocked` | `当前模型看不了图` | `Current model cannot view images` |
| `shell.toolbar.sortTitle` | `排序方式` | `Sort by` |
| `shell.toolbar.sort.added` | `最新导入` | `Recently added` |
| `shell.toolbar.sort.mtime` | `拍摄时间` | `Capture time` |
| `shell.toolbar.sort.name` | `名称` | `Name` |
| `shell.toolbar.sort.rating` | `星级` | `Rating` |
| `shell.toolbar.sort.size` | `文件大小` | `File size` |
| `shell.toolbar.sort.ai` | `AI 评分` | `AI score` |
| `shell.toolbar.viewTitle` | `视图设置：缩略图大小与连拍展开` | `View settings: thumbnail size and burst expansion` |
| `shell.toolbar.view` | `视图` | `View` |
| `shell.toolbar.thumbSize` | `缩略图大小` | `Thumbnail size` |
| `shell.toolbar.burstTitle` | `把连拍组拆开显示` | `Show burst groups expanded` |
| `shell.toolbar.burstCollapse` | `收起连拍` | `Collapse bursts` |
| `shell.toolbar.burstExpand` | `展开连拍` | `Expand bursts` |
| `shell.toolbar.countTop` | `最相关的 {total} 张` | `Top {total} photo(s)` |
| `shell.toolbar.count` | `{total} 张` | `{total} photo(s)` |
| `shell.toolbar.resultRange` | `结果范围` | `Result range` |
| `shell.toolbar.cap.precise` | `精确` | `Precise` |
| `shell.toolbar.cap.preciseHint` | `最像的 50 张` | `50 closest matches` |
| `shell.toolbar.cap.normal` | `标准` | `Standard` |
| `shell.toolbar.cap.normalHint` | `最相关的 200 张` | `200 most relevant` |
| `shell.toolbar.cap.all` | `全部` | `All` |
| `shell.toolbar.cap.allHint` | `不限条数` | `No limit` |
| `shell.toolbar.showingTop` | `展示最相关的 {total} 张 · 候选 {matched} 张` | `Showing top {total} · {matched} candidate(s)` |
| `shell.toolbar.candidates` | `候选 {matched} 张` | `{matched} candidate(s)` |
| `shell.toolbar.trashNote` | `回收站里的照片可以恢复；彻底删除只删记录和缩略图，原图不动。` | `Photos in the trash can be restored; permanent deletion removes only records and thumbnails, never originals.` |
| `shell.toolbar.emptyTrash` | `清空回收站` | `Empty trash` |
| `shell.toolbar.filter.rating` | `星级` | `Rating` |
| `shell.toolbar.filter.ratingAll` | `星级` | `Rating` |
| `shell.toolbar.filter.rating1` | `星级 · 1★以上` | `Rating · 1★ and up` |
| `shell.toolbar.filter.rating2` | `星级 · 2★以上` | `Rating · 2★ and up` |
| `shell.toolbar.filter.rating3` | `星级 · 3★以上` | `Rating · 3★ and up` |
| `shell.toolbar.filter.rating4` | `星级 · 4★以上` | `Rating · 4★ and up` |
| `shell.toolbar.filter.rating5` | `星级 · 5★` | `Rating · 5★` |
| `shell.toolbar.filter.ratingTitle` | `按星级筛选` | `Filter by rating` |
| `shell.toolbar.filter.aiScore` | `AI 评分` | `AI score` |
| `shell.toolbar.filter.aiScoreAll` | `AI 评分` | `AI score` |
| `shell.toolbar.filter.aiScore60` | `AI 评分 · ≥60` | `AI score · ≥60` |
| `shell.toolbar.filter.aiScore70` | `AI 评分 · ≥70` | `AI score · ≥70` |
| `shell.toolbar.filter.aiScore80` | `AI 评分 · ≥80` | `AI score · ≥80` |
| `shell.toolbar.filter.aiScore90` | `AI 评分 · ≥90` | `AI score · ≥90` |
| `shell.toolbar.filter.aiScoreUnscored` | `AI 评分 · 未评` | `AI score · Unscored` |
| `shell.toolbar.filter.aiScoreTitle` | `按大模型质量评分筛选` | `Filter by model quality score` |
| `shell.toolbar.filter.orientation` | `构图` | `Composition` |
| `shell.toolbar.filter.orientationAll` | `构图` | `Composition` |
| `shell.toolbar.filter.orientationLandscape` | `构图 · 横向` | `Composition · Landscape` |
| `shell.toolbar.filter.orientationPortrait` | `构图 · 纵向` | `Composition · Portrait` |
| `shell.toolbar.filter.orientationSquare` | `构图 · 方形` | `Composition · Square` |
| `shell.toolbar.filter.orientationTitle` | `按画面构图筛选` | `Filter by composition` |
| `shell.toolbar.filter.flag` | `旗标` | `Flag` |
| `shell.toolbar.filter.flagAll` | `旗标` | `Flag` |
| `shell.toolbar.filter.flagPicked` | `旗标 · 留用` | `Flag · Picked` |
| `shell.toolbar.filter.flagRejected` | `旗标 · 淘汰` | `Flag · Rejected` |
| `shell.toolbar.filter.flagNotRejected` | `旗标 · 非淘汰` | `Flag · Not rejected` |
| `shell.toolbar.filter.flagNotPicked` | `旗标 · 非留用` | `Flag · Not picked` |
| `shell.toolbar.filter.flagTitle` | `按旗标筛选` | `Filter by flag` |
| `shell.toolbar.filter.clear` | `清除{label}筛选` | `Clear {label} filter` |
| `shell.toolbar.clearMissing` | `清理丢失记录` | `Clear missing records` |
| `shell.toolbar.clearMissingTitle` | `把文件已丢失的索引记录移出图库；磁盘上的原图不受影响，可撤销` | `Remove index records whose files are missing from the library; originals on disk are unaffected and this can be undone` |
| `shell.toolbar.aiFilter` | `AI 筛选` | `AI filter` |
| `shell.toolbar.aiFilterTitle` | `用一句话描述要挑哪些图，让大模型帮你筛（会调用模型）` | `Describe which photos to pick in one sentence and let the model filter them (calls the model)` |
| `shell.toolbar.colorFilter` | `主色` | `Main color` |
| `shell.toolbar.colorFilterTitle` | `按照片画面的主色筛图，点开选一个色块` | `Filter by the dominant color of the photo; open to pick a swatch` |
| `shell.toolbar.colorClear` | `清除主色筛选` | `Clear color filter` |
| `shell.toolbar.aiRuleTitle` | `AI 筛选：{rule}（点击取消）` | `AI filter: {rule} (click to clear)` |
| `shell.toolbar.retry` | `重试这 {total} 张` | `Retry these {total} photo(s)` |
| `shell.toolbar.retryTitle` | `重新读取这批文件，修好的会自动回到图库` | `Re-read these files; fixed ones return to the library automatically` |
| `shell.toolbar.errors` | `导入异常` | `Import errors` |
| `shell.toolbar.clearFilters` | `清除筛选` | `Clear filters` |
| `shell.toolbar.smartName` | `智能文件夹名称` | `Smart folder name` |
| `shell.toolbar.saveSmartTitle` | `把当前筛选条件保存成智能文件夹` | `Save the current filters as a smart folder` |
| `shell.toolbar.saveSmart` | `保存筛选` | `Save filters` |
| `shell.toolbar.colorPanelLabel` | `按照片画面的主色筛图：` | `Filter by the dominant color of the photo:` |
| `shell.toolbar.colorAny` | `不限` | `Any` |
| `shell.toolbar.colorHelp` | `主色是导入照片时从画面里提取的。点一个色块，只留下以这个色系为主的照片；再点同一个色块或「不限」就取消。这个条件也会一起存进智能文件夹。` | `The main color is extracted from the photo when imported. Click a swatch to keep only photos dominated by that color family; click the same swatch or "Any" to clear it. This condition is also saved in smart folders.` |
| `shell.toolbar.selected` | `已选 {count} 张` | `{count} selected` |
| `shell.toolbar.restore` | `恢复` | `Restore` |
| `shell.toolbar.restoreTitle` | `把选中的照片恢复到主图库` | `Restore the selected photos to the main library` |
| `shell.toolbar.purge` | `彻底删除` | `Delete permanently` |
| `shell.toolbar.purgeTitle` | `删除记录与缩略图缓存；磁盘上的原图不受影响，且无法撤销` | `Delete records and thumbnail cache; originals on disk are unaffected, and this cannot be undone` |
| `shell.toolbar.note` | `备注` | `Note` |
| `shell.toolbar.noteTitle` | `给选中的照片批量写备注` | `Write a note for the selected photos` |
| `shell.toolbar.addToFolder` | `加入文件夹` | `Add to folder` |
| `shell.toolbar.flagPick` | `标为留用` | `Mark as picked` |
| `shell.toolbar.flagReject` | `标为淘汰` | `Mark as rejected` |
| `shell.toolbar.flagClear` | `清除旗标` | `Clear flag` |
| `shell.toolbar.saveDraft` | `存为待交付` | `Save as draft` |
| `shell.toolbar.saveDraftTitle` | `先存成「待交付」，之后在侧栏「选片交付」里生成浏览页` | `Save as a draft first, then create the client page from "Client delivery" in the sidebar` |
| `shell.toolbar.exportPick` | `生成浏览页` | `Create client page` |
| `shell.toolbar.exportPickTitle` | `把选中的照片生成一个能直接点开的浏览页` | `Create a client page from the selected photos that opens with one click` |
| `shell.toolbar.exportFinals` | `导出成品` | `Export finals` |
| `shell.toolbar.exportFinalsTitle` | `按尺寸/质量导出 JPEG，或原样复制原件到文件夹` | `Export JPEG by size and quality, or copy originals to a folder as they are` |
| `shell.toolbar.score` | `AI 评分` | `AI score` |
| `shell.toolbar.scoring` | `评分中…` | `Scoring…` |
| `shell.toolbar.scoreTitle` | `用 AI 给选中的图评分（一次最多 12 张），结果会存进图库；本机模型不计额度` | `Rate the selected photos with AI (up to 12 at a time); results are saved in the library; local models do not count against the quota` |
| `shell.toolbar.autoTag` | `AI 分类` | `AI tagging` |
| `shell.toolbar.autoTagging` | `分类中…` | `Tagging…` |
| `shell.toolbar.autoTagTitle` | `AI 分类（自定义模型，最多 12 张）。比本地零样本准；本机模型不计额度，外部服务会计入额度。` | `AI tagging (custom model, up to 12 photos). More accurate than local zero-shot; local models do not count against the quota, external services do.` |
| `shell.toolbar.stack` | `堆叠` | `Stack` |
| `shell.toolbar.stackTitle` | `把选中的照片堆成一组` | `Stack the selected photos into one group` |
| `shell.toolbar.remove` | `移除` | `Remove` |
| `shell.toolbar.notePlaceholder` | `写给这 {count} 张的备注…` | `Note for these {count} photo(s)…` |
| `shell.toolbar.noteAppend` | `追加` | `Append` |
| `shell.toolbar.noteReplace` | `替换` | `Replace` |
| `shell.toolbar.noteAppendTitle` | `接在已有备注后面，空备注直接写入` | `Append after the existing note; empty notes are written directly` |
| `shell.toolbar.noteReplaceTitle` | `覆盖原有备注` | `Overwrite the existing note` |
| `shell.toolbar.noteBusy` | `写入中…` | `Writing…` |
| `shell.toolbar.noteApply` | `应用` | `Apply` |
| `shell.toolbar.clearSelection` | `取消选择` | `Clear selection` |

##### dialogs 分片（dialog.*）（49）

| key | zh-CN | en-US |
| --- | --- | --- |
| `dialog.cancel` | `取消` | `Cancel` |
| `dialog.confirm` | `确定` | `OK` |
| `dialog.gotIt` | `知道了` | `Got it` |
| `dialog.overwrite` | `覆盖` | `Overwrite` |
| `dialog.pick.library` | `选择图库文件夹` | `Choose a library folder` |
| `dialog.pick.indexDir` | `选择索引存放文件夹（只放索引与缓存，不动原图）` | `Choose a folder for the index (index and cache only; originals stay put)` |
| `dialog.pick.relocateLibrary` | `选择这个图库现在所在的文件夹` | `Choose the folder where this library now lives` |
| `dialog.pick.logo` | `选择水印 logo（建议透明 PNG）` | `Choose a watermark logo (transparent PNG recommended)` |
| `dialog.pick.exportDir` | `选择导出文件夹` | `Choose an export folder` |
| `dialog.pick.images` | `选择图片` | `Choose photos` |
| `dialog.pick.importFolder` | `选择要导入的文件夹` | `Choose a folder to import` |
| `dialog.pick.relocateImages` | `选择图片现在所在的文件夹` | `Choose the folder where the photos now live` |
| `dialog.pick.autoBackup` | `选择自动备份保存位置` | `Choose where automatic backups are saved` |
| `dialog.pick.portraitModel` | `选择人像检测模型` | `Choose a portrait detection model` |
| `dialog.save.backup` | `保存图库备份` | `Save library backup` |
| `dialog.save.exportCsv` | `导出素材清单` | `Export photo list` |
| `dialog.save.diag` | `导出诊断日志` | `Export diagnostic log` |
| `dialog.save.exportConfig` | `导出配置` | `Export config` |
| `dialog.open.importConfig` | `导入配置` | `Import config` |
| `dialog.pick.exportTitle` | `选片` | `Client picks` |
| `dialog.filter.rawPhotos` | `图片与 RAW` | `Photos and RAW` |
| `dialog.filter.images` | `图片` | `Images` |
| `dialog.filter.zip` | `Zip 压缩包` | `Zip archive` |
| `dialog.filter.csv` | `CSV 表格` | `CSV table` |
| `dialog.filter.onnx` | `ONNX 模型` | `ONNX model` |
| `dialog.backup.title` | `备份整个图库` | `Back up the entire library` |
| `dialog.backup.detail` | `会把图库的数据文件（标签、评分、备注、文件夹、堆叠）打包成 zip，原图不会被复制。` | `Packages the library data files (tags, ratings, notes, folders, stacks) into a zip; originals are not copied.` |
| `dialog.backup.confirm` | `开始备份` | `Start backup` |
| `dialog.backup.checkbox` | `同时打包缩略图与预览（体积更大，恢复后无需重新生成）` | `Also include thumbnails and previews (larger; no regeneration needed after restore)` |
| `dialog.restore.pickTitle` | `选择拾帧备份文件` | `Choose a Framepick backup file` |
| `dialog.restore.targetTitle` | `选择恢复到的文件夹（建议新建一个空文件夹）` | `Choose the folder to restore into (a new empty folder is recommended)` |
| `dialog.restore.sameTitle` | `不能恢复到当前正在使用的图库` | `Cannot restore into the library currently in use` |
| `dialog.restore.sameDetail` | `请选择另一个文件夹，或先用左上角「切换图库」关掉当前图库再恢复。` | `Choose another folder, or close the current library with "Switch library" at the top left before restoring.` |
| `dialog.restore.existingTitle` | `目标文件夹已经有图库` | `The target folder already contains a library` |
| `dialog.restore.existingDetail` | `继续会覆盖其中的图库数据与缓存文件，请确认没有需要的旧数据。` | `Continuing overwrites its library data and cache files; make sure no old data is still needed.` |
| `dialog.error.importRunning` | `正在导入图片，等导入结束后再切换图库` | `Photos are being imported; wait for the import to finish before switching libraries` |
| `dialog.error.mustPickCreate` | `请通过「选择文件夹」创建图库` | `Create a library through "Choose folder"` |
| `dialog.error.mustPickOpen` | `请通过「打开图库」选择文件夹` | `Choose a folder through "Open library"` |
| `dialog.error.libraryMissing` | `图库目录不存在` | `The library folder does not exist` |
| `dialog.error.mustPickMoveIndex` | `请通过「选择文件夹」移动索引` | `Move the index through "Choose folder"` |
| `dialog.error.noPhotosSelected` | `没有选中照片` | `No photos selected` |
| `dialog.error.pickSessionMissing` | `选片单不存在` | `The client pick list does not exist` |
| `dialog.error.pickSessionSent` | `这单已经生成过选片页了` | `A client page has already been generated for this list` |
| `dialog.error.importRunningRestore` | `正在导入图片，等导入结束后再恢复图库` | `Photos are being imported; wait for the import to finish before restoring a library` |
| `dialog.error.pathUnavailable` | `路径不可用` | `The path is unavailable` |
| `dialog.error.onlyAppDataDir` | `只能打开应用自己的数据目录` | `Only the app data folder can be opened` |
| `dialog.error.cannotOpenExecutable` | `不能打开可执行文件` | `Executable files cannot be opened` |
| `dialog.error.unknownEmbeddingModel` | `未知的语义模型` | `Unknown semantic model` |
| `dialog.error.callFailed` | `调用失败` | `Call failed` |



- 复数对（6-B 首次落地）：`welcome.count_one` / `welcome.count_other`（zh 均 `{n} 张`；en `{n} photo` / `{n} photos`）与 5 组 `time.{minutes,hours,days,months,years}Ago_one` / `_other`（zh 均 `{n} …前`；en 单数无 s / 复数加 s）。调用方：`Welcome.tsx` 计数 `entry.itemCount === 1 ? 'welcome.count_one' : 'welcome.count_other'`；`lib/format.ts` 的 `agoKey(unit, n)` 返回字面量 key。
- 运行时（`index.ts`）：`DICTIONARIES: Record<Locale, Record<MessageKey, string>>`；`interpolate(template, params?)`（`{name}` 全量替换；`params` 缺失 / `undefined` / `null` 保留 `{name}` 原样；无 params 原样返回）；`translate(locale, key, params?)`（未知 key 运行时返回 `String(key)` 本身，不抛错）。


#### 6-G1 新增 266 key（主链路第一批：项目 / 交付增强 / 选片册 / 崩溃引导 / 外部助手确认）

- 落点：5 对新分片 `zh|en/flow-projects.ts`（158）/ `flow-delivery.ts`（52）/ `flow-pickbook.ts`（36）/ `flow-crash.ts`（12）/ `flow-agent.ts`（8）；命名与 `copy.ts` 键路径一一对应（`flow.projects.<同 PROJECTS_COPY 键路径>` 等，嵌套对象用点号 `steps.*` / `chips.*` / `photosEmpty.*` / `sourceBadges.*` / `modeLabels.*` / `actions.*`）；旧 1026 key 0 改动。
- 硬性口径：zh 值 = 迁移前 `copy.ts` 文案逐字（含 `…` `：` `「」` `·` `——` `（` `×` `≤`）；en 无 CJK / 无撇号 / 无中文标点；占位符同集合；计数名词用 `(s)` 写法。
- 五处特殊口径：① `flow.projects.statsLine` 四占位 `{originals}` `{retouchedOriginals}` `{selected}` `{delivered}`；② `flow.projects.importProgress` 模板 `正在导入 {done} / {total}{current}`（`current` 由 view 拼 ` · ${current}` 或空串）；③ `flow.delivery.edgeLabel` 只存 `长边 {edge}`、null 分支用 `flow.delivery.originalSize`；④ `flow.delivery.renamedSuffix` / `skippedSuffix` 值以 1 个空格开头，`flow.pickbook.noticeFailed` 的 en 值以 1 个空格开头（zh 以全角 `（` 开头）；⑤ `pairingConfidence` 不进字典（`confidenceText` 保留 `${Math.round(c * 100)}%`）。
- 同值不同 key 不合并：`flow.projects.cancel` / `flow.delivery.cancel` / `flow.pickbook.cancel` 各归各域（与 `dialog.cancel` 并存）；`flow.crash.close`（`知道了`）与 `dialog.gotIt` 同值。

##### flow-projects 分片（flow.projects.*，158）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.projects.tabsLabel` | `交付视图` | `Delivery view` |
| `flow.projects.tabProjects` | `项目` | `Projects` |
| `flow.projects.tabSessions` | `选片单` | `Pick lists` |
| `flow.projects.noLibraryTitle` | `先打开图库` | `Open a library first` |
| `flow.projects.noLibraryBody` | `项目和选片单都需要图库。` | `Projects and pick lists both need a library.` |
| `flow.projects.backToLibrary` | `回到图库` | `Back to library` |
| `flow.projects.listTitle` | `项目` | `Projects` |
| `flow.projects.listSubtitle` | `共 {count} 个项目` | `{count} project(s)` |
| `flow.projects.newProject` | `新建项目` | `New project` |
| `flow.projects.listLoading` | `正在读取项目…` | `Loading projects…` |
| `flow.projects.listError` | `读取项目失败：{message}` | `Failed to load projects: {message}` |
| `flow.projects.listEmptyTitle` | `还没有项目` | `No projects yet` |
| `flow.projects.listEmptyBody` | `把一次拍摄的照片归成一个项目，选片与交付都在这里继续。` | `Group the photos from one shoot into a project, then pick and deliver from here.` |
| `flow.projects.listEmptyAction` | `新建第一个项目` | `Create your first project` |
| `flow.projects.deliveredBadge` | `已交付` | `Delivered` |
| `flow.projects.statsLine` | `入围 {originals} · 已修 {retouchedOriginals} · 已选 {selected} · 已交付 {delivered}` | `Originals {originals} · Retouched {retouchedOriginals} · Selected {selected} · Delivered {delivered}` |
| `flow.projects.ungroupedTitle` | `未分组 {count} 张` | `Ungrouped {count}` |
| `flow.projects.ungroupedHint` | `没有归入项目的照片` | `Photos not in any project` |
| `flow.projects.ungroupedAction` | `去图库看看` | `Browse library` |
| `flow.projects.ungroupedNone` | `照片都已归入项目` | `All photos are in projects` |
| `flow.projects.backToProjects` | `项目` | `Projects` |
| `flow.projects.edit` | `编辑` | `Edit` |
| `flow.projects.delete` | `删除` | `Delete` |
| `flow.projects.markDelivered` | `标记已交付` | `Mark delivered` |
| `flow.projects.unmarkDelivered` | `取消已交付` | `Unmark delivered` |
| `flow.projects.deliveredState` | `已交付` | `Delivered` |
| `flow.projects.steps.originals` | `入围` | `Originals` |
| `flow.projects.steps.retouchedOriginals` | `已修` | `Retouched` |
| `flow.projects.steps.selected` | `已选` | `Selected` |
| `flow.projects.steps.delivered` | `已交付` | `Delivered` |
| `flow.projects.chips.original` | `原片` | `Originals` |
| `flow.projects.chips.retouched` | `成片` | `Retouched` |
| `flow.projects.chips.pending` | `待修` | `To retouch` |
| `flow.projects.chips.delivered` | `已交付` | `Delivered` |
| `flow.projects.chipsLabel` | `筛选照片` | `Filter photos` |
| `flow.projects.loadError` | `读取项目失败：{message}` | `Failed to load project: {message}` |
| `flow.projects.photosLoading` | `正在读取照片…` | `Loading photos…` |
| `flow.projects.photosError` | `读取照片失败：{message}` | `Failed to load photos: {message}` |
| `flow.projects.photosEmpty.original` | `项目里还没有原片` | `No originals in this project yet` |
| `flow.projects.photosEmpty.retouched` | `还没有成片` | `No retouched photos yet` |
| `flow.projects.photosEmpty.pending` | `没有待修的原片` | `No originals waiting for retouching` |
| `flow.projects.photosEmpty.delivered` | `还没标记交付` | `Nothing marked as delivered yet` |
| `flow.projects.missingBadge` | `文件缺失` | `File missing` |
| `flow.projects.removePhoto` | `移出项目` | `Remove from project` |
| `flow.projects.toastPhotoRemoved` | `已移出项目，照片仍在图库` | `Removed from the project; the photo stays in the library` |
| `flow.projects.removePhotoFailed` | `移出失败：{message}` | `Remove failed: {message}` |
| `flow.projects.deliveredFailed` | `更新交付状态失败：{message}` | `Failed to update delivery status: {message}` |
| `flow.projects.editTitle` | `编辑项目` | `Edit project` |
| `flow.projects.save` | `保存` | `Save` |
| `flow.projects.cancel` | `取消` | `Cancel` |
| `flow.projects.fieldName` | `项目名` | `Project name` |
| `flow.projects.fieldNamePlaceholder` | `例如：冬日街拍` | `e.g. Winter street shoot` |
| `flow.projects.fieldClient` | `客户` | `Client` |
| `flow.projects.fieldClientPlaceholder` | `例如：林小满` | `e.g. Lin Xiaoman` |
| `flow.projects.fieldNote` | `备注` | `Note` |
| `flow.projects.fieldNotePlaceholder` | `给这次拍摄留一句备注` | `Jot down a note for this shoot` |
| `flow.projects.nameRequired` | `请填写项目名` | `Enter a project name` |
| `flow.projects.nameTooLong` | `项目名不能超过 120 字` | `Project name cannot exceed 120 characters` |
| `flow.projects.saveFailed` | `保存失败：{message}` | `Save failed: {message}` |
| `flow.projects.deleteTitle` | `删除这个项目？` | `Delete this project?` |
| `flow.projects.deleteBody` | `只删除项目，照片仍保留在图库。` | `Only the project is deleted; photos stay in the library.` |
| `flow.projects.deleteConfirm` | `删除项目` | `Delete project` |
| `flow.projects.deleteFailed` | `删除失败：{message}` | `Delete failed: {message}` |
| `flow.projects.deletedToast` | `已删除项目「{name}」` | `Deleted project "{name}"` |
| `flow.projects.newTitle` | `新建项目` | `New project` |
| `flow.projects.sourceLabel` | `照片来源` | `Photo source` |
| `flow.projects.sourceLibrary` | `从图库选照片` | `Pick from library` |
| `flow.projects.sourceFolder` | `从文件夹导入` | `Import from folder` |
| `flow.projects.sourceFolderHint` | `导入整个文件夹（含子目录）的照片并归入新项目；原图不会被移动或复制。` | `Import photos from a whole folder (including subfolders) into a new project; originals are not moved or copied.` |
| `flow.projects.pickFolder` | `选择文件夹…` | `Choose folder…` |
| `flow.projects.folderPicked` | `已选文件夹：{dir}` | `Folder selected: {dir}` |
| `flow.projects.folderNotPicked` | `还没有选择文件夹` | `No folder selected yet` |
| `flow.projects.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search file name, tags, notes…` |
| `flow.projects.searchAria` | `搜索要加入项目的照片` | `Search photos to add to the project` |
| `flow.projects.pickerLoading` | `正在读取图库…` | `Loading library…` |
| `flow.projects.pickerEmpty` | `没有匹配的照片` | `No matching photos` |
| `flow.projects.pickerEmptyNoQuery` | `图库里还没有照片` | `No photos in the library yet` |
| `flow.projects.pickerHint` | `点缩略图切换选中；默认显示最近 120 张，可用搜索找。` | `Click thumbnails to toggle selection; shows the latest 120 by default, use search to find more.` |
| `flow.projects.pickedCount` | `已选 {count} 张` | `{count} selected` |
| `flow.projects.submitCreate` | `创建项目（{count} 张）` | `Create project ({count} photos)` |
| `flow.projects.submitFolder` | `导入并创建项目` | `Import and create project` |
| `flow.projects.submitting` | `正在创建…` | `Creating…` |
| `flow.projects.importing` | `正在导入…` | `Importing…` |
| `flow.projects.importScanning` | `正在扫描文件夹…` | `Scanning folder…` |
| `flow.projects.importProgress` | `正在导入 {done} / {total}{current}` | `Importing {done} / {total}{current}` |
| `flow.projects.importProgressLabel` | `导入进度` | `Import progress` |
| `flow.projects.createFailed` | `创建失败：{message}` | `Create failed: {message}` |
| `flow.projects.importFailed` | `导入失败：{message}` | `Import failed: {message}` |
| `flow.projects.importedToast` | `已导入 {added} 张（跳过 {skipped}，失败 {failed}）` | `Imported {added} photos (skipped {skipped}, failed {failed})` |
| `flow.projects.createdToast` | `已创建项目「{name}」` | `Created project "{name}"` |
| `flow.projects.backfillAction` | `回填成片` | `Backfill retouched` |
| `flow.projects.backfillNeedsOriginals` | `先往项目里加原片` | `Add originals to the project first` |
| `flow.projects.bundleAction` | `打包交付` | `Bundle delivery` |
| `flow.projects.bundleNeedsRetouched` | `先回填成片` | `Backfill retouched photos first` |
| `flow.projects.backfillTitle` | `回填成片` | `Backfill retouched` |
| `flow.projects.backfillHint` | `保留原文件名或 EXIF 最省心；也可以拖入成片文件夹或图片。` | `Keeping the original file name or EXIF is easiest; you can also drop a retouched folder or images.` |
| `flow.projects.pickRetouchedFolder` | `选择成片文件夹…` | `Choose retouched folder…` |
| `flow.projects.backfillDropTitle` | `把成片文件夹或图片拖到这里` | `Drop the retouched folder or images here` |
| `flow.projects.backfillDropSub` | `支持多个文件；原图不会被移动或复制。` | `Multiple files supported; originals are not moved or copied.` |
| `flow.projects.backfillDropEmpty` | `没有识别到可认领的图片路径` | `No claimable image paths found` |
| `flow.projects.backfillMatching` | `正在匹配…` | `Matching…` |
| `flow.projects.backfillFailed` | `回填失败：{message}` | `Backfill failed: {message}` |
| `flow.projects.backfillSummaryTitle` | `回填摘要` | `Backfill summary` |
| `flow.projects.backfillClaimLine` | `认领 {claimed} 张成片：显式 {explicit} · 基名 {basename} · EXIF {exif}` | `Claimed {claimed} retouched photos: explicit {explicit} · basename {basename} · EXIF {exif}` |
| `flow.projects.backfillPendingLine` | `待配对 {pending} 张（歧义 {ambiguous} · 无候选 {unmatched}）` | `Pending pairing: {pending} (ambiguous {ambiguous} · no candidate {unmatched})` |
| `flow.projects.backfillMissingLine` | `原片还缺成片 {count} 张` | `Originals still missing retouched: {count}` |
| `flow.projects.backfillMultiLine` | `同一原片多张成片 {count} 处` | `Originals with multiple retouched: {count}` |
| `flow.projects.backfillSkippedExistingLine` | `已认领过（跳过 {count} 张）` | `Already claimed (skipped {count})` |
| `flow.projects.backfillSkippedOriginalLine` | `已是原片（跳过 {count} 张）` | `Already an original (skipped {count})` |
| `flow.projects.backfillGoPairing` | `去配对（{count}）` | `Go to pairing ({count})` |
| `flow.projects.backfillDone` | `完成` | `Done` |
| `flow.projects.sourceBadges.explicit` | `显式` | `Explicit` |
| `flow.projects.sourceBadges.basename` | `基名` | `Basename` |
| `flow.projects.sourceBadges.exif` | `EXIF` | `EXIF` |
| `flow.projects.sourceBadges.manual` | `人工` | `Manual` |
| `flow.projects.sourceBadges.pending` | `待配对` | `Unpaired` |
| `flow.projects.multiRetouchedBadge` | `成片 ×{count}` | `Retouched ×{count}` |
| `flow.projects.pendingBanner` | `{count} 张成片待配对` | `{count} retouched photo(s) to pair` |
| `flow.projects.goPairing` | `去配对` | `Go to pairing` |
| `flow.projects.pairingTitle` | `配对成片` | `Pair retouched photos` |
| `flow.projects.pairingClose` | `关闭` | `Close` |
| `flow.projects.pairingTabPending` | `待配对` | `To pair` |
| `flow.projects.pairingTabPaired` | `已配对` | `Paired` |
| `flow.projects.pairingProgress` | `待配对 {remaining} / {total}` | `To pair {remaining} / {total}` |
| `flow.projects.pairingLoading` | `正在读取成片…` | `Loading retouched photos…` |
| `flow.projects.pairingLoadError` | `读取失败：{message}` | `Load failed: {message}` |
| `flow.projects.pairingEmptyTitle` | `没有待配对的成片` | `No retouched photos to pair` |
| `flow.projects.pairingEmptyBody` | `所有成片都已配对，或还没有认领成片。` | `All retouched photos are paired, or none have been claimed yet.` |
| `flow.projects.pairingDoneTitle` | `这一轮看完了` | `You are done with this round` |
| `flow.projects.pairingDoneBody` | `还有 {remaining} 张待配对，可以点左侧继续，或返回项目。` | `{remaining} still to pair. Click on the left to continue, or go back to the project.` |
| `flow.projects.pairingBack` | `返回项目` | `Back to project` |
| `flow.projects.pairingSkip` | `跳过` | `Skip` |
| `flow.projects.pairingSkipped` | `已跳过` | `Skipped` |
| `flow.projects.pairingPendingListTitle` | `待配对成片` | `Retouched to pair` |
| `flow.projects.pairingClueLabel` | `匹配线索` | `Match clue` |
| `flow.projects.pairingClueSameName` | `与原片 {name} 同名` | `Same name as original {name}` |
| `flow.projects.pairingClueSameNameMulti` | `与原片同名（{count} 张候选）` | `Same name as {count} originals` |
| `flow.projects.pairingClueExifUnique` | `EXIF 与 1 张原片一致` | `EXIF matches 1 original` |
| `flow.projects.pairingClueExifMulti` | `EXIF 与 {count} 张原片一致` | `EXIF matches {count} originals` |
| `flow.projects.pairingClueNone` | `没有匹配线索` | `No match clue` |
| `flow.projects.pairingCandidatesTitle` | `候选原片` | `Candidate originals` |
| `flow.projects.pairingAllOriginalsTitle` | `全部原片` | `All originals` |
| `flow.projects.pairingPickHint` | `点一张原片完成配对` | `Click an original to pair` |
| `flow.projects.pairingCandidateExisting` | `已有 {count} 张成片` | `{count} retouched photo(s) already` |
| `flow.projects.pairingCandidateSearchPlaceholder` | `搜索原片文件名…` | `Search original file names…` |
| `flow.projects.pairingCandidateSearchAria` | `搜索候选原片` | `Search candidate originals` |
| `flow.projects.pairingNoOriginals` | `项目里还没有原片` | `No originals in this project yet` |
| `flow.projects.pairingNoCandidates` | `没有匹配到原片` | `No matching originals` |
| `flow.projects.pairingPairFailed` | `配对失败：{message}` | `Pairing failed: {message}` |
| `flow.projects.pairingPairedToast` | `已配对到原片 {name}` | `Paired with original {name}` |
| `flow.projects.pairingUnpair` | `取消配对` | `Unpair` |
| `flow.projects.pairingUnpairFailed` | `取消配对失败：{message}` | `Unpair failed: {message}` |
| `flow.projects.pairingUnpairedToast` | `已取消配对` | `Unpaired` |
| `flow.projects.pairingPairedListTitle` | `已配对成片` | `Paired retouched` |
| `flow.projects.pairingNoPaired` | `还没有已配对的成片` | `No paired retouched photos yet` |
| `flow.projects.pairingReassign` | `改配` | `Reassign` |
| `flow.projects.pairingReassignHint` | `选择新的原片` | `Choose a new original` |
| `flow.projects.pairingReassignCancel` | `取消` | `Cancel` |

##### flow-delivery 分片（flow.delivery.*，52）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.delivery.modeLabels.jpeg` | `JPEG` | `JPEG` |
| `flow.delivery.modeLabels.png` | `PNG` | `PNG` |
| `flow.delivery.modeLabels.webp` | `WebP` | `WebP` |
| `flow.delivery.modeLabels.copy` | `原件复制` | `Copy original` |
| `flow.delivery.originalSize` | `原尺寸` | `Original size` |
| `flow.delivery.edgeLabel` | `长边 {edge}` | `Long edge {edge}` |
| `flow.delivery.qualityLabel` | `质量 {quality}` | `Quality {quality}` |
| `flow.delivery.watermarkLabel` | `水印「{text}」` | `Watermark "{text}"` |
| `flow.delivery.noWatermark` | `无水印` | `No watermark` |
| `flow.delivery.keepMetadata` | `保留拍摄信息` | `Keep shooting info` |
| `flow.delivery.stripMetadata` | `去掉 EXIF/GPS` | `Strip EXIF/GPS` |
| `flow.delivery.settingsCopy` | `原件复制 · 保留原文件` | `Copy original · keep as is` |
| `flow.delivery.scopeSelectedLabel` | `客户要的成片 · {count} 张` | `Client picks · {count}` |
| `flow.delivery.scopeAllLabel` | `全部成片 · {count} 张` | `All retouched · {count}` |
| `flow.delivery.scopeLine` | `交付范围：{label}` | `Delivery scope: {label}` |
| `flow.delivery.verifyPassed` | `写后回读全部通过（{count} 张）` | `Read-back after write passed for all {count}` |
| `flow.delivery.verifyFailedLine` | `写后回读未通过 {count} 张（已移除）` | `Read-back failed for {count} (removed)` |
| `flow.delivery.originalDims` | `原件` | `Original` |
| `flow.delivery.exportedTitle` | `已导出 {count} 张 · {size}` | `Exported {count} · {size}` |
| `flow.delivery.noNewFiles` | `没有导出新文件` | `No new files exported` |
| `flow.delivery.renamedSuffix` | ` · {count} 张重名已加序号` | ` · {count} renamed to avoid duplicates` |
| `flow.delivery.skippedSuffix` | ` · {count} 张重名已跳过` | ` · {count} skipped (duplicate names)` |
| `flow.delivery.fileDetailsTitle` | `文件明细（{count} 张）` | `Files ({count})` |
| `flow.delivery.moreFiles` | `另有 {count} 张见文件夹` | `{count} more in the folder` |
| `flow.delivery.failedTitle` | `{count} 张没能导出` | `{count} could not be exported` |
| `flow.delivery.failedBundleTitle` | `{count} 张未能导出` | `{count} could not be exported` |
| `flow.delivery.dialogTitle` | `打包交付` | `Bundle delivery` |
| `flow.delivery.intro` | `把成片导出到交付文件夹，并附上交付清单。` | `Export retouched photos to a delivery folder with a delivery list.` |
| `flow.delivery.scopeTitle` | `交付范围` | `Delivery scope` |
| `flow.delivery.scopeSelectedHint` | `客户回传里标记「要」的成片` | `Retouched photos the client marked "want" in the reply` |
| `flow.delivery.scopeAllHint` | `项目里的全部成片` | `All retouched photos in the project` |
| `flow.delivery.scopeDisabledHint` | `客户还没有标记要的成片，将交付全部成片` | `The client has not marked any picks yet; all retouched photos will be delivered` |
| `flow.delivery.settingsTitle` | `导出设置` | `Export settings` |
| `flow.delivery.settingsLoading` | `正在读取导出设置…` | `Loading export settings…` |
| `flow.delivery.settingsHint` | `导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。` | `Format and watermark follow the last "Export finals" settings; retouched photos keep their file names, duplicates get a number added.` |
| `flow.delivery.bundleNote` | `交付包会写入所选位置下的新建文件夹：成片/ + 交付清单.txt + 交付清单.json` | `The bundle is written to a new folder in the chosen location: a retouched subfolder plus a delivery list (.txt and .json)` |
| `flow.delivery.markDeliveredTitle` | `打包完成后标记项目为已交付` | `Mark the project as delivered after bundling` |
| `flow.delivery.markDeliveredHint` | `项目进度里的「已交付」会更新` | `Updates "Delivered" in the project progress` |
| `flow.delivery.close` | `关闭` | `Close` |
| `flow.delivery.cancel` | `取消` | `Cancel` |
| `flow.delivery.submit` | `选择位置并打包` | `Choose folder and bundle` |
| `flow.delivery.submitting` | `正在打包…` | `Bundling…` |
| `flow.delivery.runningTitle` | `正在打包` | `Bundling` |
| `flow.delivery.preparing` | `正在准备…` | `Preparing…` |
| `flow.delivery.progressLabel` | `交付打包进度` | `Bundle delivery progress` |
| `flow.delivery.bundleFailed` | `打包失败：{message}` | `Bundling failed: {message}` |
| `flow.delivery.bundleDeliveredTitle` | `已交付 {count} 张 · {size}` | `Delivered {count} · {size}` |
| `flow.delivery.manifestNote` | `交付清单.txt / 交付清单.json 已写入交付文件夹` | `Delivery list (.txt / .json) written to the delivery folder` |
| `flow.delivery.deliveredState` | `项目已交付` | `Project delivered` |
| `flow.delivery.undeliveredState` | `项目未标记交付` | `Project not marked delivered` |
| `flow.delivery.openFolder` | `打开文件夹` | `Open folder` |
| `flow.delivery.done` | `完成` | `Done` |

##### flow-pickbook 分片（flow.pickbook.*，36）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pickbook.formatLabel` | `导出格式` | `Export format` |
| `flow.pickbook.formatHtml` | `浏览页 HTML` | `Client page (HTML)` |
| `flow.pickbook.formatHtmlNote` | `单文件网页，电脑端 / 离线也能打开` | `Single-file web page; works on desktop and offline` |
| `flow.pickbook.formatPdf` | `选片册 PDF` | `Pickbook (PDF)` |
| `flow.pickbook.formatPdfNote` | `A4 竖版 · 微信里直接打开` | `A4 portrait · opens directly in WeChat` |
| `flow.pickbook.defaultTag` | `默认` | `Default` |
| `flow.pickbook.langLabel` | `选片册语言` | `Pickbook language` |
| `flow.pickbook.langZh` | `中文（默认）` | `Chinese (default)` |
| `flow.pickbook.langEn` | `English` | `English` |
| `flow.pickbook.langHint` | `选片册的封面、页眉页脚与说明使用所选语言` | `The cover, header, footer and notes of the pickbook use the chosen language` |
| `flow.pickbook.pdfSpec` | `A4 竖版 · 每页 12 张 · 编号 #001 起，与选片单编号一致` | `A4 portrait · 12 photos per page · numbering starts at #001, matching the pick list` |
| `flow.pickbook.splitWarnInput` | `照片较多（{count} 张），建议分册导出（每册 ≤300 张），微信里打开更快` | `Lots of photos ({count}); split into volumes (≤300 each) for faster opening in WeChat` |
| `flow.pickbook.dialogTitleHtml` | `生成浏览页` | `Create client page` |
| `flow.pickbook.dialogTitlePdf` | `生成选片册 PDF` | `Create pickbook PDF` |
| `flow.pickbook.submitHtml` | `生成浏览页` | `Create client page` |
| `flow.pickbook.submitPdf` | `生成选片册 PDF` | `Create pickbook PDF` |
| `flow.pickbook.submitBusy` | `导出中…` | `Exporting…` |
| `flow.pickbook.progressHtml` | `正在压缩并加水印` | `Compressing and adding watermark` |
| `flow.pickbook.progressPreparing` | `正在准备…` | `Preparing…` |
| `flow.pickbook.progressRender` | `正在处理照片 {done} / {total}` | `Processing photos {done} / {total}` |
| `flow.pickbook.progressCompose` | `正在生成 PDF…` | `Generating PDF…` |
| `flow.pickbook.progressWrite` | `正在写入文件…` | `Writing file…` |
| `flow.pickbook.progressLabelHtml` | `浏览页生成进度` | `Client page progress` |
| `flow.pickbook.progressLabelPdf` | `选片册生成进度` | `Pickbook progress` |
| `flow.pickbook.cancel` | `取消` | `Cancel` |
| `flow.pickbook.cancelling` | `正在取消…` | `Cancelling…` |
| `flow.pickbook.cancelled` | `已取消` | `Cancelled` |
| `flow.pickbook.resultHtml` | `已生成 {count} 张的浏览页 · {size}` | `Created a client page with {count} photos · {size}` |
| `flow.pickbook.resultPdf` | `已生成 {count} 张的选片册 · {size} · {pages} 页` | `Created a pickbook with {count} photos · {size} · {pages} pages` |
| `flow.pickbook.resultTip` | `把文件发给对方。对方点「要 / 要修 / 不要」后复制结果发回来，再到「选片交付」粘贴。` | `Send the file to your client. They tap "Want / Retouch / Pass", copy the result back, then paste it in "Client delivery".` |
| `flow.pickbook.htmlSizeWarn` | `文件超过 20 MB，微信传输可能失败。建议把照片长边改成 800，或分两批导出。` | `The file is over 20 MB and may fail to send in WeChat. Try reducing the long edge to 800, or export in two batches.` |
| `flow.pickbook.splitWarnResult` | `文件较大 / 照片较多，建议分册导出` | `Large file / many photos; splitting into volumes is recommended` |
| `flow.pickbook.failedSkipped` | `{count} 张读不出来，已跳过` | `{count} could not be read and were skipped` |
| `flow.pickbook.noticeHtml` | `已生成浏览页 · {count} 张 · {size}` | `Client page created · {count} · {size}` |
| `flow.pickbook.noticePdf` | `已生成选片册 · {count} 张 · {size} · {pages} 页` | `Pickbook created · {count} · {size} · {pages} pages` |
| `flow.pickbook.noticeFailed` | `（{count} 张读取失败已跳过）` | ` ({count} failed to read and were skipped)` |

##### flow-crash 分片（flow.crash.*，12）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.crash.title` | `上次运行异常退出` | `The last session exited unexpectedly` |
| `flow.crash.bodyFatal` | `上次运行遇到未处理的错误并已退出。图库数据仍在磁盘上，可以照常继续使用。` | `The last session hit an unhandled error and quit. Your library data is still on disk and you can keep working.` |
| `flow.crash.bodyGeneric` | `上次运行没有正常关闭（可能崩溃、被强制结束或断电）。图库数据仍在磁盘上，可以照常继续使用。` | `The last session did not close normally (a crash, force quit or power loss). Your library data is still on disk and you can keep working.` |
| `flow.crash.summaryLabel` | `错误摘要` | `Error summary` |
| `flow.crash.hint` | `导出诊断包发给开发者，能帮助定位问题：里面是脱敏的运行日志，不含照片、图库路径、API Key 与数据库文件。` | `Export a diagnostics bundle and send it to the developer to help pinpoint the issue: it contains redacted run logs only, with no photos, library paths, API keys or database files.` |
| `flow.crash.exportAction` | `导出诊断包…` | `Export diagnostics…` |
| `flow.crash.exporting` | `导出中…` | `Exporting…` |
| `flow.crash.openLogDir` | `打开日志目录` | `Open log folder` |
| `flow.crash.close` | `知道了` | `Got it` |
| `flow.crash.exported` | `已导出到 {path}（{size}）` | `Exported to {path} ({size})` |
| `flow.crash.exportFailed` | `导出失败：{message}` | `Export failed: {message}` |
| `flow.crash.openFailed` | `打开日志目录失败：{message}` | `Failed to open the log folder: {message}` |

##### flow-agent 分片（flow.agent.*，8）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.agent.title` | `AI 助手请求确认` | `AI assistant confirmation` |
| `flow.agent.actions.tag_photos` | `移除照片标签` | `Remove photo tags` |
| `flow.agent.actions.set_note` | `覆盖照片备注` | `Overwrite photo notes` |
| `flow.agent.actions.save_smart_folder` | `保存或覆盖智能文件夹` | `Save or overwrite smart folders` |
| `flow.agent.body` | `外部 AI 助手正在请求执行破坏性操作：只改图库索引，不改原图、不写 XMP、不进撤销栈。只对这一次生效，不会记住「总是允许」。` | `An external AI assistant is requesting a destructive action: only the library index is changed — originals are not touched, XMP is not written and nothing enters the undo stack. This applies to this request only; "always allow" is never remembered.` |
| `flow.agent.summaryLabel` | `参数摘要` | `Arguments` |
| `flow.agent.deny` | `拒绝` | `Deny` |
| `flow.agent.allow` | `允许这一次` | `Allow this time` |


#### 6-G2 新增 124 key（主链路第二批：挑片台 cull + 导入）

- 落点：2 对新分片 `zh|en/flow-cull.ts`（56）/ `flow-import.ts`（68）；命名 `flow.cull.<组>.<camelCase>` / `flow.import.<组>.<camelCase>`（`badge.*` / `report.*` / `progress.*` / `flag.*` / `compare.*` / `reportCard.*` / `notify.*`；`status.*` / `progress.*` / `stat.*` / `summary.*` / `resume.*` / `notify.*`，其余单键）与源码函数 / 段落一一对应；旧 1292 key 0 改动。
- 硬性口径：zh 值 = 迁移前源码字面量逐字（含 `…` `：` `「」` `·` `（` `）` `←/→` `★`）；en 无 CJK / 无撇号 / 无中文标点；占位符同集合；计数名词用 `(s)` 写法。
- 四处特殊口径：① `flow.cull.badge.similarGroup` / `burstGroup` 为两条完整模板 `相似组 · 共 {count} 张` / `连拍组 · 共 {count} 张`（`suggestionBadges` 按 `group.kind` 二选一）；② `flow.cull.flagActionTitle` zh `{label}（{hint}）` / en `{label} ({hint})`；③ `flow.cull.progress.analyzingCount` 为 `正在分析… {done}/{total}`，`flow.import.notify.syncDone` 为 `刷新完成 · {parts}{roots}`（`parts` 7 段以 ` · ` 连接，`roots` 由调用方拼 ` · ` 前缀）；④ `flow.import.summary.switchedFolder` zh ` · 已切换到导入的文件夹` / en ` · Switched to the imported folder`（以 ` · ` 开头，不得 trim）。
- 复用（同值不同 key 不合并）：`flow.cull.cancel`（CullWorkspace ×2 + CullReportCard）；`flow.cull.reanalyze`（CullWorkspace ×2 + CullReportCard）；`flow.cull.badge.keep`（`suggestionBadges` + CullCompare 推荐角标）；`flow.cull.flag.{keep,reject}`（动作条 + 底栏 + CullCompare）；`flow.import.close`（ImportDialog 关闭 aria + ImportStatusCard 关闭 title）。

##### flow-cull 分片（flow.cull.*，56）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.cull.emptyText` | `导入照片并开始分析后，这里会出现挑片建议` | `Cull suggestions will appear here after you import photos and start analysis` |
| `flow.cull.badge.blur` | `疑似模糊` | `Likely blurry` |
| `flow.cull.badge.keep` | `建议保留` | `Suggested keep` |
| `flow.cull.badge.similarGroup` | `相似组 · 共 {count} 张` | `Similar · {count} photo(s)` |
| `flow.cull.badge.burstGroup` | `连拍组 · 共 {count} 张` | `Burst · {count} photo(s)` |
| `flow.cull.report.headline` | `这 {total} 张里：` | `Out of {total}:` |
| `flow.cull.report.similar` | `相似 {count} 组` | `Similar: {count} group(s)` |
| `flow.cull.report.keep` | `建议保留 {count} 张` | `Suggested keeps: {count}` |
| `flow.cull.report.blur` | `疑似模糊 {count} 张` | `Likely blurry: {count}` |
| `flow.cull.report.burst` | `连拍 {count} 组` | `Burst: {count} group(s)` |
| `flow.cull.progress.analyzing` | `正在分析…` | `Analyzing…` |
| `flow.cull.progress.analyzingCount` | `正在分析… {done}/{total}` | `Analyzing… {done}/{total}` |
| `flow.cull.flag.keep` | `保留` | `Keep` |
| `flow.cull.flag.reject` | `淘汰` | `Reject` |
| `flow.cull.flag.clear` | `清除` | `Clear` |
| `flow.cull.flagActionTitle` | `{label}（{hint}）` | `{label} ({hint})` |
| `flow.cull.loading` | `正在读取挑片数据…` | `Loading cull data…` |
| `flow.cull.cancel` | `取消` | `Cancel` |
| `flow.cull.backToLibrary` | `回到图库` | `Back to library` |
| `flow.cull.title` | `挑片台` | `Cull` |
| `flow.cull.startAnalyze` | `开始分析` | `Start analysis` |
| `flow.cull.exitTitle` | `退出挑片台（Esc）` | `Exit cull (Esc)` |
| `flow.cull.exit` | `退出` | `Exit` |
| `flow.cull.ratingLabel` | `星级` | `Rating` |
| `flow.cull.starTitle` | `{value} 星` | `{value} star(s)` |
| `flow.cull.compareTitle` | `对比同组照片（Space）` | `Compare photos in this group (Space)` |
| `flow.cull.compareDisabledTitle` | `这张不在分组里（Space）` | `This photo is not in a group (Space)` |
| `flow.cull.compare` | `对比` | `Compare` |
| `flow.cull.reanalyzing` | `重新分析中` | `Re-analyzing` |
| `flow.cull.reanalyze` | `重新分析` | `Re-analyze` |
| `flow.cull.experimentalTitle` | `实验标记：疑似模糊` | `Experimental flag: likely blurry` |
| `flow.cull.experimental` | `实验` | `Experimental` |
| `flow.cull.dismissTitle` | `推翻这张照片上的 AI 建议（重分析后仍隐藏）` | `Dismiss the AI suggestion for this photo (stays hidden after re-analysis)` |
| `flow.cull.dismiss` | `忽略建议` | `Dismiss suggestion` |
| `flow.cull.noPhotos` | `没有照片` | `No photos` |
| `flow.cull.reportCard.experimentalTitle` | `关闭后不显示疑似模糊计数与角标` | `When off, likely-blurry counts and badges are hidden` |
| `flow.cull.reportCard.experimental` | `实验：疑似模糊` | `Experimental: likely blurry` |
| `flow.cull.reportCard.enter` | `进入挑片台` | `Open cull` |
| `flow.cull.reportCard.closeTitle` | `关闭报告卡` | `Close report card` |
| `flow.cull.compare.titleSimilar` | `相似组对比` | `Similar group comparison` |
| `flow.cull.compare.titleBurst` | `连拍组对比` | `Burst group comparison` |
| `flow.cull.compare.count` | `共 {count} 张` | `{count} photo(s) in all` |
| `flow.cull.compare.back` | `返回单张` | `Back to single view` |
| `flow.cull.compare.unavailable` | `照片已不可用` | `Photo is no longer available` |
| `flow.cull.compare.unrated` | `未评级` | `Unrated` |
| `flow.cull.compare.pick` | `选这张` | `Pick this` |
| `flow.cull.compare.adopt` | `采纳推荐` | `Adopt suggestion` |
| `flow.cull.compare.hint` | `←/→ 选高亮 · Enter 采纳 · Space / Esc 返回单张` | `←/→ highlight · Enter adopt · Space / Esc back to single view` |
| `flow.cull.notify.noLibrary` | `先打开一个图库再开始分析` | `Open a library before starting analysis` |
| `flow.cull.notify.analyzeFailed` | `分析失败：{message}` | `Analysis failed: {message}` |
| `flow.cull.notify.dismissFailed` | `推翻建议失败：{message}` | `Failed to dismiss suggestion: {message}` |
| `flow.cull.notify.ratingFailed` | `评分失败：{message}` | `Rating failed: {message}` |
| `flow.cull.notify.flagFailed` | `标记失败：{message}` | `Flag failed: {message}` |
| `flow.cull.notify.adopted` | `已采纳建议：保留 1 张，淘汰 {count} 张` | `Suggestion adopted: 1 kept, {count} rejected` |
| `flow.cull.notify.adoptFailed` | `采纳失败：{message}` | `Adopt failed: {message}` |
| `flow.cull.notInGroup` | `这张不在分组里` | `This photo is not in a group` |

##### flow-import 分片（flow.import.*，68）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.import.dialogTitle` | `导入照片` | `Import photos` |
| `flow.import.close` | `关闭` | `Close` |
| `flow.import.desc` | `选一个文件夹，拾帧会扫描并导入里面的照片。` | `Choose a folder and Framepick scans it and imports the photos inside.` |
| `flow.import.recursiveLabel` | `包含子文件夹` | `Include subfolders` |
| `flow.import.recursiveHint` | `递归扫描所有层级，不用一张张挑` | `Scans every level recursively; no need to pick photo by photo` |
| `flow.import.skipDuplicatesLabel` | `跳过重复照片` | `Skip duplicate photos` |
| `flow.import.skipDuplicatesHint` | `按文件内容比对，已经收过的同一张照片不会重复导入` | `Compares file contents, so photos already in the library are not imported again` |
| `flow.import.optionsRemembered` | `这些选项会自动记住，下次导入沿用上次的设置。` | `These options are remembered and reused on the next import.` |
| `flow.import.archiveNote` | `按原文件夹归档；坏掉的文件会单独标记，不影响其它照片。` | `Photos are grouped by their original folder; broken files are flagged separately and do not affect the others.` |
| `flow.import.cancel` | `取消` | `Cancel` |
| `flow.import.pickFiles` | `选择照片` | `Choose photos` |
| `flow.import.pickFolder` | `选择文件夹` | `Choose folder` |
| `flow.import.status.pausedTitle` | `导入已暂停` | `Import paused` |
| `flow.import.status.restoreTitle` | `正在恢复备份` | `Restoring backup` |
| `flow.import.status.scanningTitle` | `正在扫描文件夹…` | `Scanning folder…` |
| `flow.import.status.syncTitle` | `正在刷新图库` | `Refreshing library` |
| `flow.import.status.importTitle` | `正在导入照片` | `Importing photos` |
| `flow.import.status.fileCount` | `{count} 个文件` | `{count} file(s)` |
| `flow.import.progress.restore` | `恢复备份进度` | `Restore progress` |
| `flow.import.progress.sync` | `刷新图库进度` | `Library refresh progress` |
| `flow.import.progress.import` | `导入进度` | `Import progress` |
| `flow.import.stat.added` | `已导入` | `Imported` |
| `flow.import.stat.skipped` | `跳过重复` | `Duplicates skipped` |
| `flow.import.stat.failed` | `失败` | `Failed` |
| `flow.import.status.preparing` | `正在准备…` | `Preparing…` |
| `flow.import.status.remainingFiles` | `剩余 {count} 个文件` | `{count} file(s) left` |
| `flow.import.status.resume` | `继续` | `Resume` |
| `flow.import.status.pause` | `暂停` | `Pause` |
| `flow.import.status.cancelImport` | `取消导入` | `Cancel import` |
| `flow.import.status.backgroundNote` | `可以在后台继续操作` | `You can keep working in the background` |
| `flow.import.status.cancelledTitle` | `导入已取消` | `Import cancelled` |
| `flow.import.status.syncDone` | `刷新完成` | `Refresh complete` |
| `flow.import.status.restoreDone` | `恢复完成` | `Restore complete` |
| `flow.import.status.importDone` | `导入完成` | `Import complete` |
| `flow.import.stat.importedOk` | `成功导入` | `Imported` |
| `flow.import.stat.relinked` | `找回` | `Relinked` |
| `flow.import.summary.scanned` | `共扫描 {count} 个文件` | `Scanned {count} file(s) in all` |
| `flow.import.summary.switchedFolder` | ` · 已切换到导入的文件夹` | ` · Switched to the imported folder` |
| `flow.import.summary.errorsTitle` | `以下文件无法读取，已标记为异常` | `These files could not be read and were flagged as errors` |
| `flow.import.summary.moreErrors` | `还有 {count} 个未列出` | `{count} more not listed` |
| `flow.import.summary.retryFailed` | `重试这 {count} 张` | `Retry these {count}` |
| `flow.import.summary.viewFailed` | `查看这 {count} 张` | `View these {count}` |
| `flow.import.resume.multiPaths` | `{name} 等 {count} 个位置` | `{name} and others ({count} locations)` |
| `flow.import.resume.title` | `上次导入未完成` | `Last import was not finished` |
| `flow.import.resume.discardTitle` | `忽略这次未完成的导入` | `Ignore this unfinished import` |
| `flow.import.resume.progress` | `上次进度 {done}/{total}` | `Last progress {done}/{total}` |
| `flow.import.resume.scanning` | `上次还在扫描阶段` | `Was still scanning last time` |
| `flow.import.resume.resume` | `继续导入` | `Resume import` |
| `flow.import.resume.discard` | `忽略` | `Ignore` |
| `flow.import.resume.note` | `继续时会跳过已经导入的照片，只处理剩下的文件。` | `Resuming skips photos already imported and processes only the rest.` |
| `flow.import.notify.failed` | `导入失败：{message}` | `Import failed: {message}` |
| `flow.import.notify.discarded` | `已忽略上次未完成的导入` | `Ignored the unfinished import` |
| `flow.import.notify.noRetry` | `没有待重试的异常文件` | `No failed files to retry` |
| `flow.import.notify.retryDone` | `重试完成：修好 {recovered} 张` | `Retry complete: {recovered} recovered` |
| `flow.import.notify.retryDonePartial` | `重试完成：修好 {recovered} 张，仍失败 {failed} 张` | `Retry complete: {recovered} recovered, {failed} still failing` |
| `flow.import.notify.retryFailed` | `重试失败：{message}` | `Retry failed: {message}` |
| `flow.import.notify.importRunning` | `正在导入，等当前任务结束再刷新` | `Import in progress; refresh after the current job finishes` |
| `flow.import.notify.partScanned` | `扫描 {count}` | `Scanned {count}` |
| `flow.import.notify.partAdded` | `新增 {count}` | `Added {count}` |
| `flow.import.notify.partMissing` | `丢失 {count}` | `Missing {count}` |
| `flow.import.notify.partRestored` | `恢复 {count}` | `Restored {count}` |
| `flow.import.notify.partRelinked` | `接回 {count}` | `Relinked {count}` |
| `flow.import.notify.partRefreshed` | `刷新 {count}` | `Refreshed {count}` |
| `flow.import.notify.partFailed` | `失败 {count}` | `Failed {count}` |
| `flow.import.notify.offlineRoots` | `{count} 个源目录所在磁盘未连接，插回后会自动恢复` | `{count} source folder(s) are on a disconnected drive; reconnect it to recover automatically` |
| `flow.import.notify.missingRoots` | `{count} 个源目录已不在原位，可用「重新定位」接回` | `{count} source folder(s) are no longer in place; use "Relocate" to reconnect them` |
| `flow.import.notify.syncDone` | `刷新完成 · {parts}{roots}` | `Refresh complete · {parts}{roots}` |
| `flow.import.notify.syncFailed` | `刷新失败：{message}` | `Refresh failed: {message}` |

#### 6-G3 新增 220 key（主链路第三批：选片交付 `PickDelivery` + 回传导入 `PickImportDialog` + 浏览页导出 `PickExportDialog` 自身 + 成品导出 `FinalsExportDialog` + 草稿照片 `DraftPhotoPicker` + `DeliverMode` 自身）

> 特殊口径：`flow.pick.emptyBody` zh 在 `。` 与 `回` 之间含 1 个 ASCII 空格；`flow.pick.meta.replyNone` zh `回传 还没收到`；`flow.pickimport.fixQueueNote` zh `反查 {keepRetouched}` 含 1 个空格（原 JSX `{' '}`）；`flow.pick.clientNoteLabel` en `Client note: ` 尾随 1 个空格；`flow.finals.footerRename` / `footerSkip` zh 无前导空格、en 以 1 个空格开头，`footerKeepMeta` / `footerStripMeta` zh / en 均以 1 个空格开头；前导 ` · ` 值：`flow.pick.meta.replyTimes` / `flow.pickimport.repliedSuffix` / `flow.pickexport.styleLogo` / `flow.deliver.part{Unmatched,ReplyTimes,Paired,FixQueue}`；`flow.pickimport.sample` 为带 `\n` 转义的单行字符串字面量。

##### flow-pick 分片（flow.pick.* 74 / flow.pickimport.* 28 / flow.draft.* 23 / flow.deliver.* 7，132）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pick.state.draft` | `待交付` | `Draft` |
| `flow.pick.state.sent` | `已发出` | `Sent` |
| `flow.pick.state.done` | `已完成` | `Done` |
| `flow.pick.today` | `今天` | `Today` |
| `flow.pick.daysAgo` | `{days} 天前` | `{days} day(s) ago` |
| `flow.pick.time.reply` | `回传 {date}` | `Replied {date}` |
| `flow.pick.time.sent` | `发出 {date}` | `Sent {date}` |
| `flow.pick.time.updated` | `更新 {date}` | `Updated {date}` |
| `flow.pick.action.keep` | `✓ 要` | `✓ Keep` |
| `flow.pick.action.fix` | `要修` | `Retouch` |
| `flow.pick.action.reject` | `不要` | `Reject` |
| `flow.pick.action.pending` | `待定` | `Pending` |
| `flow.pick.group.draftHint` | `主图库选中照片后点「生成浏览页」` | `Select photos in the library, then click "Create client page"` |
| `flow.pick.group.sentHint` | `暂无等待回传的单` | `No pick lists waiting for a reply` |
| `flow.pick.group.doneHint` | `回传后会自动归到这里` | `Moved here automatically after a reply` |
| `flow.pick.confirmDeleteTitle` | `删除这条选片单？` | `Delete this pick list?` |
| `flow.pick.confirmDeleteBody` | `只删除记录和对方的选择，不会删除照片、文件夹或你自己的旗标。` | `Deletes only the record and the client reply; photos, folders and your own flags stay.` |
| `flow.pick.back` | `返回图库` | `Back to library` |
| `flow.pick.title` | `选片交付` | `Client delivery` |
| `flow.pick.loading` | `正在读取…` | `Loading…` |
| `flow.pick.count` | `共 {count} 单` | `{count} pick list(s)` |
| `flow.pick.goPick` | `去图库选片` | `Pick from library` |
| `flow.pick.emptyTitle` | `还没有选片单` | `No pick lists yet` |
| `flow.pick.emptyBody` | `在图库中选好照片后创建选片单，这一单会出现在这里。 回传结果后，也能在这条线上直接导出成品。` | `Pick photos in the library to create a pick list; it will show up here. After the client replies, you can also export finals directly on this line.` |
| `flow.pick.noClient` | `未填称呼` | `No name` |
| `flow.pick.photoCount` | `{count} 张` | `{count} photo(s)` |
| `flow.pick.token` | `短码 {token}` | `Code {token}` |
| `flow.pick.stat.keep` | `✓ 要 {count}` | `✓ Keep {count}` |
| `flow.pick.rowStat.fix` | `修 {count}` | `Retouch {count}` |
| `flow.pick.rowStat.pending` | `待 {count}` | `Pending {count}` |
| `flow.pick.stat.fix` | `要修 {count}` | `Retouch {count}` |
| `flow.pick.stat.reject` | `不要 {count}` | `Reject {count}` |
| `flow.pick.stat.pending` | `待定 {count}` | `Pending {count}` |
| `flow.pick.meta.exported` | `导出 {date}` | `Exported {date}` |
| `flow.pick.meta.replyNone` | `回传 还没收到` | `Reply not received yet` |
| `flow.pick.meta.replyTimes` | ` · 已回传 {count} 次` | ` · Replied {count} time(s)` |
| `flow.pick.folder` | `文件夹` | `Folder` |
| `flow.pick.managePhotos` | `管理照片` | `Manage photos` |
| `flow.pick.managePhotosTitle` | `从图库添加照片，或把照片移出这一单` | `Add photos from the library, or remove photos from this pick list` |
| `flow.pick.edit` | `编辑` | `Edit` |
| `flow.pick.editTitle` | `改标题和称呼` | `Edit title and client` |
| `flow.pick.delete` | `删除` | `Delete` |
| `flow.pick.deleteButtonTitle` | `只删除这单记录，不动照片` | `Deletes only this pick list record, not the photos` |
| `flow.pick.viewSession` | `看这一单` | `View this pick list` |
| `flow.pick.viewSessionTitle` | `回到主图库，只看这一单要的 + 要修的` | `Back to the library; shows only keep + retouch photos of this pick list` |
| `flow.pick.fieldTitle` | `标题` | `Title` |
| `flow.pick.fieldClient` | `发给谁` | `For whom` |
| `flow.pick.clientPlaceholder` | `可留空` | `Optional` |
| `flow.pick.saving` | `保存中…` | `Saving…` |
| `flow.pick.save` | `保存` | `Save` |
| `flow.pick.cancel` | `取消` | `Cancel` |
| `flow.pick.step.batch` | `这批照片` | `These photos` |
| `flow.pick.step.pickbook` | `浏览页` | `Client page` |
| `flow.pick.generated` | `已生成` | `Created` |
| `flow.pick.notGenerated` | `未生成` | `Not created` |
| `flow.pick.openLocation` | `打开位置` | `Open location` |
| `flow.pick.generatePickbook` | `生成浏览页` | `Create client page` |
| `flow.pick.generatePickbookTitle` | `给这单生成能直接打开的浏览页` | `Create a directly openable client page for this pick list` |
| `flow.pick.step.send` | `发出` | `Sent` |
| `flow.pick.notSent` | `还没发出` | `Not sent yet` |
| `flow.pick.step.reply` | `回传` | `Reply` |
| `flow.pick.replyLocked` | `发出后才能收反馈` | `Available after sending` |
| `flow.pick.replyCounts` | `要 {keep} · 要修 {fix}` | `Keep {keep} · Retouch {fix}` |
| `flow.pick.waitingReply` | `等对方回传` | `Waiting for the client reply` |
| `flow.pick.updateReply` | `更新反馈` | `Update reply` |
| `flow.pick.pasteReply` | `粘贴反馈` | `Paste reply` |
| `flow.pick.exportFinals` | `导出成品` | `Export finals` |
| `flow.pick.exportable` | `{count} 张可导出` | `{count} ready to export` |
| `flow.pick.nothingExportable` | `还没有可导出的照片` | `No photos to export yet` |
| `flow.pick.exportFinalsTitle` | `把要的 + 要修的照片按尺寸/质量导出` | `Export keep + retouch photos by size and quality` |
| `flow.pick.watermark` | `水印：{text}` | `Watermark: {text}` |
| `flow.pick.clientNoteLabel` | `对方备注：` | `Client note: ` |
| `flow.pick.notRepliedHint` | `对方还没回传。收到文字后点「粘贴反馈」，粘进来就会自动按编号打标。` | `No reply yet. When you get the text, click "Paste reply"; pasting it marks photos by number automatically.` |
| `flow.pick.loadingPhotos` | `读取照片…` | `Loading photos…` |
| `flow.pickimport.title` | `导入浏览页结果` | `Import pickbook reply` |
| `flow.pickimport.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.pickimport.close` | `关闭` | `Close` |
| `flow.pickimport.loading` | `正在读取选片单…` | `Loading pick lists…` |
| `flow.pickimport.empty` | `还没有导出过浏览页。先在相册里选中照片，点「生成浏览页」。` | `No client page has been exported yet. Select photos in the library and click "Create client page" first.` |
| `flow.pickimport.sessionLabel` | `这是哪一单` | `Which pick list` |
| `flow.pickimport.noClient` | `未填称呼` | `No name` |
| `flow.pickimport.photoCount` | `{count} 张` | `{count} photo(s)` |
| `flow.pickimport.repliedSuffix` | ` · 已回传` | ` · replied` |
| `flow.pickimport.sessionInfo` | `这一单共 {count} 张，上次回传于 {date}。重新导入会覆盖上一次结果。` | `This pick list has {count} photo(s); last reply on {date}. Re-importing replaces the previous result.` |
| `flow.pickimport.sessionInfoNoReply` | `这一单共 {count} 张，还没收到回传。重新导入会覆盖上一次结果。` | `This pick list has {count} photo(s); no reply yet. Re-importing replaces the previous result.` |
| `flow.pickimport.pasteLabel` | `粘贴对方发回来的文字` | `Paste the text sent back by the client` |
| `flow.pickimport.sample` | `【选片结果】小林 · 老门东街拍\n客户：王女士\n\n要的（3 张）：\n001, 002, 015\n\n要修的（1 张）：\n008\n\n不要的：其余\n\n备注：\n015 能不能再亮一点\n\n或者直接写：\n要：1、3-4；要修：5；不要：6` | `[Pick results] Lin · Laomendong street shoot\nClient: Ms. Wang\n\nKeep (3):\n001, 002, 015\n\nRetouch (1):\n008\n\nReject: the rest\n\nNote:\n015 could be a bit brighter\n\nOr simply write:\nKeep: 1, 3-4; Retouch: 5; Reject: 6` |
| `flow.pickimport.parsing` | `解析中…` | `Parsing…` |
| `flow.pickimport.parse` | `解析` | `Parse` |
| `flow.pickimport.formatHint` | `只认编号：顿号、逗号、空格、换行、区间 3-7 都行；要 / 要修 / 不要 都认` | `Numbers only: commas, spaces, newlines and ranges like 3-7 all work; Keep / Retouch / Reject are recognized` |
| `flow.pickimport.keepCount` | `✓ 要的 {count} 张` | `✓ Keep: {count}` |
| `flow.pickimport.fixCount` | `要修 {count} 张` | `Retouch: {count}` |
| `flow.pickimport.rejectCount` | `不要 {count} 张` | `Reject: {count}` |
| `flow.pickimport.restUntouched` | `其余照片保持未处理` | `The rest stay untouched` |
| `flow.pickimport.pairedNote` | `同时挂到原片与成片：额外 {count} 张` | `Also linked to original and retouched: {count} extra` |
| `flow.pickimport.fixQueueNote` | `补修队列 {total} 张原片（要修 {fix} · 成片加选反查 {keepRetouched}）` | `Fix queue: {total} original(s) (retouch {fix} · retouched keep mapped back {keepRetouched})` |
| `flow.pickimport.clientNote` | `对方备注：{note}` | `Client note: {note}` |
| `flow.pickimport.unmatched` | `{count} 个编号对不上：{list}（可能对方手改过，确认后再导入）` | `{count} unmatched number(s): {list} (the client may have edited by hand; confirm before importing)` |
| `flow.pickimport.footerNote` | `回传结果会同时写到原片与成片的旗标（要 = 保留 · 不要 = 淘汰 · 要修 = 清除）` | `The reply is written to both original and retouched flags (Keep = keep · Reject = reject · Retouch = clear)` |
| `flow.pickimport.cancel` | `取消` | `Cancel` |
| `flow.pickimport.applying` | `写入中…` | `Writing…` |
| `flow.pickimport.apply` | `确认导入` | `Confirm import` |
| `flow.draft.keepOne` | `至少保留一张照片` | `Keep at least one photo` |
| `flow.draft.title` | `管理这单的照片` | `Manage photos in this pick list` |
| `flow.draft.selected` | `{title} · 已选 {count} 张` | `{title} · {count} selected` |
| `flow.draft.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.draft.close` | `关闭` | `Close` |
| `flow.draft.inSession` | `已在这单` | `In this pick list` |
| `flow.draft.tip` | `点右上角 × 移出；拖动缩略图调整顺序；保存后按这里的顺序重新编号` | `Click × at the top right to remove; drag thumbnails to reorder; saving renumbers photos in this order` |
| `flow.draft.empty` | `这一单还没有照片，从下面挑几张` | `No photos in this pick list yet; pick some below` |
| `flow.draft.dragTitle` | `{name}（拖动可调整顺序）` | `{name} (drag to reorder)` |
| `flow.draft.remove` | `移出这单` | `Remove from pick list` |
| `flow.draft.dropEnd` | `拖到这里放到最后` | `Drop here to move to the end` |
| `flow.draft.addFromLibrary` | `从图库添加` | `Add from library` |
| `flow.draft.searchAria` | `搜索照片` | `Search photos` |
| `flow.draft.searchPlaceholder` | `搜索文件名、标签、备注…` | `Search filename, tags, notes…` |
| `flow.draft.recentHint` | `默认显示最近 {count} 张；图库很大时用搜索找。` | `Shows the latest {count} by default; use search for a large library.` |
| `flow.draft.loading` | `读取图库…` | `Loading library…` |
| `flow.draft.noMatches` | `没有更多匹配的照片` | `No more matching photos` |
| `flow.draft.noCandidates` | `图库里暂时没有可添加的照片` | `No photos available to add right now` |
| `flow.draft.addTitle` | `加入这单：{name}` | `Add to pick list: {name}` |
| `flow.draft.footerNote` | `只改这一单的照片，不动图库；已发出的单不能改。` | `Only changes the photos in this pick list, not the library; sent pick lists cannot be edited.` |
| `flow.draft.cancel` | `取消` | `Cancel` |
| `flow.draft.saving` | `保存中…` | `Saving…` |
| `flow.draft.save` | `保存（{count} 张）` | `Save ({count} photo(s))` |
| `flow.deliver.applied` | `浏览页已选 {count} 张（要修 {fix} 张）{parts}` | `Pickbook reply: {count} photo(s) selected ({fix} to retouch){parts}` |
| `flow.deliver.partUnmatched` | ` · {count} 个编号对不上` | ` · {count} unmatched number(s)` |
| `flow.deliver.partReplyTimes` | ` · 第 {count} 次回传` | ` · reply #{count}` |
| `flow.deliver.partPaired` | ` · 同时挂到原片与成片 {count} 张` | ` · also linked to original and retouched: {count}` |
| `flow.deliver.partFixQueue` | ` · 补修队列 {count} 张` | ` · fix queue: {count} photo(s)` |
| `flow.deliver.exported` | `已导出 {count} 张到 {folder}{failed}` | `Exported {count} photo(s) to {folder}{failed}` |
| `flow.deliver.exportFailed` | `（{count} 张失败）` | ` ({count} failed)` |

##### flow-export 分片（flow.pickexport.* 33 / flow.finals.* 55，88）

| key | zh-CN | en-US |
| --- | --- | --- |
| `flow.pickexport.posSoutheast` | `右下角` | `Bottom right` |
| `flow.pickexport.posSouthwest` | `左下角` | `Bottom left` |
| `flow.pickexport.posNortheast` | `右上角` | `Top right` |
| `flow.pickexport.posNorthwest` | `左上角` | `Top left` |
| `flow.pickexport.posCenter` | `居中` | `Center` |
| `flow.pickexport.selected` | `已选 {count} 张` | `{count} photo(s) selected` |
| `flow.pickexport.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.pickexport.close` | `关闭` | `Close` |
| `flow.pickexport.fieldTitle` | `标题（对方打开时看到）` | `Title (shown when the client opens it)` |
| `flow.pickexport.titlePlaceholder` | `例如：小林 · 老门东街拍` | `e.g. Lin · Laomendong street shoot` |
| `flow.pickexport.fieldClient` | `发给谁（可选）` | `For whom (optional)` |
| `flow.pickexport.clientPlaceholder` | `例如：王女士` | `e.g. Ms. Wang` |
| `flow.pickexport.maxEdgeLabel` | `照片长边` | `Long edge` |
| `flow.pickexport.opt800` | `800 · 更小` | `800 · Smaller` |
| `flow.pickexport.opt1200` | `1200 · 默认` | `1200 · Default` |
| `flow.pickexport.opt1600` | `1600 · 更清晰` | `1600 · Sharper` |
| `flow.pickexport.watermarkLabel` | `水印（会烘焙进像素，去不掉）` | `Watermark (baked into pixels; cannot be removed)` |
| `flow.pickexport.watermarkPlaceholder` | `名字 · 日期` | `Name · date` |
| `flow.pickexport.styleLabel` | `水印样式` | `Watermark style` |
| `flow.pickexport.styleLogo` | ` · 含 logo` | ` · with logo` |
| `flow.pickexport.stylePosition` | `位置` | `Position` |
| `flow.pickexport.opacityLabel` | `透明度` | `Opacity` |
| `flow.pickexport.fontSizeLabel` | `字号` | `Font size` |
| `flow.pickexport.removeLogoTitle` | `去掉 logo` | `Remove logo` |
| `flow.pickexport.chooseLogo` | `选择照片` | `Choose photo` |
| `flow.pickexport.sizeLabel` | `大小` | `Size` |
| `flow.pickexport.logoHint` | `logo 会和文字叠成一块放在所选位置，建议用透明 PNG。` | `The logo is placed together with the text at the chosen position; a transparent PNG is recommended.` |
| `flow.pickexport.note` | `导出带水印的压缩图，不含拍摄参数；单个 HTML，断网也能打开。` | `Exports watermarked compressed images without shooting metadata; a single HTML file that opens offline.` |
| `flow.pickexport.resultTip` | `对方回传后，在「选片交付」里点「粘贴反馈」` | `After the client replies, click "Paste reply" in "Client delivery"` |
| `flow.pickexport.busyTip` | `导出过程中别关窗口` | `Do not close the window while exporting` |
| `flow.pickexport.openFolder` | `打开所在文件夹` | `Open containing folder` |
| `flow.pickexport.done` | `完成` | `Done` |
| `flow.pickexport.cancel` | `取消` | `Cancel` |
| `flow.finals.edge.origin` | `原尺寸` | `Original size` |
| `flow.finals.edge.2560` | `长边 2560` | `Long edge 2560` |
| `flow.finals.edge.2048` | `长边 2048` | `Long edge 2048` |
| `flow.finals.edge.1600` | `长边 1600` | `Long edge 1600` |
| `flow.finals.edge.1200` | `长边 1200` | `Long edge 1200` |
| `flow.finals.extOriginal` | `（原扩展名）` | `(original extension)` |
| `flow.finals.title` | `导出成品` | `Export finals` |
| `flow.finals.selected` | `已选 {count} 张` | `{count} photo(s) selected` |
| `flow.finals.closeTitle` | `关闭（Esc）` | `Close (Esc)` |
| `flow.finals.close` | `关闭` | `Close` |
| `flow.finals.modeLabel` | `方式` | `Mode` |
| `flow.finals.modeCopy` | `原件复制` | `Copy originals` |
| `flow.finals.copyNote` | `原样复制，保留 RAW 与 EXIF` | `Copied as-is; keeps RAW and EXIF` |
| `flow.finals.reencodeKeep` | `重新编码，保留拍摄信息` | `Re-encode; keep shooting info` |
| `flow.finals.reencodeStrip` | `重新编码，去掉 EXIF/GPS` | `Re-encode; strip EXIF/GPS` |
| `flow.finals.edgeLabel` | `尺寸` | `Size` |
| `flow.finals.qualityLabel` | `质量` | `Quality` |
| `flow.finals.losslessNote` | `无损，不设质量` | `Lossless; no quality setting` |
| `flow.finals.namingLabel` | `命名` | `Naming` |
| `flow.finals.namingOriginal` | `原名` | `Original name` |
| `flow.finals.namingPrefix` | `前缀序号` | `Prefix + number` |
| `flow.finals.prefixPlaceholder` | `例如：小林-街拍` | `e.g. Lin-street` |
| `flow.finals.prefixExample` | `输出如 {prefix}-001{ext}` | `Output like {prefix}-001{ext}` |
| `flow.finals.keepMetadataLabel` | `保留拍摄信息（EXIF/GPS）` | `Keep shooting info (EXIF/GPS)` |
| `flow.finals.keepMetadataHint` | `关闭时只留 sRGB 色彩配置` | `When off, only the sRGB color profile is kept` |
| `flow.finals.collisionLabel` | `同名` | `Name conflict` |
| `flow.finals.collisionRename` | `自动加序号` | `Auto-number` |
| `flow.finals.collisionSkip` | `跳过` | `Skip` |
| `flow.finals.collisionNoteRename` | `不覆盖已有文件` | `Never overwrites existing files` |
| `flow.finals.collisionNoteSkip` | `已有同名时不再写新文件` | `Does not write new files when a name already exists` |
| `flow.finals.watermarkLabel` | `加水印` | `Add watermark` |
| `flow.finals.watermarkHint` | `烘焙进像素，去不掉` | `Baked into pixels; cannot be removed` |
| `flow.finals.watermarkPlaceholder` | `水印文字，例如：银月影像` | `Watermark text, e.g. Silver Moon Photo` |
| `flow.finals.positionLabel` | `位置` | `Position` |
| `flow.finals.opacityLabel` | `透明度` | `Opacity` |
| `flow.finals.posSoutheast` | `右下角` | `Bottom right` |
| `flow.finals.posSouthwest` | `左下角` | `Bottom left` |
| `flow.finals.posNortheast` | `右上角` | `Top right` |
| `flow.finals.posNorthwest` | `左上角` | `Top left` |
| `flow.finals.posCenter` | `居中` | `Center` |
| `flow.finals.footerIntro` | `导出到所选文件夹；` | `Exported to the chosen folder;` |
| `flow.finals.footerRename` | `同名会自动加 -2、-3。` | ` Same names get -2 and -3 appended automatically.` |
| `flow.finals.footerSkip` | `同名会直接跳过。` | ` Duplicate names are skipped.` |
| `flow.finals.footerKeepMeta` | ` 重新编码时保留 EXIF/GPS。` | ` Re-encoding keeps EXIF/GPS.` |
| `flow.finals.footerStripMeta` | ` 重新编码会去掉 EXIF/GPS。` | ` Re-encoding strips EXIF/GPS.` |
| `flow.finals.running` | `正在导出` | `Exporting` |
| `flow.finals.preparing` | `正在准备…` | `Preparing…` |
| `flow.finals.progressLabel` | `成品导出进度` | `Finals export progress` |
| `flow.finals.resultTip` | `要发出去就直接开文件夹` | `Ready to send? Open the folder` |
| `flow.finals.busyTip` | `导出过程中别关窗口` | `Do not close the window while exporting` |
| `flow.finals.openFolder` | `打开文件夹` | `Open folder` |
| `flow.finals.done` | `完成` | `Done` |
| `flow.finals.cancel` | `取消` | `Cancel` |
| `flow.finals.exporting` | `导出中…` | `Exporting…` |
| `flow.finals.submit` | `选择文件夹并导出` | `Choose folder and export` |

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
- 6-F 菜单重装与窗口标题：`src/main/platform.ts`（69 → **65** 非空）`installAppMenu(locale: Locale)`（`MAC_EDIT_MENU` 移入函数内为 `editMenu`，7 处 `translate(locale, 'shell.menu.*')`；分区 / 项 `translate(locale, …labelKey)`）；`src/main/index.ts`（329 → **331**）`title: translate(getLanguageState().locale, 'app.name')` + `installAppMenu(getLanguageState().locale)`；`shared/menu.ts`（57 → **58**）`label` → `labelKey: MessageKey`（`import type { MessageKey } from './i18n'`；`MENU_SECTIONS` 13 处；`EDIT_COMMANDS` / id / accelerator 不变）；`menu.test.ts` 2 用例 + `platform.test.ts` 2 用例。

### IPC / preload / types（快照 1599 / 366 / 1307；6-F 后 ipc.ts 1598 / preload 366 / types.ts 1307）

- 根 `src/main/ipc.ts`（6-F 后 **1598** 非空，快照上限 1599 只降不涨）：`settings:language:get` → `getLanguageState()`；`settings:language:save` 保持单行并改为 `saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state`（切语言即时重装原生菜单 + 更新窗口标题）；import 合并行含 `translate, type LanguageSetting, type MessageKey`（`../shared/i18n`）与 `getLanguageState, saveLanguage`（`./language`）、`installAppMenu, isMac, isWindows`（`./platform`）；6-F 新增 `tr(key: MessageKey, params?)` 助手（`translate(getLanguageState().locale, key, params)`）、`imageFilters()` 取代 `IMAGE_FILTERS`（`name: tr('dialog.filter.rawPhotos')`）、50 行 52 处系统对话框标题 / 过滤器名 / `askDialog` 文案 / 用户可见报错改 `tr('dialog.*')`（`dialog.pick.*` / `dialog.save.*` / `dialog.open.importConfig` / `dialog.filter.*` / `dialog.backup.*` / `dialog.restore.*` / `dialog.error.*` / `dialog.cancel` / `dialog.confirm` / `dialog.gotIt` / `dialog.overwrite`；`askDialog` 系统兜底默认按钮同源）；不迁：4 条 `log.*`、内容数据目录与文件名（`粘贴图片` / `` `截图-${stamp}.${image.ext}` `` / `网页图片`，归 6-H）、`'未知渲染异常'`（日志兜底）、`'JSON'` / `'ZIP'`。
- `src/shared/types.ts`（**1307 持平**）：`import type { LanguageSetting, LanguageState } from './i18n'`（合并在 `SkinId` 行）；`Api` + `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（`getTheme/saveTheme`、`getSkin/saveSkin` 各并一行置换）。
- `src/preload/index.ts`（**366 持平**）：`getLanguage` 并入 `getTheme` 行、`saveLanguage` 并入 `saveTheme` 行。
- `App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff；既有 `settings:*` IPC 语义不变；6-B 未改 `ipc.ts` / `preload` / `types.ts` / `settings.ts`（0 diff）。

### 渲染层运行时（`lib/i18n.ts` 42 非空 · `hooks/useI18n.ts` 15 非空 · `main.tsx` 14 · `theme-boot.js` 26）

- `src/renderer/src/lib/i18n.ts`（不引 React）：模块状态 `locale: Locale = 'zh-CN'` + `listeners: Set<() => void>`；`getLocale()`；`subscribeLocale(listener)`（返回退订）；`setLocale(next)`（仅接受 `zh-CN` / `en-US`，其它忽略；每次同步 `document.documentElement.lang = locale` 与 `document.title = translate(locale, 'app.name')`（`typeof document !== 'undefined'` 时，6-F 起窗口标题随语言）与 `try localStorage.setItem('lunaris:locale', locale) catch {}`；**仅值变化才通知**)；`t(key, params?)` → `translate(locale, key, params)`；`applyLanguageState(state)` → `setLocale(state.locale)`；`initI18n()`（`try { applyLanguageState(await window.api.getLanguage()) } catch { /* 保持 zh-CN */ }`）。
- `src/renderer/src/hooks/useI18n.ts`：`useI18n(): { locale, t }`——`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t = useCallback((key, params) => translate(locale, key, params), [locale])`（语言切换时订阅组件即时重渲）。
- `src/renderer/src/main.tsx`：渲染前 `void initI18n()`。
- `src/renderer/public/theme-boot.js`：首屏读缓存 `lunaris:locale`（兼容 `moonnest:locale`），为 `zh-CN` / `en-US` 时 `document.documentElement.lang = <值>`（在既有 try 内）；`src/renderer/index.html` 保持 `lang="zh-CN"` 默认。
- 即时生效链路：`LanguageSection` 调 `saveLanguage` → 返回 `LanguageState` → `applyLanguageState` → `setLocale` → 通知订阅组件重渲 + 更新 `<html lang>` + 写缓存；重启由 `theme-boot.js`（首屏 lang）+ `initI18n()`（locale 状态）恢复。
- 实测（本机 Windows 中文环境，独立临时 userData 冒烟）：`getLanguage()` → `{ setting:'system', locale:'zh-CN', systemLocale:'zh-CN' }`；`saveLanguage('en-US')` → `{ setting:'en-US', locale:'en-US', systemLocale:'zh-CN' }` 且 `config.json` 写入 `"language": "en-US"`；`Page.reload` 后 `document.documentElement.lang === 'en-US'`、`localStorage['lunaris:locale'] === 'en-US'`；`saveLanguage('fr')` → 归一 `'system'`。
- 6-B 订阅方：`Welcome.tsx`（`{ t, locale }`）、`SelfHealEntry.tsx`、`OnboardingSteps.tsx`、`FirstRunDialog.tsx`（`{ t }`）；`lib/format.ts` 的 `formatRelative` 默认 `getLocale()`（非组件模块用 `translate(locale, key, params)`）。`LibrarySwitcher.tsx` 等未迁移组件不改文件。

### 主链路第一批 feature `copy.ts` 清零与 view 模块 `locale` 默认参数（6-G1）

- **5 个 feature 文案模块清零**：`features/projects/copy.ts`（180 非空 / 157 中文行，`PROJECTS_COPY` 159 项）/ `features/delivery/copy.ts`（60 / 49，`DELIVERY_COPY` 52 项）/ `features/pickbook/copy.ts`（40 / 35，`PICKBOOK_UI_COPY` 36 项）/ `features/reliability/copy.ts`（14 / 12，`CRASH_GUIDE_COPY` 12 项）/ `features/agent/copy.ts`（12 / 8，`AGENT_CONFIRM_COPY` 8 项）全部删除（`PROJECTS_COPY` 等 5 个符号全仓 0 引用）；267 个文案项除 `pairingConfidence`（纯 `%` 格式，留 `projectView.ts` 的 `confidenceText`）外 → **266 key**（`flow.projects.*` 158 / `flow.delivery.*` 52 / `flow.pickbook.*` 36 / `flow.crash.*` 12 / `flow.agent.*` 8），5 对纯数据分片 `zh|en/flow-{projects,delivery,pickbook,crash,agent}.ts`（158 / 52 / 36 / 12 / 8 key，非空 161 / 55 / 39 / 15 / 11）。
- **3 个 view 纯函数模块 `locale: Locale = getLocale()` 默认参数 + 字面量 key 映射**（未传 `locale` 时与迁移前逐字一致 → 既有调用点与 3 个 view 测试 0 diff）：
  - `features/projects/projectView.ts`（135 → **182**）：`STEP_LABEL_KEY`（4）/ `CHIP_LABEL_KEY`（4）/ `CHIP_EMPTY_KEY`（4）/ `SOURCE_BADGE_KEY`（5，未命中回退 `pending`）；14 个带文案函数加末参（`projectFlowSteps` / `projectChips` / `projectStatsLine`（`stats` 拆四参 `{ originals, retouchedOriginals, selected, delivered }`）/ `projectPhotoEmptyText` / `ungroupedHintText` / `nameError` / `importProgressText`（`current: progress.current ? \` · ${progress.current}\` : ''`）/ `backfillSummaryLines`（6 条 key、`key` 字段与「跳过 0 不追加」不变）/ `sourceBadgeText` / `candidateClueText` / `multiBadgeText` / `existingRetouchedBadge` / `pairProgressText`）；`confidenceText` 去掉 copy 调用、直接算 `${Math.round(confidence * 100)}%`（签名不变）；`canCreateProject` / `canSubmitEdit` / `importPercent` / `canBackfill` 不变；
  - `features/delivery/view.ts`（55 → **82**）：`MODE_LABEL_KEY`（4）；`modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` 加 `locale` 末参；内部 `edgeLabel(edge, locale)`（`null` → `flow.delivery.originalSize`，否则 `flow.delivery.edgeLabel` `{ edge }`）；`settingsSummary` 的 parts 顺序 / `' · '` 连接 / png 不 push 质量 / copy 短路不变；纯逻辑 4 函数不变；
  - `features/pickbook/view.ts`（46 → **68**）：`progressText` / `resultSummary` / `pickExportNotice` 加 `locale` 末参（`progressRender` `{ done, total }`、`resultPdf` `{ count, size, pages }`、`resultHtml` `{ count, size }`、`noticePdf` / `noticeHtml`、`noticeFailed` `{ count }`；`pages` 兜底 `?? 1` 不变）；`isExportCancelled` / `exportPercent` / `shouldSuggestSplit` 不变。
- **25 个消费文件**：projects 13（10 组件 `NewProjectDialog` 334 / `ProjectList` 132 / `ProjectDetail` 316 / `ProjectDialogs` 162 / `ProjectHeaderActions` 70 / `ProjectPhotoGrid` 112 / `PairingPage` 231 / `PairingCandidates` 122 / `PairingPairedList` 166 / `RetouchedBackfillDialog` 169 + 2 hooks `usePairing` 207 / `useProjects` 178（hook 内 `const { t } = useI18n()`，`useCallback` 依赖补 `t`）+ `projectView.ts`）；`shell/DeliverMode.tsx`（201 → **202**，只换 6 处 `PROJECTS_COPY.*`，自身 7 行 `notify` 不动）；delivery 4（`BundleResultPanel` 61 / `FinalsResultPanel` 66 / `ProjectDeliverDialog` 261 / `view.ts`）；pickbook 4（`ExportFormatPicker` 95 / `ExportResultPanel` 54 / `ExportRunPanel` 58 / `view.ts`）；`reliability/CrashGuide.tsx`（94 → **95**）；`agent/AgentConfirmHost.tsx`（46 → **54**，`ACTION_LABEL_KEY` 3 字面量 key + 未命中回退 `current.tool`）；`components/PickExportDialog.tsx`（**394 → 391 只降不涨**，import 同行替换 + `useI18n()`（+1）+ `@shared/pick` import 5 行并 1 行（−4）+ 6 处 `t('flow.pickbook.{dialogTitleHtml,dialogTitlePdf,cancelled,submitBusy,submitHtml,submitPdf}')`，自身 28 行自有中文 0 diff）。调用带文案 view 函数的组件全部传 `useI18n()` 的 `locale`。
- **非测试源码 319 → 324**（−5 个 `copy.ts` +10 个分片）；快照 29 不变（`PickExportDialog.tsx` 391 < 394）；测试 **101 文件 / 736 用例**（3 个 view 测试各 +1 英文用例，既有中文断言 0 改动，中文行 62 / 31 / 21 持平）。

### 主链路第二批 挑片台与导入 i18n 化（6-G2）

- **挑片台 6 文件 61 中文行 → 0**：`cullView.ts`（66 → **84**：删 `CULL_EMPTY_TEXT`（全仓 0 引用）；4 个带文案函数加 `locale: Locale = getLocale()` 末参——`suggestionBadges(item, groups, experimental, locale)`（`flow.cull.badge.{blur,keep,similarGroup,burstGroup}`，后两条为完整模板 `相似组 · 共 {count} 张` / `连拍组 · 共 {count} 张`）、`reportHeadline(total, locale)`（`report.headline` `{ total }`）、`reportItems(report, experimental, locale)`（`report.similar` / `report.keep` /（experimental）`report.blur` / `report.burst`）、`progressLabel(progress, locale)`（`progress.analyzing` / `progress.analyzingCount` `{ done, total }`）；`navigateIndex` / `initialCullIndex` / `groupOf` / `compareLayout` 不变）；`CullWorkspace.tsx`（336 → **341**：`FLAG_ACTIONS` 改 `Array<{ flag; labelKey: MessageKey; hint }>`（`flow.cull.flag.{keep,reject,clear}` 3 字面量 key）+ 循环内 `label = t(action.labelKey)` / `key={action.labelKey}` / `title={t('flow.cull.flagActionTitle', { label, hint: action.hint })}`；22 处文案 `t()`；`progressLabel(cull.progress, locale)` / `suggestionBadges(current, groups, cull.experimental, locale)`；`CULL_EMPTY_TEXT` → `flow.cull.emptyText`）；`CullCompare.tsx`（140 → **144**：9 个 `compare.*` key + 复用 `badge.keep` / `flag.{keep,reject}`）；`CullReportCard.tsx`（63 → **65**：4 个 `reportCard.*` key（`closeTitle` 同给 `title` 与 `aria-label`）+ 复用 `cancel` / `reanalyze`）；`useCull.ts`（237 → **239**：`useI18n()` + 7 条 `flow.cull.notify.*` + 5 个 `useCallback` 依赖补 `t`）；`useCullKeys.ts`（88 → **90**：`translate(getLocale(), 'flow.cull.notInGroup')`，`useEffect(..., [])` / `latest` ref 不变）。
- **导入 4 文件 68 中文行 → 0**：`hooks/useImport.ts`（224 → **228**：`useI18n()`（`./useI18n`）+ 18 个 `flow.import.notify.*` key——`retryDone` / `retryDonePartial` 按 `result.failed` 二选一；`syncLibrary` 的 `parts` 7 段 + `notes` 2 条 + `roots` 拼接 + `syncDone` `{ parts, roots }`；4 个 callback 依赖补 `t`）；`ImportDialog.tsx`（136 → **138**：12 key）；`ImportStatusCard.tsx`（164 → **166**：30 新 key + 复用 `flow.import.close`——运行中 title 5 分支 / 进度 label 3 分支 / 统计 4 项 / 总结 title 4 分支 + 4 `Stat` / 扫描行 `{ count }` + `switchedFolder` 前导空格 / 错误块 4 处）；`ResumeImportCard.tsx`（48 → **50**：8 个 `resume.*` key，`multiPaths` `{ name, count }` / `progress` `{ done, total }`）。
- `App.tsx` / `CullFilmstrip.tsx` / `cullPrefs.ts` 0 diff；`cullView.test.ts`（99 → **114**）既有 5 用例 0 改动 + 1 英文用例（8 组断言，中文行 20 持平）；非测试源码 324 → **328**（+4 分片）；测试 **101 文件 / 737 用例**。

### 主链路第三批 选片交付 / 回传导入 / 导出 / 草稿照片 i18n 化（6-G3）

- **6 文件 216 中文行 → 0**：`PickDelivery.tsx`（600 → **588**：`STATE_LABEL` → `STATE_LABEL_KEY: Record<SessionState, MessageKey>`（`flow.pick.state.{draft,sent,done}` 3 字面量）；`daysAgo(timestamp, locale: Locale = getLocale())` / `listTimestamp(session, locale: Locale = getLocale())` 走 `translate(locale, 'flow.pick.*', { … })`；`ActionBadge` 与主组件各自 `useI18n()`（主组件 `const { t, locale } = useI18n()`）；`groups` 改 `labelKey` + `hint: t('flow.pick.group.*')`（依赖 `[sessions, t]`）；`window.api.confirm(t('flow.pick.confirmDeleteTitle'), t('flow.pick.confirmDeleteBody'))`；74 key 全量替换（含 `emptyBody` 中间 1 空格、L310 `·{' '}`、L364–368 `meta.exported` / `time.updated` / `time.reply` / `meta.replyNone` / `meta.replyTimes`、L504 `daysAgo(selected.sentAt, locale)`）；lucide import 12 行 → 1 行抵消）/ `PickImportDialog.tsx`（243 → **231**：删除 `SAMPLE`（16 行）；`const { t } = useI18n()`；28 key 全量替换，`placeholder={t('flow.pickimport.sample')}`，说明段按 `session.receivedAt` 二选一 `sessionInfo` / `sessionInfoNoReply`，`fixQueueNote` 传 `{ total, fix, keepRetouched }`，`unmatched` 传 `{ count, list }`）/ `PickExportDialog.tsx`（391 → **390**：`import type { MessageKey } from '@shared/i18n'`；模块级 `POSITION_LABEL_KEY: Record<PickWatermarkStyle['position'], MessageKey>`（`flow.pickexport.pos*` 5 字面量）；`positionLabel = t(POSITION_LABEL_KEY[style.position] ?? 'flow.pickexport.posSoutheast')`（原 `find(...)?.label ?? '右下角'` 删除）；option 文本 `{t(POSITION_LABEL_KEY[item.id])}`；33 key 全量替换；既有 6 处 `flow.pickbook.*` 不动）/ `FinalsExportDialog.tsx`（440 → **437**：`@shared/types` type import 8 行 → 1 行；`const { t } = useI18n()`；`EDGES` 改 `Array<{ value: string; labelKey: MessageKey }>`（`flow.finals.edge.{origin,2560,2048,1600,1200}`）；`POSITION_LABEL_KEY`（`flow.finals.pos*` 5 字面量）；mode 数组 copy 项改 `labelKey: 'flow.finals.modeCopy'`（JPEG / PNG / WebP 保留 `label`）；naming / collision 数组全改 `labelKey`（`namingOriginal` / `namingPrefix` / `collisionRename` / `collisionSkip`）；`extHint` 末段 `t('flow.finals.extOriginal')`；`prefixExample` 传 `{ prefix: prefix.trim() || 'export', ext: extHint }`；footer 5 key 按特殊口径拼接；55 key 全量替换）/ `DraftPhotoPicker.tsx`（360 → **359**：合并 react 两行 import + 压 JSDoc 抵消；`const { t } = useI18n()`；`setError(t('flow.draft.keepOne'))`；23 key 全量替换；`SearchInput` 收已译 `ariaLabel` / `placeholder`；拖拽逻辑不变）/ `DeliverMode.tsx`（202 → **209**：已有 `useI18n()`；`onApplied` → `t('flow.deliver.applied', { count: result.keep + result.fix, fix: result.fix, parts: [4 条件片段].join('') })`（`partUnmatched` / `partReplyTimes` / `partPaired` / `partFixQueue` 均带前导 ` · `）；`onExported` → `t('flow.deliver.exported', { count, folder: folderName(result.dir), failed: result.failed.length ? t('flow.deliver.exportFailed', { count: result.failed.length }) : '' })`；`pickExportNotice(result)` 与 6 处 `flow.projects.*` 不动）。
- 未迁（0 diff）：`App.tsx` / `shared/pick.ts`（`PICK_WATERMARK_POSITIONS[].label` 仍中文且 UI 已不读，保留到 6-H）/ `features/pickbook/*` / `features/projects/*` / `features/delivery/*` / `features/cull/*` / `hooks/useImport.ts` / `Import*` / `ResumeImportCard` / 6-A–6-G2 已迁 / `main/**` / `preload` / `shared/*` 其余。
- **非测试源码 328 → 332**（+4 分片）；测试 **101 文件 / 737 用例**（`i18n.test.ts` 仅 1416 → 1636，无新增测试文件）；`check:i18n` 基线 222 / 3,394 → **216 文件 / 3,178 行**。

### `check:i18n` 守卫与裸中文基线（`scripts/check-i18n.mjs` 550 非空 · `scripts/i18n-baseline.json`）

- 用法：`npm run check:i18n`（校验）/ `node scripts/check-i18n.mjs --update`（重写基线，**只许下调 / 删除**）/ `node scripts/check-i18n.mjs --self-test`（临时目录夹具自检，19 条 PASS）。
- 字典加载：`await import(pathToFileURL(…/zh-CN.ts))` 与 `en-US.ts`（Node ≥ 22.18 原生类型擦除；6-E 起入口只 import 同目录 `.ts` 分片（分片必须无任何 import / 运行时依赖）；Node 22 会打印 MODULE_TYPELESS 警告，无害）；失败输出解释 + 替代方案并 `exit 1`。
- **I1 字典对齐**：① zh 与 en key 集合一致；② 值非空（`trim()` 后非空）；③ 同 key 占位符集合一致；④ en 值不含 CJK（`/[\u3400-\u9fff]/`），白名单 `EN_CJK_ALLOW = new Set(['settings.language.zh.label'])`；⑤ 同一字典文件内无重复 key（文本扫描；6-E 起只扫入口文件，跨分片重复由 `i18n.test.ts` 精确 key 数 1636 兜底）。
- **I2 未使用 key**：每个 zh key 必须在 `src/**` 非测试源码（排除 `src/shared/i18n/**`）中以字符串字面量出现（`'key'` 或 `"key"`，文本包含判定——注释里提到也会算「已出现」，略宽松）；否则报错并提示「写全 key，不要拼接」。
- **I3 裸中文 ratchet**：
  - 扫描 `src/**/*.{ts,tsx}`（**含测试文件**；排除 `src/shared/i18n/**`）；
  - `maskComments`（字符串 / 模板字面量与转义感知的注释掩码：行注释 `//` 到行尾、块注释 `/* … */` 抹成空格；字符串内 `//`、`/*` 不误判；正则字面量里的 `//` 不特殊处理——当前源码无影响）→ 逐行统计「含 CJK 的非空行数」；
  - 基线 `scripts/i18n-baseline.json`：`{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根 posix 路径>": <number> } }`（key 按 `localeCompare` 字典序、2 空格缩进、结尾 `\n`）；当前 **216 个文件 / 3,178 行**（6-G3 后：移出 6 个文件 / 216 行（`components/PickDelivery.tsx` 79 / `PickImportDialog.tsx` 34 / `PickExportDialog.tsx` 28 / `FinalsExportDialog.tsx` 47 / `DraftPhotoPicker.tsx` 21 / `features/shell/DeliverMode.tsx` 7），其余持平；6-G2 后：移出 10 个文件 / 129 行（`features/cull/CullWorkspace.tsx` 26 / `CullCompare.tsx` 10 / `cullView.ts` 10 / `CullReportCard.tsx` 7 / `useCull.ts` 7 / `useCullKeys.ts` 1 / `hooks/useImport.ts` 17 / `components/ImportDialog.tsx` 12 / `ImportStatusCard.tsx` 31 / `ResumeImportCard.tsx` 8），其余持平；6-G1 后：移出 5 个文件 / 261 行（`features/projects/copy.ts` 157 / `features/delivery/copy.ts` 49 / `features/pickbook/copy.ts` 35 / `features/reliability/copy.ts` 12 / `features/agent/copy.ts` 8，均已删除），其余文件持平；6-F 后：移出 17 个文件（`shared/menu.ts` 13 / `main/platform.ts` 7 / `TitleBar` 2 / `ModeTabs` 6 / `HelpDialog` 37 / `LibrarySwitcher` 16 / `Sidebar` 104 / `Toolbar` 111 / `AppDialogHost` 2 / `Logo` 1 / `ContextMenu` 1 / `paletteItems.ts` 28 / `CommandPalette.tsx` 5 / `features/update/copy.ts` 4（已删除）/ `ui/Field.tsx` 1 / `ui/Modal.tsx` 1 / `ui/Select.tsx` 1，共 340 行），`main/ipc.ts` 93 → 41、`main/index.ts` 11 → 10、`lib/errorHint.ts` 11 → 6，`paletteItems.test.ts` 34 / `errorHint.test.ts` 25 持平；6-E 后：移出 14 个文件（`settings/copy.ts` 47（已删除）/ `shared/thumbs.ts` 1 / `SemanticPanel` 26 / `SemanticCategoriesSection` 14 / `SemanticScopeSection` 9 / `StoragePanel` 38 / `StorageDataSection` 6 / `AboutPanel` 28 / `useSemanticModels` 11 / `useSemanticCategories` 5 / `useStorageSettings` 13 / `useXmpSettings` 16 / `useConfigTransfer` 6 / `useAboutSettings` 4，共 224 行），`settingsCopy.test.ts` 34 → 34、`metricsView.test.ts` 31 → 31、`thumbs.test.ts` 12 → 12；6-D 后 268 文件 / 4,406 行：移出 13 个文件（`LlmAdvancedSection` 17 / `LlmCacheSummary` 5 / `LlmCapabilitiesSection` 13 / `LlmModelForm` 24 / `LlmModelsSection` 13 / `LlmPanel` 9 / `LlmUsageSummary` 7 / `AgentPanel` 17 / `AgentAuditSection` 4 / `agentConnection.ts` 5 / `useLlmUsage` 2 / `useAgentAccess` 6 / `lib/llmHint.ts` 9），`useLlmSettings.ts` 9 → 1（`'自定义'` 数据兜底），`settings/copy.ts` 102 → 47，`settingsCopy.test.ts` 45 → 34；6-C 后 281 文件 / 4,611 行：移出 `SettingsDialog.tsx` 8 / `settings/shared.tsx` 1 / `settings/AppearancePanel.tsx` 13 / `shared/skins.ts` 8，`settings/copy.ts` 109 → 102（只降 7 行中文：3 条多行 `export const … =` 声明行本不含中文），`shared/thumbs.ts` 6 → 1（剩 `'不限'`）；6-B 后 285 文件 / 4,653 行：移出 `Welcome.tsx` 29 / `SelfHealEntry.tsx` 5 / `OnboardingSteps.tsx` 2 / `onboardingState.ts` 3 / `FirstRunDialog.tsx` 7，`lib/format.ts` 18 → 11 保留 `COLOR_OPTIONS` 色名；6-A 时 290 文件 / 4,706 行）；
  - 违规：① 文件不在基线但计数 > 0（新增裸中文文件）；② 计数 > 基线值（超过上限）；基线里的文件已不存在 → 仅提示可 `--update` 清理（不判失败）；计数 < 基线 → 通过并提示可 `--update` 下调；
  - `--update`：重算；若存在「不在旧基线且 > 0」或「> 旧基线值」→ **拒绝写入并 `exit 1`**；否则写回（重跑字节一致，已验证幂等）。
- 输出：`i18n 守卫检查（词典 zh-CN N key / en-US N key；扫描 M 个源文件）` + `✓ I1 …` / `✓ I2 …` / `✓ I3 …` + `i18n 守卫全部通过 ✓`；失败 `✗` 明细 + `exitCode = 1`。
- 接线：`package.json` scripts 含 `"check:i18n": "node scripts/check-i18n.mjs"`；`.github/workflows/build.yml` 在 `Architecture guard` 后增 `I18n guard`（`run: npm run check:i18n`）；`AGENTS.md` §2 Commands 补充说明含 `npm run check:i18n` 与「新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文」。
- 初始基线由 6-A 末尾 `--update` 生成：存量 290 文件 / 4,706 行（含 93 个测试文件）；6-A 新增非字典源 / 测试文件均为 0（不在基线）。
- 6-B 末尾再 `--update`：**290 / 4,706 → 285 / 4,653**（−6 文件 / −53 行，diff 只降）；`format.test.ts` / `onboardingState.test.ts` 新增用例英文用例名、无裸中文行；`i18n.test.ts`（基线内文件）改 1 行数字未增加中文行。
- 6-C 末尾再 `--update`：**285 / 4,653 → 281 / 4,611**（−4 文件 / −42 行，diff 只降）；`skins.test.ts` / `thumbs.test.ts` 新增用例英文用例名、无裸中文行（基线计数不变）。
- 6-D 末尾再 `--update`：**281 / 4,611 → 268 / 4,406**（−13 文件 / −205 行，diff 只降）；`llmHint.test.ts` / `agentConnection.test.ts` 新增用例英文用例名、无裸中文行；`settingsCopy.test.ts` 改写后中文行 45 → 34。
- 6-E 末尾再 `--update`：**268 / 4,406 → 254 / 4,182**（−14 文件 / −224 行，diff 只降）；`semanticText.test.ts` 新增用例英文用例名、无裸中文行；`settingsCopy.test.ts` 改写后中文行 34 → 34；字典分片目录 `src/shared/i18n/**` 仍被扫描排除。
- 6-F 末尾再 `--update`：**254 / 4,182 → 237 / 3,784**（−17 文件 / −398 行，diff 只降）；`main/platform.test.ts` / `shared/menu.test.ts` 新增用例英文用例名、无裸中文行；8 个新分片与 2 个新测试不进基线。
- 6-G1 末尾再 `--update`：**237 / 3,784 → 232 / 3,523**（−5 文件 / −261 行，diff 只降）；3 个 view 测试新增英文用例无裸中文行（中文行 62 / 31 / 21 持平）；10 个新分片不进基线。
- 6-G2 末尾再 `--update`：**232 / 3,523 → 222 / 3,394**（−10 文件 / −129 行，diff 只删 10 行）；`cullView.test.ts` 中文行 20 持平；4 个新分片不进基线。
- 6-G3 末尾再 `--update`：**222 / 3,394 → 216 / 3,178**（−6 文件 / −216 行，diff 只删 6 行）；4 个新分片不进基线。

### 英文截图基线的语言口径（6-B 起 · `tests/visual/baseline-en/`）

- 英文基线目录 `tests/visual/baseline-en/` 与中文 `tests/visual/baseline/` 平级；`manifest.json` 顶层带 `"locale": "en-US"`（中文基线 manifest 同步加 `"locale": "zh-CN"`，仅此 1 行）；英文 `scenes` 只收录**已迁移且标 `en: true`** 的场景（当前：`01-welcome` / `05-settings` / `06-pick-delivery` / `07-command-palette` / `08-onboarding-steps` / `09-cull-placeholder` / `10-deliver-empty` / `11-cull-report` / `12-cull-compare` / `13-pick-export-pdf` / `14-project-detail` / `15-pairing` / `16-reply-preview` / `17-delivery-bundle` / `18-about-metrics` / `19-agent-write-confirm` / `20-crash-recovery` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about` / `26-help-dialog`，**23 场景**），未迁移场景不生成英文图。
- 截图脚本 `scripts/check-screenshots.mjs`（1884 行 / 1823 非空）`--locale zh|en`（默认 `zh`，非法值报错退出；解析先于目录常量）：`BASELINE_DIR` = `tests/visual/{baseline|baseline-en}`、`DIFF_DIR` = `.cache/{screenshot-diff|screenshot-diff-en}`、`LOCALE_ID` = `zh-CN|en-US`；`SCENES` 条目可标 `en: true`（`EN_SCENE_IDS`）+ `shouldCapture(id)` 控制捕获 / 比对；`--locale en --scene <非 en 场景>` 早退报错；启动前写 `userData/config.json { "language": "zh-CN" | "en-US" }`（不依赖系统语言）。
- 脚本内跨语言定位：动态 `import` 字典取 `DICT['welcome.newLibrary']`（欢迎页等待文本）；引导关闭按钮用稳定钩子 `[data-onboarding] [data-onboarding-close]`（不再依赖中文 `aria-label`）；6-C 起：05 外观 tab 等待文本取 `DICT['settings.appearance.skinSection']`、18 / 19 切 tab 用 `[data-settings-tab="about"|"agent"]`、关闭设置用 `#settings-close`（`SettingsDialog` 的 `data-settings-tab={id}` 与 `id="settings-close"` 钩子）；6-D 起：19 的开关 title / 写确认弹窗 / 6 类写能力 / 正文 / 按钮全部取 `DICT['settings.agent.*']`（`WRITE_ITEM_TEXTS`），21 / 22 等待文本取 `DICT['settings.llm.enableLabel']` / `DICT['settings.agent.pageTitle']` / `DICT['settings.agent.enableLabel']`；6-E 起：新增 `tpl(key, params)` 模板助手；23 / 24 / 25 等待文本取 `DICT['settings.semantic.modelSection']` / `portraitSection` / `tpl('settings.semantic.indexedCount', …)`、`DICT['settings.storage.changeLocation']` / `highLimitLabel` / `xmpEnableLabel` / `dataSection`、`DICT['settings.about.versionSection']` / `diagSection`；18 等待改 `tpl` 算 6 行 + `[data-metrics-line]` 逐行 `JSON.stringify` 比对（`itemsAdded: 48`）；子进程 env 固定 `FRAMEPICK_UPDATE_URL=off`（关于页无更新入口，25 恒定）；6-F 起：8 类外壳中文选择器改 `DICT[...]` / `tpl(...)` / `input[data-search-input]` / `nav button[data-mode="…"]`（`shell.toolbar.selected` `{ count: 2 }`、`shell.toolbar.exportPickTitle`、`shell.toolbar.clearSelection`、`shell.sidebar.moreActions` / `more.settings`、`shell.sidebar.nav.delivery`、`common.close`）；`26-help-dialog` 在 07 截图后：命令面板 combobox 原生 setter 填 `DICT['shell.palette.item.help']` → 等 `[role="option"]` 首项文本等于该值 → `pressKey(cdp, 'Enter', 'Enter', 13)` → 等 `#help-title` 含 `DICT['shell.help.title']` → `waitStableText` + 鼠标移顶 + `settle` → 截图 → `pressEscape` 等 `!#help-title`；其余未迁移阶段等待文本（仍中文，6-G2 / 6-G3 范围）不改；6-G1 起：15 处依赖 5 个 feature 模块中文的选择器 / 断言改 `DICT[...]` / `tpl(...)`——崩溃引导 5 处（`flow.crash.{title,summaryLabel,exportAction,openLogDir,close}`）、13 标题 1 处（`flow.pickbook.dialogTitlePdf`）、项目空态 2 组（`flow.projects.listEmptyTitle`、`tpl('flow.projects.ungroupedTitle', { count: 24 })`）、14 详情（`flow.projects.steps.originals`、`sourceBadges.{explicit,basename,exif,manual,pending}`、`tpl('flow.projects.pendingBanner', { count: 1 })`）、15 配对（`flow.projects.{goPairing,pairingClose}`、`tpl('flow.projects.pairingCandidateExisting', { count: 2 })`、`tpl('flow.projects.pairingProgress', { remaining: 1, total: 6 })`）、17 打包（`flow.projects.tabProjects`、`tpl('flow.delivery.scopeSelectedLabel', { count: 2 })`、`tpl('flow.delivery.scopeAllLabel', { count: 3 })`、`DICT['flow.delivery.modeLabels.jpeg'] + ' · ' + DICT['flow.delivery.originalSize']`）；6-G2 起：3 处挑片台选择器 / 断言改 `DICT['flow.cull.emptyText']`、`tpl('flow.cull.report.headline', { total: 24 })`、`DICT['flow.cull.reportCard.enter']`（原 `'导入照片并开始分析后，这里会出现挑片建议'` / `'这 24 张里：'` / `'进入挑片台'` 已迁）；6-G3 起：5 个替换点本地化——13 取消按钮 `DICT['flow.pickexport.cancel']`；16 `粘贴反馈` ×2 `DICT['flow.pick.pasteReply']`、`解析` `DICT['flow.pickimport.parse']`、预览断言 5 段 `tpl('flow.pickimport.{keepCount,fixCount,rejectCount,pairedNote,fixQueueNote}', …)`（原 `'要的 3 张'` / `'要修 1 张'` / `'不要 1 张'` / `'同时挂到原片与成片：额外 3 张'` / `'补修队列 1 张原片（要修 1 · 成片加选反查 0）'` 已迁）；未迁移选择器（`'图库还是空的'` / `'适应窗口'` / `'下一张'` / `'关闭'` / fixture 数据 `'冬日街拍'` / `'冬日街拍选片'` / 16 输入文本 `'要：1、3-4；要修：5；不要：6'`）保持原样。
- npm scripts：`check:screenshots:en`（`--check --locale en`）/ `update:screenshots:en`（`--update --locale en`）；`check:screenshots` / `update:screenshots` 行为不变（等价 `--locale zh`）。
- 英文原文比中文长 1.3–1.6 倍：允许换行（`01-welcome` 副题 / 脚注；`08` 引导条 `flex-wrap`；`05` 外观卡片 hint 换行 / 内容可滚动），**不得横向溢出 / 裁切**；撑破时优先微调 en 译文措辞，zh 不动。6-E 时期顶栏 / 菜单 / 侧栏仍为中文属预期；**6-F 外壳（顶栏 / 菜单 / 侧栏 / 工具栏 / 命令面板 / 帮助弹窗 / 系统对话框）已全英文**，英文 12 场景全量重录后以新基线为准（侧栏标签名为 fixture 内容数据中文属 6-H，非 UI 文案）。英文 05 的 6 条 tab hint 在 172px 侧栏下按既有 `truncate` 显示省略号（`title` 含全文），label（`Appearance` / `AI models` / `AI assistants` / `Semantic search` / `Storage` / `About`）完整不裁切。21 英文图里模型卡片名 `默认模型` 与 `Current:` 行的模型名来自主进程 `legacyModel()` 默认数据（非界面文案，归 6-H）；能力行 `up to {n} photo(s) at a time` 为通用写法（热修）。6-E：18 / 23 / 24 / 25 英文基线人工复核通过（23 模型说明 / 取舍标签 / 人像段全英文；24 滚到底无运行期路径；25 无更新入口）；18 英文基线为本机环境变体（18 两个执行环境变体已知，以本机为准）；25 曾出现一端有「检查更新」按钮的环境差异，热修 `FRAMEPICK_UPDATE_URL=off` 后重录 25 中英与 18 英文（`6dc9a95`）；6-F：07-command-palette（分组 `Mode` / `Actions`、12 项标题、占位符、底栏）、26-help-dialog（`User guide` / `Get started in three minutes` / `Keyboard shortcuts` 19 行 `Ctrl` 模板 / 说明段 / `Open the full guide in your browser ↗` / `Close`，无横向滚动）、05 / 18–25 背景顶栏（`Framepick` / `File` / `Settings` / `Help`）+ 模式切换（`Library` / `Cull` / `Deliver`）+ 英文侧栏 / 工具栏、01 / 08 顶栏英文，人工复核通过；6-G1：06 / 10（交付模式空态：`Projects | Pick lists` / `No projects yet` / `Ungrouped 24` / `Browse library`；两张同画面，与中文基线 06 / 10 同源）、14（项目详情：进度四步 `Originals 6 · Retouched 4 · Selected 3 · Delivered 0` / 四 chips `Originals` `Retouched` `To retouch` `Delivered` / 来源徽标 `Explicit` `Basename` `EXIF` `Manual` `Unpaired` / `1 retouched photo(s) to pair` / `Backfill retouched` `Bundle delivery` `Mark delivered` `Edit` `Delete`）、15（`Pair retouched photos` / `To pair 1 / 6` / `To pair` `Paired` / `Candidate originals` / `Click an original to pair` / `2 retouched photo(s) already`（两行折行）/ `Match clue` / `Same name as 2 originals` / `Skip`）、17（`Bundle delivery` / `Delivery scope` / `Client picks · 2` / `All retouched · 3` / `JPEG · Original size · Quality 90 · No watermark · Strip EXIF/GPS` / 说明与清单段 / `Mark the project as delivered after bundling` / `Cancel` / `Choose folder and bundle`）、20（`The last session exited unexpectedly` / `Error summary` / `Export diagnostics…` / `Open log folder` / `Got it` + 英文欢迎页背景）人工复核无残留中文 UI（fixture 数据 `冬日街拍` / `林小满` / `DSC001_成片.jpg` / `客户-003.jpg` 等保持中文属预期）、无溢出 / 裁切 / 重叠；6-G2：09（`Cull` / `Cull suggestions will appear here after you import photos and start analysis` / `Start analysis` / `Back to library`）、11（`Out of 24:` / `Similar: 1 group(s) · Suggested keeps: 2 · Likely blurry: 1 · Burst: 1 group(s)` / `Experimental: likely blurry` / `Open cull` / `Re-analyze`；背景侧栏标签名为 fixture 内容数据中文属 6-H）、12（`Similar group comparison` / `4 photo(s) in all` / `Back to single view` / `Suggested keep` / `Unrated` / `Pick this` / `Adopt suggestion` / `←/→ highlight · Enter adopt · Space / Esc back to single view`）人工复核通过（无残留中文 UI（fixture 数据除外）、无溢出 / 裁切 / 重叠）；6-G3：13（`Create pickbook PDF` / `2 photo(s) selected` / `Export format` / `Pickbook language` / `Title (shown when the client opens it)` / `Watermark (baked into pixels; cannot be removed)` / `Watermark style` / `Bottom right · 85%` / `Do not close the window while exporting` / `Cancel` / `Create pickbook PDF`；背景 `DetailPanel` / 标签名等未迁 6-G4、fixture 数据中文属预期）、16（`Client delivery` / `Pick lists` / `Back to library` / `1 pick list(s)` / `Pick from library` / `Draft` `Sent` `Done` / 流程线 `These photos` `Client page` `Sent` `Reply` `Export finals` / `Paste reply` / `Import pickbook reply` / `Which pick list` / `Parse` / `✓ Keep: 3` `Retouch: 1` `Reject: 1` / `Also linked to original and retouched: 3 extra` / `Fix queue: 1 original(s) (retouch 1 · retouched keep mapped back 0)` / `Cancel` / `Confirm import`；textarea 输入文本为中文数据属预期）人工复核通过（无残留中文 UI（fixture 数据除外）、无溢出 / 裁切 / 重叠）。
- 实测：6-C 时 `baseline-en/` 3 场景（01 / 05 / 08）；6-D 扩到 6 场景；6-E 扩到 10 场景；**6-F 扩到 12 场景**：`01-welcome.png`（36,908 B）/ `05-settings.png`（289,319 B）/ `07-command-palette.png`（272,083 B，新）/ `08-onboarding-steps.png`（48,275 B）/ `18-about-metrics.png`（298,906 B）/ `19-agent-write-confirm.png`（214,455 B）/ `21-settings-llm.png`（299,702 B）/ `22-settings-agent.png`（309,543 B）/ `23-settings-semantic.png`（294,347 B）/ `24-settings-storage.png`（289,553 B）/ `25-settings-about.png`（293,500 B）/ `26-help-dialog.png`（297,304 B，新）/ `manifest.json`（12 场景，`locale: "en-US"`，6,303 B）；`check:screenshots:en` **12 场景 0 差异**（全 0）；`check:screenshots` 中文 **26 场景 0 差异**（6-F 新增 `26-help-dialog.png` 287,626 B，旧 25 张 PNG（含 07）0 diff；`manifest.json` 26 条 11,680 B，07 `state` 文本更新；`13` 443 px / 0.0325% 既有日期）；**6-G1 扩到 18 场景**：原 12 场景重录（`01` 36,908 / `05` 289,479 / `07` 272,123 / `08` 48,275 / `18` 299,158 / `19` 214,525 / `21` 299,808 / `22` 309,753 / `23` 294,572 / `24` 289,768 / `25` 293,663 / `26` 297,208 B）+ 新增 `06-pick-delivery.png`（36,199 B）/ `10-deliver-empty.png`（36,199 B）/ `14-project-detail.png`（111,618 B）/ `15-pairing.png`（74,209 B）/ `17-delivery-bundle.png`（118,286 B）/ `20-crash-recovery.png`（56,919 B）+ `manifest.json`（18 场景，`locale: "en-US"`，9,078 B）；`check:screenshots:en` **18 场景 0 差异**（全 0，本机复跑）；`check:screenshots` 中文 **26 场景 0 差异**（`tests/visual/baseline/` 0 改动、不重录；`13` 531 px / 0.0390% 既有日期）；**6-G2 扩到 21 场景**：只单场景补 3 张（旧 18 张 0 diff，未重录）——`09-cull-placeholder.png`（25,359 B）/ `11-cull-report.png`（440,659 B）/ `12-cull-compare.png`（120,935 B）+ `manifest.json`（21 场景，`locale: "en-US"`，9,895 B）；`check:screenshots:en` **21 场景 0 差异**（全 0，本机复跑）；`check:screenshots` 中文 **26 场景 0 差异**（`tests/visual/baseline/` 0 改动、不重录；`13` 547 px / 0.0402% 既有日期）；**6-G3 扩到 23 场景**：只单场景补 2 张（旧 21 张 0 diff，未重录）——`13-pick-export-pdf.png`（248,461 B）/ `16-reply-preview.png`（152,397 B）+ `manifest.json`（23 场景，`locale: "en-US"`，10,844 B）；`check:screenshots:en` **23 场景 0 差异**（旧 21 张 0 diff；`13` 154 px / 0.0113% 为背景 DetailPanel 文件时间 fixture 差异）；`check:screenshots` 中文 **26 场景 0 差异**（`tests/visual/baseline/` 0 改动、不重录；`13` 407 px / 0.0299% 既有日期；`16` 73 px / 0.0054% 为文案节点合并的亚像素差，肉眼一致）。

---

## ② 硬约束

1. **分批迁移、中文一字不改**：6-A 只加地基（语言段是首个走字典的界面）；6-B 迁移欢迎页 + 自愈入口按钮 + 首启三步 + 首启二选一 + `formatRelative`；6-C 迁移设置壳 + 外观页 + 皮肤 / 清晰度数据表文案（+ `copy.ts` 的 `APPEARANCE_*` 组）——zh 字典值 = 迁移前源码字面量 / `copy.ts` 常量（中文 20 场景 0 差异是硬证据），迁移只换「文案来源」、不改 DOM 结构 / 类名 / 布局 / 状态机语义；6-D 迁移大模型页 + AI 助手接入页 + `llmHint` / `agentConnection`（+ `copy.ts` 的 LLM / AGENT 两组）；6-E 迁移语义搜图 / 存储位置 / 关于三页 + `metricsView` 双语 + `THUMB_CACHE_LIMIT_OPTIONS` 改 `labelKey` + 删除 `copy.ts`（`AGENT_ERROR_CODES` 迁 `agentConnection.ts`）+ 字典分片；6-F 迁移外壳 chrome（`shared/menu.ts` `labelKey`、`main/{platform,index,ipc}.ts` 原生菜单 / 系统对话框 / 窗口标题、TitleBar / ModeTabs / HelpDialog / palette / CommandPalette / LibrarySwitcher / Sidebar / Toolbar / AppDialogHost / Logo / ContextMenu / UpdatePill / `ui/{Field,Modal,Select}` 默认文案 / `lib/{errorHint,i18n}.ts`，并删除 `features/update/copy.ts`）；6-G1 迁移主链路第一批 5 个 feature 文案（`features/{projects,delivery,pickbook,reliability,agent}` 的 `copy.ts` 删除 + 组件 / hooks / view 改 `t()` / `translate(locale, …)`、`DeliverMode` 仅 6 处引用、`PickExportDialog` 仅 6 处引用 + 合并 import 394 → 391）+ 英文基线 18 场景；6-G2 迁移挑片台 6 文件 + 导入 4 文件（`cullView` 删 `CULL_EMPTY_TEXT` + 4 函数 `locale` 默认参数、`CullWorkspace` 的 `FLAG_ACTIONS` 改 `labelKey`、`useCull` / `useImport` 改 `useI18n()`、`useCullKeys` 用 `translate(getLocale(), …)`）+ 英文基线 21 场景（+09 / 11 / 12，旧 18 张不重录）；6-G3 迁移选片交付 / 回传导入 / 两导出弹窗 / 草稿照片 / `DeliverMode` 自身（6 文件 216 行、220 key / 2 对 `flow-pick`・`flow-export` 分片、`STATE_LABEL_KEY` / `POSITION_LABEL_KEY` / `EDGES` 改 `labelKey`、英文基线 23 场景 +13 / 16）；后续 6-G4（工作台 / 检查器 / 设备 / 其余弹窗）/ 6-H（内容数据）迁移对应范围并下调基线。
2. **零新依赖 / 零网络**：不引 i18next 等；只用原生 `Intl`；`package-lock.json` 不改；不改 `build-mac.yml`。
3. **不改数据与身份**：`CURRENT_SCHEMA` 保持 12；不加 DB 迁移；`config.json` 只增 `language` 字段；`productName` / appId / `lunaris:*` 键不变。
4. **新 tsx 无裸中文**：新增 / 修改的 ts、tsx 不得含裸中文字面量（测试名用英文，断言走 `translate('zh-CN', key)` 或字典值）；字典是中文唯一来源；`check:i18n` 在 CI 拦截新增。
5. **key 写全、不拼接**；占位符 zh / en 同集合；en 不含中文（白名单 `settings.language.zh.label` 除外）；复数对 `_one` / `_other` 在调用处以字面量 key 选择（三元 / 返回字面量 `switch`）。
6. **行数**：字典入口 `zh-CN.ts` 10 / `en-US.ts` 18（≤14 / ≤24）；分片 `zh/common.ts` 127 / `zh/settings-ai.ts` 218 / `zh/settings-data.ts` 257 / `en/common.ts` 131 / `en/settings-ai.ts` 218 / `en/settings-data.ts` 257（均 ≤350）/ `index.ts` 42（≤130）/ `intl.ts` 29（≤60）/ `main/language.ts` 23（≤50）/ `lib/i18n.ts` 42（≤95）/ `hooks/useI18n.ts` 15（≤45）/ `LanguageSection.tsx` 94（≤150）/ `main.tsx` 14（≤15）/ `theme-boot.js` 26（≤32）/ `settingsTransfer.ts` 111 / `Welcome.tsx` **435（快照，只降不涨）** / `SelfHealEntry.tsx` 50 / `OnboardingSteps.tsx` 70 / `onboardingState.ts` 46 / `FirstRunDialog.tsx` 67 / `lib/format.ts` 82 / 6-C：`SettingsDialog.tsx` 183（≤185）/ `settings/shared.tsx` 105（≤112）/ `settings/AppearancePanel.tsx` 221（≤250）/ `shared/skins.ts` 54（≤56）/ 6-D：`llmText.ts` 16（≤30）/ `LlmPanel.tsx` 64（≤75）/ `LlmModelsSection.tsx` 171（≤185）/ `LlmModelForm.tsx` 228（≤245）/ `LlmCapabilitiesSection.tsx` 100（≤115）/ `LlmAdvancedSection.tsx` 121（≤140）/ `LlmUsageSummary.tsx` 66（≤78）/ `LlmCacheSummary.tsx` 46（≤55）/ `AgentPanel.tsx` 231（≤255）/ `AgentAuditSection.tsx` 89（≤105）/ `agentConnection.ts` 80（≤90）/ `useLlmSettings.ts` 183（≤210）/ `useLlmUsage.ts` 64（≤70）/ `useAgentAccess.ts` 124（≤140）/ `lib/llmHint.ts` 23（≤32）/ 6-E：`settings/copy.ts` **已删除** / `semanticText.ts` 18（≤40）/ `SemanticPanel.tsx` 220（≤240）/ `SemanticCategoriesSection.tsx` 147（≤170）/ `SemanticScopeSection.tsx` 102（≤120）/ `useSemanticModels.ts` 146（≤170）/ `useSemanticCategories.ts` 108（≤125）/ `StoragePanel.tsx` 266（≤295）/ `StorageDataSection.tsx` 79（≤95）/ `useStorageSettings.ts` 138（≤155）/ `useXmpSettings.ts` 109（≤145）/ `useConfigTransfer.ts` 71（≤90）/ `AboutPanel.tsx` 296（≤335）/ `metricsView.ts` 79（≤80）/ `useAboutSettings.ts` 153（≤165）/ `thumbs.ts` 83（≤88）/ `metricsView.test.ts` 154（≤155）/ `settingsCopy.test.ts` 72（≤85）/ `thumbs.test.ts` 98（≤100）/ `semanticText.test.ts` 39（≤40）/ `check-screenshots.mjs` 1812（≤1860）/ 6-F：新分片 `zh|en/shell.ts` 156（≤170）/ `sidebar.ts` 114（≤125）/ `toolbar.ts` 123（≤135）/ `dialogs.ts` 52（≤60）/ `shared/menu.ts` 58（≤62）/ `main/platform.ts` 65（≤100）/ `main/index.ts` 331（≤336）/ `main/ipc.ts` **1598（≤1599，快照只降不涨）** / `TitleBar.tsx` 118（≤124）/ `ModeTabs.tsx` 67（≤76）/ `HelpDialog.tsx` 118（≤170）/ `LibrarySwitcher.tsx` 273（≤300）/ `Sidebar.tsx` **1428（≤1449，快照只降不涨）** / `Toolbar.tsx` **921（≤922，快照只降不涨）** / `AppDialogHost.tsx` 110（≤112）/ `Logo.tsx` 98（≤100）/ `ContextMenu.tsx` 241（≤243）/ `UpdatePill.tsx` 65（≤68）/ `lib/errorHint.ts` 50（≤56）/ `ui/Field.tsx` 127（≤128）/ `ui/Modal.tsx` 59（≤60）/ `ui/Select.tsx` 167（≤168）/ `paletteItems.ts` 169（≤182）/ `CommandPalette.tsx` 179（≤190）/ `paletteItems.test.ts` 150（≤150）/ `errorHint.test.ts` 90（≤95）/ `main/platform.test.ts` 66（≤70）/ `shared/menu.test.ts` 44（≤45）；快照 `settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431（`--snapshot` 不上升；6-F 后 ipc.ts 1598 / Sidebar 1428 / Toolbar 921 低于快照未上调）；6-G1：新分片 `zh|en/flow-projects.ts` 161（≤170）/ `flow-delivery.ts` 55（≤65）/ `flow-pickbook.ts` 39（≤50）/ `flow-crash.ts` 15（≤25）/ `flow-agent.ts` 11（≤20）/ `zh-CN.ts` 15（≤15）/ `en-US.ts` 28（≤28）/ `projectView.ts` 182（≤185）/ `NewProjectDialog` 334（≤345）/ `ProjectList` 132（≤140）/ `ProjectDetail` 316（≤330）/ `ProjectDialogs` 162（≤170）/ `ProjectHeaderActions` 70（≤76）/ `ProjectPhotoGrid` 112（≤120）/ `PairingPage` 231（≤245）/ `PairingCandidates` 122（≤128）/ `PairingPairedList` 166（≤175）/ `RetouchedBackfillDialog` 169（≤180）/ `usePairing` 207（≤215）/ `useProjects` 178（≤184）/ `DeliverMode` 202（≤210）/ `delivery/view` 82（≤95）/ `BundleResultPanel` 61（≤66）/ `FinalsResultPanel` 66（≤71）/ `ProjectDeliverDialog` 261（≤276）/ `pickbook/view` 68（≤72）/ `ExportFormatPicker` 95（≤102）/ `ExportResultPanel` 54（≤60）/ `ExportRunPanel` 58（≤65）/ `CrashGuide` 95（≤100）/ `AgentConfirmHost` 54（≤56）/ **`PickExportDialog` 391（≤394，快照只降不涨）** / `projectView.test` 205（≤205）/ `delivery/view.test` 143（≤150）/ `pickbook/view.test` 87（≤92）/ `check-screenshots.mjs` 1818（≤1840）；6-G2：`zh|en/flow-cull.ts` 59（≤70）/ `flow-import.ts` 71（≤85）/ `zh-CN.ts` 17（≤17）/ `en-US.ts` 32（≤32）/ `cullView.ts` 84（≤85）/ `cullView.test.ts` 114（≤120）/ `CullWorkspace.tsx` 341（≤365）/ `CullCompare.tsx` 144（≤160）/ `CullReportCard.tsx` 65（≤72）/ `useCull.ts` 239（≤262）/ `useCullKeys.ts` 90（≤92）/ `useImport.ts` 228（≤262）/ `ImportDialog.tsx` 138（≤150）/ `ImportStatusCard.tsx` 166（≤200）/ `ResumeImportCard.tsx` 50（≤60）/ `check-screenshots.mjs` 1821（≤1835）；6-G3：新分片 `zh|en/flow-pick.ts` 135（≤140）/ `flow-export.ts` 91（≤95）/ `zh-CN.ts` 19（≤19）/ `en-US.ts` 36（≤36）/ **`PickDelivery.tsx` 588（≤600，快照只降不涨）** / `PickImportDialog.tsx` 231（≤245）/ **`PickExportDialog.tsx` 390（≤394，快照只降不涨）** / **`FinalsExportDialog.tsx` 437（≤440，快照只降不涨）** / **`DraftPhotoPicker.tsx` 359（≤360，快照只降不涨）** / `DeliverMode.tsx` 209（≤225）/ `check-screenshots.mjs` 1823（≤1830）。
7. **不改**：`App.tsx`（2431）/ `SettingsDialog` 的 props 签名 / `SettingsTab` / `selfheal/RebuildSection.tsx` / `delivery/manifest.ts` / 其它 `copy.ts` / `README*.md` / `CURRENT_SCHEMA` / `package-lock.json` / `build.yml` / `build-mac.yml`；6-E 起：已迁三页与 hooks（`Semantic*` × 3 / `Storage*` × 2 / `AboutPanel` / `useSemanticModels` / `useSemanticCategories` / `useStorageSettings` / `useXmpSettings` / `useConfigTransfer` / `useAboutSettings` / `metricsView.ts` / `semanticText.ts`）/ `shared/thumbs.ts` 的 `labelKey` / `agentConnection.ts`（含 `AGENT_ERROR_CODES`）/ `settings/copy.ts` 已删除 / 字典入口与 `zh|en` 分片 / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `architecture-baseline.json` / `tsconfig.json`（仅 +`allowImportingTsExtensions`）/ `App.tsx` / `AdviceDialog` / `StudyTab` / `SmartFilterDialog`（`llmHint` 调用点）/ `shared/llm.ts`（`LLM_MODEL_PRESETS` 预设数据 / 品牌名归 6-H）/ `components/ui/*` / `src/main/**` / `lib/format.ts` 的 `formatBytes` / `formatDate` / `COLOR_OPTIONS` 均不动；6-F 起：外壳已迁（`errorHint.ts` / `lib/i18n.ts` / `main/platform.ts` / `main/index.ts` / `main/ipc.ts` / `shared/menu.ts` / `TitleBar` / `ModeTabs` / `HelpDialog` / `Sidebar` / `Toolbar` / `LibrarySwitcher` / `AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill` + 删除 `features/update/copy.ts` / `features/palette/{paletteItems,CommandPalette,paletteItems.test}` / `ui/{Field,Modal,Select}.tsx` / `main/platform.test.ts` / `shared/menu.test.ts`），6-G / 6-H 范围（`App.tsx` / `GearSearch` / `EquipmentDialog` / `DeliverMode` / `DetailPanel` / `useShortcuts` / 业务 copy 与弹窗 / `main/` 其余文件 / `preload/index.ts`）均不动；`components/ui/*` 其余 / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `architecture-baseline.json` / `package.json` / `tsconfig.json` 0 diff；6-G1 起：主链路第一批已迁（`features/projects/*`（含 `projectView.ts`、`usePairing` / `useProjects`、10 组件、`copy.ts` 已删除）/ `features/delivery/*`（`view.ts` + 3 组件、`copy.ts` 已删除）/ `features/pickbook/*`（`view.ts` + 3 组件、`copy.ts` 已删除）/ `features/reliability/{CrashGuide.tsx,copy.ts(删)}` / `features/agent/{AgentConfirmHost.tsx,copy.ts(删)}` / `features/shell/DeliverMode.tsx`（仅 6 处）/ `components/PickExportDialog.tsx`（仅 6 处 + import 合并）），6-G2 / 6-G3 / 6-H 范围（`features/cull/*` / `hooks/useImport` / `ImportDialog` / `ImportStatusCard` / `ResumeImportCard` / `DraftPhotoPicker` / `PickDelivery` / `PickImportDialog` / `FinalsExportDialog` / `PickExportDialog` 自身 28 行 / `DeliverMode` 自身 7 行 / `App.tsx` / `Portrait*` / `Lightbox` / `Gallery` / `DetailPanel` / `inspector/*` / `EquipmentDialog` / `GearSearch` / 其余业务弹窗 / `useShortcuts` / `lib/{format,aiQuota,aiCost,aiScope,urlImport,errorHint}` / `dev/KitGallery` / `settings/useLlmSettings` / `main/**` / `shared/*` 其余 / `preload`）均不动；6-G2 起：挑片台与导入已迁（`features/cull/{cullView.ts,cullView.test.ts,CullWorkspace.tsx,CullCompare.tsx,CullReportCard.tsx,useCull.ts,useCullKeys.ts}` / `hooks/useImport.ts` / `components/{ImportDialog.tsx,ImportStatusCard.tsx,ResumeImportCard.tsx}`），`CullFilmstrip.tsx` / `cullPrefs.ts` / `App.tsx` 仍 0 diff；上句中 6-G2 未迁清单里的 `features/cull/*` / `hooks/useImport` / 导入三组件自本次起不再适用，未迁顺延为 6-G3 / 6-G4 / 6-H 范围（`PickDelivery` / `PickImportDialog` / `PickExportDialog` 自身 / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode` 自身 / `App.tsx` / `Portrait*` / `Lightbox` / `Gallery` / `DetailPanel` / `inspector/*` / `EquipmentDialog` / `GearSearch` / 其余弹窗 / `useShortcuts` / `lib/*` / `dev/KitGallery` / `settings/useLlmSettings` / `main/**` / `shared/*` 其余 / `preload`）；6-G3 起：选片交付 / 导出 / 草稿照片已迁（`components/{PickDelivery,PickImportDialog,PickExportDialog,FinalsExportDialog,DraftPhotoPicker}.tsx` / `features/shell/DeliverMode.tsx`），上句 6-G3 未迁清单里的 `PickDelivery` / `PickImportDialog` / `PickExportDialog` 自身 / `FinalsExportDialog` / `DraftPhotoPicker` / `DeliverMode` 自身自本次起不再适用，未迁顺延为 6-G4 / 6-H 范围（`App.tsx` / `Portrait*` / `Lightbox` / `Gallery` / `DetailPanel` / `inspector/*` / `EquipmentDialog` / `GearSearch` / 其余弹窗 / `useShortcuts` / `lib/*` / `dev/KitGallery` / `settings/useLlmSettings` / `main/**` / `shared/pick.ts` 与 `shared/*` 其余 / `preload`）；`App.tsx` / `shared/pick.ts` / `features/pickbook/*` / `features/projects/*` / `features/delivery/*` / `features/cull/*` / `hooks/useImport.ts` / `Import*` / `ResumeImportCard` 0 diff；`shared/pick.ts` 的 `PICK_WATERMARK_POSITIONS[].label` 仍中文且 UI 已不读（留 6-H 清理）；`main/pickReply.ts` 的 `SECTION_RE` 只认中文分段标签（英文选片册 howto 的 `Keep: / Retouch: / Reject:` 回传暂无法解析，留 6-H 复核）。
8. **守卫纪律**：`check:i18n` 规则不得放宽或绕过（不靠改白名单 / 改指标 / 删基线条目放行；宽限需在 change 中说明）；`--update` 只能下调；`i18n-baseline.json` 的 diff 只应下降。
9. **不越界迁移 + 英文基线范围**：每批只迁该 change 声明的范围；英文基线只生成已迁移场景（`en: true`）的英文图（6-B：01 / 08；6-C：01 / 05 / 08；6-D：01 / 05 / 08 / 19 / 21 / 22；6-E：01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25；6-F：01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26；6-G1：01 / 05 / 06 / 07 / 08 / 10 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26，18 场景；6-G2：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 14 / 15 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26，21 场景；6-G3：01 / 05 / 06 / 07 / 08 / 09 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26，23 场景），不预生成未迁移场景；中文基线 6-C 起 20 → 6-D **22 场景** → 6-E **25 场景** → 6-F **26 场景**（新增 26-help-dialog），旧 PNG 0 diff。
10. **设置域迁移约定（6-C 起）**：`copy.ts` 按组分批迁出（迁一组删一组导出；组内未迁的保留逐字不动；带参函数模板改为 `t('key', { a, b })` 或字面量 key 映射表）；共享数据表展示文案用 `…Key: MessageKey` 字段（`skins.ts` / `thumbs.ts`）而不是文本；设置页跨语言稳定钩子：`data-settings-tab={id}`（6 个 tab）、`#settings-close`（关闭按钮）、`#settings-title`（既有）——后续设置页脚本 / 截图不得按中文文本定位 tab。
11. **6-D 约定**：能力标题 / 短描述渲染层用 `llmText.ts` 映射（不改主进程 `title`）；`llmHint` / `deriveAgentConnection` / `explainAgentError` 用 `locale: Locale = getLocale()` 默认参数（4 个调用点与既有测试 0 diff），错误码统一走 `agentErrorKey`；`copy.ts` 按组删导出并保留非文案的 `AGENT_ERROR_CODES`；`shared/llm.ts` 预设（数据 / 品牌名）与 `useLlmSettings` 的 `'自定义'` vendor 兜底保留到 6-H；主进程 `legacyModel()` 的默认模型名 `默认模型` 属数据层中文（英文 21 残留），留 6-H 与预设一并处理；`settingsCopy.test.ts` 改写后中文行只降不涨（45 → 34）。
12. **6-E 约定**：字典按领域分片（入口 `zh-CN.ts` / `en-US.ts` 只 import 同目录 `.ts` 分片；分片纯数据无 import、各 ≤350；新 key 继续加新分片并在入口展开；`allowImportingTsExtensions` 只为 `.ts` 后缀导入；R3 350 上限不放宽、快照不新增字典条目）；主进程中文数据按 id 经渲染层映射表取字典（`llmText.ts` / `semanticText.ts`，不改主进程）；纯函数模块用 `locale: Locale = getLocale()` 默认参数保持旧调用 0 diff（`metricsLines`）；共享数据表展示文案改 `labelKey`（`THUMB_CACHE_LIMIT_OPTIONS`）；`copy.ts` 已删除，非文案常量（`AGENT_ERROR_CODES`）迁 `agentConnection.ts`；截图脚本 `tpl` 助手 + `childEnv` 固定 `FRAMEPICK_UPDATE_URL=off`（关于页无更新入口，25 不随环境变化）；`25-settings-about` 显示 `版本 0.10.1`（bump 后需单场景重录）；`23-settings-semantic` 依赖仓库开发模型目录 `models/chinese-clip`（`model_quantized.onnx` 190,842,404 B / `vocab.txt` 109,540 B，`.gitignore` 忽略）录制前须核对。
13. **6-F 约定**：外壳 chrome 迁移只换文案来源（`t()` / `translate(locale, …)`），不改 DOM 结构 / 类名 / 交互；`shared/menu.ts` 改 `labelKey`，`installAppMenu(locale: Locale)` 按 locale 翻译 3 分区 + 10 项 + mac 隐藏编辑菜单 7 项并在 `settings:language:save` 保存后立即重装 + `setTitle`，`document.title` 随 `setLocale` 更新；主进程界面文案统一走 `main/ipc.ts` 的 `tr(key, params?)` 助手（`dialog.*` 49 key），日志 / 内容数据目录名 / `'未知渲染异常'` / `'JSON'` / `'ZIP'` 不迁；`errorHint` 用 `hintKey` + `friendlyError/explainError(locale = getLocale())` 默认参数（调用点 0 diff，关键词匹配词保留中文）；`paletteItems` 的 `locale?: Locale` 默认 `getLocale()`、`PALETTE_GROUP_LABEL_KEY`、`keywordsOf` 以英文逗号 `,` 分隔（保留 `auto backup` 多词别名）；`features/update/copy.ts` 删除；截图脚本外壳选择器一律 `DICT[...]` / `tpl(...)` / `data-search-input` / `nav button[data-mode]`；`26-help-dialog` 在 07 后执行（空查询下非空输入会追加照片搜索项，等待条件为「首项为该动作」而非「唯一项」）；快照 29 条不上调（`ipc.ts` 1598 / `Sidebar` 1428 / `Toolbar` 921 低于上限未 `--snapshot` 下调）。
14. **6-G1 约定**：主链路第一批只迁 5 个 feature 的文案模块（`copy.ts` 清零删除 + 组件 / hooks 改 `useI18n()` 的 `t()`、带文案 view 函数传 `locale`）；3 个 view 模块加 `locale: Locale = getLocale()` 默认参数保持旧调用 0 diff，`confidenceText` 不进字典（`%` 计算留 view），动态下标访问改字面量 `Record<…, MessageKey>`（`STEP_LABEL_KEY` / `CHIP_LABEL_KEY` / `CHIP_EMPTY_KEY` / `SOURCE_BADGE_KEY` / `MODE_LABEL_KEY` / `ACTION_LABEL_KEY`）；`flow.delivery.renamedSuffix` / `skippedSuffix` 与 `flow.pickbook.noticeFailed` 的 en 值前导空格口径保留；`PickExportDialog` 仅换 6 处引用（自身 28 行留 6-G2，394 → 391 只降不涨），`DeliverMode` 仅换 6 处（自身 7 行 notify 留 6-G2）；截图脚本依赖这 5 个模块中文的选择器 / 断言一律 `DICT[...]` / `tpl(...)`，fixture 内容数据（项目名 / 客户名 / 文件名 / 错误摘要）不本地化；英文基线只新增已迁移场景（6-G1：06 / 10 / 14 / 15 / 17 / 20，共 18 场景），`13` / `16` 仍中文（顺延 6-G3）。
15. **6-G2 约定**：挑片台 / 导入迁移只换文案来源（`t()` / `translate(locale, …)`），不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；`cullView.ts` 删 `CULL_EMPTY_TEXT`（→ `flow.cull.emptyText`）并给 4 个带文案函数加 `locale: Locale = getLocale()` 末参，纯逻辑 4 函数不变；`CullWorkspace` 的 `FLAG_ACTIONS` 改 `labelKey: MessageKey` 字面量映射 + `flagActionTitle` `{label}（{hint}）`；`useCull` / `useImport` 内 `useI18n()` 且相关 `useCallback` 依赖补 `t`；`useCullKeys` 用 `translate(getLocale(), 'flow.cull.notInGroup')`（`useEffect(..., [])` 闭包结构不变）；`flow.cull.progress.analyzingCount` 与 `flow.import.notify.syncDone` 的拼接口径（`{done}/{total}` / `{parts}{roots}`）、`flow.import.summary.switchedFolder` 前导空格不得改；英文基线只新增 3 个挑片台场景（09 / 11 / 12），单场景 `--update --locale en --scene <id>` 生成、旧 18 张 0 diff；6-G1 硬约束 14 里「`PickExportDialog` / `DeliverMode` 自身 / `13` / `16` 留 6-G2」顺延为 6-G3。
16. **6-G3 约定**：选片交付 / 回传导入 / 导出 / 草稿照片迁移只换文案来源（`t()` / `translate(locale, …)`），不改 DOM 结构 / 类名 / 交互 / `data-*` / aria 位置；`PickDelivery` 的 `STATE_LABEL` 改 `STATE_LABEL_KEY: Record<SessionState, MessageKey>`、`daysAgo(timestamp, locale: Locale = getLocale())` / `listTimestamp(session, locale: Locale = getLocale())` 默认参数（调用点传 `locale`）；`PickImportDialog` 删除 `SAMPLE` 常量改 `flow.pickimport.sample` 单行 `\n` 模板；两导出弹窗用 `POSITION_LABEL_KEY` 5 字面量映射（`flow.pickexport.pos*` / `flow.finals.pos*`）替代读取 `PICK_WATERMARK_POSITIONS[].label`（`shared/pick.ts` 不动，留 6-H）；`FinalsExportDialog` 的 `EDGES` / naming / collision / mode（copy）改 `labelKey: MessageKey`（JPEG / PNG / WebP 保留 `label` 字面量）；`DeliverMode` 的 `applied` 由 4 条前导 ` · ` 条件片段 `.join('')` 拼接、`exportFailed` en 以 1 个空格开头；7 处特殊口径（`flow.pick.emptyBody` 中间 1 个 ASCII 空格、`flow.pick.meta.replyNone`、`flow.pickimport.fixQueueNote` 空格、`flow.pick.clientNoteLabel` en 尾随空格、`flow.finals.footer*` 前导空格、前导 ` · ` 值、`sample` 单行 `\n`）不得 trim / 改写；快照 4 文件不上调（`PickDelivery` 600 / `PickExportDialog` 394 / `FinalsExportDialog` 440 / `DraftPhotoPicker` 360，靠压缩 import / 注释抵消）；英文基线只新增 13 / 16（单场景补 2 张，旧 21 张 0 diff；中文 `16` 73 px 系文案节点合并亚像素差）。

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
- [x] 字典第二批 433 key（总 1026，`zh-CN` 入口 10 + 分片 127/218/257/156/114/123/52；`en-US` 18 + 同 7 片）：脚本核对 433/433 与 §3.1 表 A–D 逐字一致（zh / en 0 差异）、旧 593 key 0 改动；en 无 CJK / 撇号 / 中文标点；占位符同集合；`shell.help.notes` zh 的 `移动焦点。 人像工作台` 单空格与反引号、`shell.palette.kw.*` 逗号分隔、`shell.help.sc.*.key` 的 `{mod}` 落位；`i18n.test.ts` 1026 通过（2027-01-02 批次 6-F）。
- [x] 外壳迁移审阅：`shared/menu.ts` 58（`labelKey` 13 处）/ `main/platform.ts` 65（`installAppMenu(locale)` + `editMenu` 7 处）/ `main/index.ts` 331（title + locale 传参）/ `main/ipc.ts` 1598（`tr` 助手、`imageFilters()`、50 行 52 处 `tr('dialog.*')`、单行重装 + `setTitle`；不迁 4 条 log / `粘贴图片` / `截图-…` / `网页图片` / `'未知渲染异常'` / `'JSON'` / `'ZIP'`）；TitleBar 118 / ModeTabs 67 / HelpDialog 118（19 对快捷键 + 5 对 FAQ）/ paletteItems 169（`PALETTE_GROUP_LABEL_KEY`、`locale?`、`keywordsOf`）/ CommandPalette 179 / LibrarySwitcher 273 / Sidebar 1428（111 key、`photoNav`、`kind` + `deleteKind`、文件夹 title 1 行）/ Toolbar 921（120 key + `common.save`、`semanticTitle` 三分支）/ AppDialogHost 110 / Logo 98 / ContextMenu 241 / UpdatePill 65（`features/update/copy.ts` 已删除）/ `lib/errorHint.ts` 50 / `lib/i18n.ts` 42 / `ui/{Field,Modal,Select}.tsx` 127 / 59 / 167；DOM / 类名 / 交互不变（2027-01-02 批次 6-F）。
- [x] 测试：`i18n.test.ts` 1026；`paletteItems.test.ts` +2 英文用例（中文行 34 → 34）；`errorHint.test.ts` +1 英文用例（中文行 25 → 25）；`lib/i18n.test.ts` 补 `title` 断言（zh `拾帧` / en `Framepick`）；新增 `main/platform.test.ts` 2 用例（双语菜单 + darwin 隐藏编辑菜单）与 `shared/menu.test.ts` 2 用例（labelKey 双语解析 + id / accelerator / `EDIT_COMMANDS`）→ `npm test` **101 文件 / 733 用例**全过（2027-01-02 批次 6-F）。
- [x] 截图与基线：`SCENES` 新增 `26-help-dialog`（`en: true`）、`07-command-palette` 加 `en: true`（`EN_SCENE_IDS` **12** 个）；脚本 8 类外壳选择器本地化（`input[data-search-input]` / `tpl('shell.toolbar.selected', { count: 2 })` / `DICT['shell.toolbar.{exportPickTitle,clearSelection}']` / `DICT['shell.sidebar.{moreActions,more.settings,nav.delivery}']` / `nav button[data-mode]`）；流程 07 后插入 26（面板 combobox 原生 setter 填 `DICT['shell.palette.item.help']` → 首项文本匹配 → Enter → `#help-title` → 截 → Esc）；中文 26 场景（新增 `26-help-dialog.png` 287,626 B，旧 25 张 PNG（含 07）0 diff，`manifest.json` 26 条 11,680 B）`check:screenshots` 0 差异（`13` 443 px / 0.0325%）；英文 12 场景（01 36,908 B / 05 289,319 B / 07 272,083 B / 08 48,275 B / 18 298,906 B / 19 214,455 B / 21 299,702 B / 22 309,543 B / 23 294,347 B / 24 289,553 B / 25 293,500 B / 26 297,304 B + manifest 12 条 6,303 B）`check:screenshots:en` **12 场景 0 差异**并人工复核 07 / 26 / 05 / 25 / 01 英文完整无残留中文 UI / 无溢出（2027-01-02 批次 6-F）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **1026/1026**、I2 0、I3 **237 文件 / 3,784 行**未超，`--update` 只降 −17 文件 / −398 行）+ `--self-test` 通过；`check:architecture` ✓（**319** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词；提示 `ipc.ts` 1598 < 1599、`Sidebar` 1428 < 1449、`Toolbar` 921 < 922）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；`src/main/**` 仅 3 文件文案与菜单重装、`preload` / `App.tsx` / `SettingsDialog` / `shared/i18n/index.ts` / `intl.ts` / `check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `package*.json` / `tsconfig.json` 0 diff；计划外 `scripts/check-ui-guards.mjs` +5/−1（帮助快捷键守卫读 `HelpDialog.tsx + zh/shell.ts`，token 集合不变）；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-F）。
- [x] 字典第三批 266 key（总 1292，`zh-CN` 入口 15 + 分片 127/218/257/156/114/123/52/161/55/39/15/11；`en-US` 28 + 同 12 片）：脚本核对 266/266 与 §3.1 五表逐字一致（zh / en 0 差异）、旧 1026 key 0 改动；en 无 CJK / 撇号；占位符同集合；`statsLine` 四占位、`importProgress` `{current}` 条件尾段、`edgeLabel` 无 null 分支、`renamedSuffix` / `skippedSuffix` / `noticeFailed` 前导空格落位；10 个分片无 import、各 ≤170 非空；`i18n.test.ts` 1292 通过（2027-01-02 批次 6-G1）。
- [x] 5 个 `copy.ts` 已删除且 `PROJECTS_COPY` / `DELIVERY_COPY` / `PICKBOOK_UI_COPY` / `CRASH_GUIDE_COPY` / `AGENT_CONFIRM_COPY` 全仓 0 引用；3 个 view 模块 `locale` 默认参数 + 6 张字面量映射表；`confidenceText` 签名与 `%` 输出不变；25 个消费文件全部 `t()` / 传 `locale`（`NewProjectDialog` 334 / `ProjectList` 132 / `ProjectDetail` 316 / `ProjectDialogs` 162 / `ProjectHeaderActions` 70 / `ProjectPhotoGrid` 112 / `PairingPage` 231 / `PairingCandidates` 122 / `PairingPairedList` 166 / `RetouchedBackfillDialog` 169 / `usePairing` 207 / `useProjects` 178 / `projectView` 182 / `DeliverMode` 202 / `delivery/view` 82 + 3 组件 61 / 66 / 261 / `pickbook/view` 68 + 3 组件 95 / 54 / 58 / `CrashGuide` 95 / `AgentConfirmHost` 54 / **`PickExportDialog` 391（≤394）**）；`DeliverMode` 自身 7 行与 `PickExportDialog` 自身 28 行 0 diff；DOM / 类名 / 交互不变（2027-01-02 批次 6-G1）。
- [x] 测试：`i18n.test.ts` 1292；`projectView.test.ts` / `delivery/view.test.ts` / `pickbook/view.test.ts` 既有断言 0 改动 + 各 +1 英文用例（无新增中文行，中文行 62 / 31 / 21 持平）；`npm test` **101 文件 / 736 用例**全过（2027-01-02 批次 6-G1）。
- [x] 截图与基线：`SCENES` 6 个场景加 `en: true`（06 / 10 / 14 / 15 / 17 / 20，`EN_SCENE_IDS` **18** 个，`description` / `state` 0 改动）；脚本 15 处选择器 / 断言本地化；中文 `check:screenshots` **26 场景 0 差异**且 `tests/visual/baseline/` 0 改动（`13` 531 px / 0.0390% 既有日期）；英文 18 场景（原 12 场景重录 + `06` 36,199 B / `10` 36,199 B / `14` 111,618 B / `15` 74,209 B / `17` 118,286 B / `20` 56,919 B 新增 + `manifest.json` 18 条 9,078 B）`check:screenshots:en` **18 场景 0 差异**并人工复核新增 6 张无残留中文 UI / 无溢出 / 无裁切（2027-01-02 批次 6-G1）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **1292/1292**、I2 0、I3 **232 文件 / 3,523 行**未超，`--update` 只降 −5 文件 / −261 行）+ `--self-test` 通过；`check:architecture` ✓（**324** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词；提示 `PickExportDialog` 391 < 394、`ipc.ts` 1598 < 1599、`Sidebar` 1428 < 1449、`Toolbar` 921 < 922）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；`src/main/**` / `preload` / `shared/*` 其余 / 6-A–6-F 已迁文件 / `scripts/check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml` 0 diff；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-G1）。
- [x] 字典第四批 124 key（总 1416，`zh-CN` 入口 17 + 分片 127/218/257/156/114/123/52/161/55/39/15/11/59/71；`en-US` 32 + 同 14 片）：脚本核对 124/124 与 §3.1 两表逐字一致（zh / en 0 差异）、旧 1292 key 0 改动；en 无 CJK / 撇号；占位符同集合；`badge.similarGroup` / `burstGroup` 两条模板、`flagActionTitle`、`progress.analyzingCount`、`syncDone` `{parts}{roots}`、`switchedFolder` 前导空格落位；2 对分片无 import、各 ≤170 非空；`i18n.test.ts` 1416 通过（2027-01-02 批次 6-G2）。
- [x] 挑片台 / 导入迁移审阅：`cullView.ts` 84（`CULL_EMPTY_TEXT` 已删除且 0 引用；4 函数 `locale` 末参；纯逻辑 4 函数不变）/ `CullWorkspace.tsx` 341（`FLAG_ACTIONS` 改 `labelKey` + `flagActionTitle` + 22 处 `t()`）/ `CullCompare.tsx` 144 / `CullReportCard.tsx` 65 / `useCull.ts` 239（7 notify + 5 callback 依赖补 `t`）/ `useCullKeys.ts` 90（`translate(getLocale(), 'flow.cull.notInGroup')`）/ `useImport.ts` 228（18 notify key + `retryDone` / `retryDonePartial` 二选一 + `syncDone` `{parts}{roots}` + 4 callback 依赖补 `t`）/ `ImportDialog.tsx` 138 / `ImportStatusCard.tsx` 166（30 新 key + 复用 `flow.import.close`）/ `ResumeImportCard.tsx` 50；`App.tsx` / `CullFilmstrip.tsx` / `cullPrefs.ts` 0 diff；DOM / 类名 / 交互不变（2027-01-02 批次 6-G2）。
- [x] 测试：`i18n.test.ts` 1416；`cullView.test.ts` 既有 5 用例 0 改动 + 1 英文用例（8 组断言，无新增中文行，中文行 20 持平）→ `npm test` **101 文件 / 737 用例**全过（2027-01-02 批次 6-G2）。
- [x] 截图与基线：`SCENES` 3 个场景加 `en: true`（09 / 11 / 12，`EN_SCENE_IDS` **21** 个，`description` / `state` 0 改动）；脚本 3 处选择器本地化；中文 `check:screenshots` **26 场景 0 差异**且 `tests/visual/baseline/` 0 改动（`13` 547 px / 0.0402% 既有日期）；英文 21 场景（单场景补 `09` 25,359 B / `11` 440,659 B / `12` 120,935 B + `manifest.json` 21 条 9,895 B，旧 18 张 0 diff）`check:screenshots:en` **21 场景 0 差异**并人工复核新增 3 张无残留中文 UI / 无溢出 / 无裁切（2027-01-02 批次 6-G2）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **1416/1416**、I2 0、I3 **222 文件 / 3,394 行**未超，`--update` 只降 −10 文件 / −129 行）+ `--self-test` 通过；`check:architecture` ✓（**328** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词；提示仍为 `ipc.ts` 1598 < 1599、`PickExportDialog` 391 < 394、`Sidebar` 1428 < 1449、`Toolbar` 921 < 922）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；`App.tsx` / `CullFilmstrip` / `cullPrefs` / `src/main/**` / `preload` / `shared/*` 其余 / 6-A–6-G1 已迁文件 / `scripts/check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml` 0 diff；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-G2）。
- [x] 字典第五批 220 key（总 1636，`zh-CN` 入口 19 + 分片 127/218/257/156/114/123/52/161/55/39/15/11/59/71/135/91；`en-US` 36 + 同 16 片）：脚本核对 220/220 与 §3.1 六表逐字一致（zh / en 0 差异）、旧 1416 key 0 改动；en 无 CJK / 撇号 / 中文标点；占位符同集合（18 个）；`emptyBody` 中间 1 空格、`meta.replyNone`、`fixQueueNote` 空格、`clientNoteLabel` en 尾随空格、footer 前导空格、前导 ` · ` 值、`sample` 单行 `\n` 落位；2 对分片无 import、各 ≤170 非空；`i18n.test.ts` 1636 通过（2027-01-02 批次 6-G3）。
- [x] 选片交付 / 导出 / 草稿照片迁移审阅：`PickDelivery.tsx` 588（`STATE_LABEL_KEY`、`daysAgo` / `listTimestamp` 默认 locale 参数、74 key；lucide import 12→1）/ `PickImportDialog.tsx` 231（删 `SAMPLE`、28 key、说明段二选一、`fixQueueNote` / `unmatched` 参数）/ `PickExportDialog.tsx` 390（`POSITION_LABEL_KEY` + 33 key、既有 6 处 `flow.pickbook.*` 不动）/ `FinalsExportDialog.tsx` 437（`EDGES` / naming / collision / mode(copy) 改 `labelKey` + `POSITION_LABEL_KEY` + 55 key + footer 拼接 + type import 8→1）/ `DraftPhotoPicker.tsx` 359（23 key；合并 react import + 压 JSDoc）/ `DeliverMode.tsx` 209（7 key、`applied` 4 片段 `.join('')` + `exported`）；6 文件 CJK 0；`App.tsx` / `shared/pick.ts` / 未迁 6-G4 / 6-H 文件 0 diff；DOM / 类名 / 交互不变（2027-01-02 批次 6-G3）。
- [x] 测试：`i18n.test.ts` 1636（仅数字改动）；`npm test` **101 文件 / 737 用例**全过（2027-01-02 批次 6-G3）。
- [x] 截图与基线：`SCENES` 2 个场景加 `en: true`（13 / 16，`EN_SCENE_IDS` **23** 个，`description` / `state` 0 改动）；脚本 5 个替换点本地化；中文 `check:screenshots` **26 场景 0 差异**且 `tests/visual/baseline/` 0 改动（`13` 407 px / 0.0299% 既有日期；`16` 73 px / 0.0054% 文案节点合并亚像素差）；英文 23 场景（单场景补 `13` 248,461 B / `16` 152,397 B + `manifest.json` 23 条 10,844 B，旧 21 张 0 diff）`check:screenshots:en` **23 场景 0 差异**（`13` 154 px / 0.0113% 背景 DetailPanel 文件时间差）并人工复核新增 2 张无残留中文 UI（fixture 数据除外）/ 无溢出 / 无裁切（2027-01-02 批次 6-G3）。
- [x] 守卫与边界：`check:i18n` ✓（I1 **1636/1636**、I2 0、I3 **216 文件 / 3,178 行**未超，`--update` 只降 −6 文件 / −216 行）+ `--self-test` 通过；`check:architecture` ✓（**332** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词；提示 `ipc.ts` 1598 < 1599、`PickDelivery` 588 < 600、`PickExportDialog` 390 < 394、`FinalsExportDialog` 437 < 440、`DraftPhotoPicker` 359 < 360、`Sidebar` 1428 < 1449、`Toolbar` 921 < 922）；`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿；`App.tsx` / `shared/pick.ts` / `src/main/**` / `preload` / `shared/*` 其余 / 6-A–6-G2 已迁文件 / `scripts/check-i18n.mjs` / `check-architecture.mjs` / `architecture-baseline.json` / `check-ui-guards.mjs` / `package*.json` / `tsconfig.json` / `build*.yml` 0 diff；`CURRENT_SCHEMA = 12`（2027-01-02 批次 6-G3）。
