# Delta 规格 · platform-packaging（localize-settings-shell-appearance）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-C · i18n 设置域首段）。视觉回归英文基线扩到 **3 场景**（新增 `05-settings`）；本 change 无打包 / 更新 / 发布配置改动。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行追加 6-C）

- 追加：英文基线 `tests/visual/baseline-en/` 由 2 场景扩到 **3 场景**（`01-welcome`、`05-settings`、`08-onboarding-steps` + `manifest.json` `locale: "en-US"`）；`SCENES` 的 `05-settings` 标 `en: true`；脚本对设置页的定位改稳定钩子（`[data-settings-tab="about"|"agent"]`、`#settings-close`、外观 tab 等待文本取字典 `settings.appearance.skinSection`）；`package.json` 与 npm scripts **无改动**（6-B 已加 `check:screenshots:en` / `update:screenshots:en`）。
- 口径不变：中文 `tests/visual/baseline/` 20 张 PNG 与 `manifest.json` 0 diff；截图仍**仅本地必跑**（`build.yml` / `build-mac.yml` 不改，CI 不跑截图）；英文基线只收 `en: true` 场景。

### Requirement: 验收记录追加（6-C）

- [ ] 2027-01-02 批次 6-C（`localize-settings-shell-appearance`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（非测试文件数实录、快照 29 不上升；`SettingsDialog.tsx` ≤185 / `shared.tsx` ≤112 / `AppearancePanel.tsx` ≤250 / `copy.ts` ≤158 / `skins.ts` ≤56 / `thumbs.ts` ≤90）；`check:i18n` 全绿 + `--self-test` 通过（字典 124 key；基线由 285 文件 / 4,653 行下调至 281 文件 / 4,608 行或更少）；`npm test` **97 文件 / 719 用例**（+2 用例：`skins.test.ts` +1、`thumbs.test.ts` +1）；中文截图 20 场景 0 差异（`tests/visual/baseline/*.png` 与 `manifest.json` 0 diff）；英文截图 **3 场景**（新增 `baseline-en/05-settings.png`）0 差异并人工复核无溢出；`build` 通过；`build.yml` / `build-mac.yml` 0 diff；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新（英文基线 3 场景 / `05-settings` 加入 en 名单 / 脚本稳定钩子）；`build.yml` 与 `build-mac.yml` 0 diff；`package.json` 无 diff。
- [ ] `check:screenshots`（zh 20 场景 0 差异）与 `check:screenshots:en`（3 场景 0 差异）均通过；验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线前后）。
