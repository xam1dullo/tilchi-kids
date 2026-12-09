import { KidsStore, type ProgressSnapshot } from "../store";

type Value = string | number | null;

type Statement = {
  bind(...values: Value[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
};

export type KidsDatabase = {
  prepare(sql: string): Statement;
};

type Row = { revision: number; snapshot: string };

export class ProgressConflict extends Error {}

async function readProgress(db: KidsDatabase, ownerId: string) {
  const row = await db.prepare("SELECT revision, snapshot FROM kids_progress WHERE owner_id = ?")
    .bind(ownerId).first<Row>();
  const store = new KidsStore(row ? JSON.parse(row.snapshot) as ProgressSnapshot : undefined);
  return { row, store };
}

export async function readStore(db: KidsDatabase, ownerId: string) {
  return (await readProgress(db, ownerId)).store;
}

export async function writeProgress<T>(
  db: KidsDatabase,
  ownerId: string,
  apply: (store: KidsStore) => T,
): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { row, store } = await readProgress(db, ownerId);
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
