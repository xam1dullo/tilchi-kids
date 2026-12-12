// Fisher-Yates gives every permutation an equal chance.
export function shuffled<T>(words: readonly T[]) {
  const deck = [...words];
  for (let i = deck.length - 1; i > 0; i--) {
    const index = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[index]] = [deck[index], deck[i]];
  }
  return deck;
}
