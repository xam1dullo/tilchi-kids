export function tokenizeSentence(sentence: string): string[] {
  return sentence
    .split(/\s+/)
    .map((token) => token.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ""))
    .filter(Boolean);
}

export function deterministicScramble(items: string[], seed: string): string[] {
  if (items.length <= 1) return [...items];
  const copy = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.join(" ") === items.join(" ")) {
    const different = copy.findIndex(value => value !== copy[0]);
    if (different > 0) [copy[0], copy[different]] = [copy[different], copy[0]];
  }
  return copy;
}
