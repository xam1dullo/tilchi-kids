import type { ParentProfile } from "../../api";

export const decorations = [
  { id: "apple", title: "Olma", drops: 0 },
  { id: "cherries", title: "Gilos", drops: 3 },
  { id: "lemon", title: "Limon", drops: 8 },
  { id: "grapes", title: "Uzum", drops: 16 },
] as const;

export function gardenState(profile: Pick<ParentProfile, "roundScores">, selected: string | null) {
  const drops = Object.values(profile.roundScores ?? {}).reduce((sum, score) => sum + score.drops, 0);
  const fruit = decorations.find((d) => d.id === selected && d.drops <= drops) ?? decorations[0];
  const stage = drops < 4 ? "Nihol" : drops < 8 ? "Koʻchat" : "Daraxt";
  const next = decorations.find((d) => d.drops > drops);
  return { stage, drops, fruit, next };
}
