import { restoreWeeklyWords } from "./weeklyWords";
import { useEffect, useState } from "react";
import type { VocabEntry } from "../../api";
import { course } from "../../course";
import { IconCheck, IconSpeaker, IconStar } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  words: VocabEntry[];
  t: (text: string) => string;
  storageKey: string;
  week: number;
  muted: boolean;
};

export function Weekly({ words: vocab, t, storageKey, week, muted }: Props) {
  const targetsKey = `${storageKey}:targets`;
  const [words] = useState(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(targetsKey);
    } catch {
      /* Keep the selection in memory when storage is blocked. */
    }
    return restoreWeeklyWords(vocab, week, saved);
  });
  useEffect(() => {
    try {
      localStorage.setItem(targetsKey, JSON.stringify({ week, ids: words.map((word) => word.id) }));
    } catch {
      /* Storage is optional. */
    }
  }, [targetsKey, week, words]);
  const [step, setStep] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === String(week) ? words.length : 0;
    } catch {
      return 0;
    }
  });
  const [miss, setMiss] = useState<VocabEntry>();
  const word = words[step];
  const done = !word;

  function answer(option: VocabEntry) {
    if (!word || option.id !== word.id) {
      setMiss(option);
      return;
    }
    setMiss(undefined);
    setStep(step + 1);
    if (step + 1 === words.length) {
      try {
        localStorage.setItem(storageKey, String(week));
      } catch {
        /* This optional exercise also works with blocked storage. */
      }
    }
  }

  return (
    <section className="garden-week">
      <div className="row-between">
        <h2>{t("Haftaning uch soʻzi")}</h2>
        <span className="weekly-stars" aria-hidden="true">
          {words.map((w, i) => (
            <IconStar key={w.id} filled={i < step} />
          ))}
        </span>
      </div>
      <div aria-live="polite">
        {done ? (
          <p>{t("Uchala soʻzni ham topding! Dushanba kuni yana mashq qilamiz.")}</p>
        ) : (
          <>
            <p>
              {t("Soʻzning maʼnosini top.")} {step + 1}/3
            </p>
            {muted ? (
              <strong lang={course}>{word.en}</strong>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => speakEnglish(word.en, false, undefined, word.audioEnUrl)}
              >
                <IconSpeaker />
                <span lang={course}>{word.en}</span>
              </button>
            )}
            {miss && (
              <p>
                <span lang={course}>{miss.en}</span> · {t(miss.uz)}. {t("Yana urinib koʻr.")}
              </p>
            )}
          </>
        )}
      </div>
      <div className="row">
        {done ? (
          <button type="button" className="btn" onClick={() => setStep(0)}>
            <IconCheck /> {t("Yana oʻynash")}
          </button>
        ) : (
          words.map((_, index) => {
            const option = words[(index + week + step * 2) % words.length];
            if (!option) return null;
            return (
              <button key={option.id} type="button" className="btn btn-green" onClick={() => answer(option)}>
                {t(option.uz)}
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
