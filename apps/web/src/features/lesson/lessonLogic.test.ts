import { describe, expect, it } from "vitest";
import type { GameItem } from "../../api";
import {
  extractSubmittedAnswer,
  resolveCheckPhase,
  resolveCurrentItem,
  resolveHintForItem,
} from "./lessonLogic";

const listenItem: GameItem = {
  id: "i1",
  type: "listen_pick",
  wordId: "w1",
  promptUz: "Tingla",
  speakText: "apple",
  hintUz: "Meva",
  options: [
    { id: "a", label: "Olma", visual: "apple", speakText: "apple" },
    { id: "b", label: "Banan", visual: "banana", speakText: "banana" },
  ],
  review: {
    speakText: "green apple",
    options: [
      { id: "a", label: "Olma", visual: "apple", speakText: "apple" },
      { id: "c", label: "Nok", visual: "pear", speakText: "pear" },
    ],
  },
};

describe("lessonLogic", () => {
  it("merges review fields for listen_pick only when inReview is true", () => {
    const normal = resolveCurrentItem(listenItem, false);
    expect(normal?.type === "listen_pick" ? normal.speakText : "").toBe("apple");
    const reviewItem = resolveCurrentItem(listenItem, true);
    expect(reviewItem?.type === "listen_pick" ? reviewItem.speakText : "").toBe("green apple");
    if (reviewItem?.type === "listen_pick") {
      expect(reviewItem.options.map((o) => o.id)).toEqual(["a", "c"]);
    }
  });

  it("computes hints for pick, word_build, and sentence_build items", () => {
    expect(resolveHintForItem(listenItem)).toEqual({ hintText: "Meva", speakText: "apple" });
    expect(
      resolveHintForItem({
        id: "wb",
        type: "word_build",
        wordId: "w1",
        promptUz: "Yoz",
        hintUz: "Mushuk",
        visual: "cat",
        letters: ["c", "a", "t"],
      }),
    ).toEqual({ hintText: "Harflar soni: 3" });
  });

  it("resolves check phases deterministically for first, helped, retry, and review", () => {
    expect(
      resolveCheckPhase({ inReview: false, hasModelAnswer: false, hasHint: false, needsRetry: false, restoredHelp: false }),
    ).toBe("first");
    expect(
      resolveCheckPhase({ inReview: false, hasModelAnswer: false, hasHint: true, needsRetry: false, restoredHelp: false }),
    ).toBe("helped");
    expect(
      resolveCheckPhase({ inReview: false, hasModelAnswer: false, hasHint: false, needsRetry: true, restoredHelp: false }),
    ).toBe("retry");
    expect(
      resolveCheckPhase({ inReview: true, hasModelAnswer: false, hasHint: false, needsRetry: false, restoredHelp: false }),
    ).toBe("review");
    expect(
      resolveCheckPhase({ inReview: true, hasModelAnswer: false, hasHint: true, needsRetry: false, restoredHelp: false }),
    ).toBe("review_helped");
  });

  it("extracts answers only when complete", () => {
    const wordBuild: GameItem = {
      id: "wb",
      type: "word_build",
      wordId: "w1",
      promptUz: "Yoz",
      hintUz: "Mushuk",
      visual: "cat",
      letters: ["t", "c", "a"],
    };
    expect(extractSubmittedAnswer(wordBuild, { builtLetters: [1, 2], sentenceIndices: [] })).toBeNull();
    expect(extractSubmittedAnswer(wordBuild, { builtLetters: [1, 2, 0], sentenceIndices: [] })).toBe("cat");
    expect(extractSubmittedAnswer(listenItem, { choice: "a", builtLetters: [], sentenceIndices: [] })).toBe("a");
  });
});
