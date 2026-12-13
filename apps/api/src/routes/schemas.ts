import { AGE_BANDS } from "@tilchi-kids/domain";
import { z } from "zod";

const attemptId = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

export const CheckSchema = z.object({
  itemId: z.string().min(1),
  answer: z.string().min(1).max(200),
  attemptId,
  phase: z.enum(["first", "helped", "reveal", "retry", "review", "review_helped"]).optional(),
});

export const CompleteSchema = z.object({ attemptId });

export const SettingsSchema = z.object({
  childName: z.string().trim().min(1).max(40).optional(),
  dailyGoalMin: z.number().int().min(5).max(60).optional(),
  ageBand: z.enum(AGE_BANDS).optional(),
});

export const MemoryRoundSchema = z.object({
  topicId: z.string().min(1).max(80),
  pairs: z.number().int().min(2).max(5),
});

export const TrainingReviewSchema = z.object({
  submissionId: z.string().trim().min(1).max(128).optional(),
  reviews: z
    .array(
      z.object({
        wordId: z.string().min(1).max(80),
        rating: z.enum(["again", "hard", "easy"]),
      }),
    )
    .min(1)
    .max(30),
});

export const AdminTopicSchema = z.object({
  id: z.string().min(1).max(80),
  order: z.number().int().min(1).max(999),
  titleUz: z.string().min(1).max(120),
  titleEn: z.string().min(1).max(120),
  descriptionUz: z.string().min(1).max(300),
  artUrl: z.string().min(1).max(300),
  isPublished: z.boolean().optional(),
});

export const AdminWordSchema = z.object({
  id: z.string().min(1).max(80),
  topicId: z.string().min(1).max(80),
  en: z.string().min(1).max(80),
  uz: z.string().min(1).max(120),
  phoneticUz: z.string().min(1).max(120),
  exampleEn: z.string().min(1).max(240),
  exampleUz: z.string().min(1).max(240),
  visual: z.string().min(1).max(32),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  tags: z.array(z.string().min(1).max(40)).optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  audioEnUrl: z.string().max(500).nullable().optional(),
  sentenceAudioEnUrl: z.string().max(500).nullable().optional(),
});

export const AdminLessonSchema = z.object({
  id: z.string().min(1).max(80),
  topicId: z.string().min(1).max(80),
  order: z.number().int().min(1).max(99),
  titleUz: z.string().min(1).max(120),
  gameType: z.enum([
    "learn_card",
    "picture_pick",
    "listen_pick",
    "match_pair",
    "word_build",
    "sentence_build",
    "memory_match",
  ]),
  isPublished: z.boolean().optional(),
  items: z.array(z.record(z.string(), z.unknown())).min(1).max(30),
});
