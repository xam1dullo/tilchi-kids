import { and, eq } from "drizzle-orm";
import type { CurriculumBank, VocabWord } from "../data/curriculum-types";
import type { KidsDrizzleDb } from "./curriculum-repo";
import { childWordMastery, type MasteryLevel } from "./schema";

export type ReviewRating = "again" | "hard" | "easy";

const REVIEW_INTERVAL_HOURS: Record<MasteryLevel, number> = {
  new: 0,
  learning: 4,
  familiar: 24,
  mastered: 168,
};

const LEVELS: MasteryLevel[] = ["new", "learning", "familiar", "mastered"];

export function getNextMastery(current: MasteryLevel, rating: ReviewRating): MasteryLevel {
  const idx = LEVELS.indexOf(current);
  if (rating === "again") {
    return LEVELS[Math.max(1, idx - 1)];
  }
  if (rating === "hard") {
    return current === "new" ? "learning" : current;
  }
  return LEVELS[Math.min(LEVELS.length - 1, idx + 1)];
}

export function getNextReviewAt(
  mastery: MasteryLevel,
  rating: ReviewRating,
  nowMs: number = Date.now(),
): number {
  let hours = REVIEW_INTERVAL_HOURS[mastery];
  if (rating === "easy") hours *= 1.5;
  if (rating === "again") hours = 0.5;
  return nowMs + Math.round(hours * 60 * 60 * 1000);
}

export type TrainingCard = {
  word: VocabWord;
  level: MasteryLevel;
  reviewCount: number;
  correctCount: number;
  lapses: number;
  due: boolean;
};

export async function getTrainingCards(
  db: KidsDrizzleDb,
  ownerId: string,
  bank: CurriculumBank,
  mistakeWordIds: string[],
  options: { topicId?: string; limit?: number; nowMs?: number } = {},
): Promise<{ cards: TrainingCard[]; dueCount: number }> {
  const nowMs = options.nowMs ?? Date.now();
  const limit = Math.max(1, Math.min(24, options.limit ?? 12));
  const pool = options.topicId
    ? bank.vocabulary.filter((w) => w.topicId === options.topicId)
    : bank.vocabulary;

  const rows = await db
    .select()
    .from(childWordMastery)
    .where(eq(childWordMastery.ownerId, ownerId));

  const masteryByWord = new Map(rows.map((r) => [r.wordId, r]));
  const mistakeSet = new Set(mistakeWordIds);

  const buckets: {
    mistakes: TrainingCard[];
    dueLearning: TrainingCard[];
    fresh: TrainingCard[];
    dueMastered: TrainingCard[];
    upcoming: TrainingCard[];
  } = {
    mistakes: [],
    dueLearning: [],
    fresh: [],
    dueMastered: [],
    upcoming: [],
  };

  for (const word of pool) {
    const rec = masteryByWord.get(word.id);
    const level: MasteryLevel = rec?.level ?? "new";
    const due = !rec || rec.nextReviewAt <= nowMs;
    const card: TrainingCard = {
      word,
      level,
      reviewCount: rec?.reviewCount ?? 0,
      correctCount: rec?.correctCount ?? 0,
      lapses: rec?.lapses ?? 0,
      due,
    };

    if (mistakeSet.has(word.id) || (rec && rec.lapses > 0 && due)) {
      buckets.mistakes.push(card);
    } else if (rec && level !== "mastered" && due) {
      buckets.dueLearning.push(card);
    } else if (!rec) {
      buckets.fresh.push(card);
    } else if (level === "mastered" && due) {
      buckets.dueMastered.push(card);
    } else {
      buckets.upcoming.push(card);
    }
  }

  buckets.dueLearning.sort((a, b) => {
    const ra = masteryByWord.get(a.word.id)?.nextReviewAt ?? 0;
    const rb = masteryByWord.get(b.word.id)?.nextReviewAt ?? 0;
    return ra - rb;
  });

  const dueCount =
    buckets.mistakes.length +
    buckets.dueLearning.length +
    buckets.dueMastered.length;

  const ordered = [
    ...buckets.mistakes,
    ...buckets.dueLearning,
    ...buckets.fresh,
    ...buckets.dueMastered,
    ...buckets.upcoming,
  ];

  return { cards: ordered.slice(0, limit), dueCount };
}

export async function recordReviews(
  db: KidsDrizzleDb,
  ownerId: string,
  reviews: Array<{ wordId: string; rating: ReviewRating }>,
  nowMs: number = Date.now(),
) {
  const results: Array<{
    wordId: string;
    level: MasteryLevel;
    nextReviewAt: number;
    reviewCount: number;
    lapses: number;
  }> = [];

  for (const review of reviews) {
    const existingRows = await db
      .select()
      .from(childWordMastery)
      .where(
        and(
          eq(childWordMastery.ownerId, ownerId),
          eq(childWordMastery.wordId, review.wordId),
        ),
      )
      .limit(1);

    const existing = existingRows[0];
    const currentLevel: MasteryLevel = existing?.level ?? "new";
    const nextLevel = getNextMastery(currentLevel, review.rating);
    const nextReviewAt = getNextReviewAt(nextLevel, review.rating, nowMs);
    const isCorrect = review.rating !== "again";
    const reviewCount = (existing?.reviewCount ?? 0) + 1;
    const correctCount = (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0);
    const lapses = (existing?.lapses ?? 0) + (isCorrect ? 0 : 1);

    await db
      .insert(childWordMastery)
      .values({
        ownerId,
        wordId: review.wordId,
        level: nextLevel,
        nextReviewAt,
        reviewCount,
        correctCount,
        lapses,
        updatedAt: nowMs,
      })
      .onConflictDoUpdate({
        target: [childWordMastery.ownerId, childWordMastery.wordId],
        set: {
          level: nextLevel,
          nextReviewAt,
          reviewCount,
          correctCount,
          lapses,
          updatedAt: nowMs,
        },
      });

    results.push({
      wordId: review.wordId,
      level: nextLevel,
      nextReviewAt,
      reviewCount,
      lapses,
    });
  }

  return results;
}
