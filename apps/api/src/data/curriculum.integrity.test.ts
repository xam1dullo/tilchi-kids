import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CURRICULUM, VOCABULARY, type ChoiceOption } from "@tilchi-kids/domain";
import { KidsStore } from "../store";

const WEB_PUBLIC_DIR = resolve(import.meta.dirname, "../../../web/public");
const STRAY_APOSTROPHE = /['‘’`]/;

function assertValidOptions(options: ChoiceOption[], correctOptionId: string, ctx: string) {
  expect(options.length, `${ctx}: must have >= 3 options`).toBeGreaterThanOrEqual(3);
  expect(
    options.some((o) => o.id === correctOptionId),
    `${ctx}: correctOptionId "${correctOptionId}" missing`,
  ).toBe(true);

  const ids = new Set<string>();
  const labels = new Set<string>();
  const visuals = new Set<string>();
  const speaks = new Set<string>();

  for (const opt of options) {
    expect(opt.id.trim(), `${ctx}: empty option id`).not.toBe("");
    expect(opt.label.trim(), `${ctx}: empty label`).not.toBe("");
    expect(opt.visual.trim(), `${ctx}: empty visual`).not.toBe("");
    expect(opt.speakText.trim(), `${ctx}: empty speakText`).not.toBe("");
    expect(STRAY_APOSTROPHE.test(opt.label), `${ctx}: stray apostrophe in "${opt.label}"`).toBe(false);

    expect(ids.has(opt.id), `${ctx}: duplicate option id "${opt.id}"`).toBe(false);
    expect(labels.has(opt.label.toLowerCase()), `${ctx}: duplicate option label "${opt.label}"`).toBe(false);
    expect(visuals.has(opt.visual), `${ctx}: duplicate option visual "${opt.visual}"`).toBe(false);
    expect(speaks.has(opt.speakText.toLowerCase()), `${ctx}: duplicate option speakText "${opt.speakText}"`).toBe(
      false,
    );

    ids.add(opt.id);
    labels.add(opt.label.toLowerCase());
    visuals.add(opt.visual);
    speaks.add(opt.speakText.toLowerCase());
  }
}

describe("Curriculum bank integrity (deterministic audit)", () => {
  it("meets expanded bank size targets (24 topics, 72 lessons, >=240 unique words)", () => {
    expect(CURRICULUM).toHaveLength(24);
    expect(VOCABULARY.length).toBeGreaterThanOrEqual(240);
    const totalLessons = CURRICULUM.reduce((sum, topic) => sum + topic.lessons.length, 0);
    expect(totalLessons).toBe(72);
  });

  it("enforces unique IDs, sequential order, valid references, and existing art assets", () => {
    const topicIds = new Set<string>();
    const lessonIds = new Set<string>();
    const itemIds = new Set<string>();
    const vocabById = new Map(VOCABULARY.map((w) => [w.id, w]));
    const vocabEnSeen = new Set<string>();

    expect(vocabById.size).toBe(VOCABULARY.length);

    for (const word of VOCABULARY) {
      expect(word.en.trim()).toBe(word.en);
      expect(word.uz.trim()).toBe(word.uz);
      expect(word.phoneticUz.trim()).toBe(word.phoneticUz);
      expect(word.exampleEn.trim()).toBe(word.exampleEn);
      expect(word.exampleUz.trim()).toBe(word.exampleUz);
      expect(word.visual.trim()).not.toBe("");

      const lowerEn = word.en.toLowerCase();
      expect(vocabEnSeen.has(lowerEn), `Duplicate English word: ${word.en}`).toBe(false);
      vocabEnSeen.add(lowerEn);

      expect(STRAY_APOSTROPHE.test(word.uz), `Stray apostrophe in uz: ${word.id} -> ${word.uz}`).toBe(false);
      expect(
        STRAY_APOSTROPHE.test(word.exampleUz),
        `Stray apostrophe in exampleUz: ${word.id} -> ${word.exampleUz}`,
      ).toBe(false);
    }

    CURRICULUM.forEach((topic, tIdx) => {
      expect(topicIds.has(topic.id), `Duplicate topic id: ${topic.id}`).toBe(false);
      topicIds.add(topic.id);
      expect(topic.order).toBe(tIdx + 1);
      expect(topic.lessons).toHaveLength(3);
      expect(STRAY_APOSTROPHE.test(topic.titleUz), `Stray apostrophe in topic.titleUz: ${topic.id}`).toBe(false);
      expect(STRAY_APOSTROPHE.test(topic.descriptionUz), `Stray apostrophe in topic.descriptionUz: ${topic.id}`).toBe(
        false,
      );

      const artPath = resolve(WEB_PUBLIC_DIR, topic.artUrl.replace(/^\//, ""));
      expect(existsSync(artPath), `Missing topic art asset: ${topic.artUrl} (${topic.id})`).toBe(true);

      topic.lessons.forEach((lesson, lIdx) => {
        expect(lessonIds.has(lesson.id), `Duplicate lesson id: ${lesson.id}`).toBe(false);
        lessonIds.add(lesson.id);
        expect(lesson.topicId).toBe(topic.id);
        expect(lesson.order).toBe(lIdx + 1);
        expect(lesson.items.length).toBeGreaterThanOrEqual(3);
        expect(STRAY_APOSTROPHE.test(lesson.titleUz), `Stray apostrophe in lesson.titleUz: ${lesson.id}`).toBe(false);

        for (const item of lesson.items) {
          expect(itemIds.has(item.id), `Duplicate item id: ${item.id}`).toBe(false);
          itemIds.add(item.id);

          const vocab = vocabById.get(item.wordId);
          expect(vocab, `Unknown wordId "${item.wordId}" in ${lesson.id}/${item.id}`).toBeDefined();
          expect(vocab?.topicId, `Cross-topic wordId "${item.wordId}" in ${lesson.id}/${item.id}`).toBe(topic.id);
          expect(STRAY_APOSTROPHE.test(item.promptUz), `Stray apostrophe in promptUz: ${item.id}`).toBe(false);
        }
      });
    });

    for (const word of VOCABULARY) {
      expect(topicIds.has(word.topicId), `Orphan vocab topicId: ${word.id} -> ${word.topicId}`).toBe(true);
    }
  });

  it("ensures every vocabulary word is actively assessed in at least one lesson", () => {
    const assessedWordIds = new Set<string>();
    for (const topic of CURRICULUM) {
      for (const lesson of topic.lessons) {
        for (const item of lesson.items) {
          if (item.type !== "learn_card" && item.type !== "match_pair") {
            assessedWordIds.add(item.wordId);
          }
        }
      }
    }
    const missing = VOCABULARY.filter((w) => !assessedWordIds.has(w.id)).map((w) => w.id);
    expect(
      missing,
      `Vocabulary words never assessed in picture_pick/listen_pick/word_build: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("validates answer keys, review transfer items, scrambled word_build letters, match_pair uniqueness, and learn_card alignment", () => {
    const vocabById = new Map(VOCABULARY.map((w) => [w.id, w]));

    for (const topic of CURRICULUM) {
      for (const lesson of topic.lessons) {
        for (const item of lesson.items) {
          const ctx = `${lesson.id}/${item.id}`;

          if (item.type === "learn_card") {
            const vocab = vocabById.get(item.wordId)!;
            expect(item.wordEn, `${ctx}: wordEn drift`).toBe(vocab.en);
            expect(item.wordUz, `${ctx}: wordUz drift`).toBe(vocab.uz);
            expect(item.phoneticUz, `${ctx}: phoneticUz drift`).toBe(vocab.phoneticUz);
            expect(item.exampleEn, `${ctx}: exampleEn drift`).toBe(vocab.exampleEn);
            expect(item.exampleUz, `${ctx}: exampleUz drift`).toBe(vocab.exampleUz);
          } else if (item.type === "picture_pick") {
            expect(item.targetEn.trim(), `${ctx}: empty targetEn`).not.toBe("");
            assertValidOptions(item.options, item.correctOptionId, ctx);
          } else if (item.type === "listen_pick") {
            expect(item.speakText.trim(), `${ctx}: empty speakText`).not.toBe("");
            if (item.hintUz) {
              expect(STRAY_APOSTROPHE.test(item.hintUz), `${ctx}: stray apostrophe in hintUz`).toBe(false);
              const correctOpt = item.options.find((o) => o.id === item.correctOptionId);
              if (correctOpt && correctOpt.label.length >= 4) {
                expect(
                  item.hintUz.toLowerCase().includes(correctOpt.label.toLowerCase()),
                  `${ctx}: hintUz "${item.hintUz}" leaks answer label "${correctOpt.label}"`,
                ).toBe(false);
              }
            }
            if (item.hintUz) {
              const hint = item.hintUz.toLowerCase();
              const hintWords = hint.split(/[^\p{L}]+/u).filter(Boolean);
              for (const opt of [...item.options, ...(item.review?.options ?? [])]) {
                expect(
                  hint.includes(opt.label.toLowerCase()),
                  `${ctx}: hintUz "${item.hintUz}" contains option label "${opt.label}"`,
                ).toBe(false);
                for (const part of opt.label
                  .toLowerCase()
                  .split(/[\s/]+/)
                  .filter((p) => p.length >= 3)) {
                  const leak = hintWords.find((w) => w.startsWith(part));
                  expect(leak, `${ctx}: hintUz word "${leak}" starts with option label part "${part}"`).toBeUndefined();
                }
              }
            }
            assertValidOptions(item.options, item.correctOptionId, ctx);
            expect(item.review, `${ctx}: listen_pick must include a review transfer set`).toBeDefined();
            if (item.review) {
              expect(item.review.speakText.trim(), `${ctx}: empty review.speakText`).not.toBe("");
              assertValidOptions(item.review.options, item.correctOptionId, `${ctx}.review`);
            }
          } else if (item.type === "word_build") {
            expect(item.targetWord, `${ctx}: targetWord must be uppercase A-Z`).toMatch(/^[A-Z]{2,12}$/);
            expect(STRAY_APOSTROPHE.test(item.hintUz), `${ctx}: stray apostrophe in hintUz`).toBe(false);
            const expectedLetters = item.targetWord.split("").sort().join("");
            const actualLetters = [...item.letters].sort().join("");
            expect(actualLetters, `${ctx}: letters multiset mismatch`).toBe(expectedLetters);
            if (item.targetWord.length >= 3 && new Set(item.letters).size > 1) {
              expect(item.letters.join(""), `${ctx}: letters should be scrambled`).not.toBe(item.targetWord);
            }
          } else if (item.type === "sentence_build") {
            expect(STRAY_APOSTROPHE.test(item.hintUz), `${ctx}: stray apostrophe in hintUz`).toBe(false);
            const norm = (tokens: string[]) =>
              tokens
                .map((t) => t.toLowerCase())
                .sort()
                .join(" ");
            expect(norm(item.words), `${ctx}: words multiset mismatch`).toBe(norm(item.targetSentence.split(" ")));
            expect(item.words.join(" ").toLowerCase(), `${ctx}: words should be scrambled`).not.toBe(
              item.targetSentence.toLowerCase(),
            );
          } else if (item.type === "match_pair" || item.type === "memory_match") {
            expect(item.pairs.length, `${ctx}: match_pair should have 3-4 pairs`).toBeGreaterThanOrEqual(3);
            expect(item.pairs.length, `${ctx}: match_pair should have 3-4 pairs`).toBeLessThanOrEqual(4);
            const pIds = new Set<string>();
            const pEns = new Set<string>();
            const pUzs = new Set<string>();
            const pVis = new Set<string>();
            for (const pair of item.pairs) {
              expect(STRAY_APOSTROPHE.test(pair.uz), `${ctx}: stray apostrophe in pair.uz`).toBe(false);
              expect(pIds.has(pair.id), `${ctx}: duplicate pair id ${pair.id}`).toBe(false);
              expect(pEns.has(pair.en.toLowerCase()), `${ctx}: duplicate pair en ${pair.en}`).toBe(false);
              expect(pUzs.has(pair.uz.toLowerCase()), `${ctx}: duplicate pair uz ${pair.uz}`).toBe(false);
              expect(pVis.has(pair.visual), `${ctx}: duplicate pair visual ${pair.visual}`).toBe(false);
              pIds.add(pair.id);
              pEns.add(pair.en.toLowerCase());
              pUzs.add(pair.uz.toLowerCase());
              pVis.add(pair.visual);
            }
          }
        }
      }
    }
  });

  it("sanitizes answers on public lessons and accepts canonical answers via KidsStore.checkItem", () => {
    const store = new KidsStore();
    for (const topic of CURRICULUM) {
      for (const lesson of topic.lessons) {
        const pub = store.getPublicLesson(lesson.id);
        expect(pub, `Missing public lesson ${lesson.id}`).not.toBeNull();
        for (const pubItem of pub!.items) {
          expect(pubItem).not.toHaveProperty("correctOptionId");
          expect(pubItem).not.toHaveProperty("targetWord");
          expect(pubItem).not.toHaveProperty("targetSentence");
        }

        for (const item of lesson.items) {
          const canonicalAnswer =
            item.type === "picture_pick" || item.type === "listen_pick"
              ? item.correctOptionId
              : item.type === "word_build"
                ? item.targetWord
                : item.type === "sentence_build"
                  ? item.targetSentence
                  : item.type === "learn_card"
                    ? "learned"
                    : "completed";
          const res = store.checkItem(
            "integrity-parent",
            lesson.id,
            item.id,
            canonicalAnswer,
            Date.now(),
            `att-${lesson.id}`,
            "first",
          );
          expect(res.ok, `${lesson.id}/${item.id}: checkItem failed`).toBe(true);
          if (res.ok) {
            expect(res.correct, `${lesson.id}/${item.id}: canonical answer rejected`).toBe(true);
          }
        }
      }
    }
  });
});
