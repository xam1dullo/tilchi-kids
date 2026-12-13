import { expect, it } from "vitest";
import { CURRICULUM, VOCABULARY } from "@tilchi-kids/domain";
import { russianBank } from "./russian";
import { correctSeedCopy } from "./seed-copy";

it("refreshes stored seed text and cards while preserving edited translations", () => {
  const bank = structuredClone({ topics: CURRICULUM, vocabulary: VOCABULARY });
  const legacy = { exampleEn: "It is windy, hold your hat!", exampleUz: "Havo shamolli, shapkangni ushla!" };
  Object.assign(bank.vocabulary.find((w) => w.id === "w-windy")!, legacy, { sentenceAudioEnUrl: "old.mp3" });
  const card = bank.topics.flatMap((t) => t.lessons.flatMap((l) => l.items)).find((i) => i.id === "we2-intro")!;
  Object.assign(card, legacy);
  const pan = bank.vocabulary.find((w) => w.id === "w-pan")!;
  pan.phoneticUz = "pen";
  expect(correctSeedCopy(bank)).toEqual({ topics: CURRICULUM, vocabulary: VOCABULARY });
  const edited = bank.vocabulary.find((w) => w.id === "w-windy")!;
  edited.exampleUz = "Shamol esyapti. Shapkangni ushla!";
  expect(correctSeedCopy(bank).vocabulary.find((w) => w.id === edited.id)).toEqual(edited);
});

it("distinguishes readings and keeps body part hints specific to each course", () => {
  const english = { topics: CURRICULUM, vocabulary: VOCABULARY };
  const russian = russianBank(english);
  const readings = (bank: typeof english) => Object.fromEntries(bank.vocabulary.map((w) => [w.en, w.phoneticUz]));
  expect(readings(english)).toMatchObject({ Pan: "pan", Pen: "pen" });
  expect(readings(russian)).toMatchObject({ Друг: "druk", Снег: "snek", Грустный: "grusniy", Сердце: "sertse" });
  const body = (bank: typeof english) => bank.topics.flatMap((t) => t.lessons).find((l) => l.id === "body-2")!.items;
  expect(body(english)[1]).toMatchObject({ targetWord: "HAND", hintUz: "Qoʻl panjasi" });
  expect(body(russian)[1]).toMatchObject({ targetWord: "ЛАДОНЬ", hintUz: "Kaft" });
  expect(body(russian)[3]).toMatchObject({ targetWord: "РУКА", hintUz: "Qoʻl" });
});
