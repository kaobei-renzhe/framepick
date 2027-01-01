# 规格 · platform-packaging（平台与打包）

> 当前事实规格（初稿）。mac 结果必须在真机验证，不能用 CI 绿灯代替。

---

## ① 当前事实

| 项 | 事实 |
| --- | --- |
| 窗口 | `titleBarStyle: 'hidden'` + overlay（`src/main/index.ts`）；改动需 Ask first |
| Windows | `npm run dist`（NSIS，oneClick: false，可改安装目录，快捷方式名"拾帧"，卸载不删数据） |
| macOS | `npm run dist:mac`（dmg，arm64 + x64，category `public.app-category.photography`，identity: null）；**需真机验证** |
| 更新源 | 构建配置占位 `https://updates.invalid/framepick`；运行时由 `FRAMEPICK_UPDATE_URL` 覆盖（旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL` 兼容） |
| 未配置时 | 自动更新 **disabled**（不弹更新、不报错阻塞） |
| 菜单 | Windows 5 个菜单（文件/编辑/视图/帮助等既有结构） |
| 原生模块 | `onnxruntime-node` / `@img/sharp*` 需按平台裁剪并 `asarUnpack`；`npmRebuild: false` |
| 计算进程池 | `src/main/workerpool/`（`protocol.ts` / `pool.ts` / `worker.ts` + `tasks/{embed,quality,similarity}.ts`）：Electron `utilityProcess` 池（默认 `max(2, min(4, cpus-1))`、FIFO、进度/取消、崩溃补 worker、`dispose`）；`compute-worker` 构建入口 → `out/main/compute-worker.js`（electron.vite main `input`）；`before-quit` 调 `disposePool()`；CLIP 索引推断经 `embed` 任务（`embeddings.ts` 531 → **332** 非空，向量存储抽至 `clip/vectorStore.ts`）；worker 只算不写库 |
| 图标容器 | `win.icon = build/icon.ico`（7 帧 32bit RGBA PNG：16/24/32/48/64/128/256）、`mac.icon = build/icon.icns`（11 chunk Apple 标准 OSType）；由 `npm run gen:icons`（含 `scripts/pack-icons.mjs`）生成并提交，`npm run check:icon` 守卫；`build/icon.png` 路径保留 |
| 工程守卫 | `scripts/stats.mjs`（`npm run stats`：162 非测试文件；总行 42,876 / 非空行 39,756；SCC 0；禁用词 0；双口径）；`scripts/check-architecture.mjs`（`npm run check:architecture`，`--self-test` / `--snapshot`）+ `scripts/architecture-baseline.json`（31 个 >350 非空行文件快照）；`build.yml` 在 `Icon check` 后执行 `Architecture guard` |
| 视觉回归 | `scripts/check-screenshots.mjs`（`npm run check:screenshots` / `update:screenshots`）+ `tests/visual/baseline/` **17 场景** 1480×920 基线（classic+dark；01–17，含 4-C `13-pick-export-pdf`、4-A/4-B/4-E `14-project-detail` / `15-pairing` / `17-delivery-bundle`、4-D `16-reply-preview`；场景清单见 `workspace-ux` 域）+ `manifest.json`；`04-lightbox` 固定为「方案 B 锁定常显态」并断言 chrome 透明度后截图；**仅本地必跑**，未接 CI。2026-12-31 批次 2-B 尝试新增独立 `visual.yml`（`workflow_dispatch`）接入 CI——首跑 6 场景全部差异 0.13%–2.31%（CI runner 渲染环境差，同 commit 本地 0 差异，非代码回归），按 cut line 撤回该 workflow，结论仍**仅本地必跑**（失败 run 52930059788 留档；`workflow_dispatch` 需 workflow 位于默认分支 `main`） |
| PDF 选片册打印 | `src/main/pickbook/`（隐藏 `BrowserWindow` + 自包含 HTML + `printToPDF`，临时 HTML 在 `os.tmpdir()`）；**dev 与打包版（`release/win-unpacked/拾帧.exe`，`scripts/_pickbook-smoke.mjs`）冒烟均通过**（3 张样例 2 页、81996 B、会话/seq 断言，2026-12-31 批次 4-C）；macOS 未实机 |

---

## ② 硬约束

1. 不擅自改 `titleBarStyle`（当前 hidden + overlay）；任何调整先 Ask first 并给三平台影响说明。
2. Windows 菜单保持 5 个；新增/删减菜单项需给截图与快捷键冲突检查。
3. mac 打包产物必须在真机（arm64 与 x64 各至少一台）验证启动、签名提示与 dmg 安装；`identity: null` 下的 Gatekeeper 提示属已知行为，需如实记录。
4. 更新源只读 `FRAMEPICK_UPDATE_URL`（兼容旧名 `PHOTOCOFFER_UPDATE_URL` / `LUNARIS_UPDATE_URL`）；不写死任何真实更新域名，不用占位域名触发更新。
5. 未配置更新源时保持 disabled；不得让自动更新阻塞离线使用（宪章 V）。
6. 平台裁剪规则不得删掉当前构建目标的原生二进制；打包后用 `npm run verify:dist` 校验产物。
7. 图标必须经多分辨率 `.ico` / `.icns` 直接提供，不得退化为单张 PNG 交给 electron-builder 缩放（会丢掉 `build/icons*` 中按档手工降级的 PNG，改用 512 等比缩放）；`build/icon.png` 路径不可删（窗口图标、files、README 引用）；CI 在打包前执行 `npm run check:icon`（守卫全档匣壁 + 井结构一致性与容器像素哈希）。
8. 架构守卫在 CI 打包前执行（`npm run check:architecture`），四类规则不得放宽或绕过：① 非测试源码 0 循环依赖；② 依赖方向（renderer 不引 main / preload / electron / Node 内置；main 不引 renderer；preload 只引 shared / electron；shared 不引 main / renderer / preload / electron / Node）；③ 行数 ratchet（`scripts/architecture-baseline.json` 快照内 31 个文件非空行只许降；新文件非空行 ≤350；快照只能经显式 `--snapshot` 下调）；④ 非测试源码禁用 `: any` / `as any` / `@ts-ignore` / `@ts-expect-error` / 注释型 TODO·FIXME·HACK（不得把变量名 `todo` 误判）。违规应修代码，不得靠改脚本 / 删除快照条目放行。
9. 性能基线只记录不设 CI 门槛：`npm run perf:check`（3 万条库）结果记录在 change 基线文档；统计/口径以 `npm run stats` 为唯一事实来源（双行数口径）；`scripts/perf-check.mjs` 在 spawn Electron 前按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（与 `check-screenshots.mjs` 同处理），自动化 shell 下可正常跑完。
10. 视觉回归 CI 暂缓（2026-12-31 首次尝试失败撤回）：保持「本地必跑、受保护基线」口径；若未来重新接 CI，SHALL 先解决 CI runner 与本地渲染一致性（字体 / DPI / 软件渲染等）并取得连续 2 次稳定通过证据；SHALL NOT 改本地基线、阈值或收窄场景来迁就 CI 环境差异；CI 步骤不得进 `build.yml` 阻断发版。
11. 主进程重活走 `workerpool` 池：worker 只算不写库、不碰 SQLite、不依赖 Electron 窗口；`compute-worker` 构建入口与 `out/main/compute-worker.js` 产物不得移除；对外 `clip:index` 进度/取消与 `searchByText` / `searchSimilar` 行为不变；池默认并发不得 >4；退出时 `disposePool()` 不得删除；新增任务通过 `TaskName` + `worker.ts` 处理器表注册。
12. 打包后（asar / 生产）隐藏窗口 + `printToPDF` 可用性 SHALL 每次相关改动后经冒烟验证：`npm run dist` → 打包版 exe 用 `scripts/_pickbook-smoke.mjs`（ignored，不入库）`--exe` 重跑 dev/打包双冒烟 + `npm run verify:dist`；未验证的平台须在交付说明注明（mac 未实机）。

---

## ③ 判定 / 验收

- [ ] `titleBarStyle` 仍为 `hidden` + overlay；窗口无系统标题栏且自绘控件可点击。
- [ ] Windows 5 菜单逐项可用；`npm run dist` 产出 NSIS 安装包，`npm run verify:dist` 通过。
- [ ] `npm run dist:mac` 产出 dmg；arm64 / x64 真机启动与安装记录齐备。
- [ ] 设置 `FRAMEPICK_UPDATE_URL`（或兼容旧名）时更新检查指向该地址；不设置时自动更新 disabled 且无报错。
- [ ] 断网状态下安装与启动不受更新检查阻塞。
- [ ] `npm run check:icon` 全绿；EXE / NSIS 安装器 / 卸载器 / 快捷方式内嵌 7 帧 PNG（16–256），macOS 真机 Dock / 访达 / 关于本机图标与 `Contents/Resources/icon.icns` 复核通过。
- [ ] `npm run check:architecture` 全绿（0 环 / 0 越界 / 快照未超 / 禁用词 0）并作为 `Architecture guard` 步骤在 CI 打包前执行；`node scripts/check-architecture.mjs --self-test` 通过。
- [ ] `npm run check:screenshots` 连续两次通过（6 场景 0 差异）；临时改一处可见样式时非零退出并产出 diff 报告；改动基线须显式 `npm run update:screenshots` 并人工复核。
- [x] `scripts/perf-check.mjs` 已剥离 `ELECTRON_RUN_AS_NODE`（大小写不敏感）；`ELECTRON_RUN_AS_NODE=1 npm run perf:check` 实测 exit 0（83.1s）（2026-12-31 批次 2-B）。
- [x] 视觉回归 CI 首次尝试已记录并降级：`visual.yml` 首跑失败（6 场景 0.13%–2.31% 差异，run 52930059788）→ 已撤回、`build.yml` 未改、本地基线与阈值未动；结论「仅本地必跑」入规格（2026-12-31）。
- [x] 2026-12-31 批次 3-B（`add-utility-process-pool`）：`workerpool` 池（`pool.test.ts` 10 + `quality.test.ts` 5 + `similarity.test.ts` 8 = 23 新用例）；`out/main/compute-worker.js` 产物存在；**真实 `utilityProcess` 冒烟通过**（similarity 簇 + quality `{score:72.62, method:'laplacian'}`）；`embeddings.ts` 531 → 332 非空并出快照；`before-quit` 调 `disposePool()`；`check:architecture` 230 文件·快照 29；截图 10 场景 0 差异；`npm test` 65 文件 / 390 用例。
- [x] 2026-12-31 批次 4-C（`add-pdf-pickbook`）：**打包后冒烟通过**——`npm run dist` 后 `release/win-unpacked/拾帧.exe` 以 `scripts/_pickbook-smoke.mjs --exe` 生成 PDF（2 页、81996 B、`%PDF-`、会话 `photoCount:3`、seq 1..3），结果与 dev 完全一致（`.cache/pickbook-smoke/result-{dev,packaged}.json`）；`npm run verify:dist` 通过；mac 未实机注明；`check:architecture` 快照下调（ipc 1599 / App 2431 / PickExportDialog 394）；截图 13 场景 0 差异；`npm test` 72 文件 / 444 用例。
- [x] 2027-01-01 批次 4-E（`add-delivery-bundle`）：零新依赖（`package*.json` 无 diff；交付包为文件夹 + 两份清单，不生成 zip）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（282 非测试文件、快照 29，仅下调 `FinalsExportDialog.tsx` 470 → 440、`generatedAtCommit` 4c2c8fa；新文件全部 ≤350，最大 `ProjectDeliverDialog` 260）；`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 持平；`npm test` **84 文件 / 575 用例**；截图 17 场景（新增 `17-delivery-bundle`、更新 `14-project-detail`、其余 15 场景 0 差异）；`build` 通过；本 change 无平台 / 打包配置改动（未跑 `npm run dist`，mac 未实机）。
