import type { GameItem } from "../../api";

export type CheckPhase = "first" | "helped" | "retry" | "reveal" | "review" | "review_helped";

export function resolveCurrentItem(activeItem: GameItem | undefined, inReview: boolean): GameItem | undefined {
  if (inReview && activeItem?.type === "listen_pick" && activeItem.review) {
    return { ...activeItem, ...activeItem.review };
  }
  return activeItem;
}

export function resolveHintForItem(item: GameItem): { hintText: string; speakText?: string } | null {
  if (item.type === "picture_pick" || item.type === "listen_pick") {
    const speakText = item.type === "picture_pick" ? item.targetEn : item.speakText;
    const hintText =
      item.type === "listen_pick" && item.hintUz
        ? item.hintUz
        : `Soʻzning birinchi harfi: ${speakText[0]?.toUpperCase()}`;
    return { hintText, speakText };
  }
  if (item.type === "word_build") {
    return { hintText: `Harflar soni: ${item.letters.length}` };
  }
  if (item.type === "sentence_build") {
    return { hintText: `Soʻzlar soni: ${item.words.length}` };
  }
  return null;
}

export function resolveCheckPhase(input: {
  inReview: boolean;
  hasModelAnswer: boolean;
  hasHint: boolean;
  needsRetry: boolean;
  restoredHelp: boolean;
}): CheckPhase {
  if (input.inReview) {
    return input.hasModelAnswer || input.hasHint || input.needsRetry || input.restoredHelp
      ? "review_helped"
      : "review";
  }
  if (input.hasModelAnswer || input.needsRetry) return "retry";
  return input.hasHint || input.restoredHelp ? "helped" : "first";
}

export function extractSubmittedAnswer(
  item: GameItem,
  draft: { choice?: string; builtLetters: number[]; sentenceIndices: number[] },
): string | null {
  if (item.type === "picture_pick" || item.type === "listen_pick") {
    return draft.choice ?? null;
  }
  if (item.type === "word_build") {
    if (draft.builtLetters.length !== item.letters.length) return null;
    return draft.builtLetters.map((idx) => item.letters[idx]).join("");
  }
  if (item.type === "sentence_build") {
    if (draft.sentenceIndices.length !== item.words.length) return null;
    return draft.sentenceIndices.map((idx) => item.words[idx]).join(" ");
  }
  return null;
}
