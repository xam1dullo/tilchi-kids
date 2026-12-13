import { describe, expect, it } from "vitest";
import type { ChoiceOption, Lesson } from "./curriculum-types";
import {
  adaptChoiceOptions,
  adaptLessonForPolicy,
  buildWakeUpRound,
  evaluateStageProgress,
  type WakeUpWord,
} from "./director";
import { getLearningPolicy } from "./policy";

const makeOpt = (id: string): ChoiceOption => ({
  id,
  label: id.toUpperCase(),
  visual: `v-${id}`,
  speakText: id,
});

const makeWord = (id: string, learned = true): WakeUpWord => ({
  id,
  en: `en-${id}`,
  uz: `uz-${id}`,
  visual: `vis-${id}`,
  learned,
});

describe("adaptChoiceOptions", () => {
  it("always preserves the correct option even when it is at the end", () => {
    const options = [makeOpt("a"), makeOpt("b"), makeOpt("c"), makeOpt("d")];
    const adapted = adaptChoiceOptions(options, "d", 2);
    expect(adapted.map((o) => o.id)).toEqual(["a", "d"]);
  });

  it("keeps original order and clamps maxOptions to at least 2", () => {
    const options = [makeOpt("a"), makeOpt("b"), makeOpt("c")];
    expect(adaptChoiceOptions(options, "b", 1).map((o) => o.id)).toEqual(["a", "b"]);
    expect(adaptChoiceOptions(options, "b", 4).map((o) => o.id)).toEqual(["a", "b", "c"]);
  });
});

describe("adaptLessonForPolicy", () => {
  const sampleLesson: Lesson = {
    id: "colors-1",
    topicId: "topic-colors",
    order: 1,
    titleUz: "Ranglar",
    gameType: "picture_pick",
    items: [
      {
        id: "item-1",
        wordId: "w-red",
        type: "picture_pick",
        promptUz: "Qizil",
        targetEn: "Red",
        options: [makeOpt("opt-a"), makeOpt("opt-b"), makeOpt("opt-c"), makeOpt("opt-d")],
        correctOptionId: "opt-d",
      },
      {
        id: "item-2",
        wordId: "w-blue",
        type: "listen_pick",
        promptUz: "Tingla",
        speakText: "Blue",
        options: [makeOpt("opt-1"), makeOpt("opt-2"), makeOpt("opt-3")],
        review: {
          speakText: "Blue",
          options: [makeOpt("r-1"), makeOpt("r-2"), makeOpt("opt-3")],
        },
        correctOptionId: "opt-3",
      },
    ],
  };

  it("trims picture_pick and listen_pick (including review) options to 2 for 6-7 stage 1", () => {
    const policy = getLearningPolicy("6-7", 1);
    const adapted = adaptLessonForPolicy(sampleLesson, policy);
    const first = adapted.items[0];
    const second = adapted.items[1];
    expect(first?.type === "picture_pick" && first.options.map((o) => o.id)).toEqual(["opt-a", "opt-d"]);
    expect(second?.type === "listen_pick" && second.options.map((o) => o.id)).toEqual(["opt-1", "opt-3"]);
    expect(second?.type === "listen_pick" && second.review?.options.map((o) => o.id)).toEqual(["r-1", "opt-3"]);
    // Never mutates the original lesson items
    expect(sampleLesson.items[0]?.type === "picture_pick" && sampleLesson.items[0].options).toHaveLength(4);
  });

  it("keeps up to 4 options for 10+ stage 2", () => {
    const policy = getLearningPolicy("10+", 2);
    const adapted = adaptLessonForPolicy(sampleLesson, policy);
    const first = adapted.items[0];
    expect(first?.type === "picture_pick" && first.options).toHaveLength(4);
  });
});

describe("evaluateStageProgress", () => {
  it("advances from stage 1 to 2 after 3 active play days with >= 80% accuracy", () => {
    const result = evaluateStageProgress(1, [
      { lessons: 1, independent: 4, assisted: 1, missed: 0 },
      { lessons: 1, independent: 5, assisted: 0, missed: 0 },
      { lessons: 1, independent: 4, assisted: 0, missed: 1 },
    ]);
    expect(result.currentStage).toBe(1);
    expect(result.nextStage).toBe(2);
    expect(result.changed).toBe(true);
    expect(result.direction).toBe("advance");
    expect(result.activePlayDays).toBe(3);
    expect(result.daysRequired).toBe(6);
    expect(result.daysRemaining).toBe(3);
  });

  it("drops from stage 2 to 1 for support when accuracy falls below 65%", () => {
    const result = evaluateStageProgress(2, [
      { lessons: 1, independent: 2, assisted: 1, missed: 3 },
    ]);
    expect(result.nextStage).toBe(1);
    expect(result.changed).toBe(true);
    expect(result.direction).toBe("support");
  });
});

describe("buildWakeUpRound", () => {
  const vocab = [
    makeWord("w1", true),
    makeWord("w2", true),
    makeWord("w3", true),
    makeWord("w4", false),
  ];

  it("builds a 2-option returning_day round for 6-7 stage 1", () => {
    const round = buildWakeUpRound({
      lastLessonDay: "2026-12-12",
      reviewWordIds: ["w3"],
      mistakeWordIds: ["w2"],
      vocab,
      policy: getLearningPolicy("6-7", 1),
      nowMs: Date.parse("2026-12-13T08:00:00+05:00"),
    });
    expect(round.reason).toBe("returning_day");
    expect(round.optionCount).toBe(2);
    expect(round.words.map((w) => w.id)).toEqual(["w2", "w3"]);
  });

  it("builds a 3-option srs_due rescue round on the same day when due/mistake words exist", () => {
    const round = buildWakeUpRound({
      lastLessonDay: "2026-12-13",
      dueWordIds: ["w3"],
      vocab,
      policy: getLearningPolicy("8-9", 1),
      nowMs: Date.parse("2026-12-13T10:00:00+05:00"),
    });
    expect(round.reason).toBe("srs_due");
    expect(round.optionCount).toBe(3);
    expect(round.words.map((w) => w.id)).toEqual(["w3", "w1", "w2"]);
  });

  it("returns none on the same day when no due or mistake words exist", () => {
    const round = buildWakeUpRound({
      lastLessonDay: "2026-12-13",
      vocab,
      policy: getLearningPolicy("8-9", 1),
      nowMs: Date.parse("2026-12-13T10:00:00+05:00"),
    });
    expect(round.reason).toBe("none");
    expect(round.words).toEqual([]);
  });
});
