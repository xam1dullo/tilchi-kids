import { describe, expect, it } from "vitest";
import { speakEnglish } from "./sound";

describe("sound helpers", () => {
  it("returns false cleanly when speechSynthesis is unavailable in Node", () => {
    expect(speakEnglish("Apple")).toBe(false);
  });
});
