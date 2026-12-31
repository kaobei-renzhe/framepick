# Delta 规格 · data-recovery（add-data-self-heal）

> 变更类型：**ADDED（新建能力域 data-recovery）**。完整当前事实见 `openspec/specs/data-recovery/spec.md`（归档时建立）。
> 状态：待施工。批次 2-C 建立索引完整性检查、备份验证、从备份 / XMP 重建向导；无 schema 变更、不触碰原图。

---

## ADDED Requirements

### Requirement: 打开前索引完整性检查（`PRAGMA quick_check`）

`library:open` 在调用 `openLibrary(dir)` 之前 SHALL 对已存在的 `indexDir/library.db` 做只读完整性检查：只读连接执行 `PRAGMA quick_check(1)`；结果为 `ok` → 通过并记录耗时日志；非 `ok` 或打开/执行抛错（`database disk image is malformed`、`file is not a database` 等）→ 判定**损坏**。损坏时 `library:open` SHALL 抛出以 `INDEX_CORRUPT` 开头的错误消息（含可读原因），SHALL NOT 调用 `openLibrary`、SHALL NOT 修改任何文件、SHALL NOT 自动修复。`library.db` 不存在（新库 / 索引丢失）时检查直接通过，不影响既有「打开缺索引目录 → 新建空库」流程；`library:create` 新库无需检查。检查逻辑 SHALL 位于新模块（如 `src/main/selfheal.ts`），SHALL NOT 修改 `db.ts`。

#### Scenario: 坏库被拦截、好库不阻塞

- **WHEN** 打开一个 `library.db` 被截断/写坏的图库，以及打开一个正常图库
- **THEN** 前者 `library:open` 抛 `INDEX_CORRUPT: …` 且文件未被改动、未被自动修复；后者正常打开，日志有检查耗时；新库创建不受影响

### Requirement: 备份可靠性验证

`verifyBackupArchive(zipPath)` SHALL 校验：zip 可读且含 `library.db` 与 `meta.json`；`meta.json` 可解析、`app` 属既有兼容列表（`photocoffer` / `lunaris` / `image-nest` / `framepick`）、`format === 1`、`userVersion` 为数字且 `≤ CURRENT_SCHEMA`；将 `library.db` 解到系统临时目录执行 `PRAGMA quick_check(1)` 为 `ok`（临时文件用后删除）。自动备份（`scheduler.ts`）SHALL 在 `createBackup` 后立即验证：通过才 `prune`；失败则删除该坏快照、`log.warn`、**不执行 prune**（上一批好备份原样保留）。手动恢复入口 `restoreBackup(zipPath, targetDir)` SHALL 在写目标目录前验证，失败抛「备份文件校验失败：…」且不写目标目录、不破坏既有文件。

#### Scenario: 坏快照不挤掉好备份

- **WHEN** 自动备份生成了一份损坏 zip，以及用户对坏 zip 执行「从备份恢复」
- **THEN** 自动备份失败：坏 zip 被删除、旧备份仍在；恢复请求被拒绝并报可读错误、目标目录不变

### Requirement: 从备份恢复索引（`restoreIndexFromBackup(zipPath, libraryDir)`）

用途：`library.db` 损坏或丢失而原图在。SHALL：① 先 `verifyBackupArchive` 通过；② 把 `indexDir` 中已存在的 `library.db` / `library.db-wal` / `library.db-shm` rename 保留为 `library.db.corrupt-<YYYYMMDD-HHmmss>`（重名加序号）；③ 解出 zip 内 `library.db` 到 `indexDir/library.db`（临时名再 rename）；④ 对新文件 `quick_check(1)` 确认；⑤ 返回 `HealRestoreReport { ok: true, keptFiles, source }`。任一步失败 SHALL 回滚（删新文件、保留文件改回原名）后抛错。SHALL NOT 还原 `thumbnails/` / `previews/`（按需生成）；SHALL NOT 触碰原图；旧损坏文件保留供用户自行处理。恢复成功后由向导回调重新 `library:open` 进入图库。

#### Scenario: 恢复成功与失败回滚

- **WHEN** 在临时库上对一份有效备份执行恢复；以及对一份校验失败的 zip 执行恢复
- **THEN** 前者恢复后 items / 星级 / 标签 / 备注完整，原 `library.db` 被保留为 `.corrupt-<stamp>`；后者报错且原文件仍在原位、无半成品残留、原图目录无改动

### Requirement: 从 XMP 重建索引（`rebuildIndexFromXmp(libraryDir, onProgress)`）

用途：无可用备份、但原图与同名 `.xmp` 在。SHALL：① 保留旧 `library.db*` 为 `.corrupt-<stamp>`；② 建新空库（复用 `openLibrary(libraryDir)`）；③ 复用现有扫描入库能力（`syncLibrary`）把库目录照片收进 `items`（SHALL NOT 新写扫描器、不改 `importer.ts` / `repo.ts`）；④ 遍历 items，对存在同名 `.xmp` 的照片 `readSidecar` 后 `applySidecarToItem(itemId, data, true)`，恢复 `rating / flag / note / reference / keywords`（→标签）`/ hierarchical`（→层级标签）；无 XMP 的照片仅入库；⑤ 推送进度 `heal:progress`（`scan` / `xmp` / `done`）；⑥ 返回 `HealRebuildReport { scanned, xmpFound, xmpApplied, xmpFailed }`。全程对原图与 XMP **只读**（不写、不改、不移动）。SHALL NOT 恢复：AI 评分、AI 建议、AI 分类、语义向量、`llm_cache`、选片数据、缩略图文件（按需重建）——界面报告须明示「AI 评分与建议不会恢复」。

#### Scenario: 元数据从 XMP 恢复

- **WHEN** 在含若干图片 + 同名 `.xmp` 的临时目录执行重建
- **THEN** 重建后 `items` 数量 = 图片数；XMP 中的星级 / 旗标 / 备注 / 参考片 / 关键词标签 / 层级标签恢复；无 XMP 的照片也存在；报告数字与预期一致；图片与 XMP 的 mtime 与内容未变；AI 评分为空

### Requirement: 保留损坏文件并新建空库（`heal:reset`）

SHALL 将现有 `library.db`（及 `-wal` / `-shm`）rename 为 `.corrupt-<stamp>` 后调用 `openLibrary(libraryDir)` 新建空库并返回保留文件列表；UI 须二次确认并说明「旧索引改名保留、照片不动、之后可点刷新图库重建」。

#### Scenario: 新建空库保留旧索引

- **WHEN** 在损坏库上选择「新建空库」
- **THEN** 旧文件仍在（`.corrupt-<stamp>`），新库可打开且为空白；原图未动

### Requirement: 自愈 IPC 与类型边界

SHALL 仅新增以下通道并全部在本机回环服务 UI：`heal:backups`、`heal:restore`、`heal:rebuild`、`heal:reset` 与事件 `heal:progress`（按需可加文件/文件夹选择通道，用 `dialog.showOpenDialog`）；类型（`HealBackupInfo` / `HealRestoreReport` / `HealRebuildReport` / `HealProgress`）在 `shared/types.ts` 声明；preload 暴露对应方法与 `onHealProgress`。SHALL NOT 改变既有 IPC 语义；SHALL NOT 联网；SHALL NOT 新增依赖；`CURRENT_SCHEMA` 保持 9、无迁移步骤。快照文件（`ipc.ts` / `preload/index.ts` / `types.ts` / `Welcome.tsx`）非空行不增；新文件 ≤350 非空行；`db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx` 不改。

#### Scenario: 边界核对

- **WHEN** `git diff --stat` 与 `npm run check:architecture` 检查
- **THEN** 上述快照文件非空行不增；新文件 ≤350 非空行；守卫全绿；`CURRENT_SCHEMA` / schema / 依赖 / `package-lock.json` 无变化
