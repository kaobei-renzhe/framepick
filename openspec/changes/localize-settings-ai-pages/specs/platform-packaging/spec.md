# Delta 规格 · platform-packaging（localize-settings-ai-pages）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-D · i18n 设置域二段）。视觉回归中文 20 → **22 场景**（新增 `21-settings-llm` / `22-settings-agent`）、英文 3 → **6 场景**（+`19-agent-write-confirm` / `21` / `22`）；本 change 无打包 / 更新 / 发布配置改动。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行追加 6-D）

- 追加：中文 `tests/visual/baseline/` **22 场景**（新增 `21-settings-llm` / `22-settings-agent`，由 `node scripts/check-screenshots.mjs --update --scene <id>` 单场景生成）；英文 `tests/visual/baseline-en/` **6 场景**（`01` / `05` / `08` / `19-agent-write-confirm` / `21-settings-llm` / `22-settings-agent` + `manifest.json` `locale: "en-US"`）；`SCENES` 21 / 22 与 `19` 标 `en: true`；19 的中文文本定位改 `DICT[...]`（`settings.agent.*`）；21 / 22 等待文本取 `DICT['settings.llm.enableLabel']` / `DICT['settings.agent.pageTitle']` / `DICT['settings.agent.enableLabel']`；`package.json` 与 npm scripts **无改动**。
- 口径不变：截图仅本地必跑（`build.yml` / `build-mac.yml` 不改，CI 不跑截图）；英文基线只收 `en: true` 场景；旧 20 张中文 PNG 0 diff。

### Requirement: 验收记录追加（6-D）

- [ ] 2027-01-02 批次 6-D（`localize-settings-ai-pages`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（**305** 非测试文件、快照 29 不上升；行数上限见 proposal §3.3）；`check:i18n` 全绿 + `--self-test` 通过（字典 **339 key**；基线由 281 文件 / 4,611 行下调，报实际，预期约 267 文件 / 约 4,415 行）；`npm test` **98 文件 / ≥722 用例**（+1 文件 `llmHint.test.ts`；`agentConnection.test.ts` +1、`settingsCopy.test.ts` 改写、`i18n.test.ts` 339）；中文截图 **22 场景**（新增 21 / 22；旧 20 张 PNG 0 diff；`13` 既有日期差异）；英文截图 **6 场景**（+19 / 21 / 22）0 差异并人工复核无残留中文 / 无溢出；`build` 通过；`build.yml` / `build-mac.yml` 0 diff；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新（中文 22 场景 / 英文 6 场景 / 19 英文化 / 21·22 新场景）；`build.yml` 与 `build-mac.yml` 0 diff；`package.json` 无 diff。
- [ ] `check:screenshots`（zh 22 场景 0 差异）与 `check:screenshots:en`（6 场景 0 差异）均通过；验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线前后 / 新增 PNG 字节）。
