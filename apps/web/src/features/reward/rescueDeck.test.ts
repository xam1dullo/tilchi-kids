import { expect, it, vi } from "vitest";
import type { VocabEntry } from "../../api";
import { rescueDeck } from "./rescueDeck";

function word(id: string, en = id, uz = id): VocabEntry {
  return {
    id,
    en,
    uz,
    phoneticUz: "",
    exampleEn: "",
    exampleUz: "",
    visual: "🍎",
    topicId: "food",
    learned: true,
    needsReview: false,
  };
}

it("keeps up to three lesson targets in review order and prefers local distractors", () => {
  const lesson = ["apple", "pear", "plum", "melon"];
  const vocab = [...lesson, "orange"].map((id) => word(id));
  const deck = rescueDeck(vocab, ["orange", "unknown", "pear", "pear", "apple", "melon", "plum"], lesson);
  expect(deck.map((card) => card.target.id)).toEqual(["pear", "apple", "melon"]);
  for (const { target, options } of deck) {
    expect(options).toContain(target);
    expect(new Set(options.map((option) => option.id)).size).toBe(3);
    expect(options.every((option) => lesson.includes(option.id))).toBe(true);
  }
});

it("uses other vocabulary to complete a smaller lesson and shuffles the answers", () => {
  const a = word("a", "яблоко", "olma");
  const b = word("b", "груша", "nok");
  const c = word("c", "дыня", "qovun");
  const vocab = [a, b, c];
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    expect(rescueDeck(vocab, ["a"], ["a", "b"])).toEqual([{ target: a, options: [b, c, a] }]);
    expect(vocab).toEqual([a, b, c]);
  } finally {
    random.mockRestore();
  }
});

it("rejects ambiguous answers and repeated prompts, allowing two choices", () => {
  const target = word("a", "Grapes", "uzum");
  const other = word("b", "meat", "goʻsht");
  const vocab = [target, other, word("c", " meat! ", "mol goʻshti"), word("d", "beef", "Go'sht")];
  const deck = rescueDeck(vocab, ["b", "c", "d"], ["a", "b", "c", "d"]);
  expect(deck).toHaveLength(1);
  expect(new Set(deck[0]?.options)).toEqual(new Set([target, other]));
});

it("skips missing targets, empty labels and questions without a valid alternative", () => {
  const vocab = [word("a"), word("b", "A"), word("c", "", "olma")];
  expect(rescueDeck(vocab, ["a", "missing", "c"], ["a", "missing", "c"])).toEqual([]);
  expect(rescueDeck(vocab, [], ["a"])).toEqual([]);
});
