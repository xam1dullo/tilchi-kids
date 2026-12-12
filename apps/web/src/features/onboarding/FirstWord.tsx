import { useEffect, useRef, useState } from "react";
import { course } from "../../course";
import { IconCheck, IconNext, IconSpeaker, IconStar } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
import "./first-word.css";

const fruits = [
  { id: "banana", uz: "Banan", en: "Banana", ru: "Банан", hint: "Uzun, sariq mevani top." },
  { id: "apple", uz: "Olma", en: "Apple", ru: "Яблоко", hint: "Qizil mevani top." },
  { id: "lemon", uz: "Limon", en: "Lemon", ru: "Лимон", hint: "Nordon, sariq mevani top." },
];
const rounds = [fruits[1], fruits[2], fruits[0]];

export function FirstWord({ t }: { t: (text: string) => string }) {
  const [round, setRound] = useState(0);
  const [choice, setChoice] = useState<string>();
  const [silent, setSilent] = useState(false);
  const listen = useRef<HTMLButtonElement>(null);
  const target = rounds[round];
  const solved = choice === target.id;
  const last = round === rounds.length - 1;
  const count = round + Number(solved);

  useEffect(() => () => stopSpeech(), []);

  function advance() {
    stopSpeech();
    setRound(last ? 0 : round + 1);
    setChoice(undefined);
    setSilent(false);
    listen.current?.focus({ preventScroll: true });
  }

  return (
    <section className="first-word" aria-label={t("Mevani top")}>
      <div className="first-word-score">
        <strong>{t("Mevani top")}</strong>
        <span role="img" aria-label={t(`3 ta yulduzdan ${count} tasi`)}>
          {rounds.map(({ id }, index) => <IconStar key={id} filled={index < count} />)}
        </span>
      </div>
      <button ref={listen} type="button" className="first-word-listen" onClick={() => {
        setSilent(false);
        speakEnglish(target[course], false, () => setSilent(true));
      }}>
        <IconSpeaker size={30} />
        <span lang={course}>{target[course]}</span>
      </button>
      {silent && <small role="status">{t("Ovoz chiqmadi. Soʻzni oʻqib koʻr.")}</small>}
      <div className="first-word-fruit">
        {fruits.map(({ id, uz }) => (
          <button key={id} type="button" data-fruit={id} aria-pressed={choice === id}
            aria-disabled={solved} onClick={() => { if (!solved) setChoice(id); }}>
            <img loading="lazy" src={`/art/fruit/${id}.webp`} width="96" height="96" alt="" />
            {t(uz)}
            {solved && choice === id && <IconCheck size={20} />}
          </button>
        ))}
      </div>
      <div className="first-word-result">
        <span role="status">
          {solved ? t(last ? "Uchalasini ham topding!" : "Toʻgʻri!")
            : choice ? t("Yana urinib koʻr! " + target.hint) : t("Soʻzni tingla va rasmni tanla.")}
        </span>
        {solved && (
          <button type="button" className="btn btn-green first-word-next" onClick={advance}>
            {t(last ? "Yana oʻynash" : "Keyingi soʻz")}
            <IconNext size={18} />
          </button>
        )}
      </div>
    </section>
  );
}
