import type Database from 'better-sqlite3'

/**
 * Schema 10：挑片分析结果表。
 * 全部 IF NOT EXISTS，重复执行幂等；只新增 cull_* 五表，不动既有表结构 / 列语义。
 */
export function migrationV10(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cull_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      keep_item_id INTEGER,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cull_group_items (
      group_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      score REAL,
      suggested INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (group_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_cull_group_items_item ON cull_group_items(item_id);
    CREATE TABLE IF NOT EXISTS cull_item_flags (
      item_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      score REAL NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (item_id, kind)
    );
    CREATE TABLE IF NOT EXISTS cull_dismissals (
      item_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (item_id, kind)
    );
    CREATE TABLE IF NOT EXISTS cull_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `)
}
