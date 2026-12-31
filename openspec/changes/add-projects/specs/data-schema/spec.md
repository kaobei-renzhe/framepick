# Delta 规格 · data-schema（add-projects）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/data-schema/spec.md`。
> 状态：待施工（批次 4-A）。`CURRENT_SCHEMA` 10 → 11：新增项目两张表（`projects` / `project_items`）+ 索引 + purge 清理触发器；不动既有表与列。

---

## MODIFIED Requirements

### Requirement: Schema 版本与迁移（当前 `CURRENT_SCHEMA = 11`）

`CURRENT_SCHEMA` SHALL 由 10 增至 **11**（恰 +1）；`MIGRATION_STEPS` SHALL 连续新增 `{ version: 11, up: migrationV11 }`（无缺口）；`migrationV11` 定义在 `src/main/projects/schema.ts`（新文件），使用 `IF NOT EXISTS` 保持幂等：

| 表 | 列 |
| --- | --- |
| `projects` | `id INTEGER PRIMARY KEY AUTOINCREMENT`、`name TEXT NOT NULL`、`client TEXT NOT NULL DEFAULT ''`、`note TEXT NOT NULL DEFAULT ''`、`created_at INTEGER NOT NULL`、`updated_at INTEGER NOT NULL`、`delivered_at INTEGER` |
| `project_items` | `project_id INTEGER NOT NULL`、`item_id INTEGER NOT NULL`、`role TEXT NOT NULL DEFAULT 'original'`（`original` / `retouched`）、`derived_from INTEGER`、`link_method TEXT`（`explicit` / `basename` / `exif` / `manual`）、`confidence REAL`、`added_at INTEGER NOT NULL`、`PRIMARY KEY (project_id, item_id)` |

外加 `CREATE INDEX IF NOT EXISTS idx_project_items_item ON project_items(item_id)`、`CREATE INDEX IF NOT EXISTS idx_project_items_derived ON project_items(project_id, derived_from)`，以及触发器：

```sql
CREATE TRIGGER IF NOT EXISTS trg_items_purge_project_items
AFTER DELETE ON items
BEGIN
  DELETE FROM project_items WHERE item_id = OLD.id OR derived_from = OLD.id;
END;
```

- `db.ts`（快照 777）SHALL NOT 增加非空行：`CURRENT_SCHEMA` 同行改数字；新增 `import { migrationV11 } from './projects/schema'` 与 `MIGRATION_STEPS` 一项（+2 行）须以同文件删旧注释 / 合并短行等量置换；
- SHALL NOT 修改既有表 / 既有列语义（`items`、`cull_*`、`pick_*`、FTS 触发器等不动）；不改变既有迁移步骤；无外键约束（关系由 store 事务 + 触发器维护）；
- 既有测试中涉及 schema 版本 / `CURRENT_SCHEMA` 的断言 SHALL 同步为 11（数量不减）；
- 新库（0→11）、旧库（10→11）、重复迁移幂等三条路径都必须通过；旧库 `items` 等既有数据保持不变、升级后无任何 `project_items` 行（照片全部归「未分组」）；
- **备份兼容**：schema 11 库备份 → verify → 恢复后 `projects` / `project_items` 数据保留；schema 10 旧备份恢复后能升 11（测试覆盖）。

#### Scenario: 旧库升级与幂等

- **WHEN** 用 `user_version = 10` 的旧库打开应用（或测试走 `migrationV11` 两次），并 purge 一个属于项目的 `items` 行
- **THEN** 库升到 11、`projects` / `project_items` 两表 + 两索引 + 触发器存在；既有数据完整；重复执行不报错、不丢数据；`CURRENT_SCHEMA === 11`；被 purge 照片的 `project_items` 引用（`item_id` 或 `derived_from`）自动清除
