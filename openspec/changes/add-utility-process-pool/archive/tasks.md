# 施工单 · add-utility-process-pool（批次 3-B：重活 worker 化——utilityProcess 进程池）

> ⚠️ **待施工（Trae）**。开工前读 `AGENTS.md`、`openspec/project.md`、本 change `proposal.md`（§② 硬边界、§③ 口径）与 `platform-packaging` delta。
> 基线：HEAD = **3-A 归档后的 commit**（开工前确认 3-A 已归档、工作区干净）。
> 原则：**只做进程池 + 迁移嵌入计算 + 两个纯函数任务**；不改对外 IPC / 类型 / 业务逻辑 / schema / 依赖；worker 只算不写库。
> 行数红线：`embeddings.ts`（快照 531）非空行**只许降**；新文件每个 ≤350 非空行；`ipc.ts` / `preload` / `types.ts` / 渲染层不动。

---

## ⓪ 开工确认

- [ ] **T1 · 基线登记**：确认工作区干净、HEAD = 3-A 归档点；记录 `src/main/embeddings.ts` 当前非空行（531）与 `indexEmbeddings` 的结构（ONNX 推断发生的位置）；跑一次 `npm run test` 与 `check:architecture` 留底；跑一次 `check:screenshots` 确认 10 场景 0 差异。完成条件：不改代码。

## ① 进程池核心（`src/main/workerpool/`）

- [ ] **T2 · `protocol.ts`**：消息类型 `RunRequest { type:'run', id, task, payload }`、`CancelRequest { type:'cancel', id }`、`ProgressMsg { type:'progress', id, done, total }`、`ResultMsg { type:'result', id, result }`、`ErrorMsg { type:'error', id, message }`；`TaskName = 'embed' | 'quality' | 'similarity'`；`AbortError` 判别方式（如 `err.name = 'AbortError'`）。完成条件：类型可被 pool / worker / tasks 共用。
- [ ] **T3 · `pool.ts`**：`createPool({ size?, fork? })` 与单例 `getPool()`（惰性）：
  - 默认 `size = Math.max(2, Math.min(4, os.cpus().length - 1))`；`fork` 默认 `utilityProcess.fork(workerPath)`（可注入 fake 供测试）；
  - `run(task, payload, { signal?, onProgress? })`：FIFO 队列；有空闲 worker 派发；进度转发；结果显示/错误；
  - 取消：`signal` abort → 排队中直接移出并 reject（`AbortError`）；已派发 → post `cancel` 给 worker，任务 reject，worker 后续 result 丢弃；
  - worker 意外退出：其 in-flight 任务全部 reject（含「worker 退出」字样）；池自动补新 worker；
  - `dispose()`：幂等，拒绝未完成、kill 所有 worker；`workerPath` 解析（`join(__dirname, 'compute-worker.js')` 或等价）。
  - 完成条件：`workerpool/pool.test.ts` 全过（见 T10）。
- [ ] **T4 · `worker.ts`**：`utilityProcess` 入口：`process.parentPort.on('message')` 收 `run/cancel`；任务处理器表（`embed` / `quality` / `similarity`）；`run` 期间发 progress（节流）；`result` / `error` 回传；`cancel` 尽量中断（检查取消标志，批次间/项间提前退出）。完成条件：build 后产物存在；作用域内无 Electron 窗口依赖。
- [ ] **T5 · `tasks/quality.ts`**：`laplacianVariance(gray: Uint8Array | number[], w, h): number`（纯函数）、`normalizeVariance(v): number`（0–100）、`measureSharpness(path, maxEdge=512): Promise<{score,method:'laplacian'}>`（sharp 解码灰度 → 计算）；公式与阈值说明写文件头注释。完成条件：单测通过（清晰 vs 强模糊可区分；1×1 / 全黑安全）。
- [ ] **T6 · `tasks/similarity.ts`**：`cosine(a, b)`、`clusterBySimilarity(items: Array<{id, vec}>, threshold): number[][]`（union-find；余弦 ≥ threshold 连边；维度不一致/空安全）；阈值不写死由调用方传。完成条件：单测通过。

## ② 迁移：CLIP 嵌入索引

- [ ] **T7 · `tasks/embed.ts` + `embeddings.ts` 改造**：
  - `embed` 任务：在 worker 内加载 `onnxruntime-node` + 模型（worker 生命周期缓存 session），对一批输入（图片/缩略图路径或像素 + 模型路径）做预处理 + `session.run` → 返回 `Array<{ id, vec: number[] | Float32Array }>`；错误原文回 `error`；
  - `embeddings.ts::indexEmbeddings`：保留签名、进度回调、取消（`cancelClipIndex` → abort）、写库（`appendClipVectors`/`clipSnapshotFile`）等**主进程编排**；把「推断」改为 `getPool().run('embed', …)`；
  - 查询侧（`searchByText` / `searchSimilar` 的单条推断）可留主进程（行为不变）；
  - **不改** `export` 签名；`clip:index` / `clip:index-progress` / 取消 IPC 不动。
  - 完成条件：`embeddings.ts` 非空行 ≤531；既有测试通过；`npm run typecheck` 通过。
- [ ] **T8 · 配置与退出清理**：`electron.vite.config.ts` main `input` 加 worker 入口（`compute-worker: resolve('src/main/workerpool/worker.ts')` → `out/main/compute-worker.js`）；`src/main/index.ts` 在退出（`before-quit`/`will-quit`）调用 `disposePool()`/`getPool().dispose()`；核对 `files: out/**/*` 已包含产物（不改 `package.json`）。完成条件：`npm run build` 后 `out/main/compute-worker.js` 存在；退出无残留子进程。

## ③ 测试、度量与回归

- [ ] **T9 · 现有索引回归**：核对语义索引链路（`clip:index` 启动 → 进度 → 完成 → `searchText`/`searchSimilar` 仍工作）；若仓库有 embeddings 测试/夹具确保全过；无则手动/脚本验证并记录。完成条件：结果写入交付说明。
- [ ] **T10 · 单测**：新增 `workerpool/pool.test.ts`（fake fork：FIFO、并发上限、进度转发、错误传播、排队取消、已派发取消、崩溃 reject + 补 worker、dispose）、`tasks/quality.test.ts`、`tasks/similarity.test.ts`（合计 ≥15 用例）；`npm test` 全过且总数只增不减；不删不跳过既有断言。完成条件：测试数写入交付说明。
- [ ] **T11 · 心跳与耗时度量**：在「索引 500 张（或可用夹具）」期间，主进程侧 `setInterval(50ms)` 记录 max gap（迁移前 vs 迁移后），以及耗时；写入交付说明（仅记录，不设门槛）。完成条件：数据在交付说明。
- [ ] **T12 · 守卫与全套回归**：`npm run check:architecture` 全绿（`embeddings.ts` 只降；`--snapshot` 如有下调核对无上调）；`npm run typecheck`、`npm test`、`npm run check:contrast`、`npm run check:ui-guards`、`npm run check:icon`、`npm run check:screenshots`（**10 场景 0 差异**）、`npm run build` 全过。`git status` 干净。完成条件：输出写入交付说明。
- [ ] **T13 · 交付**：交付说明列出 commit hash、改动文件、`embeddings.ts` 非空行前后、新增文件与行数、池行为要点、心跳/耗时对比、测试与守卫输出、`out/main/compute-worker.js` 确认、退出清理验证；一个 change 一个 commit（消息注明「批次 3-B」）；不建 `v*` tag、不 push、不归档。

---

## 施工边界（本 change 内不允许）

- 不改 `src/preload/**`、`src/shared/types.ts`、`src/main/ipc.ts`（零新 IPC）；不改 `src/renderer/**`（无 UI 变化；截图 10 场景 0 差异）。
- 不改 `embeddings.ts` 的导出签名与查询侧行为；worker 不碰 SQLite（只算不写库）；不改数据库 schema / 设置键 / 依赖 / `package-lock.json`。
- 不做 3-C（挑片分析编排 / 报告卡 / 挑片台）；不做导出 / 备份的 worker 化。
- `embeddings.ts` 非空行只许降；新文件 ≤350 非空行；其它快照文件不动。
- 不删除 / 修改既有测试断言（只新增）；不建 `v*` tag、不 push、不归档。
