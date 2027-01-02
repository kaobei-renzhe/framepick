# 施工单 · localize-shell-chrome（批次 6-F · i18n 外壳：原生菜单 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 帮助弹窗 / 库切换器 / 系统对话框 / `errorHint` + 英文基线扩到 12 场景）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/i18n/spec.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 3 份 delta（`i18n` / `workspace-ux` / `platform-packaging`）；写入前先读现状：`src/shared/i18n/{zh-CN.ts,en-US.ts,i18n.test.ts}`、`src/shared/i18n/zh/{common,settings-ai,settings-data}.ts`、`src/shared/menu.ts`、`src/main/{platform.ts,index.ts,ipc.ts,language.ts}`、`src/renderer/src/components/{TitleBar.tsx,HelpDialog.tsx,LibrarySwitcher.tsx,Sidebar.tsx,Toolbar.tsx,AppDialogHost.tsx,Logo.tsx,ContextMenu.tsx}`、`src/renderer/src/components/ui/{Field.tsx,Modal.tsx,Select.tsx}`、`src/renderer/src/features/shell/{ModeTabs.tsx,useCommandPalette.ts}`、`src/renderer/src/features/palette/{paletteItems.ts,CommandPalette.tsx,paletteItems.test.ts}`、`src/renderer/src/features/update/{UpdatePill.tsx,copy.ts}`、`src/renderer/src/lib/{errorHint.ts,errorHint.test.ts,i18n.ts,i18n.test.ts}`、`scripts/check-screenshots.mjs`（`DICT` / `tpl` / `SCENES` / 流程 850–1708）、`scripts/check-i18n.mjs`、`scripts/check-architecture.mjs`（`NEW_FILE_LIMIT = 350` / `checkRatchet`）。
> 基线：HEAD = **`728b790`**（6-E 归档后）；工作区干净。实际：字典 593 key（`zh-CN.ts` 6 非空 / `en-US.ts` 10 非空）；`shared/menu.ts` 57 / `main/platform.ts` 69 / `main/index.ts` 329 / `main/ipc.ts` **1599（快照上限）** / `TitleBar.tsx` 116 / `ModeTabs.tsx` 63 / `HelpDialog.tsx` 121 / `LibrarySwitcher.tsx` 271 / `Sidebar.tsx` **1449（快照上限）** / `Toolbar.tsx` **922（快照上限）** / `AppDialogHost.tsx` 108 / `Logo.tsx` 96 / `ContextMenu.tsx` 239 / `UpdatePill.tsx` 60 / `update/copy.ts` 9 / `lib/errorHint.ts` 48 / `lib/i18n.ts` 41 / `ui/Field.tsx` 125 / `ui/Modal.tsx` 57 / `ui/Select.tsx` 165 / `paletteItems.ts` 163 / `CommandPalette.tsx` 174 / `paletteItems.test.ts` 127（中文行 34）/ `errorHint.test.ts` 78（中文行 25）/ `i18n.test.ts` 115 / `lib/i18n.test.ts` 72 / `check-screenshots.mjs` 1766 非空（1826 行）；非测试源码 **312** 文件、快照 29；测试 **99 文件 / 726 用例**；中文截图 **25 场景** + 英文基线 **10 场景**（01 / 05 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25）；`check:i18n` 基线 **254 文件 / 4,182 行**；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**zh 一字不改**（字典 zh 值与现有字面量逐字一致 → 中文既有 25 场景 0 差异）；新增 433 key 写 4 对纯数据分片（`shell` 153 / `sidebar` 111 / `toolbar` 120 / `dialogs` 49，各 ≤170 非空，入口只加 `.ts` 后缀 import + spread）；`shared/menu.ts` 改 `labelKey`；主进程 `platform.ts` / `index.ts` / `ipc.ts` 按 locale 翻译并随切语言重装菜单；渲染层外壳全量 `t()`；`Sidebar` ≤1449 / `Toolbar` ≤922 / `ipc.ts` ≤1599 **只降不涨**；不迁 6-G / 6-H 范围；新测试英文无裸中文；新依赖零。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`728b790`、工作区干净；记录行数（见上）；通读「开工前读」列出的文件；核对：
  - 3 个快照上限文件当前非空：`Sidebar.tsx` 1449 / `Toolbar.tsx` 922 / `main/ipc.ts` 1599（`node scripts/check-architecture.mjs` 应绿）；改完不得上涨；
  - `PALETTE_GROUP_LABEL` 仅 `CommandPalette.tsx` 引用；`UPDATE_COPY` 仅 `UpdatePill.tsx` 引用（`grep -rn "PALETTE_GROUP_LABEL\|UPDATE_COPY\|update/copy" src` 核对，测试无引用）；
  - `MENU_SECTIONS` / `EDIT_COMMANDS` 仅在 `main/platform.ts` 与 `TitleBar.tsx` 使用（无测试直接引用）；`shared/menu.ts` 目前无任何 import；
  - `HelpDialog.tsx` 第 99–100 行两行 JSX 文本（折行合并为 1 个空格）、`Toolbar.tsx` 第 199–201 行 `semanticTitle` 嵌套模板、`Sidebar.tsx` 第 420–422 行文件夹 title 三行折行（合并为 1 行的 −2 行空间）——按 proposal §3.1 / §3.2 口径处理；
  - `main/ipc.ts` 的 `IMAGE_FILTERS` 仅 L902 一处使用；`settings:language:save` 当前为单行写法（L1394）；L242 合并 import 行现状；
  - `scripts/check-screenshots.mjs` 中文外壳选择器位置：`input[placeholder*="搜索文件名"]`（3 处）、`'已选 2 张'`、`button[title="把选中的照片生成一个能直接点开的浏览页"]`、`button[title="取消选择"]`（4 处）、`button[title="更多操作"]`、更多菜单 `'设置'`（2 处）、`aside button` `'选片交付'`、`nav[aria-label="主导航"] button[data-mode=…]`（5 处）、配对页 Modal `button[aria-label="关闭"]`；
  - `lib/i18n.test.ts` 的 `documentStub` 仅 `{ documentElement: { lang } }`（要补 `title`）；
  - 不改代码；把核对结果写入交付说明。

## ① 字典分片与扩字典

- [ ] **T2 · 新增 4 对分片 + 扩字典（新增 433 key，总 1026 key）**：按 proposal §3.1 表 A–D 逐字写入：
  1. **新分片（无任何 import、无运行时代码）**：
     - `src/shared/i18n/zh/shell.ts`（`export const zhShell = { … } as const`，153 key：`common.*` → `error.hint.*`，顺序同表 A）；
     - `src/shared/i18n/zh/sidebar.ts`（`zhSidebar`，111 key，表 B）；`zh/toolbar.ts`（`zhToolbar`，120 key，表 C）；`zh/dialogs.ts`（`zhDialogs`，49 key，表 D）；
     - `src/shared/i18n/en/shell.ts`（`enShell`）/ `en/sidebar.ts`（`enSidebar`）/ `en/toolbar.ts`（`enToolbar`）/ `en/dialogs.ts`（`enDialogs`）：普通对象字面量（无 `as const`），键序与 zh 分片一一对应，值按表 en 列逐字写入；
     - zh 必须逐字一致（`…` `：` `「」` `·` `——` `（` `≥` `★` `⇄` `⌘` `↑↓` `↵` `↗` 与反引号）；三处特殊口径：`shell.help.notes` zh 的 `移动焦点。 人像工作台` 之间 1 个空格、`shell.toolbar.semanticTitleActiveProgress` `（已索引 {indexed}/{total}），` 无空格、`shell.palette.kw.*` 用英文逗号 `,` 分隔；en 无 CJK、无撇号、无中文标点（引号 `"…"`）；占位符同集合。
  2. **入口**：`zh-CN.ts` 加 4 个 `.ts` 后缀 import 并在 `zhCN` spread（`...zhCommon, ...zhSettingsAi, ...zhSettingsData, ...zhShell, ...zhSidebar, ...zhToolbar, ...zhDialogs`）；`en-US.ts` 同样加 4 个 import 与 spread；既有 593 key 与 6 个旧分片 0 改动；
  3. **测试**：`src/shared/i18n/i18n.test.ts` 的 `toHaveLength(593)` → `toHaveLength(1026)`；
  4. 自检：`node -e "import('./src/shared/i18n/zh-CN.ts').then(m => console.log(Object.keys(m.zhCN).length))"` → 1026；`node scripts/check-i18n.mjs` 的 I1 为 1026/1026（I2 在 T3–T8 代码未全部落位前会报未使用 key，属预期，T8 完成后应归零；I3 仍按旧基线通过）；`npx tsc --noEmit` 通过。

## ② 菜单与主进程

- [ ] **T3 · `shared/menu.ts` + `main/platform.ts` + `main/index.ts`**：按 proposal §3.2：
  - `shared/menu.ts`：`import type { MessageKey } from './i18n'`；`MenuAction` / `MenuSection` 的 `label` → `labelKey: MessageKey`；`MENU_SECTIONS` 3 分区 + 10 项 `labelKey`（§3.2 映射）；`id` / `accelerator` / `'---'` / `EDIT_COMMANDS` 不变；非空 ≤62；
  - `main/platform.ts`：`import { translate, type Locale } from '../shared/i18n'`；`MAC_EDIT_MENU` 移入 `installAppMenu(locale: Locale)` 内部（7 处 `translate(locale, 'shell.menu.*')`）；分区 / 项标签 `translate(locale, …labelKey)`；`role` 逻辑 / `sendMenuAction` / `dataDirHint` / `modLabel` / `altLabel` 不变；非空 ≤100；
  - `main/index.ts`：+`import { getLanguageState } from './language'`、+`import { translate } from '../shared/i18n'`；`title: translate(getLanguageState().locale, 'app.name')`；`installAppMenu(getLanguageState().locale)`；日志 / `--mcp` 提示 0 改动；非空 ≤336。
- [ ] **T4 · `main/ipc.ts` 系统对话框与用户可见报错（非空 ≤1599）**：按 proposal §3.2 逐行映射：
  - L71 加 `installAppMenu`；L242 合并导入行加 `translate` + `type MessageKey`；新增 `tr(key, params?)` 助手（2 行）；`IMAGE_FILTERS` 6 行 → `imageFilters()` 3 行（`tr('dialog.filter.rawPhotos')`），L902 调用改 `imageFilters()`；
  - 52 处 `tr('dialog.*')`（§3.2 逐行映射表全部落位：15 类 open/save 标题、5 类过滤器名、备份 / 恢复 askDialog、14 条报错 + `选片` 默认标题 + `ui:confirm` 的 `confirmText`）；`askDialog` 兜底默认改 `tr('dialog.gotIt')` / `tr('dialog.cancel')` / `tr('dialog.confirm')`；
  - `settings:language:save` 保持单行：`saveLanguage(value); const state = getLanguageState(); installAppMenu(state.locale); activeWindow()?.setTitle(translate(state.locale, 'app.name')); return state`；
  - **不迁**：4 条 `log.*`、`'粘贴图片'` / `` `截图-${stamp}.${image.ext}` `` / `'网页图片'`、`'未知渲染异常'`、`'JSON'` / `'ZIP'`；
  - `npm run check:architecture` 确认 `ipc.ts` ≤1599（预期净 −1；若超，把 `tr` 合并为 1 行或合并 import 行）。

## ③ 渲染层外壳

- [ ] **T5 · 标题栏 / 模式切换 / 帮助弹窗**：按 proposal §② / §3.2：
  - `TitleBar.tsx`（≤124）：`useI18n()`；`{t('app.name')}`；mac 图库按钮 `title={t('shell.library.switch')}`；顶级按钮与下拉项 `{t(entry.labelKey)}`；
  - `ModeTabs.tsx`（≤76）：`MODES` 改 `labelKey`（`shell.mode.*`）；`nav aria-label` `shell.modeTabs.navAria`；`CommandPaletteButton` `title` 按平台（`paletteTitleMac` / `paletteTitle`）+ `aria-label` `paletteAria`；
  - `HelpDialog.tsx`（≤170）：`SHORTCUTS` 19 对 `[keyKey, actionKey]`、`FAQS` 5 对 `[qKey, aKey]`；`t(keyKey, { mod: modLabel })` / `t(actionKey)`；标题 / 关闭（`common.close` / `common.closeEsc`）/ `quickStart` + 3 条 / `shortcutsSection`（图标后空格保留）/ `notes`（单条替换原两行 JSX 文本）/ `faq` / `openDocs`；React key 用 `keyKey` / `qKey`。
- [ ] **T6 · 命令面板 + 库切换器 + 错误人话**：
  - `paletteItems.ts`（≤182）：`PaletteContext.locale?: Locale`；`PALETTE_GROUP_LABEL_KEY`；`keywordsOf`；`buildPaletteItems` 内 `const locale = ctx.locale ?? getLocale()`；3 模式 + 9 动作改 `titleKey` / `keywordsKey`；照片项 `translate(locale, 'shell.palette.item.photoSearch', { query })`；`filterPaletteItems` 不变；
  - `CommandPalette.tsx`（≤190）：`const { t, locale } = useI18n()`；`buildPaletteItems({ ...context, query, locale })` + 依赖加 `locale`；aria / placeholder / 空态 / 分组 / 底栏 `t()`；
  - `LibrarySwitcher.tsx`（≤300）：17 个 `shell.library*` key（标题 `shell.library.switch`、`meta` 模板 `{ count, when: formatRelative(entry.lastOpened) }`、错误兜底 `result.message ?? t('shell.librarySwitcher.relocateFailed')`）；
  - `lib/errorHint.ts`（≤56）：`HINTS` 改 `hintKey`（5 个 `error.hint.*`）；`friendlyError(raw, locale: Locale = getLocale())` / `explainError(error, locale: Locale = getLocale())`；关键词数组 / `CANCEL_KEYWORDS` / `errorText` 不变。
- [ ] **T7 · `Sidebar.tsx`（≤1449 只降不涨）+ `Toolbar.tsx`（≤922 只降不涨）**：
  - `Sidebar.tsx`：`DirRows` 与 `Sidebar` 各加 `const { t } = useI18n()`（+2 行）→ 文件夹 title 原 3 行折行合并为 1 行 `t('shell.sidebar.folder.title', { name: folder.name, note: folder.note ? ` · ${folder.note}` : '' })`（−2 行）抵消；111 个 `shell.sidebar.*` 全量替换（`photoNav` label / title 用 `t(...)`；`kind` 存 `t('shell.sidebar.kind.tag')` / `t('shell.sidebar.kind.smart')`；删除项 `t('shell.sidebar.deleteKind', { kind: menu.kind })`；所有模板插值走 `{name}` / `{count}` 等）；L888 复用 `shell.library.switch`；
  - `Toolbar.tsx`：`const { t } = useI18n()`（+1 行，需合并 1 行短语句抵消）；120 个 `shell.toolbar.*` + 保存按钮 `common.save`；`semanticTitle` 三分支（`semanticTitleActiveProgress` / `semanticTitleActive` / `semanticTitle`）；排序 6 项、结果档位 3 项（label + hint）、筛选 4 组（label / 选项 / title）、计数（`countTop` / `count` / `showingTop` / `candidates`）、批量条、备注（含 `notePlaceholder` `{ count }`）、AI 按钮、`FilterSelect` 的 `t('shell.toolbar.filter.clear', { label })`；`COLOR_OPTIONS` 0 改动；
  - 两文件改完 `npm run check:architecture` 必须绿（非空不上涨）；`node scripts/check-i18n.mjs` 中两文件 CJK 行为 0。
- [ ] **T8 · 小件与窗口标题**：
  - `AppDialogHost.tsx`：`useI18n()`；默认按钮 `t('dialog.cancel')` / `t('dialog.confirm')`；
  - `Logo.tsx`：`useI18n()`；`'aria-label': t('app.name')`；
  - `ContextMenu.tsx`：`useI18n()`；`aria-label={t('shell.contextMenu.aria')}`；
  - `UpdatePill.tsx`：`useI18n()`；6 个 `shell.update.*` key 按 §② 表；删除 `import { UPDATE_COPY } from './copy'`；`git rm src/renderer/src/features/update/copy.ts`；`grep -rn "UPDATE_COPY\|update/copy" src` 0 命中；
  - `lib/i18n.ts`：`setLocale` 的 `typeof document !== 'undefined'` 分支加 `document.title = translate(locale, 'app.name')`（+1 行）；
  - `ui/Field.tsx`：`SwitchRow` 内 `const { t } = useI18n()` + `title={toggleTitle ?? (checked ? t('common.toggleOff') : t('common.toggleOn'))}`；`ui/Modal.tsx`：`const { t } = useI18n()` + `aria-label={t('common.close')}`；`ui/Select.tsx`：`const { t } = useI18n()` + `{current?.label ?? t('common.pleaseSelect')}`。

## ④ 测试

- [ ] **T9 · 测试改动**：按 proposal §3.6：
  - `src/shared/i18n/i18n.test.ts`：593 → **1026**（T2 已改，核对）；
  - `paletteItems.test.ts`：既有 8 用例 0 改动；+2 英文用例（`builds English titles and keywords for en-US` / `resolves palette group label keys in both locales`；无裸中文，中文行 ≤34）；
  - `errorHint.test.ts`：既有 9 用例 0 改动；+1 英文用例 `returns English hints when locale is en-US`（无裸中文，中文行 ≤25）；
  - `lib/i18n.test.ts`：`documentStub` 加 `title: ''` + 断言 zh `'拾帧'` / en `'Framepick'`；
  - **新增** `src/main/platform.test.ts`（2 用例，mock `electron`，mac 用 `Object.defineProperty(process, 'platform', …)` + `vi.resetModules()` + 动态 import，finally 还原；无裸中文）；
  - **新增** `src/shared/menu.test.ts`（2 用例，无裸中文）。

## ⑤ 截图、基线、回归与交付

- [ ] **T10 · 改 `scripts/check-screenshots.mjs`（1766 → ≤1860 非空）**：按 proposal §3.4：
  - **选择器本地化（8 类，必做）**：3 处 `input[placeholder*="搜索文件名"]` → `input[data-search-input]`；`'已选 2 张'` → `tpl('shell.toolbar.selected', { count: 2 })`；生成浏览页按钮 → 按 `DICT['shell.toolbar.exportPickTitle']` 找 title；4 处 `button[title="取消选择"]` → `DICT['shell.toolbar.clearSelection']`；`button[title="更多操作"]` → `DICT['shell.sidebar.moreActions']`；更多菜单 `'设置'` ×2 → `DICT['shell.sidebar.more.settings']`；`aside button` `'选片交付'` → `DICT['shell.sidebar.nav.delivery']`；5 处 `nav[aria-label="主导航"] button[data-mode="…"]` → `nav button[data-mode="…"]`；配对页 Modal `button[aria-label="关闭"]` → `DICT['common.close']`；其余 6-G 范围的中文选择器 0 改动；
  - `SCENES`：`07-command-palette` 加 `en: true`，`state` 改为 `空查询：模式 3 项 + 动作 9 项，高亮第一项「切到图库」（英文基线为 Switch to Library）`；末尾追加 `26-help-dialog`（`en: true`，`description` / `state` 按 proposal §3.4，实拍后微调）；
  - 流程：07 截图后插入 26 段（面板输入框原生 setter 填 `DICT['shell.palette.item.help']` → 等列表仅 1 项且文本等于该值 → `pressKey(cdp, 'Enter', 'Enter', 13)` → 等 `#help-title` 且含 `DICT['shell.help.title']` → `waitStableText` → 鼠标移顶 → `settle` → `shouldCapture('26-help-dialog')` → `pressEscape` → 等 `!#help-title`）；原 09 → 25 流程不变；
  - `--locale en --scene 07-command-palette` 与 `--scene 26-help-dialog` 合法；`EN_SCENE_IDS` 12 个。
- [ ] **T11 · 生成 / 复核基线 + 下调 `check:i18n` 基线**：
  - **中文**：`node scripts/check-screenshots.mjs --update --scene 26-help-dialog` 生成 1 张新 PNG（`manifest.json` 变 26 条；不重录 01–25）；核对 `git diff HEAD -- tests/visual/baseline/`：**旧 25 张 PNG（含 07）0 diff**，只多 26 PNG + manifest 变更（07 的 `state` 文本）；逐张查看 26 实际画面与 `state` 一致（标题 / 三分钟上手 3 条 / 快捷键 19 行 / 说明段 / FAQ 5 组 / 底部两按钮；弹窗顶部完整、无横向滚动），按实拍修正 `state` 后重跑；
  - **英文**：`npm run update:screenshots:en` → `baseline-en/` **12 张 PNG**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json`（12 条，`locale: "en-US"`）；人工复核 07 / 26 与 05 / 18–25 背景外壳（proposal §3.4 要点：07 面板英文分组 / 标题 / 占位符 / 底栏 + 英文顶栏侧栏；26 弹窗英文完整、无残留中文、无横向滚动 / 裁切；05 / 18–25 背景 `Framepick / File / Settings / Help` + `Library / Cull / Deliver` + 英文侧栏 / 工具栏；01 / 08 是否含外壳按实拍记录）；若英文撑破，优先微调 en 译文并同步对应分片（zh 不动）后重录 en；
  - `npm run check:screenshots:en` → **12 场景 0 差异**；`npm run check:screenshots` → **26 场景 0 差异**（`13` 允许既有日期差异）；
  - 代码 / 测试全部落定后 `node scripts/check-i18n.mjs --update`；核对 `git diff scripts/i18n-baseline.json` **只降不涨**（预期移出 17 文件 / 340 行；`main/ipc.ts` 93 → 约 40、`main/index.ts` 11 → 10、`lib/errorHint.ts` 11 → 4、`paletteItems.test.ts` 34、`errorHint.test.ts` 25；报实际文件 / 行数）；`npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过。
- [ ] **T12 · 全套回归 + 交付**：
  - `typecheck` / `test`（101 文件 ≥733）/ `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（**319** 非测试文件、快照 29 不上调、4 对分片均 ≤170、`Sidebar` ≤1449 / `Toolbar` ≤922 / `ipc.ts` ≤1599）/ `check:i18n`（含 `--self-test`）/ `build` 全过（验证 `.ts` 后缀分片导入 + `main/platform.ts` 引 `../shared/i18n` 在主进程 bundle 可用）；
  - 行数与边界核对（proposal §3.3）；逐项确认 0 diff 清单（例外仅 §3.3 列出文件）；`grep -rn "UPDATE_COPY\|update/copy" src` 0 命中；`features/update/copy.ts` 已删除；`scripts/check-i18n.mjs` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` 0 diff；
  - 交付说明：commit hash、文件、行数前后（含 4 对分片各自行数）、测试数（101 / ?）、中文 26 场景与新基线字节（`26-help-dialog.png`）、英文 12 场景与人工复核结论（含 01 / 08 差异说明）、`i18n-baseline.json` 前后（254 / 4,182 → ?）、走查记录（`--locale en` 实机 07 / 26 英文截图 = 英文外壳真机证据；中文 26 场景 0 差异）、`ipc.ts` / `Sidebar` / `Toolbar` 非空行数前后；一个 commit（「批次 6-F」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 只迁本篇列出的文件：字典入口 + 8 新分片、`shared/menu.ts`、`main/{platform,index,ipc}.ts`、`TitleBar` / `ModeTabs` / `HelpDialog` / `LibrarySwitcher` / `Sidebar` / `Toolbar` / `AppDialogHost` / `Logo` / `ContextMenu`、`features/palette/{paletteItems.ts,CommandPalette.tsx,paletteItems.test.ts}`、`features/update/{UpdatePill.tsx,copy.ts(删)}`、`lib/{errorHint.ts,errorHint.test.ts,i18n.ts,i18n.test.ts}`、`ui/{Field,Modal,Select}.tsx`、`i18n.test.ts`、新增 `main/platform.test.ts` / `shared/menu.test.ts`、`scripts/check-screenshots.mjs`、基线 / manifest / `i18n-baseline.json`。
- 不迁 6-G / 6-H 范围（`App.tsx` / `GearSearch` / `EquipmentDialog` / `DeliverMode` / `DetailPanel` / `useShortcuts` / `Gallery` / `Lightbox` / 业务 copy 与弹窗 / `main/` 其他文件 / `libraries.ts` message 等）；`main/ipc.ts` 的日志、`粘贴图片` / `截图-…` / `网页图片`、`'未知渲染异常'`、`'JSON'` / `'ZIP'` 不动；`main/index.ts` 日志与 `--mcp` 提示、`preload/index.ts` 不动。
- 分片：只允许新增 `zh|en/{shell,sidebar,toolbar,dialogs}.ts` 4 对 + 入口 import / spread；分片内不得有 import / 函数 / 运行时代码；`.ts` 后缀导入；不改架构守卫 350 上限、不改 `architecture-baseline.json`、不改 `check-i18n.mjs` / `check-screenshots.mjs` 的加载 / 构建 / 比较逻辑。
- 快照 29 条不上调；`Sidebar.tsx` ≤1449、`Toolbar.tsx` ≤922、`main/ipc.ts` ≤1599；其余行数在 proposal §3.3 上限内。
- 新代码 / 新测试无裸中文（新增测试文件英文用例名 + `translate()` 断言）；`paletteItems.test.ts` 中文行 ≤34、`errorHint.test.ts` ≤25；`check:i18n` 基线只降不涨。
- 旧 25 张中文基线 PNG（含 07）0 diff；不重录 `13-pick-export-pdf` 既有日期差异；`26` 顶部不得出现运行期路径 / 瞬态浮层；英文 12 场景重录后 0 差异且人工复核无残留中文 / 无溢出。
- 不改 `lunaris:*` 键 / 6-A–6-E 已定 key / 不引 `i18next`；零新依赖 / 不改 `package.json` / `package-lock.json` / `tsconfig.json` / `CURRENT_SCHEMA = 12` / `productName` / appId / `build.yml` / `build-mac.yml` / README；不建 `v*` tag、不 push、不归档。
