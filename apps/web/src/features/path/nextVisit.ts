import type { Checkpoint } from "../../checkpoint";

// A resumed round reopens the exact item, including its "correct" state.
// Drops for an improved replay are only added above the previous best.
export function pendingRound(checkpoint: Checkpoint, previousBest: number) {
  const { inReview, reviewIds, itemIds, step, drops, correct } = checkpoint;
  const total = inReview ? reviewIds.length : itemIds.length;
  const progress = `${inReview ? "Takrorlash" : "Savol"} ${step + 1}/${total}`;
  const last = correct && step + 1 === total && (inReview || !reviewIds.length);
  const fresh = Math.max(0, drops - previousBest);
  const detail = fresh > 0
    ? `Bogʻing uchun ${fresh} tomchi yigʻding. Tomchilar bekat oxirida qoʻshiladi.`
    : previousBest > 0
      ? `Bu bekatdagi eng yaxshi natijang ${previousBest} tomchi.`
      : "Har bir mustaqil javob uchun bir tomchi olasan.";
  return {
    status: `${progress}${correct ? " · Topding!" : ""}`,
    detail: last && !fresh ? "Natijangni saqlash uchun bekatni yakunla." : detail,
    note: previousBest > 0 && drops > 0 ? `Bu oʻyinda ${drops} tomchi yigʻding.`
      : last ? "Oxirgi javobing tayyor."
        : "Qolgan joyingdan davom etasan.",
    fresh,
    last,
  };
}
