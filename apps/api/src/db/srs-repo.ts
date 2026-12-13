import { and, eq, inArray, sql } from "drizzle-orm";
import type { CurriculumBank, VocabWord } from "@tilchi-kids/domain";
import { ProgressConflict, asDrizzle, readProgress, type KidsDatabase } from "./progress";
import { createDrizzle, type KidsDrizzleDb } from "./curriculum-repo";
import { childWordMastery, kidsProgress, type MasteryLevel } from "./schema";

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
    return LEVELS[Math.max(1, idx - 1)] ?? "learning";
  }
  // A confidence rating alone cannot demonstrate mastery.
  return current === "new" ? "learning" : current;
}

export function getNextReviewAt(mastery: MasteryLevel, rating: ReviewRating, nowMs: number = Date.now()): number {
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
  const pool = options.topicId ? bank.vocabulary.filter((w) => w.topicId === options.topicId) : bank.vocabulary;

  const rows = await db.select().from(childWordMastery).where(eq(childWordMastery.ownerId, ownerId));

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
  buckets.mistakes.sort(
    (a, b) =>
      a.reviewCount - b.reviewCount ||
      (masteryByWord.get(a.word.id)?.nextReviewAt ?? 0) - (masteryByWord.get(b.word.id)?.nextReviewAt ?? 0),
  );
  buckets.dueLearning.sort((a, b) => {
    const ra = masteryByWord.get(a.word.id)?.nextReviewAt ?? 0;
    const rb = masteryByWord.get(b.word.id)?.nextReviewAt ?? 0;
    return ra - rb;
  });

  const dueCount = buckets.mistakes.length + buckets.dueLearning.length + buckets.dueMastered.length;

  const ordered = [
    ...buckets.mistakes,
    ...buckets.dueLearning,
    ...buckets.dueMastered,
    ...learned,
    ...(options.reviewOnly ? [] : buckets.fresh),
    ...buckets.upcoming.filter(
      (card) =>
        !options.reviewOnly ||
        options.learned?.has(card.word.id) ||
        card.level === "familiar" ||
        card.level === "mastered",
    ),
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
      return {
        ok: true as const,
        xpEarned: cached.xpEarned,
        results: cached.results,
        profile: store.getPath(ownerId, nowMs).profile,
      };
    }

    const rows = await asDrizzle(db)
      .select()
      .from(childWordMastery)
      .where(
        and(
          eq(childWordMastery.ownerId, ownerId),
          inArray(
            childWordMastery.wordId,
            reviews.map((r) => r.wordId),
          ),
        ),
      );
    const byWord = new Map<string, ReviewResult>(rows.map((r) => [r.wordId, r]));
    const results = reviews.map(({ wordId, rating }) => {
      const previous = byWord.get(wordId);
      const level = getNextMastery(previous?.level ?? "new", rating);
      const result = {
        wordId,
        level,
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
    const orm = asDrizzle(db);
    const expectedRevision = row?.revision ?? null;
    const schedule = orm
      .insert(childWordMastery)
      .select((qb) =>
        qb
          .select({
            ownerId: sql<string>`${ownerId}`.as("owner_id"),
            wordId: sql<string>`json_extract(value, '$.wordId')`.as("word_id"),
            level: sql<MasteryLevel>`json_extract(value, '$.level')`.as("level"),
            nextReviewAt: sql<number>`json_extract(value, '$.nextReviewAt')`.as("next_review_at"),
            reviewCount: sql<number>`json_extract(value, '$.reviewCount')`.as("review_count"),
            lapses: sql<number>`json_extract(value, '$.lapses')`.as("lapses"),
            updatedAt: sql<number>`${nowMs}`.as("updated_at"),
          })
          .from(sql`json_each(${JSON.stringify(results)})`)
          .where(sql`(SELECT revision FROM kids_progress WHERE owner_id = ${ownerId}) IS ${expectedRevision}`),
      )
      .onConflictDoUpdate({
        target: [childWordMastery.ownerId, childWordMastery.wordId],
        set: {
          level: sql`excluded.level`,
          nextReviewAt: sql`excluded.next_review_at`,
          reviewCount: sql`excluded.review_count`,
          lapses: sql`excluded.lapses`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
    const progress = row
      ? orm
          .update(kidsProgress)
          .set({ revision: sql`${kidsProgress.revision} + 1`, snapshot })
          .where(and(eq(kidsProgress.ownerId, ownerId), eq(kidsProgress.revision, row.revision)))
          .returning({ revision: kidsProgress.revision })
      : orm
          .insert(kidsProgress)
          .values({ ownerId, snapshot })
          .onConflictDoNothing({ target: kidsProgress.ownerId })
          .returning({ revision: kidsProgress.revision });
    const [, saved] = await orm.batch([schedule, progress]);
    if (saved.length) {
      return { ok: true as const, xpEarned, results, profile: store.getPath(ownerId, nowMs).profile };
    }
  }
  throw new ProgressConflict();
}
