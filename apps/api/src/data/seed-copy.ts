import { VOCABULARY, type CurriculumBank, type GameItem, type VocabWord } from "@tilchi-kids/domain";

// D1 inserts missing topics only. Match the old bundled copy exactly, including
// both halves of each example, to leave edited translations and lessons alone.
const oldExamples = new Map<string, [string, string]>([
  ["w-bread", ["Warm bread smells good.", "Issiq non mazali hid taratadi."]],
  ["w-snow", ["Cold snow falls in winter.", "Qishda sovuq qor yogʻadi."]],
  ["w-coat", ["My winter coat is warm.", "Qishki paltom issiq."]],
  ["w-socks", ["These socks are warm.", "Bu paypoqlar issiq."]],
  ["w-summer", ["Summer days are warm.", "Yoz kunlari issiq boʻladi."]],
  ["w-potato", ["We bake a warm potato.", "Biz issiq kartoshka pishiramiz."]],
  ["w-warm", ["The sun makes me warm.", "Quyosh meni isitadi."]],
  ["w-windy", ["It is windy, hold your hat!", "Havo shamolli, shapkangni ushla!"]],
]);
const seed = new Map(VOCABULARY.map((word) => [word.id, word]));

function gloss(en: string, uz: string) {
  if (en === "Hand" && uz === "Qoʻl") return seed.get("w-hand")!.uz;
  if (en === "Arm" && uz === "Bilak / Qoʻl") return seed.get("w-arm")!.uz;
  return uz;
}

function copy(id: string, en: string, source: Pick<VocabWord, "exampleUz" | "exampleEn" | "phoneticUz">) {
  const word = seed.get(id);
  if (!word || word.en !== en) return {};
  if (id === "w-pan" && source.phoneticUz === "pen") return { phoneticUz: word.phoneticUz };
  const old = oldExamples.get(id);
  if (old && source.exampleEn === old[0] && source.exampleUz === old[1]) {
    return { exampleEn: word.exampleEn, exampleUz: word.exampleUz };
  }
  return {};
}

function correctItem(item: GameItem): GameItem {
  if (item.type === "learn_card" && ["b2-intro", "cl3-intro", "we2-intro", "kt3-intro"].includes(item.id)) {
    return { ...item, wordUz: gloss(item.wordEn, item.wordUz), ...copy(item.wordId, item.wordEn, item) };
  }
  if (item.type === "word_build" && (item.id === "b2-1" || item.id === "b2-3")) {
    const word = seed.get(item.wordId);
    if (word?.en.toUpperCase() === item.targetWord) return { ...item, hintUz: gloss(word.en, item.hintUz) };
  }
  if (item.type === "match_pair" && (item.id === "b2-4" || item.id === "b3-4")) {
    return { ...item, pairs: item.pairs.map((pair) => ({ ...pair, uz: gloss(pair.en, pair.uz) })) };
  }
  if (item.type === "listen_pick" && (item.id === "b1-4" || item.id === "b3-3")) {
    const labels = (options: typeof item.options) => options.map((o) => ({ ...o, label: gloss(o.speakText, o.label) }));
    return {
      ...item,
      options: labels(item.options),
      review: item.review && { ...item.review, options: labels(item.review.options) },
    };
  }
  return item;
}

export function correctSeedCopy({ topics, vocabulary }: CurriculumBank): CurriculumBank {
  return {
    vocabulary: vocabulary.map((word) => {
      const patch = copy(word.id, word.en, word);
      const result = { ...word, ...patch, uz: seed.get(word.id)?.en === word.en ? gloss(word.en, word.uz) : word.uz };
      if (result.exampleEn !== word.exampleEn) delete result.sentenceAudioEnUrl;
      return result;
    }),
    topics: topics.map((topic) => ({
      ...topic,
      lessons: topic.lessons.map((lesson) => ({ ...lesson, items: lesson.items.map(correctItem) })),
    })),
  };
}
