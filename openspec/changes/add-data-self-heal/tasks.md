# 施工单 · add-data-self-heal（批次 2-C：数据自愈）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界与 §③ 目标口径）与两份 specs delta。
> 基线：HEAD = **2-B 归档后的 commit**（开工前确认 2-B `refine-gallery-cards-and-sidebar` 已归档、工作区干净）。
> 原则：**只加数据保护逻辑与向导**；不改 schema、不改既有导入/备份/恢复主流程语义、不触碰原图与 XMP（只读）。
> 行数红线：`ipc.ts`（1601）/ `preload/index.ts`（366）/ `types.ts`（1308）/ `Welcome.tsx`（439）非空行**不增**（新增代码须在同文件等量删减注释/合并短行）；`db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx` **不改**；新文件每个 ≤350 非空行。

---

## ⓪ 开工确认

- [ ] **T1 · 基线确认**：`git log --oneline -1` 确认 2-B 已归档、`git status` 干净；记录当前 4 个快照文件的行数（`ipc.ts` 1601 / `preload/index.ts` 366 / `types.ts` 1308 / `Welcome.tsx` 439）；复核 baseline.md §⑦ 缺口。完成条件：不改代码。

## ① 主进程核心（selfheal 模块）

- [ ] **T2 · `checkIndexFile(libraryDir)`**：解析 `indexDir = resolveIndexDir(libraryDir)`；若 `library.db` 不存在 → 返回健康（通过）；存在则以只读连接（`better-sqlite3` `new Database(file, { readonly: true, fileMustExist: true })`）执行 `PRAGMA quick_check(1)`；结果为 `ok` → 通过；否则或抛错 → 判定损坏（带原因）；连接在 `finally` 中关闭。返回结构化结果（如 `{ ok: true, ms }` / `{ ok: false, reason }`）。完成条件：纯函数可单测、无副作用。
- [ ] **T3 · 接入 `library:open`（`ipc.ts`，等量置换）**：在 `openLibrary(dir)` 之前调用 T2；损坏时 `throw new Error('INDEX_CORRUPT: ' + 原因说明)`，**不调用 openLibrary、不改文件**；通过时 `log.info` 记录耗时；`library:create` 不需要检查；检查其它 `openLibrary` 调用点（如有其它 IPC 入口直接 open 既有库，用同一 helper）。`ipc.ts` 保持非空行不增。完成条件：正常库打开流程行为不变；损坏库返回 `INDEX_CORRUPT:` 错误。
- [ ] **T4 · `verifyBackupArchive(zipPath)`**：zip 可读（`library.db` + `meta.json` 均存在）；`meta.json` 合法且 `app` 属兼容集（`photocoffer` / `lunaris` / `image-nest` / `framepick` 等既有恢复兼容列表）、`format === 1`、`userVersion` 为数字且 `≤ CURRENT_SCHEMA`；解 `library.db` 到系统临时目录（`os.tmpdir()` + mkdtemp）→ `quick_check(1)` 为 `ok` → 通过；临时目录在 `finally` 清理。返回 `{ ok: true }` 或 `{ ok: false, reason }`。完成条件：多类坏输入均返回失败与可读 reason。
- [ ] **T5 · 自动备份验证接入（`scheduler.ts`）**：`createBackup` 成功后调用 `verifyBackupArchive`；通过才 `prune`；失败则 `log.warn` + 删除该 zip + **不执行 prune**（旧备份原样）+ 结果标记失败（`onResult` 语义按现有类型最小扩展或复用现有字段，如无则 log 即可）。完成条件：行为如上，现有 scheduler 测试（如有）不破。
- [ ] **T6 · `restoreBackup` 前校验（`backup.ts`）**：`restoreBackup(zipPath, targetDir)` 开头调用 `verifyBackupArchive`，不通过抛 `Error('备份文件校验失败：' + reason)` 且不写目标目录；通过后逻辑不变。完成条件：坏备份被拒且目标目录无残留。
- [ ] **T7 · `restoreIndexFromBackup(zipPath, libraryDir)`**：
  - `verifyBackupArchive` 通过（否则抛错，不动文件）；
  - `indexDir` 中已存在的 `library.db` / `library.db-wal` / `library.db-shm` → rename 为 `library.db.corrupt-<YYYYMMDD-HHmmss>`（同后缀；重名加 `-2` 等）；
  - 解 zip 的 `library.db` 到 `indexDir/library.db`（先写临时名再 rename）；
  - 新文件 `quick_check(1)` 再确认；返回 `HealRestoreReport { ok: true, keptFiles, source }`；
  - 任一步失败：回滚（删新文件、把 retained 改回原名）后抛错。
  - 完成条件：单测覆盖成功 + 失败回滚 + 旧文件保留。
- [ ] **T8 · `rebuildIndexFromXmp(libraryDir, onProgress)`**：
  - 同上保留旧 `library.db*` 为 `.corrupt-<stamp>`；调用 `openLibrary(libraryDir)` 建新库；
  - 复用现有扫描入库：调用 `syncLibrary(...)`（`src/main/sync.ts`，按现有签名与进度回调；如需等待索引完成后继续，按实际处理）；**不改 `importer.ts` / `repo.ts`**；
  - 遍历新库 items：对每张照片调用 `readSidecar(filePath)`（`xmp.ts` 导出）→ 有则 `applySidecarToItem(itemId, data, true)`（`overwrite=true`）；无 XMP 仅计数；
  - `onProgress({ phase: 'scan' | 'xmp' | 'done', done, total })`；返回 `HealRebuildReport { scanned, xmpFound, xmpApplied, xmpFailed }`；
  - 原图与 XMP 全程只读（不调用任何写 XMP/写原图函数）；不恢复 AI 评分/语义向量/缓存/选片数据。
  - 完成条件：单测（临时目录 + 小图片 + 手写 .xmp）验证计数与字段恢复（rating/flag/note/reference/keywords/hierarchical）。
- [ ] **T9 · `listBackups()` 与 `heal:reset`**：`listBackups` 扫描当前设置下自动备份目录（`settings` 的 autoBackup 默认目录 `image-nest-backups` 与配置目录；按 mtime 倒序，返回 `HealBackupInfo[] { path, name, size, mtime }`；无权限/不存在返回空数组）；`heal:reset(libraryDir)` 将 `library.db*` 改名 `.corrupt-<stamp>` 后 `openLibrary(libraryDir)` 建空库并返回 `keptFiles`。完成条件：函数可用。

## ② IPC、类型与预加载（快照文件等量置换）

- [ ] **T10 · 注册 IPC（`selfheal.ts` 内 `registerSelfHealIpc()`）**：通道 `heal:backups`、`heal:restore`、`heal:rebuild`、`heal:reset`（`ipcMain.handle`），`heal:progress` 事件（`webContents.send` 或 `BrowserWindow.getAllWindows().forEach` 广播）；`ipc.ts` 只加 `registerSelfHealIpc()` 一行（同文件等量删减保持非空行不增）。完成条件：IPC 可从渲染层调用并返回上述报告。
- [ ] **T11 · `shared/types.ts` 与 `preload/index.ts`**：`types.ts` 增加 `HealBackupInfo`、`HealRestoreReport`、`HealRebuildReport`、`HealProgress` 接口与 `window.api` 方法签名（`healBackups`、`healRestore`、`healRebuild`、`healReset`、`onHealProgress`（返回取消订阅函数））；`preload/index.ts` 实现（`ipcRenderer.invoke` / `ipcRenderer.on` + 清理）。**两个文件非空行不增**（新增行数在同文件用删注释/合并短行等量抵消；交付说明列前后数字）。完成条件：`typecheck` 通过；前后非空行对比写进交付说明。
- [ ] **T12 · 文件对话框**（如需「选择其他备份文件」/「选择原图文件夹」）：在主进程用 `dialog.showOpenDialog`（zip 过滤 / 文件夹选择）实现（可放 `heal:pickBackup` / `heal:pickFolder` 两个通道或由 `heal:restore` 接受 `zipPath` 由向导调用单独的 pick 通道；按实现最简、最少代码选择）。完成条件：向导可选到文件/文件夹。

## ③ 渲染层向导

- [ ] **T13 · `SelfHealDialog.tsx`**（新文件 ≤350 非空行；可拆 `components/selfheal/*`）：
  - `role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc 关闭；标题说明当前状况（损坏 / 索引丢失 / 手动）；
  - 三选一区块：
    1. **从备份恢复**：加载 `healBackups()` 列表（名称/时间/大小）默认选最新；「选择其他备份文件…」；「恢复索引」→ `healRestore({ zipPath })` → 成功 `onRecovered(libraryDir)`；空列表与失败文案可读（`explainError`）；
    2. **用 XMP 重建**：显示/可改图库文件夹（默认当前库目录）→「开始重建」→ `healRebuild({ libraryDir })`，订阅 `onHealProgress` 显示阶段与进度（scan → xmp → done）→ 完成后显示报告（扫描 N 张 / 读到 XMP M 张 / 恢复 K 张 / 失败 J 张；并注明「AI 评分与建议不会恢复」）→「进入图库」；
    3. **保留损坏文件并新建空库**：二次确认（说明旧索引将改名保留、照片不动、之后可点刷新图库）→ `healReset({ libraryDir })` → `onRecovered`；
  - 文案无旧品牌名、无越界承诺。
  - 完成条件：三模式均可走到成功或可读失败；键盘可操作。
- [ ] **T14 · `Welcome.tsx` 接线（非空行不增）**：`index-missing` 的 notice 卡片追加按钮「从备份恢复…」「用 XMP 重建索引…」（打开 `SelfHealDialog` 对应默认模式）；打开图库 catch 到 `INDEX_CORRUPT` 前缀错误 → 渲染损坏卡片（危险色 + 说明 + 「修复索引…」按钮）；成功后走既有 `onReady(dir)` 进入图库。**不改 `App.tsx`**。完成条件：两类入口都能打开向导；`Welcome.tsx` 非空行 ≤ 439。

## ④ 测试、守卫、演练与交付

- [ ] **T15 · 单测（新增 `src/main/selfheal.test.ts`，必要时拆 `.sql.test.ts`）**：覆盖：① `checkIndexFile` 正常通过 / 写坏文件检出 / 文件不存在通过；② `verifyBackupArchive` 正常通过 / 坏 zip / 缺 meta / 坏 db；③ `restoreIndexFromBackup` 恢复成功 + `.corrupt-` 保留 + 失败回滚；④ `rebuildIndexFromXmp` 报告计数 + 元数据恢复 + 无 XMP 也入库 + XMP 文件未改。完成条件：`npm test` 全过，新增 ≥8 用例；文件/用例数 ≥55 / ≥325 且增加，不删不跳过已有断言。
- [ ] **T16 · 架构守卫**：`npm run check:architecture` 全绿（R1–R4）；核对 `ipc.ts` / `preload/index.ts` / `types.ts` / `Welcome.tsx` 非空行不增（附前后数字）；新文件 ≤350；若 `--snapshot` 下调则核对 diff 无上调。完成条件：输出写入交付说明。
- [ ] **T17 · 截图与构建**：`npm run build` → `npm run check:screenshots`：预期 6 场景 0 差异（`01-welcome` 若变化须查明是否默认态新增元素并逐张归因，再决定是否 update）；`npm test`、`typecheck`、`check:contrast`、`check:ui-guards`、`check:icon` 全过。完成条件：结果与归因写入交付说明。
- [ ] **T18 · 演练 + 真机走查 + 交付**：在临时图库演练并记录：① 建库/导入小批照片 → 打标签、评级、备注 → `library:backup` 备份 → 删除 `library.db`（模拟索引丢失）→ 打开显示 index-missing → 「从备份恢复」→ 进入图库数据完整；② 再弄坏 `library.db`（截断/写随机字节）→ `library:open` 抛 `INDEX_CORRUPT` → 欢迎页显示损坏卡片 → 「用 XMP 重建」（先用「存储位置 → 导出全部 XMP」生成侧车）→ 星级/标签/备注恢复；原图与 XMP 的 mtime/内容未变。查看向导三模式真机（深/浅主题）。交付说明列出：commit hash、改动文件、4 个快照文件行数前后对比、新增/修改 IPC 列表、演练记录（命令/结果）、测试与守卫输出；一个 change 一个 commit（消息注明「批次 2-C」），不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `db.ts`、`importer.ts`、`xmp.ts`、`repo.ts`、`settings.ts`、`App.tsx`；不改 schema（`CURRENT_SCHEMA` 9 不动）、不加依赖、不改 `package-lock.json`、不联网。
- 不触碰原图与 `.xmp`（只读）；不写 XMP；不移动/删除原图；`thumbnails`/`previews` 不要求还原。
- 不改 `createBackup` 的 zip 结构 / `meta.json` 字段 / `app: 'photocoffer'` 兼容标记；不改 `library:backup` / `library:restore` 的既有语义（`library:restore` 仍恢复到新目录，仅加校验）。
- 不改 `agent` / `llm` / `settings` 逻辑；不新增设置项或设置键。
- 不改既有导入 / 同步 / 对账 / 缩略图生成逻辑；不改 `LibraryStore` 既有行为。
- 不删 / 改既有测试断言（只允许新增；既有断言失效时同步且数量不减）。
- 不建 `v*` tag、不 push、不归档。
