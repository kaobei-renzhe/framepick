# Change 提案 · add-i18n-foundation（批次 6-A：i18n P0 基础——类型化字典 + 语言设置（跟随系统 / 中文 / English）+ `check:i18n` 守卫 + 语言段 UI）

> 状态：**待施工**。建立日期：2027-01-02。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》**批次 6 · 英文界面 i18n** 的 P0 阶段；《拾帧_路线图素材与待议清单.md》§5.3 五阶段方案（P0 基础 → P1 外壳 → P2 主链路 → P3 数据与内容 → P4 验收）；《拾帧_产品路线图_v0.1.md》Phase 3「英文界面 i18n」。
> **批次 6 拆法（5 个 change，本文另附拆法说明，供后续排期）**：
> - **6-A `add-i18n-foundation`（本篇 · P0 基础）**：字典 + `t()` + 语言设置 + `Intl` 工具 + `lang` 属性 + `check:i18n` 守卫（含裸中文 ratchet 基线）+ 语言设置 UI（首个走字典的界面，证明即时生效）。
> - 6-B `localize-shell`（P1 外壳）：主进程菜单 / 欢迎 / 首启引导 / 设置壳与 6 页文案 / 侧栏 / 工具栏 / 空态 / 错误框架（`errorHint` key 化）/ 快捷键帮助 / 关于 / 系统对话框 + 英文截图基线（`--locale en`）起步。
> - 6-C `localize-main-flows`（P2 主链路）：导入 / 画廊与筛选 / 灯箱 / 挑片台 / 选片交付 / 选片册 / 成片导出 / 打包交付 / 备份诊断 / 设置其余页 + 20 场景中英双套截图 + 英文溢出修补。
> - 6-D `localize-content-data`（P3 数据与内容）：分类 / 人像维度 / 器材场景显示标签（存储层只存 id / 规范 key）、AI 提示词与回复语言、导出命名与清单模板、XMP 口径、FTS 英文短词评估（评估先行，改 schema 另开迁移 change）。
> - 6-E `i18n-acceptance`（P4 验收）：`check:i18n` 基线收口（白名单清零）、中英双套 20 场景全量通过 + 溢出巡检、README 两版更新、真机走查与发版检查。
> **批次 6 全部完成（P4）前不发正式版本**（中间 change 合入 `feat/pc-local` 不会发布；「不做半吊子翻译」指不发布半成品英文界面）。
> 基线：`feat/pc-local` @ 5-D 归档后 HEAD（**`9150604`**）；工作区干净；测试 **93 文件 / 681 用例**；截图 **20 场景**（`tests/visual/baseline/`，classic + dark，中文）；`CURRENT_SCHEMA = 12`；快照 29 条（含 `settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431）；Node **v22.23.4**。

---

## ① Why（为什么改）

- **现状（2027-01-02 预扫，行口径见 §3.5）**：非测试 `src/**/*.{ts,tsx}` 297 个文件中 **195 个**含中文行（约 **3,154** 行，renderer 约 2,252 / main+shared 约 902）；**93 个测试文件全部**含中文断言（约 1,493 行）。`src/renderer/index.html` 写死 `<html lang="zh-CN">`；全仓库无 i18n 依赖、无 locale 读取（`app.getLocale()` / `navigator.language` 均未用）、无语言设置；主进程菜单 / 对话框 / 错误文案均为中文硬编码。路线图列出的退出条件之一是「英文界面覆盖全部主链路且中英双套截图通过」。
- **没有地基就动不了任何字符串**：需要先有「值不值得折腾」的证明——类型化字典（编译期保证 zh/en key 对齐）、一个真实可切换并即时生效 / 持久化的语言设置、`Intl` 日期数字工具、`html lang` 跟随，以及一个能拦住「以后新写的界面又随手写中文」的守卫（ratchet 基线）。
- **守卫先行**：一旦开始批量迁移（6-B/6-C），如果没有 `check:i18n` 与裸中文基线，新代码会继续新增中文硬编码，迁移永远追不上新增。所以守卫与基线必须在 P0 落地，并在 CI（`build.yml`）生效。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/shared/i18n/zh-CN.ts`（≤80 非空，**无任何 import**） | `export const zhCN = { 'settings.language.title': '语言', … } as const`（§3.2 表 8 个 key）；`export type MessageKey = keyof typeof zhCN` |
| **新增** `src/shared/i18n/en-US.ts`（≤80 非空） | `import type { MessageKey } from './zh-CN'`；`export const enUS: Record<MessageKey, string> = { … }`——缺 key / 多 key / 拼错 key 在 `typecheck` 直接报错 |
| **新增** `src/shared/i18n/index.ts`（≤130 非空） | `Locale = 'zh-CN' \| 'en-US'`；`LanguageSetting = 'system' \| Locale`；`LanguageState { setting: LanguageSetting; locale: Locale; systemLocale: Locale }`；`isLanguageSetting(value): value is LanguageSetting`；`resolveLocale(setting, systemLocale)`；`interpolate(template, params?)`；`translate(locale, key, params?)`；`DICTIONARIES`（§3.1 / §3.2） |
| **新增** `src/shared/i18n/intl.ts`（≤60 非空） | `formatNumber(value, locale, options?)`；`formatDate(ts, locale)`；`formatDateTime(ts, locale)`（`Intl.NumberFormat` / `Intl.DateTimeFormat`；无效数字 / 时间返回 `''`）（§3.3） |
| **新增** `src/main/language.ts`（≤50 非空） | `getLanguage()`（读 `config.json.language`，非法 / 缺省 → `'system'`）；`saveLanguage(value)`（非法归一 `'system'` 后写回，返回保存值）；`getLanguageState()`（`setting = getLanguage()`、`systemLocale = resolveLocale('system', app.getLocale())`、`locale = setting === 'system' ? systemLocale : setting`） |
| `src/main/settings.ts`（**408 持平，快照**） | `AppConfig` 增 `language?: LanguageSetting`（`import type { LanguageSetting } from '../shared/i18n'`）；**非空行 408 持平**（合并 import 成员 / 合并行等量置换；快照不得上调） |
| `src/shared/types.ts`（**1307 持平**） | `import type { LanguageSetting, LanguageState } from './i18n'`（与既有 import 合并行）；`Api` 增 `getLanguage: () => Promise<LanguageState>` / `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（并入主题 / 皮肤方法所在行，压行置换） |
| `src/shared/settingsTransfer.ts`（110 → **111**） | `SETTINGS_EXPORT_KEYS` 增 `'language'`（语言偏好随配置导出 / 导入；非法值导入后由 `getLanguage()` 归一为 `'system'`） |
| `src/preload/index.ts`（**366 持平**） | `getLanguage: () => ipcRenderer.invoke('settings:language:get')`、`saveLanguage: (value) => ipcRenderer.invoke('settings:language:save', value)`（与 `getTheme/saveTheme/getSkin/saveSkin` 合行置换） |
| `src/main/ipc.ts`（**1599 持平**） | 注册 `settings:language:get` → `getLanguageState()`；`settings:language:save` → `(_e, value: LanguageSetting) => { saveLanguage(value); return getLanguageState() }`；import 合并行追加 `; import { getLanguageState, saveLanguage } from './language'`；合并既有 3 行单表达式 handler（如 `settings:grownFeatures:save`）等量置换，非空仍 1599 |
| **新增** `src/renderer/src/lib/i18n.ts`（≤95 非空） | 渲染层 store：`getLocale()` / `subscribeLocale(listener)` / `setLocale(next)`（值变化才通知；写 `document.documentElement.lang = locale`；缓存 `localStorage['lunaris:locale']`）/ `t(key, params?)`（读当前 locale 调 `translate`）/ `applyLanguageState(state)`（`setLocale(state.locale)`）/ `initI18n()`（`window.api.getLanguage()` → `applyLanguageState`，失败保持 `'zh-CN'`）（§3.4） |
| **新增** `src/renderer/src/hooks/useI18n.ts`（≤45 非空） | `useI18n(): { locale, t }`：`useSyncExternalStore(subscribeLocale, getLocale, getLocale)` + 绑定 locale 的 `t`（语言切换时订阅组件即时重渲） |
| `src/renderer/src/main.tsx`（12 → ≤15） | `import { initI18n } from './lib/i18n'` + 渲染前 `void initI18n()` |
| `src/renderer/public/theme-boot.js`（22 → ≤32） | 首屏脚本读缓存 `lunaris:locale`（兼容旧键 `moonnest:locale`），为 `'zh-CN'` / `'en-US'` 时提前 `document.documentElement.lang = locale`（避免 React 启动前 lang 与缓存不一致） |
| **新增** `src/renderer/src/components/settings/LanguageSection.tsx`（≤150 非空） | 设置 → 外观 → 「语言」段（§3.4）：`<Section title={t('settings.language.title')}>` 三张选项卡 `跟随系统 / 中文 / English`（`data-language-option` + `aria-pressed` + `disabled={saving}`，样式仿主题卡片：`rounded-2xl border px-2.5 py-2.5 text-left transition-colors`，激活 `border-[var(--accent-border)] bg-[var(--accent-soft)]`）+ `<Note>{t('settings.language.desc')}</Note>`；挂载 `window.api.getLanguage()` 回填 `setting`；点选 `window.api.saveLanguage(value)` → `applyLanguageState(state)`（即时生效）；**全部文案 `t('settings.language.*')`、无任何裸中文** |
| `src/renderer/src/components/settings/AppearancePanel.tsx`（232 → ≤236） | `import LanguageSection from './LanguageSection'`；在「主题」`</Section>` 之后、「界面风格」`<Section>` 之前渲染 `<LanguageSection />`；其余区块 / 文案 0 改动 |
| **新增** `scripts/check-i18n.mjs` | `npm run check:i18n` 守卫：**I1** 字典对齐（key 一致 / 非空 / 占位符一致 / en 不含中文（白名单）/ 重复 key）；**I2** 未使用 key；**I3** 裸中文 ratchet（对照 `scripts/i18n-baseline.json`）；`--update` 重写基线（**只许下调 / 删除，出现上涨或新文件裸中文直接拒绝**）；`--self-test` 临时夹具自检（§3.5） |
| **新增** `scripts/i18n-baseline.json` | `{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根路径>": <非注释含 CJK 行数>, … } }`（key 排序、结尾换行）——由 `--update` 在施工末尾生成并提交 |
| `package.json`（仅 scripts） | 增 `"check:i18n": "node scripts/check-i18n.mjs"`（放在 `check:architecture` 之后）；依赖 0 改动 |
| `.github/workflows/build.yml` | 在 `Architecture guard` 步骤之后增 `- name: I18n guard` / `run: npm run check:i18n` |
| `AGENTS.md` | §2 Commands 加 `npm run check:i18n` 一行与说明；补充说明加一句：新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文 |
| 测试（新增 ≥24；文件 93 → 97） | 新 `src/shared/i18n/i18n.test.ts`（≥9）、新 `src/shared/i18n/intl.test.ts`（≥4）、新 `src/main/language.test.ts`（≥5）、新 `src/renderer/src/lib/i18n.test.ts`（≥5）、`src/shared/settingsTransfer.test.ts` +1（`language` 进白名单 / 导入透传）→ `npm test` **97 文件 / ≥705 用例**（§3.6） |
| 截图 | `05-settings` 重录（外观页「主题」之后新增「语言」段：标题 `语言` + 三张选项卡 `跟随系统 / 中文 / English` + 说明 Note；`SCENES` 里 05 的 `state` 描述同步追加「主题下方含语言段」）；**其余 19 场景 0 差异**（`13-pick-export-pdf` 既有日期差异）；只跑 `npm run update:screenshots --scene 05-settings`，再 `npm run check:screenshots` 全量 **20 场景通过** |

**明确不做（硬边界）**：

- **不迁移任何既有硬编码文案**（`settings/copy.ts`、`errorHint.ts`、`platform.ts`、`shared/menu.ts`、`skins.ts`、`thumbs.ts`、`App.tsx`、`SettingsDialog.tsx`、各 panel / 组件的中文全部原样留给 6-B / 6-C）；**`App.tsx`（2431）/ `SettingsDialog.tsx`（173）/ `components/settings/copy.ts`（165）/ `settingsCopy.test.ts` 0 diff**。
- 不引入任何 i18n 依赖（不装 i18next / react-i18next / intl-messageformat；只用原生 `Intl`）；不加 ICU 复数引擎（复数用成对 key 约定，见 §3.2）；不改 `productName` / `appId` / `userData` / `lunaris:*` 内部键。
- 不改 `CURRENT_SCHEMA`（12）/ 不加 DB 迁移；`config.json` 只增 `language` 一个字段（默认 `'system'`，缺省等价旧行为）；不改其它设置项 / 六 tab 名称、顺序、图标。
- 不改 `package-lock.json`（仅 `package.json` 的 `scripts` 加一行）；不改 `build-mac.yml`（该 workflow 只跑 icon + `dist:mac`，不跑守卫，维持现状）；不改 README（P4 统一更新）。
- 不做双语截图基线（6-B 起引入 `--locale en` + 英文基线目录）；本 change 只保证中文默认态除 05 外 0 差异、语言段切 English 后其自身文案即时变英文。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 语言模型（`src/shared/i18n/index.ts`）

```ts
export type Locale = 'zh-CN' | 'en-US'
export type LanguageSetting = 'system' | Locale
export interface LanguageState {
  setting: LanguageSetting
  /** 解析后的实际界面语言：setting === 'system' 时等于 systemLocale */
  locale: Locale
  /** 系统语言解析结果（app.getLocale() → Locale），供「跟随系统」提示与测试用 */
  systemLocale: Locale
}
export function isLanguageSetting(value: unknown): value is LanguageSetting  // 'system' | 'zh-CN' | 'en-US'
export function resolveLocale(setting: LanguageSetting, systemLocale: string): Locale {
  if (setting === 'zh-CN' || setting === 'en-US') return setting
  return String(systemLocale ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
}
```

- 只有两种界面语言：`zh-CN`、`en-US`。系统语言识别规则：以小写 `zh` 开头（`zh`、`zh-CN`、`zh-TW`、`zh-Hans`…）→ `zh-CN`；其它一律 `en-US`（不识别其它语言，回落英文）。
- 设置默认值 `'system'`（中文系统上行为与现状完全一致）。`AppConfig.language` 的非法值（手改配置 / 旧导入文件）在 `getLanguage()` 归一为 `'system'`；`saveLanguage()` 收到非法值也存 `'system'`。

### 3.2 类型化字典与运行时（`zh-CN.ts` / `en-US.ts` / `index.ts`）

- `zh-CN.ts`：**无任何 import**（`check:i18n` 会用 `node` 直接 `import()` 它，且它是 `MessageKey` 的唯一来源）；`export const zhCN = { … } as const`；`export type MessageKey = keyof typeof zhCN`。
- `en-US.ts`：`import type { MessageKey } from './zh-CN'`；`export const enUS: Record<MessageKey, string> = { … }`（编译期强制 key 完全对齐）。
- `index.ts`：`const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { 'zh-CN': zhCN, 'en-US': enUS }`；`interpolate(template, params?)`：把 `{name}`（`[a-zA-Z0-9_]+`）替换为 `params[name]` 的 `String()`；**`params` 缺失 / 该名为 `undefined` 或 `null` → 保留 `{name}` 原样**（不抛错，方便测试与可发现性）；重复占位全部替换；无 params 直接返回 template。`translate(locale, key, params?)`：取对应字典的 template → `interpolate`；**运行时未知 key（类型断言绕过）返回 key 本身**，不抛错。
- **占位符命名**：`{name}` 风格（不用 `%s` / `${}`）；同一 key 的 zh / en 必须使用**同一组**占位符名。
- **复数约定（P0 只立规矩，不引引擎）**：可数名词用成对 key `..._one` / `..._other`，调用方按 `count === 1` 选 key 并传 `{ n: count }`；`check:i18n` 若发现只有其中一半不单独报错（由测试 / 评审把关），但 en 值一般形如 `{n} photo` / `{n} photos`。
- **key 必须写全，不得动态拼接**（如 `t(('a.' + x) as MessageKey)`）——动态 key 会触发 I2「未使用 key」告警；需要按值选 key 时用显式映射表（`{ a: 'key.a', b: 'key.b' }`）。
- **P0 初始字典（恰 8 个 key，全部被 `LanguageSection` 使用；守卫 I2 要求无未使用 key）**：

  | key | zh-CN | en-US |
  | --- | --- | --- |
  | `settings.language.title` | `语言` | `Language` |
  | `settings.language.desc` | `切换后立即生效，下次启动沿用这次选择。English 界面仍在逐步完善中。` | `Changes apply immediately and are remembered next launch. The English interface is still being completed.` |
  | `settings.language.system.label` | `跟随系统` | `Follow system` |
  | `settings.language.system.hint` | `系统是中文就显示中文，其它语言显示 English` | `Chinese on Chinese systems, English otherwise` |
  | `settings.language.zh.label` | `中文` | `中文`（**en 字典中唯一允许含中文的 key**，语言自称） |
  | `settings.language.zh.hint` | `始终显示简体中文` | `Always use Simplified Chinese` |
  | `settings.language.en.label` | `English` | `English` |
  | `settings.language.en.hint` | `始终显示英文（逐步完善中）` | `Always use English (still being completed)` |

  > `settings.language.desc` 的「English 界面仍在逐步完善中」是如实说明（P0–P3 期间英文未全量覆盖）；6-C / P4 完成后由对应 change 改写本条（届时 05 基线随该 change 重录）。

### 3.3 `Intl` 日期 / 数字（`src/shared/i18n/intl.ts`）

```ts
export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions): string
// 非有限数（NaN / ±Infinity）→ ''
export function formatDate(ts: number, locale: Locale): string
// Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' })，如 zh-CN「2027年1月2日」/ en-US「Jan 2, 2027」
export function formatDateTime(ts: number, locale: Locale): string
// 同上 + { hour: '2-digit', minute: '2-digit', hour12: false }，如「2027年1月2日 15:04」/「Jan 2, 2027, 15:04」
// 非有限时间戳（!Number.isFinite(ts)）→ ''
```

- P0 只提供工具与单测；**既有调用点（`delivery/manifest.ts` 的 `formatDateTime`、`lib/format.ts` 的 `formatBytes` 等）不迁移**（6-C 随对应界面一起迁）。`Intl` 输出随 ICU 版本可能略有差异，测试断言用「包含年份 / zh ≠ en / 无效返回 `''`」这类稳健断言，不写死整串（除 `formatNumber(1234567, 'en-US') === '1,234,567'` 这类稳定输出）。

### 3.4 渲染层运行时与语言设置 UI

- **`src/renderer/src/lib/i18n.ts`**（不引 React）：
  ```ts
  let locale: Locale = 'zh-CN'
  const listeners = new Set<() => void>()
  export function getLocale(): Locale
  export function subscribeLocale(listener: () => void): () => void   // 返回退订
  export function setLocale(next: Locale): void
    // 仅接受 'zh-CN' | 'en-US'；locale 变化才通知 listeners（同一值重复调用不通知）
    // typeof document !== 'undefined' 时 document.documentElement.lang = locale
    // try localStorage.setItem('lunaris:locale', locale) catch {}
  export function t(key: MessageKey, params?: Record<string, string | number>): string  // translate(locale, key, params)
  export function applyLanguageState(state: LanguageState): void      // setLocale(state.locale)
  export async function initI18n(): Promise<void>
    // try { applyLanguageState(await window.api.getLanguage()) } catch { /* 保持 zh-CN */ }
  ```
- **`src/renderer/src/hooks/useI18n.ts`**：`useI18n()` → `{ locale, t }`（`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t` 用 `useMemo` / `useCallback` 绑定当前 `locale`，`locale` 变化即换新 `t` → 订阅组件即时重渲）。
- **启动**：`main.tsx` 渲染前 `void initI18n()`；`theme-boot.js` 在 React 启动前读 `lunaris:locale` 缓存（兼容旧键 `moonnest:locale`）提前设 `<html lang>`（只接受 `zh-CN` / `en-US`）；`index.html` 保持 `lang="zh-CN"` 默认；`initI18n()` 返回后以 `LanguageState.locale` 为准（覆盖缓存）。
- **`components/settings/LanguageSection.tsx`**（默认导出、无 props）：
  - 挂载：`let alive = true; window.api.getLanguage().then((s) => alive && setSetting(s.setting)).catch(() => undefined)`（卸载 `alive = false`）；
  - `pick(value)`：`value === setting || saving` → 直接返回；`saving = true`；`const state = await window.api.saveLanguage(value)` → `setSetting(state.setting)` + `applyLanguageState(state)`；异常吞掉（保持旧值）；`finally` `saving = false`；
  - 选项（按此顺序）：`{ value: 'system', labelKey: 'settings.language.system.label', hintKey: 'settings.language.system.hint' }`、`{ value: 'zh-CN', …zh… }`、`{ value: 'en-US', …en… }`；
  - 渲染：`<Section title={t('settings.language.title')}>` → `<div className="grid grid-cols-3 gap-1.5">` 三按钮（`type="button"`、`data-language-option={value}`、`aria-pressed={active}`、`disabled={saving}`、`onClick={() => void pick(value)}`、样式同主题卡：`rounded-2xl border px-2.5 py-2.5 text-left transition-colors` + active `border-[var(--accent-border)] bg-[var(--accent-soft)]` / 非 active `border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]`）：`<span className="fs-2 …">{t(labelKey)}</span>`（active `text-[var(--accent-text)]` 否则 `text-[var(--text)]`）+ `<div className="mt-1 fs-1 leading-4 …">{t(hintKey)}</div>`（active `text-[var(--muted)]` 否则 `text-[var(--faint)]`）→ `<Note>{t('settings.language.desc')}</Note>`；
  - 纯灰阶、无新动效、无 `inert` / `aria-hidden`；新 tsx **0 裸中文**（连注释外的中文都不要）。
- **`AppearancePanel.tsx`**：把 `<LanguageSection />` 放在「主题」`</Section>` 与「界面风格」`<Section>` 之间（第二段）；`App.tsx` / `SettingsDialog.tsx` 不改（语言段自管状态）。

### 3.5 `check:i18n` 守卫与裸中文基线（`scripts/check-i18n.mjs`）

用法（脚本头注释同 `check-architecture.mjs` 风格）：

```
npm run check:i18n                             校验 I1 字典对齐 / I2 未使用 key / I3 裸中文 ratchet
node scripts/check-i18n.mjs --update           重算并重写 scripts/i18n-baseline.json（只许下调 / 删除；上涨直接拒绝）
node scripts/check-i18n.mjs --self-test        临时目录夹具自检（不改仓库）
```

- **字典加载**：`await import(pathToFileURL(<ROOT>/src/shared/i18n/zh-CN.ts).href)` 与 `en-US.ts`（Node ≥ 22.18 原生 TS 类型擦除；两个文件必须无运行时依赖）；导入失败时输出「无法加载字典（解释）→ 确认 Node 版本 ≥ 22.18 或检查字典文件是否含运行时 import（替代）」并 `exit 1`。
- **I1 字典对齐**（任一失败即报错）：
  1. zh 与 en 的 key 集合一致（列出缺失 / 多余的 key）；
  2. 值为非空字符串（`trim()` 后非空）；
  3. 同一 key 的占位符集合一致（`/\{([a-zA-Z0-9_]+)\}/g` 收集、去重排序后比较）；
  4. en 值不含 CJK（`/[\u3400-\u9fff]/`），白名单 `EN_CJK_ALLOW = new Set(['settings.language.zh.label'])`；
  5. 同一字典文件内无重复 key（文本扫描 `^\s*(?:'([^']+)'|"([^"]+)"|([A-Za-z_][\w]*))\s*:` 收集，重复即报错）。
- **I2 未使用 key**：每个 zh key 必须在 `src/**` 的**非测试**源码（排除 `src/shared/i18n/**`）里以字符串字面量出现（`'key'` 或 `"key"`）；未出现 → 报错并列出，提示「写全 key，不要拼接」。
- **I3 裸中文 ratchet**：
  - 扫描 `src/**/*.{ts,tsx}`（**含测试文件**；排除 `src/shared/i18n/**`）；
  - 用**注释掩码**扫描（参考 `check-architecture.mjs` 的 `scanSource`：正确跳过块注释 `/* … */` 与行注释 `// …`，字符串 / 模板字符串里的 `//`、`/*` 不得被当作注释；**注释里的中文不计**，代码 / 字符串行里的中文计入），逐行统计「**含 CJK（`/[\u3400-\u9fff]/`）的非空行数**」；
  - 读取 `scripts/i18n-baseline.json`（`{ "version": 1, "metric": "cjk-lines", "files": { "<相对仓库根 posix 路径>": <number> } }`；文件缺失 / 格式错 → 报错并提示运行 `--update` 生成）；
  - 违规：① 文件不在基线但计数 > 0（新增裸中文文件）；② 计数 > 基线值（超过上限）；③ 基线里的文件已不存在 → 仅提示可 `--update` 清理（不判失败）；低于基线 → 通过并提示「可运行 --update 下调」；
  - `--update`：重算全量；若存在「不在旧基线且计数 > 0」或「计数 > 旧基线值」→ **拒绝写入**并 `exit 1`（基线只许降）；否则写回（key 按字典序排序、2 空格缩进、结尾 `\n`）；
  - 输出仿 architecture 守卫：`i18n 守卫检查（词典 zh-CN N key / en-US N key；扫描 M 个源文件）` + `✓ I1 字典对齐（…）` / `✓ I2 未使用 key（0 个）` / `✓ I3 裸中文 ratchet（基线 X 个文件 / Y 行，均未超过上限）` + `i18n 守卫全部通过 ✓`；失败列 `✗` 明细与 `process.exitCode = 1`。
- **`--self-test`**（用 `mkdtempSync` 夹具 + 子进程 / 同进程调用核心函数，不触碰仓库）：覆盖 I1 缺 key / 多 key / 空值 / 占位符不一致 / en 含 CJK（白名单 key 放行）/ 重复 key；I2 未使用 key；I3 新文件裸中文 / 超基线 / 注释中文不计 / 字符串 `'https://x'` 之后的 CJK 仍计入 / 基线文件消失只提示不失败 / `--update` 拒绝上涨、允许下调。
- **接线**：`package.json` scripts 增 `"check:i18n": "node scripts/check-i18n.mjs"`；`.github/workflows/build.yml` 在 `Architecture guard` 后加 `I18n guard` 步骤；`AGENTS.md` Commands 与补充说明同步（见 §②）。
- **初始基线**：6-A 施工末尾跑 `node scripts/check-i18n.mjs --update` 生成并提交（存量 195 个非测试文件 + 93 个测试文件的中文行数全部入账；**6-A 新增的非字典源文件 / 测试文件应尽量 0 裸中文**——测试名用英文、断言走 `translate('zh-CN', key)` 或字典值；若确有残留会被记入基线，越少越好）。参考规模：非测试约 3,154 行 / 测试约 1,493 行（守卫实际口径为准）。

### 3.6 测试矩阵（新增 ≥24 用例；文件 93 → 97；总 ≥705）

| 文件 | 用例（≥） |
| --- | --- |
| 新 `src/shared/i18n/i18n.test.ts`（≥9） | zh / en key 集合一致；全部值非空且 trim 后非空；每个 key 占位符集合一致；en 不含 CJK（白名单 `settings.language.zh.label` 放行）；`translate('zh-CN' / 'en-US', key)` 返回对应字典值（8 个 key 逐一）；运行时未知 key 返回 key 本身；`interpolate`（单 / 多占位 / 重复占位 / 缺参保留 / 数字转字符串 / 无 params 原样）；`resolveLocale`（显式 zh/en 不受 systemLocale 影响；system + `zh-CN` / `zh-TW` / `zh` / `ZH` → zh-CN；system + `en-US` / `en-GB` / `fr-FR` / `''` → en-US）；`isLanguageSetting`（3 个合法值 true；`'en'` / `'zh'` / `'EN'` / `null` / `1` false） |
| 新 `src/shared/i18n/intl.test.ts`（≥4） | `formatNumber(1234567, 'en-US') === '1,234,567'`、`formatNumber(1234.5, 'zh-CN')` 含 `1,234.5`、NaN / Infinity → `''`；`formatDate(ts, 'zh-CN')` 与 `'en-US'` 均含 `2027` 且两者不等、NaN → `''`；`formatDateTime` 含年份与 `15:04`（`hour12: false`）且 zh ≠ en、NaN → `''` |
| 新 `src/main/language.test.ts`（≥5） | mock `electron`（`app.getPath` → 临时 userData、`app.getLocale` → 可变值）：默认 `getLanguage() === 'system'`、`getLanguageState()` 为 `{ setting:'system', locale:<按系统语言>, systemLocale:<同> }`；`saveLanguage('en-US')` 写入 `config.json.language` 且再次 `getLanguage()` 读回 `'en-US'`；`getLanguageState()` 在 `setting='en-US'` 时 `locale='en-US'` 且 `systemLocale` 仍为系统解析值；非法值（手写 `config.json` 为 `'fr'` / `saveLanguage('fr' as …)`）归一 `'system'`；系统语言 `en-GB` → `systemLocale='en-US'`、`zh-TW` → `'zh-CN'` |
| 新 `src/renderer/src/lib/i18n.test.ts`（≥5） | 默认 `getLocale() === 'zh-CN'`；`setLocale('en-US')` 更新 `getLocale()` 且监听者恰好收到 1 次通知；同值重复 `setLocale` 不再通知；`t()` 随 locale 返回 zh / en 文案（用 `settings.language.title` 等）；stub `document` / `localStorage` 时 `setLocale` 写 `documentElement.lang` 与 `lunaris:locale`（无效值忽略）；`applyLanguageState` / `initI18n`（stub `window.api.getLanguage` 返回 `en-US` 状态 → locale 变 en-US；reject 时保持 zh-CN） |
| `src/shared/settingsTransfer.test.ts` +1 | `config` 含 `language: 'en-US'` 时 `buildSettingsFile` 导出 `payload.config.language === 'en-US'`；`parseSettingsFile` 导入透传 `language`（白名单内） |

- 完成条件：`npm test` 全过、**97 文件 / ≥705 用例**（报实际）；新增非测试文件行数 ≤ 上限（§② 表）；`npm run check:i18n`、`node scripts/check-i18n.mjs --self-test` 通过。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **字典与类型对齐**：`zh-CN.ts`（无 import、`as const`、恰 8 个 key 与 §3.2 表逐字一致）→ `MessageKey`；`en-US.ts`（`Record<MessageKey, string>`、逐字一致、zh 语言自称 key 的 en 值为 `中文`）；`index.ts` 导出 `Locale` / `LanguageSetting` / `LanguageState` / `isLanguageSetting` / `resolveLocale` / `interpolate` / `translate` / `DICTIONARIES`；`i18n.test.ts` ≥9 全过。
2. **运行时规则**：`interpolate`（缺失占位保留、重复替换、数字转字符串）；`translate` 未知 key 返回 key 本身；`resolveLocale`（`zh*` → zh-CN，其它 → en-US，显式值优先）；`isLanguageSetting` 全分支；`i18n.test.ts` 断言覆盖。
3. **`Intl` 工具**：`intl.ts` 三函数按 §3.3 实现（含非有限返回 `''`）；`intl.test.ts` ≥4 断言稳健（不写死依赖 ICU 的整串，除 `1,234,567`）。
4. **语言设置持久化与配置迁移**：`AppConfig.language?: LanguageSetting`（`settings.ts` **408 持平**，快照不上调）；`src/main/language.ts` `getLanguage` / `saveLanguage` / `getLanguageState`（默认 `'system'`；非法归一；`systemLocale` 来自 `app.getLocale()`）；`settingsTransfer.ts` `SETTINGS_EXPORT_KEYS` 含 `'language'`；`language.test.ts` ≥5、`settingsTransfer.test.ts` +1 全过。
5. **IPC / preload / types 快照**：`settings:language:get` / `settings:language:save` 返回 `LanguageState`；根 `ipc.ts` **1599 持平**；`preload` **366 持平**（`getLanguage` / `saveLanguage`）；`types.ts` **1307 持平**（`Api` 2 方法 + i18n 类型 import）；`App.tsx` 2431 / `SettingsDialog.tsx` 173 **0 diff**。
6. **渲染层运行时与即时生效**：`lib/i18n.ts`（`getLocale` / `subscribeLocale` / `setLocale` / `t` / `applyLanguageState` / `initI18n`；值变化才通知；`document.documentElement.lang` 跟随；缓存 `lunaris:locale`）；`hooks/useI18n.ts`（`useSyncExternalStore` + 绑 locale 的 `t`）；`main.tsx` 渲染前 `void initI18n()`；`theme-boot.js` 读缓存预置 `lang`（只认 `zh-CN` / `en-US`，兼容 `moonnest:locale`）；`lib/i18n.test.ts` ≥5 全过；`index.html` 未改（默认 `lang="zh-CN"`）。
7. **语言设置 UI**：`LanguageSection.tsx`（≤150）按 §3.4：三选项（`跟随系统 / 中文 / English`，`data-language-option`、`aria-pressed`、`disabled={saving}`）、`<Note>{t('settings.language.desc')}</Note>`、加载回填 / 保存并 `applyLanguageState` / 同值与保存中忽略 / 异常吞掉；**新 tsx 0 裸中文**；纯灰阶；挂 `AppearancePanel.tsx`（232 → ≤236，第二段「主题」与「界面风格」之间）；`components/settings/copy.ts` / `settingsCopy.test.ts` 0 diff。
8. **守卫 `check:i18n`**：`scripts/check-i18n.mjs` 实现 I1 / I2 / I3 与 `--update`（只降）/ `--self-test`，输出与退出码符合 §3.5；`scripts/i18n-baseline.json` 由 `--update` 生成并提交（排序、结尾换行；含存量 195 非测试 + 93 测试文件；6-A 新增非字典文件尽量 0 行）；`package.json` scripts 增 `check:i18n`（依赖 0 改动）；`build.yml` 在 `Architecture guard` 后增 `I18n guard` 步骤；`AGENTS.md` 同步；`npm run check:i18n` 与 `--self-test` 通过。
9. **截图 20 场景**：`05-settings` 重录（只跑 `npm run update:screenshots --scene 05-settings`；基线图人工复核：外观 tab 在「主题」下方新增「语言」段——标题 `语言`、三张选项卡 `跟随系统 / 中文 / English`（当前激活 `跟随系统`）、说明 Note）；`SCENES` 05 的 `state` 描述追加「主题下方含语言段」；**其余 19 场景 0 差异**（`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）；`manifest.json` 仍 20 场景；全量 `npm run check:screenshots` **20 场景通过**。
10. **单测与守卫**：新增 ≥24 用例（i18n ≥9 / intl ≥4 / main language ≥5 / renderer i18n ≥5 / settingsTransfer +1）；文件 93 → **97**；`npm test` 全过（总 ≥705，报实际）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（快照 29 不上调）/ `check:i18n`（含 `--self-test`）/ `build` 全绿。
11. **边界**：不迁移既有文案、不改六 tab 名称 / 顺序 / 图标；`App.tsx` / `SettingsDialog.tsx` / `components/settings/copy.ts` / `settingsCopy.test.ts` / `platform.ts` / `shared/menu.ts` / `errorHint.ts` / `lib/format.ts` / `delivery/manifest.ts` / `CURRENT_SCHEMA`（12）0 diff；零新依赖（不引 i18next 等）；`productName` / appId / `lunaris:*` 键不变；不改 `build-mac.yml` / README / `package-lock.json`（`package.json` 仅 scripts 一行）。
12. **真机走查与交付**：① 开发模式启动（或临时在 userData 跑）→ 设置 → 外观：见「语言」段，默认选中「跟随系统」；② 点 `English` → 语言段立即变英文（标题 `Language`、选项 `Follow system / 中文 / English`、说明英文）、其余未迁移区域仍中文（预期）；DevTools 查看 `document.documentElement.lang === 'en-US'`；`config.json` 出现 `"language": "en-US"`；③ 关闭重开 → 语言段仍为英文选中、`<html lang="en-US">`；④ 切回 `中文` / `跟随系统` 立即恢复且 `config.json` 同步；⑤ 导出配置 JSON 含 `"language"`；⑥ `npm run check:i18n` 与 `--self-test` 通过；⑦ 提交说明：commit hash、文件、行数前后、测试数、截图归因、走查记录；一个 commit（「批次 6-A」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：语言选项、生效时机与「English 仍在逐步完善」如实写在界面与规格里；默认 `system` 不改变中文用户现状。
- II 用户数据：`config.json` 只增 `language` 字段（可缺省）；不动图库 / 索引 / 原图；不改 `CURRENT_SCHEMA`。
- III 迁移：旧配置无 `language` → `'system'`；非法值归一；无 DB 迁移；`lunaris:*` 键与旧缓存键兼容读取。
- IV 验证：共享纯函数单测（i18n / intl）、主进程设置单测、渲染层 store 单测、`check:i18n`（含 `--self-test`）与 ratchet 基线、20 场景截图回归、真机走查（切换即时生效 + 重启持久化 + `lang` 属性）。
- V 本地优先：全部本机；零新依赖；零网络变化。
