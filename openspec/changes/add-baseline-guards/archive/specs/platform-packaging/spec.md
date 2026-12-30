# Delta 规格 · platform-packaging（add-baseline-guards）

> 变更类型：ADDED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工。

---

## ADDED Requirements

### Requirement: 架构守卫（依赖方向 / 环路 / 行数 ratchet / 禁用词）

系统 SHALL 提供 `scripts/check-architecture.mjs`（`npm run check:architecture`），对 `src/` 下非测试源码（`.ts` / `.tsx`，排除 `*.test.*`）执行四类校验，任一失败以非零码退出：

1. **无循环依赖**：本地 import 图（相对路径、`@shared/*`、`@/*` 别名）不得存在强连通分量 >1 的环。
2. **依赖方向**：`src/renderer/**` 不得导入 `src/main/**`、`src/preload/**`、`electron` 或 Node 内置；`src/main/**` 不得导入 `src/renderer/**`；`src/preload/**` 只可导入 `shared/**`、`electron`；`src/shared/**` 不得导入 main / renderer / preload / electron / Node 内置。
3. **行数 ratchet**：`scripts/architecture-baseline.json` 记录初始快照中所有非空行 >350 的非测试源码文件及其当前值；快照内文件不得增长（只许降）；不在快照中的新文件非空行不得超过 350。快照只能通过显式 `--snapshot` 重新生成（默认校验模式只读）。
4. **禁用词**：非测试源码不得新增 `: any` / `as any` 类型、`@ts-ignore`、`@ts-expect-error` 与注释型 `TODO` / `FIXME` / `HACK`（基线为 0；不得把变量名 `todo` 等误判）。

脚本 SHALL 支持 `--self-test`，用内存/临时样例验证四类违规均能被检出且不改动仓库；`.github/workflows/build.yml` SHALL 在 `Icon check` 之后、`Build installer` 之前执行 `npm run check:architecture`。

#### Scenario: 新增环或越界依赖被拦截

- **WHEN** 开发者在任一 renderer 模块中新增一条指向 `src/main/**` 的 import，或引入一个新的循环依赖
- **THEN** `npm run check:architecture` 以非零码退出，输出违规文件、行号与规则编号，CI 在打包前失败

#### Scenario: 枢纽文件不再膨胀

- **WHEN** `SettingsDialog.tsx` / `App.tsx` / `ipc.ts` / `types.ts` 等快照内文件非空行超过初始快照值，或新增单个文件超过 350 非空行
- **THEN** `npm run check:architecture` 报出文件名、当前值与上限并失败

### Requirement: 统一工程统计与性能基线记录

系统 SHALL 提供 `scripts/stats.mjs`（`npm run stats`），输出确定、可复跑的统一口径：非测试源码文件数（按 main / shared / preload / renderer 分区）、总行数与非空行数双口径、非空行 Top 10 文件、本地 import 图的环（SCC）与平均出度/扇入 Top 10、禁用词计数。`scripts/perf-check.mjs` SHALL 提供 `npm run perf:check` 入口，并 SHALL 将 3 万条图库实测结果与运行环境记录在 `openspec/changes/add-baseline-guards/baseline.md`；性能基线在本 change 内**只记录、不作 CI 门槛**。

#### Scenario: 行数口径统一可复跑

- **WHEN** 连续两次执行 `npm run stats`
- **THEN** 输出逐字节一致，且同时给出总行数与非空行数两个口径（此前文档中的 2768 / 2887 差异即两种口径）

#### Scenario: 性能实测入档不伪造

- **WHEN** 执行 `npm run perf:check`
- **THEN** 实测字段（IPC 耗时、虚拟滚动/DOM/监听器、灯箱内存、进程内存）与环境写入 `baseline.md`，并标注「仅记录，非门槛」；无法运行的环境问题如实记录，不得编造数字
