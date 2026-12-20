import { correctSeedCopy } from "../data/seed-copy";
import { deterministicScramble, tokenizeSentence } from "../data/lesson-tools";
import { asc, eq, sql } from "drizzle-orm";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import { CURRICULUM, VOCABULARY } from "@tilchi-kids/domain";
import type { CurriculumBank, GameItem, Lesson, Topic, VocabWord } from "@tilchi-kids/domain";
import type { KidsDatabase } from "./progress";
import { relations } from "./relations";
import * as schema from "./schema";
import { curriculumLessonItems, curriculumLessons, curriculumTopics, curriculumWords } from "./schema";

export { relations };

export type KidsDrizzleDb = DrizzleD1Database<typeof relations>;

export function createDrizzle(d1: KidsDatabase): KidsDrizzleDb {
  return drizzle(d1 as unknown as Parameters<typeof drizzle>[0], { relations });
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

// Inserts bundled seed rows (all topics, or only `topicIds`). Never updates existing rows.
// One D1 batch (= one transaction) per topic: a failure leaves that topic missing, so the next load retries it.
// Topic rows can't go last instead: D1 enforces the words/lessons -> topic foreign keys.
export async function syncSeedCurriculum(
  db: KidsDrizzleDb,
  nowMs: number = Date.now(),
  topicIds?: Set<string>,
): Promise<void> {
  for (const topic of CURRICULUM) {
    if (!topicIds || topicIds.has(topic.id)) await syncSeedTopic(db, nowMs, topic);
  }
}

async function syncSeedTopic(db: KidsDrizzleDb, nowMs: number, seedTopic: Topic): Promise<void> {
  const topics = [seedTopic];
  const statements = [
    ...chunk(topics, 6).map((batch) =>
      db
        .insert(curriculumTopics)
        .values(
          batch.map((topic) => ({
            id: topic.id,
            orderIndex: topic.order,
            titleUz: topic.titleUz,
            titleEn: topic.titleEn,
            descriptionUz: topic.descriptionUz,
            artUrl: topic.artUrl,
            isPublished: 1,
            createdAt: nowMs,
            updatedAt: nowMs,
          })),
        )
        .onConflictDoNothing(),
    ),
    ...chunk(
      VOCABULARY.map((word, idx) => ({ word, idx: idx + 1 })).filter(({ word }) => word.topicId === seedTopic.id),
      6,
    ).map((batch) =>
      db
        .insert(curriculumWords)
        .values(
          batch.map(({ word, idx }) => ({
            id: word.id,
            topicId: word.topicId,
            orderIndex: idx,
            en: word.en,
            uz: word.uz,
            phoneticUz: word.phoneticUz,
            exampleEn: word.exampleEn,
            exampleUz: word.exampleUz,
            visual: word.visual,
            difficulty: word.difficulty ?? 1,
            tagsJson: word.tags ?? [word.topicId.replace(/^topic-/, "")],
            imageUrl: word.imageUrl ?? null,
            audioEnUrl: word.audioEnUrl ?? null,
            sentenceAudioEnUrl: word.sentenceAudioEnUrl ?? null,
            createdAt: nowMs,
            updatedAt: nowMs,
          })),
        )
        .onConflictDoNothing(),
    ),
    ...chunk(
      topics.flatMap((topic) => topic.lessons),
      10,
    ).map((batch) =>
      db
        .insert(curriculumLessons)
        .values(
          batch.map((lesson) => ({
            id: lesson.id,
            topicId: lesson.topicId,
            orderIndex: lesson.order,
            titleUz: lesson.titleUz,
            gameType: lesson.gameType,
            isPublished: 1,
            createdAt: nowMs,
            updatedAt: nowMs,
          })),
        )
        .onConflictDoNothing(),
    ),
    ...chunk(
      topics
        .flatMap((topic) => topic.lessons)
        .flatMap((lesson) =>
          lesson.items.map((item, idx) => ({
            id: item.id,
            lessonId: lesson.id,
            wordId: item.wordId,
            orderIndex: idx + 1,
            type: item.type,
            payloadJson: item,
            createdAt: nowMs,
            updatedAt: nowMs,
          })),
        ),
      10,
    ).map((batch) => db.insert(curriculumLessonItems).values(batch).onConflictDoNothing()),
  ];

  const [first, ...rest] = statements;
  if (first) await db.batch([first, ...rest]);
}

function selectCurriculumRows(db: KidsDrizzleDb) {
  return Promise.all([
    db.select().from(curriculumTopics).orderBy(asc(curriculumTopics.orderIndex), asc(curriculumTopics.id)),
    db.select().from(curriculumWords).orderBy(asc(curriculumWords.orderIndex), asc(curriculumWords.id)),
    db.select().from(curriculumLessons).orderBy(asc(curriculumLessons.orderIndex), asc(curriculumLessons.id)),
    db
      .select()
      .from(curriculumLessonItems)
      .orderBy(asc(curriculumLessonItems.orderIndex), asc(curriculumLessonItems.id)),
  ]);
}

// ponytail: gaps are detected per topic; new words/lessons inside an existing topic need an admin upsert.
// Item-level gap filling would undo admin lesson edits (those replace a lesson's items).
function missingSeedTopicIds(topicRows: { id: string }[]): Set<string> {
  const present = new Set(topicRows.map((row) => row.id));
  return new Set(CURRICULUM.filter((topic) => !present.has(topic.id)).map((topic) => topic.id));
}

const CURRICULUM_TTL_MS = 5 * 60 * 1000;
const curriculumCache = new WeakMap<object, { at: number; stamp: string; bank: CurriculumBank }>();

export function invalidateCurriculumCache(cacheKey: object) {
  curriculumCache.delete(cacheKey);
}

// One aggregate read detects admin edits and direct D1 changes, including edits that skip updated_at.
async function curriculumStamp(db: KidsDrizzleDb): Promise<string> {
  const rows = await db.all<{ stamp: string }>(sql`
    SELECT
      (SELECT count(*) || ':' || coalesce(max(updated_at), 0) || ':' || coalesce((
        SELECT group_concat(id || '=' || title_uz || '=' || is_published, '|')
        FROM (SELECT id, title_uz, is_published FROM curriculum_topics ORDER BY id)
      ), '') FROM curriculum_topics)
      || '#' ||
      (SELECT count(*) || ':' || coalesce(max(updated_at), 0) FROM curriculum_words)
      || '#' ||
      (SELECT count(*) || ':' || coalesce(max(updated_at), 0) || ':' || coalesce((
        SELECT group_concat(id || '=' || title_uz || '=' || is_published, '|')
        FROM (SELECT id, title_uz, is_published FROM curriculum_lessons ORDER BY id)
      ), '') FROM curriculum_lessons)
      || '#' ||
      (SELECT count(*) || ':' || coalesce(max(updated_at), 0) FROM curriculum_lesson_items)
      AS stamp
  `);
  return rows[0]?.stamp ?? "";
}

export async function loadCurriculumBank(db: KidsDrizzleDb, cacheKey: object = db): Promise<CurriculumBank> {
  const stamp = await curriculumStamp(db);
  const hit = curriculumCache.get(cacheKey);
  if (hit && hit.stamp === stamp && Date.now() - hit.at < CURRICULUM_TTL_MS) return hit.bank;
  const bank = await readCurriculumBank(db);
  curriculumCache.set(cacheKey, { at: Date.now(), stamp, bank });
  return bank;
}

async function readCurriculumBank(db: KidsDrizzleDb): Promise<CurriculumBank> {
  let rows = await selectCurriculumRows(db);
  // Inserts are onConflictDoNothing, so admin-edited rows stay untouched; steady state adds no queries.
  const missingTopicIds = missingSeedTopicIds(rows[0]);
  if (missingTopicIds.size > 0) {
    await syncSeedCurriculum(db, Date.now(), missingTopicIds);
    rows = await selectCurriculumRows(db);
  }
  const [allTopicRows, wordRows, allLessonRows, itemRows] = rows;
  const topicRows = allTopicRows.filter((row) => row.isPublished === 1);
  const lessonRows = allLessonRows.filter((row) => row.isPublished === 1);

  const itemsByLesson = new Map<string, GameItem[]>();
  for (const row of itemRows) {
    const list = itemsByLesson.get(row.lessonId) ?? [];
    // The transfer set contains a rose, sun and fish, not fruit.
    list.push(
      row.id === "c1-1" && row.payloadJson.promptUz === "Eshit va mevalardan top"
        ? { ...row.payloadJson, promptUz: "Eshit va rangni top" }
        : row.payloadJson,
    );
    itemsByLesson.set(row.lessonId, list);
  }

  const lessonsByTopic = new Map<string, Lesson[]>();
  for (const row of lessonRows) {
    const list = lessonsByTopic.get(row.topicId) ?? [];
    list.push({
      id: row.id,
      topicId: row.topicId,
      order: row.orderIndex,
      titleUz: row.titleUz,
      gameType: row.gameType,
      items: itemsByLesson.get(row.id) ?? [],
    });
    lessonsByTopic.set(row.topicId, list);
  }

  const topics: Topic[] = topicRows.map((row) => ({
    id: row.id,
    order: row.orderIndex,
    titleUz: row.titleUz,
    titleEn: row.titleEn,
    descriptionUz: row.descriptionUz,
    artUrl: row.artUrl,
    lessons: lessonsByTopic.get(row.id) ?? [],
  }));

  const vocabulary: VocabWord[] = wordRows.map((row) => ({
    id: row.id,
    topicId: row.topicId,
    en: row.en,
    uz: row.uz,
    phoneticUz: row.phoneticUz,
    exampleEn: row.exampleEn,
    exampleUz: row.exampleUz,
    visual: row.visual,
    difficulty: row.difficulty === 2 || row.difficulty === 3 ? row.difficulty : 1,
    tags: Array.isArray(row.tagsJson) ? row.tagsJson : [],
    imageUrl: row.imageUrl ?? null,
    audioEnUrl: row.audioEnUrl ?? null,
    sentenceAudioEnUrl: row.sentenceAudioEnUrl ?? null,
  }));

  return correctSeedCopy({ topics, vocabulary });
}

export async function upsertTopic(
  db: KidsDrizzleDb,
  topic: Omit<Topic, "lessons"> & { isPublished?: boolean },
  nowMs: number = Date.now(),
) {
  await db
    .insert(curriculumTopics)
    .values({
      id: topic.id,
      orderIndex: topic.order,
      titleUz: topic.titleUz,
      titleEn: topic.titleEn,
      descriptionUz: topic.descriptionUz,
      artUrl: topic.artUrl,
      isPublished: topic.isPublished === false ? 0 : 1,
      createdAt: nowMs,
      updatedAt: nowMs,
    })
    .onConflictDoUpdate({
      target: curriculumTopics.id,
      set: {
        orderIndex: topic.order,
        titleUz: topic.titleUz,
        titleEn: topic.titleEn,
        descriptionUz: topic.descriptionUz,
        artUrl: topic.artUrl,
        isPublished: topic.isPublished === false ? 0 : 1,
        updatedAt: nowMs,
      },
    });
}

export async function upsertWord(db: KidsDrizzleDb, word: VocabWord, nowMs: number = Date.now()) {
  await db
    .insert(curriculumWords)
    .values({
      id: word.id,
      topicId: word.topicId,
      en: word.en,
      uz: word.uz,
      phoneticUz: word.phoneticUz,
      exampleEn: word.exampleEn,
      exampleUz: word.exampleUz,
      visual: word.visual,
      difficulty: word.difficulty ?? 1,
      tagsJson: word.tags ?? [],
      imageUrl: word.imageUrl ?? null,
      audioEnUrl: word.audioEnUrl ?? null,
      sentenceAudioEnUrl: word.sentenceAudioEnUrl ?? null,
      createdAt: nowMs,
      updatedAt: nowMs,
    })
    .onConflictDoUpdate({
      target: curriculumWords.id,
      set: {
        topicId: word.topicId,
        en: word.en,
        uz: word.uz,
        phoneticUz: word.phoneticUz,
        exampleEn: word.exampleEn,
        exampleUz: word.exampleUz,
        visual: word.visual,
        difficulty: word.difficulty ?? 1,
        tagsJson: word.tags ?? [],
        imageUrl: word.imageUrl ?? null,
        audioEnUrl: word.audioEnUrl ?? null,
        sentenceAudioEnUrl: word.sentenceAudioEnUrl ?? null,
        updatedAt: nowMs,
      },
    });
}

export async function upsertLessonWithItems(
  db: KidsDrizzleDb,
  lesson: Lesson & { isPublished?: boolean },
  nowMs: number = Date.now(),
) {
  await db
    .insert(curriculumLessons)
    .values({
      id: lesson.id,
      topicId: lesson.topicId,
      orderIndex: lesson.order,
      titleUz: lesson.titleUz,
      gameType: lesson.gameType,
      isPublished: lesson.isPublished === false ? 0 : 1,
      createdAt: nowMs,
      updatedAt: nowMs,
    })
    .onConflictDoUpdate({
      target: curriculumLessons.id,
      set: {
        topicId: lesson.topicId,
        orderIndex: lesson.order,
        titleUz: lesson.titleUz,
        gameType: lesson.gameType,
        isPublished: lesson.isPublished === false ? 0 : 1,
        updatedAt: nowMs,
      },
    });

  await db.delete(curriculumLessonItems).where(eq(curriculumLessonItems.lessonId, lesson.id));

  const rows = lesson.items.map((item, idx) => ({
    id: item.id,
    lessonId: lesson.id,
    wordId: item.wordId,
    orderIndex: idx + 1,
    type: item.type,
    payloadJson: item,
    createdAt: nowMs,
    updatedAt: nowMs,
  }));
  for (const batch of chunk(rows, 10)) {
    await db.insert(curriculumLessonItems).values(batch);
  }
}

export { tokenizeSentence };

export function buildBossLesson(bank: CurriculumBank, topicId: string): Lesson | null {
  const topic = bank.topics.find((t) => t.id === topicId);
  if (!topic) return null;
  const words = bank.vocabulary.filter((w) => w.topicId === topicId);
  if (words.length < 4) return null;

  const items: GameItem[] = [];
  const [pickWord, listenWord, sentenceWord1, fourthWord] = words;
  if (!pickWord || !listenWord || !sentenceWord1 || !fourthWord) return null;
  const memoryWords = words.slice(0, 4);
  const buildWord = words.find((w) => /^\p{L}{3,7}$/u.test(w.en)) ?? fourthWord;
  const sentenceWord2 = words.at(-1) ?? fourthWord;

  const makeOptions = (target: VocabWord) => {
    const distractors = words.filter((w) => w.id !== target.id).slice(0, 3);
    const all = [target, ...distractors];
    return deterministicScramble(
      all.map((w) => w.id),
      `boss-opt-${topicId}-${target.id}`,
    ).map((id) => {
      const w = all.find((x) => x.id === id)!;
      return { id: w.id, label: w.uz, visual: w.visual, speakText: w.en };
    });
  };

  items.push({
    id: `boss-${topicId}-1`,
    wordId: pickWord.id,
    type: "picture_pick",
    promptUz: "Boss sinovi: toʻgʻri rasmni toping!",
    targetEn: pickWord.en,
    options: makeOptions(pickWord),
    correctOptionId: pickWord.id,
  });

  items.push({
    id: `boss-${topicId}-2`,
    wordId: listenWord.id,
    type: "listen_pick",
    promptUz: "Boss sinovi: tinglang va tanlang!",
    speakText: listenWord.en,
    options: makeOptions(listenWord),
    correctOptionId: listenWord.id,
  });

  const tokens1 = tokenizeSentence(sentenceWord1.exampleEn);
  items.push({
    id: `boss-${topicId}-3`,
    wordId: sentenceWord1.id,
    type: "sentence_build",
    promptUz: "Gapni soʻzlardan yigʻing!",
    hintUz: sentenceWord1.exampleUz,
    visual: sentenceWord1.visual,
    targetSentence: tokens1.join(" "),
    words: deterministicScramble(tokens1, `boss-sent1-${topicId}`),
  });

  items.push({
    id: `boss-${topicId}-4`,
    wordId: pickWord.id,
    type: "memory_match",
    promptUz: "Xotira oʻyini: juftlarni toping!",
    pairs: memoryWords.map((w) => ({
      id: w.id,
      en: w.en,
      uz: w.uz,
      visual: w.visual,
    })),
  });

  const cleanLetters = buildWord.en
    .replace(/[^\p{L}]/gu, "")
    .toUpperCase()
    .split("");
  items.push({
    id: `boss-${topicId}-5`,
    wordId: buildWord.id,
    type: "word_build",
    promptUz: "Soʻzni harflardan tuzing!",
    hintUz: buildWord.uz,
    visual: buildWord.visual,
    targetWord: cleanLetters.join(""),
    letters: deterministicScramble(cleanLetters, `boss-word-${topicId}`),
  });

  const tokens2 = tokenizeSentence(sentenceWord2.exampleEn);
  items.push({
    id: `boss-${topicId}-6`,
    wordId: sentenceWord2.id,
    type: "sentence_build",
    promptUz: "Soʻnggi sinov: gapni yigʻing!",
    hintUz: sentenceWord2.exampleUz,
    visual: sentenceWord2.visual,
    targetSentence: tokens2.join(" "),
    words: deterministicScramble(tokens2, `boss-sent2-${topicId}`),
  });

  return {
    id: `boss:${topicId}`,
    topicId,
    order: 99,
    titleUz: `${topic.titleUz} · Boss sinovi`,
    gameType: "sentence_build",
    items,
  };
}
