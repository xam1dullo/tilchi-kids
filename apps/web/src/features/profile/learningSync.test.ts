import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { alignLearning, forgetLearning, readDeviceLearning, syncSnapshot, writeDeviceLearning } from "./learningSync";

const data = new Map<string, string>();
beforeEach(() => {
  data.clear();
  vi.stubGlobal("localStorage", {
    getItem: data.get.bind(data),
    setItem: data.set.bind(data),
    removeItem: data.delete.bind(data),
  });
});
afterEach(() => vi.unstubAllGlobals());

const legacy = {
  profile: { id: "parent", xp: 12, completedLessonIds: ["colors-1"] },
  completed: [],
  active: [],
  legacyTopics: [],
  observedWords: ["w-red"],
};

it("keeps a chosen age across en dashes, snapshots, and a missing device", () => {
  expect(alignLearning({}).ageBand).toBe("8-9");
  expect(alignLearning({}).ageWasChosen).toBe(false);
  expect(alignLearning({ learnerAge: "6\u20137" })).toMatchObject({ ageBand: "6-7", ageWasChosen: true });
  expect(
    alignLearning({
      device: { ageBand: "10+" },
      learnerAge: "6\u20137",
      snapshot: { ageBand: "8\u20139" },
    }).ageBand,
  ).toBe("10+");
  expect(
    alignLearning({
      learnerAge: "8\u20139",
      snapshot: { ...legacy, ageBand: "6-7" },
    }).ageBand,
  ).toBe("8-9");
  expect(
    alignLearning({
      device: { ageBand: "nope" },
      snapshot: { ageBand: "6\u20137", progressionStage: 2 },
    }),
  ).toMatchObject({ ageBand: "6-7", progressionStage: 2, ageWasChosen: true });
});

it("ramps the stage from play days and copies the result onto a legacy snapshot", () => {
  const stayed = alignLearning({
    snapshot: legacy,
    device: { progressionStage: 2 },
  });
  expect(stayed.progressionStage).toBe(2);
  expect(stayed.shouldPersistStage).toBe(true);
  expect(syncSnapshot(legacy, stayed)).toMatchObject({
    schemaVersion: 1,
    progressionStage: 2,
    profile: legacy.profile,
    observedWords: ["w-red"],
  });
  expect(syncSnapshot(legacy, stayed).ageBand).toBeUndefined();

  const advanced = alignLearning({
    device: { ageBand: "8-9", progressionStage: 1 },
    practiceDays: [
      { lessons: 1, independent: 8, assisted: 1, missed: 1 },
      { lessons: 1, independent: 8, assisted: 0, missed: 0 },
      { lessons: 1, independent: 7, assisted: 1, missed: 0 },
    ],
  });
  expect(advanced.progressionStage).toBe(2);
  expect(advanced.policy.roundSize).toBe(8);
  expect(syncSnapshot(legacy, advanced)).toMatchObject({
    ageBand: "8-9",
    progressionStage: 2,
    profile: { xp: 12 },
  });

  const eased = alignLearning({
    device: { ageBand: "10+", progressionStage: 3 },
    practiceDays: [{ lessons: 1, independent: 2, assisted: 4, missed: 4 }],
  });
  expect(eased.progressionStage).toBe(2);
  expect(eased.policy.optionalTimerEnabled).toBe(true);
});

it("stores only canonical fields and ignores damaged local records", () => {
  writeDeviceLearning({ ageBand: "6\u20137" as "6-7", progressionStage: 2 });
  expect(readDeviceLearning()).toEqual({ ageBand: "6-7", progressionStage: 2 });
  expect([...data.values()][0]).not.toContain("6\u2013");
  data.set([...data.keys()][0] ?? "", "{");
  expect(readDeviceLearning()).toEqual({});
  writeDeviceLearning({});
  expect(data.size).toBe(0);
  forgetLearning();
  expect(readDeviceLearning()).toEqual({});
});

it("still resolves a policy when browser storage is disabled", () => {
  vi.stubGlobal("localStorage", null);
  expect(() => writeDeviceLearning({ ageBand: "10+", progressionStage: 1 })).not.toThrow();
  expect(readDeviceLearning()).toEqual({});
  expect(() => forgetLearning()).not.toThrow();
  expect(alignLearning({ learnerAge: "" }).policy.roundSize).toBe(8);
});
