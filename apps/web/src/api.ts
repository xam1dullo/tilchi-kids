import type { AppType } from "@tilchi-kids/api/rpc";
import type { AgeBand, ProgressionStage } from "@tilchi-kids/domain";
import { hc } from "hono/client";
import { course, coursePath, type Course } from "./course";
import type { Learner } from "./features/profile/profile";
import { serializeProgressMutation } from "./progress-queue";

export function requestId() {
  return (
    crypto.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
  );
}

const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8789" : "https://api.kids.tilchi.uz");

export type PracticePhase = "first" | "helped" | "reveal" | "retry" | "review" | "review_helped";

export type GameType =
  "learn_card" | "picture_pick" | "listen_pick" | "match_pair" | "word_build" | "sentence_build" | "memory_match";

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
  learner?: {
    nickname: string;
    age: string;
    interest: string;
    hobby: string;
    hero: "owl" | "fox" | "rabbit" | "bear";
    theme: "garden" | "ocean" | "berry";
  };
  learnerUpdatedAt?: number;
  completedStoryIds?: string[];
  weekly?: { week: number; ids: string[]; completed: boolean };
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

type ApiClient = ReturnType<typeof hc<AppType>>;

function requestHref(input: RequestInfo | URL) {
  if (typeof input === "string") return input;
  return input instanceof URL ? input.href : input.url;
}

// The typed RPC client. AppType is imported as a type only, so no server or
// database runtime code reaches the web bundle. Every request keeps the
// session cookie (`credentials: "include"`) and the Russian course marker.
function apiClient(selected: Course): ApiClient {
  return hc<AppType>(API_URL, {
    init: { credentials: "include" },
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(coursePath(requestHref(input), selected), { ...init, credentials: "include" }),
  });
}

async function readResponse<T>(pending: Promise<Response>): Promise<T> {
  const res = await pending;
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "request_failed" }));
    throw Object.assign(new Error(err.error || `HTTP ${res.status}`), { status: res.status });
  }
  return res.json() as Promise<T>;
}

async function request<T>(send: (client: ApiClient) => Promise<Response>, selected = course): Promise<T> {
  return readResponse<T>(send(apiClient(selected)));
}

let pendingSession: Promise<{ googleEnabled: boolean }> | undefined;
function session() {
  return (pendingSession ??= request<{ googleEnabled: boolean }>((client) => client.v1.auth.session.$post()).catch(
    (error) => {
      pendingSession = undefined;
      throw error;
    },
  ));
}

async function req<T>(send: (client: ApiClient) => Promise<Response>, mutation = false): Promise<T> {
  const selected = course;
  const currentSession = session();
  await currentSession;
  try {
    return await request<T>(send, selected);
  } catch (error) {
    if ((error as { status?: number }).status !== 401) throw error;
    if (pendingSession === currentSession) pendingSession = undefined;
    if (mutation) throw error;
    await session();
    return request<T>(send, selected);
  }
}

export const kidsApi = {
  getPath: async () => {
    const result = await req<Omit<PathResponse, "googleEnabled">>((client) => client.v1.path.$get());
    if ((result.course ?? "en") !== course) throw new Error("course_unavailable");
    return { ...result, googleEnabled: (await session()).googleEnabled };
  },
  get googleLogin() {
    return `${API_URL}${coursePath("/v1/auth/google/start")}`;
  },
  logout: () => request<{ ok: boolean }>((client) => client.v1.auth.logout.$post()),
  deleteAccount: () => req<{ ok: boolean }>((client) => client.v1.account.delete.$post(), true),
  getVocabulary: () => req<{ words: VocabEntry[] }>((client) => client.v1.vocabulary.$get()),
  getLesson: (id: string, ageBand?: AgeBand) =>
    req<{ lesson: LessonDetail }>((client) =>
      client.v1.lessons[":id"].$get({ param: { id }, ...(ageBand ? { query: { ageBand } } : {}) }),
    ),
  getBossLesson: (topicId: string, ageBand?: AgeBand) =>
    req<{ lesson: LessonDetail }>((client) =>
      client.v1.topics[":topicId"].boss.$get({ param: { topicId }, ...(ageBand ? { query: { ageBand } } : {}) }),
    ),
  saveMemoryRound: (topicId: string, pairs: number) =>
    serializeProgressMutation(() =>
      req<{ best: number }>(
        (client) => client.v1["mini-games"].memory.$post({ json: { topicId, pairs } }),
        true,
      ),
    ),
  getTrainingCards: (topicId?: string, limit = 12, reviewOnly = false) => {
    const query: Record<string, string> = {};
    if (topicId && topicId !== "all") query.topicId = topicId;
    if (reviewOnly) query.reviewOnly = "true";
    query.limit = String(limit);
    return req<{ cards: TrainingCard[]; dueCount: number }>((client) => client.v1.training.cards.$get({ query }));
  },
  submitTrainingReview: (
    reviews: Array<{ wordId: string; rating: ReviewRating }>,
    submissionId: string = requestId(),
  ) => {
    // Fixed before queueing and retrying, so a progress_busy retry resends the
    // same submissionId and the server treats it as the same submission.
    const submission = submissionId;
    return serializeProgressMutation(() =>
      req<{
        ok: true;
        xpEarned: number;
        profile: ParentProfile;
        results: Array<{ wordId: string; level: MasteryLevel; nextReviewAt: number }>;
      }>((client) => client.v1.training.review.$post({ json: { reviews, submissionId: submission } }), true),
    );
  },
  checkItem: (lessonId: string, itemId: string, answer: string, attemptId: string, phase: PracticePhase) =>
    serializeProgressMutation(() =>
      req<{
        ok: true;
        correct: boolean;
        correctAnswer: string;
        correctOptionId?: string;
        firstStatus?: "independent" | "assisted" | "missed";
        roundDrops?: number;
        feedbackUz: string;
      }>(
        (client) =>
          client.v1.lessons[":id"].check.$post({
            param: { id: lessonId },
            json: { itemId, answer, attemptId, phase },
          }),
        true,
      ),
    ),
  completeLesson: (id: string, attemptId: string) =>
    serializeProgressMutation(() =>
      req<{
        ok: true;
        xpEarned: number;
        accuracy: number;
        stars?: 1 | 2 | 3;
        dropsEarned?: number;
        streakRecovered?: boolean;
        progressionStage?: ProgressionStage;
        profile: ParentProfile;
        remainingFreeLessons: number | null;
        card?: { id: string; isNew: boolean };
      }>((client) => client.v1.lessons[":id"].complete.$post({ param: { id }, json: { attemptId } }), true),
    ),
  saveLearner: (payload: Learner) =>
    serializeProgressMutation(() =>
      req<{ learner: Learner; updatedAt: number }>(
        (client) =>
          client.v1.learner.$patch({
            json: payload as Parameters<typeof client.v1.learner.$patch>[0]["json"],
          }),
        true,
      ),
    ),
  completeStory: (storyId: string) =>
    serializeProgressMutation(() =>
      req<{ completedStoryIds: string[] }>(
        (client) =>
          client.v1.stories.complete.$post({
            json: {
              storyId: storyId as
                | "story-red-apple"
                | "story-hello-friend"
                | "story-counting-stars"
                | "story-my-garden"
                | "story-little-cat"
                | "story-blue-sea",
            },
          }),
        true,
      ),
    ),
  saveWeeklyTargets: (week: number, ids: string[]) =>
    serializeProgressMutation(() =>
      req<{ weekly: { week: number; ids: string[]; completed: boolean } }>(
        (client) => client.v1.weekly.targets.$post({ json: { week, ids } }),
        true,
      ),
    ),
  completeWeekly: (week: number) =>
    serializeProgressMutation(() =>
      req<{ weekly: { week: number; ids: string[]; completed: boolean } }>(
        (client) => client.v1.weekly.complete.$post({ json: { week } }),
        true,
      ),
    ),
  updateSettings: (payload: { childName?: string; dailyGoalMin?: number; ageBand?: AgeBand }) =>
    serializeProgressMutation(() =>
      req<{ profile: ParentProfile }>((client) => client.v1.parent.settings.$patch({ json: payload }), true),
    ),
};
