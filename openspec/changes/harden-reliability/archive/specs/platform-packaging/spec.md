# Delta 规格 · platform-packaging（harden-reliability）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 5-D）。本 change 无打包 / 更新 / 发布配置改动；仅视觉回归场景数 19 → 20 与验收记录。

---

## MODIFIED Requirements

### Requirement: 视觉回归（表格「视觉回归」行）

- 原：`tests/visual/baseline/` **19 场景** 1480×920 基线（classic+dark；01–19，含 5-B `18-about-metrics`、5-C `19-agent-write-confirm`）。
- 新：**20 场景**（01–20），追加 5-D **`20-crash-recovery`**（崩溃后诊断包引导弹窗：启动前种子 `userData/session.json` `fatal: true` + 固定 `summary`；截图后点「知道了」关闭；场景清单与断言见 `workspace-ux` 域）。其余口径（仅本地必跑、未接 CI、`update:screenshots` 后人工复核）不变。
- 硬约束 8 / 10 与其余行不变（快照 29 条）。

### Requirement: 验收记录追加（5-D）

- [ ] 2027-01-02 批次 5-D（`harden-reliability`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（非测试文件数实录、快照 29 无变化、`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平）；`npm test` **93 文件 / ≥676 用例**（+5 文件 / +≥32）；截图 20 场景（新增 `20-crash-recovery`，其余 19 场景 0 差异，`13` 既有日期差异）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] 视觉回归行更新为 20 场景（含 `20-crash-recovery`）；`check:screenshots` 20 场景通过；`manifest.json` 20 场景。
- [ ] 验收记录按实际数字填写（文件 / 用例 / 非测试文件数）。
