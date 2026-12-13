import type { AgeBand, ProgressionStage } from "../../api/src/learning/policy";
import { course, coursePath } from "./course";

export function requestId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, "0")).join("");
}

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:8789" : "https://api.kids.tilchi.uz");

export type PracticePhase = "first" | "helped" | "reveal" | "retry" | "review" | "review_helped";

export type GameType =
  | "learn_card"
  | "picture_pick"
  | "listen_pick"
  | "match_pair"
  | "word_build"
  | "sentence_build"
  | "memory_match";

export type ReviewRating = "again" | "hard" | "easy";
export type MasteryLevel = "new" | "learning" | "familiar" | "mastered";

export type ParentProfile = {
  id: string;
  parentName: string;
  childName: string;
  dailyGoalMin: number;
  plan: "free" | "premium";
  xp: number;
  dailyXp: number;
  dailyCorrect: number;
  streakDays: number;
  roundScores?: Record<string, { stars: 1 | 2 | 3; drops: number }>;
  bestMemoryPairs?: Record<string, number>;
  dailyLessonsUsed: number;
  lastLessonDay?: string;
  completedLessonIds: string[];
  mistakeWordIds: string[];
  albumIds: string[];
  weeklyDays?: Array<{
    day: string;
    lessons: number;
    independent: number;
    assisted: number;
    missed: number;
    recalled: number;
    wordIds: string[];
  }>;
  lastPractice?: {
    lessonId: string;
    lessonTitleUz: string;
    independent: number;
    assisted: number;
    missed: number;
    recalled: number;
    reviewWordIds: string[];
  };
};

export type DailyQuest = {
  id: string;
  titleUz: string;
  current: number;
  target: number;
  done: boolean;
};

export type Achievement = {
  id: string;
  titleUz: string;
  unlocked: boolean;
};

export type PathTopic = {
  id: string;
  order: number;
  titleUz: string;
  titleEn: string;
  descriptionUz: string;
  artUrl: string;
  bossCompleted?: boolean;
  lessons: {
    id: string;
    order: number;
    titleUz: string;
    gameType: GameType;
    itemCount: number;
    completed: boolean;
  }[];
};

export type PathResponse = {
  course: "en" | "ru";
  signedIn: boolean;
  googleEnabled: boolean;
  ageBand?: AgeBand;
  progressionStage?: ProgressionStage;
  profile: ParentProfile;
  streakCanRecover?: boolean;
  freeDailyLimit: number;
  remainingFreeLessons: number | null;
  quests: DailyQuest[];
  achievements: Achievement[];
  topics: PathTopic[];
};

export type VocabEntry = {
  id: string;
  en: string;
  uz: string;
  phoneticUz: string;
  exampleEn: string;
  exampleUz: string;
  visual: string;
  topicId: string;
  difficulty?: 1 | 2 | 3;
  tags?: string[];
  imageUrl?: string | null;
  audioEnUrl?: string | null;
  sentenceAudioEnUrl?: string | null;
  learned: boolean;
  needsReview: boolean;
};

export type TrainingCard = {
  word: VocabEntry;
  level: MasteryLevel;
  reviewCount: number;
  correctCount: number;
  lapses: number;
  due: boolean;
};

export type ChoiceOption = {
  id: string;
  label: string;
  visual: string;
  speakText: string;
};

export type MatchPair = {
  id: string;
  en: string;
  uz: string;
  visual: string;
};

export type GameItem =
  | {
      id: string;
      wordId: string;
      type: "learn_card";
      promptUz: string;
      wordEn: string;
      wordUz: string;
      phoneticUz: string;
      exampleEn: string;
      exampleUz: string;
      visual: string;
    }
  | {
      id: string;
      wordId: string;
      type: "picture_pick";
      promptUz: string;
      targetEn: string;
      options: ChoiceOption[];
    }
  | {
      id: string;
      wordId: string;
      type: "listen_pick";
      promptUz: string;
      speakText: string;
      hintUz?: string;
      options: ChoiceOption[];
      review?: { speakText: string; options: ChoiceOption[] };
    }
  | {
      id: string;
      wordId: string;
      type: "match_pair";
      promptUz: string;
      pairs: MatchPair[];
    }
  | {
      id: string;
      wordId: string;
      type: "word_build";
      promptUz: string;
      hintUz: string;
      visual: string;
      letters: string[];
    }
  | {
      id: string;
      wordId: string;
      type: "sentence_build";
      promptUz: string;
      hintUz: string;
      visual: string;
      words: string[];
    }
  | {
      id: string;
      wordId: string;
      type: "memory_match";
      promptUz: string;
      pairs: MatchPair[];
    };

export type LessonDetail = {
  id: string;
  topicId: string;
  titleUz: string;
  gameType: GameType;
  items: GameItem[];
};

async function request<T>(path: string, init?: RequestInit, selected = course): Promise<T> {
  const res = await fetch(`${API_URL}${coursePath(path, selected)}`, {
    ...init,
    credentials: "include",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "request_failed" }));
    throw Object.assign(new Error(err.error || `HTTP ${res.status}`), { status: res.status });
  }
  return res.json() as Promise<T>;
}

let pendingSession: Promise<{ googleEnabled: boolean }> | undefined;
function session() {
  return pendingSession ??= request<{ googleEnabled: boolean }>("/v1/auth/session", { method: "POST" })
    .catch((error) => {
      pendingSession = undefined;
      throw error;
    });
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const selected = course;
  const currentSession = session();
  await currentSession;
  try {
    return await request<T>(path, init, selected);
  } catch (error) {
    if ((error as { status?: number }).status !== 401) throw error;
    if (pendingSession === currentSession) pendingSession = undefined;
    if (init?.method) throw error;
    await session();
    return request<T>(path, init, selected);
  }
}

export const kidsApi = {
  getPath: async () => {
    const result = await req<Omit<PathResponse, "googleEnabled">>("/v1/path");
    if ((result.course ?? "en") !== course) throw new Error("course_unavailable");
    return { ...result, googleEnabled: (await session()).googleEnabled };
  },
  get googleLogin() { return `${API_URL}${coursePath("/v1/auth/google/start")}`; },
  logout: () => request<{ ok: boolean }>("/v1/auth/logout", { method: "POST" }),
  deleteAccount: () => req<{ ok: boolean }>("/v1/account/delete", { method: "POST" }),
  getVocabulary: () => req<{ words: VocabEntry[] }>("/v1/vocabulary"),
  getLesson: (id: string) =>
    req<{ lesson: LessonDetail }>(`/v1/lessons/${encodeURIComponent(id)}`),
  getBossLesson: (topicId: string) =>
    req<{ lesson: LessonDetail }>(`/v1/topics/${encodeURIComponent(topicId)}/boss`),
  saveMemoryRound: (topicId: string, pairs: number) =>
    req<{ best: number }>("/v1/mini-games/memory", {
      method: "POST",
      body: JSON.stringify({ topicId, pairs }),
    }),
  getTrainingCards: (topicId?: string, limit = 12, reviewOnly = false) => {
    const params = new URLSearchParams();
    if (topicId && topicId !== "all") params.set("topicId", topicId);
    if (reviewOnly) params.set("reviewOnly", "true");
    params.set("limit", String(limit));
    return req<{ cards: TrainingCard[]; dueCount: number }>(`/v1/training/cards?${params.toString()}`);
  },
  submitTrainingReview: (reviews: Array<{ wordId: string; rating: ReviewRating }>, submissionId: string = requestId()) =>
    req<{
      ok: true;
      xpEarned: number;
      profile: ParentProfile;
      results: Array<{ wordId: string; level: MasteryLevel; nextReviewAt: number }>;
    }>("/v1/training/review", {
      method: "POST",
      body: JSON.stringify({ reviews, submissionId }),
    }),
  checkItem: (
    lessonId: string,
    itemId: string,
    answer: string,
    attemptId: string,
    phase: PracticePhase,
  ) =>
    req<{
      ok: true;
      correct: boolean;
      correctAnswer: string;
      correctOptionId?: string;
      firstStatus?: "independent" | "assisted" | "missed";
      roundDrops?: number;
      feedbackUz: string;
    }>(`/v1/lessons/${encodeURIComponent(lessonId)}/check`, {
      method: "POST",
      body: JSON.stringify({ itemId, answer, attemptId, phase }),
    }),
  completeLesson: (id: string, attemptId: string) =>
    req<{
      ok: true;
      xpEarned: number;
      accuracy: number;
      stars?: 1 | 2 | 3;
      dropsEarned?: number;
      streakRecovered?: boolean;
      profile: ParentProfile;
      remainingFreeLessons: number | null;
      card?: { id: string; isNew: boolean };
    }>(`/v1/lessons/${encodeURIComponent(id)}/complete`, {
      method: "POST",
      body: JSON.stringify({ attemptId }),
    }),
  updateSettings: (payload: { childName?: string; dailyGoalMin?: number }) =>
    req<{ profile: ParentProfile }>("/v1/parent/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
