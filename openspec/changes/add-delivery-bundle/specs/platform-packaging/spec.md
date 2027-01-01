# Delta 规格 · platform-packaging（add-delivery-bundle）

> 变更类型：ADDED + MODIFIED。完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工（批次 4-E）。视觉回归 16 → 17 场景；`FinalsExportDialog.tsx` 快照下调；零新依赖（不生成 zip）；`CURRENT_SCHEMA` 仍 12。

---

## ADDED Requirements

### Requirement: 交付增强的工程约束（批次 4-E）

- **零新依赖**：`package.json` / `package-lock.json` SHALL 无 diff；不引入 zip / 压缩库；交付包为文件夹（`成片/` + `交付清单.txt` + `交付清单.json`），由用户自行压缩发送；
- **schema 不变**：`CURRENT_SCHEMA` 保持 **12**，不新增迁移步骤；`db.ts` 非空 777 持平；
- **快照 ratchet**：`scripts/architecture-baseline.json` 仅允许下调 `src/renderer/src/components/FinalsExportDialog.tsx`（470 → 新值，经 `node scripts/check-architecture.mjs --snapshot` 写入并更新 `generatedAtCommit`）；其余快照（含 `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527）SHALL NOT 上升；
- **新文件 ≤350 非空行**：`src/main/delivery/{verify,manifest,bundle,ipc}.ts` 与测试、`src/renderer/src/features/delivery/{copy,view,FinalsResultPanel,BundleResultPanel,ProjectDeliverDialog}.ts(x)`、`features/delivery/view.test.ts`、`features/projects/ProjectHeaderActions.tsx`；`finals.ts`（213 → ≤260）≤350；`ProjectDetail.tsx` ≤343（只减不增）；
- **无 Electron 依赖的纯逻辑可单测**：`verify.ts` / `manifest.ts` / `bundle.ts`（`options.now` 注入）不直接依赖 `BrowserWindow`；`bundleProject` 单测走既有 SQLite 测试夹具；
- **不加 zip / 不做交付历史表**；不新增设置项；`delivery:bundle` 不写回 `finalsDefaults`。

#### Scenario: 快照与依赖守卫

- **WHEN** 执行 `npm run check:architecture` 与 `git diff --stat package.json package-lock.json`
- **THEN** 守卫全绿、快照仅 `FinalsExportDialog.tsx` 下调（`generatedAtCommit` 更新）、其余条目不变；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`

---

## MODIFIED Requirements

### Requirement: 视觉回归基线（16 → 17 场景）

`scripts/check-screenshots.mjs` + `tests/visual/baseline/` SHALL 由 16 场景增至 **17 场景**（1480×920、classic + dark 不变）：

- **新增 `17-delivery-bundle`**：16 场景截图后 `Esc` 关回传弹窗 → 直插 DB 将 16 场景 fixture 的 `retouched[0]`、`retouched[1]` 置 `flag = 1` → 点 `[data-deliver-tab="projects"]` → 打开项目「冬日街拍」→ 点 `[data-project-action="bundle"]` → 等 `#project-deliver-title` 且正文含 `客户要的成片 · 2 张`、`全部成片 · 3 张`、`打包完成后标记项目为已交付` → 移开鼠标 + `settle` → 截图；期望：默认选中「客户要的成片 · 2 张」、勾选已交付、取消 / 选择位置并打包可见；
- **更新 `14-project-detail`**：头部动作区新增「打包交付」按钮（其余元素与统计数字不变：入围 6 · 已修 4 · 已选 3 · 已交付 0）；
- 其余 15 场景 SHALL 0 差异（`13-pick-export-pdf` 既有日期问题 <0.05% 阈值允许）；
- 更新基线须显式 `npm run update:screenshots` 并人工复核 `14-project-detail.png` / `17-delivery-bundle.png`，复跑 **17 场景通过**；`manifest.json` 17 场景。

#### Scenario: 17 场景复跑

- **WHEN** `npm run build && npm run check:screenshots`（更新基线后复跑）
- **THEN** 17 场景通过（新基线 0 差异；`13-pick-export-pdf` 允许既有日期差异）；`manifest.json` 的 `scenes` 含 `17-delivery-bundle`

### Requirement: 平台域验收记录补充（批次 4-E）

- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全绿；
- [ ] `check:architecture`：0 环 / 0 越界 / 0 禁用词；快照仅 `FinalsExportDialog.tsx` 下调；新文件全部 ≤350；`--self-test` 通过；
- [ ] `npm test` 84 文件 / ≥569 用例（实际数写入交付说明）；`CURRENT_SCHEMA = 12`；`package*.json` 无 diff；
- [ ] 视觉回归 17 场景（新增 `17-delivery-bundle`、更新 `14-project-detail`、其余 15 场景 0 差异）；
- [ ] 真机走查记录齐备（见 `delivery` 域 / proposal §④.14）；mac 未实机（本 change 无平台相关改动，无需重测）。
