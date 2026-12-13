import { expect, it } from "vitest";
import { KidsStore, type ProgressSnapshot } from "./store";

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
