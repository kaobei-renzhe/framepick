# Delta 规格 · platform-packaging（refine-gallery-cards-and-sidebar）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工。视觉回归的 CI 接入评估（独立手动 workflow）与 perf-check 的 env 小修；不改发布流水线。

---

## ADDED Requirements

### Requirement: 视觉回归独立 CI 检查（手动触发、不阻塞发版）

SHALL 新增独立 workflow `.github/workflows/visual.yml`（`name: visual`，`on: workflow_dispatch`，`runs-on: windows-latest`，`permissions: contents: read`）：checkout@v5 → setup-node@v5（node 22，cache npm）→ `npm ci` → 若 `node_modules/electron/dist` 缺失执行 `node node_modules/electron/install.js`（`shell: bash`）→ `npm run build` → `npm run check:screenshots`。SHALL NOT 修改 `.github/workflows/build.yml`，SHALL NOT 让视觉回归成为发布流水线的阻断步骤。

验收口径：经 `workflow_dispatch` 手动触发 2 次；两次都成功 → 保留该 workflow 为独立手动检查；任一次失败 → 记录失败原因与报告，SHALL NOT 修改本地基线或阈值来迁就，将 workflow 改为非阻断或撤回，并在 change 归档中记「仅本地必跑」的观察。

#### Scenario: 触发两次验证

- **WHEN** 手动触发 `visual` workflow 两次
- **THEN** 交付说明记录两次结论（成功：run 链接；失败：差异报告 + 降级处置）；`build.yml` 无 diff

## MODIFIED Requirements

### Requirement: 性能检查脚本隔离 `ELECTRON_RUN_AS_NODE`

`scripts/perf-check.mjs` SHALL 在 spawn Electron 子进程前，从传入 env 按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（与 `scripts/check-screenshots.mjs` 同一处理）；其余逻辑（规模、输出、仅记录不设门槛）不变。在带 `ELECTRON_RUN_AS_NODE=1` 的自动化 shell 中执行 `npm run perf:check` SHALL 能正常启动并完成；普通终端行为不变。

#### Scenario: 自动化 shell 下可运行

- **WHEN** 在已设置 `ELECTRON_RUN_AS_NODE=1` 的 shell 中运行 `npm run perf:check`
- **THEN** Electron 正常以应用模式启动、CDP 可连、检查跑完（exit 0）；不加该变量时输出不变
