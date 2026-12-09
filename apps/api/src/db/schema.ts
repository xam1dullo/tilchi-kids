import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { GameItem, GameType } from "../data/curriculum-types";

export const PLANS = ["free", "premium"] as const;
export type Plan = (typeof PLANS)[number];

export const GAME_TYPES = [
  "learn_card",
  "picture_pick",
  "listen_pick",
  "match_pair",
  "word_build",
  "sentence_build",
  "memory_match",
] as const;

export const MASTERY_LEVELS = ["new", "learning", "familiar", "mastered"] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

export const parents = sqliteTable("parents", {
  id: text("id").primaryKey(),
  telegramId: text("telegram_id").unique(),
  parentName: text("parent_name").notNull(),
  childName: text("child_name").notNull(),
  plan: text("plan", { enum: PLANS }).notNull().default("free"),
  xp: integer("xp").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(1),
  dailyLessonsUsed: integer("daily_lessons_used").notNull().default(0),
  lastLessonDay: text("last_lesson_day").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});

export const lessonCompletions = sqliteTable("lesson_completions", {
  id: text("id").primaryKey(),
  parentId: text("parent_id")
    .notNull()
    .references(() => parents.id),
  lessonId: text("lesson_id").notNull(),
  correctCount: integer("correct_count").notNull(),
  totalCount: integer("total_count").notNull(),
  xpEarned: integer("xp_earned").notNull(),
  completedAt: integer("completed_at").notNull(),
});

export const curriculumTopics = sqliteTable("curriculum_topics", {
  id: text("id").primaryKey(),
  orderIndex: integer("order_index").notNull(),
  titleUz: text("title_uz").notNull(),
  titleEn: text("title_en").notNull(),
  descriptionUz: text("description_uz").notNull(),
  artUrl: text("art_url").notNull(),
  isPublished: integer("is_published").notNull().default(1),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const curriculumWords = sqliteTable("curriculum_words", {
  id: text("id").primaryKey(),
  topicId: text("topic_id")
    .notNull()
    .references(() => curriculumTopics.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull().default(0),
  en: text("en").notNull(),
  uz: text("uz").notNull(),
  phoneticUz: text("phonetic_uz").notNull(),
  exampleEn: text("example_en").notNull(),
  exampleUz: text("example_uz").notNull(),
  visual: text("visual").notNull(),
  difficulty: integer("difficulty").notNull().default(1),
  tagsJson: text("tags_json", { mode: "json" }).$type<string[]>().notNull(),
  imageUrl: text("image_url"),
  audioEnUrl: text("audio_en_url"),
  sentenceAudioEnUrl: text("sentence_audio_en_url"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const curriculumLessons = sqliteTable("curriculum_lessons", {
  id: text("id").primaryKey(),
  topicId: text("topic_id")
    .notNull()
    .references(() => curriculumTopics.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull(),
  titleUz: text("title_uz").notNull(),
  gameType: text("game_type").$type<GameType>().notNull(),
  isPublished: integer("is_published").notNull().default(1),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const curriculumLessonItems = sqliteTable("curriculum_lesson_items", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => curriculumLessons.id, { onDelete: "cascade" }),
  wordId: text("word_id").notNull(),
  orderIndex: integer("order_index").notNull(),
  type: text("type").$type<GameType>().notNull(),
  payloadJson: text("payload_json", { mode: "json" }).$type<GameItem>().notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const childWordMastery = sqliteTable(
  "child_word_mastery",
  {
    ownerId: text("owner_id").notNull(),
    wordId: text("word_id").notNull(),
    level: text("level", { enum: MASTERY_LEVELS }).notNull().default("new"),
    nextReviewAt: integer("next_review_at").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.wordId] })],
);

export const kidsProgress = sqliteTable("kids_progress", {
  ownerId: text("owner_id").primaryKey(),
  revision: integer("revision").notNull().default(0),
  snapshot: text("snapshot").notNull(),
});

export const kidsGoogleIdentities = sqliteTable("kids_google_identities", {
  subject: text("subject").primaryKey(),
  ownerId: text("owner_id").notNull().unique(),
});

export const kidsSessions = sqliteTable("kids_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  ownerId: text("owner_id").notNull(),
  kind: text("kind", { enum: ["guest", "parent"] }).notNull(),
  expiresAt: integer("expires_at").notNull(),
});
