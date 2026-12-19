import { ageBandToProfileAge, parseAgeBand } from "@tilchi-kids/domain";

export const heroes = { owl: "Boyqush", fox: "Tulki", rabbit: "Quyon", bear: "Ayiq" };
export const themes = { garden: "Bogʻ", ocean: "Okean", berry: "Mevalar" };
export const ages = ["6–7", "8–9", "10+"];

export type HeroId = keyof typeof heroes;
export type Theme = keyof typeof themes;
export type Learner = {
  nickname: string;
  age: string;
  interest: string;
  hobby: string;
  hero: HeroId;
  theme: Theme;
};

export const defaultLearner: Learner = {
  nickname: "",
  age: "",
  interest: "",
  hobby: "",
  hero: "owl",
  theme: "garden",
};

export const interests = [
  {
    id: "animals",
    title: "Hayvonlar",
    label: "Hayvonlar",
    phrase: "hayvonlarga",
    topic: "topic-animals",
    related: "topic-nature",
  },
  {
    id: "transport",
    title: "Transport",
    label: "Transport",
    phrase: "transportga",
    topic: "topic-transport",
    related: "topic-city",
  },
  {
    id: "sea",
    title: "Dengiz jonivorlari",
    label: "Dengiz",
    phrase: "dengizga",
    topic: "topic-sea",
    related: "topic-weather",
  },
  {
    id: "nature",
    title: "Tabiat",
    label: "Tabiat",
    phrase: "tabiatga",
    topic: "topic-nature",
    related: "topic-seasons",
  },
];

export const hobbies = [
  {
    id: "art",
    title: "Ranglar",
    label: "Rasm chizish",
    phrase: "Rasm chizishni",
    topic: "topic-colors",
    related: "topic-shapes",
  },
  {
    id: "sports",
    title: "Sport",
    label: "Futbol",
    phrase: "Futbol oʻynashni",
    topic: "topic-sports",
    related: "topic-actions",
  },
  {
    id: "cooking",
    title: "Oshxona",
    label: "Ovqat pishirish",
    phrase: "Ovqat pishirishni",
    topic: "topic-kitchen",
    related: "topic-food",
  },
  {
    id: "building",
    title: "Shakllar va oʻlchamlar",
    label: "Kubik terish",
    phrase: "Kubiklardan uy qurishni",
    topic: "topic-shapes",
    related: "topic-toys",
  },
];

function choices(value: Learner) {
  return {
    interest: interests.find((item) => item.id === value.interest),
    hobby: hobbies.find((item) => item.id === value.hobby),
  };
}

export function introTopicIds(value: Learner): string[] {
  const { interest, hobby } = choices(value);
  return [interest?.topic, hobby?.topic, interest?.related, hobby?.related].filter((id): id is string => !!id);
}

export function firstTopic(value: Learner): string | undefined {
  const { interest, hobby } = choices(value);
  return interest?.title ?? hobby?.title;
}

export function biography(value: Learner): string {
  const { interest, hobby } = choices(value);
  return [interest && `Men ${interest.phrase} qiziqaman.`, hobby && `${hobby.phrase} yaxshi koʻraman.`]
    .filter(Boolean)
    .join(" ");
}

export const nicknameLimit = 14;
export function validNickname(text: string) {
  return text === "" || (text.length <= nicknameLimit && /^\p{L}[\p{L}\p{M}'ʻʼ‘’-]*$/u.test(text));
}

function canonicalProfileAge(age: unknown): string | undefined {
  if (age === "") return "";
  if (typeof age !== "string") return;
  if (ages.includes(age)) return age;
  const band = parseAgeBand(age);
  return band ? ageBandToProfileAge(band) : undefined;
}

export function parseLearner(input: unknown): Learner | undefined {
  if (!input || typeof input !== "object") return;
  const { nickname, age, interest, hobby, hero, theme } = input as Partial<Learner>;
  const canonicalAge = canonicalProfileAge(age);
  if (
    typeof nickname !== "string" ||
    !validNickname(nickname) ||
    canonicalAge === undefined ||
    (interest !== "" && (!interest || !interests.some((item) => item.id === interest))) ||
    (hobby !== "" && (!hobby || !hobbies.some((item) => item.id === hobby))) ||
    typeof hero !== "string" ||
    !Object.hasOwn(heroes, hero) ||
    typeof theme !== "string" ||
    !Object.hasOwn(themes, theme)
  )
    return;
  return { nickname, age: canonicalAge, interest, hobby, hero, theme };
}

const storageKey = (id: string) => `tilchi_kids_learner_v1:${id}`;

export function loadLearner(id: string): Learner | undefined {
  if (!id) return;
  try {
    const raw = localStorage.getItem(storageKey(id));
    return raw ? parseLearner(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}

export function saveLearner(id: string, value: Learner): void {
  const learner = parseLearner(value);
  if (!id || !learner) return;
  try {
    localStorage.setItem(storageKey(id), JSON.stringify(learner));
  } catch {
    /* The in-memory profile still works without storage. */
  }
}

const updatedKey = (id: string) => `tilchi_kids_learner_at_v1:${id}`;

export function loadLearnerUpdatedAt(id: string): number {
  if (!id) return 0;
  try {
    const value = Number(localStorage.getItem(updatedKey(id)));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function saveLearnerUpdatedAt(id: string, updatedAt: number): void {
  if (!id) return;
  try {
    localStorage.setItem(updatedKey(id), String(updatedAt));
  } catch {
    /* The in-memory profile still works without storage. */
  }
}

export function forgetLearner(id: string): void {
  if (!id) return;
  try {
    localStorage.removeItem(storageKey(id));
  } catch {
    /* Storage may be disabled. */
  }
}
