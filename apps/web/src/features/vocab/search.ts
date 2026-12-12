import type { VocabEntry } from "../../api";
import { toUzScript } from "../../script";

type SearchWord = Pick<VocabEntry, "en" | "uz" | "phoneticUz">;

function normalize(text: string) {
  return text.normalize("NFC").toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[ʻʼ’‘'`\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// A change in Uzbek display script must not change the result set.
export function indexWords<T extends SearchWord>(words: T[]) {
  return words.map(word => ({
    word,
    terms: [
      word.en,
      word.uz, toUzScript(word.uz, "cyr"),
      word.phoneticUz, toUzScript(word.phoneticUz, "cyr"),
    ].map(normalize),
  }));
}

export function searchWords<T extends SearchWord>(
  index: ReturnType<typeof indexWords<T>>,
  search: string,
) {
  const query = normalize(search);
  const exact: T[] = [];
  const partial: T[] = [];
  for (const { word, terms } of index) {
    if (!query || terms.includes(query)) exact.push(word);
    else if (terms.some(term => term.includes(query))) partial.push(word);
  }
  return exact.concat(partial);
}
