# Delta 规格 · workspace-ux（add-i18n-foundation）

> 变更类型：ADDED + MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/workspace-ux/spec.md`。
> 状态：待施工（批次 6-A · i18n P0 基础）。设置 → 外观新增「语言」段（首个走 `t()` 字典的界面，用于验证语言切换即时生效）；`05-settings` 基线更新；**其余界面文案、六 tab 名称 / 顺序 / 图标不变**。

---

## ADDED Requirements

### Requirement: 外观页「语言」段（`components/settings/LanguageSection.tsx`）

- 新文件 `src/renderer/src/components/settings/LanguageSection.tsx`（≤150 非空，默认导出、无 props）：
  - 挂载：`let alive = true; window.api.getLanguage().then((s) => { if (alive) setSetting(s.setting) }).catch(() => undefined)`（卸载 `alive = false`）；初始 `setting = 'system'`；
  - `pick(value: LanguageSetting)`：`value === setting || saving` → 直接返回；`setSaving(true)`；`const state = await window.api.saveLanguage(value)` → `setSetting(state.setting)` + `applyLanguageState(state)`；异常吞掉保持旧值；`finally` `setSaving(false)`；
  - 选项（顺序固定）：`system`（`t('settings.language.system.label')` / `t('settings.language.system.hint')`）、`zh-CN`（`…zh.label` / `…zh.hint`）、`en-US`（`…en.label` / `…en.hint`）；
  - 渲染：`<Section title={t('settings.language.title')}>` → `<div className="grid grid-cols-3 gap-1.5">` 三张选项卡按钮：`type="button"`、`data-language-option={value}`、`aria-pressed={active}`、`disabled={saving}`、`onClick={() => void pick(value)}`；类名同主题卡：`rounded-2xl border px-2.5 py-2.5 text-left transition-colors` + 激活 `border-[var(--accent-border)] bg-[var(--accent-soft)]` / 非激活 `border-[var(--border)] bg-[var(--panel-2)] hover:border-[var(--border-strong)]`；内部 label（`span.fs-2`，激活 `text-[var(--accent-text)]` 否则 `text-[var(--text)]`）+ hint（`div.mt-1 fs-1 leading-4`，激活 `text-[var(--muted)]` 否则 `text-[var(--faint)]`）→ `<Note>{t('settings.language.desc')}</Note>`；
  - **全部文案来自 `t('settings.language.*')`（8 个 key 见 `i18n` 域），新 tsx 0 裸中文字面量**；纯灰阶、无新动效、无 `inert` / `aria-hidden`；
- 挂载点：`components/settings/AppearancePanel.tsx`（232 → ≤236）：`import LanguageSection from './LanguageSection'` + 在「主题」`</Section>` 之后、「界面风格」`<Section>` 之前渲染 `<LanguageSection />`（仅 +2 非空行；其余区块与既有文案 0 改动）；`App.tsx`（2431）/ `SettingsDialog.tsx`（173）0 diff（语言段自管状态，不经 App props）。

#### Scenario: 切换语言即时生效并持久化

- **WHEN** 打开 设置 → 外观，默认配置（`language: 'system'`，中文系统）
- **THEN** 「主题」下方出现「语言」段：标题 `语言`、三张卡片 `跟随系统 / 中文 / English`（`跟随系统` 为 `aria-pressed="true"`）、说明 `切换后立即生效，下次启动沿用这次选择。English 界面仍在逐步完善中。`
- **WHEN** 点击 `English`
- **THEN** 调 `window.api.saveLanguage('en-US')`；返回后 `applyLanguageState` 把 store 切到 `en-US`；本段文案立刻变为 `Language` / `Follow system / 中文 / English` / 英文说明（当前激活卡片 `aria-pressed="true"`），`document.documentElement.lang === 'en-US'`，`localStorage['lunaris:locale'] === 'en-US'`；其余未迁移区域保持中文（P0 预期）
- **WHEN** 再次点击当前已选中的选项（或保存进行中重复点击）
- **THEN** 不发请求、不通知
- **WHEN** 重启应用（`config.json` 含 `"language": "en-US"`）
- **THEN** 启动后语言段以英文显示、`中文` 选项文本为 `中文`（语言自称）、`<html lang="en-US">`；切回 `中文` 或 `跟随系统` 立即恢复且写回 `config.json`

### Requirement: 硬约束补充（新增 28）

28. i18n P0 语言段 UI 约束（批次 6-A）：`LanguageSection` 只调 `getLanguage` / `saveLanguage`（**不新增其它 IPC**）、状态自管（`App.tsx` / `SettingsDialog.tsx` 0 diff）；三选项 `data-language-option="system|zh-CN|en-US"`、`aria-pressed`、`disabled={saving}`、激活样式同主题卡；全部文案 `t('settings.language.*')`（新 tsx 0 裸中文）；纯灰阶、无 `inert` / `aria-hidden`；`components/settings/**` 每文件 ≤350 非空（`LanguageSection` ≤150、`AppearancePanel` ≤236）；`components/settings/copy.ts`（165）/ `settingsCopy.test.ts`（83）0 diff；语言切换必须即时生效（订阅组件重渲）且默认 `system` 下中文界面除新增段外无变化；`05-settings` 基线重录、其余 19 场景 0 差异。

---

## MODIFIED Requirements

### Requirement: 设置页设置项数量（硬约束 8，原文 → 新文）

- 原：「设置页六个标签的名称与副题以「设置页六个标签」表为准（不得再出现「外部 Agent」等旧称）；不得减少 / 新增标签或改变 id、顺序、图标与设置项数量。」
- 新：「设置页六个标签的名称与副题以「设置页六个标签」表为准（不得再出现「外部 Agent」等旧称）；不得减少 / 新增标签或改变 id、顺序、图标；**设置项数量：批次 6 起仅允许新增「外观 → 语言」一项（批次 6-A，任务单唯一批准的新设置项），其余设置项不变**。」

### Requirement: 视觉回归基线（05-settings 更新）

- `05-settings`：外观 tab 在「主题」下方新增「语言」段（标题 `语言` + 三张选项卡 `跟随系统 / 中文 / English`（激活 `跟随系统`）+ 说明 Note）；`步骤` 仍为「更多菜单 → 设置（默认外观 tab）」不变；`SCENES` 中 05 的 `state` 描述追加「主题下方含语言段（跟随系统 / 中文 / English）」。
- 只重录该场景：`npm run update:screenshots --scene 05-settings`（写 `05-settings.png` + 重写 `manifest.json`（仍 20 条））；**其余 19 场景 0 差异**（`13-pick-export-pdf` 允许既有 ~0.02% 日期差异）；全量 `npm run check:screenshots` 20 场景通过；基线图人工复核语言段可见。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `LanguageSection.tsx`（≤150）：三选项 / `data-language-option` / `aria-pressed` / `disabled` / 激活样式 / 挂载回填 / 保存并 `applyLanguageState` / 同值与保存中忽略 / 异常吞掉；0 裸中文、纯灰阶、无 `inert` / `aria-hidden`。
- [ ] `AppearancePanel.tsx`（≤236）在「主题」与「界面风格」之间挂载；`App.tsx` / `SettingsDialog.tsx` / `settings/copy.ts` / `settingsCopy.test.ts` 0 diff；六 tab 名称 / 顺序 / 图标 / 副题不变。
- [ ] 05-settings 基线更新（人工复核语言段）；其余 19 场景 0 差异；`manifest.json` 20 场景且 05 描述已更新；全量 `check:screenshots` 通过。
- [ ] `typecheck` / `test` / 守卫 / `check:i18n` / `build` 全绿。
