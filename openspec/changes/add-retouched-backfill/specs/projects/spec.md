# Delta 规格 · projects（add-retouched-backfill）

> 变更类型：ADDED（在 4-A 建立的 `projects` 域上追加成片回填能力）。完整当前事实见 `openspec/specs/projects/spec.md`。
> 状态：待施工（批次 4-B）。本 delta 只覆盖成片回填：认领 → 匹配（显式 / 基名容错 / EXIF 指纹）→ 低置信度与冲突进人工配对页；写 `project_items` 的 `retouched` 行；不改 schema。

---

## ADDED Requirements

### Requirement: 基名规范化与容错剥离（`match.ts`，纯函数）

- `normalizeStem(name)` SHALL 取文件名去目录、去最后一个扩展名、`trim`、小写；
- `stripSuffixes(stem)` SHALL **循环**剥尾直到稳定（大小写不敏感）：容错后缀（可选前置 `_` / `-` / 空格）`成片`、`edit`、`retouched`、`final`；序号 `(1)` / `（1）`（全半角括号 + 数字，可有前置空格 / `_` / `-` / 无）；不剥其它内容（`-v2` / `_copy` / 姓名前缀等）；剥到空串时回退原值；
- 示例：`DSC001_成片(1).jpg`、`DSC001-Edit.jpg`、`DSC001（2）.JPG`、`DSC001_成片_final.jpg` 的键均为 `dsc001`。

#### Scenario: 容错后缀剥离

- **WHEN** 对 `DSC001_成片(1).jpg`、`DSC001-Edit.jpg`、`DSC001（2）.JPG`、`DSC001_成片_final.jpg` 调 `stripSuffixes(normalizeStem(...))`
- **THEN** 均得 `dsc001`；`DSC001-v2.jpg` 不被剥成 `dsc001`；剥到空串时返回原值

### Requirement: EXIF 指纹（`match.ts`）

EXIF 指纹 SHALL 取自 `items.exif`（`ExifData`：`takenAt` / `camera` / `focal` / `aperture` / `shutter`）：`takenAt`（ISO 截到秒）非空且相等 **且** `camera`（trim + 小写）非空且相等 **且** `focal` / `aperture` / `shutter` 中至少 2 项非空且相等（空项不参与比较）；任一不满足即不命中。

#### Scenario: EXIF 改名命中

- **WHEN** 成片改名为 `客户-001.jpg`，其 `takenAt`、`camera` 与原片一致且 `focal` / `aperture` / `shutter` 中 2 项一致
- **THEN** 判定为 EXIF 命中（`confidence = 0.8`）；缺 `takenAt` 或缺 `camera` 或只有 1 项曝光相同 → 不命中

### Requirement: 匹配优先级与四档分类（`matchRetouched`）

逐张成片 SHALL 按固定顺序匹配（先到先得，前一档有候选即不再走后面档）：

| 档 | 条件 | 唯一命中 | 多命中 |
| --- | --- | --- | --- |
| `explicit` | `normalizeStem(成片) === normalizeStem(原片)`（未剥离即相同） | linked：`confidence = 1` | ambiguous → 待配对 |
| `basename` | `stripSuffixes(normalizeStem(成片)) === stripSuffixes(normalizeStem(原片))` 且两侧未剥离前不完全相同 | linked：`confidence = 0.85` | ambiguous → 待配对 |
| `exif` | EXIF 指纹命中 | linked：`confidence = 0.8` | ambiguous → 待配对 |
| — | 均不中 | `unmatched` → 待配对（无候选） | — |

- **一对多（多张成片 → 同一原片）** SHALL 允许（多个修图版本都 linked 到该原片），计入 `multiPerOriginal`；
- **多对一（一张成片 → 多个原片候选）** SHALL NOT 自动选，落 `ambiguous` → 人工配对；
- `summarizeMatches` 输出 `{ linked: { explicit, basename, exif }, ambiguous, unmatched, pending, multiPerOriginal, linkedOriginalIds, originalsWithoutRetouched }`；`candidatesFor` 按同规则重算候选 `{ itemId, reason: 'basename' | 'exif' }`。

#### Scenario: 30 个典型命名样本 ≥90% 自动匹配

- **WHEN** 运行 30 样本匹配率测试（正例 27：同基名 6 / 容错 12 / EXIF 改名 9；反例 3：无 EXIF 改名、EXIF 多候选、EXIF 缺字段）
- **THEN** 正例 27/27 自动匹配（≥90%），反例 3/3 全部进待配对且不误配

### Requirement: 回填执行（`projects:backfill`）

`projects:backfill({ projectId, paths })` SHALL：

1. 展开 `paths`（目录递归、文件直收；扩展名 ∈ `SUPPORTED_EXT`；去重；按路径字典序）——结果为 0 个文件时抛错「没有找到可认领的图片」；
2. 未入库的文件交给现有 `importPaths`（进度 `import:progress`；完成后再 `invalidateItemTotals()` + 重启监听并广播 `library:changed`）；已入库的直接复用；`imported` = 本次新入库张数；
3. 跳过已是本项目 `original` 的 item（`skippedOriginal`）与已认领过的 item（`skippedExisting`，**幂等，不改写已有配对**）；
4. 用 `matchRetouched` 分类并在**一个事务**内写入 `project_items`：linked → `role='retouched', derived_from, link_method, confidence, added_at`；ambiguous / unmatched → `role='retouched', derived_from = NULL, link_method = NULL, confidence = NULL, added_at`（待配对）；
5. 返回 `BackfillReport = { claimed, imported, skippedOriginal, skippedExisting, linked: { explicit, basename, exif }, pending, ambiguous, unmatched, multiPerOriginal, originalsWithoutRetouched }`；重复跑同一路径 SHALL 幂等（`imported = 0`、无重复行、已有配对不变）。

#### Scenario: 回填与幂等

- **WHEN** 对含 5 类命名 + 1 张改名保留 EXIF + 1 张无 EXIF 的成片文件夹执行 `projects:backfill`，然后再执行一次
- **THEN** 首次：未入库文件入库、按档 linked、歧义 / 无候选进待配对、摘要各计数正确；第二次：`imported = 0`、`skippedExisting = 首次认领数`、无新增行、已有配对被改写数 = 0

### Requirement: 候选、配对与取消配对

- `projects:candidates({ projectId, retouchedId })` → `PairCandidate[]`：`{ itemId, name, reason: 'basename' | 'exif' | null, alreadyRetouched: number }`（候选由 `candidatesFor` 重算；`alreadyRetouched` = 该原片已有已配对成片数，用于「一对多可见」；无候选返回 `[]`）；
- `projects:pair({ projectId, retouchedId, originalId })` → `ProjectSummary`：校验三者同项目且 `retouched.role='retouched'`、`original.role='original'`；写 `derived_from = originalId, link_method = 'manual', confidence = 1`（覆盖旧值 = 改配）；
- `projects:unpair({ projectId, retouchedId })` → `ProjectSummary`：`derived_from = NULL, link_method = NULL, confidence = NULL`（回待配对）；
- 配对 / 取消后 `ProjectStats` 的 `retouchedOriginals` / `pendingPairing` 与 `retouched` / `pending` chips SHALL 立即反映。

#### Scenario: 人工配对与改配

- **WHEN** 对一张待配对成片取候选并 `pair` 到某原片，再 `unpair`，再 `pair` 到另一原片
- **THEN** 每次 `ProjectSummary` 的 `retouchedOriginals` / `pendingPairing` 相应变化；成片行 `link_method = 'manual'`、`confidence = 1`

### Requirement: 成片回填界面（回填弹窗 + 人工配对页 + 项目详情联动）

- **`ProjectDetail`** SHALL 增加「回填成片」按钮（`stats.originals === 0` 时禁用并提示「先往项目里加原片」）；成片 chip 有待配对时显示提示条「N 张成片待配对」+「去配对」入口；
- **`RetouchedBackfillDialog`**：步骤 1 认领（「选择成片文件夹…」`pickFolder` + 拖入区域：`getPathForFile(file)` 取路径，`preventDefault` + `stopPropagation` 阻止全局拖入导入同时触发）；步骤 2 执行（导入进度 `onImportProgress` / 匹配中）；步骤 3 摘要（数字取自 `BackfillReport`：「认领 N 张成片：显式 a · 基名 b · EXIF c」+「待配对 p 张（歧义 x · 无候选 y）」+「原片还缺成片 m 张」+「同一原片多张成片 k 处」+「去配对（p）」/「完成」）；空结果 / 失败提示；重复回填显示跳过数；
- **`PairingPage`**（全屏弹层 `role="dialog"` + `aria-modal="true"` + `useModalFocus` + Esc）：顶栏标题「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 | 已配对」；待配对视图 = 左列待配对成片列表（当前高亮）+ 成片大图 + 线索行（「与原片 <名字> 同名」/「EXIF 与 1 张原片一致」/「没有匹配线索」）+ 候选原片网格（候选为空时显示全部原片 + 搜索；候选带「已有 N 张成片」角标）；点选原片 = `pair` 并自动下一张；「跳过」留在待配对；全部处理完 → 完成态 +「返回项目」；已配对视图 = 已配对列表（成片 ↔ 原片 + 方式徽标 显式 / 基名 / EXIF / 人工）+「改配」/「取消配对」；空态「没有待配对的成片」；
- **项目详情展示**：成片来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）；原片有 ≥2 张成片时角标「成片 ×N」；配对 / 取消后进度与 chips 刷新；
- 新增用户可见文案全部走 `features/projects/copy.ts`（组件内无裸中文字面量）。

#### Scenario: 人工配对页点选闭环

- **WHEN** 回填后摘要点「去配对」进入配对页，对一张待配对成片点选候选原片，关闭配对页回到项目详情
- **THEN** 该成片 `derived_from` 写入、`link_method = 'manual'`；进度「已修」+1、待配对 -1；成片 chip 显示「人工」徽标；原片若已有 2 张成片则显示「成片 ×2」
