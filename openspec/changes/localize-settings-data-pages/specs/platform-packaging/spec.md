# Delta 规格 · platform-packaging（localize-settings-data-pages）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-E · i18n 设置域三段）。视觉回归中文 22 → **25 场景**（新增 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`）、英文 6 → **10 场景**（+`18-about-metrics` / `23` / `24` / `25`）；本 change 无打包 / 更新 / 发布配置改动。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行追加 6-E）

- 追加：中文 `tests/visual/baseline/` **25 场景**（新增 `23-settings-semantic` / `24-settings-storage` / `25-settings-about`，由 `node scripts/check-screenshots.mjs --update --scene <id>` 单场景生成）；英文 `tests/visual/baseline-en/` **10 场景**（`01` / `05` / `08` / `18-about-metrics` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` / `23-settings-semantic` / `24-settings-storage` / `25-settings-about` + `manifest.json` `locale: "en-US"`）；`SCENES` 23 / 24 / 25 与 `18` 标 `en: true`；脚本新增 `tpl(key, params)` 模板助手，18 的等待条件改 `tpl` + `[data-metrics-line]` 逐行 JSON 比对 + `DICT['settings.about.versionSection']` / `diagSection`；23 / 24 / 25 等待文本取 `DICT[...]`；`package.json` 与 npm scripts **无改动**。
- 口径不变：截图仅本地必跑（`build.yml` / `build-mac.yml` 不改，CI 不跑截图）；英文基线只收 `en: true` 场景；旧 22 张中文 PNG（含 18）0 diff；`24-settings-storage` 只截滚到底的静态尾部（顶部 `.smoke/visual-<时间戳>` 运行期路径不入基线）；`23-settings-semantic` 录制前须核对仓库开发模型目录 `models/chinese-clip`（`model_quantized.onnx` 190,842,404 B / `vocab.txt` 109,540 B）存在且大小一致；`25-settings-about` 显示 `版本 0.10.1`（发版 bump 后需单场景重录，记观察）。

### Requirement: 验收记录追加（6-E）

- [ ] 2027-01-02 批次 6-E（`localize-settings-data-pages`）：零新依赖（`package*.json` 无 diff）；`tsconfig.json` 仅新增 `"allowImportingTsExtensions": true` 1 行（字典分片 `.ts` 后缀相对导入）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（**312** 非测试文件、快照 29 不上升；字典拆为入口 + 6 分片，全部 ≤350 非空；行数上限见 proposal §3.3）；`check:i18n` 全绿 + `--self-test` 通过（字典 **593 key**；基线由 268 文件 / 4,406 行下调，报实际，预期约 253 文件 / 约 4,182 行）；`npm test` **99 文件 / ≥726 用例**（+1 文件 `semanticText.test.ts`；`metricsView.test.ts` +1、`thumbs.test.ts` +1、`settingsCopy.test.ts` 改写、`i18n.test.ts` 593）；`copy.ts` 删除且 `from './copy'` 0 命中；中文截图 **25 场景**（新增 23 / 24 / 25；旧 22 张 PNG 0 diff；`13` 既有日期差异）；英文截图 **10 场景**（+18 / 23 / 24 / 25）0 差异并人工复核无残留中文 / 无溢出 / 24 无运行期路径；`build` 通过；`build.yml` / `build-mac.yml` 0 diff；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新（中文 25 场景 / 英文 10 场景 / 18 英文化 / 23·24·25 新场景 / `tpl` 助手 / 23 模型目录前置条件 / 24 底部对齐 / 25 版本号观察）；`build.yml` 与 `build-mac.yml` 0 diff；`package.json` 无 diff；`tsconfig.json` 仅 +`allowImportingTsExtensions` 1 行；`check-architecture.mjs` / `architecture-baseline.json` 0 diff（350 上限未放宽）。
- [ ] `check:screenshots`（zh 25 场景 0 差异）与 `check:screenshots:en`（10 场景 0 差异）均通过；验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线前后 / 新增 PNG 字节）。
