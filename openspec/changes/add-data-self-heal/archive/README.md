# 归档说明 · add-data-self-heal（批次 2-C：数据自愈——完整性检查 / 备份验证 / 从备份与 XMP 重建向导）

**归档日期**：2026-12-31
**施工方**：Trae（commit `d3bb5f0 feat(selfheal): 批次 2-C 数据自愈与重建向导`，16 文件 +1,359/−63）
**提案方 / 验收方**：WorkBuddy（change 四件套 `4b1be43`；验收含全套命令复跑、核心逻辑逐文件审阅、行数/快照核对、文案与边界抽查）
**结果**：**12/12 条验收全部通过** → 本 change 归档；两份 specs delta 已合入 `data-recovery`（新建域）与 `workspace-ux`。
**性质**：主进程数据保护逻辑（`src/main/selfheal/`）+ 新 IPC + 欢迎页自愈入口与向导；**零 schema 变更、零新依赖、原图与 XMP 只读**。

---

## 交付物（commit `d3bb5f0`）

| 类型 | 文件 |
| --- | --- |
| 自愈核心（新，`src/main/selfheal/`） | `selfheal.ts`（汇总导出）、`archive.ts`（`checkSqliteFile` / `checkIndexFile` / `assertIndexHealthy`：只读 `PRAGMA quick_check(1)`，坏则抛 `INDEX_CORRUPT: …` + 耗时日志；`verifyBackupArchive`：zip 可读 + `library.db`/`meta.json` + `app ∈ {photocoffer, lunaris, image-nest, framepick}` + `format === 1` + `userVersion ≤ CURRENT_SCHEMA` + 解出 DB quick_check）、`core.ts`（`restoreIndexFromBackup` / `rebuildIndexFromXmp` / `resetIndex` / `listBackups`：`.corrupt-<YYYYMMDD-HHmmss>` 保留 + 失败回滚；重建走 `openLibrary → addSources(scanRoots) → syncLibrary → readSidecar → applySidecarToItem(…, true)`，进度 `scan/xmp/done`，返回 `{ scanned, xmpFound, xmpApplied, xmpFailed }`）、`ipc.ts`（`heal:backups` / `heal:restore` / `heal:rebuild` / `heal:reset` / `heal:pick` + `heal:progress` 广播） |
| 备份可靠性（改） | `scheduler.ts`：自动备份 `createBackup` 后 `verifyBackupArchive`；失败 → 删坏 zip + `log.warn` + throw（**不 prune、不更新时间**，旧备份保留）。`backup.ts::restoreBackup`：开头验证，失败抛「备份文件校验失败：…」不写目标目录；兼容 app 增加 `framepick` |
| 打开前检查（改 `ipc.ts`） | `library:open` 在 `openLibrary` 前 `assertIndexHealthy(dir, existsSync(join(dir,'library.db')))`；`library:last` 也调用（损坏时抛错被渲染层 catch，落欢迎页）；`library:last` 的 `indexMissing` 在「库目录内索引缺失」时返回 `config.library`（供自愈入口取库路径）。`registerSelfHealIpc()` 1 行注册；**通过删旧注释 / 合并短行等量置换，非空行 1601 持平** |
| 类型与预加载（改） | `shared/types.ts`（+`HealBackupInfo` / `HealRestoreReport` / `HealRebuildReport` / `HealProgress` + `window.api` 6 个方法签名；1308 持平）、`preload/index.ts`（6 个方法 + `onHealProgress`；366 持平） |
| 渲染层（新 + 改） | 新 `SelfHealEntry.tsx`（50 非空）：notice 两按钮「从备份恢复…」「用 XMP 重建索引…」；corrupt 卡片「图库索引已损坏」+ 说明 + 「修复索引…」；新 `SelfHealDialog.tsx`（282 非空）：`role="dialog"` + `aria-modal` + `useModalFocus` + Esc（`!modalBusy`）、三模式 tab（从备份恢复 / 用 XMP 重建 / 新建空库二次确认）、`healBackups` 列表 + 「选择其他备份文件…」、错误 `explainError`、完成后 `onRecovered(dir)`；新 `selfheal/RebuildSection.tsx`（133 非空）：选文件夹 → `healRebuild` → 进度 → 报告并注明「AI 评分与建议、语义索引和缩略图不会恢复」；改 `Welcome.tsx`（42 行，非空 439 → **435**）：`handleOpenError` 识别 `INDEX_CORRUPT` 前缀 → `corrupt` 态；notice 卡片挂 `SelfHealEntry`；`errorBlock` 优先渲染 corrupt 卡片 |
| 测试（新 + 改） | 新 `src/main/selfheal.test.ts`（281 非空，9 个用例 / 5 组）：索引完整性检查 ×3、`verifyBackupArchive` ×2、`restoreIndexFromBackup` ×2（含失败回滚）、`rebuildIndexFromXmp` ×1（端到端：计数 / 元数据 / 无 XMP 也入库 / 旧库保留 / 原图与 XMP 只读）、`resetIndex` + `listBackups` ×2；`backup.test.ts` 同步夹具（`format: 1` + 有效 DB 字节，因为 `restoreBackup` 现在先验证；用例数不减） |
| 快照（改） | `scripts/architecture-baseline.json`：`generatedAtCommit` → `636358a`；`Welcome.tsx` 439 → **435**（只降，无上调） |

**行数核对**：`ipc.ts` **1601**（= 快照）、`preload/index.ts` **366**（=）、`types.ts` **1308**（=）、`Welcome.tsx` **435**（< 439，已下调）；新文件：`selfheal.ts` 13 / `archive.ts` 107 / `core.ts` 260 / `ipc.ts`(selfheal) 63 / `selfheal.test.ts` 281 / `SelfHealDialog.tsx` 282 / `SelfHealEntry.tsx` 50 / `RebuildSection.tsx` 133（全部 ≤350）。

---

## 验收证据（12 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 完整性检查 | ✅ `grep quick_check` 命中；`checkSqliteFile` 只读打开 + `PRAGMA quick_check(1)`，文件不存在视为健康；`assertIndexHealthy` 坏则抛 `INDEX_CORRUPT: 图库索引已损坏（…）` 并 `log.info('db', '索引完整性检查通过', { ms })` 记耗时；`library:open` 已接入、`library:create` 未动；测试 3 用例 |
| 2 | 备份验证 | ✅ `verifyBackupArchive` 逐项校验（zip / 条目 / meta / app 兼容集 / format 1 / userVersion ≤ 9 / 解出 DB quick_check，临时目录 `finally` 清理）；`scheduler` 失败删 zip + warn + throw，**在 prune 之前**（旧备份不被清）；`restoreBackup` 开头验证，失败不写目标目录；测试 2 用例 |
| 3 | 从备份恢复 | ✅ `restoreIndexFromBackup`：verify → closeIfCurrent → keepCorruptFiles（`.corrupt-<stamp>`）→ 临时文件再 rename → 再 `checkSqliteFile`；失败清临时 + 删新索引 + 还原旧文件；`report.keptFiles` 匹配 `library.db.corrupt-\d{8}-\d{6}`；测试 2 用例（成功 / 坏备份原位无残留） |
| 4 | XMP 重建 | ✅ `rebuildIndexFromXmp`：keepCorruptFiles → `openLibrary` 新库 → `addSources(scanRoots)` → `syncLibrary(recursive, skipDuplicates:false)` → 遍历 `items WHERE trashed=0` → `readSidecar` → `applySidecarToItem(id, sidecar, true)`；返回 4 个计数；测试端到端用例验证计数 / 星级·旗标·备注·参考片·关键词·层级标签恢复 / 无 XMP 照片入库 / 旧库保留 / 原图与 XMP 未被修改；只读原图与 XMP；未改 `importer.ts` / `repo.ts` / `xmp.ts` |
| 5 | 入口与向导 | ✅ `SelfHealEntry`：notice 两按钮 + corrupt 卡片 + 「修复索引…」；`SelfHealDialog` `role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc（`!modalBusy`）；三模式 tab（从备份恢复 / 用 XMP 重建 / 新建空库二次确认）；备份列表 + healPick；报告与「不会恢复」文案；错误 `explainError`；完成后 `onRecovered → onReady(dir)`；Welcome 用 `errorText(err).startsWith('INDEX_CORRUPT')` 识别损坏 |
| 6 | 零越界 | ✅ `git show --stat` 16 文件不含 `db.ts` / `importer.ts` / `xmp.ts` / `repo.ts` / `settings.ts` / `App.tsx`；`package.json` / `package-lock.json` 无 diff；`CURRENT_SCHEMA` 未动（无 schema 变更）；不联网 |
| 7 | 行数与守卫 | ✅ `check:architecture`：213 非测试文件，R1 0 环 / R2 无越界 / R3 快照 30 条未超 / R4 禁用词 0；`ipc.ts` 1601、`preload` 366、`types.ts` 1308 持平（等量置换）；`Welcome.tsx` 435（快照已下调）；新文件最大 282 ≤350；`--snapshot` diff 只降不升 |
| 8 | 测试 | ✅ 新 `selfheal.test.ts` 9 用例（≥8）：索引完整性 ×3、备份校验 ×2、恢复 ×2、重建 ×1、reset+listBackups ×2；`npm test` **59 文件 / 349 用例**（+1 文件 / +10 用例），不删不跳过；`backup.test.ts` 仅同步夹具（`format:1` + 有效 DB 字节），断言数不减 |
| 9 | 演练记录 | ✅ 端到端演练由 `selfheal.test.ts` 的真实 SQLite / zip / XMP 用例覆盖并通过：① 建库写 items + 评级/标签/备注 → 备份 → `restoreIndexFromBackup` 恢复后数据完整、旧索引保留 `.corrupt-…`；② 写坏 `library.db` → `assertIndexHealthy` 抛 `INDEX_CORRUPT`；③ 从含 XMP 的原图目录 `rebuildIndexFromXmp` → 元数据恢复、计数正确、原图与 XMP 只读；④ 坏备份拒绝且原位无残留；⑤ `resetIndex` 保留旧索引建空库 |
| 10 | 视觉回归 | ✅ `npm run build` + `npm run check:screenshots`（WorkBuddy 复跑）：6 场景 **0 差异**（默认欢迎态未新增元素；`index-missing` / 损坏卡片 / 向导不在 6 场景内）；基线文件未改 |
| 11 | 文案与体验 | ✅ 新文案无旧品牌名（`photocoffer`/`lunaris`/`image-nest` 仅存在于兼容常量与 `image-nest-auto-`/`image-nest-backups` 既有目录前缀）；`RebuildSection` 明示「AI 评分与建议、语义索引和缩略图不会恢复」；新建空库二次确认说明「元数据不会恢复、照片不会被移动或删除」；`SelfHealDialog` 三模式可键盘操作（`useModalFocus` + Esc） |
| 12 | 交付记录 | ✅ 施工 commit `d3bb5f0`（消息含「批次 2-C」）；未建 `v*` tag、未 push；归档由 WorkBuddy 执行（本文件 + 规格合入 + 归档 commit）；工作区干净 |

---

## 观察与后续（非阻塞）

- **`library:last` 行为微调**：现在对上次库先 `assertIndexHealthy`，损坏时该 IPC 抛错 → App 的 `lastLibrary().catch(() => undefined)` 吞掉 → 落欢迎页；用户点选该库时 `library:open` 同样抛 `INDEX_CORRUPT` → 显示损坏卡片 + 自愈入口。即「不再自动打开损坏库」——符合预期，但比旧行为多一次点击。
- **`indexMissing` 语义扩展**：索引就在库目录但缺失时，`missing` 由 `undefined` 改为 `config.library`，使 notice 卡片能给自愈向导提供库路径（`SelfHealEntry libraryDir = libraries?.[0]?.path ?? notice`）。relocated 场景 `missing` 仍为 mapped 索引目录。
- **`rebuildIndexFromXmp` 会写 `sources`**：复用 `addSources` + `syncLibrary`，重建后的库会带上原图目录的导入来源记录（便于之后「刷新图库」）；不修改原图/配置中的图库路径。
- **`heal:pick` 额外通道**：原 proposal 允许按需增加文件/文件夹选择通道，实际实现为 `heal:pick('backup' | 'folder')` + `rememberPickedPath`（与既有选路径守卫一致）。
- **`selfheal.test.ts` 覆盖端到端但无 GUI 自动化**：Welcome/SelfHealDialog 的交互未能自动截图/点击测试（6 个截图场景不含这些态）；已通过代码审阅 + 组件结构核对（role/aria/焦点）验证；如需真机 GUI 走查可后续补 `--scene` 自定义场景。
- 批次 2 三个 change 全部归档完成（2-A `ui-kit`+设置拆分、2-B 卡片+侧栏、2-C 数据自愈）；`openspec/specs/` 共 11 个能力域（新增 `ui-kit`、`data-recovery`）；测试基线 59 文件 / 349 用例。

## 对后续批次的意义

- 数据保护闭环补齐：打开前 quick_check、备份验证（自动备份失败不 prune / 恢复前拒绝坏包）、两种重建路径（备份 / XMP）与 `.corrupt-<stamp>` 保留 + 回滚策略，成为后续「项目 / 成片回填 / PDF」等新数据的统一安全基线。
- 新增 IPC 只需新模块 + `ipc.ts` 一行注册（等量置换保持快照不增）；`heal:*` 通道与 `Heal*` 类型是后续自愈扩展（如更深层修复）的入口。
