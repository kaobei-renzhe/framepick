# Change 提案 · add-delivery-bundle（批次 4-E：交付增强——导出校验报告「写后回读」+ 项目一键打包交付「清单 + 文件」）

> 状态：**待施工**。建立日期：2027-01-01。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4 第 5 条「交付增强：导出校验报告（成功 N / 跳过 M / 失败原因 / 写后回读）；项目级一键打包交付（清单 + 文件）」；《拾帧_产品路线图_v0.1.md》Phase 2「交付增强」；《拾帧_吸引力判断一页纸》⑤「客户「要」的成片进交付包；项目进度「已交付 12」」。
> 批次 4 顺序：spike ✅ → 4-C ✅ → 4-A ✅ → 4-B ✅ → 4-D ✅ → **4-E 本篇（批次 4 收尾）**。
> 基线：`feat/pc-local` @ 4-D 归档后 HEAD（`c006853`）；测试 80 文件 / 538 用例；截图 16 场景；`CURRENT_SCHEMA = 12`。
> 定位：① 导出成品（`finals:export`）每张写出后**写后回读**（重新 stat + 解码校验），结果给一份可核对的「导出校验报告」（成功 N / 跳过 M / 重命名 R / 失败原因 / 回读通过情况 / 文件明细）；② 项目详情一键「打包交付」：取**客户「要」的成片**（`role='retouched'` 且 `items.flag = 1`，4-D 回传落库口径）或全部成片，导出到 `<所选目录>/拾帧交付_<项目名>_<YYYYMMDD>/`（`成片/` + `交付清单.txt` + `交付清单.json`），并默认把项目标记为已交付。

---

## ① Why（为什么改）

- 现在 `finals:export` 的结果只有 `{ dir, count, bytes, renamed, skipped, failed }`：写出后只做 `stat` 取字节数，**没有回读验证**——文件写坏了（磁盘满、句柄异常、编码管线异常）也计进「成功」；也没有逐文件明细，用户没法核对「哪张成了、哪张跳过、哪张失败为什么」。任务单要求「导出校验报告：成功 N / 跳过 M / 失败原因 / 写后回读」。
- 4-A 建了项目、4-B 建了「原片 ↔ 成片」配对、4-D 建了「客户回传 → 同时写原片与成片旗标」——客户「要」的成片现在有权威口径（`items.flag = 1` 的成片），项目进度「已交付」也已有 `delivered_at` 落点，但**没有任何一键动作把它们连起来**：摄影师还得手选成片 → 导出成品 → 自己整理清单 → 手动压缩发微信 → 回到项目手动点「标记已交付」。
- 任务单与路线图都要求「项目级一键打包交付（清单 + 文件）」「从项目一键打包交付」。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/delivery/verify.ts`（≤350） | `verifyWrittenFile(target, { mode, sourcePath })` → `WrittenVerify { ok, bytes, width, height, reason: string \| null }`（§3.1）：`stat` + 空文件检查 + render 模式 `sharp(target, { failOn: 'none' }).metadata()`（format 与 mode 一致、宽高 > 0）+ copy 模式与源文件字节数一致 |
| `src/main/finals.ts`（213 → ≤260，非快照） | `exportFinalsTo`：每张 `writeAtomic` 后调 `verifyWrittenFile`（§3.1）；回读失败 → `unlink(target)` 并记入 `failed`（`stage: 'verify'`，`message` 以「写后回读失败：」开头），**不计入 `count` / `bytes`**；成功 → 追加 `files`（`FinalsExportFile`）；返回 `{ ...原字段, files }`。签名、命名 / 重名 / 缩放 / 水印 / EXIF / 复制的既有行为不变；`exportFinals` 不变 |
| `src/shared/types.ts`（快照 **1307** 持平） | `FinalsExportFile`；`FinalsExportFailure` + `stage?: 'export' \| 'verify'`；`FinalsExportResult` + `files: FinalsExportFile[]`；`DeliveryScope` / `DeliveryInput` / `DeliveryFileEntry` / `DeliveryManifest` / `DeliveryBundleResult`；`Api` + `deliveryBundle` / `onDeliveryProgress`（压行等量置换） |
| **新增** `src/main/delivery/manifest.ts`（≤350） | 纯函数：`MODE_LABEL`、`safeName`、`formatDate` / `formatDateTime`、`formatSize`、`bundleDirName(projectName, now)`、`manifestText(manifest)`（§3.4 模板）、`buildManifest(...)` |
| **新增** `src/main/delivery/bundle.ts`（≤350） | `bundleProject(input, parentDir, options?)`（§3.5）：校验项目 → 解析范围（§3.3）→ 取 `finalsDefaults` 组装 `FinalsExportInput`（naming 固定 `original` / collision 固定 `rename`）→ 建 `拾帧交付_<项目名>_<YYYYMMDD>[-N]/成片/` → `exportFinalsTo` → 生成 `DeliveryManifest` + 写 `交付清单.txt` / `交付清单.json` → `markDelivered !== false` 时 `setDelivered({ delivered: true })` → 返回 `DeliveryBundleResult`；任何整体失败都清理已建目录 |
| **新增** `src/main/delivery/ipc.ts`（≤350） | `registerDeliveryIpc()`：`delivery:bundle`（参数白名单；`dialog.showOpenDialog` 选保存位置，取消返回 `null`；进度经 `event.sender.send('delivery:progress', progress)`；不写 `finalsDefaults`） |
| `src/main/ipc.ts`（快照 **1599** 持平） | import `registerDeliveryIpc`（+1 行，等量置换）；注册行在既有 `registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc()` 末尾追加 `; registerDeliveryIpc()`（0 新行） |
| `src/preload/index.ts`（快照 **366** 持平） | `deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input)`；`onDeliveryProgress`（订阅 `delivery:progress`，复用 `FinalsExportProgress` 形状）；压行等量置换 |
| **新增** `src/renderer/src/features/delivery/copy.ts`（≤350） | `DELIVERY_COPY` 全量文案 key（结果面板 + 打包交付对话框；新 tsx 无裸中文字面量） |
| **新增** `src/renderer/src/features/delivery/view.ts`（≤350） | 纯函数（§3.7）：`retouchedSelectedCount` / `defaultScope` / `scopeCount` / `canSubmitBundle` / `modeLabel` / `settingsSummary` / `scopeLabel` / `bundleScopeLine` / `verifyLine` / `finalsFileDims` |
| **新增** `src/renderer/src/features/delivery/FinalsResultPanel.tsx`（≤350） | 从 `FinalsExportDialog` 抽出的结果区（成功卡 + 写后回读行 + 文件明细 + 失败原因区）；保留既有文案「已导出 N 张 · size」「重名已加序号」「重名已跳过」「N 张没能导出」 |
| `src/renderer/src/components/FinalsExportDialog.tsx`（快照 **470** → 只减，期望 ~438） | 结果分支替换为 `<FinalsResultPanel result={result} />`（import 1 行 + 1 行替换原 33 行结果块）；选项 / 进度 / 错误 / 底部按钮不变；`--snapshot` 下调 |
| **新增** `src/renderer/src/features/projects/ProjectHeaderActions.tsx`（≤350） | 从 `ProjectDetail` 抽出的头部动作区（提示 + 回填成片 + **打包交付** + 标记 / 取消已交付 + 编辑 + 删除）；「打包交付」按钮 `data-project-action="bundle"`，`stats.retouched === 0` 禁用 + 提示「先回填成片」 |
| `src/renderer/src/features/projects/ProjectDetail.tsx`（**343** → 只减，≤343） | 头部动作块换 `<ProjectHeaderActions … />`；新增 `bundleOpen` 状态并计入 `onModalOpenChange`；挂载 `<ProjectDeliverDialog project={summary} retouched={retouchedPhotos ?? []} onClose={…} onDelivered={() => void refreshDetail()} />`；其余不变 |
| `src/renderer/src/features/projects/copy.ts`（178 → ~180） | + `bundleAction: '打包交付'`、`bundleNeedsRetouched: '先回填成片'` |
| **新增** `src/renderer/src/features/delivery/BundleResultPanel.tsx`（≤350） | 打包结果区（已交付 N 张 · 大小、目录、范围行、清单说明、交付状态行、写后回读行、失败列表） |
| **新增** `src/renderer/src/features/delivery/ProjectDeliverDialog.tsx`（≤350） | 项目「打包交付」对话框（§3.7）：范围两选（`data-delivery-scope` 取 `selected` / `all`）+ 设置摘要只读 + 标记已交付勾选 + 进度 + 结果 + 错误；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc（运行中不可关） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | 新增 **`17-delivery-bundle`**（fixture：16 场景基础上将 2 张成片 `flag=1` → 关回传弹窗 → 交付「项目」子页签 → 打开「冬日街拍」→ 点「打包交付」→ 对话框初始态截图）；**更新 `14-project-detail`**（新增「打包交付」按钮）；其余 15 场景 0 差异；`manifest.json` 17 场景 |
| `tests/**` | `finals.test.ts` 扩 ≥4 用例；新 `delivery/verify.test.ts` ≥5、`delivery/manifest.test.ts` ≥5、`delivery/bundle.test.ts` ≥9、`features/delivery/view.test.ts` ≥8（合计新增 ≥31；总文件 80 → 84） |
| `scripts/architecture-baseline.json` | `FinalsExportDialog.tsx` 470 → 新值（`--snapshot` 仅下调）；其余快照不动 |

**明确不做（硬边界）**：

- **不生成 zip / 压缩包、不引新依赖**（`package*.json` 无 diff）：交付包 = 文件夹（`成片/` + 两份清单），要发微信由用户自行右键压缩；不新增任何压缩 / zip 库。
- **不做 schema 变更**：`CURRENT_SCHEMA` 保持 **12**，不新增表 / 列 / 迁移；交付状态只写既有 `projects.delivered_at`（`setDelivered`）。
- **不做「补修队列」独立查看页**（4-D 留白顺延）：补修队列口径仍以 4-D 预览 / 应用结果与项目「待修」chip 为准，交付清单不含补修队列段。
- 不改 `finals:export` / `finals:defaults` 既有通道的入参语义与保存对话框行为（仅返回值新增 `files` 与 `stage`）；不写回 `finalsDefaults`（打包交付不记忆目录）。
- 不改 `db.ts` / `pick.ts` / `pickReply*.ts` / `pickHtml.ts` / `pickbook/**` / `projects/{store,match,backfill,schema,ipc}.ts` / `repo.ts` / `importer.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `cull/**` / `App.tsx`（0 diff）/ `PickDelivery.tsx`（0 diff）/ `DeliverMode.tsx`（0 diff）/ `useProjects.ts`（0 diff）/ `Sidebar.tsx` / `Toolbar.tsx` / `Gallery.tsx` / `paletteItems.ts`。
- 不新增设置项；不动命令面板条目；不做交付历史 / 交付记录表；不联网；不移动 / 复制 / 删除项目内任何照片文件（交付包是导出副本）。
- 旧弹窗直写中文的部分（`FinalsExportDialog` 选项区 / `ProjectDialogs` 等）不做 copy 化；i18n 预留只覆盖本 change 新增 `features/delivery/*` 文案。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 写后回读（`src/main/delivery/verify.ts` + `finals.ts`）

`verifyWrittenFile(target: string, opts: { mode: FinalsExportMode; sourcePath: string }): Promise<WrittenVerify>`，其中 `WrittenVerify = { ok: boolean; bytes: number; width: number | null; height: number | null; reason: string | null }`：

1. `stat(target)`：不存在 / 抛错 → `{ ok: false, bytes: 0, width: null, height: null, reason: '文件不存在' }`；
2. `bytes <= 0` → `{ ok: false, bytes, width: null, height: null, reason: '文件为空' }`；
3. `mode === 'copy'`：`stat(sourcePath).size === bytes` → ok（`width/height = null`）；否则 `reason: '与源文件大小不一致'`；
4. render 模式（`jpeg | png | webp`）：`sharp(target, { failOn: 'none' }).metadata()`：
   - 抛错 → `reason: '无法解码'`；
   - `format` 与 mode 不一致（`jpeg / png / webp` 对应）→ `reason: '格式不符'`；
   - `width` / `height` 缺失或 ≤ 0 → `reason: '尺寸无效'`；
   - 通过 → `{ ok: true, bytes, width, height, reason: null }`（宽高为回读得到的实际像素）；
5. 本函数**不抛错**（所有异常收敛为 `{ ok: false, reason }`）。

`finals.ts` 的 `exportFinalsTo` 在 `writeAtomic` 成功并 `stat` 后：

- 调 `verifyWrittenFile(target, { mode, sourcePath: file })`（copy 模式 `sourcePath = source.path`）；
- 回读**失败**：`unlink(target).catch(() => undefined)` 移除该文件 → 记 `failed.push({ id, name, message: '写后回读失败：' + (reason ?? '未知原因'), stage: 'verify' })` → **不计入 `count` / `bytes` / `renamed`**，不追加 `files`（普通导出失败项 `stage` 省略或 `'export'`）；
- 回读**通过**：`bytes += size; count += 1; if (targetRenamed) renamed += 1; files.push({ id: source.id, name: source.name, file: basename(target), bytes: size, width: readback.width, height: readback.height })`；
- 返回值 `{ dir, count, bytes, renamed, skipped, failed, files }`；**恒有 `files.length === count`**、`files` 只含回读通过的文件；
- 「全部失败」判定保持：`count === 0 && skipped === 0` → 抛「所有照片都没能导出」，错误语义与原实现一致；
- 既有行为（命名 original / prefix、collision rename / skip、maxEdge、quality、水印、keepMetadata、copy 逐字节一致、`.part` 原子写）SHALL 不变。

### 3.2 类型（`src/shared/types.ts`，1307 持平）

```ts
export interface FinalsExportFile {
  id: number
  name: string            // 源文件名
  file: string            // 落盘文件名（basename，含重名序号）
  bytes: number
  width: number | null    // copy 模式为 null
  height: number | null
}
// FinalsExportFailure 追加（可选，缺省视为 'export'）
stage?: 'export' | 'verify'
// FinalsExportResult 追加
files: FinalsExportFile[]

export type DeliveryScope = 'selected' | 'all'
export interface DeliveryInput { projectId: number; scope: DeliveryScope; markDelivered?: boolean }
export interface DeliveryFileEntry {
  file: string
  original: string | null   // 对应原片文件名（derived_from → 原片 name）；待配对为 null
  bytes: number
  width: number | null
  height: number | null
}
export interface DeliveryManifest {
  version: 1
  app: 'framepick'
  project: { id: number; name: string; client: string }
  exportedAt: number
  scope: DeliveryScope
  scopeTotal: number            // 范围内应交付张数（selected = flag=1 成片数；all = 全部成片数）
  mode: FinalsExportMode
  files: DeliveryFileEntry[]
  failed: FinalsExportFailure[]
  totalBytes: number
  stats: ProjectStats
}
export interface DeliveryBundleResult {
  dir: string
  count: number
  bytes: number
  skipped: number
  failed: FinalsExportFailure[]
  files: DeliveryFileEntry[]
  scope: DeliveryScope
  scopeTotal: number            // 同上：范围内应交付张数（= count + 导出失败张数）
  mode: FinalsExportMode
  deliveredAt: number | null    // 打包结束后项目当前 delivered_at（见 §3.5）
  stats: ProjectStats           // 打包结束后的项目统计（标记已交付后 delivered = selected）
}
// Api：
deliveryBundle: (input: DeliveryInput) => Promise<DeliveryBundleResult | null>
onDeliveryProgress: (cb: (progress: FinalsExportProgress) => void) => () => void
```

### 3.3 交付范围口径（`bundle.ts`，以 DB 为准，不信任渲染层）

- 候选集 = `projectPhotos({ projectId, chip: 'retouched' })`（本项目 `role='retouched'` 且 `items.trashed = 0`，顺序 `added_at ASC, item_id ASC`）；
- `scope === 'selected'`：`scoped = 候选集.filter(p => p.flag === 1)`（**客户「要」的成片** = 4-D 回传 `keep` 写入 `items.flag = 1` 的成片）；
- `scope === 'all'`：`scoped = 候选集`；
- **`scopeTotal = scoped.length`（范围内应交付张数）** —— 与对话框 `scopeLabel(scope, count)` 的计数、清单 `交付范围：…（N 张）` 一致；全部成片总数见 `stats.retouched`；
- 校验（按顺序）：项目不存在 → `getProject` 抛「项目不存在」；`候选集.length === 0` → 抛「项目里还没有成片」；`scope === 'selected' && scoped.length === 0` → 抛「还没有客户要的成片」；`scoped.length > 2000` → 抛「一次最多交付 2000 张」；
- 取照片：`getItemsByIds(scoped.map(p => p.id))` 数量不一致 → 抛「有照片已经不在图库里，请刷新后再试」；`sources = items.map(item => ({ id: item.id, name: item.name, path: item.path, file: getItemFile(item.id) }))`（`FinalsSource`，`finals.ts` 既有导出接口）。

### 3.4 交付包目录与清单（`manifest.ts` + `bundle.ts`）

**目录**：`<parentDir>/拾帧交付_<safeName(项目名)>_<YYYYMMDD>[-N]/`：

- `safeName`：Windows 非法字符 `[<>:"/\\|?*\u0000-\u001f]` → `_`，去首尾空白与结尾 `.`，截断 60 字符，空则 `项目`；
- 日期 `YYYYMMDD` 取 `now` 的本地时间；同名目录已存在 → 追加 `-2`、`-3`…（`uniqueDir`，不覆盖已有交付包）；
- 目录内固定三项：`成片/`（`exportFinalsTo(exportInput, join(dir, '成片'), sources, onProgress)` 的输出）、`交付清单.txt`、`交付清单.json`。

**导出参数**：从 `getFinalsDefaults()` 组装 `FinalsExportInput`：
`mode = defaults.mode`、`maxEdge = defaults.maxEdge`、`quality = defaults.quality`、`watermark = defaults.watermark`、`watermarkStyle = defaults.watermarkStyle`、`keepMetadata = defaults.keepMetadata`；**`naming` 固定 `'original'`、`prefix` 固定 `''`、`collision` 固定 `'rename'`**；`itemIds = scoped.map(p => p.id)`。

**`DeliveryManifest`（`交付清单.json`，`JSON.stringify(manifest, null, 2)`，UTF-8）**：字段见 §3.2；`files` 来自 `result.files`（保持导出顺序）；每个 `file` 的 `original` = `scoped` 中该 `id` 的 `derivedFrom` → 对应原片 `items.name`（原片不在 `items` 时 `null`）；`failed` = `result.failed`；`totalBytes = result.bytes`；`stats` = 打包前 `project.stats`（快照）。

**`交付清单.txt`（`manifestText(manifest)`，UTF-8，行尾 `\n`，结尾带一个换行）模板**（逐行为准；`formatDateTime` = 本地 `YYYY-MM-DD HH:mm` 补零；`formatSize`：`bytes >= 1048576` → `(bytes/1048576).toFixed(1) + ' MB'`，否则 `Math.max(1, Math.round(bytes/1024)) + ' KB'`；`MODE_LABEL = { jpeg: 'JPEG', png: 'PNG', webp: 'WebP', copy: '原件复制' }`；范围标签 `selected → '客户要的成片'`、`all → '全部成片'`；尺寸列 `width && height ? 'W×H' : '原件'`）：

```
拾帧 · 交付清单
项目：{project.name}
客户：{project.client || '—'}
交付时间：{formatDateTime(exportedAt)}
交付范围：{范围标签}（{scopeTotal} 张）
导出设置：{MODE_LABEL[mode]}

成片（{files.length} 张 · {formatSize(totalBytes)}）
001  {file}  原片：{original ?? '—'}  {formatSize(bytes)}  {W×H | 原件}
002  ...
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
序号为 1 起的 3 位补零（`001`、`002`…）；两列之间两个空格，字段之间按模板空格分隔。

### 3.5 打包流程（`bundleProject(input, parentDir, options?)`）

签名：`bundleProject(input: DeliveryInput, parentDir: string, options?: { now?: number; onProgress?: (p: FinalsExportProgress) => void }): Promise<DeliveryBundleResult>`（`now` 缺省 `Date.now()`，测试注入）。

1. `project = getProject(input.projectId)`；范围解析与校验（§3.3）；
2. `dir = uniqueDir(parentDir, bundleDirName(project.name, now))`；`mkdirSync(join(dir, '成片'), { recursive: true })`；
3. `result = await exportFinalsTo(exportInput, join(dir, '成片'), sources, onProgress)`；**抛错**（全部失败）→ `rmSync(dir, { recursive: true, force: true })` 后原样向上抛；
4. `manifest = buildManifest({ project, result, scope, scopeTotal, mode: exportInput.mode, exportedAt: now, originalNames })`；写 `交付清单.json`、`交付清单.txt`；写清单抛错 → 同样 `rmSync(dir)` 后向上抛；
5. 标记已交付：`input.markDelivered !== false` → `const updated = setDelivered({ projectId, delivered: true })`（`delivered_at = 原值 ?? now`，幂等）；否则读 `getProject(project.id)` 取当前值；`deliveredAt = updated.deliveredAt`、`stats = updated.stats`；
   - 说明：`deliveredAt` 语义 = **打包结束后项目当前的 `delivered_at`**（原本已交付且 `markDelivered: false` 时保持原值非空；未交付且 `markDelivered: false` 时为 `null`）；
6. 返回 `DeliveryBundleResult`（§3.2）：`{ dir, count: result.count, bytes: result.bytes, skipped: result.skipped, failed: result.failed, files: manifest.files, scope, scopeTotal, mode: exportInput.mode, deliveredAt, stats }`；
7. **完整性保证**：只有成功返回的结果才在磁盘上留下完整交付包（`成片/` + 两份清单）；失败路径不留目录、不改 `delivered_at`、不写任何库表。

**IPC（`delivery/ipc.ts`）**：`ipcMain.handle('delivery:bundle', async (event, input: DeliveryInput) => …)`：

- 白名单：`projectId: Number(input?.projectId) || 0`、`scope: input?.scope === 'all' ? 'all' : 'selected'`、`markDelivered: input?.markDelivered !== false`；
- `startDir = defaults.lastDir && existsSync(defaults.lastDir) ? defaults.lastDir : app.getPath('pictures')`；
- `dialog.showOpenDialog({ title: '选择交付包保存位置', defaultPath: startDir, properties: ['openDirectory', 'createDirectory'] })` → 取消返回 `null`；
- `bundleProject(request, dir, { onProgress: (p) => { if (!event.sender.isDestroyed()) event.sender.send('delivery:progress', p) } })`；不调用 `saveFinalsDefaults`。

### 3.6 IPC / preload（行数持平）

- `src/main/ipc.ts` **1599 持平**：+1 行 `import { registerDeliveryIpc } from './delivery/ipc'`；注册集中在既有合并行 → `registerSelfHealIpc(); registerCullIpc(); registerProjectsIpc(); registerDeliveryIpc()`（0 新行）；等量删 / 合并 1 行注释或短行置换。
- `src/preload/index.ts` **366 持平**：`deliveryBundle`（1 行）+ `onDeliveryProgress`（同 `onFinalsProgress` 写法，可 1–2 行）；压行置换。
- 事件：`delivery:progress`（payload `FinalsExportProgress`）。

### 3.7 界面（渲染层）

**`features/delivery/view.ts` 纯函数（签名与语义）**：

- `retouchedSelectedCount(retouched: ProjectPhoto[]): number` —— `retouched.filter(p => p.flag === 1).length`；
- `defaultScope(selected: number): DeliveryScope` —— `selected > 0 ? 'selected' : 'all'`；
- `scopeCount(scope, selected, all): number`；
- `canSubmitBundle(scope, selected, all): boolean` —— `scopeCount(...) > 0`；
- `modeLabel(mode): string` —— `JPEG / PNG / WebP / 原件复制`；
- `settingsSummary(d: FinalsDefaults): string` —— 片段用 ` · ` 连接：
  - 非 copy：`[modeLabel, d.maxEdge === null ? '原尺寸' : '长边 ' + d.maxEdge, （jpeg/webp 才有）'质量 ' + d.quality, d.watermark.trim() ? '水印「' + d.watermark.trim() + '」' : '无水印', d.keepMetadata ? '保留拍摄信息' : '去掉 EXIF/GPS']`
    例：`JPEG · 原尺寸 · 质量 90 · 无水印 · 去掉 EXIF/GPS`；`PNG · 长边 2048 · 无水印 · 保留拍摄信息`；
  - copy：`原件复制 · 保留原文件`；
- `scopeLabel(scope, count): string` —— `客户要的成片 · ${count} 张` / `全部成片 · ${count} 张`；
- `bundleScopeLine(result): string` —— `交付范围：${scopeLabel(result.scope, result.scopeTotal)}`；
- `verifyLine(result: { count: number; failed: FinalsExportFailure[] }): string` —— `verifyFailed = failed.filter(f => f.stage === 'verify').length`；`0` → `写后回读全部通过（${count} 张）`；否则 → `写后回读未通过 ${verifyFailed} 张（已移除）`；
- `finalsFileDims(file: { width: number | null; height: number | null }): string` —— 都有 → `${width}×${height}`；否则 `原件`。

**`FinalsResultPanel.tsx`**（`{ result: FinalsExportResult }`，替换 `FinalsExportDialog` 原结果块）：

- 成功卡（保留原布局与文案）：`result.count > 0 ? '已导出 N 张 · {formatBytes(bytes)}' : '没有导出新文件'` + renamed / skipped 追加（`· N 张重名已加序号` / `· N 张重名已跳过`）+ 目录路径；
- 写后回读行：`verifyLine(result)`（`data-verify-line`）；
- 文件明细（`result.files`）：标题 `文件明细（N 张）`；每行 `file · formatBytes(bytes) · finalsFileDims(file)`；最多 8 行，超出追加 `另有 N 张见文件夹`；
- 失败区（`result.failed.length > 0`，保留原布局）：`N 张没能导出` + 前 5 条 `{name} · {message}`；
- 文案全部来自 `DELIVERY_COPY`；纯灰阶，复用既有 `--success / --warn` 语义变量。

**`ProjectHeaderActions.tsx`**（`features/projects/`，props：`{ summary: ProjectSummary; updatingDelivery: boolean; onBackfill: () => void; onBundle: () => void; onToggleDelivered: () => void; onEdit: () => void; onDelete: () => void }`）：

- 原 `ProjectDetail` 头部 `ml-auto` 动作块整体迁移，顺序：无原片提示 → 「回填成片」（primary）→ **「打包交付」**（ghost，`Package` 图标，`data-project-action="bundle"`；`summary.stats.retouched === 0` 时禁用且 `title` 为「先回填成片」）→ 「标记已交付 / 取消已交付」→ 「编辑」→ 「删除」；
- 文案来自 `PROJECTS_COPY`（+ `bundleAction` / `bundleNeedsRetouched`）。

**`ProjectDeliverDialog.tsx`**（props：`{ project: ProjectSummary; retouched: ProjectPhoto[]; onClose: () => void; onDelivered: () => void }`）：

- 初始：`window.api.finalsDefaults()` 取设置摘要（读取中显示 `正在读取导出设置…`）；`scope` 初值 = `defaultScope(retouchedSelectedCount(retouched))`；`markDelivered` 默认 `true`；`useEffect(() => window.api.onDeliveryProgress(setProgress), [])`；
- 弹层：`role="dialog"` + `aria-modal="true"` + `aria-labelledby="project-deliver-title"` + `useModalFocus` + Esc（`!running` 才关）+ 点遮罩关闭（`!running`）；标题「打包交付」+ 项目名（+ 客户）；
- 初始区：
  - 一句说明：把成片导出到交付文件夹并附清单（`DELIVERY_COPY.intro`）；
  - **交付范围**（`role="group"` `aria-label="交付范围"`）：两个 `input type="radio" name="delivery-scope"`：`data-delivery-scope="selected"` 文案 `scopeLabel('selected', selected)`、`data-delivery-scope="all"` 文案 `scopeLabel('all', all)`；`selected === 0` 时 selected 禁用 + 提示「客户还没有标记要的成片，将交付全部成片」；否则提示「客户回传里标记「要」的成片」/「项目里的全部成片」；
  - **导出设置**：`settingsSummary(defaults)` + 提示「导出格式与水印沿用上次「导出成品」的设置；成片保留原文件名，同名自动加序号。」；
  - 交付包说明：`交付包会写入所选位置下的新建文件夹：成片/ + 交付清单.txt + 交付清单.json`；
  - 勾选「打包完成后标记项目为已交付」（默认勾选）+ 提示「项目进度里的「已交付」会更新」；
  - 底部：取消 / 「选择位置并打包」（disabled：`running || !defaults || !canSubmitBundle(scope, selected, all)`；运行中显示「正在打包…」）；
- 运行区：进度卡（Loader2 spin + 「正在打包」 + `{done}/{total}` + `Progress`（`label="交付打包进度"`）+ 当前文件名；无进度时「正在准备…」）；
- 结果区：`<BundleResultPanel result={result} />`；
- 错误区：`bundleFailed(explainError(err))` 红块，不关弹窗可重试；提交返回 `null`（取消目录选择）→ 回到初始态（不清表单）；
- 成功回调：拿到 `result` → `setResult(result)` 并调 `onDelivered()`（`ProjectDetail` 刷新项目 → 进度 / 已交付徽标更新）。

**`BundleResultPanel.tsx`**（`{ result: DeliveryBundleResult }`）：

- 成功卡：`已交付 ${count} 张 · ${formatBytes(bytes)}` + 目录路径；`bundleScopeLine(result)`；`交付清单.txt / 交付清单.json 已写入交付文件夹`；`result.deliveredAt !== null ? '项目已交付' : '项目未标记交付'`；`verifyLine(result)`；
- 失败区（`failed.length > 0`）：`N 张未能导出` + 前 5 条 `{name} · {message}`；
- 按钮：「打开文件夹」（`window.api.showInFolder(result.dir)`）+「完成」（`onClose`）。

**`ProjectDetail.tsx`**：头部动作块替换为 `<ProjectHeaderActions summary={summary} updatingDelivery={updatingDelivery} onBackfill={() => setBackfillOpen(true)} onBundle={() => setBundleOpen(true)} onToggleDelivered={() => void toggleDelivered()} onEdit={() => setEditOpen(true)} onDelete={() => setDeleteOpen(true)} />`；`bundleOpen` 计入 `onModalOpenChange` 表达式与依赖；`retouchedPhotos` 沿用既有 state；非空行 **≤343（只减不增）**。

### 3.8 截图（16 → 17 场景）

- 新增 **`17-delivery-bundle`**：在 16 场景完成后（关闭回传弹窗 `Esc`）→ `UPDATE items SET flag = 1` 将 16 场景 fixture 的 2 张成片（`retouched[0]`、`retouched[1]`）置 `flag = 1` → 点 `[data-deliver-tab="projects"]` → 打开项目「冬日街拍」→ 等 `[data-project-detail]` 出现 → 点 `[data-project-action="bundle"]` → 等对话框（`#project-deliver-title`）且正文含 `客户要的成片 · 2 张`、`全部成片 · 3 张`、设置摘要 `JPEG` 或缺省摘要行、`打包完成后标记项目为已交付` → 鼠标移出内容区并 `settle` → 截图。期望：范围默认选中「客户要的成片 · 2 张」、勾选已交付、取消 / 选择位置并打包按钮可见；
- 更新 **`14-project-detail`**（头部新增「打包交付」按钮）；其余 15 场景 0 差异（`13-pick-export-pdf` 仍为既有日期问题 <0.05% 阈值）；
- `manifest.json` 更新为 17 场景（`17-delivery-bundle` 的 description / state 写明 fixture 与初始态断言）。

---

## ④ Acceptance Criteria（验收标准 · 14 条）

1. **写后回读**：`src/main/delivery/verify.ts` 落位（规则 §3.1，5 类失败 `reason` 与成功宽高）；`finals.ts` 每张写出后回读：失败 → unlink + `failed`（`stage: 'verify'`，message 以「写后回读失败：」开头）且不计 `count` / `bytes` / `renamed`；成功 → `files` 追加（`files.length === count`）；`exportFinalsTo` 签名与既有行为（命名 / 重名 / 缩放 / 水印 / EXIF / copy / 全失败抛错）不变；**既有 `finals.test.ts` 用例不改且全过**。
2. **类型 / IPC**：§3.2 全部类型与 `Api.deliveryBundle / onDeliveryProgress` 就位；`delivery:bundle` + `delivery:progress` 通道；`ipc.ts` **1599**、`preload` **366**、`types.ts` **1307** 持平（列前后非空行）。
3. **delivery 主进程**：`verify.ts` / `manifest.ts` / `bundle.ts` / `ipc.ts` 全部 ≤350 非空；`bundleProject` 可脱离 Electron 单测（`options.now` 注入）；`ipc.ts`（根）只加 1 行 import + 同行追加注册。
4. **范围口径**：selected = 本项目 `role='retouched'` 未 trashed 且 `flag === 1`；all = 全部成片（未 trashed）；`scopeTotal` = 全部成片数；selected 为 0 抛「还没有客户要的成片」；无成片抛「项目里还没有成片」；>2000 抛「一次最多交付 2000 张」；项目不存在抛「项目不存在」（`bundle.test.ts` 断言）。
5. **交付包目录 / 清单**：`<parentDir>/拾帧交付_<safeName(项目名)>_<YYYYMMDD>/`，同名自动 `-2`；内含 `成片/`（`exportFinalsTo` 命名：原名 + 同名 `-2`）、`交付清单.txt`（§3.4 模板逐行，含 `项目：` / `客户：` / `交付时间：` / `交付范围：` / `导出设置：` / `成片（N 张 · 大小）` / `001  …` / `未导出（K 张）` / `- 名：因` / `项目概览：入围 a · 已修 b · 已选 c · 成片 d · 待配对 e`）、`交付清单.json`（= `DeliveryManifest`，`JSON.parse` 字段齐全）；待配对成片 `original = null` → 文本 `—`；导出参数取自 `finalsDefaults`（`naming='original'`、`collision='rename'`、`prefix=''`）（`bundle.test.ts` / `manifest.test.ts` 断言）。
6. **标记已交付**：`markDelivered !== false` → 成功后 `projects.delivered_at = 原值 ?? now`（幂等：已交付项目再打包不改原时间）、`result.deliveredAt` 非空、`result.stats.delivered === result.stats.selected`；`markDelivered === false` → `delivered_at` 不变、`result.deliveredAt` = 项目当前值（未交付为 `null`）；`markDelivered` 缺省视为 `true`（`bundle.test.ts` 断言）。
7. **失败 / 取消 / 清理**：`ipc.ts` 取消目录选择返回 `null`（不建目录、不改库）；`exportFinalsTo` 抛错（全部失败）→ 已建交付目录被删除且原样抛错；清单写入失败 → 同清理；单张失败 → 其余成功、`failed` 进结果与清单「未导出」段；**只有成功返回才留下完整交付包**（`bundle.test.ts` 断言）。
8. **单元测试**：新增 ≥31 用例 —— `delivery/verify.test.ts` ≥5（jpeg/png/webp 通过 + 宽高、copy 一致 / 不一致、空文件、缺失、坏内容）；`delivery/manifest.test.ts` ≥5（`safeName` / `bundleDirName` 含日期与 `-2`、`formatDateTime` / `formatSize`、`manifestText` 逐行含失败段与 `—`、`buildManifest` 字段）；`delivery/bundle.test.ts` ≥9（§④.4–7 各条）；`features/delivery/view.test.ts` ≥8（`view.ts` 全部函数）；`finals.test.ts` 扩 ≥4（`files` 字段 / copy `width=null` / `stage` / `files.length === count`）。`npm test` 全过、总数只增（基线 80 文件 / 538 用例 → 期望 84 文件 / ≥569 用例，报实际）。
9. **FinalsResultPanel / FinalsExportDialog**：结果区抽出为 `features/delivery/FinalsResultPanel.tsx`；保留「已导出 N 张 · size」「重名已加序号」「重名已跳过」「N 张没能导出」「打开文件夹」「完成」；新增写后回读行（`verifyLine`）、文件明细（≤8 行 + `另有 N 张见文件夹`，`file · size · W×H/原件`）、失败原因区；`FinalsExportDialog.tsx` 非空行 470 → 只减（期望 ~438），`--snapshot` 下调；`App.tsx` 2431 **0 diff**；新 tsx 无裸中文字面量。
10. **ProjectHeaderActions / ProjectDetail**：头部动作块抽至 `features/projects/ProjectHeaderActions.tsx`（新 ≤350）；「打包交付」按钮 `data-project-action="bundle"`，`stats.retouched === 0` 禁用且 `title` 为「先回填成片」；按钮顺序：回填成片 → 打包交付 → 标记 / 取消已交付 → 编辑 → 删除；`ProjectDetail.tsx` **≤343** 非空；`bundleOpen` 并入 `onModalOpenChange`；`PROJECTS_COPY` + `bundleAction` / `bundleNeedsRetouched`；`DeliverMode.tsx` / `useProjects.ts` / `PickDelivery.tsx` **0 diff**。
11. **ProjectDeliverDialog / BundleResultPanel**：范围两选（`data-delivery-scope="selected|all"`；`selected=0` 禁用 selected 且默认 all + 提示）；设置摘要只读（`settingsSummary`，读取中态）；标记已交付勾选默认开；进度条 + 当前文件名；结果区（已交付 N 张 · 大小、目录、范围行、清单说明、交付状态行、写后回读行、失败列表）；错误提示不关弹窗；取消目录选择回初始态；Esc / 遮罩在运行中不可关；`role="dialog"` + `aria-modal` + `useModalFocus`；所有新文件 ≤350；新 tsx 无裸中文字面量；纯灰阶、L1 动效、`prefers-reduced-motion`。
12. **截图 17 场景**：新增 `17-delivery-bundle`（§3.8）；更新 `14-project-detail`；其余 15 场景 0 差异；`update:screenshots` 后复跑 **17 场景通过**，`manifest.json` 17 场景；基线 `14-project-detail.png`、`17-delivery-bundle.png` 人工复核。
13. **守卫与回归**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots` 全绿；快照：`FinalsExportDialog` 下调，`db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 / `ProjectDetail` ≤343 不变；边界文件 0 diff（`db.ts`、`pick*.ts`、`pickHtml.ts`、`pickbook/**`、`projects/{store,match,backfill,schema,ipc}.ts`、`repo.ts`、`importer.ts`、`xmp.ts`、`settings.ts`、`sync.ts`、`cull/**`、`App.tsx`、`PickDelivery.tsx`、`DeliverMode.tsx`、`useProjects.ts`、`Sidebar.tsx`、`Toolbar.tsx`、`Gallery.tsx`、`paletteItems.ts`）；`package*.json` 无 diff；`CURRENT_SCHEMA` 仍为 12。
14. **走查与交付**：真机走查 —— ① 图库选 2–3 张「导出成品」到临时目录：结果面板显示 成功 N / 跳过 M（同名跳过时）/ 重命名 R / 失败原因 / 写后回读行 / 文件明细，打开文件夹核对文件数与字节、再跑一次「同名跳过」验证 skipped 显示；② 项目「冬日街拍」（2 张成片 flag=1）→「打包交付」→ 默认「客户要的成片 · 2 张」→ 选位置 → 结果（已交付 2 张、目录、清单说明、项目已交付、写后回读）→ 打开文件夹核对 `成片/` 2 张 + `交付清单.txt`（逐行核对）+ `交付清单.json` → 返回项目进度「已交付」= 已选、徽标「已交付」；③ 再打包选「全部成片」→ 新目录 `-2` 且 `成片/` 3 张、清单 `交付范围：全部成片（3 张）`、`交付时间` 不变（幂等不覆盖 delivered_at）；④ 勾掉「标记已交付」新建测试项目再打包 → 项目仍未交付；⑤ 对话框点取消选择目录 → 无新目录、无状态变化；⑥ 空项目（无成片）按钮禁用 + title「先回填成片」。交付说明：commit hash、文件清单、行数前后（`FinalsExportDialog` / `ProjectDetail` / `ipc` / `preload` / `types` / `finals`）、测试数、截图归因、走查记录；一个 commit（「批次 4-E」）；不建 `v*` tag、不 push、不归档。

---

## ⑤ 与宪章的对应

- I 边界透明：校验规则公开（回读失败即移除并计入失败原因；成功数 = 回读通过数）；交付包内容与范围可解释（清单写明范围、导出设置、每张对应原片与失败原因）。
- II 用户数据：不移动 / 不复制 / 不删除项目内照片文件（交付包为导出副本；回读失败只移除**本次导出刚写出**的 `成片/` 内文件）；清理只删本次新建的交付目录；`delivered_at` 只在用户确认打包成功且未取消勾选时由既有 `setDelivered` 更新。
- III 迁移：不触 schema（`CURRENT_SCHEMA` 保持 12）；不改任何表结构。
- IV 验证：纯函数单测（verify / manifest / view）+ SQLite 单测（bundle 范围 / 清单 / 标记已交付 / 清理）+ finals 扩展单测 + 截图 17 场景 + 守卫 + 真机走查。
- V 本地优先：零新依赖（不引入 zip / 压缩库）、零联网、离线可用。
