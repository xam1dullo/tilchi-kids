import { expect, it } from "vitest";
import type { VocabEntry } from "../../api";
import { stickerChoices } from "./stickerChoices";

it("offers a practice question even for the very first sticker", () => {
  const sticker = { id: "red", topicId: "colors", en: "Красный", uz: "Qizil" } as VocabEntry;
  const pool = [
    sticker,
    { ...sticker, id: "duplicate", en: "красный", uz: "Qip-qizil" },
    { ...sticker, id: "blue", en: "Синий", uz: "Koʻk" },
    { ...sticker, id: "sky", en: "Голубой", uz: "ko‘k" },
    { ...sticker, id: "pear", topicId: "fruit", en: "Груша", uz: "Nok" },
    { ...sticker, id: "green", en: "Зелёный", uz: "Yashil" },
  ];
  expect(stickerChoices(sticker, pool).map(w => w.id).sort()).toEqual(["blue", "green", "red"]);
  expect(pool[0]).toBe(sticker);
  expect(stickerChoices(sticker, [sticker])).toEqual([sticker]);
});
