import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const PLANS = ["free", "premium"] as const;
export type Plan = (typeof PLANS)[number];

export const GAME_TYPES = ["picture_pick", "listen_pick", "match_pair"] as const;
export type GameType = (typeof GAME_TYPES)[number];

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
