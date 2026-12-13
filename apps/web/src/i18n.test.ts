import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LEGACY_SCRIPT_KEY, LOCALE_KEY, UI_LOCALES, applyLocale, currentLocale, htmlLang, isUiLocale,
  readLocale, setLocale, subscribeLocale, translate,
} from "./i18n";
import { toUzScript } from "./script";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

beforeEach(() => {
  vi.stubGlobal("window", { localStorage: memoryStorage() });
  vi.stubGlobal("document", { documentElement: { lang: "uz" } });
});
afterEach(() => {
  setLocale("uz-lat");
  vi.unstubAllGlobals();
});

describe("UI locale resolution", () => {
  it("defaults to Uzbek Latin when nothing is saved", () => {
    expect(readLocale(memoryStorage())).toBe("uz-lat");
  });

  it("falls back to the legacy script key for older installs", () => {
    expect(readLocale(memoryStorage({ [LEGACY_SCRIPT_KEY]: "cyr" }))).toBe("uz-cyr");
    expect(readLocale(memoryStorage({ [LEGACY_SCRIPT_KEY]: "lat" }))).toBe("uz-lat");
  });

  it("prefers the saved locale over the legacy script", () => {
    expect(readLocale(memoryStorage({ [LOCALE_KEY]: "en", [LEGACY_SCRIPT_KEY]: "cyr" }))).toBe("en");
    expect(readLocale(memoryStorage({ [LOCALE_KEY]: "ru" }))).toBe("ru");
  });

  it("ignores unknown saved values", () => {
    expect(readLocale(memoryStorage({ [LOCALE_KEY]: "de", [LEGACY_SCRIPT_KEY]: "cyr" }))).toBe("uz-cyr");
    expect(isUiLocale("de")).toBe(false);
    expect(UI_LOCALES.map(option => option.id)).toEqual(["uz-lat", "uz-cyr", "en", "ru"]);
  });

  it("uses the default when storage throws", () => {
    expect(readLocale({ getItem: () => { throw new Error("blocked"); } })).toBe("uz-lat");
  });
});

describe("document language", () => {
  it("maps each locale to a BCP 47 tag", () => {
    expect(htmlLang("uz-lat")).toBe("uz-Latn");
    expect(htmlLang("uz-cyr")).toBe("uz-Cyrl");
    expect(htmlLang("en")).toBe("en");
    expect(htmlLang("ru")).toBe("ru");
  });

  it("updates documentElement.lang and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeLocale(listener);
    setLocale("uz-cyr");
    expect(currentLocale()).toBe("uz-cyr");
    expect(document.documentElement.lang).toBe("uz-Cyrl");
    setLocale("en");
    expect(document.documentElement.lang).toBe("en");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    applyLocale("ru");
    expect(document.documentElement.lang).toBe("ru");
  });
});

describe("locale persistence", () => {
  it("saves the chosen locale and keeps the legacy script in sync", () => {
    setLocale("uz-cyr");
    expect(window.localStorage.getItem(LOCALE_KEY)).toBe("uz-cyr");
    expect(window.localStorage.getItem(LEGACY_SCRIPT_KEY)).toBe("cyr");
    setLocale("uz-lat");
    expect(window.localStorage.getItem(LEGACY_SCRIPT_KEY)).toBe("lat");
    setLocale("ru");
    expect(window.localStorage.getItem(LOCALE_KEY)).toBe("ru");
    expect(window.localStorage.getItem(LEGACY_SCRIPT_KEY)).toBe("lat");
  });
});

describe("translate", () => {
  it("returns Uzbek Latin unchanged and transliterates Cyrillic without gaps", () => {
    expect(translate("Ilova tili", "uz-lat")).toBe("Ilova tili");
    expect(translate("Oʻrganiladigan til", "uz-cyr")).toBe(toUzScript("Oʻrganiladigan til", "cyr"));
    expect(translate("Juda noyob jumla", "uz-cyr")).toBe(toUzScript("Juda noyob jumla", "cyr"));
  });

  it("translates interface strings into English and Russian", () => {
    expect(translate("Ilova tili", "en")).toBe("App language");
    expect(translate("Ilova tili", "ru")).toBe("Язык приложения");
    expect(translate("Tillar", "en")).toBe("Languages");
    expect(translate("Tillar", "ru")).toBe("Языки");
  });

  it("keeps unknown strings instead of dropping them", () => {
    expect(translate("Juda noyob jumla", "en")).toBe("Juda noyob jumla");
  });

  it("translates the age-band labels in every UI locale", () => {
    expect(translate("Yosh guruhi", "uz-lat")).toBe("Yosh guruhi");
    expect(translate("Yosh guruhi", "uz-cyr")).toBe(toUzScript("Yosh guruhi", "cyr"));
    expect(translate("Yosh guruhi", "en")).toBe("Age group");
    expect(translate("Yosh guruhi", "ru")).toBe("Возраст");
    expect(translate("Keyin ham oʻzgartirish mumkin.", "uz-lat")).toBe("Keyin ham oʻzgartirish mumkin.");
    expect(translate("Keyin ham oʻzgartirish mumkin.", "uz-cyr")).toBe(toUzScript("Keyin ham oʻzgartirish mumkin.", "cyr"));
    expect(translate("Keyin ham oʻzgartirish mumkin.", "en")).toBe("You can change this later.");
    expect(translate("Keyin ham oʻzgartirish mumkin.", "ru")).toBe("Позже можно изменить.");
  });
});
