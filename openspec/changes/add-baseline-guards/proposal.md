# Change 提案 · add-baseline-guards（批次 0：基线冻结与护栏）

> 状态：**待施工**。建立日期：2026-12-30。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 0（2026-12-30 已确认按序开工）。
> 定位：**只立基线与守卫，不改任何产品代码 / 样式 / 数据**；为后续 UI 基座（批次 2）、三模式与挑片台（批次 3）、项目与 PDF（批次 4）提供「行为不变」的回归基准与抗熵护栏。

---

## ① Why（为什么改）

在改界面、拆 `SettingsDialog`、加三模式与项目之前，仓库缺少四样「地基」：

1. **没有可复现的视觉回归基线**：`.screenshots/` 只有临时文件，CI 无截图 diff；任何 UI 改动只能靠人眼与零散测试，改了 2887 行的设置页后没人能证明「只是视觉变、行为没变」。
2. **没有架构守卫**：当前源码 0 循环依赖、0 `any`、0 TODO 注释是很好的存量，但全靠自觉；`ipc.ts`（1601 非空行）、`shared/types.ts`（1308）、`App.tsx`（2492）、`SettingsDialog.tsx`（2768）等枢纽一旦继续膨胀，熵增将不可逆。
3. **没有统一口径的基线数字**：路线图素材写 42,861 行（`wc -l`），差距核对写约 41,913 行（非空行）；`TODO` 曾被误报 6 处（实为变量名 `todo`）。缺少一个脚本化、可复跑的口径。
4. **有性能脚本但没有实测记录**：`scripts/perf-check.mjs` 已能跑 3 万条图库，但从未留下基线数字；后续 worker 化 / 虚拟滚动改动无从对比。

本 change 把这些一次性补齐，**产出可被 CI 执行的守卫 + 一份实测基线文档**，不改变任何用户可见行为。

---

## ② What Changes（影响范围）

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 统计 | `scripts/stats.mjs`（新增） | 输出统一口径：文件数、总行数 / 非空行数（main / shared / preload / renderer 分区）、巨石 Top 10、本地 import 图（环 / SCC / 出度）、`any`/`@ts-ignore`/`@ts-expect-error`/TODO 注释计数；`npm run stats` |
| 架构守卫 | `scripts/check-architecture.mjs`（新增） | 规则校验：① 非测试源码 0 循环依赖（SCC）；② 依赖方向（renderer 不得引 main/preload；main 不得引 renderer；shared 不得引 main/renderer/preload）；③ 行数 ratchet（`scripts/architecture-baseline.json` 记录现有超 350 非空行文件的当前值，只许降；未在快照中的文件 >350 非空行报错）；④ 禁止新增 `any` / `@ts-ignore` / `@ts-expect-error` / `TODO/FIXME/HACK` 注释（基线为 0，测试文件不纳入部分规则） |
| 行数快照 | `scripts/architecture-baseline.json`（新增） | 由 `node scripts/check-architecture.mjs --snapshot` 生成的初始快照；入库后仅允许手动 `--snapshot` 下调，CI 只读校验 |
| 视觉基线 | `scripts/check-screenshots.mjs`（新增） | Electron + CDP 截图脚本：`--update` / `--check` / `--theme dark\|light`；6 个固定场景（首启 / 空图库 / 瀑布流 / 灯箱 / 设置 / 选片交付）；用 sharp 生成确定性 fixture、临时 userData/library、固定 1480×920 视口、DPR 1、`prefers-reduced-motion: reduce`；sharp 像素 diff 输出报告与差异图 |
| 视觉基线资产 | `tests/visual/baseline/*.png` + `manifest.json`（新增） | 6 张基准（默认皮肤、深色、classic）；manifest 记录视口、DPR、主题、场景说明 |
| 性能 | `package.json` scripts | 新增 `stats` / `check:architecture` / `check:screenshots` / `update:screenshots` / `perf:check`（如无别名）；`scripts/perf-check.mjs` 如缺 `--json` 输出则只加最小输出开关，不改测量逻辑 |
| CI | `.github/workflows/build.yml` | `Icon check` 之后新增 `Architecture guard`（`npm run check:architecture`）；`Screenshot diff` 作为可选步骤：仅当在 `windows-latest` 连续 2 次稳定通过才接入，否则本批保持本地必跑并在基线文档注明原因 |
| 基线记录 | `openspec/changes/add-baseline-guards/baseline.md`（新增，施工时填写） | 实跑数据：stats 结果、`npm test`（55 文件 / 325 用例）、perf-check 3 万条结果与环境、6 张截图清单与复跑稳定记录、自动备份现状核对与缺口清单（`PRAGMA integrity_check` + 从备份/XMP 重建向导 → 交批次 2） |
| 规格 | `specs/platform-packaging/spec.md`、`specs/workspace-ux/spec.md`（delta） | 新增工程守卫与视觉回归基线要求 |

**非目标（本 change 绝对不做／不改）**：

- 不改任何 `src/` 下的产品代码、样式、组件、IPC、类型、数据库；
- 不做 UI 改造（设置页分层、卡片交互、侧栏、旧名清理、设备命名均属批次 1/2）；
- 不改 `theme-token`、不做浅色冷白画布、不新增依赖；
- 不改备份/恢复/XMP 逻辑，不写 `PRAGMA integrity_check` 代码（批次 2）；
- 不建 `v*` 开头的 git tag（会触发发版 CI 与 draft release）；基线以 commit SHA `faa6376` 与 `baseline/ui-0.10.1`（非 v*）记录为准，若需 tag 仅用非 `v*` 名称；
- 不设 CI 性能/截图硬门槛里的「性能超限」——性能基线本批只记录，不判失败；
- 不接 `check:screenshots` 进 `build-mac.yml`（本批只做 Windows 守卫；mac 截图后续按需）。

---

## ③ Acceptance Criteria（验收标准 · 12 条）

1. **零产品改动**：`git diff` 仅包含 `scripts/stats.mjs`、`scripts/check-architecture.mjs`、`scripts/architecture-baseline.json`、`scripts/check-screenshots.mjs`、`tests/visual/baseline/*`、`package.json`（仅 scripts 字段）、`.github/workflows/build.yml`（仅新增步骤）、`openspec/changes/add-baseline-guards/**`；`src/`、`build/`、`styles.css`、`package-lock.json` 均无改动。
2. **存量回归不变**：`npm run typecheck`、`npm test`（**55 文件 / 325 用例全过，不增不减**）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run build` 全部通过。
3. **stats 可复跑且口径统一**：`npm run stats` 输出固定结构（JSON 或稳定 Markdown），包含：非测试源码文件数、总行数与非空行数（按 main / shared / preload / renderer 分区，合计）、非空行 Top 10 巨石榜、本地 import 图 SCC 数量与列表（应为 0 个环）、平均出度、`any` / `@ts-ignore` / `@ts-expect-error` / `TODO/FIXME/HACK` 注释数（应为 0）；连续两次运行输出完全一致。
4. **当前仓库 `npm run check:architecture` 全绿**：报告 0 循环依赖、0 越界依赖、0 行数超标、0 禁用词；初始快照包含所有当前 >350 非空行的非测试源码文件及其当前值（至少覆盖 SettingsDialog 2768 / App 2492 / ipc 1601 / repo 1503 / Sidebar 1449 / types 1308 / Lightbox 1061 / PortraitWorkspace 1024 / importer 1014 / gear 965）。
5. **守卫有牙齿（负向验证）**：临时制造四类违规各一次（① 在任一模块加一条会成环的 import；② renderer 内 import `../../main/...` 或 `fs` 之外的越界；③ 在 `App.tsx` 顶部多加 1 行使其超快照；④ 新增一行 `// TODO` 或 `: any`），`check:architecture` 必须非零退出并定位到文件/行；验证后还原，不得把违规留入提交（可在脚本自带 `--self-test` 最小负向用例或手工记录在 baseline.md）。
6. **CI 接入**：`.github/workflows/build.yml` 在 `Icon check` 与 `Build installer` 之间包含 `Architecture guard` 步骤调用 `npm run check:architecture`；其余既有步骤顺序与内容不变。
7. **6 张截图基线产出**：`npm run update:screenshots` 生成 `tests/visual/baseline/` 下 6 张 PNG（`01-welcome` / `02-empty-library` / `03-gallery` / `04-lightbox` / `05-settings` / `06-pick-delivery`，1480×920、DPR 1、经典皮肤 + 深色主题）与 `manifest.json`；场景使用确定性 fixture（固定 24 张由 sharp 生成的渐变/色块图，固定文件名与顺序，不依赖网络与真实图库）。
8. **截图脚本可复现、可拦截**：连续两次 `npm run check:screenshots` 均为 0 场景变化且退出码 0；临时改一处可见样式/文案（例如改一处 CSS 颜色或标题）重跑 `--check` 必须非零退出，并在 `.cache/screenshot-diff/` 产出 `report.json` 与对应 `*.diff.png`；验证后还原，不改产品代码。
9. **截图脚本无残留副作用**：运行结束无残留 Electron 进程；临时 userData/library/fixture 目录位于 `.smoke/` 或 `.cache/` 下并在结束时清理（失败时保留并打印路径）；单次 `--check` 在常规机器上 ≤3 分钟；不修改用户真实配置。
10. **性能基线实测记录**：在 `baseline.md` 记录 `npm run perf:check`（3 万条合成库）实测结果（至少含 IPC 查询耗时、虚拟滚动/DOM 与监听器数量、灯箱打开/关闭内存、进程内存，如脚本已有字段全量附上）与运行环境（OS / CPU / Node / Electron 版本）；明确标注「基线记录，不作 CI 硬门槛」；未改动 perf-check 的测量逻辑。
11. **数据自愈现状核对入档**：`baseline.md` 记录核对结果：自动滚动备份已存在（`src/main/scheduler.ts` + `src/main/backup.ts`：间隔、保留最近 N 份、自动 prune）、zip 恢复 `restoreBackup()` 存在；缺口为无 `PRAGMA integrity_check` 启动自检、无从备份/XMP 重建索引向导——作为批次 2 施工输入；本批不写相关代码。
12. **交付与记录**：`baseline.md` 含上述全部实测结果；一个 change 一个提交（commit message 注明 `批次 0`），不改 `CURRENT_SCHEMA`、不改 appId、不建 `v*` tag；归档留给 WorkBuddy 验收后执行。

---

## ④ 与宪章的对应

- I 边界透明：全部本地脚本与本地截图，不新增联网能力。
- II 用户数据：不触碰数据库与用户配置（临时目录运行）；不写真实图库。
- III 迁移：无 schema / appId / userData 迁移。
- IV 验证：新增确定性守卫进入 CI；视觉基线入库可拦截回归；性能只记录不冒充实测结论。
- V 本地优先：零新增依赖，沿用已装 Electron / sharp / better-sqlite3；离线可跑。
