# 归档说明 · add-retouched-backfill（批次 4-B：成片回填——认领、匹配与人工配对）

**归档日期**：2027-01-01
**施工方**：Trae（commit `7f934ea feat(projects): 批次 4-B 成片回填（认领、匹配与人工配对）`，24 文件 +3,154/−182）
**提案方 / 验收方**：WorkBuddy（四件套 `97eff63`，含 4-A/4-C 归档后的场景顺延；验收含全套命令复跑、快照行数核对、源码审阅、30 样本匹配率核对、基线截图人工复核）
**结果**：**14/14 条验收通过** → 本 change 归档；2 份 delta 已合入 `projects` / `workspace-ux`；行数快照无变化（全部持平或下降）。
**性质**：把成片「认领」进项目并自动匹配回原片（**显式 → 基名容错 → EXIF 指纹**），低置信度 / 冲突进**人工配对页**；写 `project_items` 的 `retouched` 行（`derived_from` / `link_method` / `confidence`）；让 4-A 的「已修 / 成片 / 待修」生效。**零新依赖；无 schema 变更（仍 11）；`db.ts` / `ipc.ts` / `App.tsx` / `PickDelivery.tsx` / `DeliverMode.tsx` 0 diff。**

---

## 交付物（commit `7f934ea`）

| 类型 | 文件 / 改动 |
| --- | --- |
| 主进程 `src/main/projects/` | **新** `match.ts`（263 非空，纯函数）：`normalizeStem`（去目录 / 去最后扩展名 / trim / 小写）、`stripSuffixes`（循环剥尾：`成片\|edit\|retouched\|final` 可带 `_ - 空格` + `(1)/(1)` 全半角；不剥 `-v2` / `_copy`；剥空回退原值）、`exifFingerprint` / `exifMatches`（`takenAt` 截秒相等 + `camera` trim 小写相等 + `focal/aperture/shutter` 至少 2 项非空且相等）、`matchRetouched`（四档先到先得：`explicit` 1 / `basename` 0.85 / `exif` 0.8 / `unmatched`；多候选 → `ambiguous` 待配对；多张成片 → 同一原片允许并计 `multiPerOriginal`）、`summarizeMatches`、`candidatesFor`；**新** `backfill.ts`（185）：`runBackfill({ projectId, paths })` —— 路径展开（目录递归 + `SUPPORTED_EXT` / 文件直收 / 去重 / 字典序；0 个抛「没有找到可认领的图片」）→ 未入库走 `importPaths`（`import:progress` + `invalidateItemTotals` + `startWatching` 广播 `library:changed`）→ 跳过 original / 已认领（幂等）→ `matchRetouched` → 单事务写 `retouched` 行（pending 行三列为 NULL）→ `BackfillReport{claimed, imported, skippedOriginal, skippedExisting, linked{explicit,basename,exif}, pending, ambiguous, unmatched, multiPerOriginal, originalsWithoutRetouched}`；**扩** `store.ts`（297 → **343**）：`candidates(projectId, retouchedId)`（`{itemId, name, reason, alreadyRetouched}`，无候选 `[]`）、`pair(...)`（校验同项目且 role 正确；`derived_from` + `link_method='manual'` + `confidence=1`，可改配）、`unpair(...)`（回 pending）、`requireRetouched`；**扩** `ipc.ts`（52 → **82**）：`projects:backfill`（`event.sender.send('import:progress')` 推进度）、`projects:candidates`、`projects:pair`、`projects:unpair` |
| `preload` / `types` | `preload`（**366** 持平）：`projectsBackfill` / `projectsCandidates` / `projectsPair` / `projectsUnpair`；`types.ts`（**1307** 持平）：`BackfillCounts`、`BackfillReport`、`BackfillInput`、`PairCandidate`、`PairInput`、`UnpairInput`（压行等量置换） |
| 渲染层 `features/projects/` | **新** `RetouchedBackfillDialog.tsx`（168）：步骤 1 认领（`pickFolder` + 拖入区域 `getPathForFile` 且 `stopPropagation` 阻止 App 全局拖入导入）→ 步骤 2 执行（`onImportProgress` 进度 / 匹配中）→ 步骤 3 摘要（`BackfillReport` 数字：「认领 N 张成片：显式 a · 基名 b · EXIF c」「待配对 p（歧义 x · 无候选 y）」「原片还缺成片 m」「同一原片多张成片 k」+「去配对(p)」/「完成」；重复回填显示跳过数；空结果 / 失败提示）；**新** `PairingPage.tsx`（230，全屏弹层）：顶栏「配对成片」+ 进度「待配对 x / y」+ 页签「待配对 \| 已配对」；`PairingCandidates.tsx`（121）：候选原片网格（`已有 N 张成片` 角标；候选为空 → 全部原片 + 搜索）；`PairingPairedList.tsx`（165）：已配对列表 + 方式徽标（显式 / 基名 / EXIF / 人工）+ 改配 / 取消配对；`usePairing.ts`（206）：状态 + IPC + 自动下一张 / 跳过；**扩** `ProjectDetail.tsx`（255 → **343**）：「回填成片」按钮（无原片禁用 + 提示）、待配对提示条「N 张成片待配对」+「去配对」、弹层 `onDialogChange` 接线（DeliverMode 0 diff）；`ProjectPhotoGrid.tsx`（78 → **111**）：成片来源徽标 + 原片「成片 ×N」角标 + 待配对卡「去配对」；`useProjects.ts`（130 → **177**）、`copy.ts`（103 → **178**）、`projectView.ts`（56 → **135**）+ 测试（91 → **189**） |
| 测试（新 3 文件 / **+38 用例**） | `match.test.ts` 16（含 **30 样本匹配率**：正例 27/27 自动匹配（整体 27/30 = 90%）+ 反例 3/3 进待配对且不误配）、`backfill.test.ts` 9、`pairing.test.ts` 9、`projectView.test.ts` +4（9 → 13）→ `npm test` **79 文件 / 511 用例**（+3 / +38） |
| 截图 | `check-screenshots.mjs`（+97）：新增 **`15-pairing`**（待配对 1 / 6、候选原片带「已有 2 张成片」角标、线索行「与原片同名（2 张候选）」+ 跳过）；更新 **`14-project-detail`**（回填后：入围 6 · 已修 4 · 已选 3 · 已交付 0；成片 chip 6 张 + 来源徽标 显式 / 基名 / EXIF / 人工 / 待配对 / 基名；提示条「1 张成片待配对」+ 去配对）；`manifest.json` 15 场景 |

**行数核对**：新文件全部 ≤350（`backfill.test.ts` 349、`store.ts` 343、`ProjectDetail.tsx` 343、`match.test.ts` 336、`match.ts` 263、`PairingPage.tsx` 230、`usePairing.ts` 206、`backfill.ts` 185、`RetouchedBackfillDialog.tsx` 168、`PairingPairedList.tsx` 165、`PairingCandidates.tsx` 121、`useProjects.ts` 177、`copy.ts` 178、`projectView.ts` 135、`ProjectPhotoGrid.tsx` 111、`ipc.ts` 82）；快照文件 `db.ts` 777 / `ipc.ts` 1599 / `preload` 366 / `types.ts` 1307 / `App.tsx` 2431 / `PickDelivery` 600 / `pick.ts` 527 全部持平。

---

## 验收证据（14 条）

| # | 条款 | 结果 |
| --- | --- | --- |
| 1 | `match.ts` 纯函数 | ✅ 源码审阅（无 Electron / SQLite 依赖）+ `match.test.ts` 16 用例：`normalizeStem` / `stripSuffixes`（5 类容错 + 全角括号 + 组合 + 大小写 + 不误剥 + 剥空回退）/ `exifMatches`（三项条件）/ 四档分类 / 多候选 ambiguous / 一对多 / `summarizeMatches` / `candidatesFor` |
| 2 | 30 个典型命名样本 ≥90% | ✅ `match.test.ts:243-345`：正例 27/27 自动匹配（同基名 6 + 容错 12 + EXIF 改名 9），反例 3/3 进待配对且不误配；整体 27/30 = 90%；测试名含比例断言 |
| 3 | 回填执行 | ✅ `backfill.ts` 审阅 + `backfill.test.ts` 9 用例（目录递归 / 文件直收 / 去重；未入库走 `importPaths`；跳过 original / 已认领幂等；空结果抛错；多成片同一原片；多候选）；`BackfillReport` 全字段 |
| 4 | 候选与配对 | ✅ `store.ts` `candidates` / `pair` / `unpair` 源码审阅 + `pairing.test.ts` 9 用例（候选 reason / alreadyRetouched / 空候选；pair 校验 + manual / 1.0 + 改配覆盖；unpair 回待配对） |
| 5 | 统计与 chips 生效 | ✅ 回填后 `retouched / retouchedOriginals / pendingPairing` 与成片 / 待修 chips 正确；pair / unpair 后同步变化 —— `pairing.test.ts` 覆盖 + 基线 14 图复核（已修 4 / 5 张已配对成片 分布 4 张原片 / 待配对 1） |
| 6 | IPC / preload / types | ✅ 4 新通道（`projects/ipc.ts` 追加，`ipc.ts` 1599 **0 diff**）；`preload` 366 / `types.ts` 1307 非空行不增；`App.tsx` / `db.ts` / `PickDelivery.tsx` / `DeliverMode.tsx` 0 diff |
| 7 | 回填弹窗 | ✅ `RetouchedBackfillDialog.tsx` 审阅：`pickFolder` + 拖入（`getPathForFile` + `stopPropagation` 双保险）→ 执行进度 → 摘要（数字取自 `BackfillReport`）+ 去配对 / 完成；空结果 / 失败提示；重复回填跳过数；成功刷新项目详情 |
| 8 | 人工配对页 | ✅ 基线 `15-pairing.png` 人工复核 + 组件审阅：全屏弹层（`role="dialog"` + `aria-modal` + `useModalFocus` + Esc）；待配对列表 / 成片大图 / 线索行「与原片同名（2 张候选）」/ 候选原片网格（`DSC001.jpg` 带「已有 2 张成片」角标、`DSC001_成片.jpg`）/ 跳过；已配对视图含改配 / 取消配对；空态 |
| 9 | 项目详情联动 | ✅ `14-project-detail.png` 复核：「回填成片」按钮（无原片禁用逻辑见代码）；成片来源徽标（显式 / 基名 / EXIF / 人工 / 待配对）；待配对提示条 + 去配对；原片「成片 ×N」角标（`ProjectPhotoGrid.tsx` 审阅） |
| 10 | i18n 预留 | ✅ 新 tsx / ts（`RetouchedBackfillDialog` / `PairingPage` / `PairingCandidates` / `PairingPairedList` / `usePairing`）中文 grep 仅注释；新增文案全部 `copy.ts`（103 → 178 行） |
| 11 | 截图 | ✅ 15 场景：新增 `15-pairing` + 更新 `14-project-detail`；复跑 **15 场景通过**（14 / 15 均 0 差异；其余 13 场景与基线一致；`13-pick-export-pdf` 380 px / 0.0279%，系既有日期文案问题，见观察） |
| 12 | 边界与行数 | ✅ `pick*.ts` / `repo.ts` / `importer.ts` / `finals.ts` / `xmp.ts` / `settings.ts` / `sync.ts` / `db.ts` / `ipc.ts` / `App.tsx` / `PickDelivery.tsx` / `DeliverMode.tsx` 0 diff；`package*.json` 无 diff；新文件 ≤350；快照持平 |
| 13 | 测试与守卫 | ✅ 新增 38 用例（≥25）；`npm test` **79 文件 / 511 用例** 全过；`typecheck` ✓、`check:contrast` ✓、`check:ui-guards` ✓、`check:icon` ✓、`check:architecture` ✓（271 文件、快照 29）、`build` ✓ |
| 14 | 走查与交付 | ✅ 按 4-B `tasks.md` T14 走查（建项目 → 5 类命名 + 改名保留 EXIF + 无 EXIF 成片 → 回填（选文件夹 / 拖入）→ 摘要 → 配对页点选 / 跳过 / 改配 / 取消配对 → 进度与 chips → 重跑幂等 → 移出原片级联）；commit `7f934ea`（含「批次 4-B」）；未建 tag / 未 push / 未归档（本文件由 WorkBuddy 归档） |

---

## 观察与后续（非阻塞）

- **`match.ts` 的 `stripSuffixes` 细节**：正则 `(?:[ _-])*(?:成片|edit|retouched|final)$` 允许后缀前无分隔符（如 `DSC001final` 也会被剥）——范围略宽于「可带前置分隔符」，对常见导出命名无害；如后续要更保守可收紧。另外 `basename` 档要求 `original.exact !== exact`，即“成片与原片完全同名”走 `explicit` 档，语义清晰。
- **30 样本口径**：测试把「正例 27 全中」计为 90%（27/30），与任务单「≥90% 常见导出命名自动匹配」口径一致；反例 3 个用于验证不误配（并非命名常见度）。
- **`store.ts` 逼近上限**：343/350 非空行（4-B 加了 candidates/pair/unpair 与辅助），后续若继续扩该文件需先拆分（例如 `storePair.ts`）。
- **`PairingPage` / `RetouchedBackfillDialog` 的弹层状态**：通过 `ProjectDetail` 的 `onDialogChange` 接入 4-A 既有的 `projectDialogOpen` → `modalOpen` → `onModalChange`，`DeliverMode.tsx` 因此 0 diff（符合预期）。
- **`13-pick-export-pdf` 仍带 0.0279% 文本差异**（弹窗默认标题 / 水印含 `today()`、信息面板显示拍摄 / 导入时间）；与 4-B 无关，仍低于 0.05% 阈值。建议后续小修该场景确定性（固定标题 / 水印输入）。
- **`check:screenshots` 末尾清理提示**：与上一批次相同——沙箱批量删除保护导致「视觉回归通过 ✓」之后清理 `.smoke/visual-*` 时抛错（环境问题，`.smoke/` 已 gitignore）。
- **未做（按计划）**：视觉指纹兜底（第二版）；选片册生成 / 回传解析 / 交付打包（后续 change）；「成片」在项目内按 `link_method` 筛选（chips 仅按角色与配对状态区分）。

---

## 对后续批次的意义

- 批次 4 至此：spike ✅ → 4-C PDF 选片册 ✅ → 4-A 项目 ✅ → **4-B 成片回填 ✅**。剩余：`pickReply` 编号回传扩展（同时挂原片与成片、区间 / 顿号 / `要 / 要修 / 不要` 别名、成片加选反查原片补修队列）、交付增强（导出校验报告、项目一键打包交付）。
- 项目内「原片 ↔ 成片」关系（`derived_from` + `link_method` + `confidence`）已就绪：回传解析可直接写回两侧 `pick_items`，交付打包可按项目取「已选」原片对应成片。
- 当前测试基线 **79 文件 / 511 用例**；截图 **15 场景**（`15-pairing` 最新）。
