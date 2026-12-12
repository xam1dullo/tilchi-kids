import { expect, it } from "vitest";
import type { Checkpoint } from "../../checkpoint";
import { pendingRound } from "./nextVisit";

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
