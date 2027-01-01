# 规格 · data-schema（数据结构与迁移）

> 当前事实规格（初稿）。任何 schema 改动需 Ask first，并遵守宪章 III。

---

## ① 当前事实

- `CURRENT_SCHEMA = 12`（`src/main/db.ts`；2027-01-01 批次 4-D 由 11 升 12），存于 SQLite `PRAGMA user_version`。
- 版本链：
  - 1 基础表与索引（含 FTS5 trigram 虚表与触发器）
  - 2 数据安全、配对/连拍/堆叠、语义索引、自动分类与 AI 评分
  - 3 文件夹层级与后续批次
  - 4 人像检测缓存 `person_flags`
  - 5 人像人工纠错：`override` / `override_at` / `override_model` 三列
  - 6 AI 评分物化到 `items.ai_score`
  - 7 分类类目 `tag_categories` 跟图库走，种入默认 14 类
  - 8 `auto_tags(category)` 索引，服务人像降级查询
  - 9 `llm_cache` 结果缓存表 + `idx_llm_cache_capability` / `idx_llm_cache_last_hit`
  - 10 挑片分析结果表（`src/main/cull/schema.ts` 的 `migrationV10`，全部 `IF NOT EXISTS`）：`cull_groups(id, kind 'similar'|'burst', keep_item_id, created_at)`、`cull_group_items(group_id, item_id, score, suggested, PK(group_id,item_id))` + `idx_cull_group_items_item`、`cull_item_flags(item_id, kind, score, created_at, PK(item_id,kind))`、`cull_dismissals(item_id, kind, created_at, PK(item_id,kind))`、`cull_meta(key PK, value)`
  - 11 项目表（`src/main/projects/schema.ts` 的 `migrationV11`，全部 `IF NOT EXISTS`）：`projects(id PK AUTOINCREMENT, name, client, note, created_at, updated_at, delivered_at)`、`project_items(project_id, item_id, role 'original'|'retouched', derived_from, link_method 'explicit'|'basename'|'exif'|'manual', confidence, added_at, PK(project_id,item_id))` + `idx_project_items_item` + `idx_project_items_derived` + 触发器 `trg_items_purge_project_items AFTER DELETE ON items`（删 `items` 时清 `project_items` 中 `item_id` 或 `derived_from` 指向它的行）
  - 12 回传标记表（`src/main/pickReplyMarks.ts` 的 `migrationV12`，全部 `IF NOT EXISTS`）：`pick_reply_marks(session_id, item_id, action 'keep'|'fix'|'reject', source 'slot'|'paired', created_at, PK(session_id, item_id))` + `idx_pick_reply_marks_item` + 触发器 `trg_pick_sessions_delete_marks AFTER DELETE ON pick_sessions`（删本单 marks；仅在 `pick_sessions` 存在时创建）与 `trg_items_purge_pick_reply_marks AFTER DELETE ON items`（删该 item 的 marks）
- 迁移入口：`MIGRATION_STEPS`，逐步执行；建表/建索引用 `IF NOT EXISTS`，加列经 `ensureColumn`。
- 历史目录迁移链：`LEGACY_APP_DIRS = ['砚白', '片匣', '月相', 'lunaris', '月巢', 'moonnest', 'image-nest']`（`src/main/index.ts`）。**历史项不可增删改**。
- 人像模型查找另有目录别名：`['lunaris', 'image-nest', 'moonnest', '月巢']`（`src/main/clip/models.ts`），属同一历史链，同样不可改。

---

## ② 硬约束

1. 加表或加列 → `CURRENT_SCHEMA` **恰好 +1**，并新增 `migrationVn` 到 `MIGRATION_STEPS`，版本号连续无缺口。
2. 每个迁移步骤必须幂等：老库可从任意版本启动并收敛；重复执行不报错、不丢数据。
3. `override` / `override_at` / `override_model` 三列**永久保留**，不进任何 upsert 的 SET 清单（用户显式清除标记是唯一例外，且必须可追踪）。见宪章 II 与 `portrait-detection` 域。
4. `LEGACY_APP_DIRS` 的历史项不可改；只能追加全新版本目录名，且必须 Ask first。
5. FTS 触发器只监听检索列（`name` / `note` / `url`）；改评分、旗标、`ai_score` 不得触发索引重建。
6. 不改变既有列语义：`mtime` 存拍摄时间、`file_mtime` 存文件修改时间（用于缓存指纹与"刷新图库"识别覆盖）。

---

## ③ 判定 / 验收

- [ ] diff 中 `CURRENT_SCHEMA` 增量恰为 1，`MIGRATION_STEPS` 只新增一步且版本号连续。
- [ ] 空库新建与 `user_version = 0` 老库升级两条路径均通过；重复迁移幂等。
- [ ] 不存在裸 `ALTER TABLE ADD COLUMN` 或裸 `CREATE TABLE` / `CREATE INDEX`。
- [ ] 人工结论写入后跑迁移与模型重检，三列值保持不变。
- [ ] `npm run typecheck` 与 `npm test` 全绿（基线 38 文件 / 240 测试）。
- [x] 2026-12-31 批次 3-C：`CURRENT_SCHEMA = 10`（`MIGRATION_STEPS` 连续加 v10，`migrationV10` 在 `src/main/cull/schema.ts`）；新库 / 旧库 9→10 / 重复迁移幂等（`src/main/cull/report.test.ts` 覆盖）；`db.ts` 非空行 777 持平（迁移 DDL 外置 + 注释等量置换）；既有数据（`items` / rating / flag）不变。
- [x] 2027-01-01 批次 4-A：`CURRENT_SCHEMA = 11`（`MIGRATION_STEPS` 连续加 v11，`migrationV11` 在 `src/main/projects/schema.ts`）；`projects` / `project_items` + 两索引 + `trg_items_purge_project_items`；新库 / 旧库 10→11 / 重复迁移幂等 / purge 触发器（`src/main/projects/schema.test.ts` 4 用例覆盖）；备份兼容（`src/main/projects/backup.test.ts` 2 用例）；`db.ts` 非空 777 持平；旧库 `items` 原样、无项目行（全部归未分组）；`cull/report.test.ts` 既有断言同步 11。
- [x] 2027-01-01 批次 4-D：`CURRENT_SCHEMA = 12`（`MIGRATION_STEPS` 连续加 v12，`migrationV12` 在 `src/main/pickReplyMarks.ts`）；`pick_reply_marks` + `idx_pick_reply_marks_item` + `trg_pick_sessions_delete_marks` / `trg_items_purge_pick_reply_marks`；新库 / 旧库 11→12 / 重复迁移幂等 / 删除会话与 purge 触发器（`src/main/pickReplyMarks.test.ts` 覆盖）；备份兼容（`pickReplyMarks.test.ts` + `projects/backup.test.ts` 通过）；`db.ts` 非空 777 持平；既有断言同步 12（`cull/report.test.ts`、`projects/schema.test.ts`、`projects/backup.test.ts`，数量不减）。
