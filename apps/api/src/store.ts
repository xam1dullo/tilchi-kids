import { CURRICULUM, VOCABULARY, type CurriculumBank, type GameItem, type Lesson } from "@tilchi-kids/domain";
import { buildBossLesson, tokenizeSentence } from "./db/curriculum-repo";
import type { TrainingReceipt } from "./db/srs-repo";
import type { Plan } from "./db/schema";
import type { AgeBand, ProgressionStage } from "@tilchi-kids/domain";
import {
  SNAPSHOT_SCHEMA_VERSION,
  adaptLessonForPolicy,
  computeNextStage,
  getLearningPolicy,
  normalizeSnapshot,
  progressionStatsFromDays,
} from "@tilchi-kids/domain";

export const FREE_DAILY_LIMIT = 3;
// Upgrade still returns 503 billing_unavailable, so the daily cap would strand a child with no way to continue.
export const BILLING_AVAILABLE = false;
const DAY_MS = 24 * 60 * 60 * 1000;

type RoundScore = { stars: 1 | 2 | 3; drops: number };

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
  reviewAttempted?: boolean;
};

// Count current, distinct questions from durable evidence. A replayed check
// or a transferred review cannot increment this score a second time.
function independentCount(items: GameItem[], evidence: Map<string, ItemEvidence>): number {
  return items.filter((item) => item.type !== "learn_card" && evidence.get(item.id)?.first === "independent").length;
}

export type PracticeDay = Pick<PracticeSummary, "independent" | "assisted" | "missed" | "recalled"> & {
  day: string;
  lessons: number;
  wordIds: string[];
};

export type ParentProfile = {
  id: string;
  parentName: string;
  childName: string;
  dailyGoalMin: number;
  plan: Plan;
  xp: number;
  dailyXp: number;
  lastXpDay?: string;
  dailyCorrect: number;
  streakDays: number;
  bestStreakDays?: number;
  dailyLessonsUsed: number;
  lastLessonDay: string;
  lastStreakRecoveryDay?: string;
  roundScores?: Record<string, RoundScore>;
  bestMemoryPairs?: Record<string, number>;
  lastCorrectDay: string;
  completedLessonIds: string[];
  mistakeWordIds: string[];
  albumIds?: string[];
  lastPractice?: PracticeSummary;
  weeklyDays?: PracticeDay[];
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
  stars?: RoundScore["stars"];
  dropsEarned?: number;
  streakRecovered?: boolean;
  progressionStage?: ProgressionStage;
  remainingFreeLessons: number | null;
  card?: { id: string; isNew: boolean };
};

export type ProgressSnapshot = {
  schemaVersion?: number;
  ageBand?: AgeBand;
  progressionStage?: ProgressionStage;
  profile: ParentProfile;
  completed: [string, CompletedAttemptCache][];
  active: [string, { expiresAt: number; items: [string, ItemEvidence][] }][];
  legacyTopics: string[];
  observedWords: string[];
  trainingReceipts?: TrainingReceipt[];
  learner?: LearnerPrefs;
  learnerUpdatedAt?: number;
  completedStoryIds?: string[];
  weekly?: { week: number; ids: string[]; completed: boolean };
};

export type LearnerPrefs = {
  nickname: string;
  age: string;
  interest: string;
  hobby: string;
  hero: "owl" | "fox" | "rabbit" | "bear";
  theme: "garden" | "ocean" | "berry";
};

function tashkentDayKey(nowMs: number = Date.now()): string {
  const shifted = new Date(nowMs + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

// Keep this week and the previous week, including the current Tashkent day.
// Old snapshots have no history. Never infer a practice date from lifetime XP.
function recentDays(profile: ParentProfile, nowMs: number) {
  if (!profile.weeklyDays) return undefined;
  const oldest = tashkentDayKey(nowMs - 13 * DAY_MS);
  const today = tashkentDayKey(nowMs);
  return profile.weeklyDays
    .filter(({ day }) => day >= oldest && day <= today)
    .map((row) => ({ ...row, wordIds: [...row.wordIds] }));
}

function recordPracticeDay(profile: ParentProfile, nowMs: number, summary: PracticeSummary, wordIds: Set<string>) {
  const day = tashkentDayKey(nowMs);
  const rows = recentDays(profile, nowMs) ?? [];
  const current = rows.at(-1);
  const row =
    current?.day === day
      ? current
      : {
          day,
          lessons: 0,
          independent: 0,
          assisted: 0,
          missed: 0,
          recalled: 0,
          wordIds: [],
        };
  row.lessons++;
  row.independent += summary.independent;
  row.assisted += summary.assisted;
  row.missed += summary.missed;
  row.recalled += summary.recalled;
  row.wordIds = [...new Set([...row.wordIds, ...wordIds])];
  if (row !== current) rows.push(row);
  profile.weeklyDays = rows;
}

function cloneProfile(p: ParentProfile, nowMs = Date.now()): ParentProfile {
  return {
    ...p,
    weeklyDays: recentDays(p, nowMs),
    completedLessonIds: [...p.completedLessonIds],
    mistakeWordIds: [...p.mistakeWordIds],
    albumIds: [...(p.albumIds ?? [])],
    roundScores: p.roundScores && { ...p.roundScores },
    bestMemoryPairs: p.bestMemoryPairs && { ...p.bestMemoryPairs },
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
  private trainingReceipts = new Map<string, TrainingReceipt[]>();
  private observedWords = new Map<string, Set<string>>();
  private learning = new Map<string, { ageBand?: AgeBand; progressionStage?: ProgressionStage }>();
  private learners = new Map<string, LearnerPrefs>();
  private learnerUpdatedAt = new Map<string, number>();
  private completedStories = new Map<string, string[]>();
  private weekly = new Map<string, { week: number; ids: string[]; completed: boolean }>();

  constructor(snapshot?: ProgressSnapshot, bank: CurriculumBank = { topics: CURRICULUM, vocabulary: VOCABULARY }) {
    this.bank = bank;
    if (!snapshot) return;
    const normalized = normalizeSnapshot(snapshot) as ProgressSnapshot;
    const { profile } = normalized;
    if (normalized.ageBand || normalized.progressionStage) {
      this.learning.set(profile.id, {
        ageBand: normalized.ageBand,
        progressionStage: normalized.progressionStage,
      });
    }
    snapshot = normalized;
    this.profiles.set(profile.id, profile);
    if (snapshot.trainingReceipts) this.trainingReceipts.set(profile.id, snapshot.trainingReceipts);
    this.completedAttempts = new Map(snapshot.completed);
    this.practiceAttempts = new Map(
      snapshot.active.map(([key, attempt]) => [key, { expiresAt: attempt.expiresAt, items: new Map(attempt.items) }]),
    );
    this.legacyTopics.set(profile.id, new Set(snapshot.legacyTopics));
    this.observedWords.set(profile.id, new Set(snapshot.observedWords));
    if (snapshot.learner) this.learners.set(profile.id, snapshot.learner);
    if (snapshot.learnerUpdatedAt) this.learnerUpdatedAt.set(profile.id, snapshot.learnerUpdatedAt);
    if (snapshot.completedStoryIds) this.completedStories.set(profile.id, [...snapshot.completedStoryIds]);
    if (snapshot.weekly) this.weekly.set(profile.id, snapshot.weekly);
  }

  snapshot(parentId: string, nowMs = Date.now()): ProgressSnapshot {
    const profile = this.getOrCreate(parentId);
    const learning = this.learning.get(parentId);
    return {
      schemaVersion: SNAPSHOT_SCHEMA_VERSION,
      ...(learning?.ageBand ? { ageBand: learning.ageBand } : {}),
      ...(learning?.progressionStage ? { progressionStage: learning.progressionStage } : {}),
      profile: { ...profile, weeklyDays: recentDays(profile, nowMs) },
      completed: [...this.completedAttempts].slice(-256),
      active: [...this.practiceAttempts]
        .filter(([, attempt]) => attempt.expiresAt > nowMs)
        .slice(-64)
        .map(([key, attempt]) => [key, { expiresAt: attempt.expiresAt, items: [...attempt.items] }]),
      legacyTopics: [...(this.legacyTopics.get(parentId) ?? [])],
      trainingReceipts: this.trainingReceipts.get(parentId),
      observedWords: [...(this.observedWords.get(parentId) ?? [])],
      ...(this.learners.get(parentId) ? { learner: this.learners.get(parentId) } : {}),
      ...(this.learnerUpdatedAt.get(parentId) ? { learnerUpdatedAt: this.learnerUpdatedAt.get(parentId) } : {}),
      ...(this.completedStories.get(parentId) ? { completedStoryIds: [...(this.completedStories.get(parentId) ?? [])] } : {}),
      ...(this.weekly.get(parentId) ? { weekly: this.weekly.get(parentId) } : {}),
    };
  }

  getLearner(parentId: string) {
    const learner = this.learners.get(parentId);
    if (!learner) return;
    return { learner, updatedAt: this.learnerUpdatedAt.get(parentId) ?? 0 };
  }

  saveLearner(parentId: string, learner: LearnerPrefs, updatedAt = Date.now()) {
    this.getOrCreate(parentId);
    this.learners.set(parentId, learner);
    this.learnerUpdatedAt.set(parentId, updatedAt);
    return { learner, updatedAt };
  }

  getCompletedStoryIds(parentId: string) {
    return [...(this.completedStories.get(parentId) ?? [])];
  }

  addCompletedStory(parentId: string, storyId: string) {
    this.getOrCreate(parentId);
    const current = this.completedStories.get(parentId) ?? [];
    if (!current.includes(storyId)) current.push(storyId);
    this.completedStories.set(parentId, current);
    return [...current];
  }

  getWeekly(parentId: string) {
    return this.weekly.get(parentId);
  }

  saveWeeklyTargets(parentId: string, week: number, ids: string[]) {
    this.getOrCreate(parentId);
    const current = this.weekly.get(parentId);
    if (current?.week === week && current.ids.length === 3) return current;
    const next = { week, ids: [...ids], completed: current?.week === week ? current.completed : false };
    this.weekly.set(parentId, next);
    return next;
  }

  completeWeekly(parentId: string, week: number) {
    this.getOrCreate(parentId);
    const current = this.weekly.get(parentId);
    const next = {
      week,
      ids: current?.week === week ? [...current.ids] : [],
      completed: true,
    };
    this.weekly.set(parentId, next);
    return next;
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
      dailyXp: (profile.lastXpDay ?? profile.lastLessonDay) === today ? profile.dailyXp : 0,
      dailyCorrect: sameCorrectDay ? profile.dailyCorrect : 0,
    };
  }

  getPath(parentId: string, nowMs: number = Date.now()) {
    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    const remainingFreeLessons =
      !BILLING_AVAILABLE || profile.plan === "premium" ? null : Math.max(0, FREE_DAILY_LIMIT - snap.usedToday);

    const latestStreakDay = profile.lastLessonDay;
    const streakCanRecover =
      latestStreakDay === tashkentDayKey(nowMs - 2 * DAY_MS) && this.canRecoverStreak(profile, nowMs);
    const streakActive = latestStreakDay === snap.today || latestStreakDay === tashkentDayKey(nowMs - DAY_MS);
    const quests = [
      {
        id: "q-lessons",
        titleUz: "Bogʻni sugʻor: 3 ta bekatdan oʻt",
        current: Math.min(3, snap.usedToday),
        target: 3,
        done: snap.usedToday >= 3,
      },
      {
        id: "q-xp",
        titleUz: "Bugun 40 XP toʻpla",
        current: Math.min(40, snap.dailyXp),
        target: 40,
        done: snap.dailyXp >= 40,
      },
      {
        id: "q-correct",
        titleUz: "5 ta toʻgʻri javob top",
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
        unlocked: profile.completedLessonIds.includes("colors-1") && profile.completedLessonIds.includes("colors-2"),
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
        id: "ach-week",
        titleUz: "7 kunlik sarguzasht",
        unlocked: (profile.bestStreakDays ?? profile.streakDays) >= 7,
      },
      {
        id: "ach-words",
        titleUz: "100 ta oʻrganilgan soʻz",
        unlocked: (this.observedWords.get(parentId)?.size ?? 0) >= 100,
      },
      {
        id: "ach-boss",
        titleUz: "Boss gʻolibi",
        unlocked: profile.completedLessonIds.some((id) => id.startsWith("boss:")),
      },
    ];

    const learning = this.learning.get(parentId);
    return {
      ...(learning?.ageBand ? { ageBand: learning.ageBand } : {}),
      ...(learning?.progressionStage ? { progressionStage: learning.progressionStage } : {}),
      profile: {
        ...cloneProfile(profile, nowMs),
        dailyLessonsUsed: snap.usedToday,
        dailyXp: snap.dailyXp,
        dailyCorrect: snap.dailyCorrect,
        streakDays: streakActive || streakCanRecover ? profile.streakDays : 0,
      },
      streakCanRecover,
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

  getLearningPolicy(parentId: string, ageBandOverride?: AgeBand) {
    const learning = this.learning.get(parentId);
    return getLearningPolicy(ageBandOverride ?? learning?.ageBand, learning?.progressionStage);
  }

  getPublicLesson(lessonId: string, parentId?: string, ageBandOverride?: AgeBand): PublicLesson | null {
    const lesson = this.findLesson(lessonId);
    if (!lesson) return null;
    const adapted =
      parentId !== undefined || ageBandOverride !== undefined
        ? adaptLessonForPolicy(lesson, this.getLearningPolicy(parentId ?? "", ageBandOverride))
        : lesson;
    return {
      ...adapted,
      items: adapted.items.map(sanitizeItem),
    };
  }

  canStartLesson(parentId: string, lessonId: string, nowMs: number = Date.now()): boolean {
    const profile = this.getOrCreate(parentId);
    if (!BILLING_AVAILABLE || profile.plan === "premium" || profile.completedLessonIds.includes(lessonId)) return true;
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
    bypassFreeLimit = false,
  ) {
    const lesson = this.findLesson(lessonId);
    if (!lesson) return { ok: false as const, error: "lesson_not_found" as const };
    if (!bypassFreeLimit && !this.canStartLesson(parentId, lessonId, nowMs)) {
      return { ok: false as const, error: "free_limit_reached" as const };
    }
    const item = lesson.items.find((i) => i.id === itemId);
    if (!item) return { ok: false as const, error: "item_not_found" as const };

    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    let firstStatus: ItemEvidence["first"] | undefined;
    let roundDrops: number | undefined;
    let correct = false;
    let correctAnswer = "";
    let correctOptionId: string | undefined;

    if (item.type === "picture_pick" || item.type === "listen_pick") {
      correct = answer === item.correctOptionId;
      const options =
        item.type === "listen_pick" && (phase === "review" || phase === "review_helped")
          ? (item.review?.options ?? item.options)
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
        } else if (prior?.neededHelp) {
          if (phase === "review" || phase === "review_helped") {
            // Only the first transfer response can demonstrate unassisted recall.
            if (!prior.reviewAttempted && correct && phase === "review") prior.recalled = true;
            prior.reviewAttempted = true;
          } else if (correct && prior.first === "missed") {
            prior.first = "assisted";
          }
        }
        firstStatus = attempt.get(itemId)?.first;
        roundDrops = independentCount(lesson.items, attempt);
        this.practiceAttempts.set(key, { expiresAt: nowMs + 60 * 60_000, items: attempt });
      }
    } else if (correct) {
      profile.dailyCorrect = snap.dailyCorrect + 1;
      profile.lastCorrectDay = snap.today;
      profile.mistakeWordIds = profile.mistakeWordIds.filter((id) => id !== item.wordId);
    } else if (!profile.mistakeWordIds.includes(item.wordId)) {
      profile.mistakeWordIds.push(item.wordId);
    }

    return {
      ok: true as const,
      correct,
      correctAnswer,
      correctOptionId,
      firstStatus,
      roundDrops,
      feedbackUz: correct ? "Barakalla! Toʻgʻri javob." : `Toʻgʻri javob: ${correctAnswer}`,
    };
  }

  private canRecoverStreak(profile: ParentProfile, nowMs: number) {
    return (
      profile.streakDays >= 2 &&
      (!profile.lastStreakRecoveryDay || profile.lastStreakRecoveryDay <= tashkentDayKey(nowMs - 7 * DAY_MS))
    );
  }

  private advanceStreak(profile: ParentProfile, today: string, nowMs: number) {
    const lastDay = profile.lastLessonDay;
    if (lastDay === today) return false;
    const continued = lastDay === tashkentDayKey(nowMs - DAY_MS);
    const recovered = lastDay === tashkentDayKey(nowMs - 2 * DAY_MS) && this.canRecoverStreak(profile, nowMs);
    const best = profile.bestStreakDays ?? profile.streakDays;
    profile.streakDays = continued || recovered ? profile.streakDays + 1 : 1;
    profile.bestStreakDays = Math.max(best, profile.streakDays);
    if (recovered) profile.lastStreakRecoveryDay = today;
    return recovered;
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
          profile: cloneProfile(profile, nowMs),
        };
      }
    }

    const snap = this.dailySnapshot(profile, nowMs);
    const alreadyCompleted = profile.completedLessonIds.includes(lessonId);

    if (!bypassFreeLimit && !this.canStartLesson(parentId, lessonId, nowMs)) {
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
      ? independentCount(assessedItems, evidence)
      : Math.max(0, Math.min(safeTotal, correctCount));
    const isBoss = lessonId.startsWith("boss:");
    const xpEarned = alreadyCompleted ? 10 : (isBoss ? 30 : 20) + safeCorrect * 10;

    const streakRecovered = this.advanceStreak(profile, snap.today, nowMs);
    profile.xp += xpEarned;
    profile.dailyXp = snap.dailyXp + xpEarned;
    profile.lastXpDay = snap.today;
    profile.dailyLessonsUsed = snap.usedToday + (alreadyCompleted ? 0 : 1);
    profile.lastLessonDay = snap.today;
    if (!alreadyCompleted) profile.completedLessonIds.push(lessonId);

    const remainingFreeLessons =
      !BILLING_AVAILABLE || profile.plan === "premium" ? null : Math.max(0, FREE_DAILY_LIMIT - profile.dailyLessonsUsed);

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
      const attemptedWords = new Set<string>();
      for (const item of assessedItems) {
        const result = evidence.get(item.id);
        if (!result) continue;
        if (result.first === "assisted") summary.assisted++;
        if (result.first === "missed") summary.missed++;
        if (result.recalled) summary.recalled++;
        if (item.type === "match_pair" || item.type === "memory_match") {
          // Pair IDs in older lessons are local to the exercise.
          for (const pair of item.pairs) {
            const word = this.bank.vocabulary.find((w) => w.topicId === lesson.topicId && w.en === pair.en);
            if (word) attemptedWords.add(word.id);
          }
          continue;
        }
        attemptedWords.add(item.wordId);
        if (result.first !== "missed" || result.recalled) words.add(item.wordId);
        if (result.neededHelp) reviewWords.add(item.wordId);
        else if (result.first === "independent") independentWords.add(item.wordId);
      }
      summary.reviewWordIds = [...reviewWords];
      profile.lastPractice = summary;
      recordPracticeDay(profile, nowMs, summary, attemptedWords);
      const currentLearning = this.learning.get(parentId);
      const nextStage = computeNextStage(
        progressionStatsFromDays(currentLearning?.progressionStage ?? 1, profile.weeklyDays),
      );
      this.learning.set(parentId, { ...currentLearning, progressionStage: nextStage });
      profile.mistakeWordIds = [
        ...new Set([...profile.mistakeWordIds.filter((id) => !independentWords.has(id)), ...reviewWords]),
      ];
      profile.dailyCorrect = snap.dailyCorrect + safeCorrect;
      profile.lastCorrectDay = snap.today;
      this.observedWords.set(parentId, words);
    } else {
      const topics = this.legacyTopics.get(parentId) ?? new Set<string>();
      topics.add(lesson.topicId);
      this.legacyTopics.set(parentId, topics);
    }

    const album = (profile.albumIds ??= []);
    const practiced = this.bank.vocabulary.filter((entry) => lesson.items.some((item) => item.wordId === entry.id));
    const cardWord = practiced.find((entry) => !album.includes(entry.id)) ?? practiced[0];
    const card = cardWord ? { id: cardWord.id, isNew: !album.includes(cardWord.id) } : undefined;
    if (card?.isNew) album.push(card.id);

    const accuracy = Math.round((safeCorrect / safeTotal) * 100);
    const stars = accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
    let dropsEarned = 0;
    if (evidence) {
      const scores = (profile.roundScores ??= {});
      const previous = scores[lessonId];
      dropsEarned = Math.max(0, safeCorrect - (previous?.drops ?? 0));
      scores[lessonId] = {
        stars: previous && previous.stars > stars ? previous.stars : stars,
        drops: Math.max(safeCorrect, previous?.drops ?? 0),
      };
    }
    const progressionStage = this.learning.get(parentId)?.progressionStage;
    const outcome: CompletedAttemptCache = {
      xpEarned,
      accuracy,
      stars,
      dropsEarned,
      streakRecovered,
      ...(progressionStage ? { progressionStage } : {}),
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
      profile: cloneProfile(profile, nowMs),
    };
  }

  recordMemoryRound(parentId: string, topicId: string, pairs: number) {
    const profile = this.getOrCreate(parentId);
    const previous = profile.bestMemoryPairs ?? {};
    const best = (Object.hasOwn(previous, topicId) ? previous[topicId] : 0) ?? 0;
    if (pairs <= best) return { best };
    profile.bestMemoryPairs = { ...previous, [topicId]: pairs };
    return { best: pairs };
  }

  trainingReceipt(parentId: string, submissionId: string) {
    return this.trainingReceipts.get(parentId)?.find((r) => r.submissionId === submissionId);
  }

  rememberTraining(parentId: string, receipt: TrainingReceipt) {
    const recent = this.trainingReceipts.get(parentId) ?? [];
    this.trainingReceipts.set(parentId, [...recent, receipt].slice(-32));
  }

  recordTrainingReviews(
    parentId: string,
    reviews: Array<{ wordId: string; rating: "again" | "hard" | "easy" }>,
    nowMs: number = Date.now(),
  ) {
    const profile = this.getOrCreate(parentId);
    const snap = this.dailySnapshot(profile, nowMs);
    // Self-ratings schedule practice and earn participation XP. Only checked
    // answers count toward correctness, learned vocabulary and fixing mistakes.
    let xpEarned = 0;
    for (const review of reviews) {
      if (review.rating === "again") {
        if (!profile.mistakeWordIds.includes(review.wordId)) profile.mistakeWordIds.push(review.wordId);
      } else {
        xpEarned += review.rating === "easy" ? 5 : 3;
      }
    }
    profile.xp += xpEarned;
    profile.dailyXp = snap.dailyXp + xpEarned;
    profile.lastXpDay = snap.today;
    return { xpEarned, profile: cloneProfile(profile, nowMs) };
  }

  updateSettings(parentId: string, input: { childName?: string; dailyGoalMin?: number; ageBand?: AgeBand }): ParentProfile {
    const profile = this.getOrCreate(parentId);
    if (input.childName) profile.childName = input.childName.trim();
    if (input.dailyGoalMin) profile.dailyGoalMin = input.dailyGoalMin;
    if (input.ageBand) {
      const current = this.learning.get(parentId);
      this.learning.set(parentId, { ...current, ageBand: input.ageBand });
    }
    return cloneProfile(profile);
  }
}
