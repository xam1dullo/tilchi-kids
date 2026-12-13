import type { VocabEntry } from "../../api";

const key = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/['ʻʼ‘’]/g, "ʻ");

// A sticker from the first chest should work before any others are collected.
export function stickerChoices(target: VocabEntry, vocab: VocabEntry[]) {
  const choices = [target];
  const source = new Set([key(target.en)]);
  const translations = new Set([key(target.uz)]);
  const topic = vocab.filter((word) => word.topicId === target.topicId);
  for (const word of [...topic.filter((w) => w.learned), ...topic, ...vocab]) {
    if (word.id === target.id || source.has(key(word.en)) || translations.has(key(word.uz))) continue;
    source.add(key(word.en));
    translations.add(key(word.uz));
    choices.push(word);
    if (choices.length === 3) break;
  }
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = choices[i] as VocabEntry;
    choices[i] = choices[j] as VocabEntry;
    choices[j] = current;
  }
  return choices;
}
