import type { CurriculumBank } from "../data/curriculum-types";
import { normalizeSnapshot } from "../learning/snapshot";
import { KidsStore, type ProgressSnapshot } from "../store";

export { normalizeSnapshot, SNAPSHOT_SCHEMA_VERSION } from "../learning/snapshot";

type Value = string | number | null;

export type KidsPreparedStatement = {
  bind(...values: Value[]): KidsPreparedStatement;
  first<T>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  raw<T = unknown[]>(): Promise<T[]>;
  run(): Promise<{ meta: { changes: number } }>;
};

export type KidsDatabase = {
  prepare(sql: string): KidsPreparedStatement;
  batch<T = unknown>(statements: KidsPreparedStatement[]): Promise<{ results: T[] }[]>;
};

type Row = { revision: number; snapshot: string };

export class ProgressConflict extends Error {}

export async function readProgress(db: KidsDatabase, ownerId: string, bank?: CurriculumBank) {
  const row = await db.prepare("SELECT revision, snapshot FROM kids_progress WHERE owner_id = ?")
    .bind(ownerId).first<Row>();
  const snapshot = row ? normalizeSnapshot(JSON.parse(row.snapshot)) as ProgressSnapshot : undefined;
  const store = new KidsStore(snapshot, bank);
  return { row, store };
}

export async function readStore(db: KidsDatabase, ownerId: string, bank?: CurriculumBank) {
  return (await readProgress(db, ownerId, bank)).store;
}

export async function writeProgress<T>(
  db: KidsDatabase,
  ownerId: string,
  apply: (store: KidsStore) => T,
  bank?: CurriculumBank,
): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { row, store } = await readProgress(db, ownerId, bank);
    const result = apply(store);
    const snapshot = JSON.stringify(store.snapshot(ownerId));
    if (row?.snapshot === snapshot) return result;
    const write = row
      ? db.prepare("UPDATE kids_progress SET revision = revision + 1, snapshot = ? WHERE owner_id = ? AND revision = ?")
          .bind(snapshot, ownerId, row.revision)
      : db.prepare("INSERT INTO kids_progress(owner_id, snapshot) VALUES (?, ?) ON CONFLICT(owner_id) DO NOTHING")
          .bind(ownerId, snapshot);
    if ((await write.run()).meta.changes === 1) return result;
  }
  throw new ProgressConflict();
}
