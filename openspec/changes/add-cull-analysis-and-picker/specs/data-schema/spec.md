# Delta 规格 · data-schema（add-cull-analysis-and-picker）

> 变更类型：MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/data-schema/spec.md`。
> 状态：待施工。`CURRENT_SCHEMA` 9 → 10：新增挑片分析结果表（`cull_*`）；不动既有表与列。

---

## MODIFIED Requirements

### Requirement: Schema 版本与迁移（当前 `CURRENT_SCHEMA = 10`）

`CURRENT_SCHEMA` SHALL 由 9 增至 **10**（恰 +1）；`MIGRATION_STEPS` SHALL 连续新增 `{ version: 10, up: migrationV10 }`（无缺口）；`migrationV10` 定义在 `src/main/cull/schema.ts`（新文件），使用 `IF NOT EXISTS` 保持幂等：

| 表 | 列 |
| --- | --- |
| `cull_groups` | `id INTEGER PRIMARY KEY AUTOINCREMENT`、`kind TEXT NOT NULL`（`similar` / `burst`）、`keep_item_id INTEGER`、`created_at INTEGER NOT NULL` |
| `cull_group_items` | `group_id INTEGER NOT NULL`、`item_id INTEGER NOT NULL`、`score REAL`、`suggested INTEGER NOT NULL DEFAULT 0`、`PRIMARY KEY(group_id, item_id)` |
| `cull_item_flags` | `item_id INTEGER NOT NULL`、`kind TEXT NOT NULL`、`score REAL NOT NULL`、`created_at INTEGER NOT NULL`、`PRIMARY KEY(item_id, kind)` |
| `cull_dismissals` | `item_id INTEGER NOT NULL`、`kind TEXT NOT NULL`、`created_at INTEGER NOT NULL`、`PRIMARY KEY(item_id, kind)` |
| `cull_meta` | `key TEXT PRIMARY KEY`、`value TEXT` |

外加 `CREATE INDEX IF NOT EXISTS idx_cull_group_items_item ON cull_group_items(item_id)`。

- `db.ts`（快照 777）SHALL NOT 增加非空行：`CURRENT_SCHEMA` 同行改数字；新增 `import { migrationV10 } from './cull/schema'` 与 `MIGRATION_STEPS` 一项（+2 行）须以同文件删旧注释 / 合并短行等量置换；
- SHALL NOT 修改既有表 / 既有列语义（`items`、`override*`、FTS 触发器等不动）；不改变既有迁移步骤；
- 既有测试中涉及 schema 版本 / `CURRENT_SCHEMA` 的断言 SHALL 同步为 10（数量不减）；
- 新库（0→10）、旧库（9→10）、重复迁移幂等三条路径都必须通过，既有数据（`items`、评级、旗标等）保持不变。

#### Scenario: 旧库升级与幂等

- **WHEN** 用 `user_version = 9` 的旧库打开应用（或测试走 `migrationV10` 两次）
- **THEN** 库升到 10、五张 `cull_*` 表与索引存在；既有数据完整；重复执行不报错、不丢数据；`CURRENT_SCHEMA === 10`
