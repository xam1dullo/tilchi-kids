import { expect, it } from "vitest";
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
