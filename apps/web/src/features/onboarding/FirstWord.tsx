import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { course } from "../../course";
import { IconCheck, IconNext, IconPlay, IconSpeaker, IconStar } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
import "./first-word.css";

const banana = { id: "banana", uz: "Banan", en: "Banana", ru: "Банан", hint: "Uzun, sariq mevani top." };
const apple = { id: "apple", uz: "Olma", en: "Apple", ru: "Яблоко", hint: "Qizil mevani top." };
const lemon = { id: "lemon", uz: "Limon", en: "Lemon", ru: "Лимон", hint: "Nordon, sariq mevani top." };
const fruits = [banana, apple, lemon];
const rounds = [apple, lemon, banana];

type Props = {
  t: (text: string) => string;
  onStart: () => void;
  returnAction?: string;
  disabled: boolean;
  errorMsg: string | null;
};

export function FirstWord({ t, onStart, returnAction, disabled, errorMsg }: Props) {
  const [round, setRound] = useState(0);
  const [choice, setChoice] = useState<string>();
  const [silent, setSilent] = useState(false);
  const listen = useRef<HTMLButtonElement>(null);
  const finish = useRef<HTMLHeadingElement>(null);
  const advancing = useRef(false);
  const target = rounds[round];
  const solved = choice === target?.id;
  const last = round === rounds.length - 1;
  const complete = last && solved;
  const count = round + Number(solved);

  useEffect(() => () => stopSpeech(), []);

  useLayoutEffect(() => {
    if (complete) {
      stopSpeech();
      finish.current?.focus({ preventScroll: true });
      finish.current?.parentElement?.scrollIntoView({ block: "nearest" });
    } else if (advancing.current) {
      advancing.current = false;
      listen.current?.focus();
    }
  }, [complete, round]);

  function advance() {
    advancing.current = true;
    stopSpeech();
    setRound(last ? 0 : round + 1);
    setChoice(undefined);
    setSilent(false);
  }

  if (complete) {
    return (
      <section className="first-word first-word-finish" aria-labelledby="demo-finish">
        <div className="first-word-stars" role="img" aria-label={t("3 ta yulduzdan 3 tasi")}>
          <IconStar filled size={28} />
          <IconStar filled size={40} />
          <IconStar filled size={28} />
        </div>
        <h3 ref={finish} tabIndex={-1} id="demo-finish">
          {t("Uchalasini ham topding!")}
        </h3>
        <div className="first-word-recap">
          {rounds.map((fruit) => (
            <span key={fruit.id} lang={course}>
              <img src={`/art/fruit/${fruit.id}.webp`} width="48" height="48" alt={t(fruit.uz)} lang="uz" />
              {fruit[course]}
            </span>
          ))}
        </div>
        <button type="button" className="btn btn-green btn-full first-word-start" onClick={onStart} disabled={disabled}>
          <IconPlay />
          {t(returnAction ?? "Darsga oʻtish")}
        </button>
        {errorMsg && <span role="alert">{t(errorMsg)}</span>}
        <button type="button" className="btn first-word-next" onClick={advance} disabled={disabled}>
          {t("Yana oʻynash")}
        </button>
      </section>
    );
  }

  return (
    <section className="first-word" aria-label={t("Mevani top")}>
      <div className="first-word-score">
        <strong>{t("Mevani top")}</strong>
        <span role="img" aria-label={t(`3 ta yulduzdan ${count} tasi`)}>
          {rounds.map(({ id }, index) => (
            <IconStar key={id} filled={index < count} />
          ))}
        </span>
      </div>
      <button
        ref={listen}
        type="button"
        className="first-word-listen"
        onClick={() => {
          setSilent(false);
          if (target) speakEnglish(target[course], false, () => setSilent(true));
        }}
      >
        <IconSpeaker size={30} />
        <span lang={course}>{target?.[course]}</span>
      </button>
      {silent && <span aria-live="polite">{t("Ovoz chiqmadi. Soʻzni oʻqib koʻr.")}</span>}
      <div className="first-word-fruit">
        {fruits.map(({ id, uz }) => (
          <button
            key={id}
            type="button"
            data-fruit={id}
            aria-pressed={choice === id}
            aria-disabled={solved}
            onClick={() => {
              if (!solved) setChoice(id);
            }}
          >
            <img loading="lazy" src={`/art/fruit/${id}.webp`} width="96" height="96" alt="" />
            {t(uz)}
            {solved && choice === id && <IconCheck size={20} />}
          </button>
        ))}
      </div>
      <div className="first-word-result">
        <span role="status">
          {solved
            ? t("Toʻgʻri!")
            : choice
              ? t("Yana urinib koʻr! " + (target?.hint ?? ""))
              : t("Soʻzni tingla va rasmni tanla.")}
        </span>
        {solved && (
          <button type="button" className="btn btn-green first-word-next" onClick={advance}>
            {t("Keyingi soʻz")}
            <IconNext size={18} />
          </button>
        )}
      </div>
    </section>
  );
}
