import type { ParentProfile, VocabEntry } from "../../api";

type Practice = NonNullable<ParentProfile["lastPractice"]>;

export function reviewWords(practice: Practice | undefined, vocab: VocabEntry[]) {
  return (practice?.reviewWordIds ?? []).flatMap((id) => {
    const word = vocab.find((entry) => entry.id === id);
    return word ? [word] : [];
  });
}

// The clipboard report deliberately excludes the child's name and account identifiers.
export function practiceReport(
  practice: Practice,
  words: VocabEntry[],
  language: string,
  t: (s: string) => string,
) {
  return [
    "Tilchi Kids · " + t(language),
    t(practice.lessonTitleUz),
    t(`Mustaqil javoblar soni ${practice.independent}. Yordam bilan ${practice.assisted}. Topilmagan javoblar soni ${practice.missed}.`),
    t(`Qayta mashqda ${practice.recalled} ta javobni yordamsiz topdi.`),
    ...words.map((word) => `${t("Birga ayting")} «${word.en}». ${word.exampleEn} ${t(word.exampleUz)}`),
  ].join("\n");
}
