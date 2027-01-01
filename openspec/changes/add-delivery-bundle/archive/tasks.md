# 施工单 · add-delivery-bundle（批次 4-E：交付增强——导出校验报告「写后回读」+ 项目一键打包交付「清单 + 文件」）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、`openspec/specs/projects/spec.md`（4-A/4-B 口径）、`openspec/specs/pick-reply/spec.md`（4-D `items.flag` 口径）、本 change `proposal.md`（§② 硬边界、§③ 口径）与 4 份 specs delta（新域 `delivery` / `projects` / `workspace-ux` / `platform-packaging`）。
> 基线：HEAD = **`c006853`**（4-D 归档后）；工作区干净。实际快照：`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery.tsx` 600 / `PickExportDialog.tsx` 394 / `FinalsExportDialog.tsx` 470 / `pick.ts` 527 / `store.ts` 343 / `ProjectDetail.tsx` 343；`finals.ts` 213 非空（非快照，≤350）；测试 **80 文件 / 538 用例**；截图 **16 场景**（01..16，含 `16-reply-preview`）；`CURRENT_SCHEMA = 12`。
> 原则：写后回读是**强制**步骤（成功数 = 回读通过数）；交付包 = 文件夹（`成片/` + `交付清单.txt` + `交付清单.json`），**不生成 zip、不引依赖**；不改 schema；快照文件非空行不增；新文件 ≤350；清理只删本次新建目录。
> 不做：新依赖 / zip、schema 变更、补修队列独立页、改 `finals:export` 既有入参语义、改 `db.ts` / `pick*.ts` / `pickbook/**` / `projects/{store,match,backfill,schema,ipc}.ts` / `App.tsx` / `DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx`。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记 + 现状核对**：确认 HEAD=`c006853`、工作区干净；记录快照非空行（见上）；通读 `src/main/finals.ts`（`exportFinalsTo` / `exportFinals` / `writeAtomic` / `renderImage`）、`src/main/finals.test.ts`、`src/main/ipc.ts` 的 `finals:export`（846–900 行附近）与 `registerSelfCull...` 合并注册行（362 行附近）、`src/preload/index.ts` 的 `finals*` 方法（144–145 / 347–350 行附近）、`src/shared/types.ts` 的 `Finals*` 类型（545–605 行附近）与 `Api`（965–968）、`src/main/projects/{store,ipc}.ts`（`projectPhotos` / `setDelivered` / `getProject`）、`src/main/repo.ts`（`getItemsByIds` / `getItemFile`）、`src/renderer/src/components/FinalsExportDialog.tsx`（150–182 结果块、448–489 底部按钮）、`src/renderer/src/features/projects/ProjectDetail.tsx`（182–231 动作区、105–108 弹层开关、318–357 弹层挂载）、`features/projects/copy.ts`、`scripts/check-screenshots.mjs`（16 场景 fixture 1129–1221 行附近）。不改代码；记录写入交付说明。

## ① 主进程：写后回读与导出结果

- [ ] **T2 · 新建 `src/main/delivery/verify.ts`（≤350）**：`verifyWrittenFile(target, { mode, sourcePath })` 按 proposal §3.1 实现（`stat` → 空文件 → copy 比大小 / render 用 `sharp(target, { failOn: 'none' }).metadata()` 验 `format` 与 `width/height`）；返回 `WrittenVerify { ok, bytes, width, height, reason: string | null }`；**不抛错**（异常收敛为 `ok:false + reason`）。完成条件：`verify.test.ts` 全过。
- [ ] **T3 · 改 `src/main/finals.ts`（213 → ≤260，≤350）**：`exportFinalsTo` 在 `writeAtomic` 成功并 `stat` 后调 `verifyWrittenFile(target, { mode, sourcePath: mode === 'copy' ? source.path : file })`：
  - 失败 → `unlink(target).catch(() => undefined)` → `failed.push({ id, name, message: '写后回读失败：' + (reason ?? '未知原因'), stage: 'verify' })`，不计 `count` / `bytes` / `renamed`、不 push `files`；循环照常 `done += 1` 并回报进度；
  - 通过 → `files.push({ id, name: source.name, file: basename(target), bytes: size, width: readback.width, height: readback.height })`，`count` / `bytes` / `renamed` 照旧累加；
  - 返回 `{ ...原字段, files }`；`count === 0 && skipped === 0` → 仍抛「所有照片都没能导出」；`exportFinals` 不变。
  完成条件：`finals.test.ts` 既有用例**不改**全过。
- [ ] **T4 · 改 `src/shared/types.ts`（1307 持平）**：按 proposal §3.2 加 `FinalsExportFile`、`FinalsExportFailure.stage?`、`FinalsExportResult.files`、`DeliveryScope / DeliveryInput / DeliveryFileEntry / DeliveryManifest / DeliveryBundleResult` 与 `Api.deliveryBundle / onDeliveryProgress`（`DeliveryInput` 等可合并短行；`types.ts` 非空行必须仍为 1307 —— 用压行等量置换，交付说明列前后）。

## ② 主进程：交付包

- [ ] **T5 · 新建 `src/main/delivery/manifest.ts`（≤350）**：`MODE_LABEL`、`safeName`（非法字符替换 / 去尾点空格 / 截 60 / 空 → `项目`）、`formatDate(ts)`（`YYYYMMDD` 本地）、`formatDateTime(ts)`（`YYYY-MM-DD HH:mm` 本地补零）、`formatSize(bytes)`（≥1MB → `x.x MB`，否则 `max(1, round(bytes/1024)) KB`）、`bundleDirName(projectName, now)`（`拾帧交付_<safeName>_<YYYYMMDD>`）、`manifestText(manifest)`（proposal §3.4 模板，逐行；含可选「未导出」段与「项目概览」行，结尾 `\n`）、`buildManifest(input)`（返回 `DeliveryManifest`）。全部纯函数，不依赖 Electron / DB。
- [ ] **T6 · 新建 `src/main/delivery/bundle.ts`（≤350）**：`bundleProject(input, parentDir, options?: { now?: number; onProgress?: (p: FinalsExportProgress) => void })` 按 proposal §3.3–3.5：
  - `getProject` → 校验（无成片「项目里还没有成片」/ selected 为 0「还没有客户要的成片」/ >2000「一次最多交付 2000 张」）→ `getItemsByIds` + `getItemFile` 组 `FinalsSource[]`；
  - `uniqueDir`（存在加 `-2`…）→ `mkdirSync(join(dir, '成片'), { recursive: true })`；
  - 导出参数取 `getFinalsDefaults()`（`naming:'original'`、`prefix:''`、`collision:'rename'`）；调 `exportFinalsTo(exportInput, join(dir, '成片'), sources, onProgress)`；抛错 → `rmSync(dir, { recursive: true, force: true })` 后原样抛；
  - 组 `originalNames`（`derived_from` → 原片 `items.name`，缺则 `null`）→ `buildManifest` → 写 `交付清单.json`（`JSON.stringify(manifest, null, 2)`）+ `交付清单.txt`；写失败同样 `rmSync(dir)` 后抛；
  - `markDelivered !== false` → `setDelivered({ projectId, delivered: true })`，否则 `getProject` 取当前值；`deliveredAt` = 打包结束后项目当前 `delivered_at`；`stats` = 该次读取的 `stats`；
  - 返回 `DeliveryBundleResult`（§3.2）。
- [ ] **T7 · 新建 `src/main/delivery/ipc.ts`（≤350）+ 改 `src/main/ipc.ts`（1599 持平）+ 改 `src/preload/index.ts`（366 持平）**：
  - `registerDeliveryIpc()`：`delivery:bundle`（白名单 `projectId / scope / markDelivered`；`dialog.showOpenDialog({ title:'选择交付包保存位置', defaultPath: lastDir 存在则用之否则 pictures, properties:['openDirectory','createDirectory'] })`，取消返回 `null`；进度 `event.sender.send('delivery:progress', p)`；不写 `finalsDefaults`）；
  - 根 `ipc.ts`：`import { registerDeliveryIpc } from './delivery/ipc'`（+1 行，删 / 合并 1 行注释或短行等量置换）；`registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc(); registerDeliveryIpc()`（同行追加，0 新行）；
  - `preload`：`deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input)` + `onDeliveryProgress`（`delivery:progress`，写法同 `onFinalsProgress`）；压行置换保持 366。

## ③ 渲染层

- [ ] **T8 · 新建 `features/delivery/copy.ts` + `features/delivery/view.ts`（各 ≤350）**：`DELIVERY_COPY` 全量文案（结果面板：`没有导出新文件` / `重名已加序号` / `重名已跳过` / `文件明细（N 张）` / `另有 N 张见文件夹` / `原件` / 对话框与结果区全部文案）；`view.ts` 按 proposal §3.7 实现 10 个纯函数（`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims`），文案取自 `DELIVERY_COPY`。
- [ ] **T9 · 新建 `features/delivery/FinalsResultPanel.tsx`（≤350）+ 改 `components/FinalsExportDialog.tsx`（470 → 只减，期望 ~438）**：
  - 结果面板按 proposal §3.7（成功卡保留旧文案 + 写后回读行 + 文件明细 ≤8 行 + `另有 N 张见文件夹` + 失败区保留 `N 张没能导出` + 前 5 条 `name · message`）；
  - `FinalsExportDialog` 结果分支整块替换为 `{result ? <FinalsResultPanel result={result} /> : (<>…原表单…</>)}`；其余（选项 / 进度 / 错误 / 底部「打开文件夹」「完成」）不动；import 1 行；
  - 完成条件：`npx tsc --noEmit` 过；`FinalsExportDialog.tsx` 非空行 ≤470（记录前后，运行 `node scripts/check-architecture.mjs --snapshot` 下调快照，确认其余快照不上升）。
- [ ] **T10 · 新建 `features/projects/ProjectHeaderActions.tsx`（≤350）+ 改 `ProjectDetail.tsx`（≤343）+ `features/projects/copy.ts`**：
  - `ProjectHeaderActions`（props 见 proposal §3.7）：原 `ml-auto` 动作块整体迁入，顺序：无原片提示 → 回填成片 → **打包交付**（ghost，`Package` 图标，`data-project-action="bundle"`，`stats.retouched === 0` 禁用 + `title` 为「先回填成片」）→ 标记 / 取消已交付 → 编辑 → 删除；
  - `copy.ts`：+ `bundleAction: '打包交付'`、`bundleNeedsRetouched: '先回填成片'`；
  - `ProjectDetail`：动作块换 `<ProjectHeaderActions … />`；新增 `bundleOpen` 状态、计入 `onModalOpenChange`（表达式与依赖数组）、挂载 `<ProjectDeliverDialog project={summary} retouched={retouchedPhotos ?? []} onClose={() => setBundleOpen(false)} onDelivered={() => void refreshDetail()} />`（可像 4-B 那样压行挂载）；非空行 **≤343**（只减不增；如超则进一步压缩/抽离，不得超 350）。
- [ ] **T11 · 新建 `features/delivery/BundleResultPanel.tsx` + `ProjectDeliverDialog.tsx`（各 ≤350）**：按 proposal §3.7 实现；对话框：`finalsDefaults` 读取态、`defaultScope` 初值、两 radio（`data-delivery-scope="selected|all"`，`selected === 0` 禁用 selected + 提示且默认 all）、设置摘要、交付包说明、标记已交付勾选（默认开）、`onDeliveryProgress` 订阅、提交（`window.api.deliveryBundle`，返回 `null` 回初始态、结果 → `setResult` + `onDelivered()`、错误 → `bundleFailed(explainError(err))`）、进度卡、结果区、底部按钮；Esc / 遮罩 `!running` 才关；`role="dialog"` + `aria-modal` + `useModalFocus` + `#project-deliver-title`。

## ④ 测试、截图与回归

- [ ] **T12 · 单测（新增 ≥31 用例；总文件 80 → 84）**：
  - `src/main/delivery/verify.test.ts`（新，≥5）：jpeg / png / webp 通过且宽高正确；copy 一致通过（`width/height = null`）与大小不一致失败；空文件失败；缺失文件失败；坏内容（非图片字节）失败；
  - `src/main/delivery/manifest.test.ts`（新，≥5）：`safeName`（非法字符 / 尾点 / 截断 / 空回退）；`bundleDirName`（本地日期 + `-2` 由 bundle 测）；`formatDateTime`（用本地 `new Date(2027, 0, 1, 20, 30).getTime()` 断言 `2027-01-01 20:30`）；`formatSize`；`manifestText` 逐行（含 `未导出` 段、`—`、`原件`）；`buildManifest` 字段；
  - `src/main/delivery/bundle.test.ts`（新，≥9）：scope selected（2 flag=1 / 1 非）；scope all；selected 为 0 抛「还没有客户要的成片」且不建目录；无成片抛「项目里还没有成片」；未配对成片 original `null` → 清单 `—`；`markDelivered` 默认 true 置 `delivered_at` 且 `stats.delivered === stats.selected`；`markDelivered:false` 不改；已交付项目再打包 `delivered_at` 不变（幂等）；同名目录 → `-2`；单张成片文件缺失 → `failed` 记录 + 其余成功 + 清单「未导出」段；全部失败 → 抛错且不留下交付目录；项目不存在抛「项目不存在」；
  - `src/renderer/src/features/delivery/view.test.ts`（新，≥8）：`view.ts` 全部函数（含 `settingsSummary` 4 变体：jpeg 带水印 / png 长边 / jpeg keepMetadata / copy；`verifyLine` 通过 / 回读失败；`scopeLabel` / `bundleScopeLine`；`defaultScope` / `canSubmitBundle`）；
  - `src/main/finals.test.ts` 扩 ≥4：`result.files` 字段（`id / name / file / bytes / width / height`）；copy 模式 `width/height = null`；`files.length === count`；失败项 `stage`（读不出来为 `undefined` 或 `'export'`，回读失败由 `verify.test` 覆盖）；既有用例不改。
  完成条件：`npm test` 全过、总数 ≥569（报实际）。
- [ ] **T13 · 截图 17 场景**：`scripts/check-screenshots.mjs`：
  - 在 16 场景截图后（回传弹窗仍开着）：`pressEscape` 关回传弹窗 → 用 `better-sqlite3` 直连 `library.db` 将 16 场景 fixture 的 `retouched[0]`、`retouched[1]` 置 `flag = 1`（`UPDATE items SET flag = 1 WHERE id IN (?, ?)`）→ 点 `[data-deliver-tab="projects"]` → 等项目列表出现「冬日街拍」→ 点项目行打开详情（等 `[data-project-detail]` 出现）→ 点 `[data-project-action="bundle"]` → 等 `#project-deliver-title` 且正文含 `客户要的成片 · 2 张`、`全部成片 · 3 张`、`打包完成后标记项目为已交付` → 鼠标移到顶部空白 + `settle` → `captured.set('17-delivery-bundle', …)`；
  - `SCENES` 追加 `17-delivery-bundle`（description / state 写明 fixture 与断言）；`manifest` 生成逻辑沿用；
  - 更新基线：`npm run build && npm run update:screenshots` → 预期变更仅 `14-project-detail.png`（新增「打包交付」按钮）与新增 `17-delivery-bundle.png`；其余 15 张 0 差异（`13-pick-export-pdf` 日期问题 <0.05% 允许）；复跑 `npm run check:screenshots` **17 场景通过**。
- [ ] **T14 · 全套回归 + 守卫 + 走查 + 交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（`--snapshot` 已下调 `FinalsExportDialog`，检查快照其余不变）/ `build` / `check:screenshots` 全过；核对边界 0 diff（proposal §②）；核对行数：`FinalsExportDialog`（前/后）、`ProjectDetail`（前/后）、`finals.ts`（前/后）、`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `db.ts` 777 / `store.ts` 343 / `pick.ts` 527、新文件全部 ≤350；`CURRENT_SCHEMA` 仍 12；`package*.json` 无 diff；按 proposal §④.14 真机走查并记录；交付说明：commit hash、文件清单、行数前后、测试数、截图归因、走查记录；一个 commit（「批次 4-E」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `db.ts` / `pick.ts` / `pickReply*.ts` / `pickHtml.ts` / `pickbook/**` / `projects/{store,match,backfill,schema,ipc}.ts` / `repo.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `cull/**` / `App.tsx`（0 diff）/ `PickDelivery.tsx`（0 diff）/ `DeliverMode.tsx`（0 diff）/ `useProjects.ts`（0 diff）/ `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`。
- 不改 `finals:export` / `finals:defaults` 入参与保存对话框行为；不写回 `finalsDefaults`；不新增设置项；不引新依赖（**不生成 zip**）；不改 schema（`CURRENT_SCHEMA = 12`）。
- 不移动 / 复制 / 删除项目内照片文件；`rmSync` 只允许删本次新建的交付目录；回读失败只 unlink 本次刚写出的目标文件。
- 快照文件非空行不增（`ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `db.ts` 777 / `pick.ts` 527 / `FinalsExportDialog` ≤470 且期望下调）；新文件 ≤350；`ProjectDetail.tsx` ≤343。
- 新 tsx 无裸中文字面量（文案全部 `DELIVERY_COPY` / `PROJECTS_COPY`）；弹层用 `components/ui` 或既有弹层范式（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）；纯灰阶；L1 动效；`prefers-reduced-motion`。
- 不在产品文案里承诺未验证能力；不建 `v*` tag、不 push、不归档。
