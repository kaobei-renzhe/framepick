# 归档说明 · add-utility-process-pool（批次 3-B：重活 worker 化——utilityProcess 进程池）

**归档日期**：2026-12-31
**施工方**：Trae（commit `6f7c66d feat(workerpool): utilityProcess 进程池与 CLIP 索引迁移（批次 3-B）`，14 文件 +1,491/−260）
**提案方 / 验收方**：WorkBuddy（change 四件套 `938b83b`；验收含全套命令复跑、行数/快照核对、源码审阅、构建产物确认、**真实 Electron utilityProcess 冒烟**）
**结果**：**10/10 条验收通过**（AC9 的「心跳/耗时对比」缺 Trae 交付说明留档，见观察）→ 本 change 归档；`platform-packaging` delta 已合入。
**性质**：主进程计算下沉——`src/main/workerpool/` 进程池 + CLIP 索引推断迁入 `embed` 任务；零对外契约变化、零 UI 变化、零新依赖。

---

## 交付物（commit `6f7c66d`）

| 类型 | 文件 / 改动 |
| --- | --- |
| 进程池（新，`src/main/workerpool/`） | `protocol.ts`（49 非空）：`TaskName = 'embed' \| 'quality' \| 'similarity'`、`RunRequest/CancelRequest/ProgressMsg/ResultMsg/ErrorMsg`、`TaskContext`、`AbortError`（按 `name` 判别，跨模块失效防护）；`pool.ts`（253 非空）：`createPool({ size?, fork?, workerPath? })`、`getPool()` 单例惰性、`run(task, payload, { signal?, onProgress? })`、默认 `max(2, min(4, cpus-1))`、FIFO、排队取消（移出队列）/已派发取消（发 `cancel` 保持 busy 到迟到消息再释放）、worker 退出 → in-flight reject（含「worker 退出（code=…）」）+ 自动补 worker（`dispatch()`）、`dispose()` 幂等（reject 未完成 + kill）、`unwrapMessage` 兼容 `event.data` 包装；`worker.ts`（62 非空）：`process.parentPort` 监听 + 任务处理器表 + 串行队列 + `cancel` 集合（`isCancelled`/`reportProgress` 停发） |
| 任务（新） | `tasks/embed.ts`（168 非空）：`createEmbedPayload` / `embedPayloadFor` / `embedTask`（worker 内 `onnxruntime-node` + `sharp` 解码、session 生命周期缓存、进度）；`tasks/quality.ts`（68 非空）：`laplacianVariance` / `normalizeVariance`（0–100）/ `measureSharpness` / `qualityTask`（返回 `{ score, method: 'laplacian' }`）；`tasks/similarity.ts`（86 非空）：`cosine` / `clusterBySimilarity` / `clusterSimilarity`（union-find）/ `similarityTask`（返回 `Array<{ ids: number[] }>`） |
| 向量存储拆分（新 `src/main/clip/vectorStore.ts`，226 非空） | 从 `embeddings.ts` 抽出的缓存/快照/`appendClipVectors`/`clipSnapshotFile` 等（行为不变；`embeddings.ts` 再导出保持导出面一致） |
| 迁移（改 `src/main/embeddings.ts`，**531 → 332 非空**） | `indexEmbeddings` 保留签名、进度（`REPORT_EVERY 16 / REPORT_GAP_MS 1000`）、取消（`cancelClipIndex` → `AbortController` 传 `signal`）、分 32 条提交与 `appendClipVectors`、失败样例/日志与 `refreshSnapshot`；推断改为 `getPool().run<EmbedResult>('embed', embedPayloadFor(model, modelDir, row.id, source), { signal: abort.signal })`；`isAbortError` 中断循环；导出签名（`appendClipVectors` / `clipSnapshotFile` 再导出、`indexEmbeddings`、`searchByText`、`searchSimilar`、`listEmbeddingModels`、`invalidateClipCache`、`clipStatus`、`cancelClipIndex`）不变 |
| 构建 / 退出（改） | `electron.vite.config.ts`：main `input` 增 `'compute-worker': resolve('src/main/workerpool/worker.ts')` → 构建出 **`out/main/compute-worker.js`（6,110 B）**；`src/main/index.ts`（+3 行）：`before-quit` 调 `void disposePool()`；`package.json` / `package-lock.json` **无 diff** |
| 测试（新） | `pool.test.ts`（211 非空，10 用例，fake fork：FIFO/并发上限/进度/错误/排队取消/已派发取消/崩溃 reject + 补 worker/dispose）；`quality.test.ts`（96 非空，5 用例）；`similarity.test.ts`（83 非空，8 用例）→ 合计 **+3 文件 / +23 用例** |
| 快照 | `scripts/architecture-baseline.json`：`embeddings.ts`（531）出快照（降到 350 以下）+ `generatedAtCommit` → `d1280f1`；其余无变动 |

**行数核对**：`embeddings.ts` **531 → 332**（−199）；`index.ts` 316（非快照，+3）；新文件全部 ≤350：`pool.ts` 253 / `vectorStore.ts` 226 / `pool.test.ts` 211 / `embed.ts` 168 / `quality.test.ts` 96 / `similarity.ts` 86 / `similarity.test.ts` 83 / `quality.ts` 68 / `worker.ts` 62 / `protocol.ts` 49。

---

## 验收证据（10 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | 池实现完整 | ✅ `createPool` + `getPool` 单例惰性；默认 `max(2, min(4, cpus-1))`、可注入 `size`/`fork`/`workerPath`；FIFO；排队取消 / 已派发取消（`cancelDispatched` + 保持 busy 到迟到消息）；worker exit → 该 worker in-flight reject（`worker 退出（code=…）`）+ 自动补 worker；`dispose()` 幂等 reject+killed；`pool.test.ts` 10 用例全过 |
| 2 | worker 入口可构建 | ✅ `npm run build` 产出 `out/main/compute-worker.js`（6,110 B）；`electron.vite.config.ts` main input 已加 `compute-worker`；`package.json` / `package-lock.json` 无 diff |
| 3 | 嵌入迁移 | ✅ `indexEmbeddings` 经 `getPool().run('embed', …)` 推断（`embeddings.ts:203`），主进程保留事务/批量提交/进度/取消/失败样例；导出签名不变（`appendClipVectors` / `clipSnapshotFile` 改为从 `clip/vectorStore` 再导出）；`embeddings.ts` 非空 531 → **332**；既有测试全过；`grep` 无 `clip:index` / `searchByText` / `searchSimilar` 行为改动 |
| 4 | quality / similarity 任务 | ✅ 纯函数 + 任务：`laplacianVariance` / `normalizeVariance`（0–100）/ `measureSharpness`（sharp 灰度）；`cosine` / `clusterBySimilarity`（union-find）；单测 5 + 8 用例通过（清晰 vs 模糊可区分、边界、阈值、维度不一致），不写库、无 Electron / SQLite 依赖 |
| 5 | 退出清理 | ✅ `src/main/index.ts` 的 `before-quit` 调 `void disposePool()`（+3 行）；`dispose()` 拒绝未完成并 kill 全部 worker（`pool.test.ts` 覆盖） |
| 6 | 边界 | ✅ `git show --stat` 14 文件不含 `src/preload/**`、`src/shared/types.ts`、`src/main/ipc.ts`、`src/renderer/**`；无新 IPC、无新依赖、无 schema / 设置键变更 |
| 7 | 行数与守卫 | ✅ `check:architecture`：230 非测试文件，R1 0 环 / R2 无越界 / R3 快照 **29**（embeddings 出快照）未超 / R4 禁用词 0；新文件最大 253 ≤350；baseline diff 仅删 `embeddings.ts` 条目 + `generatedAtCommit`，无上调 |
| 8 | 测试 | ✅ 新增 `pool.test.ts`（10）+ `quality.test.ts`（5）+ `similarity.test.ts`（8）= **23 用例**（≥15）；`npm test` **65 文件 / 390 用例**（+3 文件 / +23 用例）全过 |
| 9 | 度量记录 | ⚠️ **未落档**：Trae 的交付说明里若有「心跳 max gap / 索引耗时」对比未随 commit 入库（仓库内无对应文件/文档）；WorkBuddy 复验了功能与构建产物（见 10），该数字如需留档请 Trae 补交或后续在 perf 脚本里记录（非阻塞） |
| 10 | 全套回归与交付 | ✅ `typecheck` ✓、`test` 65·390 ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`check:architecture` ✓、`check:screenshots` **10 场景 0 差异** ✓、`build` ✓（`out/main/compute-worker.js` 存在）。**真实 Electron 冒烟**（额外补验）：`env -u ELECTRON_RUN_AS_NODE electron.exe` 主进程 `utilityProcess.fork('out/main/compute-worker.js')` → `similarity` 返回 `[{ids:[1,2]},{ids:[3]}]`、`quality` 返回 `{score:72.62, method:'laplacian'}`，进度/结果消息均正常 → 真实进程边界贯通。commit `6f7c66d`（消息含「批次 3-B」）；未建 tag、未 push、未归档（归档由 WorkBuddy 执行，本文件） |

---

## 观察与后续（非阻塞）

- **AC9 度量留档缺失**：心跳 / 索引耗时对比数据未随 commit 落档（见上）。不阻塞 3-C；若后续要写进性能基线，建议在 `scripts/perf-check.mjs` 或单独脚本里固化指标。
- **`embeddings.ts` 掉出快照**（332 < 350）：之后若再涨到 >350 会被 R3 当作新文件上限拦住，注意。
- **`vectorStore.ts` 新文件**不在原 proposal 列表里（为把 `embeddings.ts` 降到 ≤531 并把向量缓存/快照逻辑与索引编排分离而拆出）；属 `embeddings.ts` 内部拆分，无对外变化。
- **worker 串行 + 池并发**：`worker.ts` 内对同一 worker 的多个 `run` 串行排队；池层面并发上限 = worker 数；`embed` 是「单张/小批一次 run」，一次索引 500 张会多次 `run`（每张一个任务）——可接受；后续如要批处理可加批量 payload。
- **`disposePool()` 在 `before-quit` 为 `void`（不 await）**：Electron 退出时进程会被回收；`dispose()` 内已立即 reject 并 `kill()`；如需更严格可改 async 退出流程（不阻塞）。
- `utilityProcess.fork` 打包后路径（asar 内）未在本轮实机验证（build 产物在 `out/main/` 已验证）；发布前用安装版做一次语义索引冒烟更稳妥。

## 对后续批次的意义

- 3-C（`add-cull-analysis-and-picker`）可直接 `import { getPool } from '../workerpool/pool'`，用 `quality`（清晰度分数）→ 模糊标记、`similarity`（余弦聚类）→ 相似分组、`embed` 作为兜底；池的 `signal`/`onProgress` 正好接 `cull:cancel` / `cull:progress`。
- 后续导出 / 备份 / 批量评分的 worker 化可沿用 `TaskName` 扩展 + `worker.ts` 注册一行。
