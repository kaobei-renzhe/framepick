# Delta 规格 · platform-packaging（localize-welcome-onboarding）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-B · i18n P1 首段）。视觉回归脚本增 `--locale zh|en` 与英文基线目录；本 change 无打包 / 更新 / 发布配置改动。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行追加）

- 追加：`scripts/check-screenshots.mjs` 支持 `--locale zh|en`（默认 `zh`；`BASELINE_DIR` = `tests/visual/baseline` / `tests/visual/baseline-en`，`DIFF_DIR` = `.cache/screenshot-diff` / `.cache/screenshot-diff-en`；启动前写 `userData/config.json` 的 `language`）；`SCENES` 条目可标 `en: true`（当前 `01-welcome`、`08-onboarding-steps`），en 模式只截图 / 比对 `en: true` 场景；manifest 顶层带 `locale`（zh 基线仅加 `"locale": "zh-CN"`，英文基线 `tests/visual/baseline-en/manifest.json` 带 `"locale": "en-US"` 且只收 `en: true` 场景）。
- `package.json` scripts 增：`"check:screenshots:en": "node scripts/check-screenshots.mjs --check --locale en"`、`"update:screenshots:en": "node scripts/check-screenshots.mjs --update --locale en"`（仅 scripts，依赖无 diff）。
- 口径不变：截图仍**仅本地必跑**（`build.yml` / `build-mac.yml` 不改，CI 不跑截图）；`update:screenshots`（中文）仍只由 WorkBuddy 在归档/必要时执行；英文基线由后续迁移 change 逐步扩充（先补 `en: true` 再 `update:screenshots:en`）。

### Requirement: 验收记录追加（6-B）

- [ ] 2027-01-02 批次 6-B（`localize-welcome-onboarding`）：零新依赖（`package*.json` 仅 `scripts` 增 2 条，依赖无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（非测试文件数实录、快照 29 不上升——`Welcome.tsx` ≤435；`App.tsx` 2431 / `types.ts` 1307 / `ipc.ts` 1599 / `preload` 366 / `settings.ts` 408 0 diff）；`check:i18n` 全绿 + `--self-test` 通过（字典 69 key；基线由 290 文件 / 4,706 行下调至 285 文件 / 4,653 行或更少）；`npm test` **97 文件 / ≥717 用例**（+≥5 用例）；中文截图 20 场景 0 差异（`tests/visual/baseline/*.png` 0 diff；`manifest.json` 仅 +`locale`）；英文截图 2 场景（`baseline-en/01-welcome`、`08-onboarding-steps`）0 差异；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新（`--locale` / `baseline-en` / manifest `locale` / 两个 npm scripts）；`build.yml` 与 `build-mac.yml` 0 diff。
- [ ] `check:screenshots`（zh 20 场景 0 差异）与 `check:screenshots:en`（2 场景 0 差异）均通过；验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线前后）。
