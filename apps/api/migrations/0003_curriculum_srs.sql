-- Dynamic curriculum tables + SM-2 spaced repetition mastery (Drizzle ORM + Cloudflare D1)

CREATE TABLE IF NOT EXISTS curriculum_topics (
  id TEXT PRIMARY KEY,
  order_index INTEGER NOT NULL,
  title_uz TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_uz TEXT NOT NULL,
  art_url TEXT NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS curriculum_topics_order_idx
  ON curriculum_topics(is_published, order_index);

CREATE TABLE IF NOT EXISTS curriculum_words (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES curriculum_topics(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  en TEXT NOT NULL,
  uz TEXT NOT NULL,
  phonetic_uz TEXT NOT NULL,
  example_en TEXT NOT NULL,
  example_uz TEXT NOT NULL,
  visual TEXT NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 3),
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  image_url TEXT,
  audio_en_url TEXT,
  sentence_audio_en_url TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS curriculum_words_topic_idx
  ON curriculum_words(topic_id);

CREATE TABLE IF NOT EXISTS curriculum_lessons (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES curriculum_topics(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  title_uz TEXT NOT NULL,
  game_type TEXT NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS curriculum_lessons_topic_idx
  ON curriculum_lessons(topic_id, order_index);

CREATE TABLE IF NOT EXISTS curriculum_lesson_items (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES curriculum_lessons(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  type TEXT NOT NULL,
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS curriculum_lesson_items_lesson_idx
  ON curriculum_lesson_items(lesson_id, order_index);

CREATE TABLE IF NOT EXISTS child_word_mastery (
  owner_id TEXT NOT NULL,
  word_id TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'new' CHECK (level IN ('new', 'learning', 'familiar', 'mastered')),
  next_review_at INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, word_id)
);

CREATE INDEX IF NOT EXISTS child_word_mastery_due_idx
  ON child_word_mastery(owner_id, next_review_at);
