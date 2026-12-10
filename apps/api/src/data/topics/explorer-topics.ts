import type { ChoiceOption, GameItem, MatchPair, Topic, VocabWord } from "../curriculum-types";

export const EXPLORER_VOCABULARY: VocabWord[] = [
  // 19. Weather (12)
  { id: "w-hot", en: "Hot", uz: "Issiq", phoneticUz: "hot", exampleEn: "It is hot in summer.", exampleUz: "Yozda havo issiq boʻladi.", visual: "🥵", topicId: "topic-weather", difficulty: 1, tags: ["weather", "adjective"] },
  { id: "w-cold", en: "Cold", uz: "Sovuq", phoneticUz: "kould", exampleEn: "It is cold today.", exampleUz: "Bugun havo sovuq.", visual: "🥶", topicId: "topic-weather", difficulty: 1, tags: ["weather", "adjective"] },
  { id: "w-warm", en: "Warm", uz: "Iliq", phoneticUz: "vorm", exampleEn: "The sun makes me warm.", exampleUz: "Quyosh meni isitadi.", visual: "🌡️", topicId: "topic-weather", difficulty: 2, tags: ["weather", "adjective"] },
  { id: "w-sunny", en: "Sunny", uz: "Quyoshli", phoneticUz: "sani", exampleEn: "It is sunny outside.", exampleUz: "Tashqarida havo quyoshli.", visual: "🌞", topicId: "topic-weather", difficulty: 1, tags: ["weather", "adjective"] },
  { id: "w-rainy", en: "Rainy", uz: "Yomgʻirli", phoneticUz: "reyni", exampleEn: "Today is a rainy day.", exampleUz: "Bugun yomgʻirli kun.", visual: "🌧️", topicId: "topic-weather", difficulty: 1, tags: ["weather", "adjective"] },
  { id: "w-windy", en: "Windy", uz: "Shamolli", phoneticUz: "vindi", exampleEn: "It is windy, hold your hat!", exampleUz: "Havo shamolli, shapkangni ushla!", visual: "🌬️", topicId: "topic-weather", difficulty: 2, tags: ["weather", "adjective"] },
  { id: "w-cloudy", en: "Cloudy", uz: "Bulutli", phoneticUz: "klaudi", exampleEn: "The sky is cloudy.", exampleUz: "Osmon bulutli.", visual: "🌥️", topicId: "topic-weather", difficulty: 2, tags: ["weather", "adjective"] },
  { id: "w-rainbow", en: "Rainbow", uz: "Kamalak", phoneticUz: "reynbou", exampleEn: "I see a rainbow.", exampleUz: "Men kamalakni koʻryapman.", visual: "🌈", topicId: "topic-weather", difficulty: 1, tags: ["weather", "noun"] },
  { id: "w-umbrella", en: "Umbrella", uz: "Soyabon", phoneticUz: "ambrela", exampleEn: "Open your umbrella.", exampleUz: "Soyaboningni och.", visual: "☂️", topicId: "topic-weather", difficulty: 2, tags: ["weather", "noun"] },
  { id: "w-storm", en: "Storm", uz: "Boʻron", phoneticUz: "storm", exampleEn: "Stay home in a storm.", exampleUz: "Boʻronda uyda qol.", visual: "⛈️", topicId: "topic-weather", difficulty: 3, tags: ["weather", "noun"] },
  { id: "w-thunder", en: "Thunder", uz: "Momaqaldiroq", phoneticUz: "tander", exampleEn: "I hear loud thunder.", exampleUz: "Kuchli momaqaldiroqni eshityapman.", visual: "🌩️", topicId: "topic-weather", difficulty: 3, tags: ["weather", "noun"] },
  { id: "w-fog", en: "Fog", uz: "Tuman", phoneticUz: "fog", exampleEn: "I cannot see in the fog.", exampleUz: "Tumanda hech narsani koʻrmayapman.", visual: "🌫️", topicId: "topic-weather", difficulty: 3, tags: ["weather", "noun"] },

  // 20. Sea Animals (11)
  { id: "w-whale", en: "Whale", uz: "Kit", phoneticUz: "veyl", exampleEn: "The whale is very big.", exampleUz: "Kit juda katta.", visual: "🐋", topicId: "topic-sea", difficulty: 1, tags: ["sea", "animal"] },
  { id: "w-dolphin", en: "Dolphin", uz: "Delfin", phoneticUz: "dolfin", exampleEn: "The dolphin jumps high.", exampleUz: "Delfin baland sakraydi.", visual: "🐬", topicId: "topic-sea", difficulty: 1, tags: ["sea", "animal"] },
  { id: "w-shark", en: "Shark", uz: "Akula", phoneticUz: "shark", exampleEn: "The shark has sharp teeth.", exampleUz: "Akulaning tishlari oʻtkir.", visual: "🦈", topicId: "topic-sea", difficulty: 1, tags: ["sea", "animal"] },
  { id: "w-octopus", en: "Octopus", uz: "Sakkizoyoq", phoneticUz: "oktopus", exampleEn: "An octopus has eight arms.", exampleUz: "Sakkizoyoqning sakkizta oyogʻi bor.", visual: "🐙", topicId: "topic-sea", difficulty: 2, tags: ["sea", "animal"] },
  { id: "w-crab", en: "Crab", uz: "Qisqichbaqa", phoneticUz: "kreb", exampleEn: "The crab walks sideways.", exampleUz: "Qisqichbaqa yonlama yuradi.", visual: "🦀", topicId: "topic-sea", difficulty: 2, tags: ["sea", "animal"] },
  { id: "w-turtle", en: "Turtle", uz: "Toshbaqa", phoneticUz: "tyortl", exampleEn: "The turtle swims slowly.", exampleUz: "Toshbaqa sekin suzadi.", visual: "🐢", topicId: "topic-sea", difficulty: 1, tags: ["sea", "animal"] },
  { id: "w-seal", en: "Seal", uz: "Tyulen", phoneticUz: "sil", exampleEn: "The seal plays with a ball.", exampleUz: "Tyulen koptok bilan oʻynaydi.", visual: "🦭", topicId: "topic-sea", difficulty: 2, tags: ["sea", "animal"] },
  { id: "w-jellyfish", en: "Jellyfish", uz: "Meduza", phoneticUz: "jelifish", exampleEn: "A jellyfish has no bones.", exampleUz: "Meduzaning suyagi yoʻq.", visual: "🪼", topicId: "topic-sea", difficulty: 3, tags: ["sea", "animal"] },
  { id: "w-shell", en: "Shell", uz: "Chigʻanoq", phoneticUz: "shel", exampleEn: "I found a pretty shell.", exampleUz: "Men chiroyli chigʻanoq topdim.", visual: "🐚", topicId: "topic-sea", difficulty: 2, tags: ["sea", "noun"] },
  { id: "w-shrimp", en: "Shrimp", uz: "Krevetka", phoneticUz: "shrimp", exampleEn: "The shrimp is small and pink.", exampleUz: "Krevetka kichik va pushti.", visual: "🦐", topicId: "topic-sea", difficulty: 3, tags: ["sea", "animal"] },
  { id: "w-penguin", en: "Penguin", uz: "Pingvin", phoneticUz: "pengvin", exampleEn: "The penguin swims in cold water.", exampleUz: "Pingvin sovuq suvda suzadi.", visual: "🐧", topicId: "topic-sea", difficulty: 1, tags: ["sea", "animal"] },

  // 21. Jobs (11)
  { id: "w-doctor", en: "Doctor", uz: "Shifokor", phoneticUz: "doktor", exampleEn: "The doctor helps sick people.", exampleUz: "Shifokor bemorlarga yordam beradi.", visual: "🩺", topicId: "topic-jobs", difficulty: 1, tags: ["jobs", "person"] },
  { id: "w-nurse", en: "Nurse", uz: "Hamshira", phoneticUz: "nyors", exampleEn: "The nurse gives me medicine.", exampleUz: "Hamshira menga dori beradi.", visual: "💉", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-cook", en: "Cook", uz: "Oshpaz", phoneticUz: "kuk", exampleEn: "The cook makes tasty plov.", exampleUz: "Oshpaz mazali palov pishiradi.", visual: "🧑‍🍳", topicId: "topic-jobs", difficulty: 1, tags: ["jobs", "person"] },
  { id: "w-driver", en: "Driver", uz: "Haydovchi", phoneticUz: "drayver", exampleEn: "The driver drives the bus.", exampleUz: "Haydovchi avtobusni boshqaradi.", visual: "🚍", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-pilot", en: "Pilot", uz: "Uchuvchi", phoneticUz: "paylot", exampleEn: "The pilot flies the plane.", exampleUz: "Uchuvchi samolyotni boshqaradi.", visual: "🧑‍✈️", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-farmer", en: "Farmer", uz: "Dehqon", phoneticUz: "farmer", exampleEn: "The farmer grows cotton.", exampleUz: "Dehqon paxta yetishtiradi.", visual: "🧑‍🌾", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-police", en: "Police officer", uz: "Politsiyachi", phoneticUz: "polis ofiser", exampleEn: "The police officer keeps us safe.", exampleUz: "Politsiyachi bizni himoya qiladi.", visual: "👮", topicId: "topic-jobs", difficulty: 3, tags: ["jobs", "person"] },
  { id: "w-firefighter", en: "Firefighter", uz: "Oʻt oʻchiruvchi", phoneticUz: "fayrfayter", exampleEn: "The firefighter is very brave.", exampleUz: "Oʻt oʻchiruvchi juda jasur.", visual: "🧑‍🚒", topicId: "topic-jobs", difficulty: 3, tags: ["jobs", "person"] },
  { id: "w-artist", en: "Artist", uz: "Rassom", phoneticUz: "artist", exampleEn: "The artist paints a picture.", exampleUz: "Rassom rasm chizadi.", visual: "🧑‍🎨", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-singer", en: "Singer", uz: "Xonanda", phoneticUz: "singer", exampleEn: "The singer sings a song.", exampleUz: "Xonanda qoʻshiq aytadi.", visual: "🧑‍🎤", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },
  { id: "w-builder", en: "Builder", uz: "Quruvchi", phoneticUz: "bilder", exampleEn: "The builder builds a house.", exampleUz: "Quruvchi uy quradi.", visual: "👷", topicId: "topic-jobs", difficulty: 2, tags: ["jobs", "person"] },

  // 22. Sports (11)
  { id: "w-football", en: "Football", uz: "Futbol", phoneticUz: "futbol", exampleEn: "We play football after school.", exampleUz: "Maktabdan keyin futbol oʻynaymiz.", visual: "⚽", topicId: "topic-sports", difficulty: 1, tags: ["sports", "noun"] },
  { id: "w-basketball", en: "Basketball", uz: "Basketbol", phoneticUz: "basketbol", exampleEn: "I play basketball with my brother.", exampleUz: "Men akam bilan basketbol oʻynayman.", visual: "🏀", topicId: "topic-sports", difficulty: 2, tags: ["sports", "noun"] },
  { id: "w-tennis", en: "Tennis", uz: "Tennis", phoneticUz: "tenis", exampleEn: "My sister plays tennis.", exampleUz: "Opam tennis oʻynaydi.", visual: "🎾", topicId: "topic-sports", difficulty: 1, tags: ["sports", "noun"] },
  { id: "w-swim", en: "Swim", uz: "Suzmoq", phoneticUz: "svim", exampleEn: "I can swim in the pool.", exampleUz: "Men hovuzda suza olaman.", visual: "🏊", topicId: "topic-sports", difficulty: 1, tags: ["sports", "verb"] },
  { id: "w-boxing", en: "Boxing", uz: "Boks", phoneticUz: "boksing", exampleEn: "My brother likes boxing.", exampleUz: "Akam boksni yaxshi koʻradi.", visual: "🥊", topicId: "topic-sports", difficulty: 2, tags: ["sports", "noun"] },
  { id: "w-skate", en: "Skate", uz: "Konkida uchmoq", phoneticUz: "skeyt", exampleEn: "We skate on the ice.", exampleUz: "Biz muz ustida konkida uchamiz.", visual: "⛸️", topicId: "topic-sports", difficulty: 2, tags: ["sports", "verb"] },
  { id: "w-ski", en: "Ski", uz: "Changʻida uchmoq", phoneticUz: "ski", exampleEn: "We ski in winter.", exampleUz: "Qishda changʻida uchamiz.", visual: "⛷️", topicId: "topic-sports", difficulty: 2, tags: ["sports", "verb"] },
  { id: "w-team", en: "Team", uz: "Jamoa", phoneticUz: "tim", exampleEn: "Our team is the best!", exampleUz: "Bizning jamoamiz eng zoʻri!", visual: "👥", topicId: "topic-sports", difficulty: 2, tags: ["sports", "noun"] },
  { id: "w-goal", en: "Goal", uz: "Gol", phoneticUz: "goul", exampleEn: "What a great goal!", exampleUz: "Qanday ajoyib gol!", visual: "🥅", topicId: "topic-sports", difficulty: 1, tags: ["sports", "noun"] },
  { id: "w-medal", en: "Medal", uz: "Medal", phoneticUz: "medl", exampleEn: "She wins a gold medal.", exampleUz: "U oltin medal yutib oladi.", visual: "🥇", topicId: "topic-sports", difficulty: 2, tags: ["sports", "noun"] },
  { id: "w-chess", en: "Chess", uz: "Shaxmat", phoneticUz: "ches", exampleEn: "Grandpa plays chess with me.", exampleUz: "Bobom men bilan shaxmat oʻynaydi.", visual: "♟️", topicId: "topic-sports", difficulty: 2, tags: ["sports", "noun"] },

  // 23. City (11)
  { id: "w-school", en: "School", uz: "Maktab", phoneticUz: "skul", exampleEn: "I go to school every day.", exampleUz: "Men har kuni maktabga boraman.", visual: "🏫", topicId: "topic-city", difficulty: 1, tags: ["city", "place"] },
  { id: "w-park", en: "Park", uz: "Park", phoneticUz: "park", exampleEn: "We play in the park.", exampleUz: "Biz parkda oʻynaymiz.", visual: "🎠", topicId: "topic-city", difficulty: 1, tags: ["city", "place"] },
  { id: "w-hospital", en: "Hospital", uz: "Kasalxona", phoneticUz: "hospitl", exampleEn: "The doctor works at the hospital.", exampleUz: "Shifokor kasalxonada ishlaydi.", visual: "🏥", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-shop", en: "Shop", uz: "Doʻkon", phoneticUz: "shop", exampleEn: "We buy bread at the shop.", exampleUz: "Biz doʻkondan non sotib olamiz.", visual: "🏪", topicId: "topic-city", difficulty: 1, tags: ["city", "place"] },
  { id: "w-bank", en: "Bank", uz: "Bank", phoneticUz: "benk", exampleEn: "Dad goes to the bank.", exampleUz: "Dadam bankka boradi.", visual: "🏦", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-library", en: "Library", uz: "Kutubxona", phoneticUz: "laybreri", exampleEn: "I read books at the library.", exampleUz: "Men kutubxonada kitob oʻqiyman.", visual: "📚", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-zoo", en: "Zoo", uz: "Hayvonot bogʻi", phoneticUz: "zu", exampleEn: "We see a zebra at the zoo.", exampleUz: "Hayvonot bogʻida zebrani koʻramiz.", visual: "🦓", topicId: "topic-city", difficulty: 1, tags: ["city", "place"] },
  { id: "w-street", en: "Street", uz: "Koʻcha", phoneticUz: "strit", exampleEn: "Hold my hand on the street.", exampleUz: "Koʻchada qoʻlimni ushlab tur.", visual: "🛣️", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-bridge", en: "Bridge", uz: "Koʻprik", phoneticUz: "brij", exampleEn: "The bridge is over the river.", exampleUz: "Koʻprik daryo ustida.", visual: "🌉", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-cinema", en: "Cinema", uz: "Kinoteatr", phoneticUz: "sinema", exampleEn: "We watch a film at the cinema.", exampleUz: "Kinoteatrda film koʻramiz.", visual: "🎬", topicId: "topic-city", difficulty: 2, tags: ["city", "place"] },
  { id: "w-market", en: "Market", uz: "Bozor", phoneticUz: "market", exampleEn: "Grandma buys fruit at the market.", exampleUz: "Buvim bozordan meva sotib oladi.", visual: "🛒", topicId: "topic-city", difficulty: 1, tags: ["city", "place"] },

  // 24. Kitchen (11)
  { id: "w-cup", en: "Cup", uz: "Piyola", phoneticUz: "kap", exampleEn: "I drink tea from a cup.", exampleUz: "Men piyolada choy ichaman.", visual: "☕", topicId: "topic-kitchen", difficulty: 1, tags: ["kitchen", "noun"] },
  { id: "w-plate", en: "Plate", uz: "Likopcha", phoneticUz: "pleyt", exampleEn: "Put the bread on the plate.", exampleUz: "Nonni likopchaga qoʻy.", visual: "🍽️", topicId: "topic-kitchen", difficulty: 1, tags: ["kitchen", "noun"] },
  { id: "w-spoon", en: "Spoon", uz: "Qoshiq", phoneticUz: "spun", exampleEn: "I eat soup with a spoon.", exampleUz: "Men shoʻrvani qoshiq bilan ichaman.", visual: "🥄", topicId: "topic-kitchen", difficulty: 1, tags: ["kitchen", "noun"] },
  { id: "w-fork", en: "Fork", uz: "Sanchqi", phoneticUz: "fork", exampleEn: "Use a fork for salad.", exampleUz: "Salat uchun sanchqi ishlat.", visual: "🍴", topicId: "topic-kitchen", difficulty: 2, tags: ["kitchen", "noun"] },
  { id: "w-knife", en: "Knife", uz: "Pichoq", phoneticUz: "nayf", exampleEn: "Only grown-ups use a sharp knife.", exampleUz: "Oʻtkir pichoqni faqat kattalar ishlatadi.", visual: "🔪", topicId: "topic-kitchen", difficulty: 2, tags: ["kitchen", "noun"] },
  { id: "w-bowl", en: "Bowl", uz: "Kosa", phoneticUz: "boul", exampleEn: "The soup is in a bowl.", exampleUz: "Shoʻrva kosada.", visual: "🥣", topicId: "topic-kitchen", difficulty: 1, tags: ["kitchen", "noun"] },
  { id: "w-teapot", en: "Teapot", uz: "Choynak", phoneticUz: "tipot", exampleEn: "The teapot is hot.", exampleUz: "Choynak issiq.", visual: "🫖", topicId: "topic-kitchen", difficulty: 2, tags: ["kitchen", "noun"] },
  { id: "w-pan", en: "Pan", uz: "Tova", phoneticUz: "pen", exampleEn: "Mom fries eggs in a pan.", exampleUz: "Onam tovada tuxum qovuradi.", visual: "🍳", topicId: "topic-kitchen", difficulty: 2, tags: ["kitchen", "noun"] },
  { id: "w-salt", en: "Salt", uz: "Tuz", phoneticUz: "solt", exampleEn: "Pass me the salt, please.", exampleUz: "Tuzni uzatib yuboring, iltimos.", visual: "🧂", topicId: "topic-kitchen", difficulty: 2, tags: ["kitchen", "noun"] },
  { id: "w-jar", en: "Jar", uz: "Banka", phoneticUz: "jar", exampleEn: "The jam is in a glass jar.", exampleUz: "Murabbo shisha bankada.", visual: "🫙", topicId: "topic-kitchen", difficulty: 3, tags: ["kitchen", "noun"] },
  { id: "w-butter", en: "Butter", uz: "Sariyogʻ", phoneticUz: "bater", exampleEn: "I put butter on my bread.", exampleUz: "Nonimga sariyogʻ surtaman.", visual: "🧈", topicId: "topic-kitchen", difficulty: 3, tags: ["kitchen", "food"] },
];

function word(wordId: string): VocabWord {
  const w = EXPLORER_VOCABULARY.find((entry) => entry.id === wordId);
  if (!w) throw new Error(`Missing vocabulary word: ${wordId}`);
  return w;
}

// Deterministic scramble: odd positions first, then even (never the original order for 2+ distinct items).
function scramble<T>(items: T[]): T[] {
  return [...items.filter((_, i) => i % 2 === 1), ...items.filter((_, i) => i % 2 === 0)];
}

function option(wordId: string): ChoiceOption {
  const w = word(wordId);
  return { id: w.id.slice(2), label: w.uz, visual: w.visual, speakText: w.en };
}

function pair(wordId: string): MatchPair {
  const w = word(wordId);
  return { id: w.id, en: w.en, uz: w.uz, visual: w.visual };
}

function learnCard(wordId: string, id: string, promptUz: string): GameItem {
  const w = word(wordId);
  return {
    id,
    wordId,
    type: "learn_card",
    promptUz,
    wordEn: w.en,
    wordUz: w.uz,
    phoneticUz: w.phoneticUz,
    exampleEn: w.exampleEn,
    exampleUz: w.exampleUz,
    visual: w.visual,
  };
}

function pick(id: string, wordId: string, optionIds: string[]): GameItem {
  return {
    id,
    wordId,
    type: "picture_pick",
    promptUz: `Qaysi biri ${word(wordId).en}?`,
    targetEn: word(wordId).en,
    options: optionIds.map(option),
    correctOptionId: wordId.slice(2),
  };
}

function listen(
  id: string,
  wordId: string,
  promptUz: string,
  hintUz: string,
  optionIds: string[],
  reviewSpeak: string,
  reviewIds: string[],
): GameItem {
  return {
    id,
    wordId,
    type: "listen_pick",
    promptUz,
    speakText: word(wordId).en,
    hintUz,
    options: optionIds.map(option),
    review: { speakText: reviewSpeak, options: reviewIds.map(option) },
    correctOptionId: wordId.slice(2),
  };
}

function build(id: string, wordId: string): GameItem {
  const w = word(wordId);
  const letters = w.en.toUpperCase().split("");
  return {
    id,
    wordId,
    type: "word_build",
    promptUz: "Harflardan soʻz yigʻing",
    hintUz: w.uz,
    visual: w.visual,
    targetWord: letters.join(""),
    letters: scramble(letters),
  };
}

function sentence(id: string, wordId: string): GameItem {
  const w = word(wordId);
  const tokens = w.exampleEn
    .split(/\s+/)
    .map((token) => token.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, ""))
    .filter(Boolean);
  return {
    id,
    wordId,
    type: "sentence_build",
    promptUz: "Gapni soʻzlardan yigʻing",
    hintUz: w.exampleUz,
    visual: w.visual,
    targetSentence: tokens.join(" "),
    // Lowercase the leading capital so it does not give away the first word (grading is case-insensitive).
    words: scramble(tokens.map((token, i) => (i === 0 && token !== "I" ? token.toLowerCase() : token))),
  };
}

function match(id: string, wordId: string, promptUz: string, pairIds: string[]): GameItem {
  return { id, wordId, type: "match_pair", promptUz, pairs: pairIds.map(pair) };
}

function memory(id: string, wordId: string, pairIds: string[]): GameItem {
  return {
    id,
    wordId,
    type: "memory_match",
    promptUz: "Xotira oʻyini: juftlarni toping!",
    pairs: pairIds.map(pair),
  };
}

export const EXPLORER_TOPICS: Topic[] = [
  // 19. OB-HAVO
  {
    id: "topic-weather",
    order: 19,
    titleUz: "Ob-havo",
    titleEn: "Weather",
    descriptionUz: "Quyoshli, yomgʻirli va shamolli kunlar haqida soʻzlar",
    artUrl: "/art/orchard.webp",
    lessons: [
      {
        id: "weather-1",
        topicId: "topic-weather",
        order: 1,
        titleUz: "Issiq va sovuq",
        gameType: "picture_pick",
        items: [
          learnCard("w-hot", "we1-intro", "Bugun havo qanday?"),
          pick("we1-1", "w-hot", ["w-cold", "w-hot", "w-rainy"]),
          pick("we1-2", "w-cold", ["w-hot", "w-sunny", "w-cold", "w-rainy"]),
          listen("we1-3", "w-warm", "Eshit va ob-havoni top", "Kurtkasiz yursa boʻladigan yoqimli havo.", ["w-warm", "w-cold", "w-sunny"], "It is warm today.", ["w-rainy", "w-warm", "w-windy"]),
          build("we1-4", "w-sunny"),
          listen("we1-5", "w-rainy", "Eshit va ob-havoni top", "Tashqarida tomchilar tushyapti.", ["w-sunny", "w-rainy", "w-hot"], "It is rainy today.", ["w-rainy", "w-cold", "w-warm"]),
        ],
      },
      {
        id: "weather-2",
        topicId: "topic-weather",
        order: 2,
        titleUz: "Shamol va boʻron",
        gameType: "listen_pick",
        items: [
          learnCard("w-windy", "we2-intro", "Osmonga qaraymiz!"),
          listen("we2-1", "w-windy", "Eshit va ob-havoni top", "Daraxtlar chayqalyapti.", ["w-cloudy", "w-windy", "w-sunny"], "It is windy today.", ["w-windy", "w-rainy", "w-cold"]),
          listen("we2-2", "w-cloudy", "Eshit va ob-havoni top", "Quyosh koʻrinmayapti, osmon kulrang.", ["w-cloudy", "w-storm", "w-hot"], "It is cloudy today.", ["w-warm", "w-windy", "w-cloudy"]),
          build("we2-3", "w-fog"),
          pick("we2-4", "w-storm", ["w-storm", "w-rainy", "w-windy", "w-fog"]),
          sentence("we2-5", "w-thunder"),
        ],
      },
      {
        id: "weather-3",
        topicId: "topic-weather",
        order: 3,
        titleUz: "Kamalak va soyabon",
        gameType: "sentence_build",
        items: [
          learnCard("w-rainbow", "we3-intro", "Yomgʻirdan keyin osmonda nima chiqadi?"),
          build("we3-1", "w-rainbow"),
          sentence("we3-2", "w-rainbow"),
          pick("we3-3", "w-umbrella", ["w-rainbow", "w-umbrella", "w-thunder"]),
          sentence("we3-4", "w-umbrella"),
          memory("we3-5", "w-thunder", ["w-thunder", "w-fog", "w-rainbow", "w-umbrella"]),
        ],
      },
    ],
  },

  // 20. DENGIZ JONIVORLARI
  {
    id: "topic-sea",
    order: 20,
    titleUz: "Dengiz jonivorlari",
    titleEn: "Sea Animals",
    descriptionUz: "Dengiz va okeanda yashovchi jonivorlar",
    artUrl: "/art/unit-animals.jpg",
    lessons: [
      {
        id: "sea-1",
        topicId: "topic-sea",
        order: 1,
        titleUz: "Katta dengiz",
        gameType: "picture_pick",
        items: [
          learnCard("w-whale", "oc1-intro", "Dengizga shoʻngʻiymiz!"),
          pick("oc1-1", "w-whale", ["w-whale", "w-dolphin", "w-shark", "w-crab"]),
          build("oc1-2", "w-shark"),
          listen("oc1-3", "w-dolphin", "Eshit va jonivorni top", "Juda aqlli, suvdan sakrab chiqadi.", ["w-shark", "w-dolphin", "w-whale"], "Find the dolphin.", ["w-dolphin", "w-turtle", "w-seal"]),
          pick("oc1-4", "w-turtle", ["w-crab", "w-penguin", "w-turtle"]),
        ],
      },
      {
        id: "sea-2",
        topicId: "topic-sea",
        order: 2,
        titleUz: "Qirgʻoqda",
        gameType: "word_build",
        items: [
          learnCard("w-crab", "oc2-intro", "Qumda kim yuribdi?"),
          build("oc2-1", "w-crab"),
          build("oc2-2", "w-shell"),
          listen("oc2-3", "w-octopus", "Eshit va jonivorni top", "Uning sakkizta oyogʻi bor.", ["w-octopus", "w-jellyfish", "w-crab"], "Find the octopus.", ["w-shell", "w-octopus", "w-shrimp"]),
          pick("oc2-4", "w-shrimp", ["w-shrimp", "w-shell", "w-crab"]),
          match("oc2-5", "w-crab", "Dengiz jonivorlarini juftlang", ["w-crab", "w-shell", "w-shrimp", "w-octopus"]),
        ],
      },
      {
        id: "sea-3",
        topicId: "topic-sea",
        order: 3,
        titleUz: "Sovuq suvlar",
        gameType: "memory_match",
        items: [
          learnCard("w-penguin", "oc3-intro", "Muzli dengiz doʻstlari"),
          pick("oc3-1", "w-penguin", ["w-seal", "w-penguin", "w-whale"]),
          listen("oc3-2", "w-seal", "Eshit va jonivorni top", "Muz ustida yotadi, koptok bilan oʻynaydi.", ["w-penguin", "w-seal", "w-turtle"], "Find the seal.", ["w-seal", "w-shark", "w-jellyfish"]),
          pick("oc3-3", "w-jellyfish", ["w-octopus", "w-shrimp", "w-jellyfish"]),
          sentence("oc3-4", "w-whale"),
          memory("oc3-5", "w-penguin", ["w-penguin", "w-seal", "w-whale", "w-jellyfish"]),
        ],
      },
    ],
  },

  // 21. KASBLAR
  {
    id: "topic-jobs",
    order: 21,
    titleUz: "Kasblar",
    titleEn: "Jobs",
    descriptionUz: "Odamlar qanday ishlaydi: shifokor, oshpaz, uchuvchi",
    artUrl: "/art/unit-school.jpg",
    lessons: [
      {
        id: "jobs-1",
        topicId: "topic-jobs",
        order: 1,
        titleUz: "Yordamchi kasblar",
        gameType: "picture_pick",
        items: [
          learnCard("w-doctor", "jb1-intro", "Kim boʻlishni xohlaysan?"),
          pick("jb1-1", "w-doctor", ["w-nurse", "w-doctor", "w-cook"]),
          listen("jb1-2", "w-nurse", "Eshit va kasbni top", "Kasalxonada bemorlarga ukol qiladi.", ["w-doctor", "w-nurse", "w-builder"], "Find the nurse.", ["w-farmer", "w-artist", "w-nurse"]),
          build("jb1-3", "w-cook"),
          pick("jb1-4", "w-firefighter", ["w-firefighter", "w-police", "w-pilot"]),
        ],
      },
      {
        id: "jobs-2",
        topicId: "topic-jobs",
        order: 2,
        titleUz: "Yoʻlda va osmonda",
        gameType: "listen_pick",
        items: [
          learnCard("w-pilot", "jb2-intro", "Transportni kim boshqaradi?"),
          listen("jb2-1", "w-pilot", "Eshit va kasbni top", "Samolyotni osmonda boshqaradi.", ["w-driver", "w-pilot", "w-singer"], "Find the pilot.", ["w-pilot", "w-cook", "w-farmer"]),
          listen("jb2-2", "w-driver", "Eshit va kasbni top", "Avtobus yoki taksini boshqaradi.", ["w-driver", "w-police", "w-artist"], "Find the driver.", ["w-builder", "w-driver", "w-nurse"]),
          pick("jb2-3", "w-police", ["w-police", "w-firefighter", "w-doctor", "w-driver"]),
          sentence("jb2-4", "w-police"),
          match("jb2-5", "w-pilot", "Kasblarni juftlang", ["w-pilot", "w-driver", "w-police", "w-firefighter"]),
        ],
      },
      {
        id: "jobs-3",
        topicId: "topic-jobs",
        order: 3,
        titleUz: "Ijodkor va mehnatkash",
        gameType: "word_build",
        items: [
          learnCard("w-artist", "jb3-intro", "Rasm, qoʻshiq va mehnat"),
          build("jb3-1", "w-farmer"),
          build("jb3-2", "w-artist"),
          listen("jb3-3", "w-singer", "Eshit va kasbni top", "Sahnada qoʻshiq aytadi.", ["w-artist", "w-singer", "w-cook"], "Find the singer.", ["w-singer", "w-builder", "w-pilot"]),
          sentence("jb3-4", "w-builder"),
          memory("jb3-5", "w-farmer", ["w-farmer", "w-artist", "w-singer", "w-builder"]),
        ],
      },
    ],
  },

  // 22. SPORT
  {
    id: "topic-sports",
    order: 22,
    titleUz: "Sport",
    titleEn: "Sports",
    descriptionUz: "Sevimli sport turlari va oʻyinlar",
    artUrl: "/art/trophy-win.jpg",
    lessons: [
      {
        id: "sports-1",
        topicId: "topic-sports",
        order: 1,
        titleUz: "Toʻp oʻyinlari",
        gameType: "picture_pick",
        items: [
          learnCard("w-football", "sp1-intro", "Toʻp bilan oʻynaymiz!"),
          pick("sp1-1", "w-football", ["w-basketball", "w-football", "w-tennis"]),
          pick("sp1-2", "w-basketball", ["w-tennis", "w-chess", "w-basketball", "w-football"]),
          build("sp1-3", "w-tennis"),
          listen("sp1-4", "w-goal", "Eshit va toʻgʻri rasmni top", "Toʻp darvozaga kirdi!", ["w-goal", "w-team", "w-medal"], "What a goal!", ["w-medal", "w-goal", "w-chess"]),
        ],
      },
      {
        id: "sports-2",
        topicId: "topic-sports",
        order: 2,
        titleUz: "Suvda va muzda",
        gameType: "listen_pick",
        items: [
          learnCard("w-swim", "sp2-intro", "Hovuz va muz maydoni"),
          listen("sp2-1", "w-swim", "Eshit va sport turini top", "Hovuzda qoʻl va oyoq bilan harakat qilamiz.", ["w-ski", "w-swim", "w-skate"], "I can swim.", ["w-swim", "w-boxing", "w-tennis"]),
          listen("sp2-2", "w-skate", "Eshit va sport turini top", "Muz ustida maxsus poyabzalda sirpanamiz.", ["w-skate", "w-ski", "w-football"], "We skate on the ice.", ["w-chess", "w-skate", "w-swim"]),
          build("sp2-3", "w-ski"),
          sentence("sp2-4", "w-ski"),
          match("sp2-5", "w-swim", "Sport turlarini juftlang", ["w-swim", "w-skate", "w-ski", "w-boxing"]),
        ],
      },
      {
        id: "sports-3",
        topicId: "topic-sports",
        order: 3,
        titleUz: "Gʻoliblar",
        gameType: "sentence_build",
        items: [
          learnCard("w-medal", "sp3-intro", "Gʻolib oltin medal oladi!"),
          pick("sp3-1", "w-boxing", ["w-boxing", "w-chess", "w-medal"]),
          build("sp3-2", "w-chess"),
          sentence("sp3-3", "w-team"),
          sentence("sp3-4", "w-medal"),
          memory("sp3-5", "w-goal", ["w-goal", "w-team", "w-medal", "w-football"]),
        ],
      },
    ],
  },

  // 23. SHAHAR
  {
    id: "topic-city",
    order: 23,
    titleUz: "Shahar",
    titleEn: "City",
    descriptionUz: "Shahardagi joylar: maktab, park, doʻkon va boshqalar",
    artUrl: "/art/tilchi-mascot.jpg",
    lessons: [
      {
        id: "city-1",
        topicId: "topic-city",
        order: 1,
        titleUz: "Mening koʻcham",
        gameType: "picture_pick",
        items: [
          learnCard("w-school", "ct1-intro", "Shahar boʻylab sayr qilamiz!"),
          pick("ct1-1", "w-school", ["w-shop", "w-school", "w-hospital"]),
          build("ct1-2", "w-park"),
          listen("ct1-3", "w-street", "Eshit va joyni top", "Mashinalar va odamlar yuradigan yoʻl.", ["w-bridge", "w-street", "w-park"], "Find the street.", ["w-street", "w-zoo", "w-bank"]),
          pick("ct1-4", "w-bridge", ["w-bridge", "w-street", "w-cinema", "w-market"]),
        ],
      },
      {
        id: "city-2",
        topicId: "topic-city",
        order: 2,
        titleUz: "Xarid va yordam",
        gameType: "listen_pick",
        items: [
          learnCard("w-shop", "ct2-intro", "Qayerdan nima olamiz?"),
          listen("ct2-1", "w-shop", "Eshit va joyni top", "Bu yerdan non va sut sotib olamiz.", ["w-bank", "w-hospital", "w-shop"], "Find the shop.", ["w-shop", "w-school", "w-library"]),
          listen("ct2-2", "w-market", "Eshit va joyni top", "Dehqonlar meva va sabzavot sotadi.", ["w-market", "w-hospital", "w-zoo"], "Find the market.", ["w-cinema", "w-market", "w-park"]),
          build("ct2-3", "w-bank"),
          sentence("ct2-4", "w-hospital"),
          match("ct2-5", "w-shop", "Joylarni juftlang", ["w-shop", "w-school", "w-bank", "w-hospital"]),
        ],
      },
      {
        id: "city-3",
        topicId: "topic-city",
        order: 3,
        titleUz: "Dam olish joylari",
        gameType: "memory_match",
        items: [
          learnCard("w-zoo", "ct3-intro", "Dam olish kuni qayerga boramiz?"),
          build("ct3-1", "w-zoo"),
          pick("ct3-2", "w-library", ["w-library", "w-cinema", "w-school"]),
          listen("ct3-3", "w-cinema", "Eshit va joyni top", "Katta ekranda multfilm koʻramiz.", ["w-park", "w-cinema", "w-library"], "Find the cinema.", ["w-cinema", "w-bridge", "w-zoo"]),
          sentence("ct3-4", "w-zoo"),
          memory("ct3-5", "w-library", ["w-zoo", "w-park", "w-cinema", "w-library"]),
        ],
      },
    ],
  },

  // 24. OSHXONA
  {
    id: "topic-kitchen",
    order: 24,
    titleUz: "Oshxona",
    titleEn: "Kitchen",
    descriptionUz: "Oshxonadagi idishlar va buyumlar",
    artUrl: "/art/unit-fruits.jpg",
    lessons: [
      {
        id: "kitchen-1",
        topicId: "topic-kitchen",
        order: 1,
        titleUz: "Dasturxon",
        gameType: "picture_pick",
        items: [
          learnCard("w-cup", "kt1-intro", "Dasturxonga nima qoʻyamiz?"),
          pick("kt1-1", "w-cup", ["w-cup", "w-bowl", "w-teapot"]),
          pick("kt1-2", "w-plate", ["w-spoon", "w-plate", "w-fork", "w-cup"]),
          build("kt1-3", "w-spoon"),
          listen("kt1-4", "w-bowl", "Eshit va idishni top", "Shoʻrva quyiladigan chuqur idish.", ["w-plate", "w-bowl", "w-jar"], "Find the bowl.", ["w-bowl", "w-cup", "w-salt"]),
        ],
      },
      {
        id: "kitchen-2",
        topicId: "topic-kitchen",
        order: 2,
        titleUz: "Qoshiq va sanchqi",
        gameType: "word_build",
        items: [
          learnCard("w-fork", "kt2-intro", "Ovqatlanish buyumlari"),
          build("kt2-1", "w-fork"),
          build("kt2-2", "w-knife"),
          listen("kt2-3", "w-teapot", "Eshit va idishni top", "Choy damlaydigan idish.", ["w-teapot", "w-cup", "w-pan"], "Find the teapot.", ["w-jar", "w-teapot", "w-spoon"]),
          sentence("kt2-4", "w-spoon"),
          match("kt2-5", "w-fork", "Idishlarni juftlang", ["w-fork", "w-knife", "w-spoon", "w-plate"]),
        ],
      },
      {
        id: "kitchen-3",
        topicId: "topic-kitchen",
        order: 3,
        titleUz: "Nonushta tayyorlaymiz",
        gameType: "sentence_build",
        items: [
          learnCard("w-pan", "kt3-intro", "Oshxonada nonushta qilamiz!"),
          pick("kt3-1", "w-pan", ["w-pan", "w-butter", "w-salt"]),
          listen("kt3-2", "w-salt", "Eshit va toʻgʻri rasmni top", "Ovqatga solinadigan oq va shoʻr narsa.", ["w-salt", "w-jar", "w-butter"], "Pass the salt.", ["w-butter", "w-salt", "w-pan"]),
          build("kt3-3", "w-jar"),
          sentence("kt3-4", "w-butter"),
          memory("kt3-5", "w-butter", ["w-butter", "w-salt", "w-jar", "w-pan"]),
        ],
      },
    ],
  },
];
