// Fisher-Yates gives every permutation an equal chance.
export function shuffled<T>(words: readonly T[]) {
  const deck = [...words];
  for (let i = deck.length - 1; i > 0; i--) {
    const index = Math.floor(Math.random() * (i + 1));
    const current = deck[i] as T;
    deck[i] = deck[index] as T;
    deck[index] = current;
  }
  return deck;
}
