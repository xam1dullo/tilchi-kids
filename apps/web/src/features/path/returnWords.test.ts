import { getLearningPolicy } from "@tilchi-kids/domain";
import { expect, it } from "vitest";
import type { ParentProfile, VocabEntry } from "../../api";
import { returnWords, wakeUpPlan } from "./returnWords";

const profile = {
  lastLessonDay: "2026-12-11", lastPractice: { reviewWordIds: ["3"] }, mistakeWordIds: ["1"],
} as ParentProfile;

const words = ["a", "b", "b", "d"].map((visual, i) => ({
  id: String(i), en: "en" + i, uz: "uz" + i, visual, learned: true,
})) as VocabEntry[];

it("offers two familiar concepts after midnight in Tashkent and avoids identical pictures", () => {
  const midnight = Date.parse("2026-12-11T19:00:00Z");
  expect(returnWords(profile, words, midnight - 1)).toEqual([]);
  expect(returnWords(profile, words, midnight).map(w => w.id)).toEqual(["1","3","0"]);
  expect(returnWords(profile, words.slice(1), midnight)).toEqual([]);
});

it("plans a 2-option returning_day round for 6-7 stage 1 and same-day srs_due rescue round", () => {
  const midnight = Date.parse("2026-12-11T19:00:00Z");
  const youngPlan = wakeUpPlan(profile, words, midnight, getLearningPolicy("6-7", 1));
  expect(youngPlan.reason).toBe("returning_day");
  expect(youngPlan.words.map(w => w.id)).toEqual(["1", "3"]);

  const sameDay = Date.parse("2026-12-11T10:00:00Z");
  const srsPlan = wakeUpPlan(
    { ...profile, mistakeWordIds: [] } as ParentProfile,
    words,
    sameDay,
    getLearningPolicy("8-9", 1),
    ["3"],
  );
  expect(srsPlan.reason).toBe("srs_due");
  expect(srsPlan.words.map(w => w.id)).toEqual(["3", "0", "1"]);
});
