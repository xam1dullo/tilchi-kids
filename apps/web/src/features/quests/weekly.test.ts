import { describe, expect, it } from "vitest";
import type { VocabEntry } from "../../api";
import { restoreWeeklyWords, weekNumber, weeklyWords } from "./weeklyWords";

function word(en: string, uz: string, learned = true): VocabEntry {
  return {
    en,
    uz,
    learned,
    id: en,
    needsReview: false,
    topicId: "colors",
    visual: "",
    exampleEn: "",
    exampleUz: "",
    phoneticUz: "",
  };
}

describe("weekly garden challenge", () => {
  it("rolls over at midnight on Monday in Tashkent", () => {
    const monday = Date.parse("2026-12-14T00:00:00+05:00");
    expect(weekNumber(monday)).toBe(weekNumber(monday - 1) + 1);
    expect(weekNumber(monday)).toBe(weekNumber(monday + 6 * 86_400_000));
  });
  it("keeps the same three targets after learning new words until the next week", () => {
    const initial = [word("Red", "Qizil"), word("Blue", "Koʻk"), word("Green", "Yashil")];
    const saved = JSON.stringify({ week: 1, ids: initial.map((item) => item.id) });
    const more = [...initial, word("Black", "Qora")];
    expect(restoreWeeklyWords(more, 1, saved)).toEqual(initial);
    expect(restoreWeeklyWords(more, 2, saved)).toEqual(weeklyWords(more, 2));
    for (const invalid of ["{", null, JSON.stringify({ week: 1, ids: ["Red", "Red", "Blue"] })]) {
      expect(restoreWeeklyWords(more, 1, invalid)).toEqual(weeklyWords(more, 1));
    }
    const [first] = initial;
    if (!first) throw new Error("expected a weekly word");
    first.learned = false;
    expect(restoreWeeklyWords(more, 1, saved)).not.toContain(first);
  });
  it("never asks ambiguous questions or includes unseen words", () => {
    const words = [
      word("Красный", "Qizil"),
      word("Синий", "Koʻk"),
      word("Голубой", "Koʻk"),
      word("Красный", "Oq"),
      word("Жёлтый", "Sariq", false),
    ];
    expect(weeklyWords(words, 1)).toHaveLength(0);
    words.push(word("Зелёный", "Yashil"));
    expect(weeklyWords(words, 1).map((w) => w.uz)).toEqual(["Qizil", "Koʻk", "Yashil"]);
    words.push(word("Чёрный", "Qora"));
    expect(weeklyWords(words, 1)).not.toEqual(weeklyWords(words, 2));
  });
});
