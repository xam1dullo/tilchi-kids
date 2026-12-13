import { expect, it } from "vitest";
import { KidsStore, type ProgressSnapshot } from "../store";
import { SNAPSHOT_SCHEMA_VERSION, normalizeSnapshot, withLearningFields } from "./snapshot";

const legacy = {
  profile: {
    id: "parent",
    parentName: "Ota-ona",
    childName: "Bolajon",
    dailyGoalMin: 15,
    plan: "free" as const,
    xp: 12,
    dailyXp: 0,
    dailyCorrect: 0,
    streakDays: 1,
    dailyLessonsUsed: 0,
    lastLessonDay: "2026-12-01",
    lastCorrectDay: "2026-12-01",
    completedLessonIds: ["colors-1"],
    mistakeWordIds: ["w-red"],
  },
  completed: [["colors-1:att", { xpEarned: 10, accuracy: 1, remainingFreeLessons: 2 }]],
  active: [],
  legacyTopics: ["topic-colors"],
  observedWords: ["w-red"],
};

it("accepts legacy, corrupt, and missing snapshots without inventing an age", () => {
  expect(normalizeSnapshot(undefined)).toEqual({ schemaVersion: SNAPSHOT_SCHEMA_VERSION });
  expect(normalizeSnapshot(null)).toEqual({ schemaVersion: SNAPSHOT_SCHEMA_VERSION });
  expect(normalizeSnapshot("not-json")).toEqual({ schemaVersion: SNAPSHOT_SCHEMA_VERSION });
  expect(normalizeSnapshot([])).toEqual({ schemaVersion: SNAPSHOT_SCHEMA_VERSION });
  expect(normalizeSnapshot(legacy)).toEqual({ ...legacy, schemaVersion: SNAPSHOT_SCHEMA_VERSION });
  expect(normalizeSnapshot(legacy).ageBand).toBeUndefined();
  expect(normalizeSnapshot(legacy).progressionStage).toBeUndefined();

  const repaired = normalizeSnapshot({
    ...legacy,
    ageBand: "6\u20137",
    progressionStage: 2,
    schemaVersion: "old",
    futureFlag: true,
  });
  expect(repaired).toMatchObject({
    schemaVersion: 1,
    ageBand: "6-7",
    progressionStage: 2,
    futureFlag: true,
    profile: legacy.profile,
  });
  expect(normalizeSnapshot(repaired)).toEqual(repaired);

  const dropped = normalizeSnapshot({
    ...legacy,
    ageBand: "baby",
    progressionStage: 9,
    constructor: "nope",
  });
  expect(dropped.ageBand).toBeUndefined();
  expect(dropped.progressionStage).toBeUndefined();
  expect(dropped.profile).toEqual(legacy.profile);
  expect(dropped).not.toHaveProperty("constructor");
});

it("patches learning fields onto a legacy snapshot without dropping progress", () => {
  const patched = withLearningFields(legacy, { ageBand: "10+", progressionStage: 3 });
  expect(patched.profile).toEqual(legacy.profile);
  expect(patched.completed).toEqual(legacy.completed);
  expect(patched.observedWords).toEqual(["w-red"]);
  expect(patched).toMatchObject({ schemaVersion: 1, ageBand: "10+", progressionStage: 3 });
  expect(withLearningFields(patched, {}).ageBand).toBeUndefined();
  expect(withLearningFields("bad", { ageBand: "8\u20139" as "8-9" })).toEqual({
    schemaVersion: 1,
    ageBand: "8-9",
  });
});

it("round-trips canonical learning fields through the store and leaves history intact", () => {
  const loaded = new KidsStore({
    ...legacy,
    ageBand: "6\u20137",
    progressionStage: 2,
  } as unknown as ProgressSnapshot);
  const saved = loaded.snapshot("parent");
  expect(saved).toMatchObject({
    schemaVersion: 1,
    ageBand: "6-7",
    progressionStage: 2,
  });
  expect(saved.profile.xp).toBe(12);
  expect(saved.profile.completedLessonIds).toEqual(["colors-1"]);
  expect(saved.profile.mistakeWordIds).toEqual(["w-red"]);
  expect(saved.legacyTopics).toEqual(["topic-colors"]);
  expect(saved.observedWords).toEqual(["w-red"]);
  expect(loaded.getPath("parent")).toMatchObject({ ageBand: "6-7", progressionStage: 2 });

  const again = new KidsStore(saved).snapshot("parent");
  expect(again.ageBand).toBe("6-7");
  expect(again.progressionStage).toBe(2);
  expect(again.schemaVersion).toBe(1);
  expect(again.profile.xp).toBe(12);
  expect(again.profile.completedLessonIds).toEqual(saved.profile.completedLessonIds);

  const plain = new KidsStore(legacy as unknown as ProgressSnapshot);
  const untouched = plain.snapshot("parent");
  expect(untouched.ageBand).toBeUndefined();
  expect(untouched.progressionStage).toBeUndefined();
  expect(untouched.schemaVersion).toBe(1);
  expect(plain.getPath("parent").ageBand).toBeUndefined();
  expect(untouched.profile.xp).toBe(12);
});
