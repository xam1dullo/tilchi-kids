import { desc, sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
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

export const SESSION_KINDS = ["guest", "parent"] as const;

// Mirrors apps/api/migrations/0001..0003.sql (column types, defaults, CHECK
// constraints and index names). Wrangler applies those SQL files; this file is
// the typed view of the same schema. Do not edit the SQL files to match it.

// --- 0001_init.sql ---

export const parents = sqliteTable(
  "parents",
  {
    id: text("id").primaryKey(),
    telegramId: text("telegram_id").unique(),
    parentName: text("parent_name").notNull(),
    childName: text("child_name").notNull(),
    dailyGoalMin: integer("daily_goal_min").notNull().default(15),
    plan: text("plan", { enum: PLANS }).notNull().default("free"),
    xp: integer("xp").notNull().default(0),
    streakDays: integer("streak_days").notNull().default(0),
    dailyLessonsUsed: integer("daily_lessons_used").notNull().default(0),
    lastLessonDay: text("last_lesson_day").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    check("parents_daily_goal_min_check", sql`${table.dailyGoalMin} BETWEEN 5 AND 60`),
    check("parents_plan_check", sql`${table.plan} IN ('free', 'premium')`),
    check("parents_xp_check", sql`${table.xp} >= 0`),
    check("parents_streak_days_check", sql`${table.streakDays} >= 0`),
    check("parents_daily_lessons_used_check", sql`${table.dailyLessonsUsed} >= 0`),
  ],
);

export const lessonCompletions = sqliteTable(
  "lesson_completions",
  {
    id: text("id").primaryKey(),
    parentId: text("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id").notNull(),
    correctCount: integer("correct_count").notNull(),
    totalCount: integer("total_count").notNull(),
    xpEarned: integer("xp_earned").notNull(),
    completedAt: integer("completed_at").notNull(),
  },
  (table) => [
    check("lesson_completions_correct_count_check", sql`${table.correctCount} >= 0`),
    check("lesson_completions_total_count_check", sql`${table.totalCount} > 0`),
    check("lesson_completions_xp_earned_check", sql`${table.xpEarned} >= 0`),
    index("lesson_completions_parent_idx").on(table.parentId, desc(table.completedAt)),
  ],
);

export const wordMistakes = sqliteTable(
  "word_mistakes",
  {
    parentId: text("parent_id")
      .notNull()
      .references(() => parents.id, { onDelete: "cascade" }),
    wordId: text("word_id").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.parentId, table.wordId] })],
);

// --- 0002_accounts_progress.sql ---

export const kidsProgress = sqliteTable(
  "kids_progress",
  {
    ownerId: text("owner_id").primaryKey(),
    revision: integer("revision").notNull().default(0),
    snapshot: text("snapshot").notNull(),
  },
  (table) => [check("kids_progress_snapshot_json_check", sql`json_valid(${table.snapshot})`)],
);

export const kidsGoogleIdentities = sqliteTable("kids_google_identities", {
  subject: text("subject").primaryKey(),
  ownerId: text("owner_id").notNull().unique(),
});

export const kidsSessions = sqliteTable(
  "kids_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    ownerId: text("owner_id").notNull(),
    kind: text("kind", { enum: SESSION_KINDS }).notNull(),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [
    check("kids_sessions_kind_check", sql`${table.kind} IN ('guest', 'parent')`),
    index("kids_sessions_expiry").on(table.expiresAt),
  ],
);

// --- 0003_curriculum_srs.sql ---

export const curriculumTopics = sqliteTable(
  "curriculum_topics",
  {
    id: text("id").primaryKey(),
    orderIndex: integer("order_index").notNull(),
    titleUz: text("title_uz").notNull(),
    titleEn: text("title_en").notNull(),
    descriptionUz: text("description_uz").notNull(),
    artUrl: text("art_url").notNull(),
    isPublished: integer("is_published").notNull().default(1),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [index("curriculum_topics_order_idx").on(table.isPublished, table.orderIndex)],
);

export const curriculumWords = sqliteTable(
  "curriculum_words",
  {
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
    tagsJson: text("tags_json", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    imageUrl: text("image_url"),
    audioEnUrl: text("audio_en_url"),
    sentenceAudioEnUrl: text("sentence_audio_en_url"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("curriculum_words_difficulty_check", sql`${table.difficulty} BETWEEN 1 AND 3`),
    check("curriculum_words_tags_json_check", sql`json_valid(${table.tagsJson})`),
    index("curriculum_words_topic_idx").on(table.topicId),
  ],
);

export const curriculumLessons = sqliteTable(
  "curriculum_lessons",
  {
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
  },
  (table) => [index("curriculum_lessons_topic_idx").on(table.topicId, table.orderIndex)],
);

export const curriculumLessonItems = sqliteTable(
  "curriculum_lesson_items",
  {
    id: text("id").primaryKey(),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => curriculumLessons.id, { onDelete: "cascade" }),
    // No foreign key in 0003: items may reference words that were removed.
    wordId: text("word_id").notNull(),
    orderIndex: integer("order_index").notNull(),
    type: text("type").$type<GameType>().notNull(),
    payloadJson: text("payload_json", { mode: "json" }).$type<GameItem>().notNull(),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check("curriculum_lesson_items_payload_json_check", sql`json_valid(${table.payloadJson})`),
    index("curriculum_lesson_items_lesson_idx").on(table.lessonId, table.orderIndex),
  ],
);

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
  (table) => [
    primaryKey({ columns: [table.ownerId, table.wordId] }),
    check(
      "child_word_mastery_level_check",
      sql`${table.level} IN ('new', 'learning', 'familiar', 'mastered')`,
    ),
    index("child_word_mastery_due_idx").on(table.ownerId, table.nextReviewAt),
  ],
);
