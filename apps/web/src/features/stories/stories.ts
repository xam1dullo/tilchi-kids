import type { HeroId } from "../profile/profile";

export type StoryQuestion = {
  promptUz: string;
  options: { id: string; labelUz: string; en?: string }[];
  correctId: string;
  hintUz: string;
};

export type StoryTurn = {
  id: string;
  hero: HeroId;
  speakerUz: string;
  en: string;
  uz: string;
  question?: StoryQuestion;
};

export type KidStory = {
  id: string;
  titleUz: string;
  titleEn: string;
  hero: HeroId;
  badgeUz: string;
  turns: StoryTurn[];
};

export const KID_STORIES: KidStory[] = [
  {
    id: "story-red-apple",
    titleUz: "Qizil olma!",
    titleEn: "Red Apple!",
    hero: "fox",
    badgeUz: "Ranglar va mevalar",
    turns: [
      {
        id: "ra-1",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Hello, Rabbit! Look at the tree!",
        uz: "Salom, Quyon! Daraxtga qara!",
      },
      {
        id: "ra-2",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "Wow! I see a big red apple.",
        uz: "Voy! Men katta qizil olmani koʻryapman.",
        question: {
          promptUz: "Quyon daraxtda qanday meva koʻrdi?",
          options: [
            { id: "a", labelUz: "Qizil olma", en: "Red apple" },
            { id: "b", labelUz: "Sariq banan", en: "Yellow banana" },
          ],
          correctId: "a",
          hintUz: "Red degani qizil, apple esa olma.",
        },
      },
      {
        id: "ra-3",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Do you like apples?",
        uz: "Olmani yaxshi koʻrasanmi?",
      },
      {
        id: "ra-4",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "Yes! Red apples are sweet!",
        uz: "Ha! Qizil olmalar shirin!",
        question: {
          promptUz: "Quyon olmani yaxshi koʻradimi?",
          options: [
            { id: "yes", labelUz: "Ha, juda yaxshi koʻradi" },
            { id: "no", labelUz: "Yoʻq, yoqtirmaydi" },
          ],
          correctId: "yes",
          hintUz: "Quyon 'Yes!' dedi.",
        },
      },
      {
        id: "ra-5",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Let us share the red apple!",
        uz: "Kel, qizil olmani boʻlishib yeymiz!",
      },
    ],
  },
  {
    id: "story-hello-friend",
    titleUz: "Salom, doʻstim!",
    titleEn: "Hello, Friend!",
    hero: "owl",
    badgeUz: "Salomlashish",
    turns: [
      {
        id: "hf-1",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "Good morning, Bear!",
        uz: "Xayrli tong, Ayiq!",
      },
      {
        id: "hf-2",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Good morning, Owl! How are you?",
        uz: "Xayrli tong, Boyqush! Qalaysan?",
        question: {
          promptUz: "'Good morning' qanday maʼno beradi?",
          options: [
            { id: "m", labelUz: "Xayrli tong" },
            { id: "n", labelUz: "Xayrli tun" },
          ],
          correctId: "m",
          hintUz: "Morning bu tong degani.",
        },
      },
      {
        id: "hf-3",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "I am happy today!",
        uz: "Men bugun xursandman!",
      },
      {
        id: "hf-4",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Me too! Let us play together.",
        uz: "Men ham! Kel, birga oʻynaymiz.",
        question: {
          promptUz: "Boyqush va Ayiq nima qilmoqchi?",
          options: [
            { id: "play", labelUz: "Birga oʻynashmoqchi" },
            { id: "sleep", labelUz: "Uxlashmoqchi" },
          ],
          correctId: "play",
          hintUz: "'Play' soʻzi oʻynamoq degani.",
        },
      },
      {
        id: "hf-5",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "Thank you, my friend!",
        uz: "Rahmat, doʻstim!",
      },
    ],
  },
  {
    id: "story-counting-stars",
    titleUz: "Nechta yulduz?",
    titleEn: "How Many Stars?",
    hero: "rabbit",
    badgeUz: "Sonlar",
    turns: [
      {
        id: "cs-1",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "Look up! One, two, three stars!",
        uz: "Tepaga qara! Bir, ikki, uchta yulduz!",
        question: {
          promptUz: "Quyon nechta yulduz sanadi?",
          options: [
            { id: "3", labelUz: "3 ta yulduz" },
            { id: "5", labelUz: "5 ta yulduz" },
          ],
          correctId: "3",
          hintUz: "One, two, three bu bir, ikki, uch.",
        },
      },
      {
        id: "cs-2",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "I see one more star! Now there are four!",
        uz: "Men yana bitta yulduz koʻryapman! Endi toʻrtta!",
      },
      {
        id: "cs-3",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "Four bright yellow stars!",
        uz: "Toʻrtta yorqin sariq yulduz!",
        question: {
          promptUz: "Yulduzlar qanday rangda?",
          options: [
            { id: "y", labelUz: "Sariq", en: "Yellow" },
            { id: "g", labelUz: "Yashil", en: "Green" },
          ],
          correctId: "y",
          hintUz: "Yellow degani sariq.",
        },
      },
      {
        id: "cs-4",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "Good night, little stars!",
        uz: "Xayrli tun, kichik yulduzchalar!",
      },
    ],
  },
  {
    id: "story-my-garden",
    titleUz: "Mening bogʻim",
    titleEn: "My Garden",
    hero: "bear",
    badgeUz: "Tabiat",
    turns: [
      {
        id: "mg-1",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Welcome to my green garden!",
        uz: "Mening yashil bogʻimga xush kelibsan!",
      },
      {
        id: "mg-2",
        hero: "fox",
        speakerUz: "Tulki",
        en: "The flowers are blue and yellow!",
        uz: "Gullar koʻk va sariq ekan!",
        question: {
          promptUz: "Bogʻdagi gullar qanday rangda?",
          options: [
            { id: "by", labelUz: "Koʻk va sariq" },
            { id: "rw", labelUz: "Qizil va oq" },
          ],
          correctId: "by",
          hintUz: "Blue koʻk, yellow esa sariq.",
        },
      },
      {
        id: "mg-3",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "I give water to my small tree every day.",
        uz: "Men har kuni kichik daraxtimga suv quyaman.",
      },
      {
        id: "mg-4",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Your tree grows big and strong!",
        uz: "Daraxting katta va baquvvat oʻsyapti!",
        question: {
          promptUz: "Ayiq har kuni daraxtiga nima beradi?",
          options: [
            { id: "w", labelUz: "Suv", en: "Water" },
            { id: "s", labelUz: "Qor", en: "Snow" },
          ],
          correctId: "w",
          hintUz: "Water degani suv.",
        },
      },
      {
        id: "mg-5",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Come back tomorrow, Fox!",
        uz: "Ertaga yana kel, Tulki!",
      },
    ],
  },
  {
    id: "story-little-cat",
    titleUz: "Kichkina mushukcha",
    titleEn: "Little Cat",
    hero: "bear",
    badgeUz: "Hayvonlar",
    turns: [
      {
        id: "lc-1",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Look, Fox! A little white cat is here.",
        uz: "Qara, Tulki! Bu yerda kichkina oq mushukcha bor.",
      },
      {
        id: "lc-2",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Hello, little cat! Do you want milk?",
        uz: "Salom, kichkina mushukcha! Sut ichasanmi?",
        question: {
          promptUz: "Tulki mushukchaga nima taklif qildi?",
          options: [
            { id: "milk", labelUz: "Sut", en: "Milk" },
            { id: "bread", labelUz: "Non", en: "Bread" },
          ],
          correctId: "milk",
          hintUz: "Milk degani sut.",
        },
      },
      {
        id: "lc-3",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "The cat drinks milk and smiles.",
        uz: "Mushukcha sut ichdi va jilmaydi.",
      },
      {
        id: "lc-4",
        hero: "fox",
        speakerUz: "Tulki",
        en: "Now the cat is happy! She is our friend.",
        uz: "Endi mushukcha xursand! U bizning doʻstimiz.",
        question: {
          promptUz: "Mushukchaning kayfiyati qanday?",
          options: [
            { id: "happy", labelUz: "Xursand", en: "Happy" },
            { id: "sad", labelUz: "Xafa", en: "Sad" },
          ],
          correctId: "happy",
          hintUz: "Happy degani xursand.",
        },
      },
      {
        id: "lc-5",
        hero: "bear",
        speakerUz: "Ayiq",
        en: "Let us play together in the sun!",
        uz: "Kel, quyosh ostida birga oʻynaymiz!",
      },
    ],
  },
  {
    id: "story-blue-sea",
    titleUz: "Moviy dengiz",
    titleEn: "Blue Sea",
    hero: "owl",
    badgeUz: "Dengiz",
    turns: [
      {
        id: "bs-1",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "Look down, Rabbit! The sea is blue.",
        uz: "Pastga qara, Quyon! Dengiz moviy rangda.",
      },
      {
        id: "bs-2",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "I see two orange fish swimming!",
        uz: "Men ikkita toʻq sariq baliq suzayotganini koʻryapman!",
        question: {
          promptUz: "Quyon nechta baliq koʻrdi?",
          options: [
            { id: "2", labelUz: "2 ta baliq" },
            { id: "4", labelUz: "4 ta baliq" },
          ],
          correctId: "2",
          hintUz: "Two degani ikki.",
        },
      },
      {
        id: "bs-3",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "And there is a big whale!",
        uz: "Ana u yerda esa katta kit bor!",
      },
      {
        id: "bs-4",
        hero: "rabbit",
        speakerUz: "Quyon",
        en: "The whale says hello with water!",
        uz: "Kit suv sepib salom beryapti!",
        question: {
          promptUz: "Katta dengiz hayvoni nima edi?",
          options: [
            { id: "whale", labelUz: "Kit", en: "Whale" },
            { id: "bird", labelUz: "Qush", en: "Bird" },
          ],
          correctId: "whale",
          hintUz: "Whale bu kit degani.",
        },
      },
      {
        id: "bs-5",
        hero: "owl",
        speakerUz: "Boyqush",
        en: "Goodbye, blue sea! See you soon!",
        uz: "Xayr, moviy dengiz! Tez orada koʻrishamiz!",
      },
    ],
  }
];

export function readCompletedStoryIds(storageKey: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveCompletedStoryId(storageKey: string, storyId: string): string[] {
  const existing = readCompletedStoryIds(storageKey);
  if (existing.includes(storyId)) return existing;
  const next = [...existing, storyId];
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  return next;
}
