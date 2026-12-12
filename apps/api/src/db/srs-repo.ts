import { and, eq, inArray } from "drizzle-orm";
import type { CurriculumBank, VocabWord } from "../data/curriculum-types";
import { ProgressConflict, readProgress, type KidsDatabase } from "./progress";
import { createDrizzle, type KidsDrizzleDb } from "./curriculum-repo";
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
  // A confidence rating alone cannot demonstrate mastery.
  return current === "new" ? "learning" : current;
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
  options: { reviewOnly?: boolean; learned?: Set<string>; topicId?: string; limit?: number; nowMs?: number } = {},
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

  const learned: TrainingCard[] = [];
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
    const due = mistakeSet.has(word.id) || (!!rec && rec.nextReviewAt <= nowMs);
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
    } else if (!rec && options.learned?.has(word.id)) {
      learned.push(card);
    } else if (!rec) {
      buckets.fresh.push(card);
    } else if (level === "mastered" && due) {
      buckets.dueMastered.push(card);
    } else {
      buckets.upcoming.push(card);
    }
  }

  // Do not let a short deck show the same first five flagged words forever.
  buckets.mistakes.sort((a, b) => a.reviewCount - b.reviewCount ||
    (masteryByWord.get(a.word.id)?.nextReviewAt ?? 0) - (masteryByWord.get(b.word.id)?.nextReviewAt ?? 0));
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
    ...buckets.dueMastered,
    ...learned,
    ...(options.reviewOnly ? [] : buckets.fresh),
    ...buckets.upcoming.filter(card => !options.reviewOnly || options.learned?.has(card.word.id)
      || card.level === "familiar" || card.level === "mastered"),
  ];

  return { cards: ordered.slice(0, limit), dueCount };
}

type Review = { wordId: string; rating: ReviewRating };
type ReviewResult = {
  wordId: string;
  level: MasteryLevel;
  nextReviewAt: number;
  reviewCount: number;
  lapses: number;
};
export type TrainingReceipt = {
  submissionId: string;
  reviews: Review[];
  results: ReviewResult[];
  xpEarned: number;
};

export async function recordReviews(
  db: KidsDatabase,
  ownerId: string,
  bank: CurriculumBank,
  reviews: Review[],
  submissionId?: string,
  nowMs: number = Date.now(),
) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { row, store } = await readProgress(db, ownerId, bank);
    const cached = submissionId && store.trainingReceipt(ownerId, submissionId);
    if (cached) {
      if (JSON.stringify(cached.reviews) !== JSON.stringify(reviews)) {
        return { ok: false as const, error: "submission_conflict" };
      }
      return { ok: true as const, xpEarned: cached.xpEarned, results: cached.results,
        profile: store.getPath(ownerId, nowMs).profile };
    }

    const rows = await createDrizzle(db).select().from(childWordMastery).where(and(
      eq(childWordMastery.ownerId, ownerId),
      inArray(childWordMastery.wordId, reviews.map(r => r.wordId)),
    ));
    const byWord = new Map<string, ReviewResult>(rows.map(r => [r.wordId, r]));
    const results = reviews.map(({ wordId, rating }) => {
      const previous = byWord.get(wordId);
      const level = getNextMastery(previous?.level ?? "new", rating);
      const result = {
        wordId, level,
        nextReviewAt: getNextReviewAt(level, rating, nowMs),
        reviewCount: (previous?.reviewCount ?? 0) + 1,
        lapses: (previous?.lapses ?? 0) + Number(rating === "again"),
      };
      byWord.set(wordId, result);
      return result;
    });
    const { xpEarned } = store.recordTrainingReviews(ownerId, reviews, nowMs);
    if (submissionId) store.rememberTraining(ownerId, { submissionId, reviews, results, xpEarned });
    const snapshot = JSON.stringify(store.snapshot(ownerId, nowMs));

    // D1 executes a batch atomically. Both statements check the same old
    // revision, so a racing retry either commits both changes or neither.
    const schedule = db.prepare(`
      INSERT INTO child_word_mastery
        (owner_id, word_id, level, next_review_at, review_count, lapses, updated_at)
      SELECT ?, json_extract(value, '$.wordId'), json_extract(value, '$.level'),
        json_extract(value, '$.nextReviewAt'), json_extract(value, '$.reviewCount'),
        json_extract(value, '$.lapses'), ?
      FROM json_each(?)
      WHERE (SELECT revision FROM kids_progress WHERE owner_id = ?) IS ?
      ON CONFLICT(owner_id, word_id) DO UPDATE SET
        level = excluded.level, next_review_at = excluded.next_review_at,
        review_count = excluded.review_count, lapses = excluded.lapses,
        updated_at = excluded.updated_at
    `).bind(ownerId, nowMs, JSON.stringify(results), ownerId, row?.revision ?? null);
    const progress = row
      ? db.prepare("UPDATE kids_progress SET revision = revision + 1, snapshot = ? WHERE owner_id = ? AND revision = ? RETURNING revision")
          .bind(snapshot, ownerId, row.revision)
      : db.prepare("INSERT INTO kids_progress(owner_id, snapshot) VALUES (?, ?) ON CONFLICT(owner_id) DO NOTHING RETURNING revision")
          .bind(ownerId, snapshot);
    const [, saved] = await db.batch([schedule, progress]);
    if (saved.results.length) {
      return { ok: true as const, xpEarned, results, profile: store.getPath(ownerId, nowMs).profile };
    }
  }
  throw new ProgressConflict();
}
