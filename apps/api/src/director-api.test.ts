import { describe, expect, it } from "vitest";
import { KidsStore } from "./store";

describe("adaptive lesson director in KidsStore", () => {
  it("caps choice options to 2 for 6-7 stage 1 while preserving the correct option", () => {
    const store = new KidsStore();
    store.updateSettings("child-1", { ageBand: "6-7" });

    const adapted = store.getPublicLesson("colors-1", "child-1");
    expect(adapted).not.toBeNull();
    const raw = store.findLesson("colors-1");
    expect(raw).not.toBeNull();

    for (const rawItem of raw!.items) {
      if (rawItem.type !== "picture_pick" && rawItem.type !== "listen_pick") continue;
      const pubItem = adapted!.items.find((i) => i.id === rawItem.id);
      expect(pubItem).toBeDefined();
      if (pubItem && (pubItem.type === "picture_pick" || pubItem.type === "listen_pick")) {
        expect(pubItem.options.length).toBeLessThanOrEqual(2);
        expect(pubItem.options.some((opt) => opt.id === rawItem.correctOptionId)).toBe(true);
      }
    }
  });

  it("persists ageBand and progressionStage in snapshot without extra migrations", () => {
    const store = new KidsStore();
    store.updateSettings("child-2", { ageBand: "6-7" });

    const lesson = store.findLesson("colors-1")!;
    for (const item of lesson.items) {
      if (item.type === "learn_card") continue;
      const answer =
        item.type === "picture_pick" || item.type === "listen_pick"
          ? item.correctOptionId
          : item.type === "word_build"
            ? item.targetWord
            : item.type === "sentence_build"
              ? item.targetSentence
              : "matched";
      const checked = store.checkItem("child-2", "colors-1", item.id, answer, undefined, "att-1", "first");
      expect(checked.ok).toBe(true);
    }

    const done = store.completeLesson("child-2", "colors-1", 0, 1, "att-1", undefined, true, true);
    expect(done.ok).toBe(true);
    if (done.ok) {
      expect(done.progressionStage).toBe(1);
    }

    const replay = store.completeLesson("child-2", "colors-1", 0, 1, "att-1", undefined, true, true);
    expect(replay).toEqual(done);

    const saved = store.snapshot("child-2");
    expect(saved.ageBand).toBe("6-7");
    expect(saved.progressionStage).toBe(1);
  });
});
