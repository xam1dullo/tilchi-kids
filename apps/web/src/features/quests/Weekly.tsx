import { useState } from "react";
import type { VocabEntry } from "../../api";
import { course } from "../../course";
import { IconCheck, IconSpeaker } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  words: VocabEntry[];
  t: (text: string) => string;
  storageKey: string;
  week: number;
};

export function Weekly({ words, t, storageKey, week }: Props) {
  const [step, setStep] = useState(() => {
    try { return localStorage.getItem(storageKey) === String(week) ? words.length : 0; }
    catch { return 0; }
  });
  const [miss, setMiss] = useState<VocabEntry>();
  const word = words[step];
  const done = !word;

  function answer(option: VocabEntry) {
    if (option.id !== word.id) {
      setMiss(option);
      return;
    }
    setMiss(undefined);
    setStep(step + 1);
    if (step + 1 === words.length) {
      try { localStorage.setItem(storageKey, String(week)); }
      catch { /* This optional exercise also works with blocked storage. */ }
    }
  }

  return (
    <section className="garden-week">
      <h2>{t("Haftaning uch soʻzi")}</h2>
      <div aria-live="polite">
        {done ? (
          <p>{t("Uchala soʻzni ham topding! Dushanba kuni yana mashq qilamiz.")}</p>
        ) : (
          <>
            <p>{t("Soʻzning maʼnosini top.")} {step + 1}/3</p>
            <button type="button" className="btn" onClick={() => speakEnglish(word.en, false, undefined, word.audioEnUrl)}>
              <IconSpeaker /><span lang={course}>{word.en}</span>
            </button>
            {miss && <p><span lang={course}>{miss.en}</span> · {t(miss.uz)}. {t("Yana urinib koʻr.")}</p>}
          </>
        )}
      </div>
      <div className="row">
        {done ? (
          <button type="button" className="btn" onClick={() => setStep(0)}>
            <IconCheck /> {t("Yana oʻynash")}
          </button>
        ) : words.map((_, index) => {
          const option = words[(index + week + step * 2) % words.length];
          return <button key={option.id} type="button" className="btn btn-green" onClick={() => answer(option)}>{t(option.uz)}</button>;
        })}
      </div>
    </section>
  );
}
