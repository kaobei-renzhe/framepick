# Delta 规格 · platform-packaging（localize-shell-chrome）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-F · i18n 外壳）。视觉回归中文 25 → **26 场景**（新增 `26-help-dialog`）、英文 10 → **12 场景**（+`07-command-palette` / `26-help-dialog`，全部重录）；原生应用菜单改为按 locale 安装并在切换语言时重装；本 change 无打包 / 更新 / 发布配置改动。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行追加 6-F）

- 追加：中文 `tests/visual/baseline/` **26 场景**（新增 `26-help-dialog`，由 `node scripts/check-screenshots.mjs --update --scene 26-help-dialog` 单场景生成）；英文 `tests/visual/baseline-en/` **12 场景**（`01-welcome` / `05-settings` / `07-command-palette` / `08-onboarding-steps` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about` / `26-help-dialog` + `manifest.json` `locale: "en-US"`）；`SCENES` 的 `07-command-palette` 与新增 `26-help-dialog` 标 `en: true`；脚本 8 类外壳中文选择器改 `DICT[...]` / `tpl(...)` / `data-search-input` / `nav button[data-mode]`；`package.json` 与 npm scripts **无改动**。
- 口径不变：截图仅本地必跑（`build.yml` / `build-mac.yml` 不改，CI 不跑截图）；英文基线只收 `en: true` 场景；旧 25 张中文 PNG（含 07）0 diff；`13-pick-export-pdf` 允许既有日期差异；外壳英文化后英文 05 / 18–25 的背景顶栏 / 侧栏 / 工具栏全部变英文属预期，12 场景全量重录后为新基线；`26-help-dialog` 依赖 07 之后命令面板仍开且空查询（记观察）；主进程 `installAppMenu(locale)` 与 `settings:language:save` 重装菜单 + `setTitle` 无新 IPC / 无 config 键变化。

### Requirement: 验收记录追加（6-F）

- [ ] 2027-01-02 批次 6-F（`localize-shell-chrome`）：零新依赖（`package*.json` 无 diff）；`tsconfig.json` 无 diff；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（**319** 非测试文件、快照 29 不上升；`Sidebar` ≤1449 / `Toolbar` ≤922 / `main/ipc.ts` ≤1599 只降不涨；新增 4 对分片各 ≤170 非空；行数上限见 proposal §3.3）；`check:i18n` 全绿 + `--self-test` 通过（字典 **1026 key**；基线由 254 文件 / 4,182 行下调，报实际，预期约 237 文件 / 约 3,780 行）；`npm test` **101 文件 / ≥733 用例**（+2 文件 `platform.test.ts` / `menu.test.ts`；`paletteItems.test.ts` +2、`errorHint.test.ts` +1、`lib/i18n.test.ts` 补 title 断言、`i18n.test.ts` 1026）；`features/update/copy.ts` 已删除且 0 引用；中文截图 **26 场景**（新增 `26-help-dialog`；旧 25 张 PNG 0 diff；`13` 既有日期差异）；英文截图 **12 场景**（+07 / 26，05 / 18–25 背景外壳英文化后重录）0 差异并人工复核无残留中文 / 无溢出；`build` 通过（含主进程 bundle 引 `../shared/i18n` 与 `.ts` 后缀分片）；`build.yml` / `build-mac.yml` 0 diff；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新（中文 26 场景 / 英文 12 场景 / 07 英文化 / `26-help-dialog` 新场景 / 8 类选择器本地化 / 26 流程）；`build.yml` 与 `build-mac.yml` 0 diff；`package.json` / `package-lock.json` / `tsconfig.json` 无 diff；`check-architecture.mjs` / `architecture-baseline.json` 0 diff（350 上限未放宽）。
- [ ] `check:screenshots`（zh 26 场景 0 差异）与 `check:screenshots:en`（12 场景 0 差异）均通过；验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线前后 / 新增 PNG 字节）。
