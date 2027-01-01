# 规格 · data-recovery（数据自愈与索引重建）

> 当前事实规格（2026-12-31 批次 2-C · `add-data-self-heal` 归档时建立）。
> 核心不变式：**原图与 XMP 只读；旧索引先改名保留（`.corrupt-<stamp>`）；任何失败回滚；无 schema 变更。**

---

## ① 当前事实

### 模块与导出（`src/main/selfheal/`）

- `src/main/selfheal.ts` 汇总导出：`archive.ts`（`checkSqliteFile` / `checkIndexFile` / `assertIndexHealthy` / `verifyBackupArchive`）、`core.ts`（`restoreIndexFromBackup` / `rebuildIndexFromXmp` / `resetIndex` / `listBackups`）、`ipc.ts`（`registerSelfHealIpc`）。
- 新文件行数（非空）：`selfheal.ts` 13 / `archive.ts` 107 / `core.ts` 260 / `ipc.ts` 63（均 ≤350）。

### 打开前完整性检查（`assertIndexHealthy`）

- `library:open` 在 `openLibrary(dir)` 之前调用 `assertIndexHealthy(dir, existsSync(join(dir, 'library.db')))`（`preferLocal=true` 时优先图库目录本地索引，否则按 `resolveIndexDir` 解析 relocated 索引）；`library:last` 也调用 `assertIndexHealthy(config.library)`（损坏时抛错，渲染层 `lastLibrary().catch(() => undefined)` 吞掉 → 落欢迎页，手动点选该库时再提示修复）。
- 实现：只读打开 `library.db`（`new Database(file, { readonly: true, fileMustExist: true })`）+ `PRAGMA quick_check(1)`；**文件不存在视为健康**（新库 / 索引丢失不阻断既有流程）；结果 `ok` → 通过并 `log.info('db', '索引完整性检查通过', { ms })`；非 `ok` 或打开/执行抛错 → `throw new Error('INDEX_CORRUPT: 图库索引已损坏（…）')`。不调用 `openLibrary`、不改文件、不自动修复。`library:create` 新库不检查。

### 备份校验（`verifyBackupArchive`）

- 校验项：文件存在；zip 可读；含 `library.db` 与 `meta.json`；meta 为合法 JSON；`app` ∈ `COMPAT_BACKUP_APPS`（`photocoffer` / `lunaris` / `image-nest` / `framepick`）；`format === 1`；`userVersion` 为数字且 `≤ CURRENT_SCHEMA`；把 `library.db` 解到系统临时目录后 `quick_check(1)` 通过（临时目录 `finally` 清理）。失败返回 `{ ok:false, reason }`。
- 接入：`scheduler.ts` 自动备份 `createBackup` 后立即验证——失败则删除该 zip、`log.warn('autobackup', …)` 并抛错 → **不执行 `prune`、不更新 `lastRunAt`**（旧备份原样保留）；`backup.ts::restoreBackup` 开头验证，失败抛「备份文件校验失败：…」且不写目标目录（兼容 app 判断新增 `framepick`）。

- **备份创建失败清理（2027-01-02 批次 5-D，`backup.ts` 199 非空）**：`createBackup` 把 `writer` 的 `addFile` / `finish` 包 try/catch——中途 `writeSync` 抛错（如磁盘满 `ENOSPC`）时 `writer.abort()`（关闭 fd，`ZipWriter.abort` 见 `reliability` 域）→ `try { rmSync(targetZip, { force: true }) }`（清理失败不掩盖原始错误）→ 原样重新抛出；成功 `return { path, size: statSync(targetZip).size }` 与 `finally` 删 `tempDb` 不变；`scheduler.ts` 不改（`createBackup` 抛错时仍 `{ ok:false, error }`、`lastRunAt` 不更新、不 prune）。磁盘满重复重试不再在备份目录堆积半截 `image-nest-auto-*.zip`。

### 从备份恢复索引（`restoreIndexFromBackup(zipPath, libraryDir)`）

`verifyBackupArchive` 通过 → `closeIfCurrent(libraryDir)`（当前打开的正是该库时 `closeLibrary`）→ `keepCorruptFiles(indexDir)`：把 `library.db` / `library.db-wal` / `library.db-shm` 改名为 `library.db.corrupt-<YYYYMMDD-HHmmss>[-n]`（重名加序号）→ 解出 zip 的 `library.db` 写临时文件再 rename → `checkSqliteFile` 再确认 → 返回 `HealRestoreReport { ok: true, keptFiles, source }`。任一步失败：清临时文件、删除新索引、旧文件改回原名、抛错。不还原 `thumbnails/`、`previews/`（按需生成）；不触碰原图。

### 从 XMP 重建索引（`rebuildIndexFromXmp(libraryDir, onProgress)`）

`closeIfCurrent` → `keepCorruptFiles` → `openLibrary(libraryDir)` 建新库 → `addSources(scanRoots(libraryDir))`（找含图片的目录，跳过 `thumbnails` / `previews` / `vectors` / `node_modules` / `.git` / `$RECYCLE.BIN` / `System Volume Information` 与隐藏目录，深度上限 32）→ `syncLibrary(onProgress → phase 'scan', { recursive: true, skipDuplicates: false })` 收进 `items` → 遍历 `items WHERE trashed = 0`：`readSidecar(path)` 有则 `applySidecarToItem(id, sidecar, true)`（rating / flag / note / reference / keywords→标签 / hierarchical→层级标签）→ 阶段进度 `xmp`（每 50 张或最后一张报一次）→ `done`。返回 `HealRebuildReport { scanned, xmpFound, xmpApplied, xmpFailed }`。**只读**原图与 XMP；不恢复 AI 评分、AI 建议、AI 分类、语义向量、`llm_cache`、选片数据、缩略图文件（按需重建）；失败 closeLibrary + 清写入 + 还原保留文件 + 抛错。

### 保留损坏文件并新建空库（`resetIndex(libraryDir)`）

`closeIfCurrent` → `keepCorruptFiles` → `openLibrary(libraryDir)` 空库 → `{ keptFiles }`；失败回滚。

### 备份候选（`listBackups()`）

扫描自动备份目录（`settings.directory ?? join(dirname(library), 'image-nest-backups')`）里 `image-nest-auto-*.zip`（前缀与目录为兼容例外），按 mtime 倒序返回 `HealBackupInfo { path, name, size, mtime }`；无目录 / 无权限 / 异常返回 `[]`。

### IPC 与类型

- 通道：`heal:backups`、`heal:restore`（`{ zipPath, libraryDir }` 或字符串）、`heal:rebuild`（`{ libraryDir }`）、`heal:reset`（`{ libraryDir }`）、`heal:pick`（`'backup' | 'folder'`，`dialog.showOpenDialog` + `rememberPickedPath`）；事件 `heal:progress` 广播所有窗口 `HealProgress { phase: 'backup' | 'scan' | 'xmp' | 'done', done, total }`。
- `shared/types.ts`：`HealBackupInfo` / `HealRestoreReport` / `HealRebuildReport` / `HealProgress` 与 `window.api` 方法 `healBackups / healRestore / healRebuild / healReset / healPick / onHealProgress`；preload 对应实现（`ipcRenderer.invoke` / `ipcRenderer.on` + 取消订阅）。
- 快照文件行数：`ipc.ts` **1601**（原 1601）、`preload/index.ts` **366**（原 366）、`types.ts` **1308**（原 1308）非空行持平（删旧注释 / 合并短行等量置换）；`Welcome.tsx` 439 → **435**（`--snapshot` 下调）；新文件最大 282（`SelfHealDialog.tsx`）≤350。

### 渲染层入口（`Welcome.tsx` + `SelfHealEntry.tsx` + `SelfHealDialog.tsx` + `selfheal/RebuildSection.tsx`）

- `SelfHealEntry`：`index-missing` 的 notice 卡片追加「从备份恢复…」「用 XMP 重建索引…」两按钮（`kind="notice"`）；打开失败错误文本以 `INDEX_CORRUPT` 开头（`errorText(err).startsWith('INDEX_CORRUPT')`）→ 显示危险色「图库索引已损坏」卡片（说明「原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。」+「修复索引…」按钮，`kind="corrupt"`）而非原始 SQLite 错误。
- `SelfHealDialog`：`role="dialog"` + `aria-modal="true"` + `useModalFocus`；Esc 关闭（`!modalBusy` 时）；三种模式 tab：**从备份恢复**（`healBackups()` 列表 + 「选择其他备份文件…」`healPick('backup')` + 恢复）、**用 XMP 重建**（`RebuildSection`：选文件夹 `healPick('folder')` → `healRebuild` → `onHealProgress` 阶段与进度 → 报告：扫描 / 读到 XMP / 恢复 / 失败，并明示「AI 评分与建议、语义索引和缩略图不会恢复」）、**新建空库**（二次确认：旧索引改名保留、照片不动、元数据不会恢复）；完成后 `onRecovered(dir)` → Welcome 走既有 `onReady(dir)`。
- 新文件非空行：`SelfHealEntry.tsx` 50 / `SelfHealDialog.tsx` 282 / `selfheal/RebuildSection.tsx` 133。错误统一 `explainError`。
- `library:last` 的 `indexMissing` 在「索引在库目录但缺失」时返回 `config.library`（relocated 时为 mapped 索引目录），供 notice 卡片与自愈入口取库路径（`libraryDir = libraries?.[0]?.path ?? notice`）。

---

## ② 硬约束

1. **原图与 XMP 只读**：自愈全程不写、不移动、不删除原图；不写 XMP（即使「启用写入 .xmp」开启）。
2. **旧索引保留 + 失败回滚**：任何替换前把 `library.db` / `-wal` / `-shm` 改名为 `library.db.corrupt-<stamp>`；失败必须回滚（旧文件改回原名、清掉半成品）。
3. `CURRENT_SCHEMA` 保持 9、无迁移步骤、无新依赖、不联网；不改 `db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx`。
4. 快照文件（`ipc.ts` / `preload/index.ts` / `types.ts` / `Welcome.tsx`）非空行不增；新文件 ≤350 非空行。
5. 备份 zip 结构（`library.db` + `meta.json`、`app: 'photocoffer'` 兼容标记）不改；`createBackup` 成功路径语义不变（**5-D 追加**：写失败时 `abort()` + `rmSync(targetZip)` 清理半截 zip 后重抛，`finally` 仍删 `tempDb`）；恢复前必须 `verifyBackupArchive`；自动备份验证失败不得 prune 旧备份。
6. UI 文案不得承诺「恢复 AI 评分 / AI 建议 / 语义索引 / 缩略图」；不得出现旧品牌名（兼容常量 `photocoffer` / `lunaris` / `image-nest` / `framepick`、`image-nest-auto-` 前缀、`image-nest-backups` 目录除外）。
7. 不改既有 IPC 语义；`heal:*` 只服务本机 UI，文件 / 文件夹选择全部走主进程 `dialog`。

---

## ③ 判定 / 验收

- [x] `grep quick_check` 命中；正常库通过并记录耗时；写坏库抛 `INDEX_CORRUPT:` 且不改文件；无 `library.db` 视为健康（`src/main/selfheal.test.ts`「索引完整性检查」3 用例）。
- [x] `verifyBackupArchive`：正常通过；坏 zip / 缺 meta / `format ≠ 1` / `userVersion > CURRENT_SCHEMA` / 坏 DB 均拒绝并给原因（2 用例）。
- [x] 自动备份：verify 失败 → 删除坏 zip、`log.warn`、不 prune（旧备份保留）；`restoreBackup` 前 verify 失败 → 抛「备份文件校验失败」且不写目标目录。
- [x] `restoreIndexFromBackup`：恢复后 items / 星级 / 标签 / 备注完整；旧文件保留为 `library.db.corrupt-<YYYYMMDD-HHmmss>`；坏备份被拒且原位无残留（2 用例）。
- [x] `rebuildIndexFromXmp`：计数正确（scanned / xmpFound / xmpApplied / xmpFailed）；rating / flag / note / reference / keywords / hierarchical 从 XMP 恢复；无 XMP 的照片也入库；旧库保留；原图与 XMP mtime 与内容未变；AI 评分为空（1 端到端用例）。
- [x] `resetIndex` 保留损坏索引并建立可打开的空库；`listBackups` 按 mtime 倒序、无目录返回 `[]`（2 用例）。
- [x] 入口与向导：`index-missing` notice 两按钮；`INDEX_CORRUPT` 显示损坏卡片 + 「修复索引…」；`SelfHealDialog` 三模式、`role="dialog"` + `aria-modal` + `useModalFocus` + Esc；错误 `explainError`；完成后 `onReady(dir)`；文案明示「AI 评分与建议、语义索引和缩略图不会恢复」。
- [x] 行数：`ipc.ts` 1601、`preload/index.ts` 366、`types.ts` 1308 持平；`Welcome.tsx` 439 → 435（baseline 下调）；新文件最大 282；`check:architecture` 213 文件全绿、快照 30 条未超、R4 禁用词 0。
- [x] `npm test` 59 文件 / 349 用例（+1 文件 / +10 用例，不删不跳过）；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:screenshots`（6 场景 0 差异）/ `build` 全绿；未改 `db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx`；无 schema 变更、无新依赖（2026-12-31 批次 2-C）。
- [x] 演练（建库 → 评级打标 → 备份 → 删 / 坏 `library.db` → 从备份恢复 / 从 XMP 重建）由 `selfheal.test.ts` 端到端用例覆盖并通过（真实 SQLite 库、真实 zip、真实 XMP 读写）。
- [x] 批次 5-D（`harden-reliability`）：`createBackup` 写 zip 中途失败（`backup.test.ts` +1：spy `ZipWriter.prototype.addFile` 抛 `ENOSPC`）→ 半截 `targetZip` 与 `backup-temp.db` 均被清理、错误原样抛出；`backup.ts` 189 → **199** 非空；成功路径 / `verifyBackupArchive` / `restoreBackup` / `selfheal.test.ts` / `backup.test.ts` 既有用例不回归（2027-01-02）。
