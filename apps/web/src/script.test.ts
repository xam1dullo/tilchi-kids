import { describe, expect, it } from "vitest";
import { toUzScript } from "./script";

describe("toUzScript", () => {
  it("keeps Latin unchanged when script is lat", () => {
    expect(toUzScript("Oʻrganish va Eshitish", "lat")).toBe("Oʻrganish va Eshitish");
  });

  it("maps word-initial and post-vowel E/e to Э/э and medial consonant-preceded e to е", () => {
    expect(toUzScript("Eshit", "cyr")).toBe("Эшит");
    expect(toUzScript("Ertalab", "cyr")).toBe("Эрталаб");
    expect(toUzScript("Endi", "cyr")).toBe("Энди");
    expect(toUzScript("Men", "cyr")).toBe("Мен");
    expect(toUzScript("Sening", "cyr")).toBe("Сенинг");
    expect(toUzScript("Yer", "cyr")).toBe("Ер");
    expect(toUzScript("Doʻst ekan", "cyr")).toBe("Дўст экан");
  });

  it("handles Uzbek digraphs, uppercase digraphs, and curly apostrophes", () => {
    expect(toUzScript("Oʻgʻil", "cyr")).toBe("Ўғил");
    expect(toUzScript("O‘g‘il", "cyr")).toBe("Ўғил");
    expect(toUzScript("SHAHAR CHOY", "cyr")).toBe("ШАҲАР ЧОЙ");
    expect(toUzScript("YOSH YULDUZ YANGI", "cyr")).toBe("ЁШ ЮЛДУЗ ЯНГИ");
    expect(toUzScript("Maʼno", "cyr")).toBe("Маъно");
  });
});
