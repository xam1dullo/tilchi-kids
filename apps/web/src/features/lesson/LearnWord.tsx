import { useState } from "react";
import type { GameItem, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { course } from "../../course";
import { IconSpeaker } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  t: (text: string) => string;
  item: Extract<GameItem, { type: "learn_card" }>;
  word?: VocabEntry;
  muted?: boolean;
};

export function LearnWord({ t, item, word, muted }: Props) {
  const [failed, setFailed] = useState(false);

  function play(slow: boolean, sentence = false) {
    setFailed(false);
    const text = sentence ? item.exampleEn : item.wordEn;
    const url = sentence ? word?.sentenceAudioEnUrl : word?.audioEnUrl;
    speakEnglish(text, slow, () => setFailed(true), url);
  }

  return (
    <div className="learn-card">
      <div className="learn-visual-stage" aria-hidden="true">
        <WordVisual visual={item.visual} imageUrl={item.visual === word?.visual ? word.imageUrl : null} />
      </div>
      <div className="learn-definition">
        <strong lang={course}>{item.wordEn}</strong>
        <h2>{t(item.wordUz)}</h2>
      </div>
      <div className="speaker-row">
        <button type="button" className="btn btn-blue" disabled={muted} onClick={() => play(false)}>
          <IconSpeaker />
          {t("Soʻzni eshitish")}
        </button>
        <button type="button" className="btn btn-surface" disabled={muted} onClick={() => play(true)}>
          {t("Sekin")}
        </button>
      </div>
      {failed && <small role="status">{t("Ovoz ishlamadi. Soʻzni oʻqib koʻr.")}</small>}
      <details className="learn-example">
        <summary>{t("Gapda qanday aytamiz?")}</summary>
        <strong lang={course}>{item.exampleEn}</strong>
        <p>{t(item.exampleUz)}</p>
        <button type="button" className="btn btn-surface" disabled={muted} onClick={() => play(true, true)}>
          <IconSpeaker size={20} />
          {t("Gapni eshitish")}
        </button>
      </details>
    </div>
  );
}
