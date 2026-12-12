import { WordRescue } from "./WordRescue";
import { useState } from "react";
import type { LessonDetail, ParentProfile, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { course } from "../../course";
import { speakEnglish } from "../../sound";
import { decorations, gardenState } from "../path/garden";

type Props = {
  lesson: LessonDetail;
  practice: NonNullable<ParentProfile["lastPractice"]>;
  profile: ParentProfile;
  drops: number;
  vocab: VocabEntry[];
  muted: boolean;
  t: (value: string) => string;
};

export function PracticeResult({ lesson, practice, profile, drops, vocab, muted, t }: Props) {
  const [translation, setTranslation] = useState("");
  const [silent, setSilent] = useState(false);
  const { independent, assisted, missed, recalled } = practice;
  const total = independent + assisted + missed;
  const title = recalled ? "Eslab qolding!" : independent && independent === total
    ? "Hammasi toʻgʻri!" : "Bekatdan oʻtding!";
  const ids = new Set(lesson.items.flatMap(item => item.type === "learn_card" ? []
    : "pairs" in item ? item.pairs.map(pair => pair.id) : [item.wordId]));
  const words = vocab.filter(word => ids.has(word.id)).sort((a, b) =>
    Number(practice.reviewWordIds.includes(b.id)) - Number(practice.reviewWordIds.includes(a.id)));
  const garden = gardenState(profile, null);
  const unlocked = decorations.filter(d => garden.drops >= d.drops && garden.drops - drops < d.drops && d.drops > 0);
  return <>
    <h1>{t(title)}</h1>
    {recalled > 0 ? <p>{t(`Takrorlaganda ${recalled} ta savolga oʻzing javob berding.`)}</p>
      : independent > 0 && independent < total ? <p>{t(`${total} ta savoldan ${independent} tasini mustaqil topding.`)}</p>
      : independent === 0 && <p>{t("Birga mashq qildik. Yana bir bor urinib koʻr!")}</p>}
    {words.length > 0 && <div className="practice-words" role="group" aria-label={t("Bugungi soʻzlar")}>
      {words.slice(0, 4).map(word => (
        <button type="button" key={word.id} onClick={() => {
          setTranslation(word.uz);
          setSilent(false);
          if (!muted) speakEnglish(word.en, false, () => setSilent(true), word.audioEnUrl);
        }}>
          <WordVisual visual={word.visual} imageUrl={word.imageUrl} />
          <span lang={course}>{word.en}</span>
        </button>
      ))}
    </div>}
    {words.length > 0 && <p role="status">{silent && t("Ovoz ishlamadi. ")}{t(translation || (muted ? "Tarjimasini koʻrish uchun soʻzni bos." : "Yana eshitish uchun soʻzni bos."))}</p>}
    {practice.reviewWordIds.length > 0 && words.length > 0 && (
      <WordRescue vocab={vocab} reviewIds={practice.reviewWordIds} lessonIds={[...ids]} muted={muted} t={t} />
    )}
    {unlocked.length > 0 && <strong>{t(`Yangi meva: ${unlocked.map(d => d.title).join(", ")}!`)}</strong>}
  </>;
}
