# Delta 规格 · workspace-ux（localize-shell-chrome）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-F · i18n 外壳）。顶栏 / 标题栏 / 侧栏 / 工具栏 / 命令面板 / 帮助弹窗 / 库切换器 / 菜单 / 更新胶囊 / UI 原语默认文案改由字典 `t()` 提供（**中文视觉一字不变**）；`Sidebar` / `Toolbar` / `main/ipc.ts` 三个快照文件只降不涨；新增中文 / 英文帮助弹窗截图场景 `26-help-dialog`，`07-command-palette` 加入英文基线，英文基线 10 → **12 场景**（外壳英文化后 05 / 18–25 背景全部重录）。

---

## ADDED Requirements

### Requirement: 外壳 chrome i18n 化（批次 6-F）

- **顶栏与标题栏**（全部 `const { t } = useI18n()`；DOM / 类名 / 交互 / aria 位置不变；上限见 `i18n` 域 proposal §3.3）：
  - `TitleBar.tsx`（116 → ≤124）：品牌 `{t('app.name')}`；mac 图库按钮 `title={t('shell.library.switch')}`；顶级菜单按钮与下拉项 `{t(entry.labelKey)}`（`shared/menu.ts` 的 `labelKey`）；
  - `ModeTabs.tsx`（63 → ≤76）：`MODES` 改 `labelKey`（`shell.mode.{library,cull,deliver}`）；`nav aria-label={t('shell.modeTabs.navAria')}`；`data-mode` / `aria-current` 不变；`CommandPaletteButton`：`title` 按平台 `shell.modeTabs.paletteTitleMac` / `paletteTitle`、`aria-label` `shell.modeTabs.paletteAria`、`kbd` 文本（`⌘K` / `Ctrl K`）不变；
  - 原生应用菜单（`main/platform.ts` / `shared/menu.ts`）随 locale 重装（见 `i18n` 域）；窗口标题 `document.title`（`lib/i18n.ts`）与 `main/index.ts` 的 `title` 随语言（`app.name`）。
- **帮助弹窗 `HelpDialog.tsx`**（121 → ≤170）：标题 `shell.help.title`；关闭 `common.closeEsc` / `common.close`；`quickStart` + `quickStart1..3`；`shortcutsSection`（`<Keyboard />` 后空格保留）；`SHORTCUTS` 19 对 `[keyKey, actionKey]`（`t(keyKey, { mod: modLabel })` / `t(actionKey)`）；`notes` 整段单条 `t('shell.help.notes')`（zh 含 `移动焦点。 人像工作台` 单空格与 1 个反引号）；`faq` + 5 对 `[qKey, aKey]`；`openDocs`；`DOC_URL` / Esc 关闭 / `useModalFocus` 不变。
- **命令面板**：`paletteItems.ts`（163 → ≤182）`PaletteContext.locale?: Locale`、`PALETTE_GROUP_LABEL_KEY`、`keywordsOf(locale, key)`（`,` 分隔）、12 项 `title` / `keywords` 与照片项 `photoSearch` `{ query }`；`CommandPalette.tsx`（174 → ≤190）`const { t, locale } = useI18n()`、`buildPaletteItems({ ...context, query, locale })`（依赖含 `locale`）、`aria-label` / `placeholder` / 列表 aria / 空态 / 分组标题 / 底栏 `t()`；`filterPaletteItems` 语义不变（标题 + 关键词子串、大小写不敏感、空查询只留模式 + 动作、分组顺序 模式 → 动作 → 照片）。
- **库切换器 `LibrarySwitcher.tsx`**（271 → ≤300）：标题 `shell.library.switch`、`shell.librarySwitcher.count`（`{ count }`）/ `loading`、`common.closeEsc` / `common.close`、`searchAria` / `searchPlaceholder`、`loadingList`、`emptyNoMatch` / `empty`、`current`、`driveMissing` / `dirMissing` / `indexMissing`、`meta`（`{ count, when }`，`when = formatRelative(entry.lastOpened)`）、`relocate`、错误兜底 `result.message ?? t('shell.librarySwitcher.relocateFailed')`、`create` / `footer` / `openOther`。
- **侧栏 `Sidebar.tsx`**（1449 → **≤1449 只降不涨**）：`DirRows` 与 `Sidebar` 各加 `const { t } = useI18n()`；111 个 `shell.sidebar.*` key 全量替换：导航（`全部照片` / `人像` / `文件丢失` / `导入异常` / `回收站` / `更多`）、`photoNav`（`浏览页已选` / `选片交付` 的 `label` 与 `title`）、`more.itemTitle`（`{ title }`）、源目录、文件夹（含折叠 / 展开 / 新建 / 空态 / 右键菜单）、标签（含 `tags.all` `{ count }`、`portraitMoved`、`empty`）、智能文件夹、工具（设备与搭配 / 语义搜图 + 状态 / 自动归类 / 重新定位 + `relocateTitleLast` `{ dir }` / 备份 / 恢复 / 自动备份 / 导出素材清单）、导入按钮（`import.first` / `import.more` / `import.button`）、更多操作菜单（5 项 label + title）、统计 `stats`（`{ tags }` `{ folders }`）、右键删除（`kind.tag` / `kind.smart` 本地化 + `deleteKind` `{ kind }`）、`clearHint`；文件夹行 `title` 由 3 行折行合并为 1 行 `t('shell.sidebar.folder.title', { name, note })`；节点 aria-label 全部走 `{ name }` 模板。
- **工具栏 `Toolbar.tsx`**（922 → **≤922 只降不涨**）：`const { t } = useI18n()`；120 个 `shell.toolbar.*` key + 保存按钮 `common.save`：语义搜图按钮 `title` 三分支（`semanticTitleActiveProgress` `{ indexed, total }` / `semanticTitleActive` / `semanticTitle`）、搜索 aria / placeholder（常规 + 语义）、筛选按钮（展开 / 收起 / `filters`）、视觉受限提示（`visionBlockedTitle` / `visionBlocked`）、排序（`sortTitle` + 6 项）、视图（`viewTitle` / `view` / `thumbSize` / `burstTitle` / `burstCollapse` / `burstExpand`）、计数（`countTop` / `count` / `showingTop` `{ total, matched }` / `candidates` `{ matched }`）、结果档位（`resultRange` + 3 项 label/hint）、回收站条（`trashNote` / `emptyTrash`）、筛选 4 组（`filter.{rating,aiScore,orientation,flag}` 的 label / 各选项 / title；`filter.clear` `{ label }`）、清理丢失记录（`clearMissing` / `clearMissingTitle`）、AI 筛选（`aiFilter` / `aiFilterTitle`）、主色（`colorFilter` / `colorFilterTitle` / `colorClear`）、AI 规则 chip（`aiRuleTitle` `{ rule }`）、重试（`retry` `{ total }` / `retryTitle`）、导入异常（`errors`）、清除筛选（`clearFilters`）、智能文件夹（`smartName` / `saveSmartTitle` / `saveSmart` / `common.save`）、主色面板（`colorPanelLabel` / `colorAny` / `colorHelp`）、批量条（`selected` `{ count }` / `restore` / `restoreTitle` / `purge` / `purgeTitle` / `note` / `noteTitle` / `addToFolder` / `flagPick` / `flagReject` / `flagClear` / `saveDraft` / `saveDraftTitle` / `exportPick` / `exportPickTitle` / `exportFinals` / `exportFinalsTitle` / `score` / `scoring` / `scoreTitle` / `autoTag` / `autoTagging` / `autoTagTitle` / `stack` / `stackTitle` / `remove` / `notePlaceholder` `{ count }` / `noteAppend` / `noteReplace` / `noteAppendTitle` / `noteReplaceTitle` / `noteBusy` / `noteApply` / `clearSelection`）；`FilterSelect` 由父级传入已译 `label` / `options` / `title`；`COLOR_OPTIONS` 不变。
- **小件**：`AppDialogHost.tsx` 默认按钮 `dialog.cancel` / `dialog.confirm`；`Logo.tsx` `aria-label: t('app.name')`；`ContextMenu.tsx` `aria-label={t('shell.contextMenu.aria')}`；`UpdatePill.tsx` 6 个 `shell.update.*` key 并删除 `features/update/copy.ts`；`ui/Field.tsx` 默认 `title` `common.toggleOff` / `common.toggleOn`；`ui/Modal.tsx` `aria-label={t('common.close')}`；`ui/Select.tsx` 占位 `common.pleaseSelect`；`lib/errorHint.ts` 5 个 `error.hint.*`（默认 locale 参数）。
- **系统对话框（`main/ipc.ts`）**：见 `i18n` 域；英文下文件夹 / 保存框标题、过滤器名、`askDialog` 文案与报错均为英文。
- **未迁移（0 diff）**：`App.tsx`（2431）/ `SettingsDialog` / `settings/**` / `Welcome.tsx` / 首启 / `GearSearch` / `EquipmentDialog` / `DeliverMode` / `DetailPanel` / `useShortcuts` / `Gallery` / `Lightbox` / 各业务弹窗与 `features/{projects,delivery,pickbook,cull,reliability,agent}/**` / `shared/i18n/index.ts` / `shared/i18n/intl.ts` / `scripts/check-i18n.mjs` / `components/ui/*` 其余 / `src/main/**` 其余。

#### Scenario: 中文默认态外壳一字不变

- **WHEN** 中文默认态打开图库页（24 张 fixture）
- **THEN** 顶栏 `拾帧` + Windows `文件 / 设置 / 帮助`；模式切换 `图库 / 挑片台 / 交付`；侧栏 `全部照片` / `人像` / `文件丢失` / `导入异常` / `回收站` / 更多… 与工具栏搜索占位、排序、筛选、批量条文案与迁移前逐字一致（既有 25 张 PNG 0 diff）
- **WHEN** 打开帮助弹窗（`app.help` / 命令面板「打开帮助」）
- **THEN** 标题 `使用说明`、三分钟上手 3 条、常用快捷键 19 行（`⌘ + A` 或 `Ctrl + A`）、说明段（`移动焦点。 人像工作台…` 单空格）、常见问题 5 组、底部两按钮与旧 `HelpDialog.tsx` 渲染结果逐字一致

#### Scenario: 切换 English 后外壳英文

- **WHEN** 设置为 `English` 后回到图库页
- **THEN** 顶栏 `Framepick` + `File / Settings / Help`；模式 `Library / Cull / Deliver`；命令面板按钮 `title`: `Command palette (Ctrl K)`、`aria-label`: `Open command palette`；侧栏 `All photos` / `Portrait` / `Missing files` / `Import errors` / `Trash` / `Folders` / `Tags` / `Smart folders` / `Tools`；工具栏占位 `Search file names, tags, notes…`、排序 `Recently added` / `Capture time` / `Name` / `Rating` / `File size` / `AI score`；无残留中文
- **WHEN** `--locale en` 按 Ctrl+K 或打开帮助
- **THEN** 命令面板与帮助弹窗全英文（见 `i18n` 域场景）；库切换器 `Switch library` / `Switch library…`（菜单）/ `New library` / `Open another library…`；更新胶囊（若启用）`New version …` 英文

### Requirement: 截图场景 `26-help-dialog` 与 `07-command-palette` 英文化（6-F）

- 脚本新增 `26-help-dialog`（`en: true`）：`description` / `state` 见 proposal §3.4；流程在 07 截图之后：在命令面板输入框（原生 setter + `input` 事件）填入 `DICT['shell.palette.item.help']` → 等 `[role="option"]` 只剩 1 项且文本等于该值 → `pressKey(cdp, 'Enter', 'Enter', 13)` → 等 `#help-title` 且文本含 `DICT['shell.help.title']` → `waitStableText` + 鼠标移顶 + `settle` → `shouldCapture('26-help-dialog')` → `pressEscape` → 等 `!#help-title`；原 09 → 25 流程不变。
- `07-command-palette` 加 `en: true`，`state` 更新为 `空查询：模式 3 项 + 动作 9 项，高亮第一项「切到图库」（英文基线为 Switch to Library）`。
- 脚本 8 类中文外壳选择器 / 断言本地化（proposal §3.4 清单）：`input[data-search-input]`、`tpl('shell.toolbar.selected', { count: 2 })`、`DICT['shell.toolbar.exportPickTitle']`、`DICT['shell.toolbar.clearSelection']`、`DICT['shell.sidebar.moreActions']`、`DICT['shell.sidebar.more.settings']`、`DICT['shell.sidebar.nav.delivery']`、`nav button[data-mode="…"]`、`DICT['common.close']`。
- 中文基线：`--update --scene 26-help-dialog` 生成 `26-help-dialog.png`（`manifest.json` 26 条）；旧 25 张 PNG 0 diff。
- 英文基线：`update:screenshots:en` → **12 场景**（01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）+ `manifest.json` 12 条。

### Requirement: 外壳 i18n 迁移 UI 约束（硬约束 33）

33. 外壳 chrome i18n 迁移（批次 6-F）：只换文案来源（`t()` / `translate(locale, …)`）不改 DOM 结构 / 类名 / 交互 / aria 位置；行数上限 `shared/menu.ts` ≤62 / `main/platform.ts` ≤100 / `main/index.ts` ≤336 / **`main/ipc.ts` ≤1599（快照只降不涨）** / `TitleBar.tsx` ≤124 / `ModeTabs.tsx` ≤76 / `HelpDialog.tsx` ≤170 / `LibrarySwitcher.tsx` ≤300 / **`Sidebar.tsx` ≤1449（快照只降不涨）** / **`Toolbar.tsx` ≤922（快照只降不涨）** / `AppDialogHost.tsx` ≤112 / `Logo.tsx` ≤100 / `ContextMenu.tsx` ≤243 / `UpdatePill.tsx` ≤68 / `lib/errorHint.ts` ≤56 / `lib/i18n.ts` ≤43 / `ui/Field.tsx` ≤128 / `ui/Modal.tsx` ≤60 / `ui/Select.tsx` ≤168 / `paletteItems.ts` ≤182 / `CommandPalette.tsx` ≤190 / `zh-CN.ts` ≤14 / `en-US.ts` ≤24 / 新分片 `zh|en/{shell,sidebar,toolbar,dialogs}.ts` 各 ≤170（`shell` ≤170 / `sidebar` ≤125 / `toolbar` ≤135 / `dialogs` ≤60，均 ≤170 且不放宽 R3 350 上限）；`shared/menu.ts` 改 `labelKey`；`main/platform.ts` 的 `installAppMenu(locale)` + `main/ipc.ts` 的 `tr('dialog.*')` + `settings:language:save` 重装菜单 / `setTitle`；`errorHint` / `paletteItems` 默认 locale 参数；`features/update/copy.ts` 删除；`PALETTE_GROUP_LABEL` 旧导出删除；`Sidebar.folder.title` 3 行折行合并 1 行抵 hook 行数；`Toolbar` 合并 1 行抵消 hook；`ipc` 的 `imageFilters()` 抵 `tr` 助手；未迁 6-G / 6-H 文件 + `shared/i18n/index.ts` + `scripts/check-i18n.mjs` + `scripts/check-architecture.mjs` + `architecture-baseline.json` 0 diff；中文 25 张 PNG 0 diff；英文基线只含 `en: true` 场景（`baseline-en/`：01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26）；`check:i18n` 基线只降（约 237 文件 / 约 3,780 行）。

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（中文 26 场景 / 英文 12 场景）

- 中文基线：`tests/visual/baseline/` **26 场景**（新增 `26-help-dialog.png`；01–25 不变，含 07）；`manifest.json` 26 条（07 的 `state` 文本更新，PNG 0 diff）。
- 英文基线：`tests/visual/baseline-en/` **12 场景**（`01-welcome` / `05-settings` / `07-command-palette` / `08-onboarding-steps` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about` / `26-help-dialog`）+ `manifest.json` 12 条（`locale: "en-US"`）。
- 脚本跨语言定位：8 类外壳选择器改 `DICT[...]` / `tpl(...)` / `data-search-input` / `nav button[data-mode]`；26 流程用 `DICT['shell.palette.item.help']` 与 `DICT['shell.help.title']`。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 渲染层外壳全部 `t()`（TitleBar / ModeTabs / HelpDialog / paletteItems / CommandPalette / LibrarySwitcher / Sidebar / Toolbar / AppDialogHost / Logo / ContextMenu / UpdatePill / ui 三件套 / `lib/i18n.ts` 的 title）；`Sidebar` ≤1449、`Toolbar` ≤922；0 裸中文残留（`errorHint.ts` 关键词 / 既有注释除外）。
- [ ] `update/copy.ts` 已删除且 `UPDATE_COPY` / `update/copy` 0 引用；`PALETTE_GROUP_LABEL` 旧导出 0 引用。
- [ ] 中文 26 场景：新增 `26-help-dialog.png` 单场景生成，旧 25 张 PNG 0 diff；`check:screenshots` 26 场景 0 差异。
- [ ] 英文 12 场景：`baseline-en/` 01 / 05 / 07 / 08 / 18 / 19 / 21 / 22 / 23 / 24 / 25 / 26 + manifest 12 条；人工复核 07 / 26 与 05 / 18–25 背景外壳英文完整 / 无残留中文 / 无溢出；`check:screenshots:en` 12 场景 0 差异。
- [ ] `typecheck` / `test`（101 文件 ≥733）/ 守卫 / `check:i18n`（1026/1026、基线只降）/ `build` 全绿。
