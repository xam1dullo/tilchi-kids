import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

// Relational Queries v2 config (Drizzle 1.0). `optional: false` is set only on
// "one" relations whose foreign key column is NOT NULL and backed by a real
// FOREIGN KEY in migrations/0001..0003.sql, so the related row always exists.
export const relations = defineRelations(schema, (r) => ({
  parents: {
    lessonCompletions: r.many.lessonCompletions({
      from: r.parents.id,
      to: r.lessonCompletions.parentId,
    }),
    wordMistakes: r.many.wordMistakes({
      from: r.parents.id,
      to: r.wordMistakes.parentId,
    }),
  },
  lessonCompletions: {
    parent: r.one.parents({
      from: r.lessonCompletions.parentId,
      to: r.parents.id,
      optional: false,
    }),
  },
  wordMistakes: {
    parent: r.one.parents({
      from: r.wordMistakes.parentId,
      to: r.parents.id,
      optional: false,
    }),
  },
  curriculumTopics: {
    words: r.many.curriculumWords({
      from: r.curriculumTopics.id,
      to: r.curriculumWords.topicId,
    }),
    lessons: r.many.curriculumLessons({
      from: r.curriculumTopics.id,
      to: r.curriculumLessons.topicId,
    }),
  },
  curriculumWords: {
    topic: r.one.curriculumTopics({
      from: r.curriculumWords.topicId,
      to: r.curriculumTopics.id,
      optional: false,
    }),
  },
  curriculumLessons: {
    topic: r.one.curriculumTopics({
      from: r.curriculumLessons.topicId,
      to: r.curriculumTopics.id,
      optional: false,
    }),
    items: r.many.curriculumLessonItems({
      from: r.curriculumLessons.id,
      to: r.curriculumLessonItems.lessonId,
    }),
  },
  curriculumLessonItems: {
    lesson: r.one.curriculumLessons({
      from: r.curriculumLessonItems.lessonId,
      to: r.curriculumLessons.id,
      optional: false,
    }),
    // curriculum_lesson_items.word_id has no foreign key, so the word may be
    // missing: this relation stays optional.
    word: r.one.curriculumWords({
      from: r.curriculumLessonItems.wordId,
      to: r.curriculumWords.id,
    }),
  },
}));
