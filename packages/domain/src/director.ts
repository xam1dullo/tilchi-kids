// Pure adaptive lesson director and Week 1-3 retention planner.
// No React, DOM, storage, or D1.

import type { ChoiceOption, GameItem, Lesson } from "./curriculum-types";
import {
  computeNextStage,
  normalizeStage,
  progressionStatsFromDays,
  type LearningPolicy,
  type ProgressionStage,
} from "./policy";

export type StageDayCounts = {
  lessons?: unknown;
  independent?: unknown;
  assisted?: unknown;
  missed?: unknown;
};

export type StageDirection = "advance" | "steady" | "support";

export type StageProgress = {
  currentStage: ProgressionStage;
  nextStage: ProgressionStage;
  activePlayDays: number;
  daysRequired: number | null;
  daysRemaining: number;
  recentAccuracy?: number;
  changed: boolean;
  direction: StageDirection;
};

export type WakeUpWord = {
  id: string;
  en: string;
  uz: string;
  visual: string;
  learned?: boolean;
};

export type WakeUpReason = "returning_day" | "srs_due" | "none";

export type WakeUpRoundInput<T extends WakeUpWord> = {
  lastLessonDay?: string | null;
  reviewWordIds?: readonly string[];
  mistakeWordIds?: readonly string[];
  dueWordIds?: readonly string[];
  vocab: readonly T[];
  policy: LearningPolicy;
  nowMs: number;
};

export type WakeUpRound<T extends WakeUpWord> = {
  reason: WakeUpReason;
  words: T[];
  targetCount: number;
  optionCount: number;
};

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAYS_REQUIRED: Record<ProgressionStage, number | null> = {
  1: 3,
  2: 6,
  3: null,
};

function tashkentDay(nowMs: number): string {
  return new Date(nowMs + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Deterministically trims choice options to `maxOptions` (at least 2) while
 * always preserving the correct option and original relative order.
 */
export function adaptChoiceOptions<T extends { id: string }>(
  options: readonly T[],
  correctId: string,
  maxOptions: number,
): T[] {
  const cap = Math.max(2, Math.floor(maxOptions));
  if (options.length <= cap) return [...options];

  const correct = options.find((opt) => opt.id === correctId);
  if (!correct) return options.slice(0, cap);

  const keptIds = new Set<string>([correct.id]);
  for (const option of options) {
    if (keptIds.size >= cap) break;
    if (option.id !== correct.id) keptIds.add(option.id);
  }
  return options.filter((opt) => keptIds.has(opt.id));
}

function adaptItemOptions(options: readonly ChoiceOption[], correctOptionId: string, maxOptions: number): ChoiceOption[] {
  return adaptChoiceOptions(options, correctOptionId, maxOptions);
}

/**
 * Adapts a lesson's interactive items to the learner's active LearningPolicy.
 * Keeps every assessed item ID intact so server completion invariants hold.
 */
export function adaptLessonForPolicy(lesson: Lesson, policy: LearningPolicy): Lesson {
  const items: GameItem[] = lesson.items.map((item) => {
    if (item.type === "picture_pick") {
      return {
        ...item,
        options: adaptItemOptions(item.options, item.correctOptionId, policy.maxOptions),
      };
    }
    if (item.type === "listen_pick") {
      return {
        ...item,
        options: adaptItemOptions(item.options, item.correctOptionId, policy.maxOptions),
        ...(item.review
          ? {
              review: {
                ...item.review,
                options: adaptItemOptions(item.review.options, item.correctOptionId, policy.maxOptions),
              },
            }
          : {}),
      };
    }
    return item;
  });

  return {
    ...lesson,
    items,
  };
}

/**
 * Evaluates Week 1 -> 2 -> 3 progression status from active play days and accuracy.
 */
export function evaluateStageProgress(
  stage: unknown,
  days: readonly StageDayCounts[] | undefined,
): StageProgress {
  const currentStage = normalizeStage(stage);
  const stats = progressionStatsFromDays(currentStage, days);
  const nextStage = computeNextStage(stats);
  const activePlayDays = typeof stats.activePlayDays === "number" ? stats.activePlayDays : 0;
  const recentAccuracy = typeof stats.recentAccuracy === "number" ? stats.recentAccuracy : undefined;
  const daysRequired = DAYS_REQUIRED[nextStage];
  const daysRemaining = daysRequired === null ? 0 : Math.max(0, daysRequired - activePlayDays);
  const direction: StageDirection =
    nextStage > currentStage ? "advance" : nextStage < currentStage ? "support" : "steady";

  return {
    currentStage,
    nextStage,
    activePlayDays,
    daysRequired,
    daysRemaining,
    recentAccuracy,
    changed: nextStage !== currentStage,
    direction,
  };
}

/**
 * Plans the Week 1-3 retention wake-up / SRS rescue round for returning kids or
 * kids with due SRS / mistake words waiting.
 *
 * Returns 2-3 distinct words (2 stalls for maxOptions=2, 3 stalls for maxOptions>=3)
 * with the top 2 priority familiar/due words placed first.
 */
export function buildWakeUpRound<T extends WakeUpWord>(input: WakeUpRoundInput<T>): WakeUpRound<T> {
  const optionCount = Math.max(2, Math.min(3, Math.floor(input.policy.maxOptions)));
  const today = tashkentDay(input.nowMs);
  const isReturningDay = Boolean(input.lastLessonDay && input.lastLessonDay < today);

  const priorityOrder = new Set<string>([
    ...(input.mistakeWordIds ?? []),
    ...(input.dueWordIds ?? []),
    ...(input.reviewWordIds ?? []),
  ]);

  const hasUrgentWords = priorityOrder.size > 0;
  const reason: WakeUpReason = isReturningDay ? "returning_day" : hasUrgentWords ? "srs_due" : "none";
  if (reason === "none") {
    return { reason: "none", words: [], targetCount: 0, optionCount };
  }

  const familiar = input.vocab.filter((word) => word.learned || priorityOrder.has(word.id));
  const prioritized = familiar.filter((word) => priorityOrder.has(word.id));

  // For same-day SRS rescue, require at least one urgent word from the vocabulary.
  if (reason === "srs_due" && prioritized.length === 0) {
    return { reason: "none", words: [], targetCount: 0, optionCount };
  }

  const pool: T[] = [];
  for (const word of [...prioritized, ...familiar, ...input.vocab]) {
    if (pool.some((entry) => entry.id === word.id || entry.visual === word.visual || entry.en === word.en || entry.uz === word.uz)) {
      continue;
    }
    pool.push(word);
    if (pool.length === optionCount) break;
  }

  const targetCount = Math.min(2, pool.length);
  const targetsAreFamiliar =
    pool.length === optionCount &&
    targetCount === 2 &&
    pool.slice(0, targetCount).every((word) => familiar.includes(word));

  if (!targetsAreFamiliar) {
    return { reason: "none", words: [], targetCount: 0, optionCount };
  }

  return {
    reason,
    words: pool,
    targetCount,
    optionCount,
  };
}
