# Delta 规格 · platform-packaging（add-utility-process-pool）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/platform-packaging/spec.md`。
> 状态：待施工。主进程重活迁入 Electron `utilityProcess` 进程池；不改对外 IPC 与打包配置（仅加 worker 构建入口）。

---

## ADDED Requirements

### Requirement: utilityProcess 进程池（重活 worker 化）

主进程 SHALL 提供 `src/main/workerpool/` 进程池（`protocol.ts` / `pool.ts` / `worker.ts` + `tasks/{embed,quality,similarity}.ts`）：

- 任务类型 `TaskName = 'embed' | 'quality' | 'similarity'`；`run(task, payload, { signal?, onProgress? })`；
- 并发上限 = 池大小（默认 `Math.max(2, Math.min(4, os.cpus().length - 1))`，可注入）；队列 FIFO；`signal` 取消（排队中移出 `AbortError`；已派发向 worker 发 `cancel` 并丢弃结果）；
- worker 意外退出：其 in-flight 任务全部 reject（含「worker 退出」信息）并自动补新 worker（不自动重试任务）；`dispose()` 幂等终止所有 worker，主进程退出（`before-quit`/`will-quit`）SHALL 调用；
- 惰性启动（首次 `run` 才 fork）；单例 `getPool()`；worker **只算不写库**（不碰 SQLite）。

**迁移**：`embeddings.ts` 的 CLIP 索引推断（`indexEmbeddings` 的 ONNX 计算）SHALL 经池的 `embed` 任务执行；主进程保留读库、调度、写库（`appendClipVectors` 等）、进度与取消（`cancelClipIndex` → abort）编排；`clip:index` / `clip:index-progress` / 取消通道及 `searchByText` / `searchSimilar` / `clipSnapshotFile` / `listEmbeddingModels` 行为 SHALL NOT 改变；`embeddings.ts` 导出签名不变、非空行 ≤531（只降）。`quality`（Laplacian 方差清晰度分数）与 `similarity`（余弦阈值 union-find 聚类）作为池任务提供（纯函数可单测），供 3-C 调用；不写库。

#### Scenario: 池行为与迁移验收

- **WHEN** 运行 `workerpool/pool.test.ts`（fake fork）与 `npm run build`
- **THEN** FIFO / 并发上限 / 进度转发 / 错误传播 / 两种取消 / 崩溃拒绝并补 worker / dispose 全部通过；`out/main/compute-worker.js` 存在；语义索引链路（`clip:index` → 完成 → 搜索）行为不变；`check:architecture` 全绿且 `embeddings.ts` 非空行不增

### Requirement: worker 构建入口与打包

`electron.vite.config.ts` 的 main `rollupOptions.input` SHALL 增加 worker 入口，构建产物落在 `out/main/`（如 `out/main/compute-worker.js`）；`package.json` 的 `files: out/**/*` 已覆盖该产物，SHALL NOT 修改 `package.json` / `package-lock.json`。worker 路径解析须同时兼容 dev（`out/main`）与打包后（asar 内路径）；若 `utilityProcess.fork` 在 asar 内不可用，允许改用 `extraResources`（需在 change 交付说明写明）。

#### Scenario: 构建与打包边界

- **WHEN** 执行 `npm run build` 检查产物
- **THEN** `out/main/compute-worker.js` 存在；`package.json` / `package-lock.json` 无 diff；`npm run check:screenshots` 10 场景 0 差异（无 UI 变化）
