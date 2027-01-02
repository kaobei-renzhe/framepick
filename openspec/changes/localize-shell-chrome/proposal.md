# Change 提案 · localize-shell-chrome（批次 6-F · i18n 外壳：原生菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 帮助弹窗 / 库切换器 / 系统对话框 / `errorHint` + 英文基线扩到 12 场景）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：批次 6 · 英文界面 i18n 的 P1 外壳段。6-A 立地基（`translate` / `useI18n` / `--locale` 截图机制）；6-B 迁欢迎页与首启引导；6-C 迁设置壳 + 外观页；6-D 迁大模型 + AI 助手接入；6-E 迁语义搜图 / 存储位置 / 关于三页 + 字典分片。本篇迁**外壳 chrome**：原生菜单与窗内标题栏（`shared/menu.ts` / `main/platform.ts` / `TitleBar` / `ModeTabs`）、侧栏 `Sidebar`、工具栏 `Toolbar`、帮助弹窗 `HelpDialog`、命令面板（`paletteItems` / `CommandPalette`）、库切换器 `LibrarySwitcher`、`errorHint` 人话、`AppDialogHost` / `Logo` / `ContextMenu` / `UpdatePill`、`ui/{Field,Modal,Select}` 三处默认文案、`lib/i18n.ts` 的 `document.title`，以及**主进程系统对话框与用户可见报错**（`main/ipc.ts`，`tr('dialog.*')` + 切语言重装原生菜单 + 窗口标题跟随）；截图脚本把依赖中文外壳的选择器改字典 / data 属性，`07-command-palette` 加英文基线，新增 `26-help-dialog`（中英双录），英文基线 10 → **12 场景**全量重录。
> **批次 6 拆法（现行 8 个 change）**：6-A `add-i18n-foundation` ✅（`3a1589b`）→ 6-B `localize-welcome-onboarding` ✅（`c6be410`）→ 6-C `localize-settings-shell-appearance` ✅（`22ecf03`）→ 6-D `localize-settings-ai-pages` ✅（`6efb32e`）→ 6-E `localize-settings-data-pages` ✅（`728b790`）→ **6-F `localize-shell-chrome`（本篇）** → 6-G `localize-main-flows` → 6-H `localize-content-data`（主进程数据层：`GEAR` / 标签 / AI 提示词 / 模板 / `EMBEDDING_MODELS` 注 / `legacyModel()` `'默认模型'` / `LLM_MODEL_PRESETS` / `libraries.ts` 返回消息等）→ 6-I `i18n-acceptance`。**批次 6 全部完成（6-I）前不发版；签名暂缓。**
> 基线：`feat/pc-local` @ 6-E 归档后 HEAD（**`728b790`**）；工作区干净；测试 **99 文件 / 726 用例**；中文截图 **25 场景** + 英文基线 **10 场景**（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）；`check:i18n` 基线 **254 文件 / 4,182 行**、字典 **593 key**（`zh-CN.ts` 6 非空 / `en-US.ts` 10 非空；`zh|en` 各 `common` 127/131、`settings-ai` 218/218、`settings-data` 257/257）；非测试源码 **312** 文件、快照 29 条；`CURRENT_SCHEMA = 12`；Node v22.23.4。

---

## ① Why（为什么改）

- **设置域已 100% 双语，外壳仍是中文**：切 `English` 后设置弹层全英文，但顶栏（`拾帧 文件 设置 帮助` / `图库 挑片台 交付`）、侧栏（`全部照片 / 人像 / 文件夹 / 标签 / 工具…`）、工具栏（搜索占位、排序、筛选、批量操作条）、命令面板、帮助弹窗、库切换器、系统对话框仍是中文；6-E 英文截图里「背景侧栏 / 顶栏中文属预期（6-F）」的欠账在本篇一次还清。
- **字典按领域继续加分片（R3 350 上限不放宽）**：新增 **433 key**（总 **1026**）无法塞进现有任何分片（`settings-data` 已 257），按领域新建 4 对纯数据分片：`zh|en/shell.ts`（153）、`sidebar.ts`（111）、`toolbar.ts`（120）、`dialogs.ts`（49），入口 `zh-CN.ts` / `en-US.ts` 只加 `.ts` 后缀 import 与 spread；分片无任何 import、各 ≤170 非空。
- **菜单唯一来源改成 key，主进程按 locale 翻译并随切语言重装**：`shared/menu.ts` 被主进程（`main/platform.ts` 原生菜单）与渲染层（`TitleBar.tsx` 窗内下拉）共用，不能直接放文案 → `label` 改 `labelKey: MessageKey`（先例：`shared/skins.ts` 的 `nameKey`）；`installAppMenu(locale)` 用 `translate(locale, labelKey)` 生成三区 + 10 项 + mac 隐藏编辑菜单 7 项；`settings:language:save` 保存后立刻 `installAppMenu(state.locale)` 并 `activeWindow()?.setTitle(translate(state.locale, 'app.name'))`，窗口标题右侧 / 任务栏同步；`main/index.ts` 的 `title` 与 `installAppMenu` 调用同样传当前 locale。
- **系统对话框走主进程 `tr('dialog.*')`**：`main/ipc.ts` 的 15 类 `showOpenDialog` / `showSaveDialog` 标题、5 类过滤器名、备份 / 恢复 3 组 `askDialog`（title / detail / confirmText / checkboxLabel）、14 条用户可见报错，全部按 `getLanguageState().locale` 翻译（`tr(key, params)` 助手）；渲染层不可用时的系统兜底按钮默认值（`知道了` / `取消` / `确定`）取 `dialog.gotIt` / `dialog.cancel` / `dialog.confirm`，与 `AppDialogHost` 默认按钮同一套 key。**日志文本、图库内容数据目录名、`'未知渲染异常'` 兜底不迁**（非界面文案）。
- **`errorHint` 用默认 locale 参数保 186 个调用点 0 diff**：`HINTS` 的 `hint` 改 `hintKey: MessageKey`（`error.hint.*` 5 条）；`friendlyError(raw, locale: Locale = getLocale())`、`explainError(error, locale: Locale = getLocale())`（同 6-D `llmHint` / 6-E `metricsLines` 先例）；`CANCEL_KEYWORDS` 与 5 组匹配关键词保留（它们匹配操作系统 / 主进程返回的原文，是数据不是文案）。
- **命令面板关键词做成双语别名**：`paletteItems.ts` 的 12 组 `keywords` 迁入字典（`shell.palette.kw.*`，以英文逗号 `,` 分隔存储，保留 `auto backup` 这类多词别名）；`PaletteContext` 加 `locale?: Locale`（默认 `getLocale()`）→ 既有 8 条用例（中文默认 0 diff）；en 下搜索 `settings` / `backup` / `gear` / `help` / `csv` 仍命中，中文别名在 en 下不再出现；`PALETTE_GROUP_LABEL` → `PALETTE_GROUP_LABEL_KEY`。
- **`Sidebar`（1449）/ `Toolbar`（922）/ `ipc.ts`（1599）都是快照上限，只降不涨**：修改必须等量置换（`Sidebar` 的文件夹 title 三行折行合并为一条模板 −2 行，正好抵消 `DirRows` + `Sidebar` 两个 `useI18n()`；`Toolbar` 只加 1 行 hook 需抵消 1 行；`ipc.ts` 的 `IMAGE_FILTERS` 6 行收成 `imageFilters()` 3 行抵掉 `tr` 助手 2 行）。
- **截图脚本：外壳英文后原中文选择器会超时，必须一并本地化**：`check-screenshots.mjs` 整条流程（01→25）在 `--locale en` 下也要全部跑通，其中 8 类选择器依赖 6-F 要迁的中文（`input[placeholder*="搜索文件名"]`、`已选 2 张`、`button[title="把选中的照片生成一个能直接点开的浏览页"]`、`button[title="取消选择"]`、`button[title="更多操作"]`、更多菜单 `设置`、`aside` 的 `选片交付`、`nav[aria-label="主导航"]`、Modal 关闭 `button[aria-label="关闭"]`）→ 改 `DICT[...]` / `tpl(...)` / `data-search-input` / `nav button[data-mode]`。
- **视觉证据补齐**：`07-command-palette` 加 `en: true`（英文命令面板 + 英文外壳背景）；新增 `26-help-dialog`（帮助弹窗：三分钟上手 / 常用快捷键 19 行 / 说明段 / 常见问题 5 组 / 底部按钮），中英双录 → 中文 25 → **26 场景**、英文 10 → **12 场景**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26；外壳英文化后 05 / 18–25 的背景顶栏 / 侧栏 / 工具栏变英文，全部重录）。
- **中文一个字都不能变**：字典 zh 值逐字复制现有字面量（JSX 折行按渲染结果合并：`shell.help.notes` 的 `移动焦点。` 与 `人像工作台` 之间保留 1 个空格；`semanticTitle` 原模板拆成带进度 / 不带进度两条完整模板）→ 中文既有 25 场景 0 差异（含 07），新增 26 首录。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/zh-CN.ts`（6 → 10 非空） | 入口新增 4 个 `.ts` 后缀分片 import：`./zh/shell.ts` / `./zh/sidebar.ts` / `./zh/toolbar.ts` / `./zh/dialogs.ts`；`export const zhCN = { ...zhCommon, ...zhSettingsAi, ...zhSettingsData, ...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs } as const`；`export type MessageKey = keyof typeof zhCN`；注释保留「只 import 同目录 zh/* 纯数据分片」 |
| **新增** `src/shared/i18n/zh/shell.ts`（≈156 非空）/ `zh/sidebar.ts`（≈114）/ `zh/toolbar.ts`（≈123）/ `zh/dialogs.ts`（≈52） | 纯数据分片（无任何 import / 运行时代码）：`zhShell`（153 key）/ `zhSidebar`（111）/ `zhToolbar`（120）/ `zhDialogs`（49），按 §3.1 四张表逐字写入（`export const … = { … } as const`） |
| **新增** `src/shared/i18n/en/shell.ts`（≈160）/ `en/sidebar.ts`（≈114）/ `en/toolbar.ts`（≈123）/ `en/dialogs.ts`（≈52） | 英文分片（无任何 import）：`enShell` / `enSidebar` / `enToolbar` / `enDialogs`，键序与 zh 一一对应，值按 §3.1 表 en 列逐字写入 |
| `src/shared/i18n/en-US.ts`（10 → 18 非空） | 入口新增 4 个 en 分片 import 与 spread（`...enShell, ...enSidebar, ...enToolbar, ...enDialogs`）；`Record<MessageKey, string>` 不变 |
| `src/shared/i18n/i18n.test.ts`（115 非空） | key 数量断言 `593` → **`1026`**（其余 0 改动） |
| `src/shared/menu.ts`（57 → ≤62 非空） | 新增 `import type { MessageKey } from './i18n'`；`MenuAction.label` / `MenuSection.label` 改 `labelKey: MessageKey`；`MENU_SECTIONS` 13 处 `labelKey`（3 分区 `shell.menu.{file,settings,help}` + 10 项 `shell.menu.{importFiles,importFolder,switchLibrary,quit,appearance,llm,semantic,storage,about,userGuide}`）；`id` / `accelerator` / `'---'` / `EDIT_COMMANDS` 0 改动 |
| `src/main/platform.ts`（69 → ≤100 非空） | `import { translate, type Locale } from '../shared/i18n'`；模块级 `MAC_EDIT_MENU` 移入 `installAppMenu(locale: Locale)` 内部（7 处 `translate(locale, 'shell.menu.{edit,undo,redo,cut,copy,paste,selectAll}')`）；`section.label` / `entry.label` 改 `translate(locale, …labelKey)`；模板结构（mac：`appMenu` + 隐藏编辑菜单 + 3 分区；非 mac：3 分区）、`role` 逻辑、`sendMenuAction`、`modLabel` / `altLabel` / `dataDirHint` 0 改动 |
| `src/main/index.ts`（329 → ≤336 非空） | +2 import（`import { translate } from '../shared/i18n'`、`import { getLanguageState } from './language'`）；`title: '拾帧'` → `title: translate(getLanguageState().locale, 'app.name')`；`installAppMenu()` → `installAppMenu(getLanguageState().locale)`；日志文本、`--mcp` 终端提示 0 改动 |
| `src/main/ipc.ts`（1599 → **≤1599 只降不涨**） | L71 `import { installAppMenu, isMac, isWindows } from './platform'`；L242 合并导入行改 `import { translate, type LanguageSetting, type MessageKey } from '../shared/i18n'`；新增 `tr(key: MessageKey, params?)` 助手（`translate(getLanguageState().locale, key, params)`）；`IMAGE_FILTERS`（6 行）→ `imageFilters()`（3 行，`name: tr('dialog.filter.rawPhotos')`）；对话框标题 / 过滤器名 / `askDialog` 文案 / 用户可见报错共 50 行 52 处文本（L303 一行含 3 个兜底默认）→ `tr('dialog.*')`（§3.2 逐行映射）；`settings:language:save` 保持单行写法，内部改为 `saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state` |
| `src/renderer/src/components/TitleBar.tsx`（116 → ≤124） | `const { t } = useI18n()`；品牌 `{t('app.name')}`；mac 图库按钮 `title={t('shell.library.switch')}`；顶级按钮 `{t(entry.labelKey)}`；下拉项 `<span>{t(entry.labelKey)}</span>` |
| `src/renderer/src/features/shell/ModeTabs.tsx`（63 → ≤76） | `MODES: Array<{ mode: ShellMode; labelKey: MessageKey }>`（`shell.mode.{library,cull,deliver}`）；`ModeTabs`：`aria-label={t('shell.modeTabs.navAria')}`、`{t(entry.labelKey)}`；`CommandPaletteButton`：`title={isMac ? t('shell.modeTabs.paletteTitleMac') : t('shell.modeTabs.paletteTitle')}`、`aria-label={t('shell.modeTabs.paletteAria')}` |
| `src/renderer/src/components/HelpDialog.tsx`（121 → ≤170） | `const { t } = useI18n()`；`SHORTCUTS: Array<[MessageKey, MessageKey]>` 19 对字面量 key（`shell.help.sc.<name>.key/action`，顺序 arrows → cullCompare）；`FAQS: Array<[MessageKey, MessageKey]>` 5 对（remove / upload / raw / index / logs `.q` / `.a`）；渲染 `t(keyKey, { mod: modLabel })` / `t(actionKey)`、`t(qKey)` / `t(aKey)`；标题 `shell.help.title`、关闭 `common.closeEsc` / `common.close`、`quickStart` + `quickStart1..3`、`shortcutsSection`（`<Keyboard />` 后空格保留）、`notes`（整段单条替换原两行 JSX 文本）、`faq`、`openDocs`；`DOC_URL` / Esc / 焦点逻辑不变 |
| `src/renderer/src/features/palette/paletteItems.ts`（163 → ≤182） | `import { translate, type Locale, type MessageKey } from '@shared/i18n'` + `import { getLocale } from '../../lib/i18n'`；`PaletteContext` 加 `locale?: Locale`；`PALETTE_GROUP_LABEL` → `PALETTE_GROUP_LABEL_KEY: Record<PaletteGroup, MessageKey>`（`shell.palette.group.*`）；`keywordsOf(locale, key)` = `translate(locale, key).split(',')`；`buildPaletteItems` 内 `const locale = ctx.locale ?? getLocale()`；3 模式项 + 9 动作项改 `titleKey` / `keywordsKey`（`shell.palette.item.*` / `kw.*`）；照片项 `translate(locale, 'shell.palette.item.photoSearch', { query })`；`filterPaletteItems` 不变 |
| `src/renderer/src/features/palette/CommandPalette.tsx`（174 → ≤190） | `const { t, locale } = useI18n()`；import `PALETTE_GROUP_LABEL_KEY`；`buildPaletteItems({ ...context, query, locale })`（`useMemo` 依赖加 `locale`）；`aria-label={t('shell.palette.title')}`、`placeholder={t('shell.palette.placeholder')}`、列表 `aria-label={t('shell.palette.listAria')}`、空态 `t('shell.palette.empty')`、分组标题 `t(PALETTE_GROUP_LABEL_KEY[section.group])`、底栏 `t('shell.palette.footer')` |
| `src/renderer/src/lib/errorHint.ts`（48 → ≤56） | `HINTS` 改 `Array<{ keywords: string[]; hintKey: MessageKey }>`（5 个 `error.hint.*`）；`friendlyError(raw: string, locale: Locale = getLocale())` → `rule ? translate(locale, rule.hintKey) : text`；`explainError(error: unknown, locale: Locale = getLocale())` → `friendlyError(errorText(error), locale)`；`CANCEL_KEYWORDS` / 5 组关键词 / `errorText` 0 改动 |
| `src/renderer/src/components/LibrarySwitcher.tsx`（271 → ≤300） | `const { t } = useI18n()`；标题 `shell.library.switch`；计数 `count` `{ count: libraries.length }` 或 `loading`；关闭 `common.closeEsc` / `common.close`；`searchAria` / `searchPlaceholder`；`loadingList`；`emptyNoMatch` / `empty`；`current`；`driveMissing` / `dirMissing` / `indexMissing`；`meta` `{ count: entry.itemCount, when: formatRelative(entry.lastOpened) }`；`relocate`；`result.message ?? t('shell.librarySwitcher.relocateFailed')`；`create` / `footer` / `openOther` |
| `src/renderer/src/components/Sidebar.tsx`（1449 → **≤1449 只降不涨**） | `DirRows` 与 `Sidebar` 各加 `const { t } = useI18n()`；111 个 `shell.sidebar.*` key 全量替换（含 `photoNav` 的 `label` / `title`、`menu.kind` 存 `t('shell.sidebar.kind.tag')` / `t('shell.sidebar.kind.smart')` + 删除项 `t('shell.sidebar.deleteKind', { kind: menu.kind })`、文件夹 title 原 3 行折行合并为 1 行 `t('shell.sidebar.folder.title', { name: folder.name, note: folder.note ? ` · ${folder.note}` : '' })`）；L888 的「切换图库」复用 `shell.library.switch`；模板插值均走 `{name}` 等占位符（`{count}` / `{tags}` / `{folders}` / `{facet}` / `{value}` / `{title}` / `{dir}` / `{kind}`） |
| `src/renderer/src/components/Toolbar.tsx`（922 → **≤922 只降不涨**） | `const { t } = useI18n()`；120 个 `shell.toolbar.*` key 全量替换 + 保存按钮 `common.save`；`semanticTitle` 改三分支（`clipStatus && pending > 0` → `semanticTitleActiveProgress` `{ indexed, total }`；否则 `semanticTitleActive`；非语义模式 `semanticTitle`）；排序 6 项 / 结果档位 3 项（label + hint）/ 筛选 4 组（label + 选项 + title）/ 结果计数 / 批量操作条 / 备注 / AI 按钮全部 `t()`；`FilterSelect` 的 `label` / `options` / `title` 由父级 `t()` 生成，组件内 `t('shell.toolbar.filter.clear', { label })`；`COLOR_OPTIONS` 0 改动 |
| `src/renderer/src/components/AppDialogHost.tsx`（108 → ≤112） | `const { t } = useI18n()`；`{current.cancelText ?? t('dialog.cancel')}`、`{current.confirmText ?? t('dialog.confirm')}` |
| `src/renderer/src/components/Logo.tsx`（96 → ≤100） | `const { t } = useI18n()`；`'aria-label': t('app.name')` |
| `src/renderer/src/components/ContextMenu.tsx`（239 → ≤243） | `const { t } = useI18n()`；`aria-label={t('shell.contextMenu.aria')}` |
| `src/renderer/src/features/update/UpdatePill.tsx`（60 → ≤68）+ **删除** `src/renderer/src/features/update/copy.ts`（9 → 0） | `const { t } = useI18n()`；`available` → `status.version ? t('shell.update.availableVersion', { version: status.version }) : t('shell.update.available')`；`downloading` → `t('shell.update.downloading', { percent: status.percent ?? 0 })`；`restartHint` → `t('shell.update.restartHint')`；`downloaded` → `status.version ? t('shell.update.downloadedVersion', { version: status.version }) : t('shell.update.downloaded')`；`git rm src/renderer/src/features/update/copy.ts` |
| `src/renderer/src/lib/i18n.ts`（41 → ≤43） | `setLocale` 的 `typeof document !== 'undefined'` 分支内加 1 行 `document.title = translate(locale, 'app.name')`（窗口标题跟随语言） |
| `src/renderer/src/components/ui/Field.tsx`（125 → ≤128）/ `Modal.tsx`（57 → ≤60）/ `Select.tsx`（165 → ≤168） | 各加 `const { t } = useI18n()`：`Field` 的 `title={toggleTitle ?? (checked ? t('common.toggleOff') : t('common.toggleOn'))}`；`Modal` 的 `aria-label={t('common.close')}`；`Select` 的 `{current?.label ?? t('common.pleaseSelect')}`；其余 0 改动 |
| `src/renderer/src/features/palette/paletteItems.test.ts`（127 → ≤150；中文行 34 持平） | 既有 8 用例 0 改动；+2 英文用例（§3.6） |
| `src/renderer/src/lib/errorHint.test.ts`（78 → ≤95；中文行 25 持平） | 既有 9 用例 0 改动；+1 英文用例 |
| `src/renderer/src/lib/i18n.test.ts`（72 → ≤85；中文行 0） | `documentStub` 加 `title: ''`；断言 `setLocale('zh-CN')` 后 `title` 为 `'拾帧'`、`setLocale('en-US')` 后为 `'Framepick'` |
| **新增** `src/main/platform.test.ts`（≈60 非空，2 用例，英文、无裸中文） | 见 §3.6 |
| **新增** `src/shared/menu.test.ts`（≈35 非空，2 用例，英文、无裸中文） | 见 §3.6 |
| `scripts/check-screenshots.mjs`（1766 → ≤1860 非空） | ① 8 类外壳中文选择器改 DICT / `tpl` / `data-search-input` / `data-mode`（§3.4 清单）；② `07-command-palette` 加 `en: true` 并微调 `state`；③ 新增 `26-help-dialog`（`en: true`）及流程（07 后 · 面板输入帮助标题 → 唯一项 → Enter → `#help-title` → 截图 → Esc 关闭）；④ 其余 01–25 流程与比较 / 构建 / 加载逻辑 0 改动 |
| `tests/visual/baseline/` | 新增 `26-help-dialog.png`（`node scripts/check-screenshots.mjs --update --scene 26-help-dialog` 单场景生成）；`manifest.json` 变 **26 场景**（07 的 `state` 文本更新）；**旧 25 张 PNG（含 07）0 diff** |
| `tests/visual/baseline-en/` | `npm run update:screenshots:en` 重录 **12 场景**：`01` / `05` / `07` / `08` / `18` / `19` / `21` / `22` / `23` / `24` / `25` / `26`（+ `manifest.json` 12 条，`locale: "en-US"`） |
| `scripts/i18n-baseline.json` | `--update` 只降：移出 **17** 个文件（340 行：`shared/menu.ts` 13 + `main/platform.ts` 7 + `TitleBar` 2 + `ModeTabs` 6 + `HelpDialog` 37 + `LibrarySwitcher` 16 + `Sidebar` 104 + `Toolbar` 111 + `AppDialogHost` 2 + `Logo` 1 + `ContextMenu` 1 + `paletteItems.ts` 28 + `CommandPalette.tsx` 5 + `features/update/copy.ts` 4（已删除）+ `ui/Field.tsx` 1 + `ui/Modal.tsx` 1 + `ui/Select.tsx` 1）；`main/ipc.ts` 93 → 约 40（保留日志 / 内容数据目录名 / `'未知渲染异常'` / 掩码统计含注释）；`main/index.ts` 11 → 10；`lib/errorHint.ts` 11 → 4；`paletteItems.test.ts` 34 / `errorHint.test.ts` 25 持平 → 预期约 **237 文件 / 约 3,780 行**（以实际为准） |

**明确不做（硬边界）**：

- **不迁移 6-G / 6-H 范围**：`GearSearch.tsx`（27）/ `EquipmentDialog.tsx` / `DeliverMode.tsx`（7）/ `DetailPanel.tsx` / `useShortcuts.ts` / `App.tsx`（153）/ `features/projects/copy.ts` 与 `features/{delivery,pickbook,cull,reliability,agent}` 正文 / 各业务弹窗（`PickExportDialog` / `PickImportDialog` / `FinalsExportDialog` / `AutoTagDialog` / `SmartFilterDialog` / `AutoBackupDialog` / `SelfHealDialog` / `RelocateDialog` / `AdviceDialog` / `DuplicatesDialog` / `ImportDialog` / `ImportStatusCard` / `DraftPhotoPicker` / `Portrait*` / `Gallery` / `Lightbox` / inspector 等）0 diff；`main/{libraries,relocate,backup,db,gear,pick,pickHtml,clip/models,llm/*,agent/*,selfheal/*,projects/*,cull/*,delivery/*,pickbook/*,metrics/*,reliability/*,...}.ts` 0 diff（`libraries.ts` 的 `LibraryRelocateResult.message` 等主进程数据层 message 英文下仍中文，留 6-H）。
- **`main/ipc.ts` 内不迁**：4 条 `log.info/warn` 文本（「上次的索引目录里没有 library.db」等）、图库内容数据目录与文件名（`'粘贴图片'` / `` `截图-${stamp}.${image.ext}` `` / `'网页图片'`，归 6-H）、`'未知渲染异常'`（仅写日志的兜底）、`filters` 的 `'JSON'` / `'ZIP'`（语言中立）。
- **`main/index.ts` 内不迁**：`log.*` 日志文本、「拾帧 MCP 入口…」终端提示；`src/preload/index.ts` 2 行异常日志标签（开发者文本）0 diff。
- **不改 6-A–6-E 已迁文件**：`settings/**` 全部、`Welcome.tsx`（435）/ `SelfHealEntry` / `OnboardingSteps` / `FirstRunDialog` / `lib/format.ts`（含 `COLOR_OPTIONS`）/ `lib/llmHint.ts` / `settings/llmText.ts` / `semanticText.ts` / `metricsView.ts` / `shared/thumbs.ts` / `agentConnection.ts` / `shared/skins.ts` / `components/ui/*` 其余文件 0 diff。
- **不改** `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / README / 零新依赖 / 不新增 IPC / 不改 config 键 / `lunaris:*` 键 / `CURRENT_SCHEMA = 12` / `productName` / appId；字典入口不新增依赖、分片无 import。
- **快照 29 条不上调**；`Sidebar.tsx` ≤1449、`Toolbar.tsx` ≤922、`main/ipc.ts` ≤1599（只降不涨）。
- **不重录**中文旧 25 张 PNG（含 07 与 13 既有日期差异）；**不新建** `07` 之外的中文场景；英文 01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 重录后与 6-E 的差异属预期（外壳英文化），不做「必须 0 差异」要求；`26-help-dialog` 英文若溢出优先微调 en 译文（zh 不动）。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 字典分片与新增 433 个 key（总 1026）

> **落点**：既有 593 key（`common` 127/131、`settings-ai` 218/218、`settings-data` 257/257）**一字不动**；新增 433 key 按领域写入 4 对新分片：`zh|en/shell.ts`（**153**：`common.*` 6 + `shell.menu.*` 20 + `shell.mode.*` 3 + `shell.modeTabs.*` 4 + `shell.help.*` 57 + `shell.palette.*` 33 + `shell.library.switch` 1 + `shell.librarySwitcher.*` 17 + `shell.contextMenu.*` 1 + `shell.update.*` 6 + `error.hint.*` 5）、`zh|en/sidebar.ts`（**111**：`shell.sidebar.*`）、`zh|en/toolbar.ts`（**120**：`shell.toolbar.*`）、`zh|en/dialogs.ts`（**49**：`dialog.*`）；每片 ≤170 非空（R3 350 上限不放宽）。

> 硬性口径：**zh 列必须与现有源码字面量逐字一致**（`…`、`：`、`「」`、`·`、`——`、`（`、`≥`、`★`、`⇄`、`⌘`、`↑↓`、`↵`、`↗`、`` ` `` 都不能差）→ 中文既有 25 场景 0 差异；en 列无 CJK、**无撇号**（引号用 `"…"`）、无中文标点（`…` / `→` / `·` / `≥` / `★` / `⇄` / `↑↓` / `↵` / `↗` 为语言中立符号，可用）；占位符（`{name}` / `{note}` / `{count}` / `{total}` / `{indexed}` / `{matched}` / `{tags}` / `{folders}` / `{facet}` / `{value}` / `{title}` / `{dir}` / `{kind}` / `{label}` / `{rule}` / `{query}` / `{when}` / `{version}` / `{percent}` / `{mod}`，逐条以表为准）zh / en 同集合；可能为 1 的计数名词用 `photo(s)` / `candidate(s)` 等写法。

- 命名：`common.*`（跨文件通用：`save` / `close` / `closeEsc` / `pleaseSelect` / `toggleOn` / `toggleOff`）；`shell.menu.*`（分区与菜单项 + mac 编辑菜单 7 项）；`shell.help.sc.<name>.{key,action}`（19 对，`key` 列可含 `{mod}` 占位）；`shell.help.faq.<id>.{q,a}`（5 对）；`shell.palette.{group,item,kw}.*`；`shell.librarySwitcher.*`；`shell.sidebar.*`（`dir` / `folder` / `tag` / `facet` / `nav` / `more` / `sourceDirs` / `folders` / `tags` / `smarts` / `tools` / `import` / `moreActions` / `stats` / `folderMenu` / `kind` / `deleteKind`）；`shell.toolbar.*`（`filter.*` / `cap.*` / `sort.*` / 其余）；`dialog.{pick,save,open,filter,backup,restore,error}.*` + `dialog.{cancel,confirm,gotIt,overwrite}`；`error.hint.*`。
- 三处特殊口径（**必须逐字照做**）：
  1. **`shell.help.notes`**：原 JSX 第 99–100 行两行文本被 React 折行合并为**单个空格** → zh 值里 `…Tab 在控件间移动焦点。` 与 `人像工作台…` 之间**必须有 1 个空格**（整段一条 key，组件改成 `{t('shell.help.notes')}`）；
  2. **`shell.toolbar.semanticTitleActiveProgress` / `semanticTitleActive`**：把原模板 `` `正在用画面语义搜索${clipStatus && pending > 0 ? `（已索引 i/t）` : ''}，点此切回普通搜索` `` 拆成两条完整模板（带进度 `{indexed}` `{total}` / 不带进度），组件三分支取值，不引入嵌套占位或前导空格；
  3. **`shell.palette.kw.*`**：12 条关键词以**英文逗号 `,` 分隔**存储（保留 `auto backup` 这类多词别名；zh 顺序与旧数组逐项一致），组件 `translate(locale, key).split(',')`。
- 复用与同值 key（**不要合并**，各用各的）：`shell.library.switch`（TitleBar mac 按钮 / Sidebar 标题栏按钮 / LibrarySwitcher 标题，`切换图库`）≠ `shell.menu.switchLibrary`（`切换图库…`）；`shell.menu.userGuide` 与 `shell.help.title` 同值（`使用说明` / `User guide`）；`dialog.cancel` / `dialog.confirm` 同时给 `AppDialogHost` 默认按钮与 `main/ipc.ts` 兜底；`common.close` 给 HelpDialog 底部按钮 / 关闭 aria / `ui/Modal`；`common.save` 给 Toolbar 智能文件夹保存按钮；`shell.sidebar.nav.errors` 与 `shell.toolbar.errors` 同值（`导入异常`）各归各域。

> 表 A–D 组内顺序即分片内顺序（写入时保持该顺序）。A = 153（common 6 · menu 20 · mode 3 · modeTabs 4 · help 57 · palette 33 · library.switch 1 · librarySwitcher 17 · contextMenu 1 · update 6 · error.hint 5）；B = 111；C = 120；D = 49。
> 注：表中 `shell.help.notes` 一行的 zh / en 值里各含 **1 个反引号字符**（沉浸键，原 `HelpDialog.tsx` 第 99 行），行内代码会被它打断，照原样复制即可（反引号后紧跟 1 个空格再写「切换沉浸」/「toggles immersive」）；写入 TS 时用普通单引号字符串，反引号无需转义。

#### shell 分片（common / shell.menu / shell.mode / shell.modeTabs / shell.help / shell.palette / shell.library / shell.librarySwitcher / shell.contextMenu / shell.update / error.hint）（153）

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

#### sidebar 分片（shell.sidebar.*）（111）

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

#### toolbar 分片（shell.toolbar.*）（120）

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

#### dialogs 分片（dialog.*）（49）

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



- 核对：既有 593 key 0 改动；新增 433（153 + 111 + 120 + 49）→ 总 **1026**；zh / en 一一对应；占位符同集合；en 无 CJK / 无撇号 / 无中文标点；`shell.help.notes` zh 的 `。 人像` 单空格与 `kw.*` 的逗号分隔已逐条核对。

### 3.2 组件 / 函数改造（只换文案来源，DOM 结构与视觉不变）

- **通用**：组件内 `const { t } = useI18n()`（`import { useI18n } from '../hooks/useI18n'`；`features/**` 与 `components/ui/**` 用 `'../../hooks/useI18n'`）；非组件纯函数模块用 `translate(locale, '…')` + 默认参数 `locale: Locale = getLocale()`；DOM 结构 / 类名 / 交互 / `aria-label` / `title` / `placeholder` 位置不变，只把字面量与模板换成 `t('…')` / `t(key, params)`。
- **`shared/menu.ts`**：
  ```ts
  import type { MessageKey } from './i18n'

  export interface MenuAction {
    id: string
    labelKey: MessageKey
    accelerator?: string
  }

  export interface MenuSection {
    id: MenuSectionId
    labelKey: MessageKey
    items: MenuEntry[]
  }
  ```
  `MENU_SECTIONS` 的 3 个分区 `labelKey: 'shell.menu.file' | 'shell.menu.settings' | 'shell.menu.help'`；item `labelKey`：`import.files`→`shell.menu.importFiles`、`import.folder`→`shell.menu.importFolder`、`library.switch`→`shell.menu.switchLibrary`、`app.quit`→`shell.menu.quit`、`settings.open.appearance`→`shell.menu.appearance`、`settings.open.llm`→`shell.menu.llm`、`settings.open.semantic`→`shell.menu.semantic`、`settings.open.storage`→`shell.menu.storage`、`app.about`→`shell.menu.about`、`app.help`→`shell.menu.userGuide`；`EDIT_COMMANDS` 不变。
- **`main/platform.ts`**：
  ```ts
  import { translate, type Locale } from '../shared/i18n'
  ...
  export function installAppMenu(locale: Locale): void {
    const editMenu: MenuItemConstructorOptions = {
      label: translate(locale, 'shell.menu.edit'),
      visible: false,
      submenu: [
        { role: 'undo', label: translate(locale, 'shell.menu.undo') },
        { role: 'redo', label: translate(locale, 'shell.menu.redo') },
        { type: 'separator' },
        { role: 'cut', label: translate(locale, 'shell.menu.cut') },
        { role: 'copy', label: translate(locale, 'shell.menu.copy') },
        { role: 'paste', label: translate(locale, 'shell.menu.paste') },
        { role: 'selectAll', label: translate(locale, 'shell.menu.selectAll') }
      ]
    }
    const sections = MENU_SECTIONS.map((section) => ({
      label: translate(locale, section.labelKey),
      submenu: section.items.map((entry) => {
        if (entry === '---') return { type: 'separator' as const }
        const label = translate(locale, entry.labelKey)
        const role = ROLE_BY_ID[entry.id]
        if (role) return { role, label, accelerator: entry.accelerator }
        return { label, accelerator: entry.accelerator, click: () => sendMenuAction(entry.id) }
      })
    }))
    const template = [
      ...(isMac ? [{ role: 'appMenu' as const }, editMenu] : []),
      ...sections
    ] as MenuItemConstructorOptions[]
    Menu.setApplicationMenu(Menu.buildFromTemplate(template))
  }
  ```
  （`MAC_EDIT_MENU` 注释保留在 `editMenu` 上方；`ROLE_BY_ID` / `sendMenuAction` / `dataDirHint` / `modLabel` / `altLabel` 不变。）
- **`main/index.ts`**：+`import { getLanguageState } from './language'`、+`import { translate } from '../shared/i18n'`；`createWindow` 的 `title: translate(getLanguageState().locale, 'app.name')`；`installAppMenu(getLanguageState().locale)`。
- **`main/ipc.ts`**（非空 ≤1599）：
  - L71：`import { installAppMenu, isMac, isWindows } from './platform'`
  - L242：`import { SUPPORTED_EXT_LIST } from '../shared/formats'; import { translate, type LanguageSetting, type MessageKey } from '../shared/i18n'; import { getLanguageState, saveLanguage } from './language'`
  - `activeWindow()` 附近新增：
    ```ts
    /** 主进程界面文案（系统对话框 / 用户可见报错）：按当前语言取值 */
    const tr = (key: MessageKey, params?: Record<string, string | number>): string =>
      translate(getLanguageState().locale, key, params)
    ```
  - `IMAGE_FILTERS` 6 行 → `imageFilters` 3 行：
    ```ts
    const imageFilters = (): Array<{ name: string; extensions: string[] }> => [
      { name: tr('dialog.filter.rawPhotos'), extensions: SUPPORTED_EXT_LIST.map((ext) => ext.slice(1)) }
    ]
    ```
    调用点 `filters: IMAGE_FILTERS` → `filters: imageFilters()`。
  - `settings:language:save` 保持**单行写法**（不增非空行）：
    ```ts
    ipcMain.handle('settings:language:save', (_e, value: LanguageSetting) => { saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state })
    ```
  - **逐行替换映射（原行号 → `tr('…')`）**：L303 `'知道了'`→`dialog.gotIt`、`'取消'`→`dialog.cancel`、`'确定'`→`dialog.confirm`；L365 `dialog.pick.library`；L384/L400 `dialog.error.importRunning`；L385 `dialog.error.mustPickCreate`；L401 `dialog.error.mustPickOpen`；L402 `dialog.error.libraryMissing`；L458 `dialog.pick.indexDir`；L468 `dialog.error.mustPickMoveIndex`；L547 `dialog.pick.relocateLibrary`；L735/L864 `dialog.error.noPhotosSelected`；L777 `dialog.error.pickSessionMissing`；L778 `dialog.error.pickSessionSent`；L788 `dialog.pick.exportTitle`；L824 `dialog.pick.logo`；L826 `dialog.filter.images`；L872 `dialog.pick.exportDir`；L900 `dialog.pick.images`；L909 `dialog.pick.importFolder`；L1167 `dialog.backup.title`；L1168 `dialog.backup.detail`；L1169 `dialog.backup.confirm`；L1170 `dialog.backup.checkbox`；L1177 `dialog.save.backup`；L1179/L1190 `dialog.filter.zip`；L1186 `dialog.error.importRunningRestore`；L1188 `dialog.restore.pickTitle`；L1195 `dialog.restore.targetTitle`；L1206 `dialog.restore.sameTitle`；L1207 `dialog.restore.sameDetail`；L1209 `dialog.gotIt`；L1217 `dialog.restore.existingTitle`；L1218 `dialog.restore.existingDetail`；L1219 `dialog.overwrite`；L1245 `dialog.save.exportCsv`；L1247 `dialog.filter.csv`；L1330 `dialog.pick.relocateImages`；L1408 `dialog.save.diag`；L1443 `dialog.save.exportConfig`；L1453 `dialog.open.importConfig`；L1463 `dialog.error.pathUnavailable`；L1475 `dialog.error.onlyAppDataDir`；L1477 `dialog.error.cannotOpenExecutable`；L1521 `dialog.pick.autoBackup`；L1553 `dialog.error.unknownEmbeddingModel`；L1623 `dialog.pick.portraitModel`；L1625 `dialog.filter.onnx`；L1685 `dialog.confirm`；L1713 `dialog.error.callFailed`。
  - **不迁**：L424/501/522/1087 日志、L968/975/1073/1081 内容数据目录与文件名、L1424 `'未知渲染异常'`、`'JSON'` / `'ZIP'`。
  - 行数核对：`tr` +2、`imageFilters` −3、handler 0 → 净 −1（≤1599）；如仍超，把 `tr` 合并成 1 行或合并 import 行。
- **`HelpDialog.tsx`**（关键结构）：
  ```ts
  const SHORTCUTS: Array<[MessageKey, MessageKey]> = [
    ['shell.help.sc.arrows.key', 'shell.help.sc.arrows.action'],
    ['shell.help.sc.prevNext.key', 'shell.help.sc.prevNext.action'],
    ... // 19 对，顺序与 §3.1 表一致：arrows / prevNext / open / rate / flag / selectAll / undo / modes / palette / search / settings / refresh / fullscreen / remove / close / cullRate / cullFlag / cullNav / cullCompare
  ]
  const FAQS: Array<[MessageKey, MessageKey]> = [
    ['shell.help.faq.remove.q', 'shell.help.faq.remove.a'],
    ['shell.help.faq.upload.q', 'shell.help.faq.upload.a'],
    ['shell.help.faq.raw.q', 'shell.help.faq.raw.a'],
    ['shell.help.faq.index.q', 'shell.help.faq.index.a'],
    ['shell.help.faq.logs.q', 'shell.help.faq.logs.a']
  ]
  ```
  映射渲染：`SHORTCUTS.map(([keyKey, actionKey]) => (<div key={keyKey} className="contents"><span ...>{t(keyKey, { mod: modLabel })}</span><span ...>{t(actionKey)}</span></div>))`；`FAQS.map(([qKey, aKey]) => (<div key={qKey}>…{t(qKey)}…{t(aKey)}…</div>))`；`<p ...>{t('shell.help.notes')}</p>` 一条替换原两行文本；`key={key}` / `key={question}` 改为 `key={keyKey}` / `key={qKey}`（React key 仍是唯一字符串）。
- **`paletteItems.ts`**：
  ```ts
  import { translate, type Locale, type MessageKey } from '@shared/i18n'
  import { getLocale } from '../../lib/i18n'

  export interface PaletteContext {
    mod: string
    /** 缺省取 getLocale()（既有中文用例 0 diff；CommandPalette 显式传当前 locale） */
    locale?: Locale
    query?: string
    ...
  }

  export const PALETTE_GROUP_LABEL_KEY: Record<PaletteGroup, MessageKey> = {
    mode: 'shell.palette.group.mode',
    action: 'shell.palette.group.action',
    photo: 'shell.palette.group.photo'
  }

  const keywordsOf = (locale: Locale, key: MessageKey): string[] => translate(locale, key).split(',')
  ```
  `buildPaletteItems(ctx)`：`const locale = ctx.locale ?? getLocale()`；模式 3 项 `title: translate(locale, 'shell.palette.item.modeLibrary' | '…modeCull' | '…modeDeliver')`、`keywords: keywordsOf(locale, 'shell.palette.kw.…')`；动作数组元素改 `titleKey` / `keywordsKey`（`shell.palette.item.{settings,import,refresh,switchLibrary,backup,exportCsv,autoBackup,equipment,help}` 与 `shell.palette.kw.*` 对应），入 items 时 `title: translate(locale, action.titleKey)`、`keywords: keywordsOf(locale, action.keywordsKey)`；照片项 `title: translate(locale, 'shell.palette.item.photoSearch', { query })`、`keywords: [query]`。**key 全部字面量**（I2）。
- **`errorHint.ts`**：`const HINTS: Array<{ keywords: string[]; hintKey: MessageKey }>`（5 项，关键词数组原样保留）；`friendlyError(raw: string, locale: Locale = getLocale())` / `explainError(error: unknown, locale: Locale = getLocale())`；`rule ? translate(locale, rule.hintKey) : text`。
- **`lib/i18n.ts`**：`setLocale` 内 `if (typeof document !== 'undefined') { document.documentElement.lang = locale; document.title = translate(locale, 'app.name') }`（1 行新增）。
- **`ui/Field.tsx`**：`SwitchRow` 函数体内 `const { t } = useI18n()`，第 125 行 `title={toggleTitle ?? (checked ? t('common.toggleOff') : t('common.toggleOn'))}`；`Modal.tsx`：组件内 `const { t } = useI18n()`，`aria-label={t('common.close')}`；`Select.tsx`：`{current?.label ?? t('common.pleaseSelect')}`。
- **`UpdatePill.tsx`**：`const { t } = useI18n()`；4 处取值按 §② 表；删除 `import { UPDATE_COPY } from './copy'` 并 `git rm features/update/copy.ts`（`grep -rn "update/copy\|UPDATE_COPY" src` 0 命中）。

### 3.3 快照与边界

- 快照 29 条**不上调**；非测试源码 **312 → 319**（+8 分片 `zh|en/{shell,sidebar,toolbar,dialogs}.ts`，−`features/update/copy.ts`；`platform.test.ts` / `menu.test.ts` 属测试不计）。
- 行数上限（非空）：`zh-CN.ts` ≤14 / `en-US.ts` ≤24 / `zh/shell.ts` ≤170 / `zh/sidebar.ts` ≤125 / `zh/toolbar.ts` ≤135 / `zh/dialogs.ts` ≤60 / `en/{shell,sidebar,toolbar,dialogs}.ts` 同上限 / `shared/menu.ts` ≤62 / `main/platform.ts` ≤100 / `main/index.ts` ≤336 / `main/ipc.ts` **≤1599（只降不涨）** / `TitleBar.tsx` ≤124 / `ModeTabs.tsx` ≤76 / `HelpDialog.tsx` ≤170 / `LibrarySwitcher.tsx` ≤300 / `Sidebar.tsx` **≤1449（只降不涨）** / `Toolbar.tsx` **≤922（只降不涨）** / `AppDialogHost.tsx` ≤112 / `Logo.tsx` ≤100 / `ContextMenu.tsx` ≤243 / `UpdatePill.tsx` ≤68 / `lib/i18n.ts` ≤43 / `lib/errorHint.ts` ≤56 / `ui/Field.tsx` ≤128 / `ui/Modal.tsx` ≤60 / `ui/Select.tsx` ≤168 / `paletteItems.ts` ≤182 / `CommandPalette.tsx` ≤190 / `i18n.test.ts` ≤118 / `paletteItems.test.ts` ≤150 / `errorHint.test.ts` ≤95 / `lib/i18n.test.ts` ≤85 / `main/platform.test.ts` ≤70 / `shared/menu.test.ts` ≤45 / `check-screenshots.mjs` ≤1860；全部 ≤350（4 对分片均 ≤170）。
- **行数只降不涨的三个快照文件**（施工要点）：`Sidebar.tsx` 加 `DirRows` / `Sidebar` 两个 `useI18n()`（+2）→ 用文件夹 title 三行折行合并为 1 行模板（−2）抵消，仍超就合并相邻短语句；`Toolbar.tsx` +1 行 hook → 合并 1 行短语句（如 `const patch = …` 与相邻 `const` 或 `if` 单行化）抵消；`main/ipc.ts` `tr` +2 / `imageFilters` −3 净 −1。**提交前 `npm run check:architecture` 必须绿**。
- **0 diff 清单**：`App.tsx`（2431）/ `SettingsDialog.tsx` / `settings/**` / `Welcome.tsx`（435）/ `onboarding/**` / `GearSearch.tsx` / `EquipmentDialog.tsx` / `DeliverMode.tsx` / `DetailPanel.tsx` / `useShortcuts.ts` / `Gallery.tsx` / `Lightbox.tsx` / `features/{projects,delivery,pickbook,cull,reliability,agent}/**` / `features/shell/{TitleBarWithModes,useShellMode,useShellMode.test,useCommandPalette}.ts(x)` / `lib/format.ts` / `lib/llmHint.ts` / `settings/llmText.ts` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `shared/{thumbs,llm,skins,types,filters,pick,quota,...}.ts` / `preload/index.ts` / `src/main/**` 其余全部 / `components/ui/*` 其余 / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `scripts/architecture-baseline.json` / `package.json` / `package-lock.json` / `tsconfig.json` / `build.yml` / `build-mac.yml` / `README*`；`CURRENT_SCHEMA = 12`。
- **例外（允许且仅允许）**：`zh-CN.ts` / `en-US.ts` 入口 + 8 个新分片；`shared/menu.ts`；`main/{platform,index,ipc}.ts`；`components/{TitleBar,HelpDialog,LibrarySwitcher,Sidebar,Toolbar,AppDialogHost,Logo,ContextMenu}.tsx`；`features/shell/ModeTabs.tsx`；`features/palette/{paletteItems.ts,CommandPalette.tsx,paletteItems.test.ts}`；`lib/{errorHint.ts,errorHint.test.ts,i18n.ts,i18n.test.ts}`；`features/update/UpdatePill.tsx` + 删除 `features/update/copy.ts`；`components/ui/{Field,Modal,Select}.tsx`；`shared/i18n/i18n.test.ts`；新增 `main/platform.test.ts` / `shared/menu.test.ts`；`scripts/check-screenshots.mjs`；基线 PNG / `manifest.json` / `scripts/i18n-baseline.json`。
- 中文基线 `tests/visual/baseline/` 现有 25 张 PNG（含 07）0 diff。

### 3.4 截图机制：脚本选择器本地化 + `07` 英文化 + 新增 `26-help-dialog`

- **为什么脚本必须改**：整条流程在 `--locale en` 下全跑（只挑 `EN_SCENE_IDS` 截图），外壳英文化后下面 8 类选择器 / 文案断言会超时：
  1. `input[placeholder*="搜索文件名"]`（3 处：空图库就绪 / 导入后 / 注入后）→ 改 `input[data-search-input]`（Toolbar 的 `SearchInput` 已带该属性，语言无关）；
  2. `document.body.innerText.includes('已选 2 张')` → `includes(${js(tpl('shell.toolbar.selected', { count: 2 }))})`；
  3. `document.querySelector('button[title="把选中的照片生成一个能直接点开的浏览页"]')` → `[...document.querySelectorAll('button')].find((b) => b.title === ${js(DICT['shell.toolbar.exportPickTitle'])})`；
  4. `button[title="取消选择"]`（4 处：13 之后清选区 click + waitFor、灯箱退出后 click + waitFor）→ `button[title="${DICT['shell.toolbar.clearSelection']}"]`（Node 侧模板插值，值无 `"`）；
  5. `button[title="更多操作"]` → `button[title="${DICT['shell.sidebar.moreActions']}"]`；
  6. 更多菜单项 `b.textContent.trim() === '设置'`（2 处）→ `=== ${js(DICT['shell.sidebar.more.settings'])}`；
  7. `aside button` 的 `includes('选片交付')` → `includes(${js(DICT['shell.sidebar.nav.delivery'])})`；
  8. `nav[aria-label="主导航"] button[data-mode="library|cull|deliver"]`（5 处）→ `nav button[data-mode="…"]`（`data-mode` 唯一，语言无关）；`document.querySelector('#pairing-title')…querySelector('button[aria-label="关闭"]')` → `button[aria-label="${DICT['common.close']}"]`。
  - 其余仍为中文的选择器（`适应窗口` / `下一张` / 详情面板 `title="关闭"` / PickExportDialog `取消` / `'还没有项目'` / `'未分组 24 张'` / `'这 24 张里：'` / `'进入挑片台'` / `'去配对'` / `'粘贴反馈'` / `'解析'` / `'要的 3 张'` 等）属 6-G 未迁范围，**0 改动**。
- **`SCENES`**：
  - `07-command-palette` 加 `en: true`；`state` 微调为：`空查询：模式 3 项 + 动作 9 项，高亮第一项「切到图库」（英文基线为 Switch to Library）`；
  - 末尾追加 `26-help-dialog`（`en: true`）：`description: '帮助弹窗（使用说明：三分钟上手 / 常用快捷键 19 行 / 大图说明 / 常见问题 5 组）'`；`state: '07-command-palette 后（命令面板仍开着）在输入框填入「打开帮助」（en: Open help）→ 列表只剩唯一一项 → Enter 执行 → 帮助弹窗打开：标题「使用说明」+ 三分钟上手 3 条 + 常用快捷键 19 行（含 {mod} 模板：mac ⌘ / 其他 Ctrl）+ 大图说明段 + 常见问题 5 组 + 底部「在浏览器中打开完整文档 ↗」「关闭」；截图后 Esc 关闭'`（**以实拍 PNG 为准微调**）；
  - `EN_SCENE_IDS` 自动变为 `{01, 05, 07, 08, 18, 19, 21, 22, 23, 24, 25, 26}`（12 个）。
- **流程（07 截图之后、原「Esc 关闭并切到挑片台」之前插入；原 09 → 25 顺序不变）**：
  ```js
  // 26：命令面板输入框填入「打开帮助」→ 列表只剩 1 项 → Enter 打开帮助弹窗
  await cdp.eval(`(() => {
    const input = document.querySelector('[data-command-palette] input[role="combobox"]')
    if (!input) return false
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(input, ${js(DICT['shell.palette.item.help'])})
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  await waitFor(
    cdp,
    `(() => {
      const rows = [...document.querySelectorAll('[data-command-palette] [role="option"]')]
      return rows.length === 1 && rows[0].textContent.trim() === ${js(DICT['shell.palette.item.help'])}
    })()`,
    '命令面板只剩「打开帮助」一项'
  )
  await pressKey(cdp, 'Enter', 'Enter', 13)
  await waitFor(cdp, `!!document.querySelector('#help-title')`, '帮助弹窗打开')
  await waitFor(
    cdp,
    `(document.querySelector('#help-title')?.textContent ?? '').includes(${js(DICT['shell.help.title'])})`,
    '帮助弹窗标题'
  )
  await waitStableText(cdp, 300, 4000)
  await mouseMoved(cdp) // 或用现有 Input.dispatchMouseEvent 写法把鼠标移到 (VIEWPORT.width / 2, 8)
  await settle(cdp, 300)
  if (shouldCapture('26-help-dialog')) {
    captured.set('26-help-dialog', await screenshot(cdp, '26-help-dialog'))
  }
  await pressEscape(cdp)
  await waitFor(cdp, `!document.querySelector('#help-title')`, '帮助弹窗关闭')
  step('场景 26-help-dialog 完成，Esc 关闭帮助并切到挑片台')
  ```
  （07 的 `state` 里 `07` 截图后原有 `pressEscape` 等待段保留原样即可——此时面板已被 Enter 的执行关闭，`waitFor(!palette)` 立即为真。）
- **中文新基线**：`node scripts/check-screenshots.mjs --update --scene 26-help-dialog` 生成 `tests/visual/baseline/26-help-dialog.png`（`manifest.json` 变 26 条；**不重录 01–25**）；`npm run check:screenshots` → **26 场景 0 差异**（旧 25 张 PNG 0 diff；`13` 允许既有日期差异）。
- **英文基线**：`npm run update:screenshots:en` → `baseline-en/` **12 场景**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26 + `manifest.json` `locale: "en-US"`）；`npm run check:screenshots:en` → **12 场景 0 差异**。人工复核要点：
  - `07-command-palette.png`：英文命令面板 —— 分组 `Mode` / `Actions`，标题 `Switch to Library` / `Switch to Cull` / `Switch to Deliver` / `Open settings` / `Import photos…` / `Refresh library` / `Switch library…` / `Back up library` / `Export photo list` / `Auto backup settings` / `Gear and kits` / `Open help`，占位符 `Search modes, actions or photos…`，底栏 `↑↓ to select · ↵ to run · Esc to close`；背景顶栏 `Framepick  File  Settings  Help` + `Library / Cull / Deliver` + 英文侧栏 / 工具栏；无残留中文。
  - `26-help-dialog.png`：标题 `User guide`、`Get started in three minutes` 3 条、`Keyboard shortcuts` 19 行（Windows/Linux 运行为 `Ctrl + A` 等；行动作英文）、大图说明段、`FAQ` 5 组、底部 `Open the full guide in your browser ↗` / `Close`；**无残留中文、弹窗内无横向滚动条 / 裁切**（长动作允许换行；若撑破优先微调 en 译文并同步分片）。
  - `05` / `18`–`25` 重录后背景顶栏 / 侧栏 / 工具栏为英文（`Framepick` / `File` / `Settings` / `Help`；`Library` / `Cull` / `Deliver`；侧栏 `All photos` / `Portrait` / `Missing files` / `Import errors` / `Trash` / `Folders` / `Tags` / `Smart folders` / `Tools` 等）；设置弹层内容英文与前批一致；无残留中文、无溢出。
  - `01` / `08`（欢迎页）：若界面含外壳顶栏则随译文更新，不含则与 6-E 基线 0 差异；按实拍在交付说明记录。
- **维护注记（写入归档观察）**：`26-help-dialog` 依赖 07 场景结束时命令面板仍处于打开 + 空查询状态（在 07 采集后立即执行）；未来调整 07 流程需同步；英文 12 场景全量重录后以新基线为准。

### 3.5 `check:i18n` 基线下调

- 末尾 `node scripts/check-i18n.mjs --update` 只降：
  - **移出 17 个文件（340 行）**：`shared/menu.ts` 13、`main/platform.ts` 7、`TitleBar.tsx` 2、`ModeTabs.tsx` 6、`HelpDialog.tsx` 37、`LibrarySwitcher.tsx` 16、`Sidebar.tsx` 104、`Toolbar.tsx` 111、`AppDialogHost.tsx` 2、`Logo.tsx` 1、`ContextMenu.tsx` 1、`features/palette/paletteItems.ts` 28、`CommandPalette.tsx` 5、`features/update/copy.ts` 4（已删除）、`ui/Field.tsx` 1、`ui/Modal.tsx` 1、`ui/Select.tsx` 1；
  - **留基线但下降**：`main/ipc.ts` 93 → 约 40（保留 4 条 `log`、内容数据目录与文件名 4 处、`'未知渲染异常'` 兜底，及掩码统计含的注释行）、`main/index.ts` 11 → 10、`lib/errorHint.ts` 11 → 4（关键词匹配模式行，非文案）；
  - 持平：`paletteItems.test.ts` 34、`errorHint.test.ts` 25、其余 6-E 文件不动；
  - 新文件（8 分片、`platform.test.ts`、`menu.test.ts`）0 中文不进基线（分片在 `src/shared/i18n/` 目录内被 I3 排除）→ 预期约 **237 文件 / 约 3,780 行**（以实际为准；`git diff` 只应删除 / 变小）。
- `npm run check:i18n`（I1 1026/1026、I2 0、I3 未超）+ `node scripts/check-i18n.mjs --self-test` 通过。

### 3.6 测试矩阵（文件 99 → 101；用例 726 → ≥733）

| 文件 | 改动 |
| --- | --- |
| `src/shared/i18n/i18n.test.ts` | key 数 593 → **1026**（导入路径不变；其余 0 改动） |
| `paletteItems.test.ts` | 既有 8 用例 0 改动（默认 `getLocale()` = zh-CN）；**+2 英文用例**：① `builds English titles and keywords for en-US`：`buildPaletteItems(makeContext({ locale: 'en-US' }))` 12 项，模式 / 动作 title 等于 `translate('en-US', 'shell.palette.item.*')`，`query: 'sakura'` 的照片项 title 等于 `translate('en-US', 'shell.palette.item.photoSearch', { query: 'sakura' })`；`filterPaletteItems(items, 'CSV')` → `['action-export-csv']`、`filterPaletteItems(items, 'gear')` → `['action-equipment']`、`filterPaletteItems(items, 'backup')` → `['action-backup', 'action-auto-backup']`、`filterPaletteItems(items, 'Gear')` 同样命中；中文关键词在 en 下不再命中（`filterPaletteItems(items, '设置')` 为空）；② `resolves palette group label keys in both locales`：`PALETTE_GROUP_LABEL_KEY` 3 个 key 在 zh / en 均非空且 zh ≠ en；中文行保持 34（新用例无裸中文） |
| `src/renderer/src/lib/errorHint.test.ts` | 既有 9 用例 0 改动；**+1 英文用例** `returns English hints when locale is en-US`：`friendlyError('EACCES: permission denied', 'en-US')` 含 `No permission`；`friendlyError('ENOSPC: no space left on device', 'en-US')` 含 `Not enough disk space`；`friendlyError('模型下载失败：404', 'en-US')` 含 `Model download failed`；`friendlyError('请求失败：ECONNRESET', 'en-US')` 含 `Cannot reach the service`；`explainError(new Error("Error invoking remote method 'import:paths': Error: 无法解码 HEIC（系统缺少 HEVC 图像扩展）"), 'en-US')` 含 `HEIF Image Extensions`；`friendlyError('下载已取消', 'en-US')` === `'下载已取消'`；`friendlyError('boom', 'en-US')` === `'boom'`；中文行保持 25（新用例无裸中文） |
| `src/renderer/src/lib/i18n.test.ts` | `documentStub` 加 `title: ''`；现有「writes html lang and localStorage cache…」用例补断言：`setLocale('zh-CN')` 后 `documentStub.title === '拾帧'`、`setLocale('en-US')` 后 `'Framepick'`（其余 0 改动） |
| **新增** `src/main/platform.test.ts`（2 用例，英文、无裸中文、≤70 非空） | `vi.mock('electron', () => ({ app: { getName: () => 'Framepick' }, BrowserWindow: {}, Menu: { buildFromTemplate, setApplicationMenu } }))`（`vi.hoisted` 捕获 mock）；① `builds localized top-level menus from the shared menu source`：`installAppMenu('zh-CN')` 与 `installAppMenu('en-US')`，顶层 label 等于 `['shell.menu.file','shell.menu.settings','shell.menu.help']` 的 `translate(locale, …)`，`file` 子菜单首项 label = `translate(locale,'shell.menu.importFiles')` 且 `accelerator: 'CmdOrCtrl+O'`，`app.quit` 项 `role: 'quit'` + `label: translate(locale,'shell.menu.quit')`，且 zh 与 en 的顶级 label 不同；② `adds the hidden mac edit menu with localized labels on darwin`：`Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true })` → `vi.resetModules()` → 动态 `import('./platform')` → `installAppMenu('en-US')`：模板 [0] `role: 'appMenu'`，[1] `visible: false`、`label: translate('en-US','shell.menu.edit')`、submenu 含 `{ type: 'separator' }` 与 `undo/redo/cut/copy/paste/selectAll` 的 `translate('en-US','shell.menu.*')` 标签；finally 恢复原 `process.platform` |
| **新增** `src/shared/menu.test.ts`（2 用例，英文、无裸中文、≤45 非空） | ① `keeps section ids and resolves every label key in both locales`：分区 id 顺序 `['file','settings','help']`；每分区 `labelKey` 与每个非 `'---'` 项的 `labelKey` 在 `zh-CN` / `en-US` 下 `translate` 非空；② `keeps item ids, accelerators and edit commands unchanged`：item id 顺序 `['import.files','import.folder','library.switch','app.quit','settings.open.appearance','settings.open.llm','settings.open.semantic','settings.open.storage','app.about','app.help']`、`import.files` 的 `CmdOrCtrl+O`、`settings.open.appearance` 的 `CmdOrCtrl+,`、`EDIT_COMMANDS` 6 项不变 |

- 完成条件：`npm test` 全过、**101 文件 / ≥733 用例**（报实际）。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典与分片**：新增 4 对纯数据分片 `zh|en/{shell,sidebar,toolbar,dialogs}.ts`（无任何 import、各 ≤170 非空；`zh` `as const`、`en` 普通对象）；`zh-CN.ts` / `en-US.ts` 只加 `.ts` 后缀 import 与 spread；既有 593 key 0 改动；新增 433 key 与 §3.1 四张表逐字一致（总 **1026**）；zh 值 = 现有源码字面量（含 `shell.help.notes` 的 `。 人像` 单空格、`kw.*` 逗号分隔、`sc.*.key` 的 `{mod}`）；zh / en 占位符同集合；en 无 CJK、无撇号、无中文标点；`i18n.test.ts` 1026；`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1026。
2. **菜单与主进程**：`shared/menu.ts` 改 `labelKey`（13 处，`EDIT_COMMANDS` / id / accelerator 不变）；`installAppMenu(locale)` 按 locale 翻译 3 分区 + 10 项 + mac 隐藏编辑菜单 7 项；`main/index.ts` 窗口 `title` 与 `installAppMenu` 调用传当前 locale（+2 import）；`settings:language:save` 单行内重装菜单 + `setTitle`；`main/index.ts` 其余（日志 / MCP 提示）与 `main/` 其他文件 0 diff。
3. **系统对话框**：`main/ipc.ts` 52 处用户可见文本改 `tr('dialog.*')`（15 类 open/save 标题、5 类过滤器名、备份 / 恢复 3 组 askDialog、14 条报错 + 选片默认标题），`imageFilters()` 替换 `IMAGE_FILTERS`；`askDialog` 兜底默认 `dialog.gotIt` / `dialog.cancel` / `dialog.confirm`；不迁项（4 条 log、`粘贴图片` / `截图-…` / `网页图片`、`'未知渲染异常'`、`'JSON'` / `'ZIP'`）保持原样并在交付说明列出；非空 ≤1599（只降不涨）。
4. **渲染层外壳 ①**：`TitleBar`（`app.name`、`shell.library.switch`、菜单 `shell.menu.*`）、`ModeTabs`（`shell.mode.*` + `shell.modeTabs.*`）、`HelpDialog`（`shell.help.*` 19×2 键对 + 5×2 FAQ + quickStart + notes + openDocs；`{ mod: modLabel }`）、`paletteItems`（`PALETTE_GROUP_LABEL_KEY`、`locale?: Locale` 默认 `getLocale()`、12 项 title/keywords/photoSearch）、`CommandPalette`（palette chrome + `PALETTE_GROUP_LABEL_KEY`）、`LibrarySwitcher`（17 key）、`ContextMenu`、`Logo`、`AppDialogHost`（`dialog.cancel/confirm`）、`UpdatePill`（`shell.update.*`）+ `features/update/copy.ts` 已删除且 `grep -rn "UPDATE_COPY\|update/copy" src` 0 命中；DOM / 类名 / 交互 / aria 位置不变；行数在 §3.3 上限内。
5. **渲染层外壳 ②**：`Sidebar.tsx` 111 key 全量 `t()`（`DirRows` / `Sidebar` 各 `useI18n()`；`photoNav` label/title；`menu.kind` 本地化 + `deleteKind`；文件夹 title 1 行模板 `{name}{note}`；`shell.library.switch` 复用）；`Toolbar.tsx` 120 key 全量 `t()` + `common.save`（`semanticTitle` 三分支；`filter.clear` 模板；`FilterSelect` 由父级传已译 label/options/title）；**非空 `Sidebar` ≤1449、`Toolbar` ≤922（只降不涨）**；两文件无裸中文残留（CJK 行 0，`--update` 移出基线）。
6. **errorHint 与小件**：`errorHint.ts` 5 个 `hintKey` + `friendlyError` / `explainError` 默认 `locale = getLocale()`（既有调用点 0 diff）；`lib/i18n.ts` 的 `setLocale` 同步 `document.title`；`ui/Field`（`common.toggleOff/On`）/ `ui/Modal`（`common.close`）/ `ui/Select`（`common.pleaseSelect`）三处改 `t()`，各文件 CJK 行归零。
7. **测试**：`i18n.test` 1026；`paletteItems.test` +2 英文用例（中文行 34 持平）；`errorHint.test` +1 英文用例（中文行 25 持平）；`lib/i18n.test` 补 `title` 断言；新增 `main/platform.test.ts` 2 用例与 `shared/menu.test.ts` 2 用例（英文、无裸中文）；`npm test` **101 文件 / ≥733 用例**全过（报实际）。
8. **截图脚本**：8 类中文外壳选择器 / 断言改 `DICT` / `tpl` / `data-search-input` / `nav button[data-mode]`（§3.4 清单）；`07-command-palette` 加 `en: true` + `state` 微调；新增 `26-help-dialog`（`en: true`）及 07 后插入的流程（填帮助标题 → 唯一项 → Enter → `#help-title` → 截图 → Esc 关闭）；`--locale en --scene 07-command-palette|26-help-dialog` 合法；`EN_SCENE_IDS` 为 12 个（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）。
9. **中文基线 26 场景**：新增 `tests/visual/baseline/26-help-dialog.png`（单场景 `--update --scene 26-help-dialog` 生成，旧 25 张 PNG 0 diff）；`manifest.json` 26 条；`npm run check:screenshots` **26 场景 0 差异**（`13` 允许既有日期差异）。
10. **英文基线 12 场景**：`baseline-en/` 含 `01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26` 十二张 PNG + `manifest.json` 12 条（`locale: "en-US"`）；`npm run check:screenshots:en` **12 场景 0 差异**；人工复核 07 / 26 与 05 / 18–25 背景外壳：英文完整、无残留中文、无横向溢出 / 裁切（26 弹窗内允许换行、不得横向滚动）；01 / 08 重录差异（若含外壳）按实拍记录。
11. **守卫与行数**：`npm run check:i18n` 通过（I1 **1026/1026**、I2 0、I3 未超；基线经 `--update` 只降，报实际，预期约 237 文件 / 约 3,780 行）；`--self-test` 通过；`check:architecture` 绿（**319** 非测试文件、快照 29 不上调、分片均 ≤170、`Sidebar` / `Toolbar` / `ipc.ts` 不上涨）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
12. **边界与交付**：§3.3 的 0 diff 清单全部成立（例外仅列出的文件）；零新依赖（`package*.json` 无 diff）；`check-i18n.mjs` / `shared/i18n/index.ts` / `intl.ts` 0 diff；`CURRENT_SCHEMA = 12`；交付说明含 commit hash、文件、行数前后、测试数（101 / ?）、中文 26 场景与 `26-help-dialog.png` 字节、英文 12 场景与人工复核结论（含 01 / 08 差异说明）、`i18n-baseline.json` 前后（254/4182 → ?）、走查记录（`--locale en` 实机 07 / 26 英文截图 + 中文 26 场景 0 差异）；一个 commit（「批次 6-F」）；不建 `v*` tag、不 push、不归档。观察如实上报：`libraries.ts` 等主进程数据层 message 英文下仍中文（留 6-H）、`GearSearch` / `DeliverMode` 等留 6-G、`src/preload/index.ts` 异常日志标签、`ui/Field` 等默认文案对英文设置页的影响（05 等 en 基线已重录覆盖）。

---

## ⑤ 与宪章的对应

- I 边界透明：外壳只换文案来源（`t()` / `translate(locale, …)`），不改 DOM 结构 / 交互 / 布局；`src/main/**` 例外仅 `platform.ts` / `index.ts` / `ipc.ts` 三处文案与菜单重装；6-G / 6-H 范围全部 0 diff；`features/update/copy.ts` 清零删除。
- II 用户数据：不改图库 / 索引 / `config.json` / `lunaris:*`；`EDIT_COMMANDS` / 菜单 id / accelerator / `role` 逻辑不变；系统对话框按钮顺序 / 默认项 / cancelId 不变；`IMAGE_FILTERS` 扩展名列表不变。
- III 迁移：不改 schema（12）；无 DB 迁移；既有配置原样可读；`getLanguageState()` 语义不变。
- IV 验证：字典 1026 key（4 对新分片各 ≤170，入口 `.ts` 后缀导入 + `build` 验证）+ `platform.test` / `menu.test` / `paletteItems` / `errorHint` / `lib/i18n` 新增用例 + 中文 26 场景 0 差异（旧 25 张 PNG 0 diff）+ 英文 12 场景基线（含 07 / 26 与外壳背景人工复核）+ `check:i18n` 基线只降 + `Sidebar` / `Toolbar` / `ipc.ts` 快照不涨。
- V 本地优先：零依赖、零网络变化；英文截图仍仅本地必跑。
