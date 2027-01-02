# Delta 规格 · i18n（localize-shell-chrome）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-F · i18n 外壳）。字典 593 → **1026 key**（新增 433：`shell` 分片 153 + `sidebar` 分片 111 + `toolbar` 分片 120 + `dialogs` 分片 49），**新增 4 对纯数据分片** `zh|en/{shell,sidebar,toolbar,dialogs}.ts`（各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；`shared/menu.ts` 改 `labelKey`、主进程 `installAppMenu(locale)` 按 locale 翻译并随切语言重装、窗口标题跟随；`main/ipc.ts` 系统对话框 / 用户可见报错走 `tr('dialog.*')`；`errorHint` 的 `hintKey` + 默认 locale 参数；`paletteItems` 关键词双语别名 + `locale?: Locale`；新截图场景 `26-help-dialog`、`07-command-palette` 英文化（英文基线 10 → **12 场景**）；`check:i18n` 基线预期 254 文件 / 4,182 行 → 约 237 文件 / 约 3,780 行。

---

## ADDED Requirements

### Requirement: 字典分片第二批（`shell` / `sidebar` / `toolbar` / `dialogs` 四对纯数据分片）

- **结构**：`src/shared/i18n/zh/{shell,sidebar,toolbar,dialogs}.ts`（`export const zhShell / zhSidebar / zhToolbar / zhDialogs = { … } as const`，153 / 111 / 120 / 49 key，按 proposal §3.1 表 A–D 顺序）与 `en/{shell,sidebar,toolbar,dialogs}.ts`（`enShell` / `enSidebar` / `enToolbar` / `enDialogs`，普通对象字面量，键序一一对应）；分片文件**无任何 import、无运行时代码**；既有 593 key 与 `common` / `settings-ai` / `settings-data` 分片 0 改动。
- **入口**：`zh-CN.ts` 新增 4 个 `.ts` 后缀 import 并在 `zhCN` spread（`...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs`）；`en-US.ts` 同样加 4 个 import 与 spread；`index.ts` / `i18n.test.ts` / `scripts/check-i18n.mjs` / `scripts/check-screenshots.mjs` 的导入路径与加载方式不变。
- **上限**：4 对分片各 ≤170 非空（R3 350 上限不放宽）；`zh-CN.ts` ≤14 / `en-US.ts` ≤24 非空。
- **范围**：非测试源码 312 → **319**（+8 分片，−`features/update/copy.ts`；新增 2 个测试文件不计）。

#### Scenario: 入口组合与运行时加载

- **WHEN** Node 22 执行 `await import('./src/shared/i18n/zh-CN.ts')` 与 `en-US.ts`
- **THEN** `Object.keys(zhCN).length === 1026`、`Object.keys(enUS).length === 1026`，key 集合一致；`zhCN['shell.help.title'] === '使用说明'`、`enUS['shell.help.title'] === 'User guide'`；`zhCN['dialog.pick.library'] === '选择图库文件夹'`
- **WHEN** `npm run check:architecture` / `npm run build`
- **THEN** 入口与 8 个新分片均 ≤170 非空，非测试源码 319，快照 29 不变，`.ts` 后缀分片导入在 electron-vite 主进程与渲染层 bundle 中均可解析

### Requirement: 字典第六批 key（外壳 chrome 433 key）

- 全量以 proposal §3.1 表 A–D 为准：A `shell`（`common.*` 6 / `shell.menu.*` 20 / `shell.mode.*` 3 / `shell.modeTabs.*` 4 / `shell.help.*` 57 / `shell.palette.*` 33 / `shell.library.switch` 1 / `shell.librarySwitcher.*` 17 / `shell.contextMenu.*` 1 / `shell.update.*` 6 / `error.hint.*` 5）；B `shell.sidebar.*` 111；C `shell.toolbar.*` 120；D `dialog.*` 49。
- 硬性口径：zh 值 = 迁移前源码字面量逐字（含 `…` `：` `「」` `·` `——` `（` `≥` `★` `⇄` `⌘` `↑↓` `↵` `↗` 与反引号）；三处特殊口径：① `shell.help.notes` zh 的 `移动焦点。` 与 `人像工作台` 之间 1 个空格（JSX 折行合并结果）；② `shell.toolbar.semanticTitleActiveProgress` `（已索引 {indexed}/{total}），` 无前导空格、与 `semanticTitleActive` 为两条完整模板；③ `shell.palette.kw.*` 以英文逗号 `,` 分隔存储（`split(',')` 还原，保留 `auto backup` 多词别名）。占位符 zh / en 同集合；en 无 CJK、无撇号、无中文标点；可能为 1 的计数名词用 `photo(s)` / `candidate(s)`。
- 命名：`common.*`（`save` / `close` / `closeEsc` / `pleaseSelect` / `toggleOn` / `toggleOff`）；`shell.menu.*`（分区 + 菜单项 + mac 编辑菜单 7 项）；`shell.help.sc.<name>.{key,action}`（19 对）；`shell.help.faq.<id>.{q,a}`（5 对）；`shell.palette.{group,item,kw}.*`；`shell.sidebar.*`；`shell.toolbar.*`；`dialog.{pick,save,open,filter,backup,restore,error}.*`；`error.hint.*`。
- 同值不同 key（不合并）：`shell.library.switch`（`切换图库`）≠ `shell.menu.switchLibrary`（`切换图库…`）；`shell.menu.userGuide` 与 `shell.help.title` 同值；`dialog.cancel/confirm` 同时给 `AppDialogHost` 与 `main/ipc.ts`；`shell.sidebar.nav.errors` 与 `shell.toolbar.errors` 同值。

#### Scenario: 双语取值

- **WHEN** `translate('zh-CN', 'shell.toolbar.selected', { count: 2 })` / `translate('en-US', 'shell.toolbar.selected', { count: 2 })`
- **THEN** `已选 2 张` / `2 selected`
- **WHEN** `translate('zh-CN', 'shell.help.sc.selectAll.key', { mod: '⌘' })` / `translate('en-US', 'shell.help.sc.selectAll.key', { mod: 'Ctrl' })`
- **THEN** `⌘ + A` / `Ctrl + A`
- **WHEN** `translate('en-US', 'shell.palette.kw.switchLibrary').split(',')`
- **THEN** 含 `switch`、`library`、`open library`、`libraries`
- **WHEN** `translate('zh-CN', 'shell.help.notes')`
- **THEN** 含 `移动焦点。 人像工作台`（一个空格），并保留 1 个反引号字符 `` ` ``

### Requirement: 菜单 `labelKey` 与主进程按 locale 翻译（`shared/menu.ts` / `main/platform.ts` / `main/index.ts`）

- `shared/menu.ts`：`import type { MessageKey } from './i18n'`；`MenuAction.label` / `MenuSection.label` → `labelKey: MessageKey`；`MENU_SECTIONS` 13 处 `labelKey`（3 分区 `shell.menu.{file,settings,help}` + 10 项 `shell.menu.{importFiles,importFolder,switchLibrary,quit,appearance,llm,semantic,storage,about,userGuide}`）；`id` / `accelerator` / `'---'` / `EDIT_COMMANDS` 不变。
- `main/platform.ts`：`import { translate, type Locale } from '../shared/i18n'`；`MAC_EDIT_MENU` 移入 `installAppMenu(locale: Locale)` 内部（7 处 `translate(locale, 'shell.menu.{edit,undo,redo,cut,copy,paste,selectAll}')`）；分区 / 项标签 `translate(locale, section.labelKey)` / `translate(locale, entry.labelKey)`；模板结构（mac：`appMenu` + 隐藏编辑菜单 + 3 分区；非 mac：3 分区）、`ROLE_BY_ID` / `sendMenuAction` / `modLabel` / `altLabel` / `dataDirHint` 不变。
- `main/index.ts`：`title: translate(getLanguageState().locale, 'app.name')`；`installAppMenu(getLanguageState().locale)`；日志文本与 `--mcp` 终端提示 0 改动。
- `main/ipc.ts` 的 `settings:language:save`（单行写法）：`saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state`。
- 新增 `src/main/platform.test.ts`（2 用例，英文）：双语顶层 / 子项 label 与 mac 隐藏编辑菜单。

#### Scenario: 切换语言后原生菜单与窗口标题跟随

- **WHEN** 用户在设置里把语言切到 `English`（`settings:language:save`）
- **THEN** 原生应用菜单的顶级变为 `File / Settings / Help`，菜单项 `Import photos…` / `About Framepick` / `User guide` 等为英文；Windows 窗内 `TitleBar` 同步 `Framepick / File / Settings / Help`；窗口标题为 `Framepick`
- **WHEN** `installAppMenu('zh-CN')`
- **THEN** 顶级为 `文件 / 设置 / 帮助`，`file` 首项 `label: '导入照片…'`、`accelerator: 'CmdOrCtrl+O'`，`app.quit` 项 `{ role: 'quit', label: '退出' }`

### Requirement: 主进程系统对话框与用户可见报错（`main/ipc.ts`）

- `tr(key: MessageKey, params?)` 助手：`translate(getLanguageState().locale, key, params)`；`imageFilters()` 取代 `IMAGE_FILTERS` 常量（`name: tr('dialog.filter.rawPhotos')`）。
- 52 处 `tr('dialog.*')`：15 类 open / save 标题（`dialog.pick.*` / `dialog.save.*` / `dialog.open.importConfig` / `dialog.pick.exportTitle`）、5 类过滤器名（`dialog.filter.{rawPhotos,images,zip,csv,onnx}`）、备份 / 恢复 3 组 `askDialog`（`dialog.backup.*` / `dialog.restore.*` / `dialog.overwrite` / `dialog.gotIt`）、14 条用户可见报错（`dialog.error.*`）、`ui:confirm` 的 `confirmText`（`dialog.confirm`）；`askDialog` 系统兜底默认按钮 `dialog.gotIt` / `dialog.cancel` / `dialog.confirm`。
- **不迁**：`log.*` 文本 4 条、图库内容数据目录与文件名（`粘贴图片` / `` `截图-${stamp}.${image.ext}` `` / `网页图片`）、`'未知渲染异常'`（日志兜底）、`'JSON'` / `'ZIP'`（语言中立）；`src/main/**` 其余文件 0 diff（`libraries.ts` 等数据层 message 留 6-H）。
- `main/ipc.ts` 非空 ≤1599（只降不涨）。

#### Scenario: 英文系统对话框

- **WHEN** `--locale en`（config `language: 'en-US'`）触发 `library:pick`
- **THEN** 系统文件夹选择框标题为 `Choose a library folder`；`import:pickImages` 过滤器为 `Photos and RAW`；备份 `askDialog` 为 `Back up the entire library` / `Start backup`；恢复覆盖确认为 `Overwrite`；`library:open` 不存在目录报错 `The library folder does not exist`

### Requirement: `errorHint` 人话 `hintKey` + 默认 locale 参数

- `lib/errorHint.ts`：`HINTS` 改 `Array<{ keywords: string[]; hintKey: MessageKey }>`（`error.hint.{heic,noSpace,permission,modelDownload,network}`）；`friendlyError(raw: string, locale: Locale = getLocale())`、`explainError(error: unknown, locale: Locale = getLocale())`，命中规则返回 `translate(locale, rule.hintKey)`；`CANCEL_KEYWORDS`、5 组关键词（含中文匹配词）、`errorText` 不变；既有 186 处调用点 0 diff。
- `errorHint.test.ts` +1 英文用例（无裸中文）。

#### Scenario: 英文界面的错误人话

- **WHEN** `friendlyError('EACCES: permission denied', 'en-US')`
- **THEN** 含 `No permission to access this location`
- **WHEN** `friendlyError('下载已取消', 'en-US')` / `friendlyError('boom', 'en-US')`
- **THEN** 保持原文（取消不翻译、未知错误不吞）

### Requirement: 命令面板关键词双语别名（`paletteItems.ts` / `CommandPalette.tsx`）

- `PaletteContext` 加 `locale?: Locale`；`buildPaletteItems` 内 `const locale = ctx.locale ?? getLocale()`（既有中文用例 0 diff）。
- `PALETTE_GROUP_LABEL` → `PALETTE_GROUP_LABEL_KEY: Record<PaletteGroup, MessageKey>`（`shell.palette.group.*`）。
- 12 项标题 / 12 组关键词（以 `,` 分隔，`split(',')` 还原）+ 照片项 `shell.palette.item.photoSearch` `{ query }`；`CommandPalette` 用 `useI18n()` 取 `{ t, locale }`，`buildPaletteItems({ ...context, query, locale })`（`useMemo` 依赖含 `locale`），面板 chrome（标题 / 占位符 / 列表 aria / 空态 / 底栏）`t()`。
- `paletteItems.test.ts` 既有 8 用例 0 改动 +2 英文用例；`PALETTE_GROUP_LABEL` 旧导出删除（全仓 0 引用）。

#### Scenario: 英文命令面板

- **WHEN** `--locale en` 按 Ctrl+K
- **THEN** 分组 `Mode` / `Actions`；首项 `Switch to Library`（高亮），并含 `Switch to Cull` / `Switch to Deliver` / `Open settings` / `Import photos…` / `Export photo list` / `Gear and kits` / `Open help`；占位符 `Search modes, actions or photos…`；底栏 `↑↓ to select · ↵ to run · Esc to close`；输入 `gear` 命中 `Gear and kits`，输入 `backup` 命中 `Back up library` 与 `Auto backup settings`

### Requirement: 截图脚本选择器本地化 + `26-help-dialog` + 英文基线 12 场景

- `scripts/check-screenshots.mjs`：8 类依赖中文外壳的选择器 / 文案断言改 `DICT[...]` / `tpl(...)` / `input[data-search-input]` / `nav button[data-mode="…"]`（proposal §3.4 清单）；`07-command-palette` 加 `en: true` 并微调 `state`；新增 `26-help-dialog`（`en: true`），流程在 07 截图后：面板输入 `DICT['shell.palette.item.help']` → 仅剩 1 项 → Enter → `#help-title` 含 `DICT['shell.help.title']` → 截图 → Esc 关闭；`EN_SCENE_IDS` 12 个（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）。
- 中文基线：新增 `tests/visual/baseline/26-help-dialog.png`（`--update --scene 26-help-dialog`）；旧 25 张 PNG 0 diff；`manifest.json` 26 条（07 `state` 文本更新）；`check:screenshots` 26 场景 0 差异。
- 英文基线：`baseline-en/` 12 张 PNG + `manifest.json` 12 条（`locale: "en-US"`）；`check:screenshots:en` 12 场景 0 差异；人工复核 07 / 26 与 05 / 18–25 背景外壳无残留中文、无横向溢出。

#### Scenario: 英文全流程与 12 场景

- **WHEN** `npm run update:screenshots:en` 后 `npm run check:screenshots:en`
- **THEN** 12 场景 0 差异；`07-command-palette.png` 与 `26-help-dialog.png` 全英文；`05` / `18`–`25` 背景顶栏 / 侧栏 / 工具栏为英文；`npm run check:screenshots`（中文）26 场景 0 差异且旧 25 张 PNG（含 07）0 diff

---

## MODIFIED Requirements

### Requirement: 类型化字典（593 key → 1026 key；7 分片）

- 原：593 key；入口 + `zh|en/{common,settings-ai,settings-data}.ts` 三分片；非测试源码 312。
- 新：**1026 key**（追加 6-F 433）；入口 `zh-CN.ts`（≈10 非空）/ `en-US.ts`（≈18 非空）+ `zh|en/{common,settings-ai,settings-data,shell,sidebar,toolbar,dialogs}.ts` 七分片（新 4 片 153 / 111 / 120 / 49，均 ≤170 非空）；既有 593 key 0 改动；`i18n.test.ts` key 数 1026；非测试源码 319。

### Requirement: `check:i18n` 基线下调（254 文件 / 4,182 行 → 约 237 文件 / 约 3,780 行）

- `node scripts/check-i18n.mjs --update` 只降：移出 **17** 个文件（340 行：`shared/menu.ts` 13、`main/platform.ts` 7、`TitleBar` 2、`ModeTabs` 6、`HelpDialog` 37、`LibrarySwitcher` 16、`Sidebar` 104、`Toolbar` 111、`AppDialogHost` 2、`Logo` 1、`ContextMenu` 1、`paletteItems.ts` 28、`CommandPalette.tsx` 5、`features/update/copy.ts` 4（已删除）、`ui/Field.tsx` 1、`ui/Modal.tsx` 1、`ui/Select.tsx` 1）；留基线下降：`main/ipc.ts` 93 → 约 40、`main/index.ts` 11 → 10、`lib/errorHint.ts` 11 → 4；`paletteItems.test.ts` 34 / `errorHint.test.ts` 25 持平；新分片与新测试不进基线；以实际为准。

### Requirement: i18n 域硬约束（追加 6-F 条）

- **只迁外壳 chrome**：`shared/menu.ts`、`main/{platform,index,ipc}.ts`（三处文案与菜单重装）、`TitleBar` / `ModeTabs` / `HelpDialog` / `LibrarySwitcher` / `Sidebar` / `Toolbar` / `AppDialogHost` / `Logo` / `ContextMenu` / `features/update/{UpdatePill.tsx,copy.ts(删)}` / `features/palette/*` / `lib/{errorHint.ts,i18n.ts}` / `ui/{Field,Modal,Select}.tsx`；6-A–6-E 已迁文件、6-G / 6-H 范围（`App.tsx` / `GearSearch` / `DeliverMode` / `DetailPanel` / `useShortcuts` / 业务 copy 与弹窗 / `main/` 其余文件）0 diff；`shared/i18n/index.ts` / `intl.ts` / `scripts/check-i18n.mjs` / `scripts/check-architecture.mjs` / `architecture-baseline.json` 0 diff。
- **分片第二批**：R3 350 上限不放宽；4 对新分片无 import、各 ≤170 非空；入口 `.ts` 后缀导入；既有 593 key 逐字不动。
- **主进程不迁**：`main/ipc.ts` 的 `log.*`（4 条）、内容数据目录 / 文件名（`粘贴图片` / `截图-…` / `网页图片`）、`'未知渲染异常'`、`'JSON'` / `'ZIP'`；`main/index.ts` 日志与 `--mcp` 提示；`src/preload/index.ts` 异常日志标签；`libraries.ts` 等数据层 message 留 6-H。
- **快照只降不涨**：`Sidebar.tsx` ≤1449、`Toolbar.tsx` ≤922、`main/ipc.ts` ≤1599；快照 29 条不上调。
- **`errorHint` / `paletteItems` 默认参数**：`friendlyError` / `explainError` 默认 `locale = getLocale()`（调用点 0 diff）；`PaletteContext.locale?` 默认 `getLocale()`（中文用例 0 diff）；关键词匹配词保留中文（数据非文案）。
- **`26-help-dialog` 依赖 07 之后命令面板仍开且空查询**（记观察）；英文 12 场景全量重录后以新基线为准。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 4 对分片（`shell` 153 / `sidebar` 111 / `toolbar` 120 / `dialogs` 49，无 import、≤170 非空）+ 入口 spread；`node -e "import('./src/shared/i18n/zh-CN.ts')"` 读出 1026 key；既有 593 key 0 改动；新增 433 与 §3.1 表 A–D 逐字一致（含 `shell.help.notes` 单空格、`kw.*` 逗号分隔、`sc.*.key` 的 `{mod}`）；zh / en 占位符一致；en 无 CJK / 无撇号 / 无中文标点；`i18n.test.ts` 1026。
- [ ] `shared/menu.ts` 全 `labelKey`；`installAppMenu(locale)` 双语 + mac 隐藏编辑菜单；`main/index.ts` 传 locale + title；`settings:language:save` 重装菜单 + `setTitle`；`main/ipc.ts` 52 处 `tr('dialog.*')` + `imageFilters()` + 不迁项列出；`ipc.ts` 非空 ≤1599。
- [ ] 渲染层外壳全部 `t()`（TitleBar / ModeTabs / HelpDialog / palette / CommandPalette / LibrarySwitcher / Sidebar / Toolbar / AppDialogHost / Logo / ContextMenu / UpdatePill + 删 `update/copy.ts` / ui 三件套 / `lib/i18n.ts` title）；`Sidebar` ≤1449、`Toolbar` ≤922。
- [ ] `errorHint` 5 `hintKey` + 默认 locale 参数；`paletteItems` 双语关键词 + `locale?` + `PALETTE_GROUP_LABEL_KEY`。
- [ ] `platform.test.ts` 2 用例、`menu.test.ts` 2 用例、`paletteItems.test.ts` +2、`errorHint.test.ts` +1、`lib/i18n.test.ts` 补 title 断言；`npm test` 101 文件 / ≥733 用例。
- [ ] 截图脚本 8 类选择器本地化 + `07` `en: true` + `26-help-dialog` 流程；中文 26 场景（旧 25 PNG 0 diff）；英文 12 场景（`update:screenshots:en` + 人工复核 07 / 26 / 背景外壳）。
- [ ] `check:i18n` 基线只降（报实际文件 / 行数）；`check:architecture`（319 文件、快照 29 不上调）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 全绿。
