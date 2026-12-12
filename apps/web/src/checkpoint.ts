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

export function readCheckpoint(key: string, lesson?: LessonDetail): Checkpoint | undefined {
  try {
    const c: Checkpoint = JSON.parse(localStorage.getItem(key) ?? "null");
    // Server evidence lives for one hour. Leave time to finish the round.
    if (!c || !Number.isFinite(c.started) || c.started > Date.now() ||
        Date.now() - c.started > 55 * 60_000 || !/^att-[a-f0-9-]+$/.test(c.attemptId) ||
        typeof c.lessonId !== "string" || !Array.isArray(c.itemIds) ||
        !Array.isArray(c.reviewIds) || !Array.isArray(c.opened) ||
        ![c.step,c.drops,c.combo].every(n => Number.isInteger(n) && n >= 0) ||
        c.step >= (c.inReview ? c.reviewIds : c.itemIds).length ||
        !c.reviewIds.every(id => c.itemIds.includes(id))) return;
    if (lesson && (lesson.id !== c.lessonId || lesson.items.length !== c.itemIds.length ||
        !lesson.items.every((item, i) => c.itemIds[i] === item.id))) return;
    return c;
  } catch { return; }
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
