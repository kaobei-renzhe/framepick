# 施工单 · add-baseline-guards（批次 0 · 基线冻结与护栏）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md` 与两份 specs delta。
> 原则：**只加脚本 / 基线 / 守卫，不改任何产品代码与样式**；任何一步若需改 `src/` 才能完成，停下来回报，不得顺手改。
> 基线 commit：`faa6376`（v0.10.1）。**禁止创建 `v*` 开头的 tag**（会触发 build/build-mac 与 draft release）；若需标记基线，仅用 `baseline/ui-0.10.1` 或只在文档记录 SHA。

---

## ① 基线与环境

- [ ] **T1 · 基线确认**：确认 `git status` 干净、`HEAD` = `faa6376`；在 `openspec/changes/add-baseline-guards/baseline.md` 顶部记录：日期、branch、HEAD SHA、Node / Electron 版本、`npm test` 结论（55 文件 / 325 用例）、`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `build` 的通过状态。完成条件：不产生任何 `src/` 改动；不建 `v*` tag。

## ② 统计脚本 stats

- [ ] **T2 · `scripts/stats.mjs`**：纯 Node（零新依赖，可用 `node:fs`/`path`），扫描 `src/**/*.{ts,tsx}`（测试文件 `*.test.*` 分开统计并排除出「非测试源码」主指标），输出 JSON（`--json`）与人类可读摘要（默认）：
  - `files`：非测试源码文件数；分区计数 main / shared / preload / renderer；
  - `lines`：总行数（`split(/\r?\n/)` 行数）与**非空行数**（`trim() !== ''`）双口径；按分区小计 + 合计；
  - `bigFiles`：非空行 Top 10 文件（相对路径 + 非空行数 + 总行数）；
  - `importGraph`：本地相对导入与 `@shared/*` / `@/*` 别名解析后的边；输出文件数、边数、平均出度、**SCC 列表（>1 个节点或自环）**、扇入 Top 10；
  - `tokens`：非测试源码中 `any`（`: any` / `as any`）、`@ts-ignore`、`@ts-expect-error`、注释型 `TODO/FIXME/HACK`（仅匹配注释上下文，**不得**把 `const todo =` 之类变量名计入）、`console.log` 数量（信息项）。
  完成条件：连续两次运行输出逐字节一致（排序固定）；当前仓库输出应为：非测试源码 161–162 文件、非空行约 41.9k、SCC = 0 个、`any/@ts-ignore/TODO` = 0。
- [ ] **T3 · `package.json` 加 `"stats": "node scripts/stats.mjs"`**；把首次实跑输出摘要写入 `baseline.md` §统计基线（含双口径说明：之前文档中 2768/2887 分别是非空行/总行数，均为正确口径）。

## ③ 架构守卫

- [ ] **T4 · `scripts/check-architecture.mjs` 骨架 + 依赖规则**：
  - **R1 无环**：对 `src/**` 非测试 TS/TSX 建本地 import 图（相对路径 + `@shared/*` + `@/*`；解析 `.ts/.tsx/index.*`；忽略类型-only import？不，统一计入），跑 Tarjan/DFS 求 SCC，存在环即报错并打印「文件 A → 文件 B → …」环路径。
  - **R2 依赖方向**：`src/renderer/**` 只能导入 `renderer/**`、`shared/**`、npm 包；不得导入 `main/**`、`preload/**`、`electron`、`node:*` / `fs` 等 Node 内置（`shared` 若被 renderer 用则 `shared` 本身也不得引 Node 内置与 electron）。`src/main/**` 不得导入 `renderer/**`。`src/preload/**` 只可导入 `shared/**`、`electron` 与类型（不得引 renderer/main 实现）。`src/shared/**` 不得导入 main / renderer / preload / electron / node 内置。报错需带「文件:行 + 违规 import + 规则编号」。
  - 完成条件：当前 HEAD 跑 R1/R2 通过（若发现真实存量越界，先列清单写入 baseline.md **不得**顺手改 `src/`，回报给 WorkBuddy 裁定豁免或另开修复）。
- [ ] **T5 · 行数 ratchet 快照**：实现 `--snapshot` 模式：扫描非测试源码 `.ts/.tsx` 的非空行，把 **>350 非空行**的文件写入 `scripts/architecture-baseline.json`（`{ "version":1, "metric":"nonblank-lines", "files": { "相对路径": 数值 }, "defaultNewFileLimit": 350 }`，键按字典序，含 `generatedAtCommit` 仅作记录不参与校验）。校验模式：快照内文件当前非空行 > 记录值 → 报错；不在快照且 >350 非空行 → 报错；文件行数下降不报错（并提示可 `--snapshot` 下调）。完成条件：在 `faa6376` 上生成快照（应覆盖 SettingsDialog 2768、App 2492、ipc.ts 1601、repo.ts 1503、Sidebar.tsx 1449、types.ts 1308、Lightbox.tsx 1061、PortraitWorkspace.tsx 1024、importer.ts 1014、gear.ts 965 以及全部 >350 的文件）；`npm run check:architecture` 全绿。
- [ ] **T6 · 禁用词规则 + 负向自检**：R4 检查非测试源码：新增 `: any` / `as any`（TypeScript 类型位置，字符串/注释不算）、`@ts-ignore`、`@ts-expect-error`、注释型 `TODO|FIXME|HACK`，命中即报错（基线为 0；允许在 `scripts/` 自身与测试文件中出现）。加 `--self-test`：临时在内存/临时目录验证「加环、越界 import、超行数、加 TODO」四类违规均被检出（不改仓库文件），输出 PASS/FAIL。完成条件：`node scripts/check-architecture.mjs --self-test` 绿；当前仓库正常模式绿。
- [ ] **T7 · 脚本入口与 CI**：`package.json` 加 `"check:architecture": "node scripts/check-architecture.mjs"`；`.github/workflows/build.yml` 在 `Icon check` 后、`Build installer` 前插入：
  ```yaml
  - name: Architecture guard
    run: npm run check:architecture
  ```
  完成条件：workflow 其余步骤不动；本地 `npm run check:architecture` 绿。

## ④ 视觉回归截图基线

- [ ] **T8 · `scripts/check-screenshots.mjs` 脚手架**：复用 `scripts/perf-check.mjs` 的 Electron + CDP 模式（`spawn` 本机 electron、`--remote-debugging-port`、`--force-device-scale-factor=1`、`IMAGENEST_USER_DATA` 临时目录、`LUNARIS_HEADLESS=1`、`IMAGENEST_DEBUG_PORT`、`Page.captureScreenshot`；CDP 辅助函数可抽 `scripts/lib/electron-cdp.mjs` 供两处共用或先复制最小实现）。支持参数：`--update`（写基线）、`--check`（默认）、`--theme dark|light`（默认 dark）、`--scene <id>`（单场景调试）、`--keep-temp`。完成条件：脚本可独立运行并优雅退出（无残留 Electron 进程）。
- [ ] **T9 · 确定性 fixture 与会话启动**：在临时目录（`.smoke/visual-<ts>/`）下：用 sharp 生成 24 张固定 JPEG（分辨率 480×320、文件名 `vshot-01.jpg`…`vshot-24.jpg`、固定渐变色/色块，不含随机数/时间戳）；启动 Electron → 等待欢迎页 → `saveUseCase('pro')` → `createLibrary(临时 library)` → reload → `importPaths(24 张)` → 等待 `listItems().total === 24`；设置固定外观：`skin=classic`、`theme=dark`（通过现有 `window.api` 或 `localStorage['lunaris:theme']`/`lunaris:skin`，以项目实际键名为准；确保重新载入后生效且不跟随系统）；`Emulation.setEmulatedMedia` 设 `prefers-reduced-motion: reduce`；禁用后台节流参数沿用 perf-check。完成条件：两次启动 fixture 后截图前的页面状态一致（无随机排序/日期差异）。
- [ ] **T10 · 6 个场景截图**（视口固定 1480×920，DPR 1，输出 PNG 到 `tests/visual/baseline/<scene>.png`）：
  1. `01-welcome`：全新 userData 启动后的欢迎 / 新建图库页（在 createLibrary 之前截）。
  2. `02-empty-library`：刚创建空图库、未导入时的图库空态。
  3. `03-gallery`：导入 24 张后瀑布流默认视图（等缩略图加载完成：所有 `img.complete && naturalWidth>0`，`document.fonts.ready`，再等 2 帧 + 300ms）。
  4. `04-lightbox`：打开第一张大图，等原图/预览加载完成；鼠标移到视口中心（`Input.dispatchMouseEvent` mouseMoved），等待 3.6 秒让按需浮出的工具条退隐后截（固定为沉浸常显状态；若首开动画存在，等待其结束）。
  5. `05-settings`：按 Esc 退出灯箱 → 点击「设置」打开设置弹层（默认「外观」tab）→ 等弹层稳定后截。
  6. `06-pick-delivery`：打开「选片交付」视图（侧栏/更多入口进入；若需要数据，用现有 API 创建 1 条含 3 张 fixture 的草稿选片单；空态也可接受但需固定为一种状态并写入 manifest 说明）。
  另写 `tests/visual/baseline/manifest.json`：`{ version, viewport:{width,height,dpr}, theme:'dark', skin:'classic', scenes:[{id,file,description,state}] }`。完成条件：6 张 PNG 尺寸均为 1480×920；人工目视内容正确（不是空白/报错页）。
- [ ] **T11 · diff / 报告 / 稳定性与负向验证**：`--check` 模式把当前截图存 `.cache/screenshot-diff/current/<scene>.png`，用 sharp 取 raw RGBA 比较基线：逐像素通道差 >16 记为差异像素；**任一场景差异像素占比 >0.05% 判失败**；为每个变化场景写 `.cache/screenshot-diff/<scene>.diff.png`（差异像素红、背景半透明灰）与 `.cache/screenshot-diff/report.json`（每场景 changed 布尔、差异像素数、占比、阈值、总耗时）；失败时汇总打印并以非零码退出。稳定性：连续 2 次 `--check` 0 变化。负向验证：临时改一行可截图区样式/文案（如临时改 `styles.css` 一处颜色），`--check` 必须失败并产出 diff 报告；验证后 `git checkout --` 还原并确认无残留改动。完成条件：以上记录写入 `baseline.md` §视觉基线。
- [ ] **T12 · `package.json` scripts**：加 `"check:screenshots": "node scripts/check-screenshots.mjs --check"`、`"update:screenshots": "node scripts/check-screenshots.mjs --update"`。CI：在 `build.yml` 的 `Architecture guard` 之后尝试加 `Screenshot diff`（`npm run check:screenshots`）；**只有**在 `windows-latest` 上至少连续 2 次成功且本地稳定时才保留为必过步骤；若 CI 不稳定（无显示会话/超时/字体差异）则从 workflow 移除并在 `baseline.md` 注明原因与后续在批次 2 再评估——两种结果都算完成，但不得把一个抖动的步骤留在 CI 里。完成条件：决定有记录。

## ⑤ 性能基线、数据自愈核对与交付

- [ ] **T13 · perf-check 实跑**：`package.json` 加 `"perf:check": "node scripts/perf-check.mjs"`（不改测量逻辑；如脚本无法直接跑通且原因非本机环境，记录失败细节与替代测量方式，不得伪造数字）。运行一次并把结果（IPC 查询耗时、虚拟滚动/DOM/监听器、灯箱内存、进程内存、报告目录等全部字段）与运行环境（OS/CPU/Node/Electron）写入 `baseline.md` §性能基线；明确标注「仅记录，不作 CI 门槛」。
- [ ] **T14 · 数据自愈现状核对（只查不改）**：核对 `src/main/scheduler.ts`、`src/main/backup.ts`（自动备份间隔、保留 N 份、prune、zip 恢复 `restoreBackup()`）并在 `baseline.md` §数据自愈现状写明：已有什么、缺口是什么（启动 `PRAGMA integrity_check` 自检、从备份/XMP 重建索引向导 → 交批次 2）；本批不写相关代码。
- [ ] **T15 · 回归与交付**：跑全套：`npm run typecheck`、`npm test`（55 文件 / 325 用例，不增不减）、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:architecture`、`npm run stats`、`npm run check:screenshots`、`npm run build`、`npm run verify:dist`（若本批未改打包内容可只跑 build）。确认 `git status` 仅包含 proposal 允许的文件；一个 change 一个 commit（信息含「批次 0」），不建 `v*` tag，不归档（留给 WorkBuddy）；回报 commit hash、baseline.md 路径、复跑结果与截图路径。

---

## 施工边界（本 change 内不允许）

- 不改 `src/` 任何产品代码 / 样式 / 组件 / IPC / 类型 / 数据库；不改 `theme-token`、`build/`、`package-lock.json` 依赖。
- 不新增 npm 依赖（如确需 CDP 辅助，自己写最小 WebSocket 客户端或复用 `perf-check.mjs` 现有实现）。
- 不做 UI 文案/命名清理（批次 1）、不做设置页拆分/卡片改造（批次 2）、不做数据备份逻辑改动（批次 2）。
- 不在 CI 里加入不稳定的截图步骤；不设性能失败门槛；不改既有测试断言。
- 不建 `v*` tag、不 publish release、不改 `appId` / `CURRENT_SCHEMA` / 迁移链。
