import { expect, it } from "vitest";
import type { Checkpoint } from "../../checkpoint";
import type { PathTopic } from "../../api";
import { pendingRound, restartStation, resumeStation } from "./nextVisit";

const saved: Checkpoint = {
  lessonId: "colors-1", attemptId: "att-ff", itemIds: ["a", "b", "c", "d", "e"],
  reviewIds: ["b"], combo: 1, step: 2, drops: 1, started: 1, inReview: false,
  opened: [], correct: false,
};

it("shows the pending station question without banking the drops", () => {
  expect(pendingRound(saved, 0)).toMatchObject({ status: "Savol 3/5", fresh: 1, last: false });
  expect(pendingRound({ ...saved, step: 4, correct: true }, 1).last).toBe(false);
});

it("shows review progress, including the final answer awaiting completion", () => {
  const review = { ...saved, step: 0, inReview: true, correct: true, drops: 3 };
  expect(pendingRound(review, 2)).toMatchObject({ status: "Takrorlash 1/1 · Topding!", fresh: 1, last: true });
  expect(pendingRound(review, 4).fresh).toBe(0);
});

it("only advertises a known station with the expected number of questions", () => {
  const topics = [{
    id: "topic-colors", titleUz: "Ranglar", order: 1, descriptionUz: "", titleEn: "Colors", artUrl: "",
    lessons: [{ id: saved.lessonId, titleUz: "Ranglar bogʻi", order: 1, gameType: "learn_card", itemCount: 5, completed: false }],
  }] satisfies PathTopic[];
  expect(resumeStation(topics, saved)).toEqual({ id: saved.lessonId, title: "Ranglar bogʻi", status: "Savol 3/5" });
  expect(resumeStation(topics, { ...saved, itemIds: ["a", "b", "c"] })).toBeUndefined();
  expect(resumeStation(topics, { ...saved, lessonId: "gone" })).toBeUndefined();
  expect(resumeStation(topics, { ...saved, lessonId: "boss:topic-colors", inReview: true, step: 0 }))
    .toMatchObject({ title: "Ranglar · Yakuniy sinov", status: "Takrorlash 1/1" });
});

it("only restarts an unfinished station that can be opened from the map", () => {
  const lesson = { id: "a", order: 1, titleUz: "Qizil", gameType: "learn_card", itemCount: 3, completed: false } as const;
  const topic: PathTopic = {
    id: "colors", titleUz: "Ranglar", order: 1, descriptionUz: "", titleEn: "Colors", artUrl: "",
    lessons: [lesson, { ...lesson, id: "b" }],
  };
  const later = { ...topic, id: "family", lessons: [{ ...lesson, id: "c" }] };
  expect(restartStation([topic, later], "a")).toEqual({ id: "a", title: "Qizil" });
  for (const id of ["b", "c", "boss:colors", "gone"]) {
    expect(restartStation([topic, later], id)).toBeUndefined();
  }
  topic.lessons = topic.lessons.map(item => ({ ...item, completed: true }));
  expect(restartStation([topic], "a")).toBeUndefined();
  expect(restartStation([topic], "boss:colors")?.title).toBe("Ranglar · Yakuniy sinov");
  expect(restartStation([{ ...topic, bossCompleted: true }], "boss:colors")).toBeUndefined();
});
