# 规格 · platform-packaging（平台与打包）

> 当前事实规格（初稿）。mac 结果必须在真机验证，不能用 CI 绿灯代替。

---

## ① 当前事实

| 项 | 事实 |
| --- | --- |
| 窗口 | `titleBarStyle: 'hidden'` + overlay（`src/main/index.ts`）；改动需 Ask first |
| Windows | `npm run dist`（NSIS，oneClick: false，可改安装目录，快捷方式名"拾帧"，卸载不删数据） |
| macOS | `npm run dist:mac`（dmg，arm64 + x64，category `public.app-category.photography`，identity: null）；**需真机验证** |
| 更新源 | 默认 `DEFAULT_FEED_URL = https://github.com/kaobei-renzhe/framepick/releases/latest/download`（generic provider 读已发布 release 的 `latest.yml`，`src/main/updater.ts`）；`FRAMEPICK_UPDATE_URL` > `PHOTOCOFFER_UPDATE_URL` > `LUNARIS_UPDATE_URL` 覆盖（空白跳过）；`off` / `none` / `0` 显式关闭。构建配置 `publish.url` 仍是占位 `https://updates.invalid/framepick`（仅用于生成 `latest.yml`，运行时一律 `setFeedURL` 覆盖、不请求占位域名） |
| 未配置 / 关闭时 | 打包版未设环境变量 → 走默认源（启动 10s 后静默检查）；`FRAMEPICK_UPDATE_URL=off`（或 `none`/`0`）→ **disabled**「更新检查已关闭（FRAMEPICK_UPDATE_URL=off）」、不联网；开发模式（未打包）→ **disabled**「开发模式下不检查更新」；检查失败只 `log.warn` 不弹窗、不阻塞离线 |
| 更新状态与日志 | `setStatus` 仅 `state` 变化时 `log.info('update', '更新状态', { state, version })`（不逐 percent、不写 URL）；状态流 `checking → available → downloading → downloaded / latest / error`；标题栏胶囊 `features/update/UpdatePill.tsx`（见 `workspace-ux` 域）；关于页「检查更新 / 重启安装」不变 |
| 发版说明（双语门禁） | `docs/release/release-notes-<version>.md` 必须 `## 中文` + `## English` 两段非空（中文在前）；`scripts/release-body.mjs`（`--version` / `--check <file>`）校验并写 `release/release-notes.md`；`build.yml` / `build-mac.yml` 在 Publish 前执行 `Compose release notes`，`Publish draft release` 用 `body_path: release/release-notes.md`（不再 `generate_release_notes`）；模板 `docs/release/release-notes-template.md` + 约定 `docs/release/README.md`；draft 未 Publish 前 `releases/latest/download/latest.yml` 不更新；回滚 = 热修 release 把 `latest.yml` 写回上一版（`allowDowngrade=true`） |
| 菜单 | Windows 5 个菜单（文件/编辑/视图/帮助等既有结构） |
| 原生模块 | `onnxruntime-node` / `@img/sharp*` 需按平台裁剪并 `asarUnpack`；`npmRebuild: false` |
| 计算进程池 | `src/main/workerpool/`（`protocol.ts` / `pool.ts` / `worker.ts` + `tasks/{embed,quality,similarity}.ts`）：Electron `utilityProcess` 池（默认 `max(2, min(4, cpus-1))`、FIFO、进度/取消、崩溃补 worker、`dispose`）；`compute-worker` 构建入口 → `out/main/compute-worker.js`（electron.vite main `input`）；`before-quit` 调 `disposePool()`；CLIP 索引推断经 `embed` 任务（`embeddings.ts` 531 → **332** 非空，向量存储抽至 `clip/vectorStore.ts`）；worker 只算不写库 |
| 图标容器 | `win.icon = build/icon.ico`（7 帧 32bit RGBA PNG：16/24/32/48/64/128/256）、`mac.icon = build/icon.icns`（11 chunk Apple 标准 OSType）；由 `npm run gen:icons`（含 `scripts/pack-icons.mjs`）生成并提交，`npm run check:icon` 守卫；`build/icon.png` 路径保留 |
| 工程守卫 | `scripts/stats.mjs`（`npm run stats`：162 非测试文件；总行 42,876 / 非空行 39,756；SCC 0；禁用词 0；双口径）；`scripts/check-architecture.mjs`（`npm run check:architecture`，`--self-test` / `--snapshot`）+ `scripts/architecture-baseline.json`（29 个 >350 非空行文件快照）；`build.yml` 在 `Icon check` 后执行 `Architecture guard`；`scripts/check-i18n.mjs`（`npm run check:i18n`，`--update` 只许下调 / `--self-test` 19 条自检）+ `scripts/i18n-baseline.json`（裸中文行基线 290 文件 / 4,706 行），`build.yml` 在 `Architecture guard` 后执行 `I18n guard` |
| 视觉回归 | `scripts/check-screenshots.mjs`（`npm run check:screenshots` / `update:screenshots`）+ `tests/visual/baseline/` **20 场景** 1480×920 基线（classic+dark；01–20，含 4-C `13-pick-export-pdf`、4-A/4-B/4-E `14-project-detail` / `15-pairing` / `17-delivery-bundle`、4-D `16-reply-preview`、5-B `18-about-metrics`、5-C `19-agent-write-confirm`、5-D `20-crash-recovery`；场景清单见 `workspace-ux` 域）+ `manifest.json`；`04-lightbox` 固定为「方案 B 锁定常显态」并断言 chrome 透明度后截图；**仅本地必跑**，未接 CI。2026-12-31 批次 2-B 尝试新增独立 `visual.yml`（`workflow_dispatch`）接入 CI——首跑 6 场景全部差异 0.13%–2.31%（CI runner 渲染环境差，同 commit 本地 0 差异，非代码回归），按 cut line 撤回该 workflow，结论仍**仅本地必跑**（失败 run 52930059788 留档；`workflow_dispatch` 需 workflow 位于默认分支 `main`） |
| PDF 选片册打印 | `src/main/pickbook/`（隐藏 `BrowserWindow` + 自包含 HTML + `printToPDF`，临时 HTML 在 `os.tmpdir()`）；**dev 与打包版（`release/win-unpacked/拾帧.exe`，`scripts/_pickbook-smoke.mjs`）冒烟均通过**（3 张样例 2 页、81996 B、会话/seq 断言，2026-12-31 批次 4-C）；macOS 未实机 |

---

## ② 硬约束

1. 不擅自改 `titleBarStyle`（当前 hidden + overlay）；任何调整先 Ask first 并给三平台影响说明。
2. Windows 菜单保持 5 个；新增/删减菜单项需给截图与快捷键冲突检查。
3. mac 打包产物必须在真机（arm64 与 x64 各至少一台）验证启动、签名提示与 dmg 安装；`identity: null` 下的 Gatekeeper 提示属已知行为，需如实记录。
4. 更新源解析顺序：`FRAMEPICK_UPDATE_URL` > `PHOTOCOFFER_UPDATE_URL` > `LUNARIS_UPDATE_URL` > 默认 `DEFAULT_FEED_URL`（`https://github.com/kaobei-renzhe/framepick/releases/latest/download`）；`off` / `none` / `0` 为显式关闭（不再看旧变量）；`package.json → build.publish.url` 仅作 `latest.yml` 生成占位，运行时一律 `setFeedURL({ provider: 'generic', url })` 覆盖，**不得请求占位域名**（2027-01-01 批次 5-A 改写）。
5. 开发模式或显式关闭（`FRAMEPICK_UPDATE_URL=off` 等）时保持 disabled 且无任何更新网络请求；更新检查不得阻塞离线使用（10 秒延迟、失败只记日志、不弹窗）；不新增设置项（关闭更新只用环境变量）（2027-01-01 批次 5-A 改写）。
6. 平台裁剪规则不得删掉当前构建目标的原生二进制；打包后用 `npm run verify:dist` 校验产物。
7. 图标必须经多分辨率 `.ico` / `.icns` 直接提供，不得退化为单张 PNG 交给 electron-builder 缩放（会丢掉 `build/icons*` 中按档手工降级的 PNG，改用 512 等比缩放）；`build/icon.png` 路径不可删（窗口图标、files、README 引用）；CI 在打包前执行 `npm run check:icon`（守卫全档匣壁 + 井结构一致性与容器像素哈希）。
8. 架构守卫在 CI 打包前执行（`npm run check:architecture`），四类规则不得放宽或绕过：① 非测试源码 0 循环依赖；② 依赖方向（renderer 不引 main / preload / electron / Node 内置；main 不引 renderer；preload 只引 shared / electron；shared 不引 main / renderer / preload / electron / Node）；③ 行数 ratchet（`scripts/architecture-baseline.json` 快照内 29 个文件非空行只许降；新文件非空行 ≤350；快照只能经显式 `--snapshot` 下调）；④ 非测试源码禁用 `: any` / `as any` / `@ts-ignore` / `@ts-expect-error` / 注释型 TODO·FIXME·HACK（不得把变量名 `todo` 误判）。违规应修代码，不得靠改脚本 / 删除快照条目放行。
9. 性能基线只记录不设 CI 门槛：`npm run perf:check`（3 万条库）结果记录在 change 基线文档；统计/口径以 `npm run stats` 为唯一事实来源（双行数口径）；`scripts/perf-check.mjs` 在 spawn Electron 前按大小写不敏感删除 `ELECTRON_RUN_AS_NODE`（与 `check-screenshots.mjs` 同处理），自动化 shell 下可正常跑完。
10. 视觉回归 CI 暂缓（2026-12-31 首次尝试失败撤回）：保持「本地必跑、受保护基线」口径；若未来重新接 CI，SHALL 先解决 CI runner 与本地渲染一致性（字体 / DPI / 软件渲染等）并取得连续 2 次稳定通过证据；SHALL NOT 改本地基线、阈值或收窄场景来迁就 CI 环境差异；CI 步骤不得进 `build.yml` 阻断发版。
11. 主进程重活走 `workerpool` 池：worker 只算不写库、不碰 SQLite、不依赖 Electron 窗口；`compute-worker` 构建入口与 `out/main/compute-worker.js` 产物不得移除；对外 `clip:index` 进度/取消与 `searchByText` / `searchSimilar` 行为不变；池默认并发不得 >4；退出时 `disposePool()` 不得删除；新增任务通过 `TaskName` + `worker.ts` 处理器表注册。
12. 打包后（asar / 生产）隐藏窗口 + `printToPDF` 可用性 SHALL 每次相关改动后经冒烟验证：`npm run dist` → 打包版 exe 用 `scripts/_pickbook-smoke.mjs`（ignored，不入库）`--exe` 重跑 dev/打包双冒烟 + `npm run verify:dist`；未验证的平台须在交付说明注明（mac 未实机）。

---

## ③ 判定 / 验收

- [ ] `titleBarStyle` 仍为 `hidden` + overlay；窗口无系统标题栏且自绘控件可点击。
- [ ] Windows 5 菜单逐项可用；`npm run dist` 产出 NSIS 安装包，`npm run verify:dist` 通过。
- [ ] `npm run dist:mac` 产出 dmg；arm64 / x64 真机启动与安装记录齐备。
- [ ] 设置 `FRAMEPICK_UPDATE_URL`（或兼容旧名）时更新检查指向该地址；不设置时走默认 GitHub Releases feed；`off`/`none`/`0` 时 disabled 且无报错（2027-01-01 批次 5-A 改写）。
- [ ] 断网状态下安装与启动不受更新检查阻塞。
- [ ] `npm run check:icon` 全绿；EXE / NSIS 安装器 / 卸载器 / 快捷方式内嵌 7 帧 PNG（16–256），macOS 真机 Dock / 访达 / 关于本机图标与 `Contents/Resources/icon.icns` 复核通过。
- [ ] `npm run check:architecture` 全绿（0 环 / 0 越界 / 快照未超 / 禁用词 0）并作为 `Architecture guard` 步骤在 CI 打包前执行；`node scripts/check-architecture.mjs --self-test` 通过。
- [ ] `npm run check:screenshots` 连续两次通过（6 场景 0 差异）；临时改一处可见样式时非零退出并产出 diff 报告；改动基线须显式 `npm run update:screenshots` 并人工复核。
- [x] `scripts/perf-check.mjs` 已剥离 `ELECTRON_RUN_AS_NODE`（大小写不敏感）；`ELECTRON_RUN_AS_NODE=1 npm run perf:check` 实测 exit 0（83.1s）（2026-12-31 批次 2-B）。
- [x] 视觉回归 CI 首次尝试已记录并降级：`visual.yml` 首跑失败（6 场景 0.13%–2.31% 差异，run 52930059788）→ 已撤回、`build.yml` 未改、本地基线与阈值未动；结论「仅本地必跑」入规格（2026-12-31）。
- [x] 2026-12-31 批次 3-B（`add-utility-process-pool`）：`workerpool` 池（`pool.test.ts` 10 + `quality.test.ts` 5 + `similarity.test.ts` 8 = 23 新用例）；`out/main/compute-worker.js` 产物存在；**真实 `utilityProcess` 冒烟通过**（similarity 簇 + quality `{score:72.62, method:'laplacian'}`）；`embeddings.ts` 531 → 332 非空并出快照；`before-quit` 调 `disposePool()`；`check:architecture` 230 文件·快照 29；截图 10 场景 0 差异；`npm test` 65 文件 / 390 用例。
- [x] 2026-12-31 批次 4-C（`add-pdf-pickbook`）：**打包后冒烟通过**——`npm run dist` 后 `release/win-unpacked/拾帧.exe` 以 `scripts/_pickbook-smoke.mjs --exe` 生成 PDF（2 页、81996 B、`%PDF-`、会话 `photoCount:3`、seq 1..3），结果与 dev 完全一致（`.cache/pickbook-smoke/result-{dev,packaged}.json`）；`npm run verify:dist` 通过；mac 未实机注明；`check:architecture` 快照下调（ipc 1599 / App 2431 / PickExportDialog 394）；截图 13 场景 0 差异；`npm test` 72 文件 / 444 用例。
- [x] 2027-01-01 批次 4-E（`add-delivery-bundle`）：零新依赖（`package*.json` 无 diff；交付包为文件夹 + 两份清单，不生成 zip）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（282 非测试文件、快照 29，仅下调 `FinalsExportDialog.tsx` 470 → 440、`generatedAtCommit` 4c2c8fa；新文件全部 ≤350，最大 `ProjectDeliverDialog` 260）；`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 持平；`npm test` **84 文件 / 575 用例**；截图 17 场景（新增 `17-delivery-bundle`、更新 `14-project-detail`、其余 15 场景 0 差异）；`build` 通过；本 change 无平台 / 打包配置改动（未跑 `npm run dist`，mac 未实机）。
- [x] 2027-01-01 批次 5-A（`enable-update-channel`）：**spike 实测** `releases/latest/download/latest.yml` → 302 → `v0.10.1/latest.yml` 200（字段有效）、exe 资产 200 → generic provider + GitHub Releases feed 可行；`updater.ts` 默认源 `DEFAULT_FEED_URL` + env 覆盖 + `off`/`none`/`0` 关闭 + 状态日志（`updater.test.ts` 14 个 `it` / 含 `it.each` 4 值，`npm test` **84 文件 / 584 用例**）；`scripts/release-body.mjs` 五路径实跑（模板通过 / 缺中文 / 缺英文 / 反序 / 缺文件均按预期）；`build.yml` / `build-mac.yml` 加 `Compose release notes` 并改 `body_path`（去 `generate_release_notes`）；README 两版更新（默认源 / `off` / 流程 / 胶囊 / 回滚 / 未签名风险 / 清单 / mac 无自动更新）；**打包 exe 冒烟**：mock feed（0.10.2）日志 `checking → available → downloading → downloaded`，`off` 启动无请求、无 update 日志；默认 feed 冒烟 `checking → latest`；`package*.json` 无 diff；`check:architecture` 284 文件・快照 29 无变化；截图 17 场景 0 差异（`13` 392 px / 0.0288% 既有日期）；`build` 通过。
- [x] 2027-01-01 批次 5-B（`add-local-metrics`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（288 非测试文件、快照 29 无变化；`importer.ts` 1014 / `pick.ts` 527 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 等量置换持平；新文件 ≤350，最大 `store.ts` 249）；`npm test` **87 文件 / 624 用例**（+3 / +40）；截图 18 场景（新增 `18-about-metrics`，其余 17 场景 0 差异；基线首跑 1px 子像素位差经复核后由 WorkBuddy 重录并复跑 18 场景通过；`13` 366 px / 0.0269% 既有日期）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。
- [x] 2027-01-01 批次 5-C（`harden-agent-access`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（292 非测试文件、快照 29 无变化；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 等量置换持平；`gateway.ts` 338 ≤350；新文件 ≤350，最大 `confirm.ts` 53）；`npm test` **88 文件 / 644 用例**（+1 / +20）；截图 19 场景（新增 `19-agent-write-confirm`；`18-about-metrics` 因滚动竞态修复重录基线（295,029 B）后全量复跑通过；其余 16 场景 0 差异；`13` 286 px / 0.0210% 既有日期）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。
- [x] 2027-01-02 批次 5-D（`harden-reliability`）：零新依赖（`package*.json` 无 diff）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（**297** 非测试文件、快照 29 无变化；`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 等量置换持平；`zip.ts` 204 / `backup.ts` 199 / `manifest.ts` 128 / `bundle.ts` 142 / `crash.ts` 67 / `index.ts` 329；新文件 ≤350，最大 `reliability/session.ts` 105）；`npm test` **93 文件 / 681 用例**（+5 文件 / +37 用例）；截图 20 场景（新增 `20-crash-recovery`；`18-about-metrics` 因 Trae 环境变体回退为 5-C 归档基线 295,029 B 后 0 差异；其余 17 场景 0 差异；`13` 249 px / 0.0183% 既有日期）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。
- [x] 2027-01-02 批次 6-A（`add-i18n-foundation`）：零新依赖（依赖 / `package-lock.json` 无 diff；`package.json` 仅 scripts 增 `check:i18n`）；`CURRENT_SCHEMA` 保持 12；`check:architecture` 全绿（**305** 非测试文件、快照 29 无变化——`settings.ts` 408 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 持平；`AppearancePanel` 234 / `main.tsx` 14 / `theme-boot.js` 26；新文件 ≤350，最大 `LanguageSection.tsx` 94 / `i18n-baseline.json` 非源码）；`npm test` **97 文件 / 712 用例**（+4 文件 / +31 用例）；`check:i18n` 全绿（I1 8/8、I2 0、I3 290 文件 / 4,706 行未超）+ `--self-test` 19 PASS；`build.yml` 增 `I18n guard` 步骤（`build-mac.yml` 未改）；截图 20 场景（`05-settings` 更新为含语言段 282,278 → 287,587 B，其余 19 场景 0 差异，`13` 353 px / 0.0259% 既有日期）；`build` 通过；无平台 / 打包配置改动（未跑 `npm run dist`）。
