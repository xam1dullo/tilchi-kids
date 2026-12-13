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
    swap(copy, i, j);
  }
  if (copy.join(" ") === items.join(" ")) {
    const different = copy.findIndex((value) => value !== copy[0]);
    if (different > 0) swap(copy, 0, different);
  }
  return copy;
}

function swap(values: string[], a: number, b: number) {
  const left = values[a];
  const right = values[b];
  if (left === undefined || right === undefined) return;
  values[a] = right;
  values[b] = left;
}
