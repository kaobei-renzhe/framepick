# 基线记录 · add-baseline-guards（批次 0：基线冻结与护栏）

> 施工日期：2026-12-30（Asia/Shanghai）· 施工方：Trae
> 分支：`feat/pc-local` · HEAD：`2ad2744`（源码与 v0.10.1 基线 commit `faa6376` 完全一致，`2ad2744` 只新增了本 change 的文档）
> 原则：本批只加脚本、基线与守卫，**未改任何产品代码 / 样式 / 数据库 / 依赖**，未建 `v*` tag。

---

## ① 运行环境

| 项 | 值 |
| --- | --- |
| OS | Windows 11 Pro（10.0.26300）x64 |
| CPU | 12th Gen Intel(R) Core(TM) i7-12700KF（20 逻辑核） |
| 内存 | 32 GB |
| Node | v24.16.0（`.nvmrc` 22；Node 22.14.0 也能跑通基线） |
| npm | 11.13.0 |
| Electron | 45.0.0 |
| electron-vite / Vite | 6.0.0 / 8.3.5 |
| TypeScript / Vitest | 7.0.2 / 5.0.5 |
| sharp | 0.35.5 |

> 环境备注（复现时容易踩）：本机工作目录若以**小写盘符** `e:\` 作为进程 cwd，Node ESM 会把同一份 `vitest` 模块按 `e:/` 与 `E:/` 两个 URL 各加载一遍，`npm test` 全量报
> `TypeError: Cannot read properties of undefined (reading 'config')`；用大写 `E:\trae_projects\image-nest` 作 cwd 即恢复 55 文件 / 325 用例全过。属环境盘符大小写问题，与项目代码无关。

---

## ② T1 基线验证（`2ad2744` 实测）

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | **55 文件 / 325 用例全过**（6.08s） |
| `npm run check:contrast` | 全部达标 ✓ |
| `npm run check:ui-guards` | 5 项全过 ✓ |
| `npm run check:icon` | 各档图标守卫全过 ✓ |
| `npm run build` | 通过（main 503.13 kB / preload 20.61 kB / renderer 1,405.56 kB） |

---

## ③ 统计基线（`npm run stats`）

口径：**总行数** = `split(/\r?\n/)` 行数；**非空行** = `trim() !== ''` 的行数；测试文件（`*.test.*`）排除在主指标外。
说明：此前文档里的 SettingsDialog 2768 / 2887 分别是「非空行 / 总行数」，**两个数都对，只是口径不同**。

| 分区 | 文件数 | 总行数 | 非空行数 |
| --- | ---: | ---: | ---: |
| main | 80 | 18,762 | 17,139 |
| shared | 12 | 2,593 | 2,349 |
| preload | 1 | 383 | 366 |
| renderer | 69 | 21,138 | 19,902 |
| **合计（非测试源码）** | **162** | **42,876** | **39,756** |

测试文件：55 个（已排在主指标外）。

**非空行 Top 10 巨石**：

| # | 文件 | 非空行 | 总行数 |
| --- | --- | ---: | ---: |
| 1 | src/renderer/src/components/SettingsDialog.tsx | 2768 | 2887 |
| 2 | src/renderer/src/App.tsx | 2492 | 2626 |
| 3 | src/main/ipc.ts | 1601 | 1774 |
| 4 | src/main/repo.ts | 1503 | 1614 |
| 5 | src/renderer/src/components/Sidebar.tsx | 1449 | 1509 |
| 6 | src/shared/types.ts | 1308 | 1434 |
| 7 | src/renderer/src/components/Lightbox.tsx | 1061 | 1116 |
| 8 | src/renderer/src/PortraitWorkspace.tsx | 1024 | 1073 |
| 9 | src/main/importer.ts | 1014 | 1103 |
| 10 | src/main/gear.ts | 965 | 1025 |

**本地 import 图**：节点 162 · 边 538 · 平均出度 3.32 · **SCC（循环依赖）= 0 个**
扇入 Top 10：`shared/types.ts`(81) · `main/db.ts`(26) · `renderer/src/lib/format.ts`(24) · `shared/llm.ts`(21) · `main/logger.ts`(20) · `main/repo.ts`(19) · `main/settings.ts`(19) · `hooks/useModalFocus.ts`(19) · `lib/errorHint.ts`(16) · `main/llm/types.ts`(12)

**禁用词计数（非测试源码）**：`: any` / `as any` **0** · `@ts-ignore` **0** · `@ts-expect-error` **0** · TODO/FIXME/HACK 注释 **0** · `console.log` **0**（信息项）。

**确定性**：`node scripts/stats.mjs > a.txt && node scripts/stats.mjs > b.txt && cmp a.txt b.txt` 逐字节一致（两次运行输出相同）。另有 `--json` 模式输出固定键序 JSON。

---

## ④ 架构守卫（`npm run check:architecture`）

`scripts/check-architecture.mjs` 对 `src/**/*.{ts,tsx}` 排除 `*.test.*` 后的 162 个文件做四类校验，任一失败非零退出：

- **R1 无环**：本地 import（相对路径 + `@shared/*` + `@/*`，解析 `.ts/.tsx/index.*`）建图，Tarjan 求 SCC，报错打印闭环路径 `A → B → A`。
- **R2 依赖方向**：renderer 不得引 main/preload/electron/Node 内置；main 不得引 renderer；preload 只可引 shared/**、preload 自身与 electron；shared 不得引 main/renderer/preload/electron/Node 内置。报错带 `文件:行`、违规 import 与规则号。
- **R3 行数 ratchet**：`scripts/architecture-baseline.json` 记录 `>350` 非空行的现存文件（**31 个**，生成的 `generatedAtCommit` 为 `2ad2744`；快照内文件只许降不许涨，不在快照的新文件非空行 >350 报错；行数下降只给 `--snapshot` 下调提示，不报错）。
- **R4 禁用词**：非测试源码禁止 `: any` / `as any`（代码掩码匹配，字符串/注释不算）、`@ts-ignore`、`@ts-expect-error`、注释型 `TODO|FIXME|HACK`（注释掩码匹配，`const todo =` 这类变量名不误报）。
- 扫描用逐字符掩码而非正则替换，规避字符串里的 `//`、`'settings:import'` 之类误判（`extractSpecifiers` 实测踩过一次已修）。

**当前仓库**：`架构守卫全部通过 ✓`（0 环 / 0 越界 / 快照 31 个文件均未超 / 禁用词均为 0）。

**自检 `node scripts/check-architecture.mjs --self-test`**（临时目录夹具，不改仓库文件）：

| 用例 | 结果 |
| --- | --- |
| R1 循环依赖被检出（`src/main/a.ts → src/main/b.ts → src/main/a.ts`） | PASS |
| R2 越界依赖被检出（renderer→main / renderer→node:fs，2 条带行号） | PASS |
| R3 行数 ratchet 被检出（超快照 360>10；新文件 351>350） | PASS |
| R4 禁用词被检出（TODO 注释 + `: any`） | PASS |
| 对照组：变量名 `todo` 与字符串里的 "TODO" 不误报 | PASS |

**负向验证（T5/T6，真仓库临时制造违规 → 必须拦截 → 还原）**：

| 临时改动 | 守卫退出码 | 命中输出（摘要） | 还原 |
| --- | ---: | --- | --- |
| `src/shared/types.ts` 末尾加 `import './filters'`（filters 已引 types） | 1 | `[R1] filters.ts 循环依赖：filters.ts → types.ts → filters.ts`（附带 `[R3] types.ts 非空行 1309 超过快照上限 1308`） | 已还原，`git status` 干净 |
| `src/renderer/src/lib/format.ts` 加 `import fs from 'node:fs'` 与 `import '../../../main/ipc'` | 1 | `[R2] format.ts:81 越界导入 'node:fs'` + `[R2] format.ts:82 越界导入 '../../../main/ipc'（实际指向 main：src/main/ipc.ts）` | 已还原 |
| `src/renderer/src/App.tsx` 多加 1 行 | 1 | `[R3] App.tsx 非空行 2493 超过快照上限 2492` | 已还原 |
| `src/renderer/src/lib/format.ts` 加 `// TODO: 负向验证` | 1 | `[R4] format.ts:81 禁止留下 TODO/FIXME/HACK 注释` | 已还原 |
| `src/renderer/src/lib/format.ts` 加 `export const __negAny: any = 1` | 1 | `[R4] format.ts:81 禁止使用 any（': any'）` | 已还原 |

**CI（T7）**：`.github/workflows/build.yml` 在 `Icon check` 之后、`Build installer` 之前新增且仅新增：

```yaml
      - name: Architecture guard
        run: npm run check:architecture
```

其余步骤与顺序未动。

---

## ⑤ 视觉回归基线（`npm run check:screenshots` / `npm run update:screenshots`）

**脚本能力**：Electron + CDP（自包含最小 WebSocket 客户端，零新依赖）；先自动 `electron-vite build`，再在 `.smoke/visual-<ts>/` 下建临时 userData / `userData/Library` 图库 / `incoming` fixture；用 sharp 生成 24 张确定性 JPEG（480×320、`vshot-01.jpg`…`vshot-24.jpg`、固定渐变与色块，无随机数/时间戳）；`saveUseCase('pro')` + `saveTheme(theme)` + `saveSkin('classic')` 固定外观并 reload 确认生效；`Emulation.setDeviceMetricsOverride` 固定 1480×920 / DPR 1；`Emulation.setEmulatedMedia` 设 `prefers-reduced-motion: reduce`；`Emulation.setEmulatedMedia` 的 `prefers-color-scheme` 跟随 `--theme`。支持 `--update / --check（默认）/ --theme dark|light / --scene <id> / --keep-temp`。

**6 个场景与基线资产**（`tests/visual/baseline/`，manifest 记录视口/DPR/主题/皮肤/场景状态）：

| 场景 | 文件（1480×920 PNG） | 状态 |
| --- | --- | --- |
| 01-welcome | `01-welcome.png`（33,747 B） | 全新 userData 的欢迎页（尚无图库） |
| 02-empty-library | `02-empty-library.png`（62,634 B） | 创建空图库后的空态 |
| 03-gallery | `03-gallery.png`（463,750 B） | 导入 24 张 fixture 的瀑布流默认视图（无瞬态浮层） |
| 04-lightbox | `04-lightbox.png`（33,447 B） | **方案 B 锁定常显态**：按反引号切出沉浸（immersive=false），工具条 opacity=1 / 顶部信息 0.72 / 右箭头 0.45，不受指针/焦点影响；截图前已断言 |
| 05-settings | `05-settings.png`（282,688 B） | 设置弹层默认「外观」tab（背景无详情面板） |
| 06-pick-delivery | `06-pick-delivery.png`（41,737 B） | 选片交付空态（0 条选片单，manifest 写明固定空态） |

另有 `tests/visual/baseline/manifest.json`（版式 1、`viewport 1480×920/dpr 1`、`theme dark`、`skin classic`）。

**`--check` 判定**：当前截图存 `.cache/screenshot-diff/current/<scene>.png`；sharp raw RGBA 逐像素比较，**通道差 >16 记为差异像素**；任一场景**差异像素占比 >0.05% 判失败**；变化场景写 `.cache/screenshot-diff/<scene>.diff.png`（差异像素纯红、背景半透明灰）；`.cache/screenshot-diff/report.json` 记录每场景 changed / diffPixels / totalPixels / diffRatio / 阈值 / elapsedMs。失败非零退出并保留临时目录打印路径。

**稳定性（AC8 修复后复测）**：在 `ELECTRON_RUN_AS_NODE=1` 的自动化 shell 环境里连续两次 `npm run check:screenshots` 均 `exit 0`、6 场景**差异像素全为 0（0.0000%）**，`report.json` 的 `elapsedMs` 为 **10,992 ms / 12,246 ms**（另一次复跑 7,692 ms；单次远低于 3 分钟）。跑完无残留 `electron.exe`；成功时清理 `.smoke/visual-<ts>`，失败或 `--keep-temp` 时保留并打印路径。
04 场景选**方案 B（锁定常显）**：打开灯箱后把指针移到视口中心（不在四边唤回带、不悬停箭头）、 blur 当前焦点、`Page.bringToFront` + `Emulation.setFocusEmulationEnabled`，再按反引号切出沉浸态（`immersive=false` → `chromeLocked=true`），**循环断言** `[data-lb-chrome]` 的 computed opacity 达到「工具条 1 / 顶部信息 0.72 / 右箭头 0.45」才截图；等待条件成立而非固定 sleep。原「等 3.6s 退隐」在焦点/系统指针不同的环境会变成「工具条常显 + 右箭头」（验收实测差 1575 px / 0.1157% 超阈值），现已消除。

**负向验证（T11，AC8 修复后在 `ELECTRON_RUN_AS_NODE=1` 下重跑）**：临时把 `src/renderer/src/styles.css` 的 `--panel: #1B1B1B;` 改为 `#4A2B6B;` → `node scripts/check-screenshots.mjs --check`：

| 场景 | 结果 |
| --- | --- |
| 01-welcome / 04-lightbox | 一致（0 像素） |
| 02-empty-library | ✗ 变化 39,377 px（2.8920%） |
| 03-gallery | ✗ 变化 39,372 px（2.8916%） |
| 05-settings | ✗ 变化 311,912 px（22.9078%） |
| 06-pick-delivery | ✗ 变化 296,533 px（21.7783%） |

退出码 **1**、`report.json passed=false`、产出 `02/03/05/06.diff.png`（29,238 B 等）；随后还原 `styles.css`（`git diff` 为空）并重跑 `--check` 恢复 0 差异（7,692 ms）。

**复现要点（实测踩坑与处理，均不改产品代码）**：

1. **隐藏窗口截图会阻塞**：`LUNARIS_HEADLESS=1` 隐藏窗口下，遇到设置弹层这类全屏半透明叠加时，`Page.captureScreenshot` 实测阻塞上百秒并偶发返回不完整帧（探针另开连接测到 120s 超时；慢的一轮全流程 261s）。改为可见窗口（不设 `LUNARIS_HEADLESS`），并给单次截图加 30s 超时 + 最多 3 次重试；正常一轮 7–12s。
2. **滚动条布局抖动**：24 张 fixture 的瀑布流总高恰好卡在视口边界，应用自定义 8px 滚动条「出现→列宽窄 8px→高度变小→消失」会落到两种布局（两次运行整页位移 8px、05 背景卡片位置不同）。启动参数加 `--disable-features=OverlayScrollbar`，并在截图会话内注入测试专用样式（不落盘）把图库滚动容器钉成 `overflow-y: scroll`，布局固定后两次运行 0 差异。
3. **详情面板带时间戳**：Esc 退出灯箱后选中态仍在，右侧详情面板会显示「导入时间（当前时刻）」和含时间戳的 `.smoke/visual-<ts>` 临时路径，截图不可复现；场 05 前先点「取消选择」并关闭详情面板。
4. **必须先构建再截图**：截图跑在 `out/` 产物上；首次负向验证只改 `styles.css` 不 build 时 `--check` 误报「一致」。脚本已内置 `electron-vite build` 前置，改样式即被拦截（上表为修复后的结果）。
5. 场 06 固定用空态（0 条选片单）：不创建草稿单，避免 `updatedAt` 时间戳进入画面；manifest 已写明该固定状态。
6. **`ELECTRON_RUN_AS_NODE=1` 会顶掉 Electron 窗口**（AC8 验收发现）：自动化 shell 带这个变量时，Electron 以纯 Node 模式启动、CDP 连接超时。`spawn` 前已从子进程 env 中按大小写不敏感方式删除 `ELECTRON_RUN_AS_NODE`；在 `ELECTRON_RUN_AS_NODE=1` 环境里实测 `npm run check:screenshots` 正常（上文耗时即该环境测得）。
7. **04 灯箱的「沉浸退隐」不确定性**（AC8 验收发现）：原基线依赖「指针静止 3.6s + 不聚焦控件」，不同环境焦点/系统指针会让 `chromeVisible` 变 true（工具条常显 + 右箭头）。已改为方案 B 锁定常显 + 断言透明度的方式（见上方稳定性段落），两次独立运行像素差为 0。

**CI 决定（T12）**：本批**不**把 `Screenshot diff` 写进 `.github/workflows/build.yml`，CI 只新增 `Architecture guard`。原因：不 push / 不触发真实 CI 就无法验证 `windows-latest` 连续 2 次稳定；且本机实测已暴露过 CDP 截图偶发阻塞（已加超时重试兜底）。按 tasks T12「不得把抖动的步骤留在 CI 里」，截图校验保持**本地必跑**，待批次 2 在真实 CI 上跑通 2 次稳定后再评估接入。

---

## ⑥ 性能基线（`npm run perf:check`，**仅记录，不作 CI 门槛**）

实测：`npm run perf:check`（即 `node scripts/perf-check.mjs`，未改测量逻辑，只加别名）· **exit 0 · 耗时 95s**
报告目录：`.trae/smoke-shots/perf30-2026-12-30T16-39-55-491Z/`（含 `gallery30k.png`、`report.json`）；临时库在 `.smoke/perf30-2026-12-30T16-39-42-.../`（已 gitignore）。
环境同 §①；方式：先导入 40 张合成真实尺寸图，再向同一 `library.db` 插入 30,000 条合成记录；单次实跑，本机当时有桌面后台负载，仅作趋势参考。

```json
{
  "memory30k": {
    "main": { "rss": 268, "heapUsed": 24, "private": 195 },
    "rendererHeapMB": 7.3,
    "documents": 6,
    "nodes": 1351,
    "listeners": 1800,
    "processTree": { "main": 268, "renderer": 129, "gpu": 148, "other": 55, "total": 600 }
  },
  "queryLatency": {
    "firstPage": { "p50": 10, "p95": 12.3, "max": 12.3 },
    "deepPage": { "p50": 41.1, "p95": 53, "max": 53 },
    "search": { "p50": 18.3, "p95": 27.9, "max": 27.9 },
    "aiSort": { "p50": 11, "p95": 18.8, "max": 18.8 },
    "stats": { "p50": 19.1, "p95": 24.5, "max": 24.5 },
    "facets": { "p50": 0.6, "p95": 1, "max": 1 }
  },
  "scroll": { "ms": 282, "frames": 88, "scrollHeight": 18738, "nodes": 484 },
  "scrollDom": {
    "before": { "documents": 6, "nodes": 1351, "jsEventListeners": 1800 },
    "after": { "documents": 6, "nodes": 3221, "jsEventListeners": 2397 }
  },
  "afterScrollMemory": {
    "main": { "rss": 280, "heapUsed": 29, "private": 206 },
    "rendererHeapMB": 16.3,
    "documents": 6,
    "nodes": 3221,
    "listeners": 2397,
    "processTree": { "main": 279, "renderer": 158, "gpu": 149, "other": 55, "total": 640 }
  },
  "lightbox": [
    { "openMB": 18, "closedMB": 18.7 },
    { "openMB": 20.4, "closedMB": 20.7 }
  ],
  "finalMemory": {
    "main": { "rss": 279, "heapUsed": 31, "private": 207 },
    "rendererHeapMB": 20.7,
    "documents": 6,
    "nodes": 4338,
    "listeners": 2897,
    "processTree": { "main": 279, "renderer": 171, "gpu": 145, "other": 55, "total": 650 }
  }
}
```

（字段单位：内存 MB、耗时 ms；`queryLatency` 为 20 次采样 p50/p95/max。）

**同款问题排查（`ELECTRON_RUN_AS_NODE`）**：`scripts/perf-check.mjs:208` 的 `spawn` env 同样是 `{ ...process.env, IMAGENEST_USER_DATA, IMAGENEST_DEBUG_PORT }`，**未删除 `ELECTRON_RUN_AS_NODE`**——在带该变量的自动化 shell 里会以 Node 模式启动、同样等不到 CDP。本轮改动范围限定只动 `scripts/check-screenshots.mjs`（及基线图/manifest/本文件），**未修改 perf-check.mjs**；建议后续单独补一行删除（与 check-screenshots 相同处理），或批次 2 一并处理。

---

## ⑦ 数据自愈现状核对（T14 · 只查不改，本批不写代码）

**已有**：

- **自动滚动备份**：`src/main/scheduler.ts` 的 `startAutoBackup`（`src/main/ipc.ts:1679` 启动）——每 **60s** 检查一次，启动 **20s** 后首查，失败后隔 **10 分钟**再试；满足 `lastRunAt + intervalDays` 才执行。设置默认（`src/main/settings.ts:94`）：`enabled=false`、`intervalDays=1`、`keep=5`、`directory=null` → 默认落 `join(dirname(library), 'image-nest-backups')`；文件名 `image-nest-auto-<stamp>.zip`；每次成功后 `prune` 只保留最近 `max(1, keep)` 份；调用 `createBackup(target, false)`（`library.db` + `meta.json`，不含缩略图缓存）。
- **手动备份与 zip 恢复**：`src/main/backup.ts` 的 `createBackup`（SQLite backup 接口取一致性快照 → zip：`library.db` + `meta.json`（含 `app` / `format` / `userVersion`）+ 可选 `thumbnails/`、`previews/`）与 `restoreBackup(zipPath, targetDir)`（校验备份来源与版本，拒绝更新版本的备份，恢复到新目录）；`src/main/ipc.ts` 已接 backup / restore 入口。
- **迁移自保**：`src/main/db.ts` `openLibrary` 老库升级前 `backupBeforeMigrate` 保留最多 2 份 `library.db.bak-v*`，`migrate` 失败自动 `restoreBackup` 回滚；`open` 阶段失败重试 1 次（400ms）；开库与关库 `wal_checkpoint(TRUNCATE)` 收敛 WAL；老库补一次 FTS `rebuild`（`rebuildFtsIfNeeded`）。

**缺口（交批次 2 施工输入）**：

1. **无 `PRAGMA integrity_check` / `quick_check`**：全仓 `src/` grep 为 0 处——启动开库、备份前、恢复后都不做完整性自检，库文件损坏只能等 SQLite 抛 `database disk image is malformed`。
2. **无从备份 zip / XMP 重建索引的向导**：`restoreBackup` 只把库文件与缓存拷到新目录，不做「索引丢失后从备份重建」的用户流程；XMP 仅做已有条目的冲突合并（`src/main/xmp.ts`），无法在 `library.db` 丢失时靠 XMP + 原图把 items / 标签 / 评分重建出来；欢迎页对 `index-missing` 只能提示「打开后点刷新图库重建」，标签、评分等元数据无法恢复。

**存量观察（记录不修）**：`scheduler.ts` 的备份前缀 `image-nest-auto-` 与默认备份目录 `image-nest-backups` 仍是旧品牌名，属批次 1 命名清理范围，本批未动。

---

## ⑧ 交付物与回归（T15）

**改动文件（全部在 proposal 允许范围内）**：

- `scripts/stats.mjs`（新增）
- `scripts/check-architecture.mjs`（新增）
- `scripts/architecture-baseline.json`（新增，31 个 >350 非空行文件快照）
- `scripts/check-screenshots.mjs`（新增）
- `tests/visual/baseline/01-welcome.png`、`02-empty-library.png`、`03-gallery.png`、`04-lightbox.png`、`05-settings.png`、`06-pick-delivery.png`、`manifest.json`（新增）
- `package.json`（仅 `scripts` 新增 `stats` / `check:architecture` / `check:screenshots` / `update:screenshots` / `perf:check`）
- `.github/workflows/build.yml`（仅新增 `Architecture guard` 一步）
- `openspec/changes/add-baseline-guards/baseline.md`（本文件）

**未改**：`src/`、`build/`、`styles.css`、`theme-token`、数据库 schema / 迁移链、`package-lock.json`；**未新增任何 npm 依赖**；**未建任何 tag**（没有 `v*`，也没有创建其它 tag）；未归档、未 push。

**验收命令实测结果**：

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | 55 文件 / 325 用例全过（不增不减） |
| `npm run check:contrast` | 全部达标 ✓ |
| `npm run check:ui-guards` | 5 项全过 ✓ |
| `npm run check:icon` | 全部通过 ✓ |
| `npm run check:architecture` | 架构守卫全部通过 ✓（0 环 / 0 越界 / 31 快照未超 / 禁用词 0） |
| `npm run stats` | 162 文件 · 总 42,876 / 非空 39,756 · SCC 0 · 禁用词 0（两次逐字节一致） |
| `npm run check:screenshots` | 视觉回归通过 ✓（6 场景 0 差异，连续两次稳定） |
| `npm run build` | 通过 |
| `npm run perf:check` | exit 0（95s，结果见 §⑥，仅记录不作门槛） |

**Windows / Mac 影响**：新增脚本均为纯 Node + 本机 Electron / sharp，Windows 实跑通过；`check-screenshots.mjs` 里 `node_modules/electron/dist/electron.exe` 为 Windows 路径、`--disable-features=OverlayScrollbar` 为 Windows 滚动条专属处理，**macOS 静态检查通过，未实机验证**（批次 2 再补 Cross-Platform 兼容与 mac 截图）。
