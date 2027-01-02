# 归档说明 · add-i18n-foundation（批次 6-A：i18n P0 基础——类型化字典 + 语言设置 + `check:i18n` 守卫 + 语言段 UI）

**归档日期**：2027-01-02
**施工方**：Trae（commit `d538ad6 feat(i18n): 批次 6-A 落地 i18n P0 基础（类型化字典 + 语言设置 + check:i18n 守卫 + 语言段 UI）`，29 文件 +1,556/−18；测试 **97 文件 / 712 用例**，+4 文件 / +31 用例）
**提案方 / 验收方**：WorkBuddy（四件套 `e858bbd`；验收含全套命令复跑、源码审阅、守卫与 `--self-test` 复核、`--update` 幂等验证、真实应用冒烟（语言 IPC / 持久化 / `html lang` 跟随）、20 场景视觉回归、`05-settings` 新基线人工复核）
**结果**：**12/12 条验收通过** → 本 change 归档；3 份 delta 已合入 **`i18n`（新建域）** / `workspace-ux` / `platform-packaging`；快照 29 条无变化（`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 等量置换持平）；`05-settings.png` 更新（282,278 → 287,587 B：新增语言段），其余 19 场景 0 差异。
**性质**：i18n P0 地基——类型化字典（`zh-CN` → `MessageKey`，`en-US: Record<MessageKey, string>` 编译期对齐）、`translate` / `interpolate` / `resolveLocale`、`Intl` 工具、语言设置（`system` / `zh-CN` / `en-US`，默认 `system`；`config.json.language`；随配置导出 / 导入）、渲层 store + `useI18n`（即时生效 + `document.documentElement.lang` 跟随 + 首屏缓存）、设置 → 外观「语言」段（首个全走字典的界面）、`check:i18n` 守卫（I1 字典对齐 / I2 未使用 key / I3 裸中文 ratchet，基线 290 文件 / 4706 行）+ `build.yml` 的 `I18n guard` 步骤。**零新依赖、不改 schema（仍 12）、不迁存量文案、`App.tsx` / `SettingsDialog.tsx` / `settings/copy.ts` / `settingsCopy.test.ts` / `platform.ts` / `shared/menu.ts` / `errorHint.ts` / `lib/format.ts` / `delivery/manifest.ts` 0 diff、`package-lock.json` 无 diff。**
**批次 6 拆法**：6-A（本篇 · P0 基础）→ 6-B `localize-shell`（P1 外壳）→ 6-C `localize-main-flows`（P2 主链路）→ 6-D `localize-content-data`（P3 数据与内容）→ 6-E `i18n-acceptance`（P4 验收）。**批次 6 全部完成（P4）前不发版。**

---

## 交付物（commit `d538ad6`）

| 类型 | 文件 / 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh-CN.ts`（**13** 非空，无任何 import） | `export const zhCN = { … } as const`（8 个 key：`settings.language.title / desc / system.label / system.hint / zh.label / zh.hint / en.label / en.hint`，逐字同规格）；`export type MessageKey = keyof typeof zhCN` |
| **新增** `src/shared/i18n/en-US.ts`（**13** 非空） | `import type { MessageKey } from './zh-CN'`；`export const enUS: Record<MessageKey, string> = { … }`（`settings.language.zh.label` 为 `中文`（唯一白名单 CJK），`desc` 含 "still being completed" 如实说明） |
| **新增** `src/shared/i18n/index.ts`（**42** 非空） | `MessageKey`（re-export）/ `Locale` / `LanguageSetting` / `LanguageState { setting; locale; systemLocale }`；`DICTIONARIES`；`isLanguageSetting`；`resolveLocale`（显式值优先；`system` → `zh*` 为 `zh-CN`，其它 `en-US`）；`interpolate`（`{name}` 全量替换，缺参 / `undefined` / `null` 保留原样，无 params 原样返回）；`translate`（未知 key 返回 key 本身） |
| **新增** `src/shared/i18n/intl.ts`（**29** 非空） | `formatNumber(value, locale, options?)`（非有限 → `''`）；`formatDate(ts, locale)`（`{ year:'numeric', month:'short', day:'numeric' }`）；`formatDateTime(ts, locale)`（再加 `{ hour:'2-digit', minute:'2-digit', hour12:false }`）；非有限时间戳 → `''`；只读原生 `Intl` |
| **新增** `src/main/language.ts`（**23** 非空） | `getLanguage()`（`readConfig().language`，非法 / 缺省 → `'system'`）；`saveLanguage(value)`（非法归一 `'system'` 后 `updateConfig({ language })`）；`getLanguageState()`（`systemLocale = resolveLocale('system', app.getLocale())`；`locale = setting === 'system' ? systemLocale : setting`） |
| `src/main/settings.ts`（**408 持平**，快照） | `AppConfig` 增 `language?: LanguageSetting` + `import type { LanguageSetting } from '../shared/i18n'`；等量置换：合并 `layout` / `thumbs` 两条 import 为值 + `type` 混合导入（2 行 → 1 行各 1），非空仍 408 |
| `src/shared/types.ts`（**1307 持平**） | 第 1 行 import 合并追加 `; import type { LanguageSetting, LanguageState } from './i18n'`；`Api`：`getTheme/saveTheme` 并一行、`getSkin/saveSkin` 并一行（4 → 2 行）+ 新增 `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（+2 行），非空仍 1307 |
| `src/shared/settingsTransfer.ts`（110 → **111** 非空） | `SETTINGS_EXPORT_KEYS` 增 `'language'`（导出 / 导入透传） |
| `src/preload/index.ts`（**366 持平**） | `getTheme` 行并入 `getLanguage: () => ipcRenderer.invoke('settings:language:get')`、`saveTheme` 行并入 `saveLanguage: (value) => ipcRenderer.invoke('settings:language:save', value)`（4 行 → 2 行，合行置换） |
| `src/main/ipc.ts`（**1599 持平**） | 第 240 行 import 合并追加 `; import type { LanguageSetting } from '../shared/i18n'; import { getLanguageState, saveLanguage } from './language'`；`settings:grownFeatures:save` 3 行并 1 行（−2）+ 新增 `settings:language:get`（`getLanguageState()`）与 `settings:language:save`（`(_e, value) => { saveLanguage(value); return getLanguageState() }`）（+3 行附近，含空行不计），非空仍 1599 |
| **新增** `src/renderer/src/lib/i18n.ts`（**41** 非空，不引 React） | `getLocale` / `subscribeLocale`（返回退订）/ `setLocale(next)`（只接受 `zh-CN` / `en-US`；每次写 `document.documentElement.lang` + `localStorage['lunaris:locale']`；仅值变化才通知订阅者）/ `t(key, params?)` / `applyLanguageState(state)` / `initI18n()`（`window.api.getLanguage()` → `applyLanguageState`，catch 保持 `zh-CN`） |
| **新增** `src/renderer/src/hooks/useI18n.ts`（**15** 非空） | `useI18n()` → `{ locale, t }`：`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t = useCallback(translate(locale, …), [locale])` |
| `src/renderer/src/main.tsx`（12 → **14** 非空） | `import { initI18n } from './lib/i18n'` + 渲染前 `void initI18n()` |
| `src/renderer/public/theme-boot.js`（22 → **26** 非空） | 首屏读缓存 `lunaris:locale`（兼容 `moonnest:locale`），为 `zh-CN` / `en-US` 时 `document.documentElement.lang = locale`（在既有 try 内、主题 / 皮肤逻辑之后） |
| **新增** `src/renderer/src/components/settings/LanguageSection.tsx`（**94** 非空） | `<Section title={t('settings.language.title')}>`：`grid grid-cols-3 gap-1.5` 三卡片（`system` / `zh-CN` / `en-US`，`data-language-option`、`aria-pressed`、`disabled={saving}`，样式同主题卡：激活 `border-[var(--accent-border)] bg-[var(--accent-soft)]`）+ label + hint（`t(labelKey)` / `t(hintKey)`）+ `<Note>{t('settings.language.desc')}</Note>`；挂载 `getLanguage()` 回填 `setting`（卸载安全）；`pick()` 同值 / saving 忽略 → `saveLanguage(value)` → `setSetting` + `applyLanguageState(state)` → `finally setSaving(false)`（异常吞掉）；**0 裸中文**、纯灰阶、无 `inert` / `aria-hidden` |
| `src/renderer/src/components/settings/AppearancePanel.tsx`（232 → **234** 非空） | `import LanguageSection from './LanguageSection'` + 在「主题」`</Section>` 后、「界面风格」`<Section>` 前渲染 `<LanguageSection />`（+2 行）；其余 0 改动；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）0 diff** |
| **新增** `scripts/check-i18n.mjs`（550 非空 / 576 行） | 头注释三行用法；`walkTs` / `sourceFiles`（`src` 下 `*.ts,*.tsx`）；`maskComments`（注释掩码：行注释 / 块注释抹空格；单 / 双 / 模板字符串与转义跳过，字符串内 `//` 不误判）；`countCjkLines`（掩码后逐行 `[\u3400-\u9fff]` 计数）；`collectCjk`（排除 `src/shared/i18n/`，**含测试**）；`loadDictionaries`（`await import()` 两个 TS 字典，失败给 `DICT_LOAD_HINT` 解释 + 替代）；I1 `checkDictionary`（key 集合 / 非空 / 占位符 / en 无 CJK（`EN_CJK_ALLOW`）/ 重复 key 文本扫描）；I2 `checkUnusedKeys`（非测试 + 排除字典目录的字面量包含）；`loadBaseline`（校验 `version=1 / metric=cjk-lines / files`）；`checkRatchet` / `planUpdate`（违规：新文件 >0 / 超基线；消失只提示；`--update` 只降拒涨，`localeCompare` 排序、2 空格、结尾 `\n`）；`runCheck` / `runUpdate` / `runSelfTest`（19 条 PASS） |
| **新增** `scripts/i18n-baseline.json`（296 行） | `{ "version": 1, "metric": "cjk-lines", "files": { … } }`：**290 个文件 / 4,706 行**（存量 195 非测试 + 93 测试 + 口径修正；key 按 `localeCompare` 排序、2 空格缩进、结尾 `\n`）；6-A 新增的非字典源 / 测试文件（`language.ts`、`lib/i18n.ts`、`useI18n.ts`、`LanguageSection.tsx`、`main.tsx`、`language.test.ts`、`lib/i18n.test.ts` 等）**均为 0，不在基线** |
| `package.json`（145 → **146**） | `scripts` 增 `"check:i18n": "node scripts/check-i18n.mjs"`（仅 scripts；依赖 0 改动，`package-lock.json` 无 diff） |
| `.github/workflows/build.yml`（66 → **69**） | `Architecture guard` 后增 `- name: I18n guard` / `run: npm run check:i18n` |
| `AGENTS.md`（119 → **120**） | §2 Commands 补充说明：新增 `npm run check:i18n` 一行 + 「新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文；改文案先跑 `npm run check:i18n`」 |
| 测试（+4 文件 / +31 用例） | 新 `src/shared/i18n/i18n.test.ts` **14** 用例（key 集合一致 / 非空 / 占位符一致 / en 无 CJK（白名单放行）/ 8 key 双语翻译 / 未知 key 返回自身 / interpolate 4 组 / resolveLocale 3 组 / isLanguageSetting）；新 `src/shared/i18n/intl.test.ts` **6**（分组 / 非有限空串 / 双语年份与差异 / 24 小时制 / 非有限时间戳 ×2）；新 `src/main/language.test.ts` **5**（默认 system + 系统语言 / saveLanguage 落盘读回 / 显式覆盖仍保留 systemLocale / 非法归一 / en-GB→en-US、zh-TW→zh-CN）；新 `src/renderer/src/lib/i18n.test.ts` **5**（默认 zh-CN / 通知 1 次且同值不通知 / t 双语 / html lang + localStorage 缓存 + 非法值忽略 / applyLanguageState + initI18n 失败回退）；`src/shared/settingsTransfer.test.ts` 4 → **5**（`language` 导出 / 导入透传）→ `npm test` **97 文件 / 712 用例**（+4 / +31） |
| 截图 | `scripts/check-screenshots.mjs`：`SCENES` 中 `05-settings` 的 `state` 追加「外观 tab 在主题下方含语言段（跟随系统 / 中文 / English）」；`05-settings.png` 重录（282,278 → **287,587** B）；`manifest.json` 仍 20 场景（05 描述更新） |

**行数核对**：`zh-CN.ts` 13（≤80）/ `en-US.ts` 13（≤80）/ `index.ts` 42（≤130）/ `intl.ts` 29（≤60）/ `main/language.ts` 23（≤50）/ `lib/i18n.ts` 41（≤95）/ `hooks/useI18n.ts` 15（≤45）/ `LanguageSection.tsx` 94（≤150）/ `main.tsx` 14（≤15）/ `theme-boot.js` 26（≤32）；`AppearancePanel.tsx` 234（≤236）/ `settingsTransfer.ts` 111；快照持平：`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431（0 diff）；`SettingsDialog.tsx` 173 / `settings/copy.ts` 165 / `settingsCopy.test.ts` 83 / `format.ts` 70 / `errorHint.ts` 48 / `platform.ts` 69 / `shared/menu.ts` 57 / `delivery/manifest.ts` 128（均 0 diff）；新测试文件 ≤350（`i18n.test.ts` 115 最大）；`CURRENT_SCHEMA = 12`；`package-lock.json` 无 diff。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 字典与类型对齐 | ✅ 审阅 `zh-CN.ts`（无 import、`as const`、8 key 逐字一致）→ `MessageKey`；`en-US.ts`（`Record<MessageKey, string>`、逐字一致、`zh.label` = `中文`）；`i18n.test.ts` **14** 用例全过（≥9） |
| 2 | 运行时规则 | ✅ `index.ts` 审阅（`interpolate` 缺参保留原样 / 重复替换 / 数字 `String()`；`translate` 未知 key 返回 `String(key)`；`resolveLocale` 显式优先、`zh*` → zh-CN 否则 en-US；`isLanguageSetting` 三分支）；`i18n.test.ts` 覆盖 |
| 3 | `Intl` 工具 | ✅ `intl.ts` 审阅（三函数；`!Number.isFinite` → `''`）；`intl.test.ts` **6** 用例（`formatNumber(1234567,'en-US')==='1,234,567'`、双语年份且不相等、24 小时制含 `15:04`、非有限空串） |
| 4 | 语言设置持久化与配置迁移 | ✅ `settings.ts`（`AppConfig.language?: LanguageSetting`，**408 持平**）；`main/language.ts` 审阅（`getLanguage` / `saveLanguage` / `getLanguageState`）；`settingsTransfer.ts` `SETTINGS_EXPORT_KEYS` 含 `'language'`；`language.test.ts` **5** + `settingsTransfer.test.ts` +1 全过 |
| 5 | IPC / preload / types 快照 | ✅ `ipc.ts` 审阅（`settings:language:get/save` 注册；import 合并行；`settings:grownFeatures:save` 3 行并 1 行等量置换）**1599 持平**；`preload` **366 持平**（`getLanguage`/`saveLanguage`）；`types.ts` **1307 持平**（`Api` 2 方法 + i18n 类型 import）；`App.tsx` 2431 / `SettingsDialog.tsx` 173 0 diff |
| 6 | 渲染层运行时与即时生效 | ✅ `lib/i18n.ts` 审阅（`setLocale` 只接受 `zh-CN`/`en-US`、每次同步 `html lang` + 缓存、仅值变化通知；`initI18n` catch 保持 `zh-CN`）；`hooks/useI18n.ts`（`useSyncExternalStore` + `useCallback([locale])`）；`main.tsx`（`void initI18n()`）；`theme-boot.js`（读缓存预置 lang，兼容 `moonnest:locale`）；`lib/i18n.test.ts` **5** 全过；`index.html` 未改 |
| 7 | 语言设置 UI | ✅ `LanguageSection.tsx`（94）审阅：三选项 / `data-language-option` / `aria-pressed` / `disabled` / 样式同主题卡 / `<Note>` / 回填 / 保存 + `applyLanguageState` / 同值与保存中忽略 / 异常吞掉；0 裸中文（基线未收录）；挂 `AppearancePanel.tsx`（234，主题后界面风格前）；`settings/copy.ts` / `settingsCopy.test.ts` 0 diff；05 新基线人工复核：标题「语言」+ 三张卡（`跟随系统` 激活高亮 / `中文` / `English`）+ 说明 Note + 下方「界面风格」 |
| 8 | 守卫 `check:i18n` | ✅ `npm run check:i18n` ✓（I1 8/8 key、I2 0 个、I3 基线 290 文件 / 4706 行均未超）；`--self-test` **19 PASS**（缺 key / 多 key / 空值 / 占位符 / 白名单放行 / en CJK / 重复 key / 未使用 key / 注释不计 / `'https://x'` 后 CJK 计入 / 多行按行计 / 新文件 / 超基线 / 文件消失只提示 / `--update` 拒涨・拒新文件・允许删除・允许下调 / 字典动态加载）；`--update` 重跑**字节一致**（幂等，工作区干净）；`package.json` 仅 scripts 加 1 行；`build.yml` 加 `I18n guard`；`AGENTS.md` 已同步 |
| 9 | 截图 20 场景 | ✅ 全量 `npm run check:screenshots` **20 场景通过**（`05-settings` 新基线 0 差异；其余 18 场景 0 差异；`13-pick-export-pdf` 353 px / 0.0259% 既有日期）；`manifest.json` 仍 20 场景且 05 `state` 已更新；05 基线图人工复核通过（语言段可见、`跟随系统` 激活态高亮） |
| 10 | 单测与守卫 | ✅ `npm test` **97 文件 / 712 用例**全过（基线 93/681，+4 文件 / +31 用例：i18n 14 + intl 6 + language 5 + renderer 5 + settingsTransfer +1）；`typecheck` ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓（**305** 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`check:i18n` ✓；`build` ✓ |
| 11 | 边界 | ✅ 29 个改动文件全部在允许清单内：`App.tsx` / `SettingsDialog.tsx` / `settings/copy.ts` / `settingsCopy.test.ts` / `platform.ts` / `shared/menu.ts` / `errorHint.ts` / `lib/format.ts` / `delivery/manifest.ts` / `package-lock.json` / `build-mac.yml` / `README*.md` 0 diff；零新依赖；`CURRENT_SCHEMA = 12`；`productName` / appId / `lunaris:*` 未动；六 tab 名称 / 顺序 / 图标 / 副题未动 |
| 12 | 真机走查与交付 | ✅ commit `d538ad6`（含「批次 6-A」）；WorkBuddy 独立冒烟复核（独立临时 userData 启动真实应用，CDP 调 `window.api`）：`getLanguage()` → `{ setting:'system', locale:'zh-CN', systemLocale:'zh-CN' }`；`saveLanguage('en-US')` → `{ setting:'en-US', locale:'en-US', systemLocale:'zh-CN' }` 且 `config.json` 写入 `"language": "en-US"`；`Page.reload` 后 `document.documentElement.lang === 'en-US'`、`localStorage['lunaris:locale'] === 'en-US'`；`saveLanguage('fr')`（非法）→ 归一 `{ setting:'system', locale:'zh-CN' }` 且 `config.json` 写回 `"system"`；未建 tag / 未 push / 未归档（本文件与 3 域合入由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **测试数 +31 超出提案最低要求 +24**：i18n.test 14（≥9）/ intl 6（≥4）/ language 5（≥5）/ renderer 5（≥5）/ settingsTransfer +1；新测试文件全部**英文用例名 + 走字典 / 等价断言，0 裸中文**（均未进入基线）。
- **基线规模与预扫口径差**：预扫（提案 §①）约 195 非测试 + 93 测试 = 288 文件 / ~4,647 行；守卫实际口径（更准确的注释掩码）为 **290 文件 / 4,706 行**——差在 2 个文件 / ~59 行（预扫用粗略正则剥注释，守卫按字符串感知掩码，含多行注释 / 字符串内注释符的正确处理）；以守卫 `--update` 生成的基线为准。
- **基线 key 排序是 `localeCompare` 字典序**（不是 UTF-16 code-unit 序）：`node -e` 用默认 `.sort()` 对照会以为「没排序」，实为正常；`--update` 重跑**字节一致**（已验证）。
- **I2 未使用 key 是「文本包含」判定**：key 只在注释里被提到也会算「已出现」，略宽松（可接受；后续若需更严可改为先掩码注释再查找）。
- **`maskComments` 不特殊处理正则字面量里的 `//`**（如 `/https?:\/\//`）：当前源码无影响；后续若在 ts / tsx 里写含 `//` 的正则字面量，需留意误判为行注释起点（`--self-test` 已覆盖字符串内 `//`）。
- **`settings.language.desc` 含「English 界面仍在逐步完善中」**：P0–P3 期间的如实说明；6-C / P4 完成后由对应 change 改写本条（会带动 `05-settings` 基线重录）。
- **P0 阶段英文仅覆盖「外观 → 语言」段**：切 English 后其余界面仍中文（预期）；默认 `system` 下中文界面只有 05 多了语言段——20 场景里仅 05 更新、其余 0 差异即证据。
- **系统语言判定实测**：本机 Windows 中文环境 `app.getLocale()` → `zh-CN`（`systemLocale: 'zh-CN'`）；英文系统 `en-GB → en-US` 由单测覆盖，真实英文 Windows 未实机（6-E 真机走查涵盖）。
- **`settings.ts` / `ipc.ts` / `types.ts` 等量置换方式**：import 合并为 `value + type` 混合导入（`layout` / `thumbs`）、合并 `settings:grownFeatures:save` 3 行 handler 为 1 行、并 `getTheme/saveTheme` 与 `getSkin/saveSkin` 行、合并 `Api` 主题 / 皮肤方法行——语义未变，`typecheck` / 全部测试绿。
- **`build.yml` 增 `I18n guard` 步骤；`build-mac.yml` 未改**（该 workflow 只跑 icon + `dist:mac`，与 architecture 等守卫的现状一致）。
- **未做（按计划）**：不迁移既有文案；不引 i18n 库；不做双语截图（6-B 起 `--locale en`）；不改 README；不改 `CURRENT_SCHEMA`。

---

## 对后续批次的意义

- **批次 6 进度**：**6-A ✅（P0 基础）** → 6-B `localize-shell`（P1 外壳：菜单 / 欢迎 / 首启引导 / 设置壳与 6 页 / 侧栏 / 工具栏 / 空态 / `errorHint` key 化 / 快捷键 / 关于 / 系统对话框 + 英文截图基线起步）→ 6-C `localize-main-flows`（P2 主链路 + 20 场景中英双套 + 溢出修补）→ 6-D `localize-content-data`（P3 标签 / AI 提示词 / 清单模板 / XMP / FTS 英文短词评估）→ 6-E `i18n-acceptance`（P4 基线清零 + 双套通过 + README + 真机）。
- 当前测试基线 **97 文件 / 712 用例**；截图 **20 场景**（中文默认态）；`CURRENT_SCHEMA = 12`；能力域 **19 个**（新增 `i18n`）；快照 29 条无变化；`check:i18n` 基线 **290 文件 / 4,706 行**。
- 后续 change 可直接复用：新文案一条路——`src/shared/i18n/zh-CN.ts` + `en-US.ts` 成对加 key，组件里 `const { t } = useI18n()`，非组件模块用 `lib/i18n.ts` 的 `t()`；纯函数 / 主进程用 `translate(locale, key)`（主进程 locale 由 `main/language.ts` 的 `getLanguageState().locale` 取）；每个迁移 change 末尾跑 `node scripts/check-i18n.mjs --update` 下调基线（只降不涨）；新文件写中文会被 `check:i18n` 在 CI 拦住。
