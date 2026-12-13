import { expect, it } from "vitest";
import { defaultLearner } from "./profile";
import { practiceSize } from "./journey";

it("reads the session size from the learning policy", () => {
  expect(practiceSize()).toBe(8);
  expect(practiceSize({ ...defaultLearner, age: "" })).toBe(8);
  expect(practiceSize({ ...defaultLearner, age: "6\u20137" })).toBe(5);
  expect(practiceSize({ ...defaultLearner, age: "6-7" })).toBe(5);
  expect(practiceSize({ ...defaultLearner, age: "8\u20139" })).toBe(8);
  expect(practiceSize({ ...defaultLearner, age: "10+" })).toBe(12);
  expect(practiceSize({ ...defaultLearner, age: "10+" }, 3)).toBe(12);
  expect(practiceSize({ ...defaultLearner, age: "mystery" })).toBe(8);
});
