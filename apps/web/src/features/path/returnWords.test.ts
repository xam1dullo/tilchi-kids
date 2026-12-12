import { expect, it } from "vitest";
import type { ParentProfile, VocabEntry } from "../../api";
import { returnWords } from "./returnWords";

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
