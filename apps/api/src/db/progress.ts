import { and, eq, sql } from "drizzle-orm";
import { createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";
import type { CurriculumBank } from "../data/curriculum-types";
import { normalizeSnapshot } from "../learning/snapshot";
import { AGE_BANDS, PROGRESSION_STAGES } from "../learning/policy";
import { KidsStore, type ProgressSnapshot } from "../store";
import { createDrizzle, type KidsDrizzleDb } from "./curriculum-repo";
import { kidsProgress } from "./schema";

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

export class ProgressConflict extends Error {}

// Row shape as stored in D1, validated with the drizzle-orm/zod schema.
const progressRowSchema = createSelectSchema(kidsProgress).pick({
  revision: true,
  snapshot: true,
});

export type ProgressRow = z.infer<typeof progressRowSchema>;

// Shape guaranteed by normalizeSnapshot(): a plain object with schemaVersion 1
// and, when present, canonical age-band fields. Extra legacy fields pass through.
const normalizedSnapshotSchema = z.looseObject({
  schemaVersion: z.literal(1),
  ageBand: z.enum(AGE_BANDS).optional(),
  progressionStage: z.literal(PROGRESSION_STAGES).optional(),
});

// Decodes the JSON text of kids_progress.snapshot. Invalid JSON keeps the old
// behavior (throws); any JSON value is passed through normalizeSnapshot().
export function decodeSnapshot(snapshotJson: string): ProgressSnapshot {
  const normalized = normalizeSnapshot(JSON.parse(snapshotJson));
  return normalizedSnapshotSchema.parse(normalized) as ProgressSnapshot;
}

export function asDrizzle(db: KidsDatabase | KidsDrizzleDb): KidsDrizzleDb {
  if (typeof (db as Partial<KidsDatabase>).prepare === "function") {
    return createDrizzle(db as KidsDatabase);
  }
  return db as KidsDrizzleDb;
}

export async function readProgress(db: KidsDatabase | KidsDrizzleDb, ownerId: string, bank?: CurriculumBank) {
  const orm = asDrizzle(db);
  const found = await orm
    .select({ revision: kidsProgress.revision, snapshot: kidsProgress.snapshot })
    .from(kidsProgress)
    .where(eq(kidsProgress.ownerId, ownerId))
    .get();
  const row = found ? progressRowSchema.parse(found) : null;
  const snapshot = row ? decodeSnapshot(row.snapshot) : undefined;
  const store = new KidsStore(snapshot, bank);
  return { row, store };
}

export async function readStore(db: KidsDatabase | KidsDrizzleDb, ownerId: string, bank?: CurriculumBank) {
  return (await readProgress(db, ownerId, bank)).store;
}

export function changedRows(result: unknown): number {
  const meta = (result as { meta?: { changes?: number } } | undefined)?.meta;
  return Number(meta?.changes ?? 0);
}

export async function writeProgress<T>(
  db: KidsDatabase | KidsDrizzleDb,
  ownerId: string,
  apply: (store: KidsStore) => T,
  bank?: CurriculumBank,
): Promise<T> {
  const orm = asDrizzle(db);
  for (let attempt = 0; attempt < 8; attempt++) {
    const { row, store } = await readProgress(orm, ownerId, bank);
    const result = apply(store);
    const snapshot = JSON.stringify(store.snapshot(ownerId));
    if (row?.snapshot === snapshot) return result;
    // Optimistic lock: the UPDATE only lands if revision is still the one we read.
    const write = row
      ? orm
          .update(kidsProgress)
          .set({ revision: sql`${kidsProgress.revision} + 1`, snapshot })
          .where(and(eq(kidsProgress.ownerId, ownerId), eq(kidsProgress.revision, row.revision)))
      : orm
          .insert(kidsProgress)
          .values({ ownerId, snapshot })
          .onConflictDoNothing({ target: kidsProgress.ownerId });
    if (changedRows(await write.run()) === 1) return result;
  }
  throw new ProgressConflict();
}
