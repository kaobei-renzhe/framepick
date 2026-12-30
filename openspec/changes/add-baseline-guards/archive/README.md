# 归档说明 · add-baseline-guards（批次 0：基线冻结与护栏）

**归档日期**：2026-12-31
**施工方**：Trae（commit `321d203 feat(guards): 批次 0 基线冻结与护栏` + 修复 `06bdc82 fix(guards): 批次 0 AC8 修复`）
**提案方 / 验收方**：WorkBuddy（change 四件套 `2ad2744`；验收含全套命令复跑 + 截图两次稳定 + 负向验证）
**结果**：**12/12 条验收全部通过** → 本 change 归档；两份 specs delta 已合入 `openspec/specs/platform-packaging/spec.md` 与 `openspec/specs/workspace-ux/spec.md`。
**性质**：批次 0 只加脚本、基线、守卫与 CI 步骤，**零产品代码 / 样式 / 数据库 / 依赖改动**。

---

## 交付物（commit `321d203` + `06bdc82`）

| 类型 | 文件 |
| --- | --- |
| 统计 | `scripts/stats.mjs`（`npm run stats`）— 双行数口径、分区、Top10 巨石、import 图 SCC/出度、禁用词计数 |
| 架构守卫 | `scripts/check-architecture.mjs`（`npm run check:architecture`，含 `--self-test` / `--snapshot`）+ `scripts/architecture-baseline.json`（31 个 >350 非空行文件快照） |
| 视觉基线 | `scripts/check-screenshots.mjs`（`--check` / `--update` / `--theme` / `--scene` / `--keep-temp`）+ `tests/visual/baseline/` 6 张 PNG（1480×920、classic + dark）+ `manifest.json` |
| 性能 | `npm run perf:check` 别名；`baseline.md §⑥` 记录 3 万条库实测（**仅记录，非 CI 门槛**） |
| CI | `.github/workflows/build.yml` 在 `Icon check` 后新增 `Architecture guard` 一步（截图 diff 按 T12 决定不接 CI：本地必跑，待批次 2 在真实 CI 稳定 2 次后再评估） |
| 基线文档 | `openspec/changes/add-baseline-guards/archive/baseline.md`（环境、T1 基线、stats、架构守卫、截图、perf、数据自愈现状 §⑦、交付记录） |
| package.json | 仅新增 scripts：`stats` / `check:architecture` / `check:screenshots` / `update:screenshots` / `perf:check` |

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 零产品改动 | ✅ 三个 commit 合并 diff 仅含 `scripts/`、`tests/visual/`、`package.json` scripts、`build.yml` 新增一步、`openspec/changes/add-baseline-guards/**`；`src/`、`build/`、`styles.css`、`package-lock.json` 无改动 |
| 2 | 存量回归 | ✅ WorkBuddy 复跑：`typecheck` ✓、`test` **55 文件 / 325 用例** ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`build` ✓ |
| 3 | stats 可复跑 | ✅ 连续两次 `npm run stats` 输出逐字节一致：162 非测试文件；总 42,876 / 非空 39,756；SCC 无；禁用词 0 |
| 4 | 架构守卫全绿 | ✅ 162 文件、538 边、平均出度 3.32、SCC 0；R1–R4 全过；快照 31 文件含 SettingsDialog 2768 / App 2492 / ipc 1601 / repo 1503 / Sidebar 1449 / types 1308 / Lightbox 1061 / PortraitWorkspace 1024 / importer 1014 / gear 965 |
| 5 | 负向验证 | ✅ `--self-test` 四类违规全检出（环 / renderer→main 与 renderer→node:fs / 超快照与新文件 >350 / TODO 注释与 `: any`）+ 对照组「变量名 `todo` 不误报」；输出见 baseline.md §④ |
| 6 | CI 接入 | ✅ `build.yml` 仅新增 `Architecture guard`（`npm run check:architecture`）位于 `Icon check` 后、`Build installer` 前；其余步骤未动 |
| 7 | 6 张截图基线 | ✅ `01-welcome` / `02-empty-library` / `03-gallery` / `04-lightbox` / `05-settings` / `06-pick-delivery`，均 1480×920、DPR 1、classic + dark；manifest 完整（04 已更新为「方案 B 锁定常显态」） |
| 8 | 截图可复现 + 拦截 | ✅ **修复后**在带 `ELECTRON_RUN_AS_NODE=1` 的 WorkBuddy 自动化 shell 中连续两次 `npm run check:screenshots` 均 exit 0、6 场景差异像素 **0（0.0000%）**；负向验证：临时把 `--panel` 改 `#4A2B6B` → `02-empty-library` 差异 39,377 px（2.8920%）> 0.05%，exit 1 并产出 diff/report；还原 `styles.css` 后 `git status` 干净 |
| 9 | 无残留副作用 | ✅ 验收两次成功运行后无残留 `electron.exe`；成功时清理 `.smoke/visual-*`（修复后实际验证）；失败时保留并打印路径（负向验证目录由验收方清理） |
| 10 | 性能基线入档 | ✅ baseline.md §⑥ 含完整 JSON（memory30k / queryLatency p50·p95·max / scroll / lightbox 内存等）与运行环境，明确「仅记录、非门槛」；报告文件 `.trae/smoke-shots/perf30-2026-12-30T16-39-55-491Z/report.json` 存在 |
| 11 | 数据自愈现状核对 | ✅ §⑦ 记录已有（scheduler.ts 60s 轮询、间隔/保留 N 份/prune、backup.ts zip 创建与 restoreBackup、迁移前备份）与缺口（无 `PRAGMA integrity_check`、无重建向导、XMP 仅合并已有条目）交批次 2；本批未写代码 |
| 12 | 交付与记录 | ✅ 一个 change 一个提交（`2ad2744` 提案 + `321d203` 施工 + `06bdc82` AC8 修复）；无 `v*` tag；未改 appId / `CURRENT_SCHEMA`；归档由 WorkBuddy 执行（本文件） |

---

## AC8 返工记录（2026-12-31 00:49–01:12）

首次验收 **未通过 AC8**，Trae 修复后复验通过：

1. **`ELECTRON_RUN_AS_NODE=1` 未隔离**：自动化 shell 带该变量时 Electron 以纯 Node 模式启动（`bad option: --remote-debugging-port`），CDP 连接超时。修复：`spawn` 前按大小写不敏感从子进程 env 删除该变量。
2. **04-lightbox 状态不确定**：原「指针静止 3.6s 等工具条退隐」在窗口焦点/系统指针不同的环境会变成「工具条常显 + 右箭头」，验收实测差 1575 px / 0.1157% 超阈值；另出现一次灯箱步骤 `页面脚本超时（60000ms）`。修复：改用**方案 B 锁定常显态**——打开灯箱后指针移中心、blur 焦点、`Page.bringToFront` + `Emulation.setFocusEmulationEnabled`，按反引号切出沉浸（`immersive=false` → `chromeLocked=true`），**循环断言** `[data-lb-chrome]` 的 computed opacity（工具条 1 / 顶部信息 0.72 / 右箭头 0.45）成立才截图；重写 `04-lightbox.png` 与 manifest。
3. 修复后验收：连续两次 `npm run check:screenshots`（**不手动 unset `ELECTRON_RUN_AS_NODE`**）6 场景 0 差异、exit 0；负向验证仍能拦截（exit 1）。

## 观察与后续（非阻塞）

- **`scripts/perf-check.mjs` 同样未剥离 `ELECTRON_RUN_AS_NODE`**（只在带该变量的自动化 shell 里会启动失败；普通终端不受影响）。本轮按范围未改，建议批次 2 顺手补一行（与 check-screenshots 相同处理）。
- **截图脚本为 Windows 专用路径**（`node_modules/electron/dist/electron.exe`）+ Windows 滚动条处理；macOS 仅静态未实机验证（baseline.md §⑧ 已注明），批次 2 再补跨平台与 CI 接入评估。
- **截图 diff 未接入 CI**：按 T12 决定，待批次 2 在 `windows-latest` 连续 2 次稳定后再接。
- **行数口径**：`2768` 等为非空行口径，`2887` 等为总行数口径（`scripts/stats.mjs` 同时输出二者，后续文档统一引用 stats 输出）。
- 环境备忘：本机 Node v24.16.0 可跑通基线（`.nvmrc` 为 22；baseline §① 已记录）。
- 验收时清理了 2 个此前遗留的 `.smoke/visual-*` 成功运行目录（忽略目录，不影响仓库状态）。

## 对后续批次的意义

- 批次 1（口径修整）与批次 2（UI 基座 + 设置 6 页改造）改任何可见样式前后，`npm run check:screenshots` 可拦截意外回归；放行预期改动需显式 `npm run update:screenshots` 并人工复核新基线。
- 批次 2/3/4 新增代码受 `check:architecture` 约束：新文件 ≤350 非空行、既有 31 个枢纽只许降、依赖方向不得越界、不得新增 `any` / `@ts-ignore` / TODO 注释。
- 批次 2 数据自愈按 §⑦ 缺口清单施工：启动 `PRAGMA integrity_check`、从备份/XMP 重建索引向导。
