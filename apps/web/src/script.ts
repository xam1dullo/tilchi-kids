export type UzScript = "lat" | "cyr";

const DIGRAPHS: Array<[string, string]> = [
  ["Oʼ", "Ў"],
  ["oʼ", "ў"],
  ["Oʻ", "Ў"],
  ["oʻ", "ў"],
  ["O‘", "Ў"],
  ["o‘", "ў"],
  ["O’", "Ў"],
  ["o’", "ў"],
  ["O'", "Ў"],
  ["o'", "ў"],
  ["Gʼ", "Ғ"],
  ["gʼ", "ғ"],
  ["Gʻ", "Ғ"],
  ["gʻ", "ғ"],
  ["G‘", "Ғ"],
  ["g‘", "ғ"],
  ["G’", "Ғ"],
  ["g’", "ғ"],
  ["G'", "Ғ"],
  ["g'", "ғ"],
  ["Sh", "Ш"],
  ["SH", "Ш"],
  ["sh", "ш"],
  ["Ch", "Ч"],
  ["CH", "Ч"],
  ["ch", "ч"],
  ["Yo", "Ё"],
  ["YO", "Ё"],
  ["yo", "ё"],
  ["Yu", "Ю"],
  ["YU", "Ю"],
  ["yu", "ю"],
  ["Ya", "Я"],
  ["YA", "Я"],
  ["ya", "я"],
  ["Ye", "Е"],
  ["YE", "Е"],
  ["ye", "е"],
];

const CHARS: Record<string, string> = {
  A: "А",
  a: "а",
  B: "Б",
  b: "б",
  D: "Д",
  d: "д",
  E: "Е",
  e: "е",
  F: "Ф",
  f: "ф",
  G: "Г",
  g: "г",
  H: "Ҳ",
  h: "ҳ",
  I: "И",
  i: "и",
  J: "Ж",
  j: "ж",
  K: "К",
  k: "к",
  L: "Л",
  l: "л",
  M: "М",
  m: "м",
  N: "Н",
  n: "н",
  O: "О",
  o: "о",
  P: "П",
  p: "п",
  Q: "Қ",
  q: "қ",
  R: "Р",
  r: "р",
  S: "С",
  s: "с",
  T: "Т",
  t: "т",
  U: "У",
  u: "у",
  V: "В",
  v: "в",
  X: "Х",
  x: "х",
  Y: "Й",
  y: "й",
  Z: "З",
  z: "з",
  ʼ: "ъ",
  "'": "ъ",
  "’": "ъ",
  "‘": "ъ",
};

const WORD_CHAR_RE = /[A-Za-zА-Яа-яЎўҚқҒғҲҳЁё]/;
const VOWEL_RE = /[AaEeIiOoUuАаЕеЁёИиОоУуЎўЭэЮюЯя]/;

// These loanwords contain letters that Latin spelling does not distinguish.
// Convert the stem first so ordinary Uzbek suffixes still pass through below.
const LOANWORDS: Record<string, string> = {
  palto: "пальто",
  delfin: "дельфин",
  konki: "коньки",
  multfilm: "мультфильм",
  politsiya: "полиция",
  medal: "медаль",
  tyulen: "тюлень",
};
const LOANWORD_RE = /(?<!\p{L})(?:palto|delfin|konki|multfilm|politsiya|medal(?!\p{L})|tyulen(?!\p{L}))/giu;

function convertLoanword(stem: string) {
  const cyr = LOANWORDS[stem.toLowerCase()] ?? stem;
  if (stem === stem.toUpperCase()) return cyr.toUpperCase();
  const [first = "", ...rest] = cyr;
  return stem[0] === stem[0]?.toUpperCase() ? first.toUpperCase() + rest.join("") : cyr;
}

export function toUzScript(text: string, script: UzScript): string {
  if (script === "lat") return text;
  let out = text.replace(LOANWORD_RE, convertLoanword);
  for (const [lat, cyr] of DIGRAPHS) {
    out = out.split(lat).join(cyr);
  }
  let res = "";
  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    if (ch === "E" || ch === "e") {
      const prev = i > 0 ? out[i - 1] : "";
      const isInitialOrPostVowel = !prev || !WORD_CHAR_RE.test(prev) || VOWEL_RE.test(prev);
      res += isInitialOrPostVowel ? (ch === "E" ? "Э" : "э") : ch === "E" ? "Е" : "е";
    } else {
      res += (ch === undefined ? undefined : CHARS[ch]) ?? ch;
    }
  }
  return res;
}
