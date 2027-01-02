# Delta 规格 · i18n（add-i18n-foundation）

> 变更类型：**ADDED（新建能力域 i18n：类型化字典 + 语言设置 + `Intl` 工具 + 渲染层运行时 + `check:i18n` 守卫与裸中文 ratchet 基线）**。归档时建立 `openspec/specs/i18n/spec.md`。
> 状态：待施工（批次 6-A · P0 基础）。核心不变式：**默认 `'system'`，中文系统上现有行为不变**；只支持 `zh-CN` / `en-US` 两种界面语言（系统语言 `zh*` → `zh-CN`，其它 → `en-US`）；`zh-CN.ts` 是 `MessageKey` 唯一来源且**无任何 import**；`en-US.ts` 用 `Record<MessageKey, string>` 编译期对齐；**key 必须写全、不得动态拼接**；字典只放界面文案，不改图库数据 / schema（12）/ `productName` / appId；零新依赖（只用原生 `Intl`）；**本 change 不迁移任何既有硬编码文案**（P1/P2/P3 做）。

---

## ADDED Requirements

### Requirement: 语言模型（`src/shared/i18n/index.ts`）

```ts
export type Locale = 'zh-CN' | 'en-US'
export type LanguageSetting = 'system' | Locale
export interface LanguageState {
  setting: LanguageSetting
  locale: Locale        // setting === 'system' 时等于 systemLocale
  systemLocale: Locale  // app.getLocale() 解析结果
}
export function isLanguageSetting(value: unknown): value is LanguageSetting   // 'system' | 'zh-CN' | 'en-US'
export function resolveLocale(setting: LanguageSetting, systemLocale: string): Locale
```

- `resolveLocale`：`setting === 'zh-CN' | 'en-US'` → 原样返回；否则 `String(systemLocale ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'`（`zh` / `zh-CN` / `zh-TW` / `zh-Hans` / `ZH` → `zh-CN`；`en-US` / `en-GB` / `fr-FR` / `''` → `en-US`）。
- `isLanguageSetting`：仅 `'system'` / `'zh-CN'` / `'en-US'` 为 true。
- 默认值 `'system'`；`AppConfig.language` 的非法 / 缺失值在 `getLanguage()` 归一为 `'system'`；`saveLanguage(非法值)` 存 `'system'`。

#### Scenario: 系统语言解析

- **WHEN** `resolveLocale('system', 'zh-TW')` / `resolveLocale('system', 'en-GB')` / `resolveLocale('system', '')`
- **THEN** 依次返回 `'zh-CN'` / `'en-US'` / `'en-US'`
- **WHEN** `resolveLocale('en-US', 'zh-CN')` 与 `resolveLocale('zh-CN', 'en-US')`
- **THEN** 显式值优先：`'en-US'` 与 `'zh-CN'`

### Requirement: 类型化字典（`zh-CN.ts` / `en-US.ts`）

- `src/shared/i18n/zh-CN.ts`（≤80 非空，**无任何 import**）：`export const zhCN = { … } as const`；`export type MessageKey = keyof typeof zhCN`。
- `src/shared/i18n/en-US.ts`（≤80 非空）：`import type { MessageKey } from './zh-CN'`；`export const enUS: Record<MessageKey, string> = { … }`（缺 key / 多 key / 拼错 key → `typecheck` 报错）。
- P0 初始字典（**恰 8 个 key，全部被 `LanguageSection` 使用**；I2 不允许未使用 key）：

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

- 约定：占位符用 `{name}`（`[a-zA-Z0-9_]+`），同一 key 的 zh / en 占位符集合必须一致；可数名词用成对 key `..._one` / `..._other` 由调用方按 `count === 1` 选择并传 `{ n }`（P0 不引入复数据引擎）；**key 必须写全，不得动态拼接**（按值选 key 用显式映射表）。

#### Scenario: 对齐与翻译

- **WHEN** `typecheck` 下 `en-US.ts` 缺任一 `MessageKey` 或含多余 key
- **THEN** 编译失败
- **WHEN** `translate('zh-CN', 'settings.language.title')` 与 `translate('en-US', 'settings.language.title')`
- **THEN** 返回 `语言` 与 `Language`
- **WHEN** 运行时以断言绕过类型调用未知 key（`translate('zh-CN', 'no.such.key' as MessageKey)`）
- **THEN** 返回 `'no.such.key'` 本身，不抛错

### Requirement: 插值与翻译运行时（`index.ts`）

- `interpolate(template: string, params?: Record<string, string | number>): string`：把 `/{([a-zA-Z0-9_]+)}/g` 全部替换为 `String(params[name])`；**`params` 缺失或该名为 `undefined` / `null` → 保留 `{name}` 原样**；无 params 直接返回 template。
- `translate(locale: Locale, key: MessageKey, params?): string`：取 `DICTIONARIES[locale][key]` → `interpolate`；`DICTIONARIES: Record<Locale, Record<MessageKey, string>>`；运行时未知 key（`undefined`）返回 `String(key)`。

#### Scenario: 插值边界

- **WHEN** `interpolate('共 {n} 张 · {name}', { n: 3, name: 'A' })`
- **THEN** `'共 3 张 · A'`
- **WHEN** `interpolate('{a}-{a}-{b}', { a: 'x' })`
- **THEN** `'x-x-{b}'`（重复替换、缺参保留原样）

### Requirement: `Intl` 日期 / 数字工具（`src/shared/i18n/intl.ts`）

```ts
export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions): string
export function formatDate(ts: number, locale: Locale): string
export function formatDateTime(ts: number, locale: Locale): string
```

- `formatNumber`：`Intl.NumberFormat(locale, options)`；`!Number.isFinite(value)` → `''`。
- `formatDate`：`Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' })`；`!Number.isFinite(ts)` → `''`。
- `formatDateTime`：同上再 `{ hour: '2-digit', minute: '2-digit', hour12: false }`；`!Number.isFinite(ts)` → `''`。
- P0 只提供工具与单测；既有调用点（`delivery/manifest.ts` 的 `formatDateTime`、`lib/format.ts` 等）不迁移（6-C 随界面迁）。

#### Scenario: 双语输出

- **WHEN** `formatNumber(1234567, 'en-US')`
- **THEN** `'1,234,567'`
- **WHEN** `formatDate(new Date(2027, 0, 2).getTime(), 'zh-CN')` 与 `'en-US'`
- **THEN** 两者均含 `2027` 且互不相等；`formatDate(NaN, 'zh-CN')` 返回 `''`
- **WHEN** `formatDateTime(new Date(2027, 0, 2, 15, 4).getTime(), 'zh-CN')`
- **THEN** 含 `2027` 与 `15:04`（`hour12: false`）

### Requirement: 语言设置持久化与配置迁移（`main/language.ts` · `settings.ts` · `settingsTransfer.ts`）

- `src/main/language.ts`（≤50 非空）：`getLanguage()` / `saveLanguage(value)` / `getLanguageState()`：
  - `getLanguage()`：读 `config.json.language`，`isLanguageSetting` 不通过 → `'system'`；
  - `saveLanguage(value)`：`isLanguageSetting(value) ? value : 'system'` → `updateConfig({ language })` → 返回保存值；
  - `getLanguageState()`：`setting = getLanguage()`；`systemLocale = resolveLocale('system', app.getLocale())`；`locale = setting === 'system' ? systemLocale : setting`；返回 `{ setting, locale, systemLocale }`。
- `src/main/settings.ts`（**408 持平，快照**）：`AppConfig` 增 `language?: LanguageSetting`（import 与字段等量置换，快照不得上调）。
- `src/shared/settingsTransfer.ts`（110 → 111）：`SETTINGS_EXPORT_KEYS` 增 `'language'`（导出随配置走、导入透传；非法值由 `getLanguage()` 归一）。
- `CURRENT_SCHEMA` 保持 12；无 DB 迁移。

#### Scenario: 读写与归一

- **WHEN** 全新配置调用 `getLanguageState()`（系统语言 `zh-CN`）
- **THEN** `{ setting: 'system', locale: 'zh-CN', systemLocale: 'zh-CN' }`
- **WHEN** `saveLanguage('en-US')` 后再 `getLanguageState()`（系统语言仍 `zh-CN`）
- **THEN** `{ setting: 'en-US', locale: 'en-US', systemLocale: 'zh-CN' }`；`config.json` 含 `"language": "en-US"`
- **WHEN** 手改 `config.json` 的 `language` 为 `'fr'` 后 `getLanguage()`
- **THEN** `'system'`

### Requirement: IPC / preload / types（快照 1599 / 366 / 1307 持平）

- 新通道（根 `src/main/ipc.ts`）：`settings:language:get` → `getLanguageState()`；`settings:language:save` → `(_e, value: LanguageSetting) => { saveLanguage(value); return getLanguageState() }`；import 合并行追加 `; import { getLanguageState, saveLanguage } from './language'`；合并既有单表达式 handler 等量置换（**非空 1599 持平**）。
- `src/shared/types.ts`（**1307 持平**）：`import type { LanguageSetting, LanguageState } from './i18n'`（合并行）；`Api` + `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`。
- `src/preload/index.ts`（**366 持平**）：`getLanguage: () => ipcRenderer.invoke('settings:language:get')`、`saveLanguage: (value) => ipcRenderer.invoke('settings:language:save', value)`。
- `App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff。

#### Scenario: 语言状态往返

- **WHEN** 渲染层调 `window.api.saveLanguage('en-US')`
- **THEN** 返回 `LanguageState`（`setting: 'en-US'`, `locale: 'en-US'`，`systemLocale` 为系统解析值）；随后 `window.api.getLanguage()` 返回同一 `setting`

### Requirement: 渲染层运行时（`lib/i18n.ts` · `hooks/useI18n.ts` · `main.tsx` · `theme-boot.js`）

- `src/renderer/src/lib/i18n.ts`（≤95 非空，不引 React）：
  - 模块状态 `locale: Locale = 'zh-CN'`、`listeners: Set<() => void>`；
  - `getLocale()`；`subscribeLocale(listener)`（返回退订函数）；`setLocale(next)`：仅接受 `zh-CN` / `en-US`（其它忽略）；**值变化才通知 listeners**（同值不通知）；`typeof document !== 'undefined'` 时 `document.documentElement.lang = locale`；`try localStorage.setItem('lunaris:locale', locale) catch {}`；
  - `t(key, params?)` → `translate(locale, key, params)`；
  - `applyLanguageState(state)` → `setLocale(state.locale)`；
  - `initI18n()`：`try { applyLanguageState(await window.api.getLanguage()) } catch { /* 保持 zh-CN */ }`。
- `src/renderer/src/hooks/useI18n.ts`（≤45 非空）：`useI18n()` → `{ locale, t }`——`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`，`t` 绑定当前 `locale`（语言切换时订阅组件即时重渲）。
- `src/renderer/src/main.tsx`（12 → ≤15）：渲染前 `void initI18n()`。
- `src/renderer/public/theme-boot.js`（22 → ≤32）：首屏读缓存 `lunaris:locale`（兼容 `moonnest:locale`），为 `zh-CN` / `en-US` 时 `document.documentElement.lang = <值>`；`src/renderer/index.html` 保持 `lang="zh-CN"` 默认（不改）。
- 即时生效链路：`LanguageSection` 调 `saveLanguage` → 返回 `LanguageState` → `applyLanguageState` → `setLocale` → 通知订阅组件重渲 + 更新 `<html lang>` + 写缓存；重启由 `theme-boot.js`（首屏 lang）+ `initI18n()`（locale 状态）恢复。

#### Scenario: 切换、通知与持久化

- **WHEN** `setLocale('en-US')` 且已有一个监听者
- **THEN** `getLocale() === 'en-US'`；监听者恰好被调用 1 次；再次 `setLocale('en-US')` 不再通知
- **WHEN** 有 `document` / `localStorage` 环境时 `setLocale('zh-CN')`
- **THEN** `document.documentElement.lang === 'zh-CN'`；`localStorage['lunaris:locale'] === 'zh-CN'`
- **WHEN** `initI18n()` 且 `window.api.getLanguage()` 返回 `{ setting: 'en-US', locale: 'en-US', … }`
- **THEN** `getLocale() === 'en-US'`；若 `getLanguage()` 拒绝则保持 `'zh-CN'` 不抛错

### Requirement: `check:i18n` 守卫与裸中文基线（`scripts/check-i18n.mjs` · `scripts/i18n-baseline.json`）

- 用法：`npm run check:i18n`（校验）/ `node scripts/check-i18n.mjs --update`（重写基线，**只许下调 / 删除**）/ `node scripts/check-i18n.mjs --self-test`（临时夹具自检，不改仓库）。
- 字典加载：`await import(pathToFileURL(<ROOT>/src/shared/i18n/zh-CN.ts).href)` 与 `en-US.ts`（Node ≥ 22.18 原生类型擦除；两文件必须无运行时依赖）；失败输出「解释 + 替代方案」并 `exit 1`。
- **I1 字典对齐**（任一失败即报错）：① zh 与 en key 集合一致；② 值非空（`trim()` 后非空）；③ 同 key 占位符集合一致；④ en 值不含 CJK（`/[\u3400-\u9fff]/`），白名单 `EN_CJK_ALLOW = new Set(['settings.language.zh.label'])`；⑤ 同一字典文件内无重复 key。
- **I2 未使用 key**：每个 zh key 必须在 `src/**` 非测试源码（排除 `src/shared/i18n/**`）中以字符串字面量出现（`'key'` 或 `"key"`）；否则报错并提示「写全 key，不要拼接」。
- **I3 裸中文 ratchet**：
  - 扫描 `src/**/*.{ts,tsx}`（**含测试文件**；排除 `src/shared/i18n/**`）；
  - 注释掩码扫描（参考 `check-architecture.mjs` 的 `scanSource`：正确跳过块注释 / 行注释；字符串 / 模板字符串里的 `//`、`/*` 不误判为注释）；**注释里的中文不计**，逐行统计「含 CJK（`/[\u3400-\u9fff]/`）的非空行数」；
  - 基线文件 `scripts/i18n-baseline.json`：`{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根 posix 路径>": <number> } }`（key 排序、2 空格缩进、结尾 `\n`）；缺失 / 格式错 → 报错并提示运行 `--update`；
  - 违规：① 文件不在基线但计数 > 0（新增裸中文文件）；② 计数 > 基线值（超过上限）；基线文件不存在 → 仅提示可 `--update` 清理（不判失败）；计数 < 基线 → 通过并提示可 `--update` 下调；
  - `--update`：重算；若存在「不在旧基线且 > 0」或「> 旧基线值」→ **拒绝写入并 `exit 1`**；否则写回；
  - 输出仿 architecture 守卫：`i18n 守卫检查（词典 zh-CN N key / en-US N key；扫描 M 个源文件）` + `✓ I1 …` / `✓ I2 …` / `✓ I3 …` + `i18n 守卫全部通过 ✓`；失败 `✗` 明细 + `exitCode = 1`。
- `--self-test` 必须覆盖：I1 缺 key / 多 key / 空值 / 占位符不一致 / en 含 CJK（白名单放行）/ 重复 key；I2 未使用 key；I3 新文件裸中文 / 超基线 / 注释中文不计 / 字符串 `'https://x'` 之后的 CJK 仍计入 / 基线文件消失只提示不失败 / `--update` 拒绝上涨、允许下调。
- 接线：`package.json` scripts 增 `"check:i18n": "node scripts/check-i18n.mjs"`（仅 scripts 改，依赖 0 改动）；`.github/workflows/build.yml` 在 `Architecture guard` 后增 `I18n guard` 步骤（`run: npm run check:i18n`）；`AGENTS.md` §2 Commands 与补充说明同步。
- 初始基线：6-A 末尾 `--update` 生成并提交（存量约 195 个非测试文件 + 93 个测试文件；参考规模约 3,154 + 1,493 行，以守卫口径为准）；6-A 新增的非字典文件应尽量 0 裸中文。

#### Scenario: 拦截新增裸中文

- **WHEN** 新文件 `src/renderer/src/foo.tsx` 含 `const x = '中文'`
- **THEN** `npm run check:i18n` 失败并列出该文件（不在基线但计数 1）；`--update` 拒绝写入
- **WHEN** 基线内某文件新增一行中文
- **THEN** 失败并提示「超过上限（基线 N → 当前 N+1）」；`--update` 拒绝
- **WHEN** 某文件只剩注释里的中文
- **THEN** 不计入（通过）

### Requirement: i18n 域硬约束

1. **只加地基、不迁存量**：本 change 不迁移任何既有硬编码文案（`settings/copy.ts`、`errorHint.ts`、`platform.ts`、`shared/menu.ts`、`skins.ts`、`thumbs.ts`、`App.tsx`、`SettingsDialog.tsx` 等 0 diff）；语言段是唯一走字典的新界面。
2. **零新依赖 / 零网络**：不引 i18next 等；只用原生 `Intl`；`package-lock.json` 不改；不改 `build-mac.yml`。
3. **不改数据与身份**：`CURRENT_SCHEMA` 保持 12；不加 DB 迁移；`config.json` 只增 `language` 字段；`productName` / appId / `lunaris:*` 键不变。
4. **新 tsx 无裸中文**：`LanguageSection.tsx` 及 6-A 新增非字典源文件不得含裸中文字面量；字典是中文唯一来源。
5. **行数**：`zh-CN.ts` ≤80、`en-US.ts` ≤80、`index.ts` ≤130、`intl.ts` ≤60、`main/language.ts` ≤50、`lib/i18n.ts` ≤95、`hooks/useI18n.ts` ≤45、`LanguageSection.tsx` ≤150（均 ≤350）；`AppearancePanel` 232 → ≤236；`main.tsx` 12 → ≤15；`theme-boot.js` 22 → ≤32；`settingsTransfer.ts` 110 → 111；快照 `settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平（等量置换、`--snapshot` 不上升）。
6. **不改**：`SettingsDialog.tsx` / `components/settings/copy.ts` / `settingsCopy.test.ts` / `AppearancePanel` 既有文案 / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `delivery/manifest.ts` / `lib/format.ts` / 其它 `copy.ts` / `README*.md` / `CURRENT_SCHEMA` / `package-lock.json`。
7. **守卫纪律**：`check:i18n` 规则不得放宽或绕过（不靠改白名单 / 改指标 / 删基线条目放行；宽限需在 change 中说明）；`--update` 只能下调。

### Requirement: i18n 域判定 / 验收

- [ ] `i18n.test.ts` ≥9、`intl.test.ts` ≥4、`main/language.test.ts` ≥5、`renderer lib/i18n.test.ts` ≥5、`settingsTransfer.test.ts` +1（新增 ≥24；文件 93 → 97；总 ≥705）；`npm test` 全过。
- [ ] `npm run check:i18n` 通过 + `node scripts/check-i18n.mjs --self-test` 通过；`scripts/i18n-baseline.json` 已提交；`build.yml` 含 `I18n guard`；`AGENTS.md` 已同步。
- [ ] 快照持平（`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431）；`App.tsx` / `SettingsDialog.tsx` / `settings/copy.ts` / `settingsCopy.test.ts` 0 diff；零新依赖；`CURRENT_SCHEMA = 12`。
- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:i18n` / `build` / `check:screenshots`（20 场景，05 更新）全绿；真机走查（§proposal ④.12）记录齐备。
