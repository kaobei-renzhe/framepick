# Delta 规格 · data-recovery（harden-reliability）

> 变更类型：MODIFIED（仅备份写入失败时的清理语义）。完整当前事实见 `openspec/specs/data-recovery/spec.md`。
> 状态：待施工（批次 5-D）。备份包结构、`verifyBackupArchive` / `restoreBackup` / 自愈流程与 `app:'photocoffer'` 兼容标记均不变。

---

## MODIFIED Requirements

### Requirement: 备份创建失败时清理半截 zip（`src/main/backup.ts` · `createBackup`）

- 原：`createBackup` 创建 `ZipWriter(targetZip)` 后顺序 `addFile('library.db', …)` / `addFile('meta.json', …)` / 可选缓存 / `finish()`；中途 `writeSync` 抛错（磁盘满等）时**不关闭 fd、不删除半截 `targetZip`**，只由 `finally` 删除 `tempDb`。
- 新：`writer` 的 `addFile` / `finish` 抛错时：`writer.abort()`（关闭 fd，`ZipWriter.abort` 见 `reliability` 域）→ `try { rmSync(targetZip, { force: true }) } catch { /* 清理失败不掩盖原始错误 */ }` → 原样重新抛出错误；成功 `return { path: targetZip, size: statSync(targetZip).size }` 与 `finally` 删 `tempDb` 不变。
- 影响：调度器（`scheduler.ts`，不改）在 `createBackup` 抛错时走 `{ ok:false, error }`、`lastRunAt` 不更新、旧备份不被 prune（原语义）；磁盘满时重复重试不再在备份目录堆积坏 zip。

#### Scenario: 写 zip 中途失败

- **WHEN** `createBackup(target, false)` 写 zip 中途抛错（如 `ENOSPC`）
- **THEN** `target` 不存在（半截 zip 已删、fd 已关）；`tempDb` 已删；错误抛出给调用方；既有成功备份与 `restoreBackup` 行为不变

---

## ③ 判定 / 验收（本 change 增量 · 待验收勾选）

- [ ] `createBackup` 写失败路径为 `abort()` → `rmSync(target, { force: true })` → 重抛；成功路径 0 行为变化；`backup.ts` 189 → ≤205 非空。
- [ ] `zip.test.ts`（≥3）验证 `abort()` / `finish()` 关闭句柄后可删文件；`selfheal.test.ts` / `backup.test.ts` 既有用例不回归。
