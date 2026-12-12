import type { VocabEntry } from "../../api";

// Count Mondays in Uzbekistan. Keep this independent of the device timezone.
export function weekNumber(now: number) {
  const day = 86_400_000;
  const localDay = Math.floor((now + 5 * 3_600_000) / day);
  return Math.floor((localDay + 3) / 7);
}

export function weeklyWords(words: VocabEntry[], week: number) {
  const unique = new Map<string, VocabEntry>();
  const targets = new Set<string>();
  for (const word of words) {
    if (!word.learned && !word.needsReview) continue;
    if (targets.has(word.en) || unique.has(word.uz)) continue;
    targets.add(word.en);
    unique.set(word.uz, word);
  }
  const known = [...unique.values()];
  if (known.length < 3) return [];
  const offset = (week * 3) % known.length;
  return [...known.slice(offset), ...known.slice(0, offset)].slice(0, 3);
}
