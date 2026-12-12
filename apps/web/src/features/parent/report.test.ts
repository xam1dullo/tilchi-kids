import { expect, it } from "vitest";
import type { VocabEntry } from "../../api";
import { toUzScript } from "../../script";
import { practiceReport, reviewWords } from "./report";

const practice = {
  lessonId: "colors-1",
  lessonTitleUz: "Ranglar",
  independent: 3,
  assisted: 1,
  missed: 0,
  recalled: 1,
  reviewWordIds: ["deleted", "red"],
  childName: "Maxfiy",
};
const word: VocabEntry = {
  id: "red",
  topicId: "colors",
  en: "red",
  uz: "qizil",
  phoneticUz: "red",
  exampleEn: "A red apple.",
  exampleUz: "Qizil olma.",
  visual: "apple",
  learned: true,
  needsReview: true,
};

it("uses the last lesson's actual review list and skips unavailable words", () => {
  expect(reviewWords(undefined, [word])).toEqual([]);
  expect(reviewWords(practice, [{ ...word, id: "green" }, word])).toEqual([word]);
});

it("keeps names, identifiers and unrelated words out of the clipboard report", () => {
  const report = practiceReport(practice, [word], "Ingliz tili", (s) => toUzScript(s, "cyr"));
  expect(report).toContain("Ранглар");
  expect(report).toContain("A red apple.");
  expect(report).toContain("Қизил олма.");
  expect(report).toContain("3");
  expect(report).not.toMatch(/Maxfiy|colors-1|deleted/);
});
