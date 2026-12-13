import { expect, it } from "vitest";
import {
  AGE_BANDS,
  PROGRESSION_STAGES,
  ageBandToProfileAge,
  computeNextStage,
  getLearningPolicy,
  normalizeAgeBand,
  progressionStatsFromDays,
  type AgeBand,
  type ProgressionStage,
} from "./policy";

const caps: Record<AgeBand, number> = { "6-7": 5, "8-9": 8, "10+": 12 };

it("folds dash variants and unknown ages onto the canonical bands", () => {
  expect(normalizeAgeBand("6-7")).toBe("6-7");
  expect(normalizeAgeBand("6\u20137")).toBe("6-7");
  expect(normalizeAgeBand("8\u20149")).toBe("8-9");
  expect(normalizeAgeBand("8\u22129")).toBe("8-9");
  expect(normalizeAgeBand("  10+  ")).toBe("10+");
  expect(normalizeAgeBand("\n6\u20137 ")).toBe("6-7");
  for (const value of ["", "   ", "6 - 7", "6–8", "5-6", "11+", "ages 6-7", null, undefined, 8, {}]) {
    expect(normalizeAgeBand(value)).toBe("8-9");
  }
});

it("keeps the passport label in the en dash the profile already stores", () => {
  expect(ageBandToProfileAge("6-7")).toBe("6\u20137");
  expect(ageBandToProfileAge("8-9")).toBe("8\u20139");
  expect(ageBandToProfileAge("10+")).toBe("10+");
  expect(normalizeAgeBand(ageBandToProfileAge("6-7"))).toBe("6-7");
});

it("returns a full policy for every band and stage, capped at the session sizes", () => {
  for (const ageBand of AGE_BANDS) {
    let previousOptions = 0;
    let previousGames = 0;
    for (const stage of PROGRESSION_STAGES) {
      const policy = getLearningPolicy(ageBand, stage);
      expect(policy).toMatchObject({ ageBand, stage, roundSize: caps[ageBand] });
      expect(policy.allowedGames.length).toBeGreaterThan(0);
      expect(policy.maxOptions).toBeGreaterThanOrEqual(previousOptions);
      expect(policy.allowedGames.length).toBeGreaterThanOrEqual(previousGames);
      expect(policy.difficultyCap).toBeGreaterThanOrEqual(1);
      expect(policy.difficultyCap).toBeLessThanOrEqual(3);
      previousOptions = policy.maxOptions;
      previousGames = policy.allowedGames.length;
    }
  }

  expect(getLearningPolicy("6\u20137", 1)).toMatchObject({
    ageBand: "6-7", stage: 1, maxOptions: 2, roundSize: 5, autoSpeak: true,
    hudMode: "minimal", optionalTimerEnabled: false, difficultyCap: 1,
    allowedGames: ["learn_card", "picture_pick", "listen_pick"],
  });
  expect(getLearningPolicy("8-9", 3)).toMatchObject({
    ageBand: "8-9", stage: 3, maxOptions: 4, roundSize: 8, autoSpeak: false,
    hudMode: "standard", optionalTimerEnabled: false, difficultyCap: 3,
  });
  expect(getLearningPolicy("10+", 2)).toMatchObject({
    ageBand: "10+", stage: 2, roundSize: 12, optionalTimerEnabled: true, hudMode: "full",
    allowedGames: expect.arrayContaining(["sentence_build"]),
  });
  expect(getLearningPolicy("nope", 9)).toMatchObject({ ageBand: "8-9", stage: 1, roundSize: 8 });
  const policy = getLearningPolicy("6-7", 1);
  (policy.allowedGames as string[]).push("sentence_build");
  expect(getLearningPolicy("6-7", 1).allowedGames).not.toContain("sentence_build");
});

it("advances on active play days inside the flow zone and steps back below 65%", () => {
  expect(computeNextStage(null)).toBe(1);
  expect(computeNextStage(undefined)).toBe(1);
  expect(computeNextStage({ stage: 2 })).toBe(2);
  expect(computeNextStage({ stage: 9, recentAccuracy: 1, activePlayDays: 10 })).toBe(2);
  expect(computeNextStage({ stage: 1, recentAccuracy: 0.8, activePlayDays: 2 })).toBe(1);
  expect(computeNextStage({ stage: 1, recentAccuracy: 0.8, activePlayDays: 3 })).toBe(2);
  expect(computeNextStage({ stage: 1, recentAccuracy: 80, activePlayDays: 3 })).toBe(2);
  expect(computeNextStage({ stage: 2, recentAccuracy: 0.8, activePlayDays: 5 })).toBe(2);
  expect(computeNextStage({ stage: 2, recentAccuracy: 0.8, activePlayDays: 6 })).toBe(3);
  expect(computeNextStage({ stage: 3, recentAccuracy: 0.95, activePlayDays: 40 })).toBe(3);
  expect(computeNextStage({ stage: 1, recentAccuracy: 0.7, activePlayDays: 10 })).toBe(1);
  expect(computeNextStage({ stage: 2, recentAccuracy: 0.65, activePlayDays: 10 })).toBe(2);
  expect(computeNextStage({ stage: 2, recentAccuracy: 0.649, activePlayDays: 10 })).toBe(1);
  expect(computeNextStage({ stage: 3, recentAccuracy: 64, activePlayDays: 10 })).toBe(2);
  expect(computeNextStage({ stage: 1, recentAccuracy: 0, activePlayDays: 4 })).toBe(1);
  expect(computeNextStage({ stage: 2, recentAccuracy: Number.NaN, activePlayDays: 9 })).toBe(2);
  expect(computeNextStage({ stage: 2, recentAccuracy: -1, activePlayDays: 9 })).toBe(2);
  expect(computeNextStage({ stage: 2, recentAccuracy: 150, activePlayDays: 9 })).toBe(2);
  expect(computeNextStage({ stage: 1, recentAccuracy: 1, activePlayDays: Number.POSITIVE_INFINITY })).toBe(1);
});

it("counts active play days and first-try accuracy without inventing a score", () => {
  expect(progressionStatsFromDays(2, undefined)).toEqual({ stage: 2, activePlayDays: 0, recentAccuracy: undefined });
  const stats = progressionStatsFromDays("nope", [
    { lessons: 1, independent: 8, assisted: 1, missed: 1 },
    { lessons: 0, independent: 0, assisted: 0, missed: 0 },
    { lessons: 2, independent: 4, assisted: 0, missed: 0 },
    null as never,
  ]);
  expect(stats).toEqual({ stage: 1, activePlayDays: 2, recentAccuracy: 12 / 14 });
  expect(computeNextStage(stats)).toBe(1);
});

it("uses the stage argument only as a known stage", () => {
  const loose = { stage: "2" } as unknown as ProgressionStage;
  expect(getLearningPolicy("10+", loose).stage).toBe(1);
});
