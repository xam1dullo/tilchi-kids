import { useLayoutEffect, useRef, useState } from "react";
import type { VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { course } from "../../course";
import { IconCards, IconCheck, IconClose, IconSpeaker } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
import { rescueDeck } from "./rescueDeck";
import "./rescue.css";

type Props = {
  vocab: VocabEntry[];
  lessonIds: string[];
  reviewIds: string[];
  muted: boolean;
  t: (text: string) => string;
};

export function WordRescue({ vocab, lessonIds, reviewIds, muted, t }: Props) {
  const makeDeck = () => rescueDeck(vocab, reviewIds, lessonIds);
  const [deck, setDeck] = useState(makeDeck);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const round = deck[index];
  if (!round) return null;

  return <>
    <button type="button" className="rescue-start" aria-haspopup="dialog" onClick={() => {
      stopSpeech();
      setAttempt(n => n + 1);
      setDeck(makeDeck());
      setIndex(0);
      dialog.current?.showModal();
    }}>
      <IconCards size={24} /> {t("Soʻzni top")}
    </button>
    <dialog ref={dialog} className="rescue-game" aria-label={t("Soʻzni top")} onClose={stopSpeech}>
      {attempt > 0 && <Question key={attempt + round.target.id} {...round} t={t} muted={muted} index={index} total={deck.length}
        close={() => dialog.current?.close()} next={() => setIndex(index + 1)} />}
    </dialog>
  </>;
}

function Question({ target, options, t, muted, index, total, next, close }:
  ReturnType<typeof rescueDeck>[number] & Pick<Props, "t" | "muted"> & {
    index: number; total: number; next: () => void; close: () => void;
  }) {
  const [misses, setMisses] = useState<VocabEntry[]>([]);
  const [solved, setSolved] = useState(false);
  const [silent, setSilent] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const last = index + 1 === total;
  const wrong = misses.at(-1);

  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.closest("dialog")?.scrollTo(0, 0);
    return stopSpeech;
  }, []);

  function listen() {
    setSilent(false);
    speakEnglish(target.en, false, () => setSilent(true), target.audioEnUrl);
  }

  return <div className="rescue-round">
    <header>
      <strong>{t("Soʻzni top")} · {index + 1} / {total}</strong>
      {!muted && !silent && <button type="button" aria-label={t("Soʻzni eshitish")} onClick={listen}>
        <IconSpeaker size={24} />
      </button>}
      <button type="button" onClick={close} aria-label={t("Chiqish")}><IconClose size={24} /></button>
    </header>
    <div className="rescue-art" aria-hidden="true"><WordVisual visual={target.visual} imageUrl={target.imageUrl} /></div>
    <h2 tabIndex={-1} ref={title}>{t(target.uz)}</h2>
    <p role="status">{solved ? t(misses.length ? "Endi topding!" : "Barakalla!") :
      wrong ? <><span lang={course}>{wrong.en}</span> {t("degani")} {t(wrong.uz)}. {t("Yana tanla.")}</> :
      t(course === "ru" ? "Ruschasini tanla." : "Inglizchasini tanla.")}</p>
    <div className="rescue-choices">
      {options.map(word => {
        const right = word.id === target.id;
        return <button type="button" key={word.id}
          className={solved && right ? "btn rescue-right" : "btn btn-surface"}
          disabled={solved || misses.includes(word)}
          onClick={() => {
            if (!right) return setMisses([...misses, word]);
            setSolved(true);
            if (!muted && !silent) listen();
          }}>
          {solved && right && <IconCheck size={22}/>}<span lang={course}>{word.en}</span>
        </button>;
      })}
    </div>
    {solved && <footer>
      <button type="button" className="btn btn-green" onClick={last ? close : next}>
        {t(last ? "Natijaga qaytish" : "Keyingi soʻz")}
      </button>
    </footer>}
    {silent && <small role="status">{t("Ovoz ishlamadi. Soʻzni oʻqib koʻr.")}</small>}
  </div>;
}
