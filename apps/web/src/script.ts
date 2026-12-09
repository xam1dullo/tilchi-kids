export type UzScript = "lat" | "cyr";

const DIGRAPHS: Array<[string, string]> = [
  ["Oʻ", "Ў"],
  ["oʻ", "ў"],
  ["O'", "Ў"],
  ["o'", "ў"],
  ["Gʻ", "Ғ"],
  ["gʻ", "ғ"],
  ["G'", "Ғ"],
  ["g'", "ғ"],
  ["Sh", "Ш"],
  ["SH", "Ш"],
  ["sh", "ш"],
  ["Ch", "Ч"],
  ["CH", "Ч"],
  ["ch", "ч"],
  ["Yo", "Ё"],
  ["yo", "ё"],
  ["Yu", "Ю"],
  ["yu", "ю"],
  ["Ya", "Я"],
  ["ya", "я"],
  ["Ye", "Е"],
  ["ye", "е"],
];

const CHARS: Record<string, string> = {
  A: "А", a: "а", B: "Б", b: "б", D: "Д", d: "д", E: "Е", e: "е",
  F: "Ф", f: "ф", G: "Г", g: "г", H: "Ҳ", h: "ҳ", I: "И", i: "и",
  J: "Ж", j: "ж", K: "К", k: "к", L: "Л", l: "л", M: "М", m: "м",
  N: "Н", n: "н", O: "О", o: "о", P: "П", p: "п", Q: "Қ", q: "қ",
  R: "Р", r: "р", S: "С", s: "с", T: "Т", t: "т", U: "У", u: "у",
  V: "В", v: "в", X: "Х", x: "х", Y: "Й", y: "й", Z: "З", z: "з",
  "ʼ": "ъ", "'": "ъ",
};

export function toUzScript(text: string, script: UzScript): string {
  if (script === "lat") return text;
  let out = text;
  for (const [lat, cyr] of DIGRAPHS) {
    out = out.split(lat).join(cyr);
  }
  let res = "";
  for (const ch of out) {
    res += CHARS[ch] ?? ch;
  }
  return res;
}
