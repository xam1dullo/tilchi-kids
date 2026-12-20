import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { KidsDatabase, KidsPreparedStatement } from "./progress";

const MIGRATIONS = ["0001_init.sql", "0002_accounts_progress.sql", "0003_curriculum_srs.sql", "0004_c1_1_prompt.sql"];

export function migrationSql(name: string): string {
  return readFileSync(new URL(`../../migrations/${name}`, import.meta.url), "utf8");
}

export function migratedSqlite(): DatabaseSync {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const name of MIGRATIONS) sqlite.exec(migrationSql(name));
  return sqlite;
}

export type TestD1 = KidsDatabase & {
  sqlite: DatabaseSync;
  /** Runs before each statement executes; lets a test simulate a racing writer. */
  beforeStatement?: (sql: string) => void;
  batchCalls: number;
};

// Minimal D1 facade over node:sqlite, mirroring the one in src/index.test.ts.
export function createTestD1(sqlite: DatabaseSync = migratedSqlite()): TestD1 {
  const db: TestD1 = {
    sqlite,
    batchCalls: 0,
    prepare(sqlText) {
      const query = sqlite.prepare(sqlText);
      const statement = (params: (string | number | null)[]): KidsPreparedStatement => ({
        bind: (...values) => statement(values),
        first: async <T>() => {
          db.beforeStatement?.(sqlText);
          return (query.get(...params) ?? null) as T | null;
        },
        all: async <T = Record<string, unknown>>() => {
          db.beforeStatement?.(sqlText);
          return { results: query.all(...params) as T[] };
        },
        raw: async <T = unknown[]>() => {
          db.beforeStatement?.(sqlText);
          const rows = query.all(...params) as Record<string, unknown>[];
          return rows.map((row) => Object.values(row)) as T[];
        },
        run: async () => {
          db.beforeStatement?.(sqlText);
          return { meta: { changes: Number(query.run(...params).changes) } };
        },
      });
      return statement([]);
    },
    batch: async <T = unknown>(statements: KidsPreparedStatement[]) => {
      db.batchCalls++;
      sqlite.exec("BEGIN");
      try {
        const out: { results: T[] }[] = [];
        for (const stmt of statements) out.push(await stmt.all<T>());
        sqlite.exec("COMMIT");
        return out;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return db;
}
