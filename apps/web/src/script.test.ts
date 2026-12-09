import { describe, expect, it } from "vitest";
import { toUzScript } from "./script";

describe("toUzScript", () => {
  it("keeps Latin text unchanged when script is lat", () => {
    expect(toUzScript("Oʻrganish va oʻyin", "lat")).toBe("Oʻrganish va oʻyin");
  });

  it("transliterates Uzbek digraphs and letters to Cyrillic", () => {
    expect(toUzScript("Oʻrganish", "cyr")).toBe("Ўрганиш");
    expect(toUzScript("Shahar va choy", "cyr")).toBe("Шаҳар ва чой");
    expect(toUzScript("Gʻalaba", "cyr")).toBe("Ғалаба");
  });
});
