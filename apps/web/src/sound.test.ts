import { describe, expect, it } from "vitest";
import { matchesSpokenWord, normalizeSpokenWord, speakEnglish } from "./sound";

describe("sound helpers", () => {
  it("returns false cleanly when speechSynthesis is unavailable in Node", () => {
    expect(speakEnglish("Apple")).toBe(false);
  });

  it("normalizes and matches spoken English transcripts flexibly for kids", () => {
    expect(normalizeSpokenWord("  Apple! ")).toBe("apple");
    expect(matchesSpokenWord("Red", "red")).toBe(true);
    expect(matchesSpokenWord("I said apple", "Apple")).toBe(true);
    expect(matchesSpokenWord("apples", "apple")).toBe(true);
    expect(matchesSpokenWord("banana", "apple")).toBe(false);
  });
});
