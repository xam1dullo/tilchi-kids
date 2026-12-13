import { describe, expect, it } from "vitest";
import type { PathResponse, VocabEntry } from "../../api";
import type { Checkpoint } from "../../checkpoint";
import { buildLearningEvidence } from "./evidence";

const baseData: PathResponse = {
  course: "en",
  signedIn: false,
  googleEnabled: true,
  freeDailyLimit: 3,
  remainingFreeLessons: 3,
  quests: [],
  achievements: [],
  topics: [
    {
      id: "colors",
      order: 1,
      titleUz: "Ranglar",
      titleEn: "Colors",
      descriptionUz: "",
      artUrl: "",
      lessons: [
        { id: "colors-1", order: 1, titleUz: "Ranglar bogʻi", gameType: "listen_pick", itemCount: 5, completed: false },
        { id: "colors-2", order: 2, titleUz: "Kamalak", gameType: "picture_pick", itemCount: 5, completed: false },
      ],
    },
    {
      id: "animals",
      order: 2,
      titleUz: "Hayvonlar",
      titleEn: "Animals",
      descriptionUz: "",
      artUrl: "",
      lessons: [
        { id: "animals-1", order: 1, titleUz: "Doʻstlar", gameType: "listen_pick", itemCount: 5, completed: false },
      ],
    },
  ],
  profile: {
    id: "guest-1",
    childName: "Ali",
    parentName: "",
    dailyGoalMin: 15,
    plan: "free",
    xp: 0,
    dailyXp: 0,
    dailyCorrect: 0,
    streakDays: 0,
    dailyLessonsUsed: 0,
    completedLessonIds: [],
    mistakeWordIds: [],
    albumIds: [],
  },
};

const sampleVocab: VocabEntry[] = [
  { id: "w1", topicId: "colors", en: "red", uz: "qizil", phoneticUz: "red", visual: "red", exampleEn: "Red apple.", exampleUz: "Qizil olma.", learned: true, needsReview: true },
  { id: "w2", topicId: "colors", en: "blue", uz: "koʻk", phoneticUz: "blu", visual: "blue", exampleEn: "Blue sky.", exampleUz: "Koʻk osmon.", learned: true, needsReview: false },
  { id: "w3", topicId: "animals", en: "cat", uz: "mushuk", phoneticUz: "kat", visual: "cat", exampleEn: "Small cat.", exampleUz: "Kichik mushuk.", learned: false, needsReview: false },
];

describe("buildLearningEvidence", () => {
  it("never invents accuracy on zero attempts and points to the first uncompleted lesson", () => {
    const res = buildLearningEvidence(baseData, []);
    expect(res.accuracy.ratePct).toBeNull();
    expect(res.accuracy.total).toBe(0);
    expect(res.masteredTopicCount).toBe(0);
    expect(res.nextStep).toEqual({
      kind: "next_lesson",
      topicTitleUz: "Ranglar",
      lessonTitleUz: "Ranglar bogʻi",
    });
  });

  it("computes real weekly independent accuracy and surfaces weak words as the next step", () => {
    const data: PathResponse = {
      ...baseData,
      profile: {
        ...baseData.profile,
        completedLessonIds: ["colors-1"],
        mistakeWordIds: ["w3"],
        weeklyDays: [
          { day: "2026-12-13", lessons: 1, independent: 4, assisted: 1, missed: 0, recalled: 1, wordIds: ["w1", "w2"] },
        ],
      },
    };
    const res = buildLearningEvidence(data, sampleVocab);
    expect(res.accuracy).toEqual({ independent: 4, assisted: 1, missed: 0, total: 5, ratePct: 80 });
    expect(res.topicRows[0]?.completedLessons).toBe(1);
    expect(res.topicRows[0]?.pct).toBe(50);
    expect(res.topicRows[0]?.learnedWords).toBe(2);
    expect(res.weakWords.map((w) => w.id)).toEqual(["w1", "w3"]);
    expect(res.nextStep.kind).toBe("review_words");
  });

  it("prioritizes an active checkpoint over weak words and handles all-done completion", () => {
    const checkpoint: Checkpoint = {
      lessonId: "colors-2",
      attemptId: "att-1",
      started: Date.now(),
      itemIds: ["w1", "w2"],
      step: 1,
      combo: 0,
      drops: 1,
      reviewIds: [],
      inReview: false,
      opened: [],
      correct: false,
    };
    const paused = buildLearningEvidence(baseData, sampleVocab, checkpoint);
    expect(paused.nextStep).toEqual({ kind: "resume", lessonTitleUz: "Kamalak" });

    const doneData: PathResponse = {
      ...baseData,
      profile: {
        ...baseData.profile,
        completedLessonIds: ["colors-1", "colors-2", "animals-1"],
      },
    };
    const done = buildLearningEvidence(
      doneData,
      sampleVocab.map((w) => ({ ...w, learned: true, needsReview: false })),
    );
    expect(done.masteredTopicCount).toBe(2);
    expect(done.nextStep).toEqual({ kind: "all_done", learnedCount: 3, topicCount: 2 });
  });
});
