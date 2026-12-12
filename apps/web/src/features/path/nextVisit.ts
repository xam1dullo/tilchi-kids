import type { PathTopic } from "../../api";
import type { Checkpoint } from "../../checkpoint";

export function questionPosition({ inReview, step, itemIds, reviewIds }: Checkpoint) {
  return `${step + 1}/${inReview ? reviewIds.length : itemIds.length}`;
}

// A resumed round reopens the exact item, including its "correct" state.
// Drops for an improved replay are only added above the previous best.
export function pendingRound(checkpoint: Checkpoint, previousBest: number) {
  const { inReview, reviewIds, itemIds, step, drops, correct } = checkpoint;
  const total = inReview ? reviewIds.length : itemIds.length;
  const progress = `${inReview ? "Takrorlash" : "Savol"} ${questionPosition(checkpoint)}`;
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

// Only offer to reopen a station that is still in this course.
// The loaded lesson is checked against the exact item sequence on entry.
export function resumeStation(topics: PathTopic[], saved?: Checkpoint) {
  if (!saved) return;
  const { status } = pendingRound(saved, 0);
  for (const topic of topics) {
    if (saved.lessonId === "boss:" + topic.id) {
      return { id: saved.lessonId, title: topic.titleUz + " · Yakuniy sinov", status };
    }
    const lesson = topic.lessons.find(item => item.id === saved.lessonId);
    if (lesson && lesson.itemCount === saved.itemIds.length) {
      return { id: lesson.id, title: lesson.titleUz, status };
    }
  }
}

// An old attempt can point to an available station, never to a saved answer.
// Follow the same topic and lesson locks that the journey map displays.
export function restartStation(topics: PathTopic[], id?: string) {
  if (!id) return;
  const active = topics.findIndex(topic => topic.lessons.some(lesson => !lesson.completed));
  for (const [index, topic] of topics.entries()) {
    if (active >= 0 && index > active && !topic.lessons.some(lesson => lesson.completed)) continue;
    const next = topic.lessons.find(lesson => !lesson.completed);
    if (next?.id === id) return { id, title: next.titleUz };
    if (!next && !topic.bossCompleted && id === "boss:" + topic.id) {
      return { id, title: topic.titleUz + " · Yakuniy sinov" };
    }
  }
}
