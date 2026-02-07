import Database from "better-sqlite3";
import { drizzle, BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "fs";
import path from "path";
import * as schema from "./schema.js";

export type DB = BetterSQLite3Database<typeof schema>;

export function createDatabase(dbPath?: string): { db: DB; close: () => void } {
  const resolved =
    dbPath || process.env.DB_PATH || path.join(process.cwd(), "data", "inventory.db");

  if (resolved !== ":memory:") {
    mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const sqlite = new Database(resolved);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS stores (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      address    TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      name       TEXT    NOT NULL,
      category   TEXT    NOT NULL,
      price      REAL    NOT NULL,
      quantity   INTEGER NOT NULL DEFAULT 0,
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const db = drizzle(sqlite, { schema });

  return { db, close: () => sqlite.close() };
}
