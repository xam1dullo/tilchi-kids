import { useEffect, useRef, useState } from "react";
import type { VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { course } from "../../course";
import { IconSpeaker } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
import { stickerChoices } from "./stickerChoices";

type Props = {
  t: (text: string) => string;
  word: VocabEntry;
  muted: boolean;
  vocab: VocabEntry[];
  onClose: () => void;
};

export function StickerPractice({ t, word, vocab, muted, onClose }: Props) {
  const [options] = useState(() => stickerChoices(word, vocab));
  const [answer, setAnswer] = useState<VocabEntry>();
  const [silent, setSilent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const solved = answer?.id === word.id || options.length === 1;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
    return stopSpeech;
  }, [solved]);

  function listen(example: boolean) {
    setSilent(false);
    speakEnglish(example ? word.exampleEn : word.en, false, () => setSilent(true),
      example ? word.sentenceAudioEnUrl : word.audioEnUrl);
  }

  return (
    <section className="sticker-practice" aria-labelledby="sticker-title">
      <h3 id="sticker-title" tabIndex={-1} ref={heading}>
        {t(solved ? "Birga aytamiz" : "Bu soʻz nimani anglatadi?")}
      </h3>
      <div className="visual-lg" aria-hidden="true">
        <WordVisual visual={word.visual} imageUrl={word.imageUrl} />
      </div>
      {muted ? <strong lang={course}>{word.en}</strong> : <button type="button" className="btn" onClick={() => listen(false)}>
        <IconSpeaker /><span lang={course}>{word.en}</span>
      </button>}
      {silent && <small role="status">{t("Ovoz ishlamadi. Soʻzni oʻqib koʻr.")}</small>}
      {!solved && (
        <div className="row">
          {options.map(option => (
            <button key={option.id} type="button" className="btn btn-green"
              onClick={() => setAnswer(option)}>
              {t(option.uz)}
            </button>
          ))}
        </div>
      )}
      <div role="status">
        {solved ? (
          <>
            <strong>{answer && t("Topding! ")}{t(word.uz)}</strong>
            <p lang={course}>{word.exampleEn}</p>
            <p>{t(word.exampleUz)}</p>
          </>
        ) : answer && (
          <p><span lang={course}>{answer.en}</span> {t(`degani ${answer.uz.toLowerCase()}. Yana urinib koʻr!`)}</p>
        )}
      </div>
      {!muted && solved && word.exampleEn && (
        <button className="btn btn-green" type="button" onClick={() => listen(true)}>
          <IconSpeaker /> {t("Gapni eshitish")}
        </button>
      )}
      <button type="button" className="btn btn-surface" onClick={onClose}>
        {t("Stikerlarga qaytish")}
      </button>
    </section>
  );
}
