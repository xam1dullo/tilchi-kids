import type { LessonDetail } from "./api";
import { course, type Course } from "./course";

export type Checkpoint = {
  lessonId: string;
  attemptId: string;
  started: number;
  itemIds: string[];
  step: number;
  combo: number;
  drops: number;
  reviewIds: string[];
  inReview: boolean;
  opened: string[];
  correct: boolean;
  helped?: boolean;
  pairMistake?: boolean;
};

export function checkpointKey(profileId: string, language: Course = course) {
  return "tilchi_kids_checkpoint_" + language + "_" + profileId;
}

// Server evidence lives for one hour. Leave time to finish the round.
const resumeWindow = 55 * 60_000;
const restartWindow = 7 * 86_400_000;

function validIds(ids: unknown): ids is string[] {
  return Array.isArray(ids) && ids.every(id => typeof id === "string" && id.length > 0);
}

export function readLessonReturn(key: string): {
  checkpoint?: Checkpoint;
  restartId?: string;
  refreshAt?: number;
} {
  let c: Checkpoint;
  try {
    c = JSON.parse(localStorage.getItem(key) ?? "null");
  } catch { return {}; }

  const now = Date.now();
  if (!c || !Number.isSafeInteger(c.started) || c.started > now || now >= c.started + restartWindow ||
      typeof c.attemptId !== "string" || !/^att-[a-f0-9-]+$/.test(c.attemptId) ||
      typeof c.lessonId !== "string" || !c.lessonId.trim() ||
      !validIds(c.itemIds) || !validIds(c.reviewIds) || !validIds(c.opened) ||
      typeof c.inReview !== "boolean" || typeof c.correct !== "boolean" ||
      (c.helped !== undefined && typeof c.helped !== "boolean") ||
      (c.pairMistake !== undefined && typeof c.pairMistake !== "boolean") ||
      ![c.step, c.drops, c.combo].every(n => Number.isSafeInteger(n) && n >= 0) ||
      c.step >= (c.inReview ? c.reviewIds : c.itemIds).length ||
      !c.reviewIds.every(id => c.itemIds.includes(id))) return {};

  // Expired answers and attempts must never be restored, even when suggesting a restart.
  if (now > c.started + resumeWindow) {
    return { restartId: c.lessonId, refreshAt: c.started + restartWindow };
  }
  return { checkpoint: c, refreshAt: c.started + resumeWindow + 1 };
}

export function readCheckpoint(key: string, lesson?: LessonDetail): Checkpoint | undefined {
  const { checkpoint } = readLessonReturn(key);
  if (!checkpoint || !lesson) return checkpoint;
  if (lesson.id !== checkpoint.lessonId || lesson.items.length !== checkpoint.itemIds.length ||
      !lesson.items.every((item, i) => checkpoint.itemIds[i] === item.id)) return;
  return checkpoint;
}

export function saveCheckpoint(key: string, value?: Checkpoint) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch { /* Play remains available with storage disabled. */ }
}

export function clearDeviceProgress(owner: string) {
  try {
    localStorage.removeItem("tilchi_kids_speech:" + owner);
    for (const language of ["en", "ru"] as const) {
      const id = language === "ru" ? owner + ":ru" : owner;
      localStorage.removeItem(checkpointKey(id, language));
      for (const name of ["garden", "weekly", "recall"]) {
        const key = "tilchi_kids_" + name + ":" + language + ":" + id;
        localStorage.removeItem(key);
        if (name === "weekly") localStorage.removeItem(key + ":targets");
      }
    }
  } catch { /* Local storage may be disabled. */ }
}
