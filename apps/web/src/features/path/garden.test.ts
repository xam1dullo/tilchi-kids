import { describe, expect, it } from "vitest";
import { gardenState } from "./garden";

describe("personal orchard", () => {
  it("starts with an apple tree if storage contains an unknown or locked decoration", () => {
    expect(gardenState({}, "unknown").fruit.id).toBe("apple");
    expect(gardenState({}, "lemon").fruit.id).toBe("apple");
  });
  it("combines saved round bests without spending drops on decorations", () => {
    const profile = { roundScores: {
      fruit: { stars: 2, drops: 3 }, school: { stars: 3, drops: 5 },
    }} as const;
    expect(gardenState(profile, "lemon")).toMatchObject({
      drops: 8, stage: "Daraxt", fruit: { id: "lemon" }, next: { drops: 16 },
    });
    expect(gardenState(profile, "cherries").drops).toBe(8);
  });
});
