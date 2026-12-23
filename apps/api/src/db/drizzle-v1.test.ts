import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { createSelectSchema } from "drizzle-orm/zod";
import { CURRICULUM, VOCABULARY } from "@tilchi-kids/domain";
import { normalizeSnapshot } from "@tilchi-kids/domain";
import { KidsStore } from "../store";
import { createDrizzle, relations } from "./curriculum-repo";
import {
  ProgressConflict,
  decodeSnapshot,
  asDrizzle,
  readProgress,
  writeProgress,
  type KidsDatabase,
} from "./progress";
import * as schema from "./schema";
import { recordReviews } from "./srs-repo";
import { createTestD1, migratedSqlite } from "./test-d1";

const bank = { topics: CURRICULUM, vocabulary: VOCABULARY };

type ColumnInfo = {
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};

function describeDatabase(sqlite: DatabaseSync) {
  const tables = sqlite
    .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all() as { name: string; sql: string }[];
  return Object.fromEntries(
    tables.map(({ name, sql }) => {
      const columns = (sqlite.prepare(`PRAGMA table_info(${name})`).all() as ColumnInfo[]).map((c) => [
        c.name,
        c.type.toLowerCase(),
        c.notnull,
        c.dflt_value,
        c.pk,
      ]);
      const foreignKeys = (sqlite.prepare(`PRAGMA foreign_key_list(${name})`).all() as Record<string, unknown>[])
        .map((fk) => [fk.from, fk.table, fk.to, fk.on_delete].join("->"))
        .sort();
      const indexes = (
        sqlite.prepare(`PRAGMA index_list(${name})`).all() as { name: string; unique: number; origin: string }[]
      )
        .map((idx) => {
          const cols = (
            sqlite.prepare(`PRAGMA index_xinfo(${idx.name})`).all() as {
              name: string | null;
              desc: number;
              key: number;
            }[]
          )
            .filter((c) => c.key === 1)
            .map((c) => `${c.name}${c.desc ? " DESC" : ""}`);
          const explicit = idx.origin === "c" ? idx.name : `(${idx.origin})`;
          return `${explicit}:${idx.unique ? "unique" : ""}:${cols.join(",")}`;
        })
        .sort();
      // CHECK expressions, ignoring the optional CONSTRAINT "name" prefix.
      const checks = [...sql.matchAll(/CHECK\s*(\((?:[^()]|\([^()]*\))*\))/gi)]
        .map((m) => (m[1] ?? "").replace(/["`]/g, "").replace(/\s+/g, " ").toLowerCase())
        .sort();
      return [name, { columns, foreignKeys, indexes, checks }];
    }),
  );
}

describe("schema parity with migrations/0001..0003.sql", () => {
  it("declares the same tables, columns, defaults, keys, foreign keys, indexes and checks", async () => {
    // drizzle-kit export renders the TypeScript schema as CREATE statements.
    const rendered = execFileSync("pnpm", ["exec", "drizzle-kit", "export", "--config", "drizzle.config.ts"], {
      cwd: new URL("../../", import.meta.url),
      encoding: "utf8",
    });
    const statements = rendered.split("--> statement-breakpoint");
    const fromSchema = new DatabaseSync(":memory:");
    for (const statement of statements) fromSchema.exec(statement);

    const migrated = describeDatabase(migratedSqlite());
    const declared = describeDatabase(fromSchema);
    expect(Object.keys(declared)).toEqual(Object.keys(migrated));
    expect(declared).toEqual(migrated);
  });

  it("keeps the exact index names from the SQL migrations", () => {
    const names = (
      migratedSqlite()
        .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name")
        .all() as { name: string }[]
    ).map((r) => r.name);
    expect(names).toEqual([
      "child_word_mastery_due_idx",
      "curriculum_lesson_items_lesson_idx",
      "curriculum_lessons_topic_idx",
      "curriculum_topics_order_idx",
      "curriculum_words_topic_idx",
      "kids_sessions_expiry",
      "lesson_completions_parent_idx",
    ]);
    const declaredIndexes = [
      schema.childWordMastery,
      schema.curriculumLessonItems,
      schema.curriculumLessons,
      schema.curriculumTopics,
      schema.curriculumWords,
      schema.kidsSessions,
      schema.lessonCompletions,
    ]
      .flatMap((table) => getTableConfig(table).indexes.map((i) => i.config.name))
      .sort();
    expect(declaredIndexes).toEqual(names);
  });
});

describe("RQB v2 relations", () => {
  const rel = (table: string, name: string) =>
    (
      relations as unknown as Record<
        string,
        { relations: Record<string, { relationType: string; optional?: boolean }> }
      >
    )[table]?.relations[name];

  it("marks only FK-backed NOT NULL one-relations as required", () => {
    for (const [table = "", name = ""] of [
      ["lessonCompletions", "parent"],
      ["wordMistakes", "parent"],
      ["curriculumWords", "topic"],
      ["curriculumLessons", "topic"],
      ["curriculumLessonItems", "lesson"],
    ]) {
      expect(rel(table, name)).toMatchObject({ relationType: "one", optional: false });
    }
    expect(rel("curriculumLessonItems", "word")).toMatchObject({ relationType: "one", optional: true });
  });

  it("loads related rows through db.query on D1", async () => {
    const db = createDrizzle(createTestD1());
    const topic = bank.topics[0];
    if (!topic) throw new Error("expected a seed topic");
    const now = Date.now();
    await db.insert(schema.curriculumTopics).values({
      id: topic.id,
      orderIndex: 1,
      titleUz: "t",
      titleEn: "t",
      descriptionUz: "d",
      artUrl: "a",
      createdAt: now,
      updatedAt: now,
    });
    const lesson = topic.lessons[0];
    const payload = lesson?.items[0];
    if (!lesson || !payload) throw new Error("expected a seed lesson item");
    await db.insert(schema.curriculumLessons).values({
      id: lesson.id,
      topicId: topic.id,
      orderIndex: 1,
      titleUz: "l",
      gameType: lesson.gameType,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(schema.curriculumLessonItems).values({
      id: "item-orphan",
      lessonId: lesson.id,
      wordId: "missing-word",
      orderIndex: 1,
      type: lesson.gameType,
      payloadJson: payload,
      createdAt: now,
      updatedAt: now,
    });

    const loaded = await db.query.curriculumLessonItems.findFirst({
      where: { id: "item-orphan" },
      with: { lesson: { with: { topic: true } }, word: true },
    });
    expect(loaded?.lesson.id).toBe(lesson.id);
    expect(loaded?.lesson.topic.id).toBe(topic.id);
    expect(loaded?.word).toBeNull();
  });
});

describe("drizzle-orm/zod snapshot validation", () => {
  const legacy = {
    profile: { id: "owner", xp: 12 },
    completed: [],
    active: [],
    legacyTopics: [],
    observedWords: [],
  };

  it("validates kids_progress rows", () => {
    const row = createSelectSchema(schema.kidsProgress);
    expect(row.parse({ ownerId: "o", revision: 2, snapshot: "{}" }).revision).toBe(2);
    expect(row.safeParse({ ownerId: "o", revision: "2", snapshot: "{}" }).success).toBe(false);
    expect(row.safeParse({ ownerId: "o", revision: 2, snapshot: null }).success).toBe(false);
  });

  it("keeps normalizeSnapshot() behavior, including legacy rows and age bands", () => {
    for (const input of [
      legacy,
      null,
      [],
      "text",
      { ...legacy, ageBand: "6\u20137", progressionStage: 2, futureFlag: true },
      { ...legacy, ageBand: "baby", progressionStage: 9 },
    ]) {
      expect(decodeSnapshot(JSON.stringify(input))).toEqual(normalizeSnapshot(input));
    }
    expect(decodeSnapshot(JSON.stringify({ ...legacy, ageBand: "6\u20137", progressionStage: 2 }))).toMatchObject({
      schemaVersion: 1,
      ageBand: "6-7",
      progressionStage: 2,
      profile: legacy.profile,
    });
    expect(() => decodeSnapshot("{not json")).toThrow();
  });

  it("reads stored snapshots through Drizzle and normalizes them", async () => {
    const d1 = createTestD1();
    d1.sqlite
      .prepare("INSERT INTO kids_progress(owner_id, revision, snapshot) VALUES (?, ?, ?)")
      .run("owner", 4, JSON.stringify({ ...legacy, ageBand: "8-9", progressionStage: 3 }));
    const { row, store } = await readProgress(d1, "owner", bank);
    expect(row).toEqual({ revision: 4, snapshot: expect.any(String) });
    expect(store.snapshot("owner")).toMatchObject({ schemaVersion: 1, ageBand: "8-9", progressionStage: 3 });
    expect((await readProgress(d1, "nobody", bank)).row).toBeNull();
  });

  it("rejects a stored row whose revision is not an integer", async () => {
    const d1 = createTestD1();
    d1.sqlite
      .prepare("INSERT INTO kids_progress(owner_id, revision, snapshot) VALUES (?, ?, ?)")
      .run("owner", 1.5, "{}");
    await expect(readProgress(d1, "owner", bank)).rejects.toThrow();
  });
});

describe("optimistic revision lock", () => {
  const revisionOf = (d1: ReturnType<typeof createTestD1>, owner: string) =>
    (d1.sqlite.prepare("SELECT revision FROM kids_progress WHERE owner_id = ?").get(owner) as { revision: number })
      .revision;

  it("inserts the first snapshot and bumps revision on each change", async () => {
    const d1 = createTestD1();
    await writeProgress(d1, "owner", (store) => store.snapshot("owner"), bank);
    expect(revisionOf(d1, "owner")).toBe(0);
    await writeProgress(
      d1,
      "owner",
      (store) => store.recordTrainingReviews("owner", [{ wordId: "w-red", rating: "easy" }]),
      bank,
    );
    expect(revisionOf(d1, "owner")).toBe(1);
    // No-op writes do not bump the revision.
    await writeProgress(d1, "owner", () => null, bank);
    expect(revisionOf(d1, "owner")).toBe(1);
  });

  it("retries when another writer changes the revision between read and write", async () => {
    const d1 = createTestD1();
    await writeProgress(d1, "owner", () => null, bank);
    let raced = false;
    d1.beforeStatement = (sql) => {
      if (!raced && /^update "kids_progress"/i.test(sql)) {
        raced = true;
        d1.sqlite.prepare("UPDATE kids_progress SET revision = revision + 1 WHERE owner_id = ?").run("owner");
      }
    };
    let calls = 0;
    await writeProgress(
      d1,
      "owner",
      (store) => {
        calls++;
        return store.recordTrainingReviews("owner", [{ wordId: "w-red", rating: "easy" }]);
      },
      bank,
    );
    expect(raced).toBe(true);
    expect(calls).toBe(2);
    expect(revisionOf(d1, "owner")).toBe(2);
  });

  it("gives up with ProgressConflict after repeated lost races", async () => {
    const d1 = createTestD1();
    await writeProgress(d1, "owner", () => null, bank);
    d1.beforeStatement = (sql) => {
      if (/^update "kids_progress"/i.test(sql)) {
        d1.sqlite.prepare("UPDATE kids_progress SET revision = revision + 1 WHERE owner_id = ?").run("owner");
      }
    };
    await expect(
      writeProgress(
        d1,
        "owner",
        (store) => store.recordTrainingReviews("owner", [{ wordId: "w-red", rating: "easy" }]),
        bank,
      ),
    ).rejects.toBeInstanceOf(ProgressConflict);
  });

  it("does not overwrite a snapshot inserted concurrently by another request", async () => {
    const d1 = createTestD1();
    let raced = false;
    d1.beforeStatement = (sql) => {
      if (!raced && /^insert into "kids_progress"/i.test(sql)) {
        raced = true;
        const other = new KidsStore(undefined, bank).snapshot("owner");
        d1.sqlite
          .prepare("INSERT INTO kids_progress(owner_id, snapshot) VALUES (?, ?)")
          .run("owner", JSON.stringify({ ...other, legacyTopics: ["topic-colors"] }));
      }
    };
    await writeProgress(
      d1,
      "owner",
      (store) => store.recordTrainingReviews("owner", [{ wordId: "w-red", rating: "easy" }]),
      bank,
    );
    expect(raced).toBe(true);
    const saved = JSON.parse(
      (d1.sqlite.prepare("SELECT snapshot FROM kids_progress WHERE owner_id = ?").get("owner") as { snapshot: string })
        .snapshot,
    );
    expect(saved.legacyTopics).toEqual(["topic-colors"]);
    expect(revisionOf(d1, "owner")).toBe(1);
  });
});

describe("SRS reviews via db.batch()", () => {
  const mastery = (d1: ReturnType<typeof createTestD1>) =>
    d1.sqlite
      .prepare("SELECT word_id, level, review_count, lapses, correct_count FROM child_word_mastery ORDER BY word_id")
      .all();

  it("writes mastery rows and the progress snapshot in one D1 batch", async () => {
    const d1 = createTestD1();
    const result = await recordReviews(
      d1,
      "owner",
      bank,
      [
        { wordId: "w-red", rating: "easy" },
        { wordId: "w-blue", rating: "again" },
      ],
      "sub-1",
      1_000,
    );
    expect(result).toMatchObject({ ok: true });
    expect(d1.batchCalls).toBe(1);
    expect(mastery(d1)).toEqual([
      { word_id: "w-blue", level: "learning", review_count: 1, lapses: 1, correct_count: 0 },
      { word_id: "w-red", level: "learning", review_count: 1, lapses: 0, correct_count: 0 },
    ]);
    expect(d1.sqlite.prepare("SELECT revision FROM kids_progress WHERE owner_id = ?").get("owner")).toEqual({
      revision: 0,
    });

    await recordReviews(d1, "owner", bank, [{ wordId: "w-red", rating: "easy" }], "sub-2", 2_000);
    expect(mastery(d1)).toContainEqual({
      word_id: "w-red",
      level: "learning",
      review_count: 2,
      lapses: 0,
      correct_count: 0,
    });
    expect(d1.sqlite.prepare("SELECT revision FROM kids_progress WHERE owner_id = ?").get("owner")).toEqual({
      revision: 1,
    });
  });

  it("skips the mastery upsert when the progress revision changed first", async () => {
    const d1 = createTestD1();
    await recordReviews(d1, "owner", bank, [{ wordId: "w-red", rating: "easy" }], undefined, 1_000);
    const before = mastery(d1);
    let raced = false;
    d1.beforeStatement = (sql) => {
      if (!raced && /^insert into "child_word_mastery"/i.test(sql)) {
        raced = true;
        d1.sqlite.prepare("UPDATE kids_progress SET revision = revision + 1 WHERE owner_id = ?").run("owner");
      }
    };
    const result = await recordReviews(d1, "owner", bank, [{ wordId: "w-red", rating: "again" }], undefined, 2_000);
    expect(raced).toBe(true);
    expect(result).toMatchObject({ ok: true });
    // First batch saw the stale revision: mastery untouched by it; the retry applied once.
    expect(mastery(d1)).toEqual([{ ...(before[0] as object), review_count: 2, lapses: 1, level: "learning" }]);
    expect(d1.sqlite.prepare("SELECT revision FROM kids_progress WHERE owner_id = ?").get("owner")).toEqual({
      revision: 2,
    });
  });

  it("rolls back mastery rows when the batch fails", async () => {
    const d1 = createTestD1();
    const failing: KidsDatabase = {
      prepare: (sql) => d1.prepare(sql),
      batch: (statements) => d1.batch([...statements, d1.prepare("INSERT INTO missing_table VALUES (1)")]),
    };
    await expect(recordReviews(failing, "owner", bank, [{ wordId: "w-red", rating: "easy" }])).rejects.toThrow();
    expect(mastery(d1)).toEqual([]);
    expect(d1.sqlite.prepare("SELECT count(*) AS n FROM kids_progress").get()).toEqual({ n: 0 });
  });

  it("wraps a Workerd-style D1 proxy even when `'query' in db` is true", async () => {
    const raw = createTestD1();
    const proxy = new Proxy(raw, {
      has(target, prop) {
        if (prop === "query") return true;
        return Reflect.has(target, prop);
      },
    });
    const orm = asDrizzle(proxy);
    expect(typeof orm.select).toBe("function");
    expect(asDrizzle(orm)).toBe(orm);
    const { row } = await readProgress(proxy, "owner-proxy");
    expect(row).toBeNull();
  });
});
