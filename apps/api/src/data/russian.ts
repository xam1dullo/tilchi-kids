import type { CurriculumBank, GameItem, VocabWord, ChoiceOption } from "@tilchi-kids/domain";
import { deterministicScramble, tokenizeSentence } from "./lesson-tools";
import { russianWords } from "./russian-words";

const titles: Record<string, string> = {
  colors: "Цвета",
  animals: "Животные",
  numbers: "Числа",
  family: "Семья",
  fruits: "Фрукты",
  school: "Школа",
  food: "Еда",
  body: "Части тела",
  nature: "Природа",
  actions: "Приветствия и действия",
  clothes: "Одежда",
  home: "Дом",
  toys: "Игрушки",
  transport: "Транспорт",
  seasons: "Времена года и время",
  feelings: "Чувства",
  shapes: "Формы и размеры",
  vegetables: "Овощи",
  weather: "Погода",
  sea: "Морские животные",
  jobs: "Профессии",
  sports: "Спорт",
  city: "Город",
  kitchen: "Кухня",
};

const orchard: Record<string, string> = {
  "Red apple": "Красное яблоко",
  Blueberries: "Синие ягоды",
  "Yellow lemon": "Жёлтый лимон",
  "Blue fish": "Синяя рыба",
  "Yellow sun": "Жёлтое солнце",
  "Red rose": "Красная роза",
  "Red strawberry": "Красная клубника",
  "Blue butterfly": "Синяя бабочка",
  "Yellow chick": "Жёлтый цыплёнок",
  "Yellow banana": "Жёлтый банан",
  "Red cherries": "Красная черешня",
};

const instructions: Record<string, string> = {
  "c1-1": "Найди красный фрукт.",
  "c1-2": "Найди синий цвет.",
  "c1-3": "Найди жёлтый цвет.",
  "c1-transfer": "Найди что-нибудь красное.",
  "a1-3": "Найди птицу.",
  "a3-1": "Найди слона.",
};

// Use inflected forms in instructions. The dictionary's nominative form
// cannot simply be appended to «Найди», especially for feminine nouns.
const reviewPrompts: Record<string, string> = {
  "w-red": "Где красный цвет?",
  "w-blue": "Где синий цвет?",
  "w-yellow": "Где жёлтый цвет?",
  "w-green": "Найди зелёный цвет.",
  "w-white": "Где белый цвет?",
  "w-pink": "Найди розовый цвет.",
  "w-brown": "Где коричневый цвет?",
  "w-bird": "Где птица?",
  "w-horse": "Найди лошадь.",
  "w-frog": "Найди зелёную лягушку.",
  "w-elephant": "Где слон?",
  "w-lion": "Найди льва.",
  "w-three": "Найди число три.",
  "w-five": "Где пять?",
  "w-seven": "Найди число семь.",
  "w-eight": "Где восемь?",
  "w-father": "Где папа?",
  "w-grandma": "Где бабушка?",
  "w-brother": "Найди брата.",
  "w-aunt": "Где тётя?",
  "w-friend": "Найди друга.",
  "w-banana": "Найди банан.",
  "w-lemon": "Найди кислый лимон.",
  "w-strawberry": "Где клубника?",
  "w-blueberry": "Где черника?",
  "w-watermelon": "Найди арбуз.",
  "w-ruler": "Найди линейку.",
  "w-teacher": "Где учитель?",
  "w-notebook": "Найди тетрадь.",
  "w-eraser": "Где ластик?",
  "w-bread": "Где хлеб?",
  "w-water": "Найди воду.",
  "w-honey": "Найди сладкий мёд.",
  "w-juice": "Где сок?",
  "w-head": "Где голова?",
  "w-tooth": "Покажи зуб.",
  "w-moon": "Где луна?",
  "w-cloud": "Найди облако.",
  "w-thanks": "Скажи спасибо.",
  "w-goodbye": "Скажи пока.",
  "w-sleep": "Пора спать.",
  "w-dress": "Где платье?",
  "w-shoes": "Найди обувь.",
  "w-pants": "Где брюки?",
  "w-gloves": "Найди перчатки.",
  "w-window": "Где окно?",
  "w-chair": "Найди стул.",
  "w-kitchen": "Где кухня?",
  "w-kite": "Найди воздушного змея.",
  "w-train": "Где поезд?",
  "w-puzzle": "Найди пазл.",
  "w-truck": "Где грузовик?",
  "w-scooter": "Найди самокат.",
  "w-rocket": "Где ракета?",
  "w-helicopter": "Найди вертолёт.",
  "w-summer": "Где лето?",
  "w-autumn": "Где осень?",
  "w-morning": "Где утро?",
  "w-today": "Найди слово «сегодня».",
  "w-angry": "Кто сердитый?",
  "w-tired": "Кто уставший?",
  "w-excited": "Кто взволнован?",
  "w-funny": "Кто смешной?",
  "w-square": "Найди квадрат.",
  "w-diamond": "Где ромб?",
  "w-short": "Какой предмет низкий?",
  "w-tomato": "Где помидор?",
  "w-cucumber": "Найди огурец.",
  "w-pepper": "Где перец?",
  "w-cabbage": "Найди капусту.",
  "w-warm": "Сегодня тепло.",
  "w-rainy": "Сегодня дождливо.",
  "w-windy": "Сегодня ветрено.",
  "w-cloudy": "Сегодня облачно.",
  "w-dolphin": "Найди дельфина.",
  "w-octopus": "Где осьминог?",
  "w-seal": "Найди тюленя.",
  "w-nurse": "Где медсестра?",
  "w-pilot": "Найди пилота.",
  "w-driver": "Где водитель?",
  "w-singer": "Найди певца.",
  "w-goal": "Какой гол!",
  "w-swim": "Я умею плавать.",
  "w-skate": "Я люблю кататься на коньках.",
  "w-street": "Найди улицу.",
  "w-shop": "Где магазин?",
  "w-market": "Найди рынок.",
  "w-cinema": "Где кинотеатр?",
  "w-bowl": "Найди миску.",
  "w-teapot": "Где чайник?",
  "w-salt": "Передай соль, пожалуйста.",
};

function own(values: Record<string, string>, key: string): string | undefined {
  return Object.hasOwn(values, key) ? values[key] : undefined;
}

function localize(text: string) {
  return text.replaceAll("Ingliz", "Rus").replaceAll("ingliz", "rus");
}

function translateWord(source: VocabWord): VocabWord[] {
  const translation = Object.hasOwn(russianWords, source.id) ? russianWords[source.id] : undefined;
  if (!translation) return [];
  const [en, phoneticUz, exampleEn] = translation;
  return [
    {
      ...source,
      en,
      phoneticUz,
      exampleEn,
      uz: gloss(source.id, source.uz),
      audioEnUrl: null,
      sentenceAudioEnUrl: null,
    },
  ];
}

function gloss(id: string, original: string) {
  if (id === "w-ski") return "Changʻi";
  if (id === "w-hand") return "Kaft";
  if (id === "w-arm") return "Qoʻl";
  if (id === "w-short") return "Past";
  return original;
}

// The shared wire format names the target-language fields en/wordEn/etc.
export function russianBank(bank: CurriculumBank): CurriculumBank {
  const vocabulary = bank.vocabulary.flatMap(translateWord);
  const words = new Map(vocabulary.map((w) => [w.id, w]));
  const byEnglish = new Map(bank.vocabulary.map((w) => [w.en, words.get(w.id)]));

  function translateOptions(options: ChoiceOption[]) {
    return options.flatMap((option) => {
      const target = byEnglish.get(option.speakText);
      const speakText = target?.en ?? own(orchard, option.speakText);
      return speakText ? [{ ...option, label: target?.uz ?? option.label, speakText }] : [];
    });
  }

  function translateItem(item: GameItem): GameItem[] {
    const word = words.get(item.wordId);
    if (!word) return [];
    const promptUz = localize(item.promptUz);
    switch (item.type) {
      case "learn_card":
        return [
          {
            ...item,
            promptUz,
            wordEn: word.en,
            wordUz: word.uz,
            phoneticUz: word.phoneticUz,
            exampleEn: word.exampleEn,
            exampleUz: word.exampleUz,
          },
        ];
      case "picture_pick": {
        const options = translateOptions(item.options);
        if (options.length !== item.options.length) return [];
        return [{ ...item, promptUz: "Mos rasmni top", targetEn: word.en, options }];
      }
      case "listen_pick": {
        const options = translateOptions(item.options);
        if (options.length !== item.options.length) return [];
        const review = item.review && {
          speakText: reviewPrompts[word.id] ?? word.exampleEn,
          options: translateOptions(item.review.options),
        };
        if (review && review.options.length !== item.review?.options.length) return [];
        return [{ ...item, promptUz, speakText: own(instructions, item.id) ?? word.en, options, review }];
      }
      case "match_pair":
      case "memory_match": {
        const pairs = item.pairs.flatMap((pair) => {
          const target = byEnglish.get(pair.en);
          return target ? [{ ...pair, en: target.en, uz: target.uz }] : [];
        });
        return pairs.length === item.pairs.length ? [{ ...item, promptUz, pairs }] : [];
      }
      case "word_build": {
        const targetWord = word.en.toUpperCase();
        return [
          { ...item, promptUz, hintUz: word.uz, targetWord, letters: deterministicScramble([...targetWord], item.id) },
        ];
      }
      case "sentence_build": {
        const tokens = tokenizeSentence(word.exampleEn);
        return [
          {
            ...item,
            promptUz,
            hintUz: word.exampleUz,
            targetSentence: tokens.join(" "),
            words: deterministicScramble(tokens, item.id),
          },
        ];
      }
    }
  }

  // Publish only translated content, including when D1 contains additional English lessons.
  const topics = bank.topics.flatMap((topic) => {
    const titleEn = own(titles, topic.id.replace(/^topic-/, ""));
    if (!titleEn) return [];
    const lessons = topic.lessons.flatMap((lesson) => {
      const items = lesson.items.flatMap(translateItem);
      return items.length && items.length === lesson.items.length ? [{ ...lesson, items }] : [];
    });
    return lessons.length ? [{ ...topic, titleEn, descriptionUz: localize(topic.descriptionUz), lessons }] : [];
  });
  const available = new Set(topics.map((topic) => topic.id));
  return { topics, vocabulary: vocabulary.filter((word) => available.has(word.topicId)) };
}
