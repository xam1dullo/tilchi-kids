import { afterEach, expect, it, vi } from "vitest";
import type { LessonDetail } from "./api";
import { readCheckpoint, saveCheckpoint, type Checkpoint } from "./checkpoint";

afterEach(() => vi.unstubAllGlobals());
const saved: Checkpoint = {
  lessonId: "colors-1", attemptId: "att-bef0", started: Date.now(), step: 1, combo: 1,
  drops: 1, itemIds: ["a", "b"], reviewIds: ["b"], inReview: false, opened: ["a"], correct: false,
};

it("checks the lesson and item order and rejects expired or invalid review state", () => {
  const storage = new Map<string,string>();
  vi.stubGlobal("localStorage", {setItem: storage.set.bind(storage), getItem: storage.get.bind(storage), removeItem: storage.delete.bind(storage)});
  saveCheckpoint("key", saved);
  expect(readCheckpoint("key")).toEqual(saved);
  expect(readCheckpoint("key", { id: "colors-1", items: [{id:"b"},{id:"a"}] } as LessonDetail)).toBeUndefined();
  saveCheckpoint("key", { ...saved, inReview:true });
  expect(readCheckpoint("key")).toBeUndefined();
  saveCheckpoint("key", { ...saved, started: Date.now() - 56 * 60_000 });
  expect(readCheckpoint("key")).toBeUndefined();
  saveCheckpoint("key");
  expect(storage.size).toBe(0);
});

it("allows play when storage is unavailable", () => {
  vi.stubGlobal("localStorage", null);
  expect(() => saveCheckpoint("key", saved)).not.toThrow();
  expect(readCheckpoint("key")).toBeUndefined();
});
