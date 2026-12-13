import { describe, expect, it } from "vitest";
import { buildBossLesson, tokenizeSentence } from "../db/curriculum-repo";
import { KidsStore } from "../store";
import { CURRICULUM, VOCABULARY, type GameItem } from "@tilchi-kids/domain";
import { russianBank } from "./russian";

const seed = { topics: CURRICULUM, vocabulary: VOCABULARY };
const russian = russianBank(seed);

function checkRussian(text: string) {
  expect(text).toMatch(/[А-Яа-яЁё]/u);
  expect(text).not.toMatch(/[A-Za-z]/);
}

function answer(item: GameItem) {
  switch (item.type) {
    case "learn_card":
      checkRussian(item.wordEn);
      checkRussian(item.exampleEn);
      return item.wordEn;
    case "listen_pick":
    case "picture_pick": {
      checkRussian(item.type === "listen_pick" ? item.speakText : item.targetEn);
      const sets = [item.options];
      if (item.type === "listen_pick" && item.review) {
        checkRussian(item.review.speakText);
        sets.push(item.review.options);
      }
      for (const options of sets) {
        expect(options.some((o) => o.id === item.correctOptionId)).toBe(true);
        expect(new Set(options.map((o) => o.speakText)).size).toBe(options.length);
        for (const option of options) checkRussian(option.speakText);
      }
      return item.correctOptionId;
    }
    case "match_pair":
    case "memory_match":
      for (const pair of item.pairs) checkRussian(pair.en);
      return "completed";
    case "word_build":
      expect(item.targetWord).toMatch(/^[А-ЯЁ]{2,}$/u);
      expect([...item.letters].sort()).toEqual([...item.targetWord].sort());
      expect(item.letters.join("")).not.toBe(item.targetWord);
      return item.targetWord.toLowerCase();
    case "sentence_build":
      checkRussian(item.targetSentence);
      expect(item.words.length).toBeGreaterThan(1);
      expect([...item.words].sort()).toEqual(tokenizeSentence(item.targetSentence).sort());
      expect(item.words.join(" ")).not.toBe(item.targetSentence);
      return item.targetSentence.toLowerCase() + "!";
  }
}

describe("Russian course", () => {
  it("preserves progress IDs and supplies independent readings, examples and sounds", () => {
    expect(russian.vocabulary.map((w) => w.id)).toEqual(VOCABULARY.map((w) => w.id));
    expect(russian.topics.map((t) => t.id)).toEqual(CURRICULUM.map((t) => t.id));
    expect(russian.vocabulary[0]?.en).toBe("Красный");
    expect(VOCABULARY[0]?.en).toBe("Red");
    for (const word of russian.vocabulary) {
      checkRussian(word.en);
      checkRussian(word.exampleEn);
      expect(word.phoneticUz.length).toBeGreaterThan(0);
    }
    const withAudio = russianBank({
      topics: CURRICULUM,
      vocabulary: VOCABULARY.map((w) => ({ ...w, audioEnUrl: "/en.mp3", sentenceAudioEnUrl: "/sentence.mp3" })),
    });
    expect(withAudio.vocabulary.some((w) => w.audioEnUrl || w.sentenceAudioEnUrl)).toBe(false);
  });

  it("keeps every exercise playable including transfer prompts and generated challenges", () => {
    const store = new KidsStore(undefined, russian);
    russian.topics.forEach((topic, topicIndex) => {
      checkRussian(topic.titleEn);
      expect(topic.descriptionUz).not.toMatch(/ingliz/i);
      const source = CURRICULUM[topicIndex];
      expect(topic.lessons.map((l) => l.id)).toEqual(source?.lessons.map((l) => l.id));
      topic.lessons.forEach((lesson, index) => {
        expect(lesson.items.map((i) => i.id)).toEqual(source?.lessons[index]?.items.map((i) => i.id));
      });
      const boss = buildBossLesson(russian, topic.id);
      expect(boss).toBeTruthy();
      for (const lesson of [...topic.lessons, boss!]) {
        for (const item of lesson.items) {
          expect(item.promptUz).not.toMatch(/ingliz|Qaysi biri [A-Z]/i);
          const value = answer(item);
          expect(store.checkItem("guest", lesson.id, item.id, value)).toMatchObject({ ok: true, correct: true });
          if (item.type === "sentence_build" || item.type === "word_build") {
            expect(store.checkItem("guest", lesson.id, item.id, "другое")).toMatchObject({ ok: true, correct: false });
          }
        }
      }
    });
  });

  it("uses different matching examples to review the same colour", () => {
    const first = russian.topics[0]?.lessons[0]?.items[1];
    if (!first) throw new Error("expected the first lesson item");
    expect(first).toMatchObject({
      type: "listen_pick",
      speakText: "Найди красный фрукт.",
      correctOptionId: "red",
      promptUz: "Eshit va rangni top",
      review: { speakText: "Где красный цвет?" },
    });
    if (first.type === "listen_pick") {
      expect(first.options.find((o) => o.id === "red")?.speakText).toBe("Красное яблоко");
      expect(first.review?.options.find((o) => o.id === "red")?.speakText).toBe("Красная роза");
    }
  });

  it("accepts Cyrillic letters, including ё, without accepting an empty sentence", () => {
    expect(tokenizeSentence("«Моё» что-то, лётчик!")).toEqual(["Моё", "что-то", "лётчик"]);
    expect(tokenizeSentence("Let's play together!")).toEqual(["Let's", "play", "together"]);
  });
});
