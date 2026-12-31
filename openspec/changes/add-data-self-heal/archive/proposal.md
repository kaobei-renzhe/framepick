# Change 提案 · add-data-self-heal（批次 2-C：数据自愈——完整性检查 / 备份验证 / 从备份与 XMP 重建向导）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 2 第 6 条 + 批次 0 归档文档 `openspec/changes/add-baseline-guards/archive/baseline.md` §⑦「数据自愈现状核对（T14）」的两个缺口。
> 基线：`feat/pc-local` @ 2-B 归档后的 HEAD（**开工前确认 2-B 已归档**）。
> 定位：主进程数据保护逻辑 + 两个用户入口（索引丢失 / 索引损坏）的重建向导 + 测试。不改 schema、不重做现有导入/备份/恢复主流程，不触碰原图。

---

## ① Why（为什么改）

批次 0 核对结论（§⑦）：

1. **没有完整性自检**：全仓 `src/` 无 `PRAGMA quick_check` / `integrity_check`——开库、备份前、恢复后都不验证；库文件损坏只能等 SQLite 抛 `database disk image is malformed`；损坏的自动备份会被当成好备份保留，甚至在 prune 时挤掉上一份好备份。
2. **没有重建路径**：`restoreBackup(zipPath, targetDir)` 只把库与缓存拷到**新目录**（换机场景）；「索引丢了但原图还在」时，欢迎页只能提示「打开图库后点刷新图库重建索引，但标签、评分等元数据无法恢复」；`xmp.ts` 只能对**已存在条目**合并 XMP，无法在 `library.db` 丢失时靠 XMP + 原图恢复星级、旗标、标签、备注。
3. **断电 / 误删无演练**：没有针对「损坏」「索引丢失」的可验证流程。

本 change 补齐三件事：**打开前自检、备份可靠性验证、从备份 / XMP 重建索引向导**——把「索引没了，几年的标签评分全没了」降级为「几分钟恢复」。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/selfheal.ts`（超过 350 非空行则拆多个新文件，如 `selfheal/*.ts`，每个 ≤350 非空行） | 核心逻辑：`checkIndexFile(libraryDir)`（对 `library.db` 做 `PRAGMA quick_check(1)`）、`verifyBackupArchive(zipPath)`、`restoreIndexFromBackup(zipPath, libraryDir)`、`rebuildIndexFromXmp(libraryDir, onProgress)`、`listBackups()`（自动备份目录）+ `registerSelfHealIpc()`。**复用** `backup.ts` / `xmp.ts` 的 `readSidecar` / `applySidecarToItem` / `resolveIndexDir` / `openLibrary` / `syncLibrary` 等现有导出；不改它们 |
| **新增 IPC**（在 `selfheal.ts` 内注册，`ipc.ts` 只加 1 行 `registerSelfHealIpc()`） | `heal:backups`（→ `HealBackupInfo[]`：自动备份候选）、`heal:restore`（`{ zipPath }` → `HealRestoreReport`）、`heal:rebuild`（`{ libraryDir }` → `HealRebuildReport`，期间推 `heal:progress` 事件）、`heal:reset`（`{ libraryDir }` 保留损坏文件并新建空库）；事件 `heal:progress`（`{ phase: 'backup' \| 'scan' \| 'xmp' \| 'done', done, total }`）。通道只服务本机 UI，不联网 |
| `src/main/ipc.ts` | ① `library:open` 在 `openLibrary(dir)` **之前**调用完整性检查：若 `library.db` 存在且 `quick_check` 非 ok（或打开抛 malformed / not a database）→ **抛 `Error('INDEX_CORRUPT: …')`**（不调用 `openLibrary`、不改任何文件）；② 注册 `registerSelfHealIpc()`。（`ipc.ts` 属行数快照文件：**非空行不增**，须等量删减注释/合并短行） |
| `src/main/scheduler.ts` | 自动备份成功后调用 `verifyBackupArchive` 验证该 zip：通过才 `prune`；失败则 `log.warn` + 删除该坏快照 + **不执行 prune**（保留上一批好备份） |
| `src/main/backup.ts` | `restoreBackup(zipPath, targetDir)` 入口前校验 zip（可读 + meta 兼容 + `library.db` `quick_check` 通过），不通过抛清晰错误且不写目标目录；`createBackup` 行为不变 |
| `src/shared/types.ts` · `src/preload/index.ts` | 新增类型（`HealBackupInfo` / `HealRestoreReport` / `HealRebuildReport` / `HealProgress`）与 preload 方法（`healBackups` / `healRestore` / `healRebuild` / `healReset` / `onHealProgress`）。两者均属快照文件：**非空行不增**（等量删减 / 合并） |
| **新增** `src/renderer/src/components/SelfHealDialog.tsx`（≤350 非空行；复杂可拆 `components/selfheal/*` 子组件） | 自愈向导（`role="dialog"` + `useModalFocus` 或等价焦点管理）：顶端说明当前状况（索引损坏 / 索引丢失 / 手动修复）；三选：**从备份恢复**（列 `heal:backups` 候选 + 「选择其他备份文件…」→ 主进程文件对话框）、**用 XMP 重建**（选择原图文件夹，默认库目录）、**保留损坏文件并新建空库**；进度（扫描 / 应用 XMP）与结果报告（恢复了多少照片 / 多少张用了 XMP / 失败数）；完成后回调 `onRecovered(libraryDir)` 重新打开图库 |
| `src/renderer/src/components/Welcome.tsx` | ① `index-missing` 状态（现有 notice 卡片）追加两个按钮：**「从备份恢复…」「用 XMP 重建索引…」**→ 打开 `SelfHealDialog`（默认对应模式）；② 打开图库失败且错误消息以 `INDEX_CORRUPT:` 开头 → 显示「索引已损坏」说明卡片 + 「修复索引…」按钮（打开 SelfHealDialog，默认「从备份恢复」）；③ 修复成功后走既有 `onReady(dir)` 进入图库。（`Welcome.tsx` 属快照文件：**非空行不增**） |
| `src/renderer/src/App.tsx` | **不改**。`library:open` 的错误在欢迎页内部 catch 处理；若必须触碰 App.tsx，同样只能等量置换、非空行不增 |
| `tests/**` · 新增 `src/main/selfheal.test.ts`（必要时另拆 `.sql.test.ts`，每个 ≤350） | 覆盖：quick_check 检出损坏 / 正常通过；`verifyBackupArchive` 正常 / 坏 zip / 坏库 / meta 不合法；`restoreIndexFromBackup` 正常恢复 + 旧文件保留 + 校验失败回滚；`rebuildIndexFromXmp` 报告计数 + 星级/旗标/备注/标签/参考片恢复 + 无 XMP 照片也入库 + 不改 XMP；已有 325 用例不删不跳过 |
| `tests/visual/baseline/` | **预期 6 场景 0 差异**（默认态无新元素；index-missing 与损坏态不在 6 个截图场景内）。若 `01-welcome` 变异：须查明是否为默认态新增元素，按「只接受预期、逐张归因」处理，不盲目更新 |

**明确不做（硬边界）**：

- **不改 `CURRENT_SCHEMA`（仍 9）、无迁移步骤、不改表结构**；不新增 npm 依赖；不引入新库。
- **不触碰原图**：自愈全程对原图与 `.xmp` 只读；不写 XMP（即使「启用写入 .xmp」开启也不写）；不移动/改名/删除原图。
- **不改 `src/main/db.ts`（777）、`src/main/importer.ts`（1014）、`src/main/repo.ts`（1503）、`src/main/xmp.ts`（466）、`src/main/settings.ts`（408）**（快照文件，调用其现有导出即可）。
- 不改既有 `createBackup` 产出结构（zip 内 `library.db` + `meta.json`；`app: 'photocoffer'` 兼容标记不动）；不改 `library:backup` / `library:restore` 的既有语义（`library:restore` 换机到新目录的行为不变，仅加校验）。
- 不改导入器 / 同步 / 对账 / 缩略图生成逻辑（复用之）。
- 不改既有 `agent` / `llm` / `settings` 逻辑；不新增设置项或设置键（自愈不落设置，不需要开关）。
- 不新建 `v*` tag、不 push、不归档；不做发布相关变更。

---

## ③ 目标口径（施工核对表）

### 3.1 打开前完整性检查（`checkIndexFile`）

- 触发点：`ipc.ts` 的 `library:open` handler 在 `openLibrary(dir)` 之前调用；若 `join(indexDir, 'library.db')` 不存在（新库 / index-missing）→ 直接通过（不阻断现有「打开缺索引目录 → 新建空库」流程）。
- 检查：用 `better-sqlite3` 只读方式打开该文件（如 `new Database(file, { readonly: true, fileMustExist: true })`），执行 `PRAGMA quick_check(1)`；结果 `ok` 通过；`quick_check` 返回非 `ok` 行、或打开/执行抛出任何错误（`database disk image is malformed` / `file is not a database` 等）→ 判定**损坏**。
- 损坏行为：`throw new Error('INDEX_CORRUPT: 图库索引已损坏（' + 简要原因 + '）')`；**不调用 `openLibrary`、不改文件、不自动修复**。渲染层（Welcome）用 `String(message).startsWith('INDEX_CORRUPT')` 识别并展示修复入口。
- 通过时记录耗时日志（`log.info('db', '索引完整性检查通过', { ms })` 或同风格）；不在 UI 展示。
- 检查不通过任何写入；`lib:last`、启动流程等其它路径如触发 open 也遵循同一 `library:open` 逻辑（核对 `openLibrary` 调用点：`library:open` 必查；`library:create` 新库无需；其它入口如存在也须接入同一 helper）。
- 不在 `db.ts` 内改（快照不可增行）。

### 3.2 备份可靠性验证（`verifyBackupArchive`）

- 输入 zip 路径 → 返回 `{ ok: true }` 或 `{ ok: false, reason: string }`（或抛错，由调用方统一处理）：
  1. zip 可读，条目含 `library.db` 与 `meta.json`；
  2. `meta.json` 可解析，`app` 属兼容列表（`photocoffer` / `lunaris` / `image-nest` / `framepick` 等既有恢复兼容集），`format === 1`，`userVersion` 为数字且 `≤ CURRENT_SCHEMA`（不拒绝旧版备份）；
  3. 把 `library.db` 解到系统临时目录 → `PRAGMA quick_check(1)` = `ok`；结束后删除临时文件（用 `try/finally`）。
- 自动备份（`scheduler.ts`）：`createBackup` 返回后立即验证：
  - 通过 → `prune`（既有保留 N 份逻辑不变）；
  - 失败 → `log.warn`、删除刚生成的那份 zip、**不执行 prune**，旧备份原样保留、`onResult` 回报失败原因。
- 手动恢复入口（`library:restore` → `backup.ts::restoreBackup`）：恢复前用同一验证；不通过则抛中文可读错误（如「备份文件校验失败：…」），**不写目标目录**。
- 验证失败绝不修改或删除既有好备份。

### 3.3 从备份恢复索引（`restoreIndexFromBackup(zipPath, libraryDir)`）

用途：`library.db` 损坏或丢失、原图目录还在 → 用备份里的 `library.db` 恢复索引到**原库的索引目录**（`resolveIndexDir(libraryDir)`；索引可能被 relocated，需用该解析）。

步骤（每步失败都要能回滚到调用前状态）：

1. `verifyBackupArchive(zipPath)` 不通过 → 抛错返回（不动任何文件）；
2. 保留旧文件：`indexDir` 中已存在的 `library.db`、`library.db-wal`、`library.db-shm` 逐个 rename 为 `library.db.corrupt-<YYYYMMDD-HHmmss>`（同后缀 `-wal` / `-shm`；同名已存在时加序号）；记入 `keptFiles`；
3. 从 zip 解出 `library.db` 到 `indexDir/library.db`（先写临时名再 rename）；
4. 对新文件做 `quick_check(1)` 通过校验（应已通过 verify，再次确认）；
5. 返回 `HealRestoreReport { ok: true, keptFiles: string[], source: zipPath }`；
6. 任一步失败：删除新写入文件、把 retained 文件改回原名、抛错（`ok: false` 语义或异常，由 UI 显示）。

- 不还原 `thumbnails/`、`previews/`（按需生成）；**不触碰原图**；旧损坏文件保留给用户（说明文案提示可自行删除）。
- 恢复后由上层（向导 onRecovered）重新调用 `library:open`（此时 `quick_check` 通过）→ 正常进入图库。

### 3.4 从 XMP 重建索引（`rebuildIndexFromXmp(libraryDir, onProgress)`）

用途：没有可用备份、但原图 + 同名 `.xmp` 在。产出新索引，恢复**人写的判断**。

步骤：

1. 保留旧文件：与 3.3 第 2 步相同（`library.db` / `-wal` / `-shm` → `.corrupt-<stamp>`）；
2. 建新库：调用 `openLibrary(libraryDir)`（旧库已移走 → 走新库路径；如上层已决定不保留旧文件也按此流程）；
3. 扫描原图入库：**复用现有「刷新图库」扫描能力**（`syncLibrary`，`src/main/sync.ts`，按其现有参数/回调调用；若其依赖 watcher / 当前库状态，按实际调整调用顺序；**不得修改 `importer.ts` / `repo.ts`**）——把目录里的照片收进 `items`（含缩略图按需生成逻辑；不要求扫描时生成全部缩略图）；
4. 逐张应用 XMP：遍历新库里的 items → 计算同名 `.xmp`（复用 `xmp.ts` 的 `readSidecar(filePath)` 约定）→ 有则 `applySidecarToItem(itemId, data, true)`（`overwrite=true`：以 XMP 为准写回 `rating` / `flag` / `note` / `reference` / `keywords`→标签 / `hierarchical`→层级标签）；无 XMP → 仅入库；
5. 进度：`onProgress({ phase: 'scan' | 'xmp' | 'done', done, total })` → 主进程通过 `heal:progress` 推给窗口（节流可选，如每 ≥50 张或每 200ms 一次）；
6. 返回 `HealRebuildReport { scanned, xmpFound, xmpApplied, xmpFailed }`（字段语义在 spec 中固定）；
7. **只读**原图与 XMP（不写、不改、不移动）；不恢复 AI 评分、AI 建议、AI 分类、语义向量、`llm_cache`、选片数据、缩略图文件（按需重建）——UI 报告与说明中明示「AI 评分与建议等不会恢复」。

### 3.5 保留损坏文件并新建空库（`heal:reset`）

- 把现有 `library.db`（及 `-wal`/`-shm`）rename 为 `.corrupt-<stamp>` 后调用 `openLibrary(libraryDir)` 新建空库 → 可用「刷新图库」重建 items（无元数据）。返回报告（含 keptFiles）。

### 3.6 入口与 UI（`SelfHealDialog` + `Welcome.tsx`）

- **索引丢失**（`index-missing`，现有 notice 卡片）：原文案保留并追加两个按钮「从备份恢复…」「用 XMP 重建索引…」→ 打开 `SelfHealDialog`（分别默认停在「从备份恢复」与「用 XMP 重建」）。
- **打开失败 · 索引损坏**（Welcome 内 catch 到 `INDEX_CORRUPT:` 前缀）：显示危险色卡片「图库索引已损坏」+ 说明「原图没有动。可以先从备份恢复索引，或用原图和 XMP 重建。」+「修复索引…」按钮 → 打开 `SelfHealDialog`（默认「从备份恢复」）。不再只显示原始 SQLite 错误。
- `SelfHealDialog`（`role="dialog"`；`useModalFocus`；Esc 关闭；不强制不能关）：
  - 顶栏模式说明（损坏 / 丢失 / 手动）；
  - 三个选项区（单选或分段切换）：
    1. **从备份恢复**：默认列出 `heal:backups`（最近的自动备份：文件名、时间、大小；空则提示「没有找到自动备份」）；「选择其他备份文件…」→ 主进程文件选择对话框（`dialog.showOpenDialog` zip 过滤）→ 选中后恢复；按钮「恢复索引」；
    2. **用 XMP 重建**：显示将扫描的图库文件夹（默认当前库目录；可选其他文件夹）→「开始重建」→ 进度（阶段 + x/y）→ 完成报告；
    3. **保留损坏文件并新建空库**：按钮「新建空库」（二次确认文案说明：旧索引将改名为 `.corrupt-…` 保留，照片不会动，之后可点「刷新图库」重建）；
  - 完成任一操作 → 调 `onRecovered(libraryDir)`（Welcome 走既有 `onReady` 进入图库）；
  - 错误用 `explainError` 显示；
  - 文案不得出现旧品牌名；不得承诺「恢复 AI 评分 / 语义索引 / 缩略图」。
- **不改 App.tsx**；`Welcome.tsx` 只加最小接线（非空行不增）。

### 3.7 边界与不变式

- 无 schema 变更（`CURRENT_SCHEMA = 9` 不动）；无新依赖；不联网。
- 原图与 XMP **只读**；所有替换前先保留旧库文件（`.corrupt-<stamp>`）；失败回滚。
- 新文件 ≤350 非空行；快照文件（`ipc.ts` 1601 / `preload/index.ts` 366 / `types.ts` 1308 / `Welcome.tsx` 439 / `db.ts` 777 / `importer.ts` 1014 / `xmp.ts` 466 / `repo.ts` 1503 / `settings.ts` 408）**非空行不增**；其中 `db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` 不改。
- 备份 zip 结构与 `app: 'photocoffer'` 标记不动；恢复兼容列表不缩。

---

## ④ Acceptance Criteria（验收标准 · 12 条）

1. **完整性检查**：`grep` 到 `quick_check`；正常库 `library:open` 通过并在日志记录耗时；把临时库 `library.db` 截断/写坏后 `library:open` 抛出以 `INDEX_CORRUPT` 开头的错误（单测覆盖），且不改动文件；新库/无 `library.db` 目录不受影响（现有 `library:create` / index-missing 流程）。
2. **备份验证**：`verifyBackupArchive` 对正常备份 ok；对坏 zip / 缺 `meta.json` / `format` 非 1 / `userVersion > CURRENT_SCHEMA` / 坏 `library.db` 返回失败并给原因；`scheduler` 自动备份失败时不保留坏快照、不 prune 旧备份（单测/代码评审）；`restoreBackup` 对坏备份拒绝且**不写目标目录**。
3. **从备份恢复**：`restoreIndexFromBackup` 成功后（同一临时库演练）原 items / 星级 / 标签 / 备注都在；旧文件被改名保留为 `library.db.corrupt-<stamp>`；校验失败时回滚（原文件仍在原位、无半成品）；原图目录无任何改动。
4. **XMP 重建**：在有若干图片 + 同名 `.xmp` 的临时目录演练：重建后 `items` 数 = 图片数；`rating / flag / note / reference / keywords / hierarchical` 从 XMP 恢复；无 XMP 的图片也入库；报告 `scanned / xmpFound / xmpApplied / xmpFailed` 数字正确；XMP 文件与图片 mtime/内容未变；AI 评分保持空。
5. **入口与向导**：Welcome 的 index-missing 状态出现「从备份恢复…」「用 XMP 重建索引…」；`INDEX_CORRUPT:` 错误显示损坏说明卡片 + 「修复索引…」；`SelfHealDialog` 三模式可用（备份列表 / 选 zip / 重建进度 / 结果报告 / 新建空库二次确认）；完成后进入图库；失败走 `explainError`。
6. **零越界**：`git diff` 不含 `db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx`（若 App 不得已改动需回报并等量置换）；无 schema 变更；无新依赖；`package-lock.json` 无 diff；不联网。
7. **行数与守卫**：`npm run check:architecture` 全绿（R1–R4）；`ipc.ts` / `preload/index.ts` / `types.ts` / `Welcome.tsx` 非空行不增（交付说明列前后数字）；新文件每个 ≤350 非空行；`--snapshot` 如有下调只降不升。
8. **测试**：新增 `selfheal*.test.ts`（≥8 个用例）覆盖 1–4；`npm test` 全过，文件 ≥56 / 用例 ≥333（≥55/≥325 且增加），不删不跳过已有断言。
9. **演练记录**：交付说明写入演练步骤与结果：临时库建库 → 打标签/评级/备注 → `library:backup` 自动备份一份 → ① 删除 `library.db` 后「从备份恢复」→ 数据恢复；② 弄坏 `library.db` 后 `library:open` 报 `INDEX_CORRUPT` → 「用 XMP 重建」（先导出 XMP）→ 星级/标签/备注恢复；原图与 XMP 无改动（mtime/哈希为证）。
10. **视觉回归**：`npm run check:screenshots` 6 场景 0 差异（预期；若 `01-welcome` 有变化必须查明是否为默认态新增元素并逐张归因后再决定）；`npm run build` 通过。
11. **文案与体验**：新增文案无旧品牌名；无「恢复 AI 评分 / 语义索引 / 缩略图」等越界承诺；损坏/丢失/失败提示可读；进度与报告数字准确。
12. **交付记录**：一个 change 一个 commit（消息注明「批次 2-C」）；不建 `v*` tag、不 push、不归档；回报 commit hash、改动文件、各快照文件非空行前后对比、演练记录、测试与守卫结果。

---

## ⑤ 与宪章的对应

- I 边界透明：自愈全程本机操作、不联网；损坏与恢复过程向用户如实说明。
- II 用户数据：原图与 XMP 只读；旧索引文件保留（`.corrupt-<stamp>`）不静默删除；恢复失败回滚。
- III 迁移：无 schema 变更、无迁移步骤；旧备份兼容列表沿用。
- IV 验证：单测覆盖损坏/验证/恢复/重建；演练记录；守卫全绿。
- V 本地优先：零新增依赖；无云服务。
