# Delta 规格 · platform-packaging（add-i18n-foundation）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 6-A · i18n P0 基础）。本 change 无打包 / 更新 / 发布配置改动；新增 `check:i18n` 守卫并接入 `build.yml`。

---

## MODIFIED Requirements

### Requirement: 工程守卫（表格「工程守卫」行追加）

- 追加：`scripts/check-i18n.mjs`（`npm run check:i18n`；`node scripts/check-i18n.mjs --update` 只许下调、`--self-test` 临时夹具自检；规则见 `i18n` 域）+ `scripts/i18n-baseline.json`（裸中文行数基线，`{ version: 1, metric: 'cjk-lines', files: { … } }`）。
- `build.yml`：在 `Architecture guard` 步骤之后新增
  ```yaml
      - name: I18n guard
        run: npm run check:i18n
  ```
- `package.json`：`scripts` 增 `"check:i18n": "node scripts/check-i18n.mjs"`（仅 scripts 一行；依赖 / `package-lock.json` 无 diff）；`build-mac.yml` 不改（维持只跑 icon + `dist:mac`）。

### Requirement: 验收记录追加（6-A）

- [ ] 2027-01-02 批次 6-A（`add-i18n-foundation`）：零新依赖（`package*.json` 仅 scripts 增 `check:i18n`，依赖无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（非测试文件数实录、快照 29 不变——`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平）；`check:i18n` 全绿 + `--self-test` 通过；`npm test` **97 文件 / ≥705 用例**（+4 文件 / +≥24）；截图 20 场景（`05-settings` 更新为含语言段，其余 19 场景 0 差异，`13` 既有日期差异）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `scripts/check-i18n.mjs` / `scripts/i18n-baseline.json` 存在并提交；`package.json` 含 `check:i18n`；`build.yml` 含 `I18n guard` 步骤；`AGENTS.md` Commands 已更新。
- [ ] `npm run check:i18n` 与 `node scripts/check-i18n.mjs --self-test` 通过；`--update` 只许下调（夹具验证）。
- [ ] 验收记录按实际数字填写（文件 / 用例 / 非测试文件数 / 基线规模）。
