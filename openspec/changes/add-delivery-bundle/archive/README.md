# 归档说明 · add-delivery-bundle（批次 4-E：交付增强——导出校验报告「写后回读」+ 项目一键打包交付「清单 + 文件」）

**归档日期**：2027-01-01
**施工方**：Trae（commit `b959fc2 feat(delivery): 批次 4-E 交付增强——导出写后回读校验报告与项目一键打包交付`，27 文件 +1,897/−141）
**提案方 / 验收方**：WorkBuddy（四件套 `4c2c8fa`；验收含全套命令复跑、快照行数核对、边界 0 diff 核对、源码审阅、基线截图人工复核）
**结果**：**14/14 条验收通过** → 本 change 归档；4 份 delta 已合入 **`delivery`（新建域）** / `projects` / `workspace-ux` / `platform-packaging`；快照仅下调 `FinalsExportDialog.tsx`（470 → 440）。
**性质**：导出成品每张写出后**写后回读**（stat + 解码校验，失败移除并计入失败原因）+ 导出结果带 `files` 明细与 `stage`；项目详情一键「打包交付」：按 DB 口径选**客户「要」的成片**（`retouched` 且 `flag = 1`）或全部成片 → 导出到 `<所选>/拾帧交付_<项目名>_<YYYYMMDD>[-N]/`（`成片/` + `交付清单.txt` + `交付清单.json`）→ 默认标记已交付（幂等）。**不生成 zip、零新依赖、不改 schema（仍 12）；`App.tsx` / `DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` / `db.ts` / `pick*.ts` / `pickbook/**` / `projects/{store,match,backfill,schema,ipc}.ts` 0 diff。**

---

## 交付物（commit `b959fc2`）

| 类型 | 文件 / 改动 |
| --- | --- |
| **新增** `src/main/delivery/verify.ts`（67 行 / **64** 非空） | `verifyWrittenFile(target, { mode, sourcePath })` → `WrittenVerify { ok, bytes, width, height, reason }`，**不抛错**：`stat` 缺失「文件不存在」/ `bytes ≤ 0`「文件为空」/ copy 模式 `stat(sourcePath).size === bytes`（否则「与源文件大小不一致」；`width/height = null`）/ render 模式 `sharp(target, { failOn: 'none' }).metadata()`：抛错「无法解码」、`format` 与 mode 不一致「格式不符」、宽高缺失或 ≤0「尺寸无效」、通过返回实际宽高 |
| `src/main/finals.ts`（213 → **243** 非空） | `exportFinalsTo`：`writeAtomic` + `stat` 后调 `verifyWrittenFile(target, { mode, sourcePath: mode === 'copy' ? source.path : file })`；失败 → `unlink(target)` → `failed.push({ id, name, message: '写后回读失败：' + reason, stage: 'verify' })` + `log.warn('写后回读失败，已移除')`，不计 `count/bytes/renamed`、不 push `files`；通过 → `files.push({ id, name: source.name, file: basename(target), bytes, width, height })`；返回 `{ dir, count, bytes, renamed, skipped, failed, files }`（恒 `files.length === count`）；既有命名 / 重名 / 缩放 / 水印 / EXIF / copy / 全失败抛错语义不变；`exportFinals` 不变 |
| `src/shared/types.ts`（**1307 持平**） | `FinalsExportFailure` + `stage?: 'export' \| 'verify'`；`FinalsExportFile { id, name, file, bytes, width, height }`；`FinalsExportResult` + `files`；`DeliveryScope` / `DeliveryInput` / `DeliveryFileEntry` / `DeliveryManifest` / `DeliveryBundleResult`；`Api` + `deliveryBundle` / `onDeliveryProgress`（多字段压行等量置换） |
| **新增** `src/main/delivery/manifest.ts`（121 行 / **110** 非空） | `MODE_LABEL`、`safeName`（非法字符 → `_`、去尾点空格、截 60、空 → `项目`）、`formatDate`（本地 `YYYYMMDD`）、`formatDateTime`（本地 `YYYY-MM-DD HH:mm`）、`formatSize`（≥1MB `x.x MB`，否则 `max(1, round(KB)) KB`）、`bundleDirName(projectName, now)`（`拾帧交付_<safeName>_<YYYYMMDD>`）、`manifestText(manifest)`（§3.4 模板逐行：项目 / 客户（空 → `—`）/ 交付时间 / 交付范围（`客户要的成片`\|`全部成片`）（scopeTotal 张）/ 导出设置 / 成片（N 张 · 大小）/ `001  file  原片：…  size  W×H\|原件` / 可选「未导出（K 张）」段 / 项目概览：入围 · 已修 · 已选 · 成片 · 待配对，结尾 `\n`）、`buildManifest(input)` |
| **新增** `src/main/delivery/bundle.ts`（145 行 / **135** 非空） | `bundleProject(input, parentDir, { now?, onProgress? })`：`getProject` → 候选集 `projectPhotos({ chip: 'retouched' })`（0 → 「项目里还没有成片」）→ `selected` 过滤 `flag === 1`（0 → 「还没有客户要的成片」）→ `> 2000` → 「一次最多交付 2000 张」→ `getItemsByIds` + `getItemFile` 组源（不一致 → 「有照片已经不在图库里，请刷新后再试」）→ 导出参数取 `getFinalsDefaults()`（`naming:'original'`、`prefix:''`、`collision:'rename'`）→ `uniqueDir` 建 `<dir>/成片/` → `exportFinalsTo`（抛错 → `rmSync(dir)` 后原样抛）→ `originalNames`（`derived_from` → 原片 `name`，缺则 `null`）→ `buildManifest` → 写 `交付清单.json`（`JSON.stringify(manifest, null, 2)`）+ `交付清单.txt` + `markDelivered !== false ? setDelivered({ delivered: true }) : getProject(...)`（任一步抛错 → `rmSync(dir)` 后抛）→ 返回 `DeliveryBundleResult`（`scopeTotal = scoped.length`、`deliveredAt` = 打包结束后项目当前 `delivered_at`、`stats`） |
| **新增** `src/main/delivery/ipc.ts`（32 行 / **31** 非空） | `registerDeliveryIpc()`：`delivery:bundle` 白名单（`projectId` / `scope` / `markDelivered`）；`startDir = finalsDefaults.lastDir 存在则用之否则 app.getPath('pictures')`；`dialog.showOpenDialog({ title: '选择交付包保存位置', properties: ['openDirectory','createDirectory'] })`，取消返回 `null`；进度 `event.sender.send('delivery:progress', progress)`（`isDestroyed` 保护）；不写 `finalsDefaults` |
| `src/main/ipc.ts`（**1599 持平**） | import 行合并（`import { registerProjectsIpc } from './projects/ipc'; import { registerDeliveryIpc } from './delivery/ipc'`）；注册行追加 `; registerDeliveryIpc()` |
| `src/preload/index.ts`（**366 持平**） | `deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input)`；`onDeliveryProgress`（订阅 `delivery:progress`）；压行等量置换 |
| **新增** `features/delivery/copy.ts`（**60** 非空） | `DELIVERY_COPY`：模式标签 / 设置摘要片段 / 范围标签 / 写后回读行 / 结果面板与对话框全部文案 |
| **新增** `features/delivery/view.ts`（**55** 非空） | `retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary`（jpeg/webp 带质量；copy 固定「原件复制 · 保留原文件」）/ `scopeLabel` / `bundleScopeLine`（用 `scopeTotal`）/ `verifyLine`（`stage === 'verify'` 计数）/ `finalsFileDims` |
| **新增** `features/delivery/FinalsResultPanel.tsx`（**65** 非空） | 成功卡（保留「已导出 N 张 · 大小」「没有导出新文件」「重名已加序号」「重名已跳过」+ 目录）+ `data-verify-line` 写后回读行 + 文件明细（≤8 行 `file · size · W×H/原件` + `另有 N 张见文件夹`）+ 失败区（`N 张没能导出` + 前 5 条 `name · message`） |
| `components/FinalsExportDialog.tsx`（470 → **440** 非空，快照下调） | 结果分支替换为 `<FinalsResultPanel result={result} />`；选项 / 进度 / 错误 / 底部「打开文件夹」「完成」不变 |
| **新增** `features/projects/ProjectHeaderActions.tsx`（**69** 非空） | 原头部动作块迁移 + 「打包交付」（ghost，`Package` 图标，`data-project-action="bundle"`，`stats.retouched === 0` 禁用 + `title`「先回填成片」）；顺序 提示 → 回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除 |
| `features/projects/ProjectDetail.tsx`（343 → **315** 非空） | 动作块换 `<ProjectHeaderActions … />`；新增 `bundleOpen` 并计入 `onModalOpenChange`；挂载 `ProjectDeliverDialog`（`retouched={retouchedPhotos ?? []}`，`onDelivered={() => void refreshDetail()}`） |
| `features/projects/copy.ts`（178 → **180**） | + `bundleAction: '打包交付'`、`bundleNeedsRetouched: '先回填成片'` |
| **新增** `features/delivery/BundleResultPanel.tsx`（**60** 非空） | `已交付 N 张 · 大小` + 目录 + 范围行 + 清单说明 + 交付状态行（`deliveredAt !== null` →「项目已交付」/「项目未标记交付」）+ 写后回读行 + 失败区 + 「打开文件夹」「完成」 |
| **新增** `features/delivery/ProjectDeliverDialog.tsx`（276 行 / **260** 非空） | `createPortal` 弹层（`role="dialog"` + `aria-modal` + `aria-labelledby="project-deliver-title"` + `useModalFocus` + Esc / 遮罩仅 `!running` 可关）：`finalsDefaults` 读取态、范围两 radio（`data-delivery-scope="selected|all"`，selected=0 禁用 + 提示「客户还没有标记要的成片，将交付全部成片」+ 默认 all）、设置摘要 + hint、交付包说明、标记已交付勾选（默认开）+ hint、进度卡（`onDeliveryProgress`）、错误块（`bundleFailed(explainError(err))`，不关弹窗）、取消返回 `null` 回初始态、成功 `setResult` + `onDelivered()` |
| 测试（+37 用例） | `delivery/verify.test.ts` 6（jpeg/png/webp 通过 + 宽高、格式不符、copy 一致/不一致、空文件、缺失、坏内容）；`delivery/manifest.test.ts` 7（safeName / 本地日期补零 / formatSize / bundleDirName / manifestText 逐行含「未导出」段与 `—` 与 `原件` / 无失败省略 / 空客户 `—` / buildManifest 映射）；`delivery/bundle.test.ts` 9（selected 映射 + 未配对 null + 两清单 / all / 同名加序号 / selected 为 0 不建目录不改库 / 无成片与项目不存在 / markDelivered:false / 默认标记 + 同日 `-2` + 幂等 / 单张缺失进「未导出」段 / 全部失败清理目录）；`features/delivery/view.test.ts` 10；`finals.test.ts` 扩 5（files 字段齐全 `files.length === count` / copy width·height null / 重名后 `file` 为实际落盘名 / 普通失败无 verify stage / 同名跳过 files 空）→ `npm test` **84 文件 / 575 用例**（+4 / +37） |
| 截图 | `check-screenshots.mjs`（+80）：新增 **`17-delivery-bundle`**（16 场景后 Esc 关回传弹窗 → DB 将 2 张成片置 `flag = 1` → `[data-deliver-tab="projects"]` → 冬日街拍 → `[data-project-action="bundle"]` → 断言 `客户要的成片 · 2 张` / `全部成片 · 3 张` / `JPEG · 原尺寸` → 截图）；更新 `14-project-detail`（头部新增「打包交付」）；`manifest.json` 17 场景 |

**行数核对**：`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 全持平；`FinalsExportDialog` 470 → **440**（快照下调，`generatedAtCommit` 4c2c8fa）；`ProjectDetail` 343 → **315**；`finals.ts` 213 → 243；新文件最大 260（`ProjectDeliverDialog`），全部 ≤350。

---

## 验收证据（14 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 写后回读 | ✅ `verify.ts` 源码审阅（5 类 `reason` + 通过宽高，不抛错）；`finals.ts` 审阅（unlink + `stage:'verify'` + 「写后回读失败：」前缀，不计 count/bytes/renamed）；`finals.test.ts` 既有 12 用例**未改**全过（diff 仅底部 +5 用例）；`verify.test.ts` 6 用例 |
| 2 | 类型 / IPC | ✅ 类型就位（`types.ts` 1307 持平）；`delivery:bundle` + `delivery:progress`（`delivery/ipc.ts` 审阅）；`ipc.ts` 1599 / `preload` 366 持平（列前后） |
| 3 | delivery 主进程 | ✅ `verify` 64 / `manifest` 110 / `bundle` 135 / `ipc` 31 非空全部 ≤350；`bundleProject` 支持 `options.now`（bundle.test 用固定本地时间 + 注入 now）；根 `ipc.ts` 仅 import 行合并 + 注册行同行追加 |
| 4 | 范围口径 | ✅ `bundle.ts` 审阅（候选集 → scoped → scopeTotal = scoped.length）；`bundle.test.ts`：selected 只交付 flag=1（2 张 / `stats.retouched` 6 → `scopeTotal = 2`）、all 交付全部（3 张）、selected 0 抛「还没有客户要的成片」且不建目录不改库、无成片「项目里还没有成片」、项目不存在「项目不存在」 |
| 5 | 交付包目录 / 清单 | ✅ `manifest.test.ts` 逐行断言（`项目：` / `客户：` / `交付时间：` / `交付范围：客户要的成片（2 张）` / `导出设置：` / `成片（N 张 · 大小）` / `001  …  原片：…  …  W×H` / 未配对 `原片：—` / `原件` / `未导出（K 张）` + `- name：message` / `项目概览：入围 … · 已修 … · 已选 … · 成片 … · 待配对 …`）；`bundle.test.ts` 断言目录内 `成片/` + `交付清单.txt` + `交付清单.json`、`JSON.parse` 字段（`version:1 / app:'framepick' / scope / scopeTotal / mode / files[].original / totalBytes / stats`）、同名成片自动 `-2`、`naming=original` / `collision=rename` |
| 6 | 标记已交付 | ✅ `bundle.test.ts`：默认标记 → `delivered_at` 非空、`deliveredAt` 非空、`stats.delivered === stats.selected`；同日再打包 → `-2` 目录且 `delivered_at` 不变（幂等）；`markDelivered:false` → 不改、`deliveredAt === null` |
| 7 | 失败 / 取消 / 清理 | ✅ `bundle.test.ts`：单张成片文件缺失 → 其余成功、`failed` 含该张、清单「未导出」段列出；全部导出失败 → 抛错且本次新建交付目录被删、`delivered_at` 不变；`delivery/ipc.ts` 审阅：取消目录选择返回 `null`（不调 `bundleProject`、不建目录）；清单写 / `setDelivered` 抛错同 `rmSync(dir)` 后抛 |
| 8 | 单元测试 | ✅ 新增 **37 用例**（verify 6 / manifest 7 / bundle 9 / view 10 / finals +5，≥31）；`npm test` **84 文件 / 575 用例**全过（基线 80/538） |
| 9 | FinalsResultPanel / FinalsExportDialog | ✅ 审阅：结果分支整块替换为 `<FinalsResultPanel result={result} />`，其余未动（底部「打开文件夹」「完成」保留）；面板含成功卡旧文案 + `data-verify-line` + 文件明细 ≤8 行 + `另有 N 张见文件夹` + 失败区；`FinalsExportDialog` 470 → **440**（`--snapshot` 下调）；`App.tsx` 2431 **0 diff**；新 tsx 无裸中文字面量（脚本扫仅注释） |
| 10 | ProjectHeaderActions / ProjectDetail | ✅ 审阅：`ProjectHeaderActions.tsx`（69 非空）顺序 提示 → 回填成片 → 打包交付（`data-project-action="bundle"`，`retouched === 0` 禁用 + `title`「先回填成片」）→ 标记 / 取消已交付 → 编辑 → 删除；`ProjectDetail` 343 → **315**，`bundleOpen` 并入 `onModalOpenChange`（表达式 + 依赖）；`copy.ts` +2 key；`DeliverMode` / `useProjects` / `PickDelivery` 0 diff |
| 11 | ProjectDeliverDialog / BundleResultPanel | ✅ 审阅（`createPortal`、`role="dialog"` + `aria-modal` + `useModalFocus` + Esc / 遮罩运行中不可关、范围两 radio + selected=0 禁用 + 默认 all、设置摘要读取中态、勾选默认 true、进度卡、结果 `BundleResultPanel`、错误块、取消返回 null 回初始态）；`view.test.ts` 10 用例含 `settingsSummary` 4 变体 / `verifyLine` 通过 + 回读失败 / `finalsFileDims` / `bundleScopeLine`；新文件全部 ≤350 |
| 12 | 截图 17 场景 | ✅ `npm run check:screenshots` **17 场景通过**：`14-project-detail` 0 差异、`17-delivery-bundle` 0 差异、其余 15 场景 0 差异（`13-pick-export-pdf` 394 px / 0.0289% 属既有日期问题）；基线图人工复核：`17-delivery-bundle.png` 显示范围默认选中「客户要的成片 · 2 张」+「全部成片 · 3 张」、导出设置「JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS」、交付包说明、已勾选「打包完成后标记项目为已交付」、取消 / 选择位置并打包；`14-project-detail.png` 头部含「回填成片 / 打包交付 / 标记已交付 / 编辑 / 删除」；`manifest.json` 17 场景 |
| 13 | 守卫与回归 | ✅ `typecheck` ✓；`npm test` 84/575 ✓；`check:contrast` ✓；`check:ui-guards` ✓；`check:icon` ✓；`check:architecture` ✓（282 非测试文件、快照 29 未超、0 环 / 0 越界 / 0 禁用词）；`build` ✓；边界文件 0 diff（`db.ts` 777 / `pick*.ts` / `pickHtml.ts` / `pickbook/**` / `projects/{store,match,backfill,schema,ipc}.ts` / `repo.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `cull/**` / `App.tsx` / `DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` / `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`）；`package*.json` 无 diff；`CURRENT_SCHEMA = 12` |
| 14 | 走查与交付 | ✅ 端到端走查由 `bundle.test.ts` 9 用例在真实 SQLite + sharp 文件上覆盖（selected / all / 清单逐行 / 幂等 / `-2` / 单张缺失 / 全失败清理）；基线 `17-delivery-bundle.png` + `14-project-detail.png` 人工复核；系统目录选择框无法自动化——`delivery/ipc.ts` 取消返回 `null`、不写 `finalsDefaults` 经源码审阅（未实机点选）；commit `b959fc2`（含「批次 4-E」）；未建 tag / 未 push / 未归档（本文件由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **`types.ts` 压行置换**：为保持 1307 非空行，Trae 合并了 `FinalsExportResult` 等类型上的几条 JSDoc 字段注释（`renamed` / `skipped` 口径注释被移除，字段语义仍见本 change 归档 / `delivery` 域）；后续若要补文档可在 `delivery` 域维护，不必回涨快照。
- **`verifyWrittenFile` 的 copy 源缺失分支**：`stat(sourcePath)` 抛错时 `reason` 也返回「与源文件大小不一致」（不细分「源文件不存在」）；单测未覆盖该分支，属可接受近似。
- **`README` 交付说明**：Trae 的 commit body 较简短（未逐项列行数前后 / 走查记录），验收由 WorkBuddy 复核补齐（见上表）。
- **`bundleProject` 未单测的分支**：「一次最多交付 2000 张」「有照片已经不在图库里」需构造 2001 条 / 删行数据，未入单测（校验顺序在 `bundle.ts:41-50` 审阅确认）。
- **`13-pick-export-pdf` 仍带 0.0289% 文本差异**（既有日期文案问题，低于阈值）；`check:screenshots` 末尾清理仍被本机沙箱批量删除保护拦截（环境问题，`.smoke/` 已 gitignore）。
- **未做（按计划）**：**不生成 zip**（交付包 = 文件夹 + 两份清单，发微信需用户自行压缩；引压缩库留待后续批次评估）；**不做补修队列独立查看页**（4-D 留白继续顺延）；不做交付历史 / 交付记录表（`delivered_at` 保留幂等时间）；不改 `finals:export` 入参与保存框；`deliveredAt` 语义 = 打包结束后项目当前 `delivered_at`（原本已交付且 `markDelivered:false` 时仍非空 → UI 显示「项目已交付」）。

---

## 对后续批次的意义

- **批次 4 闭环完成**：spike ✅ → 4-C PDF 选片册 ✅ → 4-A 项目 ✅ → 4-B 成片回填 ✅ → 4-D 编号回传 ✅ → **4-E 交付增强 ✅**。主链路「挑片 → 项目 → 成片回填 / 配对 → 选片单 → 回传 → 打包交付」已打通。
- `items.flag = 1` 的成片成为交付包口径；`DeliveryManifest` 给后续「交付历史 / 售后统计 / 云端分享」留了结构化基础。
- 当前测试基线 **84 文件 / 575 用例**；截图 **17 场景**（`17-delivery-bundle` 最新）；`CURRENT_SCHEMA = 12`；快照 29 条（`FinalsExportDialog` 440）。
- 下一步：**批次 5**（更新通道 / 签名 / 度量 / MCP 收尾 / 可靠性）→ **批次 6**（i18n）。
