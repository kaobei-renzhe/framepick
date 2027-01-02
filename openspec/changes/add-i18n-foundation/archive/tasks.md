# 施工单 · add-i18n-foundation（批次 6-A：i18n P0 基础——类型化字典 + 语言设置 + `check:i18n` 守卫 + 语言段 UI）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径、§④ 12 条验收）、`tasks.md` 与 3 份 delta（新域 `i18n` / `workspace-ux` / `platform-packaging`）；涉及写入的文件先读现状：`src/main/settings.ts`（`AppConfig` 与 `readConfig/updateConfig`）、`src/main/ipc.ts`（66 行 `} from './settings'` 导入块、1365–1390 行 `settings:*` handlers）、`src/preload/index.ts`（222–225 行 `getTheme/saveTheme/getSkin/saveSkin`）、`src/shared/types.ts`（1–10 行 import 块、1086–1089 行主题 / 皮肤、`Api`）、`src/shared/settingsTransfer.ts`、`src/renderer/src/main.tsx`、`src/renderer/public/theme-boot.js`、`src/renderer/src/components/settings/{AppearancePanel.tsx,shared.tsx,AppearancePanel}`、`src/renderer/src/components/settings/settingsCopy.test.ts`、`scripts/check-architecture.mjs`（`scanSource` 注释掩码 / `--snapshot` / `--self-test` 写法）、`.github/workflows/build.yml`、`AGENTS.md`、`package.json`。
> 基线：HEAD = **`9150604`**（5-D 归档后）；工作区干净。实际：`settings.ts` 408（快照）/ `ipc.ts` 1599（快照）/ `preload` 366（快照）/ `types.ts` 1307（快照）/ `App.tsx` 2431（快照，0 diff）/ `SettingsDialog.tsx` 173 / `AppearancePanel.tsx` 232 / `settings/shared.tsx` 103 / `settings/copy.ts` 165 / `settingsTransfer.ts` 110 / `main.tsx` 12 / `theme-boot.js` 22 / `package.json` 145 / `build.yml` 66 / `AGENTS.md` 119；测试 **93 文件 / 681 用例**；截图 **20 场景**（`tests/visual/baseline/`，classic+dark，中文；`05-settings` 为外观 tab 顶部）；`CURRENT_SCHEMA = 12`；Node v22.23.4。
> 原则：**只加地基、不迁存量文案**；新界面文案全部进字典（`t('settings.language.*')`）；`App.tsx` / `SettingsDialog.tsx` 0 diff（语言段自管状态）；快照文件非空行不增（等量置换）；新文件 ≤350 非空；零新依赖；不改 schema。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`9150604`、工作区干净；记录行数（见上）；通读 §开工前读 列出的文件；`node --version` 确认 ≥ 22.18（`node -e "import('./src/shared/i18n/index.ts')"` 后续需可用）；不改代码；记录写入交付说明。

## ① 共享字典 / 运行时 / Intl

- [ ] **T2 · 新建 `src/shared/i18n/zh-CN.ts`（≤80 非空，无任何 import）+ `en-US.ts`（≤80）**：按 proposal §3.2 表逐字写 8 个 key（`settings.language.title / desc / system.label / system.hint / zh.label / zh.hint / en.label / en.hint`）；`zhCN` 用 `as const`，导出 `export type MessageKey = keyof typeof zhCN`；`enUS`：`import type { MessageKey } from './zh-CN'` + `export const enUS: Record<MessageKey, string> = { … }`（en 的 `settings.language.zh.label` 为 `中文`，其余不含中文）。
- [ ] **T3 · 新建 `src/shared/i18n/index.ts`（≤130 非空）+ `intl.ts`（≤60）**：
  - `index.ts`：`Locale` / `LanguageSetting` / `LanguageState`（`setting` / `locale` / `systemLocale`）/ `isLanguageSetting` / `resolveLocale`（显式值优先；`system` 时 `String(systemLocale ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'`）/ `interpolate(template, params?)`（`{name}` 替换；缺失 / undefined / null 保留原样；无 params 原样返回）/ `translate(locale, key, params?)`（未知 key 运行时返回 key 本身）/ `DICTIONARIES`；
  - `intl.ts`：`formatNumber(value, locale, options?)` / `formatDate(ts, locale)`（`{ year:'numeric', month:'short', day:'numeric' }`）/ `formatDateTime(ts, locale)`（再加 `{ hour:'2-digit', minute:'2-digit', hour12:false }`）；非有限数字 / 时间 → `''`。
- [ ] **T4 · 单测：新 `src/shared/i18n/i18n.test.ts`（≥9）+ `intl.test.ts`（≥4）**：按 proposal §3.6 表逐项覆盖（key 集合 / 非空 / 占位符 / en 无 CJK（白名单放行）/ translate 8 key 逐一双语 / 未知 key / interpolate 全分支 / resolveLocale 全分支 / isLanguageSetting 全分支；formatNumber / formatDate / formatDateTime 稳健断言 + 无效输入 `''`）。测试用例名用英文即可。

## ② 主进程：设置持久化 / IPC / preload / types / 配置迁移

- [ ] **T5 · 新建 `src/main/language.ts`（≤50 非空）**：`getLanguage()` / `saveLanguage(value)`（`readConfig` / `updateConfig`；非法归一 `'system'`）/ `getLanguageState()`（`setting = getLanguage()`；`systemLocale = resolveLocale('system', app.getLocale())`；`locale = setting === 'system' ? systemLocale : setting`）。
- [ ] **T6 · 改 `src/main/settings.ts`（408 持平，快照）+ `src/shared/settingsTransfer.ts`（110 → 111）+ `src/shared/types.ts`（1307 持平）+ `src/preload/index.ts`（366 持平）+ `src/main/ipc.ts`（1599 持平）**：
  - `settings.ts`：`AppConfig` 增 `language?: LanguageSetting` + `import type { LanguageSetting } from '../shared/i18n'`；**非空仍 408**（合并 import 成员 / 合并短行等量置换，列前后非空行；不得 `--snapshot` 上调）；
  - `settingsTransfer.ts`：`SETTINGS_EXPORT_KEYS` 加 `'language'`；
  - `types.ts`：import i18n 类型（与既有 import 合并行）；`Api` 增 `getLanguage: () => Promise<LanguageState>` 与 `saveLanguage: (value: LanguageSetting) => Promise<LanguageState>`（并入 1086–1089 行主题 / 皮肤方法所在行或压行置换），非空仍 1307；
  - `preload/index.ts`：`getLanguage: () => ipcRenderer.invoke('settings:language:get')`、`saveLanguage: (value) => ipcRenderer.invoke('settings:language:save', value)`（与 222–225 行合行置换），非空仍 366；
  - `ipc.ts`：import 合并行追加 `; import { getLanguageState, saveLanguage } from './language'`；注册 `ipcMain.handle('settings:language:get', () => getLanguageState())` 与 `ipcMain.handle('settings:language:save', (_e, value: LanguageSetting) => { saveLanguage(value); return getLanguageState() })`（并确保 `LanguageSetting` 类型可用：并入既有 `'../shared/types'` 导入块或从 i18n 导入）；合并既有 3 行单表达式 handler（如 `settings:grownFeatures:save` → 1 行）等量置换，非空仍 1599。
- [ ] **T7 · 单测：新 `src/main/language.test.ts`（≥5）+ `src/shared/settingsTransfer.test.ts` +1**：mock `electron`（`app.getPath` → 临时 userData、`app.getLocale` → 可变值）；覆盖默认 `system` / `saveLanguage('en-US')` 落盘并读回 / `getLanguageState()` 三字段（显式 en 时 `systemLocale` 仍为系统解析值）/ 手改非法值归一 `system` / `en-GB → en-US` 与 `zh-TW → zh-CN`。`settingsTransfer.test.ts`：`config.language='en-US'` 时 `buildSettingsFile` 导出含 `language`、`parseSettingsFile` 透传。

## ③ 渲染层：运行时 / hook / 语言段 UI

- [ ] **T8 · 新建 `src/renderer/src/lib/i18n.ts`（≤95 非空）+ `src/renderer/src/hooks/useI18n.ts`（≤45）+ 改 `src/renderer/src/main.tsx`（12 → ≤15）+ `src/renderer/public/theme-boot.js`（22 → ≤32）**：
  - `lib/i18n.ts`（不引 React）：`getLocale` / `subscribeLocale`（返回退订）/ `setLocale(next)`（仅接受 `zh-CN` / `en-US`；值变化才通知；`typeof document !== 'undefined'` 时写 `document.documentElement.lang`；`try localStorage.setItem('lunaris:locale', locale)`）；`t(key, params?)`；`applyLanguageState(state)`；`initI18n()`（`window.api.getLanguage()` → `applyLanguageState`，catch 保持 `zh-CN`）；
  - `hooks/useI18n.ts`：`useI18n()` → `{ locale, t }`（`useSyncExternalStore(subscribeLocale, getLocale, getLocale)`；`t` 绑当前 `locale`）；
  - `main.tsx`：`import { initI18n } from './lib/i18n'` + 渲染前 `void initI18n()`；
  - `theme-boot.js`：读 `lunaris:locale`（兼容 `moonnest:locale`），值为 `zh-CN` / `en-US` 时 `document.documentElement.lang = <value>`（放 try 块内；不动主题 / 皮肤逻辑）。
- [ ] **T9 · 新建 `src/renderer/src/components/settings/LanguageSection.tsx`（≤150 非空）+ 改 `AppearancePanel.tsx`（232 → ≤236）**：按 proposal §3.4：
  - 默认导出、无 props；`useState<LanguageSetting>('system')` + `saving`；挂载 `getLanguage()` 回填（卸载安全）；`pick(value)` 同值 / saving 忽略 → `saveLanguage(value)` → `setSetting` + `applyLanguageState(state)` → `finally setSaving(false)`（异常吞掉）；
  - `<Section title={t('settings.language.title')}>`：`grid grid-cols-3 gap-1.5` 三按钮（顺序 `system` / `zh-CN` / `en-US`；`type="button"`、`data-language-option={value}`、`aria-pressed={active}`、`disabled={saving}`、样式同主题卡）→ label + hint（`t(labelKey)` / `t(hintKey)`）→ `<Note>{t('settings.language.desc')}</Note>`；
  - 新 tsx **0 裸中文**（除注释外不出现中文字符）；纯灰阶、无新动效、无 `inert` / `aria-hidden`；
  - `AppearancePanel.tsx`：import + 在「主题」`</Section>` 之后、「界面风格」`<Section>` 之前渲染 `<LanguageSection />`（仅 +2 非空行；其余 0 改动）。
- [ ] **T10 · 单测：新 `src/renderer/src/lib/i18n.test.ts`（≥5）**：默认 `zh-CN`；`setLocale('en-US')` 更新 + 通知 1 次；同值不通知；`t()` 双语切换；`vi.stubGlobal` `document` / `localStorage` 验证 `documentElement.lang` 与 `lunaris:locale` 写入、非法值忽略；`applyLanguageState` / `initI18n`（stub `window.api.getLanguage` 成功 en-US / reject 保持 zh-CN）。

## ④ 守卫、文档、截图与回归

- [ ] **T11 · 新建 `scripts/check-i18n.mjs` + `scripts/i18n-baseline.json` + 改 `package.json` / `.github/workflows/build.yml` / `AGENTS.md`**：按 proposal §3.5：
  - 脚本头用法注释三行（`npm run check:i18n` / `--update` / `--self-test`）；动态 `import()` 两个字典（失败给出解释 + 替代方案）；I1（key 集合 / 非空 / 占位符 / en 无 CJK（白名单 `settings.language.zh.label`）/ 重复 key）、I2（非测试源码 + 排除 `src/shared/i18n/**` 的字面量引用）、I3（注释掩码扫描 `src/**/*.{ts,tsx}` 含测试，排除 `src/shared/i18n/**`；逐行 CJK 计数对比基线；新文件 >0 / 超基线报错；消失只提示）；`--update` 只许下调 / 删除（上涨或新文件裸中文拒绝并 exit 1）；`--self-test` 覆盖 §3.5 列出的全部自检点（临时目录夹具）；输出与退出码符合 §3.5；
  - 施工末尾（所有代码 / 测试落定后）跑 `node scripts/check-i18n.mjs --update` 生成 `scripts/i18n-baseline.json`；核对 6-A 新增非字典文件为 0（或尽量少）并记录；
  - `package.json`：scripts 增 `"check:i18n": "node scripts/check-i18n.mjs"`（放在 `check:architecture` 后），依赖 0 改动；
  - `build.yml`：`Architecture guard` 步骤之后加 `- name: I18n guard` / `run: npm run check:i18n`；
  - `AGENTS.md`：§2 Commands 加 `npm run check:i18n` 一行 + 补充说明加「新界面文案必须进 `src/shared/i18n` 字典，不得在 ts / tsx 写裸中文；改文案先跑 `check:i18n`」。
- [ ] **T12 · 截图 05 重录 + 全套回归 + 走查 + 交付**：
  - `scripts/check-screenshots.mjs`：`SCENES` 里 `05-settings` 的 `state` 描述追加「外观 tab 在主题下方含语言段（跟随系统 / 中文 / English）」；
  - 只跑 `npm run update:screenshots --scene 05-settings`（写 `05-settings.png` + 重写 `manifest.json`（20 条），**不要跑全量 update**）→ 人工复核新 05 基线（语言段：标题 `语言`、三张选项卡、激活 `跟随系统`、说明 Note）→ `npm run check:screenshots` 全量 **20 场景通过**（05 新基线 0 差异；其余 19 场景 0 差异、`13` 既有日期差异）；
  - 全套：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:i18n`（含 `--self-test`）/ `build` 全过；行数与边界核对（proposal §④.11 + §② 硬边界，列前后非空行）；
  - 按 proposal §④.12 真机走查（切换 English → 语言段即时变英文 / `documentElement.lang` / `config.json.language` → 重启保持 → 切回；导出配置含 language）；
  - 交付说明：commit hash、文件、行数前后（快照 408 / 1599 / 366 / 1307 / 2431 持平 + 其余）、测试数、截图归因、基线规模（文件数 / 行数）、走查记录；一个 commit（「批次 6-A」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不迁移任何既有文案：`components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）/ `AppearancePanel` 既有区块文案 / `errorHint.ts` / `platform.ts` / `shared/menu.ts` / `skins.ts` / `thumbs.ts` / `llm.ts` / `quota.ts` / `delivery/manifest.ts` / `lib/format.ts` / `App.tsx`（2431 0 diff）/ `SettingsDialog.tsx`（173 0 diff）/ 其它 `copy.ts` 全部 0 diff。
- 快照文件非空行不增（`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431），等量置换、不得上调；新文件（`src/shared/i18n/*`（字典与纯逻辑 / intl / 测试）、`src/main/language.ts`、`renderer lib/i18n.ts` / `hooks/useI18n.ts` / `LanguageSection.tsx`）≤350 非空（见 §② 表具体上限）；`AppearancePanel` ≤236；`main.tsx` ≤15；`theme-boot.js` ≤32。
- 新 tsx 无裸中文字面量；渲染层错误统一 `explainError`；弹层 / 无障碍既有约束照旧（本 change 不加弹层）。
- 零新依赖（不引任何 i18n 库）；不改 `package-lock.json`；不改 `CURRENT_SCHEMA`（12）/ DB / `productName` / appId / `lunaris:*` 键；不成对 key 不搞复数引擎；不做双语截图 / 不改 `build-mac.yml` / 不改 README。
- 不建 `v*` tag、不 push、不归档；不在产品文案里承诺未验证能力。
