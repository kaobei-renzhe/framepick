# Delta 规格 · delivery（add-delivery-bundle）

> 变更类型：**ADDED（新建能力域 delivery：导出校验「写后回读」与项目一键打包交付）**。归档时建立 `openspec/specs/delivery/spec.md`。
> 状态：待施工（批次 4-E）。核心不变式：**成功数 = 写后回读通过数**（回读失败的文件被移除并计入 `failed`，`stage: 'verify'`）；**交付包 = 文件夹（`成片/` + `交付清单.txt` + `交付清单.json`）**，不生成 zip、不引依赖、不改 schema；**只有成功返回的结果才在磁盘上留下完整交付包**（失败 / 取消不留目录、不改 `delivered_at`）。

---

## ADDED Requirements

### Requirement: 写后回读（`src/main/delivery/verify.ts`）

`verifyWrittenFile(target, { mode, sourcePath })` SHALL 返回 `WrittenVerify { ok, bytes, width, height, reason: string | null }` 且**不抛错**（异常收敛为 `ok:false + reason`）：

1. `stat(target)` 失败 / 不存在 → `{ ok: false, bytes: 0, width: null, height: null, reason: '文件不存在' }`；
2. `bytes <= 0` → `reason: '文件为空'`；
3. `mode === 'copy'`：`stat(sourcePath).size === bytes` → ok（`width/height = null`）；否则 `reason: '与源文件大小不一致'`；
4. render 模式（`jpeg | png | webp`）：`sharp(target, { failOn: 'none' }).metadata()`：抛错 → `reason: '无法解码'`；`format` 与 mode 不一致 → `reason: '格式不符'`；`width` / `height` 缺失或 ≤0 → `reason: '尺寸无效'`；通过 → `{ ok: true, bytes, width, height, reason: null }`。

#### Scenario: 正常文件与坏文件

- **WHEN** 对 `exportFinalsTo` 正常导出的 JPEG / PNG / WebP 调用 `verifyWrittenFile`
- **THEN** 返回 `ok: true` 且 `width/height` 等于回读得到的实际像素、`bytes` 等于文件大小
- **WHEN** 对空文件、缺失文件、非图片字节的文件、copy 模式大小不一致的文件调用
- **THEN** 返回 `ok: false` 且 `reason` 分别为「文件为空」「文件不存在」「无法解码」「与源文件大小不一致」

### Requirement: 导出结果扩展（`src/main/finals.ts` + `src/shared/types.ts`）

- `exportFinalsTo` SHALL 在每张 `writeAtomic` 成功并 `stat` 后调用 `verifyWrittenFile(target, { mode, sourcePath: mode === 'copy' ? source.path : file })`：
  - **失败**：`unlink(target)` 移除本次刚写出的文件 → `failed.push({ id, name, message: '写后回读失败：' + (reason ?? '未知原因'), stage: 'verify' })` → **不计入 `count` / `bytes` / `renamed`**、不追加 `files`；循环照常推进 `done` 并回报进度；
  - **通过**：`files.push({ id: source.id, name: source.name, file: basename(target), bytes: size, width: readback.width, height: readback.height })`，`count` / `bytes` / `renamed` 照旧；
- 返回 `FinalsExportResult = { dir, count, bytes, renamed, skipped, failed, files }`：**恒有 `files.length === count`**；`files` 只含回读通过的文件（保持导出顺序）；普通失败项 `stage` 省略或 `'export'`；
- 既有行为 SHALL 不变：命名 original / prefix、collision rename / skip、`maxEdge`、`quality`、水印、`keepMetadata`、copy 逐字节一致、`.part` 原子写、`count === 0 && skipped === 0` 抛「所有照片都没能导出」、`exportFinals` 签名与校验（`MAX_ITEMS = 2000` / 「没有选中照片」/「有照片已经不在图库里，请刷新后再试」）；
- `FinalsExportFailure` 追加可选 `stage?: 'export' | 'verify'`；`FinalsExportFile { id, name, file, bytes, width: number | null, height: number | null }`。

#### Scenario: 回读失败的张不计入成功

- **WHEN** 一张照片写出后回读失败（如目标被写成不可解码内容）
- **THEN** 该文件被删除；`failed` 含 `{ name, message: '写后回读失败：…', stage: 'verify' }`；`count` / `bytes` / `renamed` 不含该张；`files` 不含该张；其余照片正常产出

### Requirement: 交付范围口径（`src/main/delivery/bundle.ts`）

- 候选集 = `projectPhotos({ projectId, chip: 'retouched' })`（本项目 `role='retouched'` 且 `items.trashed = 0`，顺序 `added_at ASC, item_id ASC`）；
- `scope === 'selected'`：`scoped = 候选集.filter(p => p.flag === 1)`（**客户「要」的成片** = 4-D 回传 `keep` 写入 `items.flag = 1` 的成片）；
- `scope === 'all'`：`scoped = 候选集`；
- **`scopeTotal = scoped.length`（范围内应交付张数）**：与对话框 `scopeLabel(scope, count)` 的计数、清单 `交付范围：…（N 张）` 一致；全部成片总数见 `stats.retouched`；
- 校验顺序：项目不存在 → `getProject` 抛「项目不存在」；`候选集.length === 0` → 「项目里还没有成片」；`scope === 'selected' && scoped.length === 0` → 「还没有客户要的成片」；`scoped.length > 2000` → 「一次最多交付 2000 张」；`getItemsByIds` 数量不一致 → 「有照片已经不在图库里，请刷新后再试」；
- 导出源 `FinalsSource[] = items.map(item => ({ id, name, path: item.path, file: getItemFile(item.id) }))`。

#### Scenario: 范围选择与空范围

- **WHEN** 项目有 6 张成片、其中 2 张 `flag = 1`，以 `scope: 'selected'` 打包
- **THEN** 只导出 2 张；`scopeTotal = 2`（`stats.retouched = 6`）
- **WHEN** 同一项目以 `scope: 'all'` 打包
- **THEN** 导出 6 张；`scopeTotal = 6`
- **WHEN** 项目有 6 张成片但 `flag = 1` 为 0 张，以 `scope: 'selected'` 打包
- **THEN** 抛「还没有客户要的成片」且不建任何目录、不改库
- **WHEN** 项目没有任何成片
- **THEN** 抛「项目里还没有成片」

### Requirement: 交付包目录与清单（`src/main/delivery/manifest.ts` + `bundle.ts`）

- 目录：`<parentDir>/拾帧交付_<safeName(项目名)>_<YYYYMMDD>[-N]/`：
  - `safeName`：`[<>:"/\\|?*\u0000-\u001f]` → `_`，去首尾空白与结尾 `.`，截断 60 字符，空则 `项目`；
  - 日期取 `now` 的本地时间 `YYYYMMDD`；同名目录存在 → `-2`、`-3`…（`uniqueDir`，不覆盖已有交付包）；
  - 目录内固定三项：`成片/`（`exportFinalsTo` 输出）、`交付清单.txt`、`交付清单.json`；
- 导出参数：取 `getFinalsDefaults()` 的 `mode / maxEdge / quality / watermark / watermarkStyle / keepMetadata`；**`naming` 固定 `'original'`、`prefix` 固定 `''`、`collision` 固定 `'rename'`**；
- `DeliveryManifest`（`交付清单.json` = `JSON.stringify(manifest, null, 2)`，UTF-8）：`{ version: 1, app: 'framepick', project: { id, name, client }, exportedAt, scope, scopeTotal, mode, files: DeliveryFileEntry[], failed, totalBytes, stats }`；`files` 来自 `result.files`（保持导出顺序），`original` = 该成片 `derived_from` 对应原片 `items.name`（无配对 / 原片缺失为 `null`）；`stats` = 打包前 `project.stats` 快照；
- `交付清单.txt`（`manifestText(manifest)`，UTF-8，`\n` 行尾，结尾一个换行；`MODE_LABEL = { jpeg: 'JPEG', png: 'PNG', webp: 'WebP', copy: '原件复制' }`；范围标签 `selected → 客户要的成片`、`all → 全部成片`；`formatSize`：≥1048576 → `(bytes/1048576).toFixed(1) + ' MB'`，否则 `max(1, round(bytes/1024)) + ' KB'`；`formatDateTime` = 本地 `YYYY-MM-DD HH:mm` 补零；尺寸列 `width && height ? 'W×H' : '原件'`）逐行如下：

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

#### Scenario: 清单内容与未配对成片

- **WHEN** 项目「冬日街拍」/ 客户「林小满」有 3 张成片（2 张 `flag=1`，其中 1 张配对到原片 `A.jpg`、1 张未配对）以 `selected` 打包成功
- **THEN** 交付目录含 `成片/`（2 个文件）、`交付清单.txt`、`交付清单.json`；txt 含 `交付范围：客户要的成片（2 张）`、`成片（2 张 · …）`、`001  …  原片：A.jpg  …`、未配对行 `原片：—`、`项目概览：入围 … · 已修 … · 已选 … · 成片 3 · 待配对 …`；json 解析后 `project / scope / scopeTotal=2 / mode / files[].original / totalBytes / stats` 字段齐全

### Requirement: 打包流程（`bundleProject`）

`bundleProject(input, parentDir, options?: { now?: number; onProgress?: (p: FinalsExportProgress) => void })` SHALL 按以下顺序执行：

1. `getProject` + 范围解析与校验；
2. `dir = uniqueDir(parentDir, bundleDirName(project.name, now))`；`mkdirSync(join(dir, '成片'), { recursive: true })`；
3. `exportFinalsTo(exportInput, join(dir, '成片'), sources, onProgress)`；抛错（全部失败）→ `rmSync(dir, { recursive: true, force: true })` 后原样抛；
4. `buildManifest` → 写 `交付清单.json` 与 `交付清单.txt`；写失败 → `rmSync(dir)` 后抛；
5. 标记已交付：`markDelivered !== false` → `setDelivered({ projectId, delivered: true })`（`delivered_at = 原值 ?? now`，幂等）；否则 `getProject` 读当前值；`deliveredAt` = 打包结束后项目当前 `delivered_at`；`stats` = 该次读取的 `stats`；
6. 返回 `DeliveryBundleResult = { dir, count, bytes, skipped, failed, files, scope, scopeTotal, mode, deliveredAt, stats }`。

#### Scenario: 幂等标记与失败清理

- **WHEN** 对未交付项目打包（默认 `markDelivered`）成功
- **THEN** `projects.delivered_at` 非空、`result.deliveredAt` 非空、`result.stats.delivered === result.stats.selected`；再次打包后 `delivered_at` 保持原值不变
- **WHEN** `markDelivered: false`
- **THEN** `projects.delivered_at` 不变；未交付项目返回 `result.deliveredAt === null`
- **WHEN** 全部照片导出失败（`exportFinalsTo` 抛错）或清单写入失败
- **THEN** 新建的交付目录被整体删除、`delivered_at` 不变、错误原样抛出
- **WHEN** 单张成片文件缺失
- **THEN** 其余成功、`result.failed` 含该张、清单「未导出」段列出 `- {name}：{message}`；`count` 只含成功张

### Requirement: IPC / preload / types

- 新通道 `delivery:bundle`（`src/main/delivery/ipc.ts` 的 `registerDeliveryIpc()`）：白名单 `projectId: Number(input?.projectId) || 0`、`scope: input?.scope === 'all' ? 'all' : 'selected'`、`markDelivered: input?.markDelivered !== false`；`dialog.showOpenDialog({ title: '选择交付包保存位置', defaultPath: lastDir 存在则用之否则 app.getPath('pictures'), properties: ['openDirectory', 'createDirectory'] })`，取消返回 `null`；进度事件 `delivery:progress`（payload `FinalsExportProgress`，`event.sender.isDestroyed()` 保护）；**不写 `finalsDefaults`**；
- 根 `src/main/ipc.ts`：import `registerDeliveryIpc` 1 行 + 既有合并注册行末尾追加 `; registerDeliveryIpc()`（非空行 **1599 持平**）；
- `preload`：`deliveryBundle: (input) => ipcRenderer.invoke('delivery:bundle', input)`；`onDeliveryProgress`（订阅 `delivery:progress`）（非空行 **366 持平**）；
- `shared/types.ts`（**1307 持平**）：`DeliveryScope`、`DeliveryInput`、`DeliveryFileEntry`、`DeliveryManifest`、`DeliveryBundleResult`、`Api.deliveryBundle / onDeliveryProgress`。

#### Scenario: 取消目录选择

- **WHEN** 在系统目录选择框点取消
- **THEN** `delivery:bundle` 返回 `null`；不建任何目录、不改库、不写 `finalsDefaults`

### Requirement: delivery 域硬约束

1. 写后回读是强制步骤：`exportFinalsTo` 成功导出的每一张都必须经 `verifyWrittenFile` 通过；`files.length === count` 恒成立；回读失败的文件必须 `unlink` 并进 `failed`（`stage: 'verify'`，message 以「写后回读失败：」开头）；
2. 成功数 / 字节数 / 重命名数只统计回读通过的文件；跳过（collision skip）与失败不计入；
3. `verifyWrittenFile` 不抛错；`finals.ts` / `delivery/manifest.ts` 纯逻辑可脱离 Electron 单测（`bundleProject` 支持 `options.now` 注入）；
4. 交付包固定为文件夹 + 两份清单（`交付清单.txt` / `交付清单.json`），**不生成 zip、不引新依赖**（`package*.json` 无 diff）；
5. `CURRENT_SCHEMA` 保持 12，不新增表 / 列 / 迁移；交付状态只写既有 `projects.delivered_at`（`setDelivered`）；
6. 不移动 / 复制 / 删除项目内照片文件；`rmSync` 只允许删除本次新建的交付目录；回读失败只 unlink 本次刚写出的目标文件；
7. `src/main/delivery/**`、`features/delivery/**`、`ProjectHeaderActions.tsx` 每文件 ≤350 非空行；`finals.ts` ≤350（非快照）；
8. `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `PickExportDialog` 394 / `pick.ts` 527 / `store.ts` 343 / `ProjectDetail` ≤343 非空行不增；`FinalsExportDialog` 只减；
9. 主进程只返回结构化数据与「既有风格」报错（「项目不存在」「项目里还没有成片」「还没有客户要的成片」「一次最多交付 2000 张」「有照片已经不在图库里，请刷新后再试」）；文案 key 化在渲染层 `DELIVERY_COPY` / `PROJECTS_COPY`；
10. 不改 `finals:export` / `finals:defaults` 既有入参与保存对话框行为；不写回 `finalsDefaults`；不新增设置项。

### Requirement: delivery 域判定 / 验收

- [ ] `verify.test.ts` ≥5、`manifest.test.ts` ≥5、`bundle.test.ts` ≥9、`features/delivery/view.test.ts` ≥8、`finals.test.ts` 扩 ≥4（合计新增 ≥31；总文件 80 → 84，总用例 ≥569）；
- [ ] `finals.test.ts` 既有用例不改全过；`exportFinalsTo` 行为不变仅新增 `files` 与 `stage`；
- [ ] `bundle.test.ts` 覆盖 §「交付范围口径」「交付包目录与清单」「打包流程」全部 Scenario（含失败清理与幂等）；
- [ ] `typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` / `check:screenshots`（17 场景）全绿；`package*.json` 无 diff；`CURRENT_SCHEMA = 12`。
