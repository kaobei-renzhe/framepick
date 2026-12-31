# Change 提案 · add-retouched-backfill（批次 4-B：成片回填——认领、匹配与人工配对）

> 状态：**待施工**。建立日期：2026-12-31。
> 来源：《拾帧_综合开工任务单_v2.0_改造版》批次 4 第 2 条 + Kill criteria；《拾帧_产品路线图_v0.1.md》Phase 2「成片回填」/ §六；《拾帧_吸引力判断一页纸》§六「成片回填：原片与修后成片的身份断层」。
> 批次 4 顺序：spike ✅ → 4-A `add-projects` ✅ → **4-B 本篇** → 正式 PDF 选片册 → `pickReply` 扩展 → 交付增强。
> 基线：HEAD = **4-A 归档后的 commit**（开工前确认 4-A 已归档、工作区干净）。
> 定位：**成片回填**——把修完导出的成片「认领」进项目，自动匹配回原片（显式 → 文件名基名容错 → EXIF 指纹），低置信度 / 冲突进**人工配对页**并排点选；写 `project_items` 的 `retouched` 行（`derived_from` / `link_method` / `confidence`）；让 4-A 的「已修 / 成片 / 待修」生效。**第二版视觉指纹兜底不做**。

---

## ① Why（为什么改）

- 原片与成片之间存在「身份断层」：成片重新导入就是一张陌生照片，和原片、挑片记录、客户选片对不上（一页纸 §六）。4-A 建好了项目容器与 `project_items` 的 `retouched` 列位，但还没有任何途径把成片关回原片。
- 现实导出命名千差万别：保留原名、加 `_成片` / `-Edit` / `_retouched` / `_final` / `(1)`（含全角括号、组合后缀、大小写）、或被重命名但保留 EXIF。匹配必须**宁缺毋滥**：多候选（一对多）与无候选一律进人工配对页，**不静默出错**（路线图 §六）。
- 退出门槛：**≥90% 常见导出命名无需手工配对**（用 30 个典型命名样本实测）——本 change 用内置测试固化该比例；Kill criteria：匹配率 <70% → 强化手动配对 UI 并砍掉自动匹配承诺（实测 ≥90% 则不触发）。

## ② What Changes（影响范围）

| 模块 / 文件 | 改动 |
| --- | --- |
| **新增** `src/main/projects/match.ts`（纯函数，≤350 非空） | `normalizeStem` / `stripSuffixes`（容错剥离）/ `exifFingerprint` / `exifMatches` / `matchRetouched` / `summarizeMatches` / `candidatesFor`（见 §3.1–§3.3） |
| **新增** `src/main/projects/backfill.ts` | `runBackfill({ projectId, paths })`：展开、入库（`importPaths`）、匹配、事务写 `retouched` 行、`BackfillReport`（见 §3.4） |
| 扩展 `src/main/projects/store.ts`（4-A 已有） | `candidates(projectId, retouchedId)`、`pair(projectId, retouchedId, originalId)`、`unpair(projectId, retouchedId)` |
| 扩展 `src/main/projects/ipc.ts` | 在 `registerProjectsIpc()` 内追加 4 通道：`projects:backfill`、`projects:candidates`、`projects:pair`、`projects:unpair`（`ipc.ts` **0 diff**——已注册过 `registerProjectsIpc`） |
| `src/preload/index.ts`（快照 **366**）、`src/shared/types.ts`（快照 **1307**） | 4 个 preload 方法 + 类型（`BackfillReport`、`BackfillCounts`、`PairCandidate`、`BackfillInput`、`PairInput` 等）→ **非空行不增**（等量置换） |
| **新增** `src/renderer/src/features/projects/` | `RetouchedBackfillDialog.tsx`（认领：选文件夹 / 拖入 → 进度 → 结果摘要）、`PairingPage.tsx`（人工配对页：成片大图 + 候选原片并排点选 / 跳过 / 已配对改配与取消）；扩展 `projectView.ts`（回填摘要文案、来源徽标、候选线索文案 + 测试）、`copy.ts`（新增文案 key）、`ProjectDetail.tsx`（「回填成片」按钮、成片来源徽标、原片「成片 ×N」角标、待配对提示与入口）、`ProjectPhotoGrid.tsx`（成片行徽标、原片角标） |
| `scripts/check-screenshots.mjs` + `tests/visual/baseline/` | **新增 `14-pairing`**（人工配对页）；更新 `13-project-detail`（回填后：已修 > 0、成片 / 待修 chips 有数）→ 共 **14 场景**；其余 12 场景 0 差异 |
| `tests/**` | `match.test.ts`（≥12 用例 + 30 样本匹配率测试）；`backfill` / `pair` / `candidates` SQLite 测试（≥8 用例）；`projectView` 扩展测试（≥4 用例）；合计 ≥25 新用例 |

**明确不做（硬边界）**：

- **不做视觉指纹兜底**（第二版）；不做 PDF 选片册 / 选片册生成（正式 PDF change 另做）；不做编号回传解析；不做交付打包。
- 不移动 / 复制 / 重命名 / 删除任何成片或原片文件——只读文件路径、只写 `items`（未入库的成片走既有导入管线入库）与 `project_items` 行。
- **不改 `importer.ts`**（只调用 `importPaths`）；不改 `repo.ts` / `pick*.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `App.tsx`（0 diff）/ `db.ts`（0 diff，schema 仍 11）/ `ipc.ts`（0 diff）/ `DeliverMode.tsx` 仅允许接线级改动（如把子组件 modal 状态并入 `onModalChange`，若非必要则 0 diff）；`PickDelivery.tsx` 0 diff。
- 成片入库后与普通照片一样出现在图库（**不隐藏**）；不做「隐藏成片」过滤 / 开关。
- 不改 `project_items` 表结构、不加新表、不加新迁移（schema 仍 11）。
- 不新增设置项；不引新依赖（`package*.json` 无 diff）；不动 `theme-token`；动效仅 L1（`prefers-reduced-motion`）；不引蓝色。
- 新 UI 文案全部走 `features/projects/copy.ts`（组件内无裸中文字面量）。
- 不建 `v*` tag、不 push、不归档。

---

## ③ 目标口径（施工核对表）

### 3.1 文件名基名规范化与容错（`match.ts`，纯函数）

- `normalizeStem(name)`：取文件名（去目录）→ 去最后一个 `.ext`（无扩展名则整名）→ `trim()` → 小写。
- `stripSuffixes(stem)`：**循环**剥尾直到不再变化（大小写不敏感）：
  - 容错后缀（可选前置分隔符 `_` / `-` / 空格）：`成片`、`edit`、`retouched`、`final`（覆盖 `_成片` / `-成片` / `成片` / `-Edit` / `_edit` / `_retouched` / `_final` / `-final` 等写法）；
  - 序号：全 / 半角括号 + 数字 `(1)` / `（1）`（可有前置空格 / `_` / `-` / 无）。
  - 例：`DSC001_成片(1).jpg` → `dsc001`；`DSC001-Edit.jpg` → `dsc001`；`DSC001（2）.JPG` → `dsc001`；`DSC001_成片_final.jpg` → `dsc001`。
  - **不剥**其它内容（`-v2` / `_copy` / 姓名前缀等）——留给 EXIF 或人工配对。
  - 剥到空串时回退原值（不把基名剥没）。
- 原片侧同样处理：原片键 = `stripSuffixes(normalizeStem(original.name))`；原片精确基名 = `normalizeStem(original.name)`。

### 3.2 EXIF 指纹（`match.ts`）

- 来源：`items.exif`（JSON，`ExifData`：`camera` / `lens` / `iso` / `aperture` / `shutter` / `focal` / `takenAt`；见 `shared/types.ts` 与 `importer.ts` 的写入口径）。
- 指纹字段：`takenAt`（ISO 字符串，截到秒）、`camera`（`trim` + 小写比较）、曝光三项 `focal` / `aperture` / `shutter`（`trim` 字符串相等）。
- **命中规则**：`takenAt` 非空且相等 **且** `camera` 非空且相等 **且** `focal` / `aperture` / `shutter` 中**至少 2 项非空且相等**（为空的项不参与比较）。任一不满足 = 不命中。

### 3.3 逐张匹配 `matchRetouched(originals, retouched)`

输入：`originals: Array<{ id, name, exif }>`、`retouched: Array<{ id, name, exif }>`。输出每张成片的 `MatchOutcome`：

| 顺序 | 档 | 条件 | 唯一命中 | 多命中（≥2 原片） |
| --- | --- | --- | --- | --- |
| 1 | `explicit` | `normalizeStem(成片) === normalizeStem(原片)`（**未剥离**即相同） | linked：`method='explicit'`、`confidence=1` | ambiguous（`reason='basename'`，带 candidates）→ 待配对 |
| 2 | `basename` | `stripSuffixes(normalizeStem(成片)) === stripSuffixes(normalizeStem(原片))`，且两侧未剥离前不完全相同（否则已被 1 档覆盖） | linked：`method='basename'`、`confidence=0.85` | ambiguous → 待配对 |
| 3 | `exif` | §3.2 命中 | linked：`method='exif'`、`confidence=0.8` | ambiguous（`reason='exif'`）→ 待配对 |
| 4 | — | 都不中 | `unmatched` → 待配对（无候选） | — |

- 先到先得：1 档有候选（含多候选）就不再走 2/3 档；2 档同理。多候选一律不自动选。
- **一对多（多张成片 → 同一原片）**：允许（合法：一张原片可有多个修图版本）——都 linked 到该原片，计入 `multiPerOriginal`（同一原片 ≥2 张成片的「原片数」或「处」由实现定，须在交付说明写明；建议按原片数计）。
- **多对一（一张成片 → 多个候选原片）**：不自动选 → `ambiguous` → 人工配对（候选带预选）。
- `summarizeMatches(outcomes, originals)` → `{ linked: { explicit, basename, exif }, ambiguous, unmatched, pending, multiPerOriginal, linkedOriginalIds, originalsWithoutRetouched }`。
- `candidatesFor(originals, retouched)`：按 3.3 同规则重算候选（1/2/3 档的候选集合去重合并），返回 `Array<{ itemId, reason: 'basename' | 'exif' }>`。

### 3.4 回填执行（`backfill.ts` → `projects:backfill({ projectId, paths })`）

`paths: string[]`（文件夹或文件路径；文件夹递归、按路径字典序保证确定性）：

1. 校验项目存在、`paths` 非空；对每个 path `stat` 存在（不存在抛错）；目录 → 递归收集扩展名 ∈ `SUPPORTED_EXT`（`shared/formats.ts`）的图片文件；文件 → 若扩展名支持则收下。去重（同一文件只算一次）。
2. 收集结果 **0 个文件 → 抛错**「没有找到可认领的图片」（不导入、不写库）。
3. **入库**：对每个文件 `SELECT id FROM items WHERE path = ?`；未入库的文件集合交给现有 `importPaths(files, onProgress, true, settings)`（**不改 `importer.ts`**；进度沿用 `import:progress` 事件；完成后与 `import:paths` 一致：`invalidateItemTotals()` + `startWatching(...)` 广播 `library:changed`）；导入后按 path 重新查回 `items`（取 `id`、`name`、`exif`）。`imported` = 本次新增入库的张数。
4. **跳过规则**：已是本项目 `original` 的 item → 跳过（`skippedOriginal`）；已是本项目 `retouched` 的 item → 跳过（`skippedExisting`，**幂等，不改写已有配对**）。
5. 对剩余待认领成片，取本项目未进回收站的原片，调 `matchRetouched`。
6. **一个事务**写 `project_items`：linked → `role='retouched', derived_from, link_method, confidence, added_at=now`；ambiguous / unmatched → `role='retouched', derived_from=NULL, link_method=NULL, confidence=NULL, added_at=now`（待配对）。
7. 返回 `BackfillReport`：

```ts
{
  claimed: number            // 认领的图片文件数（去重后）
  imported: number           // 其中本次新入库的张数
  skippedOriginal: number    // 已是本项目原片而跳过
  skippedExisting: number    // 已认领过（幂等重跑）而跳过
  linked: { explicit: number; basename: number; exif: number }
  pending: number            // ambiguous + unmatched
  ambiguous: number          // 多候选（一对多歧义）
  unmatched: number          // 无候选
  multiPerOriginal: number   // 同一原片 ≥2 张成片的地方数
  originalsWithoutRetouched: number // 回填后仍没有成片的原片数
}
```

- **幂等**：重复跑同一路径 → `skippedExisting` = 已认领数、`imported = 0`、无重复行、已有配对被改写 = 0。

**候选**（`projects:candidates({ projectId, retouchedId })` → `PairCandidate[]`）：
`{ itemId, name, reason: 'basename' | 'exif' | null, alreadyRetouched: number }` —— 对该成片重算候选（`candidatesFor`），`alreadyRetouched` = 该原片已有的已配对成片数（**一对多可见**：>0 时 UI 显示「已有 N 张成片」）。候选为空 → 返回 `[]`（UI 显示全部原片供选择）。

**配对**（`projects:pair({ projectId, retouchedId, originalId })`）→ `ProjectSummary`：
校验三者属于同一项目且 `retouched.role = 'retouched'`、`original.role = 'original'`（否则抛错）；`UPDATE project_items SET derived_from = ?, link_method = 'manual', confidence = 1 WHERE project_id = ? AND item_id = ?`（覆盖旧配对 = 改配）。

**取消配对**（`projects:unpair({ projectId, retouchedId })`）→ `ProjectSummary`：把该成片行 `derived_from = NULL, link_method = NULL, confidence = NULL`（回待配对）。

### 3.5 人工配对页（`PairingPage.tsx`，全屏弹层）

- 入口：回填结果摘要的「去配对（p 张）」；项目详情成片 chip 有待配对时显示提示条「N 张成片待配对」+ 按钮「去配对」。
- 结构：`role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc 关闭（关闭 = 返回项目详情并刷新）。
  - 顶栏：标题「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 | 已配对」+ 关闭。
  - **待配对**视图：左列待配对成片缩略图列表（当前高亮，点击切换）；主区左：当前成片大图（`thumbUrl` / 预览）；线索行（「与原片 <名字> 同名」/「EXIF 与 1 张原片一致」/「没有匹配线索」；文案 key 化）；主区右：候选原片网格（`projects:candidates` 的候选优先；候选为空 → 显示本项目全部原片 + 搜索框过滤）；每张候选显示缩略图 + 文件名 + 已配对角标「已有 N 张成片」（一对多可见）；**点选原片 = `projects:pair`（manual）→ 自动跳到下一张待配对**；「跳过」= 留在待配对并跳下一张；全部处理完 → 完成态 + 「返回项目」。
  - **已配对**视图：全部已配对成片列表（成片名 ↔ 原片名 + 方式徽标：显式 / 基名 / EXIF / 人工 + confidence）；操作「改配」（回到候选选择，点选后 `pair` 覆盖）与「取消配对」（`projects:unpair`）。
- 空态：没有待配对成片 → 「没有待配对的成片」+ 返回。
- 文案全部 `copy.ts`；纯灰阶；L1 动效；`prefers-reduced-motion` 无过渡。

### 3.6 回填弹窗与项目详情联动

- **`ProjectDetail` 头部动作**：新增「回填成片」主按钮；项目无原片（`stats.originals === 0`）时禁用并提示「先往项目里加原片」。
- **`RetouchedBackfillDialog`**（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）：
  - 步骤 1 · 认领：说明（保留原文件名或 EXIF 最省心）+「选择成片文件夹…」（`window.api.pickFolder()`）按钮 + 拖入区域（HTML5 drop：`window.api.getPathForFile(file)` 取路径；`preventDefault` + `stopPropagation` 阻止 App 全局拖入导入同时触发）；
  - 步骤 2 · 执行：导入进度（订阅 `onImportProgress`，显示 done/total）或「正在匹配…」；可取消/失败提示（没有找到可认领的图片 / 导入失败 / 网络无关的本地错误）；
  - 步骤 3 · 摘要（数字取自 `BackfillReport`）：「认领 N 张成片：显式 a · 基名 b · EXIF c」+「待配对 p 张（歧义 x · 无候选 y）」+「原片还缺成片 m 张」+「同一原片多张成片 k 处」；按钮「去配对（p）」（p>0 时）/「完成」。完成后刷新项目详情（进度 / chips）。
  - 重复回填同一文件夹：摘要显示「已认领过（跳过 s 张）」。
- **项目详情展示**：
  - 成片 chip 网格：每张成片显示来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）；待配对成片可点「去配对」；
  - 原片卡片：当该原片有 ≥2 张成片时显示角标「成片 ×N」（一对多可见）；
  - 进度「已修」、待修 / 成片 / 已交付 chips 数字随配对 / 取消配对刷新。
- `DeliverMode`：子组件弹层（回填弹窗、配对页）打开状态并入 `onModalChange`（若 4-A 已提供通用回调则直接复用；否则仅做接线级改动）。

### 3.7 截图（13 → 14 场景）

- **新增 `14-pairing`**：人工配对页（固定：1–2 张待配对成片 + 2–3 张候选原片，其中 1 张原片带「已有 N 张成片」角标）。fixture（项目 + 原片 + 待配对成片行）由脚本直插 DB 或走 IPC 构造（确定性）。
- **更新 `13-project-detail`**：项目带成片后（已修 > 0、成片 / 待修 chips 有数、成片来源徽标可见）。
- 其余 12 场景 0 差异；`manifest.json` 更新为 14 场景。

---

## ④ Acceptance Criteria（验收标准 · 14 条）

1. **`match.ts` 纯函数**：`normalizeStem` / `stripSuffixes`（5 类容错 + 全角括号 + 组合后缀 + 大小写 + 不误剥 + 剥空回退）/ `exifMatches`（takenAt + camera + 至少 2 项曝光）/ 四档分类 / 多候选 ambiguous / 一对多 / `summarizeMatches` / `candidatesFor` —— 单元测试 ≥12 用例。
2. **30 个典型命名样本 ≥90%**：测试内置 30 个样本（正例 27：同基名 6、容错后缀 12（`_成片` / `-Edit` / `_retouched` / `_final` / `(1)` / `（1）` / 组合 / 大小写）、EXIF 改名 9；反例 3：无 EXIF 改名、EXIF 多候选、EXIF 缺字段）→ 正例 27/27 自动匹配（≥90%）、反例 3/3 进待配对且不误配；比例写入交付说明。
3. **回填执行**：`projects:backfill` 展开路径（目录递归 + `SUPPORTED_EXT` + 文件直收 + 去重）、未入库走 `importPaths`（进度 / `invalidateItemTotals` + `startWatching`）、已入库复用、跳过 original / 已认领（幂等）、事务写行、`BackfillReport` 全字段正确 —— SQLite 测试 ≥6 用例（新文件入库匹配、混合命名、幂等重跑、已是原片跳过、空结果抛错、多成片同一原片 / 多候选）。
4. **候选与配对**：`projects:candidates`（候选含 reason / alreadyRetouched；空候选返回 `[]`）、`projects:pair`（校验、写 manual / 1.0、改配覆盖）、`projects:unpair`（回待配对）——测试 ≥4 用例。
5. **统计与 chips 生效**：回填后 `retouched` / `retouchedOriginals` / `pendingPairing` 与「成片 / 待修」chips 正确；`pair` / `unpair` 后同步变化（测试 ≥3 用例）。
6. **IPC / preload / types**：4 新通道全通；`ipc.ts` 1601 **0 diff**；`preload` 366 / `types.ts` 1307 非空行不增（列前后）；`App.tsx` / `db.ts` / `PickDelivery.tsx` 0 diff。
7. **回填弹窗**：选文件夹（`pickFolder`）与拖入（`getPathForFile` + 阻止全局拖入）两路都可认领 → 进度 → 摘要数字与 `BackfillReport` 一致；空结果 / 失败提示；重复回填显示跳过数；完成后项目详情刷新。
8. **人工配对页**：布局（待配对列表 / 成片大图 / 候选原片并排 / 线索行）；候选为空 → 全部原片 + 搜索；点选 = 配对并自动下一张；跳过；「已配对」改配 / 取消配对；一对多角标「已有 N 张成片」；空态；`role="dialog"` + `aria-modal` + `useModalFocus` + Esc / 关闭；关闭后项目详情刷新。
9. **项目详情联动**：「回填成片」按钮（无原片禁用 + 提示）；成片来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）；原片「成片 ×N」角标；待配对提示条 + 进配对页入口。
10. **i18n 预留**：新增文案全部 `copy.ts` key；`features/projects/*.tsx` 无裸中文字面量（grep 验证）。
11. **截图**：14 场景（新增 `14-pairing` + 更新 `13-project-detail`）；逐张归因；`update:screenshots` 后复跑 0 差异。
12. **边界与行数**：`importer.ts` / `repo.ts` / `pick*.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `App.tsx` / `db.ts` / `ipc.ts` 无 diff；`package*.json` 无 diff；新文件 ≤350 非空；快照持平（列前后）。
13. **测试与守卫**：新增 ≥25 用例（match ≥12 + 30 样本 1 + backfill / pair / candidates ≥8 + `projectView` 扩展 ≥4）；`npm test` 全过、总数只增；`typecheck` / `check:contrast` / `check:ui-guards` / `check:icon` / `check:architecture` / `build` 全绿。
14. **走查与交付**：真机走查——建项目（原片若干）→ 准备含 5 类命名 + 1 张改名保留 EXIF + 1 张无 EXIF 的成片文件夹 → 回填成片（选文件夹 + 拖入各试一次）→ 摘要数字 → 配对页处理待配对（点选 / 跳过 / 改配 / 取消配对）→ 进度「已修」、成片 / 待修 chips、来源徽标、×N 角标 → 重跑回填幂等 → 移出原片级联；一个 commit（「批次 4-B」）；不建 tag、不 push、不归档；交付说明列 commit hash、文件、行数前后、测试数、匹配率、截图归因、走查记录。

---

## ⑤ 与宪章的对应

- I 边界透明：只读成片文件、只记引用、不移动/不复制/不删；匹配规则公开（显式 → 基名 → EXIF）；低置信度 / 冲突不静默。
- II 用户数据：未入库的成片走既有导入管线（同 thumb/hash/去重口径）；不删照片；`unpair` / 移出只删行。
- III 迁移：无新迁移（schema 仍 11，`db.ts` 0 diff）。
- IV 验证：纯函数单测 + 30 样本匹配率 + SQLite 测试 + 截图 14 场景 + 守卫 + 真机走查。
- V 本地优先：零新依赖、零联网。
