# Delta 规格 · data-schema（extend-pick-reply）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/data-schema/spec.md`。
> 状态：待施工（批次 4-D）。`CURRENT_SCHEMA` 11 → 12：新增回传标记表 `pick_reply_marks` + 索引 + 两个清理触发器；不动既有表与列。

---

## MODIFIED Requirements

### Requirement: Schema 版本与迁移（当前 `CURRENT_SCHEMA = 12`）

`CURRENT_SCHEMA` SHALL 由 11 增至 **12**（恰 +1）；`MIGRATION_STEPS` SHALL 连续新增 `{ version: 12, up: migrationV12 }`（无缺口）；`migrationV12` 定义在 `src/main/pickReplyMarks.ts`（新文件），使用 `IF NOT EXISTS` 保持幂等：

| 表 | 列 |
| --- | --- |
| `pick_reply_marks` | `session_id INTEGER NOT NULL`、`item_id INTEGER NOT NULL`、`action TEXT NOT NULL`（`keep` / `fix` / `reject`）、`source TEXT NOT NULL`（`slot` / `paired`）、`created_at INTEGER NOT NULL`、`PRIMARY KEY (session_id, item_id)` |

外加：

```sql
CREATE INDEX IF NOT EXISTS idx_pick_reply_marks_item ON pick_reply_marks(item_id);
CREATE TRIGGER IF NOT EXISTS trg_pick_sessions_delete_marks
AFTER DELETE ON pick_sessions
BEGIN
  DELETE FROM pick_reply_marks WHERE session_id = OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS trg_items_purge_pick_reply_marks
AFTER DELETE ON items
BEGIN
  DELETE FROM pick_reply_marks WHERE item_id = OLD.id;
END;
```

- `db.ts`（快照 777）SHALL NOT 增加非空行：`CURRENT_SCHEMA` 同行改数字；新增 `import { migrationV12 } from './pickReplyMarks'` 与 `MIGRATION_STEPS` 一项（+2 行）须以同文件删旧注释 / 合并短行等量置换；
- SHALL NOT 修改既有表 / 既有列语义（`items`、`pick_sessions`、`pick_items`、`project_items`、`cull_*`、FTS 触发器等不动）；不改变既有迁移步骤；无外键约束（关系由应用事务 + 触发器维护）；
- 既有测试中涉及 schema 版本 / `CURRENT_SCHEMA` 的断言 SHALL 同步为 12（数量不减）；
- 新库（0→12）、旧库（11→12）、重复迁移幂等三条路径都必须通过；旧库既有数据（含 `pick_items.action`）保持不变；
- **备份兼容**：schema 12 库备份 → verify → 恢复后 `pick_reply_marks` 数据保留；schema 11 旧备份恢复后能升 12（测试覆盖）。

#### Scenario: 旧库升级与清理触发器

- **WHEN** 用 `user_version = 11` 的旧库打开应用（或测试走 `migrationV12` 两次）；删除一条 `pick_sessions` / purge 一条 `items`
- **THEN** 库升到 12、`pick_reply_marks` + 索引 + 两触发器存在；既有数据完整；重复执行不报错不丢数据；`CURRENT_SCHEMA === 12`；删会话 / purge 照片后对应 marks 行被自动清除
