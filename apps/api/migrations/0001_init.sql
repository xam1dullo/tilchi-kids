-- Tilchi Kids D1 initial schema (production-ready)
CREATE TABLE IF NOT EXISTS parents (
  id TEXT PRIMARY KEY,
  telegram_id TEXT UNIQUE,
  parent_name TEXT NOT NULL,
  child_name TEXT NOT NULL,
  daily_goal_min INTEGER NOT NULL DEFAULT 15 CHECK (daily_goal_min BETWEEN 5 AND 60),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  streak_days INTEGER NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  daily_lessons_used INTEGER NOT NULL DEFAULT 0 CHECK (daily_lessons_used >= 0),
  last_lesson_day TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_completions (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
  total_count INTEGER NOT NULL CHECK (total_count > 0),
  xp_earned INTEGER NOT NULL CHECK (xp_earned >= 0),
  completed_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS lesson_completions_parent_idx
  ON lesson_completions(parent_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS word_mistakes (
  parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (parent_id, word_id)
);
