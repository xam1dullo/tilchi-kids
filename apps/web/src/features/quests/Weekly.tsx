import { restoreWeeklyWords } from "./weeklyWords";
import { useEffect, useState } from "react";
import { kidsApi, type PathResponse, type VocabEntry } from "../../api";
import { course } from "../../course";
import { IconCheck, IconSpeaker, IconStar } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  words: VocabEntry[];
  t: (text: string) => string;
  storageKey: string;
  week: number;
  muted: boolean;
  weekly?: PathResponse["weekly"];
};

export function Weekly({ words: vocab, t, storageKey, week, muted, weekly }: Props) {
  const targetsKey = `${storageKey}:targets`;
  const [words] = useState(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(targetsKey);
    } catch {
      /* Keep the selection in memory when storage is blocked. */
    }
    const remote = weekly?.week === week && weekly.ids.length === 3 ? JSON.stringify({ week, ids: weekly.ids }) : null;
    return restoreWeeklyWords(vocab, week, remote ?? saved);
  });
  useEffect(() => {
    try {
      localStorage.setItem(targetsKey, JSON.stringify({ week, ids: words.map((word) => word.id) }));
    } catch {
      /* Storage is optional. */
    }
    if (words.length === 3 && !(weekly?.week === week && weekly.ids.join() === words.map((word) => word.id).join())) {
      void kidsApi.saveWeeklyTargets(week, words.map((word) => word.id)).catch(() => undefined);
    }
  }, [targetsKey, week, words, weekly]);
  const [step, setStep] = useState(() => {
    try {
      const localDone = localStorage.getItem(storageKey) === String(week);
      return localDone || (weekly?.week === week && weekly.completed) ? words.length : 0;
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    if (weekly?.week === week && weekly.completed) return;
    try {
      if (localStorage.getItem(storageKey) === String(week)) void kidsApi.completeWeekly(week).catch(() => undefined);
    } catch {
      /* Nothing to upload when storage is blocked. */
    }
  }, [storageKey, week, weekly]);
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
      void kidsApi.completeWeekly(week).catch(() => undefined);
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
