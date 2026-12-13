import { StepTrack } from "../StepTrack";
import { useEffect, useState } from "react";
import type { VocabEntry } from "../../../api";
import { IconButton } from "../../../components/IconButton";
import { WordVisual } from "../../../components/WordVisual";
import { shuffled } from "./shuffled";
import { course } from "../../../course";
import { IconClose, IconSpeaker } from "../../../icons";
import { playTone, speakEnglish, stopSpeech } from "../../../sound";

const fruitIds = new Set(["w-apple", "w-banana", "w-grape", "w-strawberry", "w-lemon", "w-cherry", "w-blueberry"]);
export function marketWords(vocab: VocabEntry[]) {
  return vocab.filter((w) => fruitIds.has(w.id));
}

interface Props {
  t: (text: string) => string;
  words: VocabEntry[];
  muted: boolean;
  recall: boolean;
  onExit: () => void;
  onCompleted?: (ids: string[]) => void;
}

export function MarketGame({ t, words, muted, onExit, recall, onCompleted }: Props) {
  const makeOrder = () => (recall ? shuffled(words.slice(0, 2)) : shuffled(words).slice(0, 3));
  const [order, setOrder] = useState(makeOrder);
  const [stalls, setStalls] = useState(() => shuffled(recall ? words : order));
  const [count, setCount] = useState(0);
  const [miss, setMiss] = useState<VocabEntry>();
  const target = order[count];

  useEffect(() => {
    if (target && !muted) speakEnglish(target.en, false, undefined, target.audioEnUrl);
    return stopSpeech;
  }, [target, muted]);

  function choose(word: VocabEntry) {
    if (!target || word.id !== target.id) {
      setMiss(word);
      if (!muted) speakEnglish(word.en, true, undefined, word.audioEnUrl);
      return;
    }
    setMiss(undefined);
    setCount(count + 1);
    const complete = count + 1 === order.length;
    playTone(complete ? "win" : "ok", muted);
    if (complete && recall) onCompleted?.(order.map((entry) => entry.id));
  }

  return (
    <main className="study-scene study-orchard">
      <section className="lesson-stage study-sheet fruit-market">
        <header className="lesson-header">
          <IconButton label={t("Chiqish")} onClick={onExit}>
            <IconClose />
          </IconButton>
          <strong>{t(recall ? "Eslab koʻramiz" : "Tilchi bozori")}</strong>
          <span>
            {count}/{order.length}
          </span>
        </header>
        <StepTrack label={t("Raund progressi")} completed={count} total={order.length} />
        <h1 aria-live="polite">
          {t(
            recall
              ? target
                ? "Mos rasmni top"
                : "Ikkalasini ham topding!"
              : target
                ? "Savatga qaysi mevani solamiz?"
                : "Savat toʻldi!",
          )}
        </h1>
        {target &&
          (muted ? (
            <strong lang={course}>{target.en}</strong>
          ) : (
            <button
              type="button"
              className="btn btn-green"
              aria-label={t("Soʻzni eshitish")}
              onClick={() => speakEnglish(target.en, false, undefined, target.audioEnUrl)}
            >
              <IconSpeaker />
              <span lang={course}>{target.en}</span>
            </button>
          ))}
        <div className="market-stalls">
          {(target ? stalls : order).map((word) =>
            target ? (
              <button
                type="button"
                key={word.id}
                onClick={() => choose(word)}
                disabled={order.slice(0, count).includes(word)}
                aria-label={t(word.uz)}
              >
                <WordVisual visual={word.visual} />
                <span>{t(word.uz)}</span>
              </button>
            ) : (
              <div key={word.id}>
                <WordVisual visual={word.visual} />
                <strong lang={course}>{word.en}</strong>
              </div>
            ),
          )}
        </div>
        <p role="status">
          {miss ? (
            <>
              <span lang={course}>{miss.en}</span> {t(`degani ${miss.uz.toLowerCase()}. Yana tanlab koʻr!`)}
            </>
          ) : target && muted ? (
            t("Soʻzni oʻqi va rasmni tanla.")
          ) : target ? (
            t(recall ? "Soʻzni tingla va rasmni tanla." : "Soʻzni tingla va mevani tanla.")
          ) : (
            t(recall ? "Endi ikkala soʻzni ham aytib koʻr." : "Endi uchala mevani oʻzing aytib koʻr.")
          )}
        </p>
        {!target && (
          <>
            <button
              type="button"
              className="btn btn-green"
              onClick={() => {
                const next = makeOrder();
                setOrder(next);
                setStalls(shuffled(recall ? words : next));
                setCount(0);
              }}
            >
              {t("Yana oʻynash")}
            </button>
            <button type="button" className="btn btn-surface" onClick={onExit}>
              {t("Xaritaga qaytish")}
            </button>
          </>
        )}
      </section>
    </main>
  );
}
