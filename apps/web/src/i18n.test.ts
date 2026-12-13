import { expect, it } from "vitest";
import { UI_LOCALES, ageBandText, uiLocaleForScript } from "./i18n";
import { toUzScript } from "./script";

it("has a legend, a hint, and three age labels for every UI locale", () => {
  const legends = new Set<string>();
  for (const locale of UI_LOCALES) {
    const copy = ageBandText(locale);
    expect(copy.legend.length).toBeGreaterThan(0);
    expect(copy.hint.length).toBeGreaterThan(0);
    expect(copy.bands).toEqual({ "6-7": "6\u20137", "8-9": "8\u20139", "10+": "10+" });
    legends.add(copy.legend);
  }
  expect(legends.size).toBe(UI_LOCALES.length);
  expect(ageBandText("uz-Cyrl").legend).toBe(toUzScript(ageBandText("uz-Latn").legend, "cyr"));
  expect(ageBandText("uz-Cyrl").hint).toBe(toUzScript(ageBandText("uz-Latn").hint, "cyr"));
  expect(uiLocaleForScript("lat")).toBe("uz-Latn");
  expect(uiLocaleForScript("cyr")).toBe("uz-Cyrl");
});
