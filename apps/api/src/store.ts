import {
  CURRICULUM,
  VOCABULARY,
  type CurriculumBank,
  type GameItem,
  type Lesson,
} from "./data/curriculum";
import { buildBossLesson, tokenizeSentence } from "./db/curriculum-repo";
import type { Plan } from "./db/schema";

export const FREE_DAILY_LIMIT = 3;

export type PracticeSummary = {
  lessonId: string;
  lessonTitleUz: string;
  independent: number;
  assisted: number;
  missed: number;
  recalled: number;
  reviewWordIds: string[];
};

export type PracticePhase = "first" | "helped" | "reveal" | "retry" | "review" | "review_helped";

type ItemEvidence = {
  first: "independent" | "assisted" | "missed";
  neededHelp: boolean;
  recalled: boolean;
};

export type ParentProfile = {
  id: string;
  parentName: string;
  childName: string;
  dailyGoalMin: number;
  plan: Plan;
  xp: number;
  dailyXp: number;
  dailyCorrect: number;
  streakDays: number;
  dailyLessonsUsed: number;
  lastLessonDay: string;
  lastCorrectDay: string;
  completedLessonIds: string[];
  mistakeWordIds: string[];
  albumIds?: string[];
  lastPractice?: PracticeSummary;
};

export type PublicGameItem =
  | Extract<GameItem, { type: "learn_card" }>
  | Omit<Extract<GameItem, { type: "picture_pick" }>, "correctOptionId">
  | Omit<Extract<GameItem, { type: "listen_pick" }>, "correctOptionId">
  | Extract<GameItem, { type: "match_pair" }>
  | Omit<Extract<GameItem, { type: "word_build" }>, "targetWord">
  | Omit<Extract<GameItem, { type: "sentence_build" }>, "targetSentence">
  | Extract<GameItem, { type: "memory_match" }>;

export type PublicLesson = Omit<Lesson, "items"> & {
  items: PublicGameItem[];
};

type CompletedAttemptCache = {
  xpEarned: number;
  accuracy: number;
  remainingFreeLessons: number | null;
  card?: { id: string; isNew: boolean };
};

export type ProgressSnapshot = {
  profile: ParentProfile;
  completed: [string, CompletedAttemptCache][];
  active: [string, { expiresAt: number; items: [string, ItemEvidence][] }][];
  legacyTopics: string[];
  observedWords: string[];
};

function tashkentDayKey(nowMs: number = Date.now()): string {
  const shifted = new Date(nowMs + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function cloneProfile(p: ParentProfile): ParentProfile {
  return {
    ...p,
    completedLessonIds: [...p.completedLessonIds],
    mistakeWordIds: [...p.mistakeWordIds],
    albumIds: [...(p.albumIds ?? [])],
    lastPractice: p.lastPractice && {
      ...p.lastPractice,
      reviewWordIds: [...p.lastPractice.reviewWordIds],
    },
  };
}

function sanitizeItem(item: GameItem): PublicGameItem {
  if (item.type === "picture_pick") {
    const { correctOptionId: _, ...rest } = item;
    return rest;
  }
  if (item.type === "listen_pick") {
    const { correctOptionId: _, ...rest } = item;
    return rest;
  }
  if (item.type === "word_build") {
    const { targetWord: _, ...rest } = item;
    return rest;
  }
  if (item.type === "sentence_build") {
    const { targetSentence: _, ...rest } = item;
    return rest;
  }
  return item;
}

export class KidsStore {
  private bank: CurriculumBank;
  private profiles = new Map<string, ParentProfile>();
  private completedAttempts = new Map<string, CompletedAttemptCache>();
  private practiceAttempts = new Map<string, { expiresAt: number; items: Map<string, ItemEvidence> }>();
  private practiceExpirySweep = 0;
  private legacyTopics = new Map<string, Set<string>>();
  private observedWords = new Map<string, Set<string>>();

  constructor(
    snapshot?: ProgressSnapshot,
    bank: CurriculumBank = { topics: CURRICULUM, vocabulary: VOCABULARY },
  ) {
    this.bank = bank;
    if (!snapshot) return;
    const { profile } = snapshot;
    this.profiles.set(profile.id, profile);
    this.completedAttempts = new Map(snapshot.completed);
    this.practiceAttempts = new Map(snapshot.active.map(([key, attempt]) => [
      key, { expiresAt: attempt.expiresAt, items: new Map(attempt.items) },
    ]));
    this.legacyTopics.set(profile.id, new Set(snapshot.legacyTopics));
    this.observedWords.set(profile.id, new Set(snapshot.observedWords));
  }

  snapshot(parentId: string): ProgressSnapshot {
    return {
      profile: this.getOrCreate(parentId),
      completed: [...this.completedAttempts].slice(-256),
      active: [...this.practiceAttempts]
        .filter(([, attempt]) => attempt.expiresAt > Date.now())
        .slice(-64)
        .map(([key, attempt]) => [key, { expiresAt: attempt.expiresAt, items: [...attempt.items] }]),
      legacyTopics: [...(this.legacyTopics.get(parentId) ?? [])],
      observedWords: [...(this.observedWords.get(parentId) ?? [])],
    };
  }

  private getOrCreate(parentId: string): ParentProfile {
    let profile = this.profiles.get(parentId);
    if (!profile) {
      profile = {
        id: parentId,
        parentName: "Ota-ona",
        childName: "Bolajon",
        dailyGoalMin: 15,
        plan: "free",
        xp: 0,
        dailyXp: 0,
        dailyCorrect: 0,
        streakDays: 0,
        dailyLessonsUsed: 0,
        lastLessonDay: "",
        lastCorrectDay: "",
        completedLessonIds: [],
        mistakeWordIds: [],
      };
      this.profiles.set(parentId, profile);
    }
    return profile;
  }

  private dailySnapshot(profile: ParentProfile, nowMs: number) {
    const today = tashkentDayKey(nowMs);
    const sameLessonDay = profile.lastLessonDay === today;
    const sameCorrectDay = profile.lastCorrectDay === today;
    return {
      today,
      usedToday: sameLessonDay ? profile.dailyLessonsUsed : 0,
      dailyXp: sameLessonDay ? profile.dailyXp : 0,
      dailyCorrect: sameCorrectDay ? profile.dailyCorrect : 0,
    };
  }

  getPath(parentId: string, nowMs: number = Date.now()) {
    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    const remainingFreeLessons =
      profile.plan === "premium"
        ? null
        : Math.max(0, FREE_DAILY_LIMIT - snap.usedToday);

    const quests = [
      {
        id: "q-lessons",
        titleUz: "Bugun 1 ta dars tugating",
        current: Math.min(1, snap.usedToday),
        target: 1,
        done: snap.usedToday >= 1,
      },
      {
        id: "q-xp",
        titleUz: "Bugun 40 XP toʻplang",
        current: Math.min(40, snap.dailyXp),
        target: 40,
        done: snap.dailyXp >= 40,
      },
      {
        id: "q-correct",
        titleUz: "5 ta toʻgʻri javob bering",
        current: Math.min(5, snap.dailyCorrect),
        target: 5,
        done: snap.dailyCorrect >= 5,
      },
    ];

    const achievements = [
      {
        id: "ach-first",
        titleUz: "Birinchi qadam",
        unlocked: profile.completedLessonIds.length >= 1,
      },
      {
        id: "ach-xp100",
        titleUz: "100 XP chempion",
        unlocked: profile.xp >= 100,
      },
      {
        id: "ach-colors",
        titleUz: "Ranglar ustasi",
        unlocked:
          profile.completedLessonIds.includes("colors-1") &&
          profile.completedLessonIds.includes("colors-2"),
      },
      {
        id: "ach-explorer",
        titleUz: "5 ta dars ustasi",
        unlocked: profile.completedLessonIds.length >= 5,
      },
      {
        id: "ach-master15",
        titleUz: "15 ta dars qahramoni",
        unlocked: profile.completedLessonIds.length >= 15,
      },
      {
        id: "ach-xp500",
        titleUz: "500 XP bilimdon",
        unlocked: profile.xp >= 500,
      },
      {
        id: "ach-boss",
        titleUz: "Boss gʻolibi",
        unlocked: profile.completedLessonIds.some((id) => id.startsWith("boss:")),
      },
    ];

    return {
      profile: {
        ...cloneProfile(profile),
        dailyLessonsUsed: snap.usedToday,
        dailyXp: snap.dailyXp,
        dailyCorrect: snap.dailyCorrect,
      },
      freeDailyLimit: FREE_DAILY_LIMIT,
      remainingFreeLessons,
      quests,
      achievements,
      topics: this.bank.topics.map((topic) => ({
        id: topic.id,
        order: topic.order,
        titleUz: topic.titleUz,
        titleEn: topic.titleEn,
        descriptionUz: topic.descriptionUz,
        artUrl: topic.artUrl,
        bossCompleted: profile.completedLessonIds.includes(`boss:${topic.id}`),
        lessons: topic.lessons.map((lesson) => ({
          id: lesson.id,
          order: lesson.order,
          titleUz: lesson.titleUz,
          gameType: lesson.gameType,
          itemCount: lesson.items.length,
          completed: profile.completedLessonIds.includes(lesson.id),
        })),
      })),
    };
  }

  getVocabulary(parentId: string) {
    const profile = this.getOrCreate(parentId);
    const legacyTopics = this.legacyTopics.get(parentId);
    const observed = this.observedWords.get(parentId);
    return {
      words: this.bank.vocabulary.map((w) => ({
        ...w,
        learned: Boolean(observed?.has(w.id) || legacyTopics?.has(w.topicId)),
        needsReview: profile.mistakeWordIds.includes(w.id),
      })),
    };
  }

  findLesson(lessonId: string): Lesson | null {
    if (lessonId.startsWith("boss:")) {
      return buildBossLesson(this.bank, lessonId.slice(5));
    }
    for (const topic of this.bank.topics) {
      const found = topic.lessons.find((l) => l.id === lessonId);
      if (found) return found;
    }
    return null;
  }

  getPublicLesson(lessonId: string): PublicLesson | null {
    const lesson = this.findLesson(lessonId);
    if (!lesson) return null;
    return {
      ...lesson,
      items: lesson.items.map(sanitizeItem),
    };
  }

  canStartLesson(parentId: string, nowMs: number = Date.now()): boolean {
    const profile = this.getOrCreate(parentId);
    if (profile.plan === "premium") return true;
    return this.dailySnapshot(profile, nowMs).usedToday < FREE_DAILY_LIMIT;
  }

  checkItem(
    parentId: string,
    lessonId: string,
    itemId: string,
    answer: string,
    nowMs: number = Date.now(),
    attemptId?: string,
    phase: PracticePhase = "first",
  ) {
    const lesson = this.findLesson(lessonId);
    if (!lesson)
      return { ok: false as const, error: "lesson_not_found" as const };
    const item = lesson.items.find((i) => i.id === itemId);
    if (!item) return { ok: false as const, error: "item_not_found" as const };

    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    let firstStatus: ItemEvidence["first"] | undefined;
    let correct = false;
    let correctAnswer = "";
    let correctOptionId: string | undefined;

    if (item.type === "picture_pick" || item.type === "listen_pick") {
      correct = answer === item.correctOptionId;
      const options = item.type === "listen_pick" && (phase === "review" || phase === "review_helped")
        ? item.review?.options ?? item.options
        : item.options;
      const opt = options.find((o) => o.id === item.correctOptionId);
      correctAnswer = opt ? opt.label : item.correctOptionId;
      correctOptionId = item.correctOptionId;
    } else if (item.type === "word_build") {
      correct = answer.trim().toUpperCase() === item.targetWord.toUpperCase();
      correctAnswer = item.targetWord;
    } else if (item.type === "sentence_build") {
      const normalizedAnswer = tokenizeSentence(answer).join(" ").toLowerCase();
      const normalizedTarget = tokenizeSentence(item.targetSentence).join(" ").toLowerCase();
      correct = normalizedAnswer === normalizedTarget;
      correctAnswer = item.targetSentence;
    } else if (item.type === "learn_card") {
      correct = true;
      correctAnswer = item.wordEn;
    } else {
      correct = answer === "completed";
      correctAnswer = "completed";
    }

    if (phase === "reveal" || answer === "reveal") correct = false;
    const key = attemptId && `${parentId}:${lessonId}:${attemptId}`;
    if (key) {
      if (nowMs >= this.practiceExpirySweep) {
        for (const [id, pending] of this.practiceAttempts) {
          if (pending.expiresAt <= nowMs) this.practiceAttempts.delete(id);
        }
        this.practiceExpirySweep = nowMs + 5 * 60_000;
      }
      if (item.type !== "learn_card" && !this.completedAttempts.has(key)) {
        const attempt = this.practiceAttempts.get(key)?.items ?? new Map<string, ItemEvidence>();
        const prior = attempt.get(itemId);
        if (!prior && (phase === "first" || phase === "helped" || phase === "reveal")) {
          attempt.set(itemId, {
            first: correct ? (phase === "first" ? "independent" : "assisted") : "missed",
            neededHelp: !correct || phase !== "first",
            recalled: false,
          });
        } else if (prior?.neededHelp && correct) {
          if ((phase === "retry" || phase === "first" || phase === "helped") && prior.first === "missed") {
            prior.first = "assisted";
          }
          if (phase === "review") prior.recalled = true;
        }
        firstStatus = attempt.get(itemId)?.first;
        this.practiceAttempts.set(key, { expiresAt: nowMs + 60 * 60_000, items: attempt });
      }
    } else if (correct) {
      profile.dailyCorrect = snap.dailyCorrect + 1;
      profile.lastCorrectDay = snap.today;
      profile.mistakeWordIds = profile.mistakeWordIds.filter(
        (id) => id !== item.wordId,
      );
    } else if (!profile.mistakeWordIds.includes(item.wordId)) {
      profile.mistakeWordIds.push(item.wordId);
    }

    return {
      ok: true as const,
      correct,
      correctAnswer,
      correctOptionId,
      firstStatus,
      feedbackUz: correct
        ? "Barakalla! Toʻgʻri javob."
        : `Toʻgʻri javob: ${correctAnswer}`,
    };
  }

  completeLesson(
    parentId: string,
    lessonId: string,
    correctCount: number,
    totalCount: number,
    attemptId?: string,
    nowMs: number = Date.now(),
    recordPractice = false,
    bypassFreeLimit = false,
  ) {
    const lesson = this.findLesson(lessonId);
    if (!lesson) {
      return { ok: false as const, error: "lesson_not_found" as const };
    }

    const profile = this.getOrCreate(parentId);
    const idempotencyKey = attemptId ? `${parentId}:${lessonId}:${attemptId}` : null;
    if (idempotencyKey) {
      const cached = this.completedAttempts.get(idempotencyKey);
      if (cached) {
        return {
          ok: true as const,
          ...cached,
          profile: cloneProfile(profile),
        };
      }
    }

    const snap = this.dailySnapshot(profile, nowMs);
    const alreadyCompleted = profile.completedLessonIds.includes(lessonId);

    if (
      profile.plan === "free" &&
      !bypassFreeLimit &&
      !alreadyCompleted &&
      snap.usedToday >= FREE_DAILY_LIMIT
    ) {
      return { ok: false as const, error: "free_limit_reached" as const };
    }

    const maxItems = lesson.items.length;
    const attempt = idempotencyKey ? this.practiceAttempts.get(idempotencyKey) : undefined;
    const evidence = attempt && attempt.expiresAt > nowMs ? attempt.items : undefined;
    const assessedItems = lesson.items.filter((item) => item.type !== "learn_card");
    if (recordPractice && assessedItems.some((item) => !evidence?.has(item.id))) {
      return { ok: false as const, error: "practice_incomplete" as const };
    }
    const safeTotal = evidence ? Math.max(1, assessedItems.length) : Math.max(1, Math.min(maxItems, totalCount));
    const safeCorrect = evidence
      ? [...evidence.values()].filter((item) => item.first === "independent").length
      : Math.max(0, Math.min(safeTotal, correctCount));
    const isBoss = lessonId.startsWith("boss:");
    const xpEarned = alreadyCompleted ? 10 : (isBoss ? 30 : 20) + safeCorrect * 10;

    profile.xp += xpEarned;
    if (!alreadyCompleted) {
      if (profile.lastLessonDay !== snap.today) {
        const yesterday = tashkentDayKey(nowMs - 24 * 60 * 60 * 1000);
        profile.streakDays =
          profile.lastLessonDay === yesterday ? profile.streakDays + 1 : 1;
        profile.dailyLessonsUsed = 1;
        profile.dailyXp = xpEarned;
        profile.lastLessonDay = snap.today;
      } else {
        profile.dailyLessonsUsed = snap.usedToday + 1;
        profile.dailyXp = snap.dailyXp + xpEarned;
      }
      profile.completedLessonIds.push(lessonId);
    } else if (profile.lastLessonDay === snap.today) {
      profile.dailyXp = snap.dailyXp + xpEarned;
    }

    const remainingFreeLessons =
      profile.plan === "premium"
        ? null
        : Math.max(0, FREE_DAILY_LIMIT - profile.dailyLessonsUsed);

    if (evidence) {
      const summary: PracticeSummary = {
        lessonId,
        lessonTitleUz: lesson.titleUz,
        independent: safeCorrect,
        assisted: 0,
        missed: 0,
        recalled: 0,
        reviewWordIds: [],
      };
      const words = this.observedWords.get(parentId) ?? new Set<string>();
      const reviewWords = new Set<string>();
      const independentWords = new Set<string>();
      for (const item of assessedItems) {
        const result = evidence.get(item.id);
        if (!result) continue;
        if (result.first === "assisted") summary.assisted++;
        if (result.first === "missed") summary.missed++;
        if (result.recalled) summary.recalled++;
        if (item.type === "match_pair" || item.type === "memory_match") continue;
        if (result.first !== "missed" || result.recalled) words.add(item.wordId);
        if (result.neededHelp) reviewWords.add(item.wordId);
        else if (result.first === "independent") independentWords.add(item.wordId);
      }
      summary.reviewWordIds = [...reviewWords];
      profile.lastPractice = summary;
      profile.mistakeWordIds = [...new Set([
        ...profile.mistakeWordIds.filter((id) => !independentWords.has(id)),
        ...reviewWords,
      ])];
      profile.dailyCorrect = snap.dailyCorrect + safeCorrect;
      profile.lastCorrectDay = snap.today;
      this.observedWords.set(parentId, words);
    } else {
      const topics = this.legacyTopics.get(parentId) ?? new Set<string>();
      topics.add(lesson.topicId);
      this.legacyTopics.set(parentId, topics);
    }

    const album = profile.albumIds ??= [];
    const practiced = this.bank.vocabulary.filter((entry) => lesson.items.some((item) => item.wordId === entry.id));
    const cardWord = practiced.find((entry) => !album.includes(entry.id)) ?? practiced[0];
    const card = cardWord ? { id: cardWord.id, isNew: !album.includes(cardWord.id) } : undefined;
    if (card?.isNew) album.push(card.id);

    const outcome: CompletedAttemptCache = {
      xpEarned,
      accuracy: Math.round((safeCorrect / safeTotal) * 100),
      card,
      remainingFreeLessons,
    };

    if (idempotencyKey) {
      this.practiceAttempts.delete(idempotencyKey);
      this.completedAttempts.set(idempotencyKey, outcome);
    }

    return {
      ok: true as const,
      ...outcome,
      profile: cloneProfile(profile),
    };
  }

  recordTrainingReviews(
    parentId: string,
    reviews: Array<{ wordId: string; rating: "again" | "hard" | "easy" }>,
    nowMs: number = Date.now(),
  ) {
    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    const words = this.observedWords.get(parentId) ?? new Set<string>();
    let xpEarned = 0;
    let goodCount = 0;

    for (const review of reviews) {
      if (review.rating === "again") {
        if (!profile.mistakeWordIds.includes(review.wordId)) {
          profile.mistakeWordIds.push(review.wordId);
        }
      } else {
        goodCount++;
        xpEarned += review.rating === "easy" ? 5 : 3;
        words.add(review.wordId);
        profile.mistakeWordIds = profile.mistakeWordIds.filter((id) => id !== review.wordId);
      }
    }

    this.observedWords.set(parentId, words);
    if (xpEarned > 0) {
      profile.xp += xpEarned;
      profile.dailyXp = snap.dailyXp + xpEarned;
      profile.lastLessonDay = profile.lastLessonDay || snap.today;
    }
    if (goodCount > 0) {
      profile.dailyCorrect = snap.dailyCorrect + goodCount;
      profile.lastCorrectDay = snap.today;
    }
    return { xpEarned, profile: cloneProfile(profile) };
  }

  updateSettings(
    parentId: string,
    input: { childName?: string; dailyGoalMin?: number },
  ): ParentProfile {
    const profile = this.getOrCreate(parentId);
    if (input.childName) profile.childName = input.childName.trim();
    if (input.dailyGoalMin) profile.dailyGoalMin = input.dailyGoalMin;
    return cloneProfile(profile);
  }
}

