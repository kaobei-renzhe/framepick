# 规格 · i18n（国际化基础：类型化字典 + 语言设置 + `Intl` 工具 + 渲染层运行时 + `check:i18n` 守卫）

> 当前事实规格（2027-01-02 批次 6-A · `add-i18n-foundation` 归档时建立）。
> 核心不变式：**默认 `'system'`，中文系统上现有行为不变**；只支持 `zh-CN` / `en-US` 两种界面语言（系统语言 `zh*` → `zh-CN`，其它 → `en-US`）；`zh-CN.ts` 是 `MessageKey` 唯一来源且**无任何 import**；`en-US.ts` 用 `Record<MessageKey, string>` 编译期对齐；**key 必须写全、不得动态拼接**；字典只放界面文案，不改图库数据 / schema（12）/ `productName` / appId；零依赖（只用原生 `Intl`）；**P0 只加地基、不迁存量文案**（P1/P2/P3 逐步迁移）；批次 6 全部完成（P4）前不发正式版本。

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

### 类型化字典（`zh-CN.ts` 13 非空 / `en-US.ts` 13 非空）

- `zh-CN.ts`：**无任何 import**；`export const zhCN = { … } as const`；`export type MessageKey = keyof typeof zhCN`。
- `en-US.ts`：`import type { MessageKey } from './zh-CN'`；`export const enUS: Record<MessageKey, string> = { … }`（缺 key / 多 key / 拼错 key → `typecheck` 报错）。
- 当前字典（恰 8 个 key，全部被 `LanguageSection` 使用；I2 不允许未使用 key）：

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

- 约定：占位符 `{name}`（`[a-zA-Z0-9_]+`），同 key 的 zh / en 占位符集合必须一致；可数名词用成对 key `..._one` / `..._other`，调用方按 `count === 1` 选择并传 `{ n }`（不引复数据引擎）；**key 必须写全、不得动态拼接**（按值选 key 用显式映射表）；`settings.language.desc` 的「仍在逐步完善中」为 P0–P3 期间的如实说明，6-C / P4 完成后改写（会带动 05 基线重录）。
- 运行时（`index.ts`）：`DICTIONARIES: Record<Locale, Record<MessageKey, string>>`；`interpolate(template, params?)`（`{name}` 全量替换；`params` 缺失 / `undefined` / `null` 保留 `{name}` 原样；无 params 原样返回）；`translate(locale, key, params?)`（未知 key 运行时返回 `String(key)` 本身，不抛错）。

### `Intl` 工具（`src/shared/i18n/intl.ts`，29 非空）

- `formatNumber(value, locale, options?)`：`Intl.NumberFormat`；`!Number.isFinite(value)` → `''`。
- `formatDate(ts, locale)`：`Intl.DateTimeFormat(locale, { year:'numeric', month:'short', day:'numeric' })`；`!Number.isFinite(ts)` → `''`。
- `formatDateTime(ts, locale)`：同上 + `{ hour:'2-digit', minute:'2-digit', hour12: false }`；非有限 → `''`。
- P0 只提供工具与单测；既有调用点（`delivery/manifest.ts` 的 `formatDateTime`、`lib/format.ts` 的 `formatBytes` 等）未迁移（6-C 随界面迁）。

### 语言设置持久化与配置迁移（`main/language.ts` 23 非空 · `settings.ts` · `settingsTransfer.ts` 111 非空）

- `src/main/language.ts`：`getLanguage()`（读 `config.json.language`，非法 / 缺省 → `'system'`）；`saveLanguage(value)`（非法归一 `'system'` → `updateConfig({ language })` → 返回保存值）；`getLanguageState()`（`systemLocale = resolveLocale('system', app.getLocale())`；`locale = setting === 'system' ? systemLocale : setting`）。
- `src/main/settings.ts`（408 持平）：`AppConfig` 增 `language?: LanguageSetting`（`import type { LanguageSetting } from '../shared/i18n'`）。
- `src/shared/settingsTransfer.ts`：`SETTINGS_EXPORT_KEYS` 含 `'language'`（随配置导出 / 导入；非法值导入后由 `getLanguage()` 归一）。
- `CURRENT_SCHEMA` 保持 12；无 DB 迁移。

### IPC / preload / types（快照 1599 / 366 / 1307 持平）

- 根 `src/main/ipc.ts`：`settings:language:get` → `getLanguageState()`；`settings:language:save` → `(_e, value: LanguageSetting) => { saveLanguage(value); return getLanguageState() }`；import 合并行追加 `; import type { LanguageSetting } from '../shared/i18n'; import { getLanguageState, saveLanguage } from './language'`（合并在 `SUPPORTED_EXT_LIST` 行）；`settings:grownFeatures:save` 3 行并 1 行等量置换（非空仍 1599）。
- `src/shared/types.ts`（**1307 持平**）：`import type { LanguageSetting, LanguageState } from './i18n'`（合并在 `SkinId` 行）；`Api` + `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（`getTheme/saveTheme`、`getSkin/saveSkin` 各并一行置换）。
- `src/preload/index.ts`（**366 持平**）：`getLanguage` 并入 `getTheme` 行、`saveLanguage` 并入 `saveTheme` 行。
- `App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff；既有 `settings:*` IPC 语义不变。

### 渲染层运行时（`lib/i18n.ts` 41 非空 · `hooks/useI18n.ts` 15 非空 · `main.tsx` 14 · `theme-boot.js` 26）

- `src/renderer/src/lib/i18n.ts`（不引 React）：模块状态 `locale: Locale = 'zh-CN'` + `listeners: Set<() => void>`；`getLocale()`；`subscribeLocale(listener)`（返回退订）；`setLocale(next)`（仅接受 `zh-CN` / `en-US`，其它忽略；每次同步 `document.documentElement.lang = locale`（`typeof document !== 'undefined'` 时）与 `try localStorage.setItem('lunaris:locale', locale) catch {}`；**仅值变化才通知**)；`t(key, params?)` → `translate(locale, key, params)`；`applyLanguageState(state)` → `setLocale(state.locale)`；`initI18n()`（`try { applyLanguageState(await window.api.getLanguage()) } catch { /* 保持 zh-CN */ }`）。
- `src/renderer/src/hooks/useI18n.ts`：`useI18n(): { locale, t }`——`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t = useCallback((key, params) => translate(locale, key, params), [locale])`（语言切换时订阅组件即时重渲）。
- `src/renderer/src/main.tsx`：渲染前 `void initI18n()`。
- `src/renderer/public/theme-boot.js`：首屏读缓存 `lunaris:locale`（兼容 `moonnest:locale`），为 `zh-CN` / `en-US` 时 `document.documentElement.lang = <值>`（在既有 try 内）；`src/renderer/index.html` 保持 `lang="zh-CN"` 默认。
- 即时生效链路：`LanguageSection` 调 `saveLanguage` → 返回 `LanguageState` → `applyLanguageState` → `setLocale` → 通知订阅组件重渲 + 更新 `<html lang>` + 写缓存；重启由 `theme-boot.js`（首屏 lang）+ `initI18n()`（locale 状态）恢复。
- 实测（本机 Windows 中文环境，独立临时 userData 冒烟）：`getLanguage()` → `{ setting:'system', locale:'zh-CN', systemLocale:'zh-CN' }`；`saveLanguage('en-US')` → `{ setting:'en-US', locale:'en-US', systemLocale:'zh-CN' }` 且 `config.json` 写入 `"language": "en-US"`；`Page.reload` 后 `document.documentElement.lang === 'en-US'`、`localStorage['lunaris:locale'] === 'en-US'`；`saveLanguage('fr')` → 归一 `'system'`。

### `check:i18n` 守卫与裸中文基线（`scripts/check-i18n.mjs` 550 非空 · `scripts/i18n-baseline.json`）

- 用法：`npm run check:i18n`（校验）/ `node scripts/check-i18n.mjs --update`（重写基线，**只许下调 / 删除**）/ `node scripts/check-i18n.mjs --self-test`（临时目录夹具自检，19 条 PASS）。
- 字典加载：`await import(pathToFileURL(…/zh-CN.ts))` 与 `en-US.ts`（Node ≥ 22.18 原生类型擦除；两文件必须无运行时依赖；Node 22 会打印 MODULE_TYPELESS 警告，无害）；失败输出解释 + 替代方案并 `exit 1`。
- **I1 字典对齐**：① zh 与 en key 集合一致；② 值非空（`trim()` 后非空）；③ 同 key 占位符集合一致；④ en 值不含 CJK（`/[\u3400-\u9fff]/`），白名单 `EN_CJK_ALLOW = new Set(['settings.language.zh.label'])`；⑤ 同一字典文件内无重复 key（文本扫描）。
- **I2 未使用 key**：每个 zh key 必须在 `src/**` 非测试源码（排除 `src/shared/i18n/**`）中以字符串字面量出现（`'key'` 或 `"key"`，文本包含判定——注释里提到也会算「已出现」，略宽松）；否则报错并提示「写全 key，不要拼接」。
- **I3 裸中文 ratchet**：
  - 扫描 `src/**/*.{ts,tsx}`（**含测试文件**；排除 `src/shared/i18n/**`）；
  - `maskComments`（字符串 / 模板字面量与转义感知的注释掩码：行注释 `//` 到行尾、块注释 `/* … */` 抹成空格；字符串内 `//`、`/*` 不误判；正则字面量里的 `//` 不特殊处理——当前源码无影响）→ 逐行统计「含 CJK 的非空行数」；
  - 基线 `scripts/i18n-baseline.json`：`{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根 posix 路径>": <number> } }`（key 按 `localeCompare` 字典序、2 空格缩进、结尾 `\n`）；当前 **290 个文件 / 4,706 行**；
  - 违规：① 文件不在基线但计数 > 0（新增裸中文文件）；② 计数 > 基线值（超过上限）；基线里的文件已不存在 → 仅提示可 `--update` 清理（不判失败）；计数 < 基线 → 通过并提示可 `--update` 下调；
  - `--update`：重算；若存在「不在旧基线且 > 0」或「> 旧基线值」→ **拒绝写入并 `exit 1`**；否则写回（重跑字节一致，已验证幂等）。
- 输出：`i18n 守卫检查（词典 zh-CN N key / en-US N key；扫描 M 个源文件）` + `✓ I1 …` / `✓ I2 …` / `✓ I3 …` + `i18n 守卫全部通过 ✓`；失败 `✗` 明细 + `exitCode = 1`。
- 接线：`package.json` scripts 含 `"check:i18n": "node scripts/check-i18n.mjs"`；`.github/workflows/build.yml` 在 `Architecture guard` 后增 `I18n guard`（`run: npm run check:i18n`）；`AGENTS.md` §2 Commands 补充说明含 `npm run check:i18n` 与「新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文」。
- 初始基线由 6-A 末尾 `--update` 生成：存量 290 文件 / 4,706 行（含 93 个测试文件）；6-A 新增非字典源 / 测试文件均为 0（不在基线）。

---

## ② 硬约束

1. **只加地基、不迁存量**：P0（6-A）不迁移既有硬编码文案；语言段是首个走字典的界面；后续 6-B / 6-C / 6-D 迁移对应范围并下调基线。
2. **零新依赖 / 零网络**：不引 i18next 等；只用原生 `Intl`；`package-lock.json` 不改；不改 `build-mac.yml`。
3. **不改数据与身份**：`CURRENT_SCHEMA` 保持 12；不加 DB 迁移；`config.json` 只增 `language` 字段；`productName` / appId / `lunaris:*` 键不变。
4. **新 tsx 无裸中文**：新增 / 修改的 ts、tsx 不得含裸中文字面量（测试名用英文，断言走 `translate('zh-CN', key)` 或字典值）；字典是中文唯一来源；`check:i18n` 在 CI 拦截新增。
5. **key 写全、不拼接**；占位符 zh / en 同集合；en 不含中文（白名单 `settings.language.zh.label` 除外）。
6. **行数**：`zh-CN.ts` 13（≤80）/ `en-US.ts` 13（≤80）/ `index.ts` 42（≤130）/ `intl.ts` 29（≤60）/ `main/language.ts` 23（≤50）/ `lib/i18n.ts` 41（≤95）/ `hooks/useI18n.ts` 15（≤45）/ `LanguageSection.tsx` 94（≤150）/ `main.tsx` 14（≤15）/ `theme-boot.js` 26（≤32）/ `AppearancePanel.tsx` 234（≤236）/ `settingsTransfer.ts` 111；快照 `settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）。
7. **不改**：`SettingsDialog.tsx`（173）/ `components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）/ `AppearancePanel` 既有文案 / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `delivery/manifest.ts` / `lib/format.ts` / 其它 `copy.ts` / `README*.md` / `CURRENT_SCHEMA` / `package-lock.json`。
8. **守卫纪律**：`check:i18n` 规则不得放宽或绕过（不靠改白名单 / 改指标 / 删基线条目放行；宽限需在 change 中说明）；`--update` 只能下调；`i18n-baseline.json` 的 diff 只应下降。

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
