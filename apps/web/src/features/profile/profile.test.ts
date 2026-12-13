import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CURRICULUM } from "@tilchi-kids/domain";
import {
  biography,
  defaultLearner,
  firstTopic,
  forgetLearner,
  hobbies,
  interests,
  introTopicIds,
  loadLearner,
  saveLearner,
  validNickname,
} from "./profile";

const saved = { ...defaultLearner, nickname: "Quyosh", interest: "sea", hobby: "building" };
const data = new Map<string, string>();
beforeEach(() => {
  data.clear();
  vi.stubGlobal("localStorage", {
    getItem: data.get.bind(data),
    setItem: data.set.bind(data),
    removeItem: data.delete.bind(data),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("uses both choices to select existing topics, with the two direct matches first", () => {
  const ids = CURRICULUM.map((topic) => topic.id);
  expect(introTopicIds(saved).slice(0, 2)).toEqual(["topic-sea", "topic-shapes"]);
  for (const interest of interests) {
    for (const hobby of hobbies) {
      const topics = introTopicIds({ ...saved, interest: interest.id, hobby: hobby.id });
      expect(firstTopic({ ...saved, interest: interest.id, hobby: hobby.id })).toBe(
        CURRICULUM.find((topic) => topic.id === topics[0])?.titleUz,
      );
      expect(topics.slice(0, 2)).toEqual([interest.topic, hobby.topic]);
      expect(new Set(topics).size).toBe(topics.length);
      expect(ids).toEqual(expect.arrayContaining(topics));
    }
  }
});

it("writes a first-person biography that can be transliterated separately from the nickname", () => {
  expect(biography(saved)).toBe("Men dengizga qiziqaman. Kubiklardan uy qurishni yaxshi koʻraman.");
});

it("keeps only supported fields, scoped to one learner across courses", () => {
  const withExtraField = { ...saved, extra: "ignored" };
  saveLearner("a", withExtraField);
  saveLearner("b", defaultLearner);
  expect(loadLearner("a")).toEqual(saved);
  expect([...data.values()].join("")).not.toContain("ignored");
  forgetLearner("a");
  expect(loadLearner("a")).toBeUndefined();
  expect(loadLearner("b")).toEqual(defaultLearner);
});

it("accepts optional short nicknames in either script", () => {
  for (const text of ["", "Қуёш", "Gʻuncha", "Oʻrik"]) expect(validNickname(text)).toBe(true);
  for (const text of ["12345", "Two words", "@name", "a".repeat(15)]) expect(validNickname(text)).toBe(false);
});

it("reads hyphen and en-dash ages as the same passport value", () => {
  saveLearner("a", saved);
  const [key] = data.keys();
  data.set(key ?? "", JSON.stringify({ ...saved, age: "6-7" }));
  expect(loadLearner("a")?.age).toBe("6\u20137");
  data.set(key ?? "", JSON.stringify({ ...saved, age: "8\u20139" }));
  expect(loadLearner("a")?.age).toBe("8\u20139");
});

it("ignores damaged or unsupported profiles", () => {
  saveLearner("a", saved);
  const [key] = data.keys();
  data.set(key ?? "", "{");
  expect(loadLearner("a")).toBeUndefined();
  for (const bad of [
    { hero: "__proto__" },
    { theme: "constructor" },
    { nickname: 5 },
    { interest: "x" },
    { hobby: "x" },
    { age: "x" },
  ]) {
    data.set(key ?? "", JSON.stringify({ ...saved, ...bad }));
    expect(loadLearner("a")).toBeUndefined();
  }
});

it("allows play when browser storage is disabled", () => {
  vi.stubGlobal("localStorage", null);
  expect(() => saveLearner("a", saved)).not.toThrow();
  expect(loadLearner("a")).toBeUndefined();
  expect(() => forgetLearner("a")).not.toThrow();
});

it("omits unanswered questions from the biography and recommendations", () => {
  expect(biography(defaultLearner)).toBe("");
  expect(introTopicIds(defaultLearner)).toEqual([]);
  expect(firstTopic(defaultLearner)).toBeUndefined();
  const hobbyOnly = { ...defaultLearner, hobby: "art" };
  expect(firstTopic(hobbyOnly)).toBe("Ranglar");
  expect(introTopicIds(hobbyOnly)).toEqual(["topic-colors", "topic-shapes"]);
  expect(biography(hobbyOnly)).toBe("Rasm chizishni yaxshi koʻraman.");
  expect(biography({ ...defaultLearner, interest: "sea" })).toBe("Men dengizga qiziqaman.");
});
