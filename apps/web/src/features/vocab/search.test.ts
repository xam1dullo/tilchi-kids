import { describe, expect, it } from "vitest";
import { indexWords, searchWords } from "./search";

describe("dictionary search", () => {
  const ru = indexWords([
    { en: "Черника", uz: "Koʻk rezavor", phoneticUz: "chernika" },
    { en: "Синий", uz: "Koʻk", phoneticUz: "siniy" },
    { en: "Красный", uz: "Qizil", phoneticUz: "krasniy" },
    { en: "Жёлтый", uz: "Sariq", phoneticUz: "joltiy" },
  ]);

  it.each(["Красный", " QIZIL ", "қизил", "krasniy", "[krasniy]", "красний"])(
    "matches target, Uzbek and displayed reading for %s",
    (query) => expect(searchWords(ru, query).map((w) => w.en)).toEqual(["Красный"]),
  );

  it.each(["ko'k", "ko‘k", "koʻk", "кўк", "kok"])("prioritizes the exact translation %s over longer names", (query) =>
    expect(searchWords(ru, query).map((w) => w.en)).toEqual(["Синий", "Черника"]),
  );

  it("accepts either Russian spelling, clears search and preserves order", () => {
    expect(searchWords(ru, "желтый")).toEqual(searchWords(ru, "жёлтый"));
    expect(searchWords(ru, "нет")).toEqual([]);
    expect(searchWords(ru, "  ")).toEqual(ru.map((record) => record.word));
  });

  it("also indexes both scripts and the reading in English lessons", () => {
    const en = indexWords([{ en: "Train", uz: "Poyezd", phoneticUz: "treyn" }]);
    for (const query of ["train", "poyezd", "поезд", "treyn", "трейн"]) {
      expect(searchWords(en, query)).toEqual([en[0]?.word]);
    }
  });
});
