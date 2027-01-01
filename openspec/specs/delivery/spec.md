# 规格 · delivery（交付：导出校验「写后回读」与项目一键打包交付）

> 当前事实规格（2027-01-01 批次 4-E · `add-delivery-bundle` 归档时建立）。
> 核心不变式：**成功数 = 写后回读通过数**（回读失败的文件被移除并计入 `failed`，`stage: 'verify'`，`files.length === count` 恒成立）；**交付包 = 文件夹（`成片/` + `交付清单.txt` + `交付清单.json`）**，不生成 zip、不引依赖、不改 schema；**只有成功返回的结果才在磁盘上留下完整交付包**（失败 / 取消不留目录、不改 `delivered_at`）。

---

## ① 当前事实

### 写后回读（`src/main/delivery/verify.ts`，64 非空）

- `verifyWrittenFile(target, { mode: FinalsExportMode; sourcePath: string }): Promise<WrittenVerify>`，`WrittenVerify = { ok: boolean; bytes: number; width: number | null; height: number | null; reason: string | null }`；**不抛错**（异常收敛为 `ok:false + reason`）：
  1. `stat(target)` 抛错 → `{ ok:false, bytes:0, width:null, height:null, reason:'文件不存在' }`；
  2. `bytes <= 0` → `reason:'文件为空'`；
  3. `mode === 'copy'`：`stat(sourcePath).size === bytes` → ok（`width/height = null`）；否则 `reason:'与源文件大小不一致'`（源 `stat` 抛错同样落此分支）；
  4. render（`jpeg | png | webp`）：`sharp(target, { failOn:'none' }).metadata()`：抛错 → `'无法解码'`；`format` 与 mode 不一致 → `'格式不符'`；`width` / `height` 缺失或 ≤0 → `'尺寸无效'`；通过 → `{ ok:true, bytes, width, height, reason:null }`。

### 导出结果扩展（`src/main/finals.ts`，243 非空；`src/shared/types.ts`）

- `exportFinalsTo` 在 `writeAtomic` + `stat` 后调 `verifyWrittenFile(target, { mode, sourcePath: mode === 'copy' ? source.path : file })`：
  - 失败 → `unlink(target)` → `failed.push({ id, name, message: '写后回读失败：' + (reason ?? '未知原因'), stage:'verify' })` + `log.warn('finals', '写后回读失败，已移除')` → 不计 `count` / `bytes` / `renamed`、不 push `files`；
  - 通过 → `files.push({ id, name: source.name, file: basename(target), bytes, width, height })`，`count` / `bytes` / `renamed` 照旧；
- 返回 `FinalsExportResult = { dir, count, bytes, renamed, skipped, failed, files }`：恒 `files.length === count`，`files` 只含回读通过文件（导出顺序）；普通失败 `stage` 省略（缺省视为 `'export'`）；
- 既有行为不变：命名 `original` / `prefix`、`collision rename / skip`、`maxEdge`、`quality`、水印、`keepMetadata`、copy 逐字节一致、`.part` 原子写、`count === 0 && skipped === 0` 抛「所有照片都没能导出」；`exportFinals` 不变（`MAX_ITEMS = 2000`）。
- 类型（`shared/types.ts`，1307 非空持平）：`FinalsExportFile { id, name, file, bytes, width: number|null, height: number|null }`；`FinalsExportFailure.stage?: 'export' | 'verify'`；`FinalsExportResult.files: FinalsExportFile[]`。

### 交付范围口径（`src/main/delivery/bundle.ts`，135 非空）

- 候选集 = `projectPhotos({ projectId, chip: 'retouched' })`（本项目 `role='retouched'` 且 `items.trashed = 0`，顺序 `added_at ASC, item_id ASC`）；候选集为空 → 「项目里还没有成片」；
- `scope === 'selected'`：`scoped = 候选集.filter(p => p.flag === 1)`（**客户「要」的成片** = 4-D 回传 `keep` 写入 `items.flag = 1` 的成片）；`scoped` 为空 → 「还没有客户要的成片」；
- `scope === 'all'`：`scoped = 候选集`；
- **`scopeTotal = scoped.length`（范围内应交付张数）**：与对话框 `scopeLabel(scope, count)`、清单 `交付范围：…（N 张）` 一致；全部成片总数见 `stats.retouched`；
- `scoped.length > 2000` → 「一次最多交付 2000 张」；`getItemsByIds` 数量不一致 → 「有照片已经不在图库里，请刷新后再试」；项目不存在 → `getProject` 抛「项目不存在」；
- 导出源 `FinalsSource[] = scoped.map(p => ({ id, name, path, file: getItemFile(id) }))`。

### 交付包目录与清单（`src/main/delivery/manifest.ts` 110 非空 + `bundle.ts`）

- 目录：`<parentDir>/拾帧交付_<safeName(项目名)>_<YYYYMMDD>[-N]/`：
  - `safeName`：`[<>:"/\\|?*\u0000-\u001f]` → `_`，去首尾空白与结尾 `.`，截 60 字符，空 → `项目`；
  - 日期 = `now` 的本地 `YYYYMMDD`；同名目录存在 → `-2`、`-3`…（`uniqueDir`，不覆盖已有交付包）；
  - 目录内固定三项：`成片/`（`exportFinalsTo` 输出）、`交付清单.txt`、`交付清单.json`；
- 导出参数：取 `getFinalsDefaults()` 的 `mode / maxEdge / quality / watermark / watermarkStyle / keepMetadata`；**`naming = 'original'`、`prefix = ''`、`collision = 'rename'`** 固定；
- `DeliveryManifest`（`交付清单.json` = `JSON.stringify(manifest, null, 2)`，UTF-8）：`{ version: 1, app: 'framepick', project: { id, name, client }, exportedAt, scope, scopeTotal, mode, files: DeliveryFileEntry[], failed, totalBytes, stats }`；`files` 来自 `result.files`（导出顺序），`original` = 该成片 `derived_from` 对应原片 `items.name`（无配对 / 原片缺失为 `null`）；`stats` = 打包前 `project.stats` 快照；
- `交付清单.txt`（`manifestText(manifest)`，UTF-8，`\n` 行尾，结尾一个换行；`MODE_LABEL = { jpeg:'JPEG', png:'PNG', webp:'WebP', copy:'原件复制' }`；范围标签 `selected → 客户要的成片`、`all → 全部成片`；`formatSize`：≥1048576 → `(bytes/1048576).toFixed(1) + ' MB'`，否则 `max(1, round(bytes/1024)) + ' KB'`；`formatDateTime` = 本地 `YYYY-MM-DD HH:mm` 补零；`formatDate` = 本地 `YYYYMMDD`；尺寸列 `width && height ? 'W×H' : '原件'`）逐行：

```
拾帧 · 交付清单
项目：{project.name}
客户：{project.client || '—'}
交付时间：{formatDateTime(exportedAt)}
交付范围：{范围标签}（{scopeTotal} 张）
导出设置：{MODE_LABEL[mode]}

成片（{files.length} 张 · {formatSize(totalBytes)}）
001  {file}  原片：{original ?? '—'}  {formatSize(bytes)}  {W×H | 原件}
```
（`failed.length > 0` 时追加空行 +）
```
未导出（{failed.length} 张）
- {name}：{message}
```
（最后空行 +）
```
项目概览：入围 {originals} · 已修 {retouchedOriginals} · 已选 {selected} · 成片 {retouched} · 待配对 {pendingPairing}
```
序号为 1 起 3 位补零；两列之间两个空格。

### 打包流程（`bundleProject(input, parentDir, options?: { now?: number; onProgress?: (p: FinalsExportProgress) => void })`）

1. `getProject` + 范围解析与校验（见上）；
2. `dir = uniqueDir(parentDir, bundleDirName(project.name, now))`；`mkdirSync(join(dir, '成片'), { recursive: true })`；
3. `exportFinalsTo(exportInput, join(dir, '成片'), sources, onProgress)`；抛错（全部失败）→ `rmSync(dir, { recursive: true, force: true })` 后原样抛；
4. `originalNames`（`scoped.derivedFrom` → 原片 `items.name`）→ `buildManifest` → 写 `交付清单.json`、`交付清单.txt`；写入 / 随后 `setDelivered` 抛错 → `rmSync(dir)` 后抛；
5. `input.markDelivered !== false` → `setDelivered({ projectId, delivered: true })`（`delivered_at = 原值 ?? now`，幂等）；否则 `getProject(project.id)` 读当前值；
6. 返回 `DeliveryBundleResult = { dir, count, bytes, skipped, failed, files, scope, scopeTotal, mode, deliveredAt, stats }`：`deliveredAt` = **打包结束后项目当前 `delivered_at`**（原本已交付且 `markDelivered: false` 时保持原值非空；未交付且 `markDelivered: false` → `null`）；`stats` 为同次读取的 `ProjectStats`。

### IPC / preload（`src/main/delivery/ipc.ts` 31 非空）

- `delivery:bundle`（`registerDeliveryIpc()`，根 `ipc.ts` 1599 持平：import 行合并 + 注册行追加 `; registerDeliveryIpc()`）：白名单 `projectId: Number(input?.projectId) || 0`、`scope: input?.scope === 'all' ? 'all' : 'selected'`、`markDelivered: input?.markDelivered !== false`；`startDir = finalsDefaults.lastDir 存在则用之否则 app.getPath('pictures')`；`dialog.showOpenDialog({ title:'选择交付包保存位置', defaultPath: startDir, properties:['openDirectory','createDirectory'] })`，取消返回 `null`；进度事件 `delivery:progress`（payload `FinalsExportProgress`，`event.sender.isDestroyed()` 保护）；**不写 `finalsDefaults`**；
- `preload/index.ts`（366 持平）：`deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input)`；`onDeliveryProgress`（订阅 `delivery:progress`）。

### 渲染层（`src/renderer/src/features/delivery/`，每文件 ≤350 非空）

- `copy.ts`（60 非空）：`DELIVERY_COPY` 全量文案（结果面板 + 打包交付对话框 + 结果区）；
- `view.ts`（55 非空）：`retouchedSelectedCount`（`flag === 1` 计数）/ `defaultScope`（`selected > 0 ? 'selected' : 'all'`）/ `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary`（非 copy：`[mode, maxEdge===null?'原尺寸':'长边 N', (jpeg/webp)'质量 Q', watermark?'水印「W」':'无水印', keepMetadata?'保留拍摄信息':'去掉 EXIF/GPS']` 用 ` · ` 连接；copy：`原件复制 · 保留原文件`）/ `scopeLabel`（`客户要的成片 · N 张` / `全部成片 · M 张`）/ `bundleScopeLine`（`交付范围：${scopeLabel(scope, scopeTotal)}`）/ `verifyLine`（`failed` 中 `stage === 'verify'` 为 0 → `写后回读全部通过（N 张）`；否则 `写后回读未通过 K 张（已移除）`）/ `finalsFileDims`（`W×H` 或 `原件`）；`view.test.ts` **10 用例**；
- `FinalsResultPanel.tsx`（65 非空）：成功卡（`已导出 N 张 · 大小` / `没有导出新文件` + `重名已加序号` / `重名已跳过` + 目录）+ `data-verify-line` 回读行 + 文件明细（≤8 行 `file · size · dims` + `另有 N 张见文件夹`）+ 失败区（`N 张没能导出` + 前 5 条 `name · message`）；
- `BundleResultPanel.tsx`（60 非空）：`已交付 N 张 · 大小` + 目录 + 范围行 + `交付清单.txt / 交付清单.json 已写入交付文件夹` + `项目已交付` / `项目未标记交付`（按 `deliveredAt !== null`）+ 回读行 + 失败区（`N 张未能导出`）+ 「打开文件夹」「完成」；
- `ProjectDeliverDialog.tsx`（260 非空）：`createPortal` 弹层（`role="dialog"` + `aria-modal` + `aria-labelledby="project-deliver-title"` + `useModalFocus` + Esc / 遮罩仅 `!running` 可关）；`finalsDefaults` 读取态；范围两 radio（`data-delivery-scope="selected|all"`，selected=0 禁用 + 提示 + 默认 all）；设置摘要 + hint（「导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。」）；交付包说明；「打包完成后标记项目为已交付」默认勾选；进度卡（`delivery:progress`）；错误块（`打包失败：…`，不关弹窗）；取消目录选择（返回 `null`）回初始态；成功 `setResult` + `onDelivered()`；
- 入口：`features/projects/ProjectHeaderActions.tsx`（69 非空，原 `ProjectDetail` 头部动作块抽出 +「打包交付」ghost `Package` 按钮 `data-project-action="bundle"`，`stats.retouched === 0` 禁用 + `title`「先回填成片」；顺序 提示 → 回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除）；`ProjectDetail.tsx` 315 非空（`bundleOpen` 并入 `onModalOpenChange`；挂载 `ProjectDeliverDialog`）；`PROJECTS_COPY` + `bundleAction` / `bundleNeedsRetouched`；
- `components/FinalsExportDialog.tsx`（470 → **440** 非空，快照下调）：结果分支替换为 `<FinalsResultPanel result={result} />`；其余不变。

### 截图（17 场景）

- 新增 `17-delivery-bundle`（16 场景后 Esc 关回传弹窗 → DB 将 2 张成片置 `flag = 1` → 项目子页签 → 冬日街拍 → 点「打包交付」→ 初始态：默认选中「客户要的成片 · 2 张」/「全部成片 · 3 张」/ 设置摘要 `JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS` / 已勾选标记已交付）；更新 `14-project-detail`（头部新增「打包交付」按钮）；`manifest.json` 17 场景。

### 硬约束

1. 写后回读是强制步骤：`exportFinalsTo` 成功导出的每一张必须经 `verifyWrittenFile` 通过；`files.length === count` 恒成立；回读失败的文件必须 `unlink` 并进 `failed`（`stage:'verify'`，message 以「写后回读失败：」开头）；
2. 成功数 / 字节数 / 重命名数只统计回读通过的文件；跳过（collision skip）与失败不计入；`verifyWrittenFile` 不抛错；
3. 交付包固定为文件夹 + 两份清单（`交付清单.txt` / `交付清单.json`），**不生成 zip、不引新依赖**（`package*.json` 无 diff）；
4. `CURRENT_SCHEMA` 保持 12，不新增表 / 列 / 迁移；交付状态只写既有 `projects.delivered_at`（`setDelivered`）；
5. 不移动 / 复制 / 删除项目内照片文件；`rmSync` 只允许删除本次新建的交付目录；回读失败只 unlink 本次刚写出的目标文件；
6. `src/main/delivery/**`、`features/delivery/**`、`ProjectHeaderActions.tsx` 每文件 ≤350 非空行；`finals.ts` ≤350（现 243）；`FinalsExportDialog` 440（快照已下调，只减不增）；`ProjectDetail` ≤343（现 315）；
7. `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 非空行不增；
8. 主进程只返回结构化数据与「既有风格」报错（「项目不存在」「项目里还没有成片」「还没有客户要的成片」「一次最多交付 2000 张」「有照片已经不在图库里，请刷新后再试」）；文案 key 化在渲染层 `DELIVERY_COPY` / `PROJECTS_COPY`；新 tsx 无裸中文字面量；
9. 不改 `finals:export` / `finals:defaults` 既有入参与保存对话框行为；不写回 `finalsDefaults`；不新增设置项；不做交付历史 / 交付记录表；不做补修队列独立查看页。

---

## ② 判定 / 验收

- [x] 写后回读：`verify.ts`（64 非空）+ `finals.ts`（243 非空）落位；回读失败 unlink + `stage:'verify'` + message 前缀，不计 `count/bytes/renamed`；`files.length === count`；既有 `finals.test.ts` 12 用例未改全过 + 扩 5 用例（`files` 字段 / copy `width=null` / 重名落盘名 / 普通失败无 verify stage / 跳过时 `files` 空）（2027-01-01 批次 4-E）。
- [x] `delivery/verify.test.ts` 6 用例：jpeg 通过 + 宽高；png / webp 通过 + 格式不符；copy 一致（宽高 null）/ 不一致；空文件；缺失；坏内容（2027-01-01）。
- [x] `delivery/manifest.test.ts` 7 用例：safeName / 本地日期时间补零 / formatSize / bundleDirName / manifestText 逐行（含未配对 `—`、`原件`、未导出段、项目概览）/ 无失败省略 + 空客户 `—` + all 标签 / buildManifest 映射（2027-01-01）。
- [x] `delivery/bundle.test.ts` 9 用例：selected 2/6 + 映射 + 未配对 null + 两清单；all 3 张；同名加序号；selected 为 0 抛「还没有客户要的成片」不建目录不改库；无成片 / 项目不存在；`markDelivered:false` 不改 + `deliveredAt null`；默认标记 + 同日 `-2` + 幂等；单张缺失进「未导出」段；全部失败抛错并删目录（2027-01-01）。
- [x] `features/delivery/view.test.ts` 10 用例：`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary`（4 变体）/ `scopeLabel` / `bundleScopeLine` / `verifyLine`（通过 + 回读失败）/ `finalsFileDims`（2027-01-01）。
- [x] 类型 / IPC / 行数：`delivery:bundle` + `delivery:progress`；`types.ts` 1307 / `ipc.ts` 1599 / `preload` 366 持平；新文件全部 ≤350（verify 64 / manifest 110 / bundle 135 / ipc 31 / copy 60 / view 55 / FinalsResultPanel 65 / BundleResultPanel 60 / ProjectDeliverDialog 260 / ProjectHeaderActions 69）；`FinalsExportDialog` 470 → 440（`--snapshot` 下调）；`ProjectDetail` 343 → 315；`finals.ts` 213 → 243（2027-01-01）。
- [x] UI：`FinalsResultPanel` 抽出（`data-verify-line` + 文件明细 ≤8 行 + `另有 N 张见文件夹` + 失败区保留）；`ProjectDeliverDialog`（范围两选 / selected=0 禁用 + 默认 all / 设置摘要 / 交付包说明 / 标记已交付默认勾选 / 进度 / 结果 / 错误 / 取消返回 null 回初始态）；`BundleResultPanel`；`ProjectHeaderActions`（`data-project-action="bundle"`，无成片禁用 + title「先回填成片」）；新 tsx 无裸中文字面量；`App.tsx` / `DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` 0 diff（2027-01-01）。
- [x] 回归：`typecheck` / `test` **84 文件 / 575 用例** / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture`（282 非测试文件、快照 29）/ `build` 全绿；边界文件 0 diff；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`（2027-01-01）。
- [x] 截图 17 场景：新增 `17-delivery-bundle`（基线图人工复核：范围默认选中「客户要的成片 · 2 张」/「全部成片 · 3 张」/ 设置摘要 / 已勾选标记已交付 / 取消 / 选择位置并打包）+ 更新 `14-project-detail`（头部新增「打包交付」按钮）；复跑 **17 场景通过**（新基线 0 差异；`13-pick-export-pdf` 394 px / 0.0289% 属既有日期问题），`manifest.json` 17 场景（2027-01-01）。
- [ ] **未做 / 留白**：不生成 zip / 压缩包（发微信需用户自行压缩；引压缩库留待后续评估）；不做补修队列独立查看页（4-D 留白继续顺延）；不做交付历史 / 交付记录表；`bundleProject` 的「>2000 张」「照片已不在图库」两个校验分支未单测（源码审阅确认）；`13-pick-export-pdf` 日期确定性小修。
