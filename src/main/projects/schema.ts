import type Database from 'better-sqlite3'

/**
 * Schema 11：项目一级实体。
 * 全部 IF NOT EXISTS，重复执行幂等；只新增 projects / project_items 两表与索引、purge 清理触发器，
 * 不动既有表结构 / 列语义。外键默认关闭，关系由 store 事务 + 触发器维护。
 */
export function migrationV11(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      delivered_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS project_items (
      project_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'original',
      derived_from INTEGER,
      link_method TEXT,
      confidence REAL,
      added_at INTEGER NOT NULL,
      PRIMARY KEY (project_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_project_items_item ON project_items(item_id);
    CREATE INDEX IF NOT EXISTS idx_project_items_derived ON project_items(project_id, derived_from);
    CREATE TRIGGER IF NOT EXISTS trg_items_purge_project_items
    AFTER DELETE ON items
    BEGIN
      DELETE FROM project_items WHERE item_id = OLD.id OR derived_from = OLD.id;
    END;
  `)
}
