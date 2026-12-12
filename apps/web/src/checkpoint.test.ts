import { afterEach, expect, it, vi } from "vitest";
import type { LessonDetail } from "./api";
import { readCheckpoint, readLessonReturn, saveCheckpoint, type Checkpoint } from "./checkpoint";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const saved: Checkpoint = {
  lessonId: "colors-1", attemptId: "att-bef0", started: Date.now(), step: 1, combo: 1,
  drops: 1, itemIds: ["a", "b"], reviewIds: ["b"], inReview: false, opened: ["a"], correct: false,
};

it("checks the lesson and item order and rejects expired or invalid review state", () => {
  const storage = new Map<string,string>();
  vi.stubGlobal("localStorage", {setItem: storage.set.bind(storage), getItem: storage.get.bind(storage), removeItem: storage.delete.bind(storage)});
  saveCheckpoint("key", saved);
  expect(readCheckpoint("key")).toEqual(saved);
  expect(readCheckpoint("key", { id: "colors-1", items: [{id:"a"},{id:"b"}] } as LessonDetail)).toEqual(saved);
  expect(readCheckpoint("key", { id: "colors-1", items: [{id:"b"},{id:"a"}] } as LessonDetail)).toBeUndefined();
  saveCheckpoint("key", { ...saved, inReview:true });
  expect(readCheckpoint("key")).toBeUndefined();
  saveCheckpoint("key", { ...saved, started: Date.now() - 56 * 60_000 });
  expect(readCheckpoint("key")).toBeUndefined();
  saveCheckpoint("key");
  expect(storage.size).toBe(0);
});

it("returns only a restart destination after 55 minutes and nothing at seven days", () => {
  const clock = vi.spyOn(Date, "now");
  const resumeUntil = saved.started + 55 * 60_000;
  const forgetAt = saved.started + 7 * 86_400_000;
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(saved) });

  clock.mockReturnValue(resumeUntil);
  expect(readLessonReturn("key")).toEqual({ checkpoint: saved, refreshAt: resumeUntil + 1 });
  expect(readCheckpoint("key")).toEqual(saved);

  for (const time of [resumeUntil + 1, forgetAt - 1]) {
    clock.mockReturnValue(time);
    expect(readLessonReturn("key")).toEqual({ restartId: saved.lessonId, refreshAt: forgetAt });
    expect(readCheckpoint("key")).toBeUndefined();
  }

  clock.mockReturnValue(forgetAt);
  expect(readLessonReturn("key")).toEqual({});
  clock.mockReturnValue(forgetAt + 1);
  expect(readLessonReturn("key")).toEqual({});
});

it("never uses a malformed or future checkpoint as a restart destination", () => {
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now);
  const old = { ...saved, started: now - 86_400_000 };
  for (const raw of [
    null, "broken", JSON.stringify({ ...saved, started: now + 1 }),
    ...[{ lessonId: "" }, { attemptId: "bad" }, { step: 2 }, { itemIds: [null, "b"] },
      { inReview: "false" }, { correct: 1 }, { reviewIds: ["gone"] }]
      .map(change => JSON.stringify({ ...old, ...change })),
  ]) {
    vi.stubGlobal("localStorage", { getItem: () => raw });
    expect(readLessonReturn("key")).toEqual({});
  }
});

it("allows play when storage is unavailable", () => {
  vi.stubGlobal("localStorage", null);
  expect(readLessonReturn("key")).toEqual({});
  expect(() => saveCheckpoint("key", saved)).not.toThrow();
  expect(readCheckpoint("key")).toBeUndefined();
});
