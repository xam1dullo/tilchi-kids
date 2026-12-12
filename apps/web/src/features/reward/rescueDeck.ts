import type { VocabEntry } from "../../api";
import { shuffled } from "../lesson/games/shuffled";

function label(value: string) {
  return value.normalize().toLowerCase().replace(/[ʼʻ‘’]/g, "'").replace(/[^\p{L}\p{N}']/gu, "");
}

function overlaps(a: VocabEntry, b: VocabEntry) {
  return a.id === b.id || label(a.en) === label(b.en) || label(a.uz) === label(b.uz);
}

export function rescueDeck(vocab: VocabEntry[], reviewIds: string[], lessonIds: string[]) {
  const lesson = new Set(lessonIds);
  const words = vocab.filter(word => label(word.en) && label(word.uz));
  const local = words.filter(word => lesson.has(word.id));
  const deck: { target: VocabEntry; options: VocabEntry[] }[] = [];

  for (const id of new Set(reviewIds)) {
    const target = local.find(word => word.id === id);
    if (!target || deck.some(card => overlaps(card.target, target))) continue;

    const options = [target];
    for (const pool of [local, words]) {
      if (options.length === 3) break;
      for (const word of shuffled(pool)) {
        if (options.some(option => overlaps(option, word))) continue;
        options.push(word);
        if (options.length === 3) break;
      }
    }
    if (options.length < 2) continue;
    deck.push({ target, options: shuffled(options) });
    if (deck.length === 3) break;
  }
  return deck;
}
