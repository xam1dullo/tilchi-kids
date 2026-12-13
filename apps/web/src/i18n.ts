export const UI_LOCALES = ["uz-Latn", "uz-Cyrl", "en", "ru"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

export type AgeBandCopy = {
  legend: string;
  hint: string;
  bands: { "6-7": string; "8-9": string; "10+": string };
};

const bands = { "6-7": "6\u20137", "8-9": "8\u20139", "10+": "10+" } as const;

const copy: Record<UiLocale, AgeBandCopy> = {
  "uz-Latn": {
    legend: "Yosh guruhi",
    hint: "Keyin ham oʻzgartirish mumkin.",
    bands,
  },
  "uz-Cyrl": {
    legend: "Ёш гуруҳи",
    hint: "Кейин ҳам ўзгартириш мумкин.",
    bands,
  },
  en: {
    legend: "Age group",
    hint: "You can change this later.",
    bands,
  },
  ru: {
    legend: "Возраст",
    hint: "Позже можно изменить.",
    bands,
  },
};

export function uiLocaleForScript(script: "lat" | "cyr"): UiLocale {
  return script === "cyr" ? "uz-Cyrl" : "uz-Latn";
}

export function ageBandText(locale: UiLocale): AgeBandCopy {
  return copy[locale] ?? copy["uz-Latn"];
}
