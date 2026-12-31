# Change 提案 · add-utility-process-pool（批次 3-B：重活 worker 化——utilityProcess 进程池）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 3 第 7 条（重活 worker 化）与第 8 条；《拾帧_路线图素材与待议清单》P0-2「重活全压主进程」。
> 批次 3 三个 change：3-A `add-mode-shell-and-command-palette`（已归档）→ **3-B 本篇** → 3-C `add-cull-analysis-and-picker`。
> 基线：`feat/pc-local` @ 3-A 归档后的 HEAD。
> 定位：**主进程退成路由**——把 CPU 重的计算（ONNX 嵌入、清晰度/模糊启发式、向量相似聚类）迁进 Electron `utilityProcess` 进程池（有界并发 + 进度 + 取消 + 崩溃恢复）。不改对外 API / IPC 语义 / 业务逻辑 / schema / 依赖。

---

## ① Why（为什么改）

1. **主进程无 worker 边界**：全仓没有 `worker_threads` / `utilityProcess`；`embeddings.ts` 的 ONNX 推断（CLIP 索引，动辄几千～几万张）跑在主进程事件循环里——期间 IPC 响应、窗口事件、进度刷新都可能卡。
2. **挑片分析（3-C）要算力**：相似分组（CLIP 向量 + 指纹）、清晰度/模糊启发式要对几百～几千张图算分；`500 张 ≤60 秒给出首屏建议` 与 `连续 50 次打分无掉帧` 的前提是**重活不在主进程**。
3. **为后续留边界**：导出渲染 / 备份 zip 编排 / 批量评分等同类重活可复用同一池；任务单要求「主进程只管路由」。

---

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/workerpool/` | 池与协议（每文件 ≤350 非空行）：`protocol.ts`（消息类型与 `TaskName = 'embed' \| 'quality' \| 'similarity'`）、`pool.ts`（`createPool({ size?, fork? })`：`run(task, payload, { signal?, onProgress? }): Promise<T>`、队列、并发上限、取消、崩溃恢复、`dispose()`；`fork` 可注入以便单测）、`worker.ts`（`utilityProcess` 入口：`process.parentPort` 收 `run/cancel`，回 `progress/result/error`；任务处理器注册表）、`tasks/quality.ts`（清晰度/模糊启发式纯函数）、`tasks/similarity.ts`（向量相似/聚类纯函数）、`tasks/embed.ts`（ONNX 嵌入计算封装） |
| `src/main/embeddings.ts`（快照 531，**只许降**） | `indexEmbeddings` 的 ONNX 推断（取图 → 预处理 → `session.run` → 向量）迁到 worker 的 `embed` 任务；主进程保留批量编排、写库（`appendClipVectors` 等）、进度回调与 `cancelClipIndex` 语义；对外 IPC（`clip:index` / `clip:index-progress` / 取消）**一个不变** |
| 新任务（供 3-C 用，本批提供 API + 单测） | `quality`：给定图片路径 + 目标边长 → 解码灰度 → Laplacian 方差清晰度分数（0–100 的归一化由 `quality.ts` 纯函数定义）；`similarity`：`{ id, vec: Float32Array }[]` + 阈值 → 相似对/簇（union-find）；均不写库、无副作用 |
| `electron.vite.config.ts` | main `rollupOptions.input` 增加 worker 入口（如 `compute-worker: resolve('src/main/workerpool/worker.ts')` → `out/main/compute-worker.js`）；CSP / 其它入口不变；`package.json` 的 `files: out/**/*` 已覆盖产物，**不改 `package.json` / `package-lock.json`** |
| `src/main/index.ts`（非快照） | 退出时 `dispose()` 池（`before-quit` 或 `will-quit`），确保无残留子进程 |
| `tests/**` 新增 | `workerpool/pool.test.ts`（注入假 `fork` 验证队列顺序、并发上限、取消、崩溃恢复、错误传播、dispose）；`tasks/quality.test.ts`、`tasks/similarity.test.ts` 纯函数单测；不删不跳过既有测试 |

**明确不做（硬边界）**：

- **不改任何对外契约**：不改 `src/preload/**`、`src/shared/types.ts`、`src/main/ipc.ts`（无新 IPC、无新通道——`clip:index` 进度与取消语义保持原样）；不改 `embeddings.ts` 的导出签名与 `clipSnapshotFile` / `searchByText` / `searchSimilar` 行为。
- **不改数据库写入路径**：worker 只算不写库（不碰 SQLite）；DB 写入与状态仍只在主进程。
- **不改业务逻辑 / schema / 设置键 / `package-lock.json`**；不新增 npm 依赖（`onnxruntime-node`、`sharp` 已存在；`utilityProcess` 是 Electron 内置）；不联网。
- 不做 3-C 的挑片分析编排 / 报告 / 挑片台（只提供 `quality` / `similarity` 任务与池 API）；不做导出 / 备份的 worker 化（后续批次按需）。
- 不改 UI、`App.tsx`、`Gallery`、`SettingsDialog` 等渲染层；**截图预期 0 差异**（10 场景不变）。
- `architecture-baseline.json` 只许降不许涨（`embeddings.ts` 迁出后应下降）；新文件每个 ≤350 非空行。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 池（`workerpool/pool.ts`）

- **创建**：`createPool({ size?, fork? })`；`size` 默认 `Math.max(2, Math.min(4, os.cpus().length - 1))`，上限 4；`fork` 默认包装 `utilityProcess.fork(workerPath)`，**可注入**（测试用 fake）。
- **`run(task, payload, opts)`**：入队；有空闲 worker 即派发；`onProgress(done, total)` 收到 worker 的进度消息；`signal`（`AbortSignal`）→ 取消（排队中：直接移出并 reject `AbortError`；已派发：向 worker 发 `{type:'cancel', id}`，该任务 reject `AbortError`，worker 完成后结果丢弃）；`Promise` resolve worker 的 `result` / reject `error`（保留 `message`）。
- **并发与队列**：池大小即并发上限；队列 FIFO；有界（不做无限堆积——队列长度有上限如 1000，超出 `run` 立刻 reject「队列已满」可选，或简单不设上限；规范：FIFO、无重排）。
- **worker 崩溃**（子进程 `exit` 非预期 / `'exit'` 事件）：该 worker 上 in-flight 任务全部 reject（消息含「worker 退出」）；池自动补一个新 worker（下次派发时或立即）；不自动重试任务（调用方决定）。
- **`dispose()`**：拒绝未完成任务、终止所有 worker（`kill()`）；幂等；`index.ts` 退出时调用。
- **惰性**：首次 `run` 才 fork；进程内只有一个池实例（module singleton `getPool()`）。
- **进度节流**：worker 端可每 N 项或 ≥100ms 发一次（`quality`/`embed` 批量时）；池只转发。
- 不记录/不传递任何敏感数据到日志（worker 消息只含 task/payload/result/error message）。

### 3.2 worker 入口与打包

- `src/main/workerpool/worker.ts` 作为独立入口由 electron-vite 构建到 `out/main/compute-worker.js`（名称可调，但必须在 `out/main/` 下且 build 后存在）。
- worker 路径解析：`join(__dirname, 'compute-worker.js')`（dev 与打包后的 `app.asar/out/main/…`——Electron `utilityProcess.fork` 支持 asar 内模块；若实测不行，改为 `extraResources` 放 `resources/`，需在交付说明写明）。
- 打包冒烟（可选，交付说明记录）：`npm run build` 后存在 `out/main/compute-worker.js`；若跑了 `npm run dist`，安装版「语义搜图索引」可正常跑。

### 3.3 迁移：CLIP 嵌入索引

- `embeddings.ts` 的 `indexEmbeddings(options)` 保持现有签名/进度/取消语义；把逐张/逐批的「ONNX 推断」交给池的 `embed` 任务（payload 只含必要信息：图片/缩略图路径或像素缓冲、模型路径、批大小；result 为 `{ id, vec }` 列表）。
- 主进程仍负责：读库拿待索引项、批量调度、写 `appendClipVectors`、更新 `clipStatus`、`cancelClipIndex` 的取消（→ `AbortController.abort()`）、`clip:index-progress` 事件。
- **不改** `clipSnapshotFile`、`searchByText`、`searchSimilar`、`listEmbeddingModels` 的行为（查询期单条推断留在主进程或复用 worker 均可，行为不变）。
- `embeddings.ts` 非空行 SHALL ≤531（迁出后预期下降；不得上涨）。
- `embed` 在 worker 内加载 `onnxruntime-node` + 模型（worker 生命周期内缓存 session）——模型路径/初始化错误回 `error`（主进程沿用现有错误文案/explain）。

### 3.4 `quality` / `similarity` 任务（3-C 的输入）

- `quality`：`{ path, maxEdge? }` → `{ score: number, method: 'laplacian' }`；实现：`sharp(path).resize(maxEdge, maxEdge, { fit: 'inside' }).greyscale().raw().toBuffer()` → 计算 Laplacian 响应方差 → 归一化到 0–100（`math` 公式写在 `tasks/quality.ts` 顶部注释；纯函数 `laplacianVariance(gray, w, h)` 与 `normalizeVariance(v)` 可单测）。worker 内用 sharp（已依赖）。
- `similarity`：`{ items: Array<{ id: number; vec: number[] | Float32Array }>, threshold: number }` → `Array<{ ids: number[]; scores?: number[] }>` 相似簇（union-find，余弦相似 ≥ threshold 连边；`threshold` 默认 0.92 左右由 3-C 调用时定，函数不写死）；`cosine(a,b)` 纯函数可测；输入向量维度不一致/空数组安全处理。
- 两任务都不写库、不读用户数据外的东西；只返回数值。

### 3.5 测试与度量

- `pool.test.ts`（注入 fake fork，node 环境）：① FIFO 与并发上限（size=2 时最多 2 个 in-flight）；② 结果回传与错误传播；③ 排队中取消 / 已派发取消；④ worker 崩溃 → in-flight reject + 自动补 worker 后可继续；⑤ `dispose()` 清理；⑥ 进度回调转发。
- `tasks/quality.test.ts`：合成图（清晰棋盘 vs 强模糊）分数高低区分；边界（1×1、全黑）；`normalizeVariance` 边界。
- `tasks/similarity.test.ts`：同向量成簇、阈值边界、维度不一致容错、空输入。
- 性能记录（交付说明）：迁移后在索引/计算期间主进程心跳（`setInterval(50ms)` 统计 max gap）与迁移前的对比（记录即可，不设门槛）；测试/用例总数只增不减。
- 全套：typecheck / test / contrast / ui-guards / icon / architecture / screenshots（**10 场景 0 差异**）/ build 全过。

---

## ④ Acceptance Criteria（验收标准 · 10 条）

1. **池实现完整**：`workerpool/pool.ts` 含 `run(signal, onProgress)`、并发上限（默认 `max(2, min(4, cpus-1))`，可注入 size）、FIFO、取消（排队/已派发）、worker 崩溃 reject + 自动补 worker、`dispose()`；`fork` 可注入；`getPool()` 单例惰性。
2. **worker 入口可构建**：`npm run build` 产出 `out/main/compute-worker.js`（或等价命名且在 `out/main/`）；`electron.vite.config.ts` main input 已加；`package.json` / `package-lock.json` 无 diff。
3. **嵌入迁移**：`embeddings.ts` 的索引计算经池 `embed` 任务执行；`clip:index` / 进度 / 取消 / `clipSnapshotFile` / `searchByText` / `searchSimilar` 行为与通道不变（既有能力测试全过）；`embeddings.ts` 非空行 ≤531（交付说明列前后）。
4. **quality / similarity 任务**：纯函数实现 + 单测覆盖（清晰 vs 模糊分数可区分；相似簇正确；边界安全）；不写库、无副作用。
5. **退出清理**：`src/main/index.ts` 在退出时 `dispose()` 池；无残留子进程（演练/说明）。
6. **边界**：`git diff` 不含 `src/preload/**`、`src/shared/types.ts`、`src/main/ipc.ts`、渲染层（`src/renderer/**`）；无新 IPC、无新依赖、无 schema / 设置键变更；不改 `embeddings.ts` 的导出签名。
7. **行数与守卫**：`npm run check:architecture` 全绿（R1–R4）；新文件每 ≤350 非空行；`embeddings.ts` 快照只降不涨（`--snapshot` 仅下调）；其它快照不动。
8. **测试**：新增 `pool.test.ts` + `quality.test.ts` + `similarity.test.ts`（合计 ≥15 用例）；`npm test` 全过且总用例只增不减；不删不跳过既有断言。
9. **度量记录**：交付说明写「迁移前后主进程心跳 max gap 对比」与「索引 500 张（或 3 万条库）耗时」；截图 10 场景 0 差异；build 通过。
10. **全套回归与交付**：`typecheck` / `test` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `check:screenshots` / `build` 全过；一个 change 一个 commit（消息注明「批次 3-B」）；不建 `v*` tag、不 push、不归档；回报 hash、文件、行数、心跳数据、测试结果。

---

## ⑤ 与宪章的对应

- I 边界透明：不联网、不改模型调用与数据流向；worker 仅本地计算。
- II 用户数据：worker 只算不写库；不触碰原图。
- III 迁移：无 schema / 设置 / 数据迁移。
- IV 验证：池与纯函数单测、迁移回归、守卫、心跳记录。
- V 本地优先：零新增依赖（`utilityProcess` 内置；onnxruntime/sharp 既有）。
