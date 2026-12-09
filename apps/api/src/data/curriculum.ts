export type GameType =
  | "learn_card"
  | "picture_pick"
  | "listen_pick"
  | "match_pair"
  | "word_build";

export type ChoiceOption = {
  id: string;
  label: string;
  visual: string;
  speakText: string;
};

export type MatchPair = {
  id: string;
  en: string;
  uz: string;
  visual: string;
};

export type VocabWord = {
  id: string;
  en: string;
  uz: string;
  phoneticUz: string;
  exampleEn: string;
  exampleUz: string;
  visual: string;
  topicId: string;
};

export type GameItem =
  | {
      id: string;
      wordId: string;
      type: "learn_card";
      promptUz: string;
      wordEn: string;
      wordUz: string;
      phoneticUz: string;
      exampleEn: string;
      exampleUz: string;
      visual: string;
    }
  | {
      id: string;
      wordId: string;
      type: "picture_pick";
      promptUz: string;
      targetEn: string;
      options: ChoiceOption[];
      correctOptionId: string;
    }
  | {
      id: string;
      wordId: string;
      type: "listen_pick";
      promptUz: string;
      speakText: string;
      hintUz?: string;
      options: ChoiceOption[];
      review?: { speakText: string; options: ChoiceOption[] };
      correctOptionId: string;
    }
  | {
      id: string;
      wordId: string;
      type: "match_pair";
      promptUz: string;
      pairs: MatchPair[];
    }
  | {
      id: string;
      wordId: string;
      type: "word_build";
      promptUz: string;
      hintUz: string;
      visual: string;
      targetWord: string;
      letters: string[];
    };

export type Lesson = {
  id: string;
  topicId: string;
  order: number;
  titleUz: string;
  gameType: GameType;
  items: GameItem[];
};

export type Topic = {
  id: string;
  order: number;
  titleUz: string;
  titleEn: string;
  descriptionUz: string;
  artUrl: string;
  lessons: Lesson[];
};

export const VOCABULARY: VocabWord[] = [
  // 1. Colors (8)
  { id: "w-red", en: "Red", uz: "Qizil", phoneticUz: "red", exampleEn: "This is a red apple.", exampleUz: "Bu qizil olma.", visual: "🔴", topicId: "topic-colors" },
  { id: "w-blue", en: "Blue", uz: "Koʻk", phoneticUz: "blu", exampleEn: "The sky is blue.", exampleUz: "Osmon koʻk.", visual: "🔵", topicId: "topic-colors" },
  { id: "w-green", en: "Green", uz: "Yashil", phoneticUz: "grin", exampleEn: "The grass is green.", exampleUz: "Maysa yashil.", visual: "🟢", topicId: "topic-colors" },
  { id: "w-yellow", en: "Yellow", uz: "Sariq", phoneticUz: "yellou", exampleEn: "The sun is yellow.", exampleUz: "Quyosh sariq.", visual: "🟡", topicId: "topic-colors" },
  { id: "w-orange", en: "Orange", uz: "Toʻq sariq", phoneticUz: "orinj", exampleEn: "The carrot is orange.", exampleUz: "Sabzi toʻq sariq.", visual: "🟠", topicId: "topic-colors" },
  { id: "w-purple", en: "Purple", uz: "Binafsha", phoneticUz: "pyorpl", exampleEn: "I like purple grapes.", exampleUz: "Men binafsha uzumni yaxshi koʻraman.", visual: "🟣", topicId: "topic-colors" },
  { id: "w-pink", en: "Pink", uz: "Pushti", phoneticUz: "pink", exampleEn: "The flower is pink.", exampleUz: "Gul pushti rangda.", visual: "🩷", topicId: "topic-colors" },
  { id: "w-white", en: "White", uz: "Oq", phoneticUz: "vayt", exampleEn: "Snow is white.", exampleUz: "Qor oq.", visual: "⚪", topicId: "topic-colors" },

  // 2. Animals (8)
  { id: "w-cat", en: "Cat", uz: "Mushuk", phoneticUz: "ket", exampleEn: "My cat is very cute.", exampleUz: "Mening mushugim juda yoqimtoy.", visual: "🐱", topicId: "topic-animals" },
  { id: "w-dog", en: "Dog", uz: "It", phoneticUz: "dog", exampleEn: "The dog likes to play.", exampleUz: "It oʻynashni yaxshi koʻradi.", visual: "🐶", topicId: "topic-animals" },
  { id: "w-bird", en: "Bird", uz: "Qush", phoneticUz: "byord", exampleEn: "A blue bird can fly.", exampleUz: "Koʻk qush ucha oladi.", visual: "🐦", topicId: "topic-animals" },
  { id: "w-fish", en: "Fish", uz: "Baliq", phoneticUz: "fish", exampleEn: "Fish swim in water.", exampleUz: "Baliq suvda suzadi.", visual: "🐟", topicId: "topic-animals" },
  { id: "w-lion", en: "Lion", uz: "Sher", phoneticUz: "layon", exampleEn: "The lion is strong.", exampleUz: "Sher kuchli.", visual: "🦁", topicId: "topic-animals" },
  { id: "w-rabbit", en: "Rabbit", uz: "Quyon", phoneticUz: "rebit", exampleEn: "The rabbit jumps fast.", exampleUz: "Quyon tez sakraydi.", visual: "🐰", topicId: "topic-animals" },
  { id: "w-elephant", en: "Elephant", uz: "Fil", phoneticUz: "elefant", exampleEn: "The elephant is big.", exampleUz: "Fil katta.", visual: "🐘", topicId: "topic-animals" },
  { id: "w-duck", en: "Duck", uz: "Oʻrdak", phoneticUz: "dak", exampleEn: "The yellow duck swims.", exampleUz: "Sariq oʻrdak suzadi.", visual: "🦆", topicId: "topic-animals" },

  // 3. Numbers (8)
  { id: "w-one", en: "One", uz: "Bir", phoneticUz: "van", exampleEn: "I have one ball.", exampleUz: "Menda bitta koptok bor.", visual: "1️⃣", topicId: "topic-numbers" },
  { id: "w-two", en: "Two", uz: "Ikki", phoneticUz: "tu", exampleEn: "I have two hands.", exampleUz: "Mening ikkita qoʻlim bor.", visual: "2️⃣", topicId: "topic-numbers" },
  { id: "w-three", en: "Three", uz: "Uch", phoneticUz: "sri", exampleEn: "I see three stars.", exampleUz: "Men uchta yulduz koʻryapman.", visual: "3️⃣", topicId: "topic-numbers" },
  { id: "w-four", en: "Four", uz: "Toʻrt", phoneticUz: "for", exampleEn: "A cat has four legs.", exampleUz: "Mushukning toʻrtta oyogʻi bor.", visual: "4️⃣", topicId: "topic-numbers" },
  { id: "w-five", en: "Five", uz: "Besh", phoneticUz: "fayv", exampleEn: "Give me high five!", exampleUz: "Besh tashla!", visual: "5️⃣", topicId: "topic-numbers" },
  { id: "w-six", en: "Six", uz: "Olti", phoneticUz: "siks", exampleEn: "There are six apples.", exampleUz: "Bu yerda oltita olma bor.", visual: "6️⃣", topicId: "topic-numbers" },
  { id: "w-eight", en: "Eight", uz: "Sakkiz", phoneticUz: "eyt", exampleEn: "I wake up at eight.", exampleUz: "Men sakkizda uygʻonaman.", visual: "8️⃣", topicId: "topic-numbers" },
  { id: "w-ten", en: "Ten", uz: "Oʻn", phoneticUz: "ten", exampleEn: "I can count to ten.", exampleUz: "Men oʻngacha sanay olaman.", visual: "🔟", topicId: "topic-numbers" },

  // 4. Family (6)
  { id: "w-mother", en: "Mother", uz: "Ona", phoneticUz: "mazer", exampleEn: "I love my mother.", exampleUz: "Men onamni yaxshi koʻraman.", visual: "👩", topicId: "topic-family" },
  { id: "w-father", en: "Father", uz: "Ota", phoneticUz: "fazer", exampleEn: "My father is kind.", exampleUz: "Mening otam mehribon.", visual: "👨", topicId: "topic-family" },
  { id: "w-sister", en: "Sister", uz: "Opa / Singil", phoneticUz: "sister", exampleEn: "My sister reads books.", exampleUz: "Opam kitob oʻqiydi.", visual: "👧", topicId: "topic-family" },
  { id: "w-brother", en: "Brother", uz: "Aka / Uka", phoneticUz: "brazer", exampleEn: "My brother plays football.", exampleUz: "Akam futbol oʻynaydi.", visual: "👦", topicId: "topic-family" },
  { id: "w-grandma", en: "Grandma", uz: "Buvi", phoneticUz: "grenma", exampleEn: "Grandma makes sweet tea.", exampleUz: "Buvim shirin choy damlaydi.", visual: "👵", topicId: "topic-family" },
  { id: "w-grandpa", en: "Grandpa", uz: "Bobo", phoneticUz: "grenpa", exampleEn: "Grandpa tells good stories.", exampleUz: "Bobom qiziq ertaklar aytadi.", visual: "👴", topicId: "topic-family" },

  // 5. Fruits (7)
  { id: "w-apple", en: "Apple", uz: "Olma", phoneticUz: "eppl", exampleEn: "I eat a sweet apple.", exampleUz: "Men shirin olma yeyman.", visual: "🍎", topicId: "topic-fruits" },
  { id: "w-banana", en: "Banana", uz: "Banan", phoneticUz: "banana", exampleEn: "This banana is yellow.", exampleUz: "Bu banan sariq.", visual: "🍌", topicId: "topic-fruits" },
  { id: "w-grape", en: "Grape", uz: "Uzum", phoneticUz: "greyp", exampleEn: "Grapes are very tasty.", exampleUz: "Uzum juda mazali.", visual: "🍇", topicId: "topic-fruits" },
  { id: "w-strawberry", en: "Strawberry", uz: "Qulupnay", phoneticUz: "stroberi", exampleEn: "The strawberry is red.", exampleUz: "Qulupnay qizil.", visual: "🍓", topicId: "topic-fruits" },
  { id: "w-lemon", en: "Lemon", uz: "Limon", phoneticUz: "lemon", exampleEn: "A lemon is sour.", exampleUz: "Limon nordon.", visual: "🍋", topicId: "topic-fruits" },
  { id: "w-cherry", en: "Cherry", uz: "Gilos", phoneticUz: "cheri", exampleEn: "Cherries are small and red.", exampleUz: "Gilos kichik va qizil.", visual: "🍒", topicId: "topic-fruits" },
  { id: "w-blueberry", en: "Blueberry", uz: "Koʻk rezavor", phoneticUz: "bluberi", exampleEn: "Blueberries are healthy.", exampleUz: "Koʻk rezavor foydali.", visual: "🫐", topicId: "topic-fruits" },

  // 6. School (6)
  { id: "w-book", en: "Book", uz: "Kitob", phoneticUz: "buk", exampleEn: "Open your book!", exampleUz: "Kitobingni och!", visual: "📘", topicId: "topic-school" },
  { id: "w-pen", en: "Pen", uz: "Ruchka", phoneticUz: "pen", exampleEn: "I write with a blue pen.", exampleUz: "Men koʻk ruchka bilan yozaman.", visual: "🖊️", topicId: "topic-school" },
  { id: "w-bag", en: "Bag", uz: "Sumka", phoneticUz: "beg", exampleEn: "My school bag is ready.", exampleUz: "Maktab sumkam tayyor.", visual: "🎒", topicId: "topic-school" },
  { id: "w-pencil", en: "Pencil", uz: "Qalam", phoneticUz: "pensil", exampleEn: "Draw with a pencil.", exampleUz: "Qalam bilan rasm chiz.", visual: "✏️", topicId: "topic-school" },
  { id: "w-desk", en: "Desk", uz: "Parta", phoneticUz: "desk", exampleEn: "My book is on the desk.", exampleUz: "Kitobim parta ustida.", visual: "🪑", topicId: "topic-school" },
  { id: "w-ruler", en: "Ruler", uz: "Chizgʻich", phoneticUz: "ruler", exampleEn: "Use a long ruler.", exampleUz: "Uzun chizgʻichdan foydalan.", visual: "📏", topicId: "topic-school" },

  // 7. Food & Drinks (6)
  { id: "w-bread", en: "Bread", uz: "Non", phoneticUz: "bred", exampleEn: "Warm bread smells good.", exampleUz: "Issiq non mazali hid taratadi.", visual: "🍞", topicId: "topic-food" },
  { id: "w-milk", en: "Milk", uz: "Sut", phoneticUz: "milk", exampleEn: "I drink white milk.", exampleUz: "Men oq sut ichaman.", visual: "🥛", topicId: "topic-food" },
  { id: "w-water", en: "Water", uz: "Suv", phoneticUz: "voter", exampleEn: "Drink clean water.", exampleUz: "Toza suv ich.", visual: "💧", topicId: "topic-food" },
  { id: "w-cheese", en: "Cheese", uz: "Pishloq", phoneticUz: "chiz", exampleEn: "The mouse loves cheese.", exampleUz: "Sichqon pishloqni yaxshi koʻradi.", visual: "🧀", topicId: "topic-food" },
  { id: "w-egg", en: "Egg", uz: "Tuxum", phoneticUz: "eg", exampleEn: "I eat an egg for breakfast.", exampleUz: "Nonushtaga tuxum yeyman.", visual: "🥚", topicId: "topic-food" },
  { id: "w-cake", en: "Cake", uz: "Tort", phoneticUz: "keyk", exampleEn: "Happy birthday cake!", exampleUz: "Tugʻilgan kun torti!", visual: "🎂", topicId: "topic-food" },

  // 8. Body Parts (6)
  { id: "w-head", en: "Head", uz: "Bosh", phoneticUz: "hed", exampleEn: "Nod your head.", exampleUz: "Boshingni qimirlat.", visual: "🙂", topicId: "topic-body" },
  { id: "w-eye", en: "Eye", uz: "Koʻz", phoneticUz: "ay", exampleEn: "I see with my eyes.", exampleUz: "Men koʻzlarim bilan koʻraman.", visual: "👀", topicId: "topic-body" },
  { id: "w-hand", en: "Hand", uz: "Qoʻl", phoneticUz: "hend", exampleEn: "Clap your hands!", exampleUz: "Chapak chal!", visual: "✋", topicId: "topic-body" },
  { id: "w-nose", en: "Nose", uz: "Burun", phoneticUz: "nouz", exampleEn: "Touch your nose.", exampleUz: "Burningga teg.", visual: "👃", topicId: "topic-body" },
  { id: "w-ear", en: "Ear", uz: "Quloq", phoneticUz: "ier", exampleEn: "Listen with your ears.", exampleUz: "Quloqlaring bilan tingla.", visual: "👂", topicId: "topic-body" },
  { id: "w-foot", en: "Foot", uz: "Oyoq", phoneticUz: "fut", exampleEn: "Stamp your foot.", exampleUz: "Oyogʻingni tep.", visual: "🦶", topicId: "topic-body" },

  // 9. Nature & Weather (6)
  { id: "w-sun", en: "Sun", uz: "Quyosh", phoneticUz: "san", exampleEn: "The sun shines brightly.", exampleUz: "Quyosh yorqin charaqlaydi.", visual: "☀️", topicId: "topic-nature" },
  { id: "w-moon", en: "Moon", uz: "Oy", phoneticUz: "mun", exampleEn: "The moon shines at night.", exampleUz: "Oy tunda porlaydi.", visual: "🌙", topicId: "topic-nature" },
  { id: "w-star", en: "Star", uz: "Yulduz", phoneticUz: "star", exampleEn: "Look at the bright star.", exampleUz: "Yorqin yulduzga qara.", visual: "⭐", topicId: "topic-nature" },
  { id: "w-rain", en: "Rain", uz: "Yomgʻir", phoneticUz: "reyn", exampleEn: "I like summer rain.", exampleUz: "Men yozgi yomgʻirni yaxshi koʻraman.", visual: "🌧️", topicId: "topic-nature" },
  { id: "w-tree", en: "Tree", uz: "Daraxt", phoneticUz: "tri", exampleEn: "A green tree grows tall.", exampleUz: "Yashil daraxt baland oʻsadi.", visual: "🌳", topicId: "topic-nature" },
  { id: "w-flower", en: "Flower", uz: "Gul", phoneticUz: "flauer", exampleEn: "This red flower is pretty.", exampleUz: "Bu qizil gul chiroyli.", visual: "🌸", topicId: "topic-nature" },

  // 10. Greetings & Actions (6)
  { id: "w-hello", en: "Hello", uz: "Salom", phoneticUz: "hellou", exampleEn: "Hello, my friend!", exampleUz: "Salom, doʻstim!", visual: "👋", topicId: "topic-actions" },
  { id: "w-thanks", en: "Thank you", uz: "Rahmat", phoneticUz: "senk yu", exampleEn: "Thank you very much!", exampleUz: "Katta rahmat!", visual: "🙏", topicId: "topic-actions" },
  { id: "w-run", en: "Run", uz: "Yugurmoq", phoneticUz: "ran", exampleEn: "I can run fast.", exampleUz: "Men tez yugura olaman.", visual: "🏃", topicId: "topic-actions" },
  { id: "w-jump", en: "Jump", uz: "Sakramoq", phoneticUz: "jamp", exampleEn: "Jump up high!", exampleUz: "Balandga sakra!", visual: "🦘", topicId: "topic-actions" },
  { id: "w-read", en: "Read", uz: "Oʻqimoq", phoneticUz: "rid", exampleEn: "I read a fun book.", exampleUz: "Men qiziq kitob oʻqiyman.", visual: "📖", topicId: "topic-actions" },
  { id: "w-play", en: "Play", uz: "Oʻynamoq", phoneticUz: "pley", exampleEn: "Let us play together!", exampleUz: "Keling, birga oʻynaymiz!", visual: "⚽", topicId: "topic-actions" },
];

export const CURRICULUM: Topic[] = [
  // 1. RANGLAR (3 lessons)
  {
    id: "topic-colors",
    order: 1,
    titleUz: "Ranglar",
    titleEn: "Colors",
    descriptionUz: "Asosiy va yorqin ranglarni taniy olamiz, eshitamiz va aytamiz",
    artUrl: "/art/unit-colors.jpg",
    lessons: [
      {
        id: "colors-1",
        topicId: "topic-colors",
        order: 1,
        titleUz: "Ranglar bogʻi",
        gameType: "listen_pick",
        items: [
          {
            id: "c1-intro",
            wordId: "w-red",
            type: "learn_card",
            promptUz: "Eshit va qaytar",
            wordEn: "Red",
            wordUz: "Qizil",
            phoneticUz: "red",
            exampleEn: "This is a red apple.",
            exampleUz: "Bu qizil olma.",
            visual: "🍎",
          },
          {
            id: "c1-1",
            wordId: "w-red",
            type: "listen_pick",
            promptUz: "Eshit va mevalardan top",
            speakText: "Find the red fruit.",
            hintUz: "Olmaning rangini esla.",
            options: [
              { id: "red", label: "Qizil olma", visual: "🍎", speakText: "Red apple" },
              { id: "blue", label: "Koʻk rezavor", visual: "🫐", speakText: "Blueberries" },
              { id: "yellow", label: "Sariq limon", visual: "🍋", speakText: "Yellow lemon" },
            ],
            review: {
              speakText: "Which picture is red?",
              options: [
                { id: "blue", label: "Koʻk baliq", visual: "🐟", speakText: "Blue fish" },
                { id: "yellow", label: "Sariq quyosh", visual: "☀️", speakText: "Yellow sun" },
                { id: "red", label: "Qizil atirgul", visual: "🌹", speakText: "Red rose" },
              ],
            },
            correctOptionId: "red",
          },
          {
            id: "c1-2",
            wordId: "w-blue",
            type: "listen_pick",
            promptUz: "Eshit va rangni top",
            speakText: "Find blue.",
            hintUz: "Ochiq osmonning rangini esla.",
            options: [
              { id: "yellow", label: "Sariq", visual: "🟡", speakText: "Yellow" },
              { id: "blue", label: "Koʻk", visual: "🔵", speakText: "Blue" },
              { id: "red", label: "Qizil", visual: "🔴", speakText: "Red" },
            ],
            review: {
              speakText: "Which picture is blue?",
              options: [
                { id: "red", label: "Qizil olma", visual: "🍎", speakText: "Red apple" },
                { id: "blue", label: "Koʻk rezavor", visual: "🫐", speakText: "Blueberries" },
                { id: "yellow", label: "Sariq limon", visual: "🍋", speakText: "Yellow lemon" },
              ],
            },
            correctOptionId: "blue",
          },
          {
            id: "c1-3",
            wordId: "w-yellow",
            type: "listen_pick",
            promptUz: "Eshit va rangni top",
            speakText: "Find yellow.",
            hintUz: "Limonning rangini esla.",
            options: [
              { id: "blue", label: "Koʻk", visual: "🔵", speakText: "Blue" },
              { id: "red", label: "Qizil", visual: "🔴", speakText: "Red" },
              { id: "yellow", label: "Sariq", visual: "🟡", speakText: "Yellow" },
            ],
            review: {
              speakText: "Which picture is yellow?",
              options: [
                { id: "yellow", label: "Sariq joʻja", visual: "🐤", speakText: "Yellow chick" },
                { id: "blue", label: "Koʻk kapalak", visual: "🦋", speakText: "Blue butterfly" },
                { id: "red", label: "Qizil qulupnay", visual: "🍓", speakText: "Red strawberry" },
              ],
            },
            correctOptionId: "yellow",
          },
          {
            id: "c1-transfer",
            wordId: "w-red",
            type: "listen_pick",
            promptUz: "Bogʻda yana bir narsa top",
            speakText: "Find something red.",
            hintUz: "Qizil olmaga oʻxshash rangni qidir.",
            options: [
              { id: "blue", label: "Koʻk kapalak", visual: "🦋", speakText: "Blue butterfly" },
              { id: "red", label: "Qizil qulupnay", visual: "🍓", speakText: "Red strawberry" },
              { id: "yellow", label: "Sariq joʻja", visual: "🐤", speakText: "Yellow chick" },
            ],
            review: {
              speakText: "Which picture is red?",
              options: [
                { id: "red", label: "Qizil gilos", visual: "🍒", speakText: "Red cherries" },
                { id: "yellow", label: "Sariq banan", visual: "🍌", speakText: "Yellow banana" },
                { id: "blue", label: "Koʻk rezavor", visual: "🫐", speakText: "Blueberries" },
              ],
            },
            correctOptionId: "red",
          },
        ],
      },
      {
        id: "colors-2",
        topicId: "topic-colors",
        order: 2,
        titleUz: "Eshitib top",
        gameType: "listen_pick",
        items: [
          {
            id: "c2-intro",
            wordId: "w-green",
            type: "learn_card",
            promptUz: "Yangi rangni oʻrganamiz",
            wordEn: "Green",
            wordUz: "Yashil",
            phoneticUz: "grin",
            exampleEn: "The grass is green.",
            exampleUz: "Maysa yashil.",
            visual: "🟢",
          },
          {
            id: "c2-1",
            wordId: "w-green",
            type: "listen_pick",
            promptUz: "Eshiting va toʻgʻri rangni bosing",
            speakText: "Green",
            hintUz: "Barglar va maysa rangi.",
            options: [
              { id: "green", label: "Green", visual: "🟢", speakText: "Green" },
              { id: "yellow", label: "Yellow", visual: "🟡", speakText: "Yellow" },
              { id: "red", label: "Red", visual: "🔴", speakText: "Red" },
              { id: "blue", label: "Blue", visual: "🔵", speakText: "Blue" },
            ],
            correctOptionId: "green",
          },
          {
            id: "c2-2",
            wordId: "w-red",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Qizil",
            visual: "🔴",
            targetWord: "RED",
            letters: ["D", "R", "E"],
          },
          {
            id: "c2-3",
            wordId: "w-blue",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Koʻk",
            visual: "🔵",
            targetWord: "BLUE",
            letters: ["U", "B", "E", "L"],
          },
        ],
      },
      {
        id: "colors-3",
        topicId: "topic-colors",
        order: 3,
        titleUz: "Kamalak ranglari",
        gameType: "match_pair",
        items: [
          {
            id: "c3-intro",
            wordId: "w-orange",
            type: "learn_card",
            promptUz: "Kamalak rangini eshit",
            wordEn: "Orange",
            wordUz: "Toʻq sariq",
            phoneticUz: "orinj",
            exampleEn: "The carrot is orange.",
            exampleUz: "Sabzi toʻq sariq.",
            visual: "🟠",
          },
          {
            id: "c3-1",
            wordId: "w-purple",
            type: "picture_pick",
            promptUz: "Qaysi biri Purple?",
            targetEn: "Purple",
            options: [
              { id: "orange", label: "Toʻq sariq", visual: "🟠", speakText: "Orange" },
              { id: "purple", label: "Binafsha", visual: "🟣", speakText: "Purple" },
              { id: "pink", label: "Pushti", visual: "🩷", speakText: "Pink" },
              { id: "white", label: "Oq", visual: "⚪", speakText: "White" },
            ],
            correctOptionId: "purple",
          },
          {
            id: "c3-2",
            wordId: "w-pink",
            type: "match_pair",
            promptUz: "Kamalak ranglarini juftlang",
            pairs: [
              { id: "cp1", en: "Orange", uz: "Toʻq sariq", visual: "🟠" },
              { id: "cp2", en: "Purple", uz: "Binafsha", visual: "🟣" },
              { id: "cp3", en: "Pink", uz: "Pushti", visual: "🩷" },
              { id: "cp4", en: "White", uz: "Oq", visual: "⚪" },
            ],
          },
        ],
      },
    ],
  },

  // 2. HAYVONLAR (3 lessons)
  {
    id: "topic-animals",
    order: 2,
    titleUz: "Hayvonlar",
    titleEn: "Animals",
    descriptionUz: "Uy va yovvoyi hayvonlarning inglizcha nomi va gaplari",
    artUrl: "/art/unit-animals.jpg",
    lessons: [
      {
        id: "animals-1",
        topicId: "topic-animals",
        order: 1,
        titleUz: "Uy hayvonlari",
        gameType: "picture_pick",
        items: [
          {
            id: "a1-intro",
            wordId: "w-cat",
            type: "learn_card",
            promptUz: "Yangi soʻzni oʻrganamiz!",
            wordEn: "Cat",
            wordUz: "Mushuk",
            phoneticUz: "ket",
            exampleEn: "My cat is very cute.",
            exampleUz: "Mening mushugim juda yoqimtoy.",
            visual: "🐱",
          },
          {
            id: "a1-1",
            wordId: "w-cat",
            type: "picture_pick",
            promptUz: "Qaysi biri Cat?",
            targetEn: "Cat",
            options: [
              { id: "dog", label: "It", visual: "🐶", speakText: "Dog" },
              { id: "cat", label: "Mushuk", visual: "🐱", speakText: "Cat" },
              { id: "bird", label: "Qush", visual: "🐦", speakText: "Bird" },
              { id: "fish", label: "Baliq", visual: "🐟", speakText: "Fish" },
            ],
            correctOptionId: "cat",
          },
          {
            id: "a1-2",
            wordId: "w-dog",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "It",
            visual: "🐶",
            targetWord: "DOG",
            letters: ["O", "G", "D"],
          },
          {
            id: "a1-3",
            wordId: "w-bird",
            type: "listen_pick",
            promptUz: "Eshit va hayvonni top",
            speakText: "Find the bird.",
            hintUz: "Osmonda uchadigan jonivor.",
            options: [
              { id: "cat", label: "Mushuk", visual: "🐱", speakText: "Cat" },
              { id: "bird", label: "Qush", visual: "🐦", speakText: "Bird" },
              { id: "fish", label: "Baliq", visual: "🐟", speakText: "Fish" },
            ],
            correctOptionId: "bird",
          },
        ],
      },
      {
        id: "animals-2",
        topicId: "topic-animals",
        order: 2,
        titleUz: "Juftini top",
        gameType: "match_pair",
        items: [
          {
            id: "a2-1",
            wordId: "w-fish",
            type: "match_pair",
            promptUz: "Inglizcha va oʻzbekcha soʻzlarni juftlang",
            pairs: [
              { id: "p1", en: "Dog", uz: "It", visual: "🐶" },
              { id: "p2", en: "Cat", uz: "Mushuk", visual: "🐱" },
              { id: "p3", en: "Fish", uz: "Baliq", visual: "🐟" },
              { id: "p4", en: "Bird", uz: "Qush", visual: "🐦" },
            ],
          },
          {
            id: "a2-2",
            wordId: "w-cat",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Mushuk",
            visual: "🐱",
            targetWord: "CAT",
            letters: ["T", "C", "A"],
          },
        ],
      },
      {
        id: "animals-3",
        topicId: "topic-animals",
        order: 3,
        titleUz: "Hayvonot bogʻi",
        gameType: "listen_pick",
        items: [
          {
            id: "a3-intro",
            wordId: "w-lion",
            type: "learn_card",
            promptUz: "Hayvonot bogʻiga xush kelibsan!",
            wordEn: "Lion",
            wordUz: "Sher",
            phoneticUz: "layon",
            exampleEn: "The lion is strong.",
            exampleUz: "Sher kuchli.",
            visual: "🦁",
          },
          {
            id: "a3-1",
            wordId: "w-elephant",
            type: "listen_pick",
            promptUz: "Eshit va hayvonni top",
            speakText: "Find the elephant.",
            hintUz: "Eng katta va xartumli hayvon.",
            options: [
              { id: "lion", label: "Sher", visual: "🦁", speakText: "Lion" },
              { id: "rabbit", label: "Quyon", visual: "🐰", speakText: "Rabbit" },
              { id: "elephant", label: "Fil", visual: "🐘", speakText: "Elephant" },
            ],
            correctOptionId: "elephant",
          },
          {
            id: "a3-2",
            wordId: "w-duck",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Oʻrdak",
            visual: "🦆",
            targetWord: "DUCK",
            letters: ["C", "D", "K", "U"],
          },
          {
            id: "a3-3",
            wordId: "w-rabbit",
            type: "match_pair",
            promptUz: "Hayvonot bogʻi juftliklari",
            pairs: [
              { id: "z1", en: "Lion", uz: "Sher", visual: "🦁" },
              { id: "z2", en: "Rabbit", uz: "Quyon", visual: "🐰" },
              { id: "z3", en: "Elephant", uz: "Fil", visual: "🐘" },
              { id: "z4", en: "Duck", uz: "Oʻrdak", visual: "🦆" },
            ],
          },
        ],
      },
    ],
  },

  // 3. RAQAMLAR (3 lessons)
  {
    id: "topic-numbers",
    order: 3,
    titleUz: "Raqamlar",
    titleEn: "Numbers",
    descriptionUz: "Ingliz tilida 1 dan 10 gacha tez va toʻgʻri sanashni oʻrganamiz",
    artUrl: "/art/tilchi-mascot.jpg",
    lessons: [
      {
        id: "numbers-1",
        topicId: "topic-numbers",
        order: 1,
        titleUz: "1 dan 5 gacha",
        gameType: "listen_pick",
        items: [
          {
            id: "n1-intro",
            wordId: "w-one",
            type: "learn_card",
            promptUz: "Sanashni boshlaymiz!",
            wordEn: "One",
            wordUz: "Bir",
            phoneticUz: "van",
            exampleEn: "I have one ball.",
            exampleUz: "Menda bitta koptok bor.",
            visual: "1️⃣",
          },
          {
            id: "n1-1",
            wordId: "w-three",
            type: "listen_pick",
            promptUz: "Eshiting va toʻgʻri raqamni bosing",
            speakText: "Three",
            hintUz: "2 dan keyingi raqam.",
            options: [
              { id: "one", label: "One", visual: "1️⃣", speakText: "One" },
              { id: "three", label: "Three", visual: "3️⃣", speakText: "Three" },
              { id: "five", label: "Five", visual: "5️⃣", speakText: "Five" },
              { id: "ten", label: "Ten", visual: "🔟", speakText: "Ten" },
            ],
            correctOptionId: "three",
          },
          {
            id: "n1-2",
            wordId: "w-ten",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Oʻn",
            visual: "🔟",
            targetWord: "TEN",
            letters: ["N", "T", "E"],
          },
        ],
      },
      {
        id: "numbers-2",
        topicId: "topic-numbers",
        order: 2,
        titleUz: "Juft raqamlar",
        gameType: "picture_pick",
        items: [
          {
            id: "n2-1",
            wordId: "w-two",
            type: "picture_pick",
            promptUz: "Qaysi biri Two?",
            targetEn: "Two",
            options: [
              { id: "two", label: "Ikki", visual: "2️⃣", speakText: "Two" },
              { id: "four", label: "Toʻrt", visual: "4️⃣", speakText: "Four" },
              { id: "six", label: "Olti", visual: "6️⃣", speakText: "Six" },
              { id: "eight", label: "Sakkiz", visual: "8️⃣", speakText: "Eight" },
            ],
            correctOptionId: "two",
          },
          {
            id: "n2-2",
            wordId: "w-six",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Olti",
            visual: "6️⃣",
            targetWord: "SIX",
            letters: ["X", "S", "I"],
          },
          {
            id: "n2-3",
            wordId: "w-eight",
            type: "match_pair",
            promptUz: "Raqamlarni juftlang",
            pairs: [
              { id: "np1", en: "Two", uz: "Ikki", visual: "2️⃣" },
              { id: "np2", en: "Four", uz: "Toʻrt", visual: "4️⃣" },
              { id: "np3", en: "Six", uz: "Olti", visual: "6️⃣" },
              { id: "np4", en: "Eight", uz: "Sakkiz", visual: "8️⃣" },
            ],
          },
        ],
      },
    ],
  },

  // 4. OILA (2 lessons)
  {
    id: "topic-family",
    order: 4,
    titleUz: "Oila",
    titleEn: "Family",
    descriptionUz: "Oila aʼzolarimizni ingliz tilida tanishtiramiz",
    artUrl: "/art/tilchi-mascot.jpg",
    lessons: [
      {
        id: "family-1",
        topicId: "topic-family",
        order: 1,
        titleUz: "Mening oilam",
        gameType: "match_pair",
        items: [
          {
            id: "f1-intro",
            wordId: "w-mother",
            type: "learn_card",
            promptUz: "Oilamiz aʼzolari",
            wordEn: "Mother",
            wordUz: "Ona",
            phoneticUz: "mazer",
            exampleEn: "I love my mother.",
            exampleUz: "Men onamni yaxshi koʻraman.",
            visual: "👩",
          },
          {
            id: "f1-1",
            wordId: "w-mother",
            type: "match_pair",
            promptUz: "Oila aʼzolarini juftlang",
            pairs: [
              { id: "m1", en: "Mother", uz: "Ona", visual: "👩" },
              { id: "m2", en: "Father", uz: "Ota", visual: "👨" },
              { id: "m3", en: "Sister", uz: "Opa", visual: "👧" },
              { id: "m4", en: "Brother", uz: "Aka", visual: "👦" },
            ],
          },
        ],
      },
      {
        id: "family-2",
        topicId: "topic-family",
        order: 2,
        titleUz: "Buvi va Bobo",
        gameType: "listen_pick",
        items: [
          {
            id: "f2-1",
            wordId: "w-grandma",
            type: "listen_pick",
            promptUz: "Eshit va oila aʼzosini top",
            speakText: "Grandma",
            hintUz: "Shirin choy damlaydigan buvimiz.",
            options: [
              { id: "grandma", label: "Buvi", visual: "👵", speakText: "Grandma" },
              { id: "grandpa", label: "Bobo", visual: "👴", speakText: "Grandpa" },
              { id: "brother", label: "Aka", visual: "👦", speakText: "Brother" },
            ],
            correctOptionId: "grandma",
          },
          {
            id: "f2-2",
            wordId: "w-grandpa",
            type: "picture_pick",
            promptUz: "Qaysi biri Grandpa?",
            targetEn: "Grandpa",
            options: [
              { id: "father", label: "Ota", visual: "👨", speakText: "Father" },
              { id: "grandpa", label: "Bobo", visual: "👴", speakText: "Grandpa" },
              { id: "grandma", label: "Buvi", visual: "👵", speakText: "Grandma" },
            ],
            correctOptionId: "grandpa",
          },
        ],
      },
    ],
  },

  // 5. MEVALAR (2 lessons)
  {
    id: "topic-fruits",
    order: 5,
    titleUz: "Mevalar",
    titleEn: "Fruits",
    descriptionUz: "Shirin mevalar nomi, talaffuzi va gaplari",
    artUrl: "/art/unit-fruits.jpg",
    lessons: [
      {
        id: "fruits-1",
        topicId: "topic-fruits",
        order: 1,
        titleUz: "Mazali mevalar",
        gameType: "picture_pick",
        items: [
          {
            id: "fr1-intro",
            wordId: "w-apple",
            type: "learn_card",
            promptUz: "Yangi soʻzni oʻrganamiz!",
            wordEn: "Apple",
            wordUz: "Olma",
            phoneticUz: "eppl",
            exampleEn: "I eat a sweet apple.",
            exampleUz: "Men shirin olma yeyman.",
            visual: "🍎",
          },
          {
            id: "fr1-1",
            wordId: "w-apple",
            type: "picture_pick",
            promptUz: "Qaysi biri Apple?",
            targetEn: "Apple",
            options: [
              { id: "banana", label: "Banan", visual: "🍌", speakText: "Banana" },
              { id: "apple", label: "Olma", visual: "🍎", speakText: "Apple" },
              { id: "grape", label: "Uzum", visual: "🍇", speakText: "Grape" },
              { id: "lemon", label: "Limon", visual: "🍋", speakText: "Lemon" },
            ],
            correctOptionId: "apple",
          },
          {
            id: "fr1-2",
            wordId: "w-banana",
            type: "listen_pick",
            promptUz: "Eshiting va mevani toping",
            speakText: "Banana",
            hintUz: "Sariq va uzun meva.",
            options: [
              { id: "apple", label: "Apple", visual: "🍎", speakText: "Apple" },
              { id: "banana", label: "Banana", visual: "🍌", speakText: "Banana" },
              { id: "grape", label: "Grape", visual: "🍇", speakText: "Grape" },
            ],
            correctOptionId: "banana",
          },
        ],
      },
      {
        id: "fruits-2",
        topicId: "topic-fruits",
        order: 2,
        titleUz: "Meva savati",
        gameType: "match_pair",
        items: [
          {
            id: "fr2-1",
            wordId: "w-strawberry",
            type: "listen_pick",
            promptUz: "Eshit va mevani top",
            speakText: "Strawberry",
            hintUz: "Qizil va shirin qulupnay.",
            options: [
              { id: "strawberry", label: "Qulupnay", visual: "🍓", speakText: "Strawberry" },
              { id: "cherry", label: "Gilos", visual: "🍒", speakText: "Cherry" },
              { id: "blueberry", label: "Koʻk rezavor", visual: "🫐", speakText: "Blueberry" },
            ],
            correctOptionId: "strawberry",
          },
          {
            id: "fr2-2",
            wordId: "w-cherry",
            type: "match_pair",
            promptUz: "Mevalarni juftlang",
            pairs: [
              { id: "fp1", en: "Lemon", uz: "Limon", visual: "🍋" },
              { id: "fp2", en: "Cherry", uz: "Gilos", visual: "🍒" },
              { id: "fp3", en: "Strawberry", uz: "Qulupnay", visual: "🍓" },
              { id: "fp4", en: "Blueberry", uz: "Koʻk rezavor", visual: "🫐" },
            ],
          },
        ],
      },
    ],
  },

  // 6. MAKTAB (2 lessons)
  {
    id: "topic-school",
    order: 6,
    titleUz: "Maktab",
    titleEn: "School",
    descriptionUz: "Maktab buyumlari va kundalik oʻquv soʻzlari",
    artUrl: "/art/unit-school.jpg",
    lessons: [
      {
        id: "school-1",
        topicId: "topic-school",
        order: 1,
        titleUz: "Maktab sumkam",
        gameType: "word_build",
        items: [
          {
            id: "s1-intro",
            wordId: "w-book",
            type: "learn_card",
            promptUz: "Maktabga tayyormisan?",
            wordEn: "Book",
            wordUz: "Kitob",
            phoneticUz: "buk",
            exampleEn: "Open your book!",
            exampleUz: "Kitobingni och!",
            visual: "📘",
          },
          {
            id: "s1-1",
            wordId: "w-pen",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Ruchka",
            visual: "🖊️",
            targetWord: "PEN",
            letters: ["E", "P", "N"],
          },
          {
            id: "s1-2",
            wordId: "w-bag",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Sumka",
            visual: "🎒",
            targetWord: "BAG",
            letters: ["G", "B", "A"],
          },
        ],
      },
      {
        id: "school-2",
        topicId: "topic-school",
        order: 2,
        titleUz: "Sinf xonasi",
        gameType: "match_pair",
        items: [
          {
            id: "s2-1",
            wordId: "w-pencil",
            type: "picture_pick",
            promptUz: "Qaysi biri Pencil?",
            targetEn: "Pencil",
            options: [
              { id: "pencil", label: "Qalam", visual: "✏️", speakText: "Pencil" },
              { id: "desk", label: "Parta", visual: "🪑", speakText: "Desk" },
              { id: "ruler", label: "Chizgʻich", visual: "📏", speakText: "Ruler" },
              { id: "book", label: "Kitob", visual: "📘", speakText: "Book" },
            ],
            correctOptionId: "pencil",
          },
          {
            id: "s2-2",
            wordId: "w-desk",
            type: "match_pair",
            promptUz: "Maktab buyumlarini juftlang",
            pairs: [
              { id: "sp1", en: "Book", uz: "Kitob", visual: "📘" },
              { id: "sp2", en: "Pencil", uz: "Qalam", visual: "✏️" },
              { id: "sp3", en: "Desk", uz: "Parta", visual: "🪑" },
              { id: "sp4", en: "Ruler", uz: "Chizgʻich", visual: "📏" },
            ],
          },
        ],
      },
    ],
  },

  // 7. TAOMLAR (2 lessons)
  {
    id: "topic-food",
    order: 7,
    titleUz: "Taomlar",
    titleEn: "Food",
    descriptionUz: "Nonushta, ichimliklar va mazali taomlar nomi",
    artUrl: "/art/unit-fruits.jpg",
    lessons: [
      {
        id: "food-1",
        topicId: "topic-food",
        order: 1,
        titleUz: "Ertalabki nonushta",
        gameType: "listen_pick",
        items: [
          {
            id: "fd1-intro",
            wordId: "w-milk",
            type: "learn_card",
            promptUz: "Nonushta dasturxoni",
            wordEn: "Milk",
            wordUz: "Sut",
            phoneticUz: "milk",
            exampleEn: "I drink white milk.",
            exampleUz: "Men oq sut ichaman.",
            visual: "🥛",
          },
          {
            id: "fd1-1",
            wordId: "w-bread",
            type: "listen_pick",
            promptUz: "Eshit va taomni top",
            speakText: "Bread",
            hintUz: "Dasturxonning eng aziz neʼmati.",
            options: [
              { id: "bread", label: "Non", visual: "🍞", speakText: "Bread" },
              { id: "milk", label: "Sut", visual: "🥛", speakText: "Milk" },
              { id: "egg", label: "Tuxum", visual: "🥚", speakText: "Egg" },
            ],
            correctOptionId: "bread",
          },
          {
            id: "fd1-2",
            wordId: "w-egg",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Tuxum",
            visual: "🥚",
            targetWord: "EGG",
            letters: ["G", "E", "G"],
          },
        ],
      },
      {
        id: "food-2",
        topicId: "topic-food",
        order: 2,
        titleUz: "Shirin dasturxon",
        gameType: "match_pair",
        items: [
          {
            id: "fd2-1",
            wordId: "w-cake",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Tort",
            visual: "🎂",
            targetWord: "CAKE",
            letters: ["K", "C", "E", "A"],
          },
          {
            id: "fd2-2",
            wordId: "w-cheese",
            type: "match_pair",
            promptUz: "Taomlarni juftlang",
            pairs: [
              { id: "fdp1", en: "Water", uz: "Suv", visual: "💧" },
              { id: "fdp2", en: "Cheese", uz: "Pishloq", visual: "🧀" },
              { id: "fdp3", en: "Milk", uz: "Sut", visual: "🥛" },
              { id: "fdp4", en: "Cake", uz: "Tort", visual: "🎂" },
            ],
          },
        ],
      },
    ],
  },

  // 8. TANA A'ZOLARI (2 lessons)
  {
    id: "topic-body",
    order: 8,
    titleUz: "Tana aʼzolari",
    titleEn: "Body Parts",
    descriptionUz: "Bosh, koʻz, qoʻl va quloqni inglizcha aytamiz",
    artUrl: "/art/tilchi-mascot.jpg",
    lessons: [
      {
        id: "body-1",
        topicId: "topic-body",
        order: 1,
        titleUz: "Yuz va bosh",
        gameType: "picture_pick",
        items: [
          {
            id: "b1-intro",
            wordId: "w-eye",
            type: "learn_card",
            promptUz: "Yangi soʻzni oʻrganamiz",
            wordEn: "Eye",
            wordUz: "Koʻz",
            phoneticUz: "ay",
            exampleEn: "I see with my eyes.",
            exampleUz: "Men koʻzlarim bilan koʻraman.",
            visual: "👀",
          },
          {
            id: "b1-1",
            wordId: "w-nose",
            type: "picture_pick",
            promptUz: "Qaysi biri Nose?",
            targetEn: "Nose",
            options: [
              { id: "eye", label: "Koʻz", visual: "👀", speakText: "Eye" },
              { id: "nose", label: "Burun", visual: "👃", speakText: "Nose" },
              { id: "ear", label: "Quloq", visual: "👂", speakText: "Ear" },
              { id: "head", label: "Bosh", visual: "🙂", speakText: "Head" },
            ],
            correctOptionId: "nose",
          },
          {
            id: "b1-2",
            wordId: "w-ear",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Quloq",
            visual: "👂",
            targetWord: "EAR",
            letters: ["R", "E", "A"],
          },
        ],
      },
      {
        id: "body-2",
        topicId: "topic-body",
        order: 2,
        titleUz: "Qoʻl va oyoq",
        gameType: "match_pair",
        items: [
          {
            id: "b2-1",
            wordId: "w-hand",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Qoʻl",
            visual: "✋",
            targetWord: "HAND",
            letters: ["N", "H", "D", "A"],
          },
          {
            id: "b2-2",
            wordId: "w-foot",
            type: "match_pair",
            promptUz: "Tana aʼzolarini juftlang",
            pairs: [
              { id: "bp1", en: "Head", uz: "Bosh", visual: "🙂" },
              { id: "bp2", en: "Hand", uz: "Qoʻl", visual: "✋" },
              { id: "bp3", en: "Foot", uz: "Oyoq", visual: "🦶" },
              { id: "bp4", en: "Eye", uz: "Koʻz", visual: "👀" },
            ],
          },
        ],
      },
    ],
  },

  // 9. TABIAT VA OB-HAVO (2 lessons)
  {
    id: "topic-nature",
    order: 9,
    titleUz: "Tabiat",
    titleEn: "Nature",
    descriptionUz: "Quyosh, oy, yulduzlar va gullar dunyosi",
    artUrl: "/art/unit-colors.jpg",
    lessons: [
      {
        id: "nature-1",
        topicId: "topic-nature",
        order: 1,
        titleUz: "Osmon va yulduzlar",
        gameType: "listen_pick",
        items: [
          {
            id: "nt1-intro",
            wordId: "w-sun",
            type: "learn_card",
            promptUz: "Osmonga qaraymiz!",
            wordEn: "Sun",
            wordUz: "Quyosh",
            phoneticUz: "san",
            exampleEn: "The sun shines brightly.",
            exampleUz: "Quyosh yorqin charaqlaydi.",
            visual: "☀️",
          },
          {
            id: "nt1-1",
            wordId: "w-moon",
            type: "listen_pick",
            promptUz: "Eshit va tabiat hodisasini top",
            speakText: "Moon",
            hintUz: "Tunda osmonda porlaydi.",
            options: [
              { id: "sun", label: "Quyosh", visual: "☀️", speakText: "Sun" },
              { id: "moon", label: "Oy", visual: "🌙", speakText: "Moon" },
              { id: "star", label: "Yulduz", visual: "⭐", speakText: "Star" },
            ],
            correctOptionId: "moon",
          },
          {
            id: "nt1-2",
            wordId: "w-sun",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Quyosh",
            visual: "☀️",
            targetWord: "SUN",
            letters: ["N", "S", "U"],
          },
        ],
      },
      {
        id: "nature-2",
        topicId: "topic-nature",
        order: 2,
        titleUz: "Yashil bogʻ",
        gameType: "match_pair",
        items: [
          {
            id: "nt2-1",
            wordId: "w-tree",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Daraxt",
            visual: "🌳",
            targetWord: "TREE",
            letters: ["E", "T", "E", "R"],
          },
          {
            id: "nt2-2",
            wordId: "w-flower",
            type: "match_pair",
            promptUz: "Tabiat soʻzlarini juftlang",
            pairs: [
              { id: "ntp1", en: "Star", uz: "Yulduz", visual: "⭐" },
              { id: "ntp2", en: "Rain", uz: "Yomgʻir", visual: "🌧️" },
              { id: "ntp3", en: "Tree", uz: "Daraxt", visual: "🌳" },
              { id: "ntp4", en: "Flower", uz: "Gul", visual: "🌸" },
            ],
          },
        ],
      },
    ],
  },

  // 10. SALOMLASHISH VA HARAKATLAR (2 lessons)
  {
    id: "topic-actions",
    order: 10,
    titleUz: "Salomlashish va harakatlar",
    titleEn: "Actions",
    descriptionUz: "Kundalik salomlashish va quvnoq feʼllar",
    artUrl: "/art/unit-school.jpg",
    lessons: [
      {
        id: "actions-1",
        topicId: "topic-actions",
        order: 1,
        titleUz: "Salom va rahmat",
        gameType: "listen_pick",
        items: [
          {
            id: "ac1-intro",
            wordId: "w-hello",
            type: "learn_card",
            promptUz: "Doʻstlar bilan salomlashamiz",
            wordEn: "Hello",
            wordUz: "Salom",
            phoneticUz: "hellou",
            exampleEn: "Hello, my friend!",
            exampleUz: "Salom, doʻstim!",
            visual: "👋",
          },
          {
            id: "ac1-1",
            wordId: "w-thanks",
            type: "listen_pick",
            promptUz: "Eshit va toʻgʻri iborani top",
            speakText: "Thank you",
            hintUz: "Minnatdorchilik soʻzi.",
            options: [
              { id: "hello", label: "Salom", visual: "👋", speakText: "Hello" },
              { id: "thanks", label: "Rahmat", visual: "🙏", speakText: "Thank you" },
              { id: "play", label: "Oʻynamoq", visual: "⚽", speakText: "Play" },
            ],
            correctOptionId: "thanks",
          },
        ],
      },
      {
        id: "actions-2",
        topicId: "topic-actions",
        order: 2,
        titleUz: "Yugur va oʻyna!",
        gameType: "match_pair",
        items: [
          {
            id: "ac2-1",
            wordId: "w-run",
            type: "word_build",
            promptUz: "Harflardan soʻz yigʻing",
            hintUz: "Yugurmoq",
            visual: "🏃",
            targetWord: "RUN",
            letters: ["N", "R", "U"],
          },
          {
            id: "ac2-2",
            wordId: "w-play",
            type: "match_pair",
            promptUz: "Harakatlarni juftlang",
            pairs: [
              { id: "acp1", en: "Run", uz: "Yugurmoq", visual: "🏃" },
              { id: "acp2", en: "Jump", uz: "Sakramoq", visual: "🦘" },
              { id: "acp3", en: "Read", uz: "Oʻqimoq", visual: "📖" },
              { id: "acp4", en: "Play", uz: "Oʻynamoq", visual: "⚽" },
            ],
          },
        ],
      },
    ],
  },
];
