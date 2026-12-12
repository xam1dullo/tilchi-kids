import type { ParentProfile, VocabEntry } from "../../api";

export function returnWords(profile: ParentProfile, vocab: VocabEntry[], now: number) {
  const today = new Date(now + 5 * 3600000).toISOString().slice(0, 10);
  if (!profile.lastLessonDay || profile.lastLessonDay >= today || !profile.lastPractice) return [];
  const priority = new Set([...profile.lastPractice.reviewWordIds, ...profile.mistakeWordIds]);
  const familiar = vocab.filter(word => word.learned || priority.has(word.id));
  const pool: VocabEntry[] = [];
  for (const word of [...familiar.filter(w => priority.has(w.id)), ...familiar, ...vocab]) {
    if (pool.some(w => w.visual === word.visual || w.en === word.en || w.uz === word.uz)) continue;
    pool.push(word);
    if (pool.length === 3) break;
  }
  return pool.length === 3 && pool.slice(0, 2).every(word => familiar.includes(word)) ? pool : [];
}
