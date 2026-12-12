import { useEffect, useRef, useState } from "react";
import type { ReviewRating, TrainingCard } from "../../api";
import { course } from "../../course";
import { StepTrack } from "../lesson/StepTrack";
import "./training.css";
import { WordVisual } from "../../components/WordVisual";
import { IconCards, IconCheck, IconClose, IconNext, IconSpeaker, IconSpeakerOff } from "../../icons";
import { playTone, speakEnglish, stopSpeech } from "../../sound";

type Props = {
  t: (text: string) => string;
  cards: TrainingCard[];
  muted: boolean;
  busy: boolean;
  errorMsg?: string | null;
  onToggleMute: () => void;
  onFinish: (reviews: Array<{ wordId: string; rating: ReviewRating }>) => void;
  onExit: () => void;
};

export function TrainingDeck({
  t,
  cards,
  muted,
  busy,
  errorMsg,
  onToggleMute,
  onFinish,
  onExit,
}: Props) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviews, setReviews] = useState<Array<{ wordId: string; rating: ReviewRating }>>([]);
  const [done, setDone] = useState(false);

  const [audioFailed, setAudioFailed] = useState(false);
  const ratings = useRef<HTMLDivElement>(null);
  const current = cards[index];

  function play(slow = false, sentence = false) {
    const { word } = current;
    setAudioFailed(false);
    speakEnglish(
      sentence ? word.exampleEn : word.en,
      slow,
      () => setAudioFailed(true),
      sentence ? word.sentenceAudioEnUrl : word.audioEnUrl,
    );
  }

  useEffect(() => {
    setAudioFailed(false);
    if (current && !done && !muted) play();
    return () => stopSpeech();
  }, [current, done, muted]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index, done]);

  useEffect(() => {
    if (revealed) ratings.current?.scrollIntoView({ block: "nearest" });
  }, [revealed, audioFailed]);

  if (cards.length === 0) {
    return (
      <main className="lesson-stage training-deck">
        <header className="lesson-header">
          <button
            type="button"
            aria-label={t("Chiqish")}
            className="btn btn-surface icon-btn"
            onClick={onExit}
          >
            <IconClose />
          </button>
          <strong>{t("Kartochkalar")}</strong>
        </header>
        <section className="card">
          <h1>{t("Hozircha takrorlash uchun karta yoʻq")}</h1>
          <p>{t("Yangi darsni tugatsang, bu yerda soʻzlar paydo boʻladi.")}</p>
          <button type="button" className="btn btn-blue" onClick={onExit}>
            {t("Orqaga")}
          </button>
        </section>
      </main>
    );
  }

  if (done) {
    const easyCount = reviews.filter((r) => r.rating === "easy").length;
    const hardCount = reviews.filter((r) => r.rating === "hard").length;
    const againCount = reviews.filter((r) => r.rating === "again").length;

    return (
      <main className="lesson-stage training-deck">
        <section className="card confetti-stage">
          <IconCheck size={48} />
          <h1>{t("Takrorlash yakunlandi!")}</h1>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
          <dl className="practice-results">
            <div><dt>{t("Oson")}</dt><dd>{easyCount}</dd></div>
            <div><dt>{t("Qiyin")}</dt><dd>{hardCount}</dd></div>
            <div><dt>{t("Yana")}</dt><dd>{againCount}</dd></div>
          </dl>
          {againCount > 0 && (
            <p>
              {t("Yana mashq qilamiz")}
              <br />
              <strong lang={course}>
                {cards
                  .filter((_, i) => reviews[i]?.rating === "again")
                  .map(({ word }) => word.en)
                  .join(", ")}
              </strong>
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            className="btn btn-green btn-full"
            onClick={() => onFinish(reviews)}
          >
            {t(busy ? "Saqlanmoqda..." : "Natijani saqlash")} <IconNext />
          </button>
        </section>
      </main>
    );
  }

  function handleRate(rating: ReviewRating) {
    if (!current) return;
    playTone(rating === "easy" ? "ok" : "tap", muted);
    const nextReviews = [...reviews, { wordId: current.word.id, rating }];
    setReviews(nextReviews);
    setRevealed(false);
    if (index + 1 >= cards.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  const pct = Math.round((index / cards.length) * 100);
  const levelLabel =
    current.level === "mastered"
      ? "Mustahkam"
      : current.level === "familiar"
        ? "Tanish"
        : current.level === "learning"
          ? "Oʻrganilmoqda"
          : "Yangi";

  return (
    <main className="lesson-stage training-deck">
      <header className="lesson-header">
        <button
          type="button"
          aria-label={t("Chiqish")}
          className="btn btn-surface icon-btn"
          onClick={() => {
            stopSpeech();
            onExit();
          }}
        >
          <IconClose />
        </button>
        <strong>
          {t("Kartochkalar")}
          <span className="num stat-key">{index + 1}/{cards.length}</span>
        </strong>
        <button
          type="button"
          aria-label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
          aria-pressed={muted}
          className="btn btn-surface icon-btn"
          onClick={onToggleMute}
        >
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </button>
      </header>

      <StepTrack label={t("Takrorlash jarayoni")} completed={index} total={cards.length} percent={pct} />

      <section className="flashcard">
        <div className="row-between" style={{ width: "100%" }}>
          <span className="stat-key">{t(levelLabel)}</span>
          {current.due && <span className="stat-key">{t("Takrorlash vaqti")}</span>}
        </div>

        <div className="training-word" aria-live="polite">
          <div className="visual-lg">
            <WordVisual visual={current.word.visual} imageUrl={current.word.imageUrl} />
          </div>
          <h1 lang={course}>{current.word.en}</h1>
        </div>

        <div className="speaker-row">
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => play()}
          >
            <IconSpeaker />
            <span>{t("Soʻzni eshitish")}</span>
          </button>
          <button
            type="button"
            className="btn btn-surface"
            onClick={() => play(true)}
          >
            {t("Sekin")}
          </button>
        </div>

        {audioFailed && <p role="status">{t("Ovoz chiqmadi. Soʻzni oʻqib koʻr.")}</p>}
        {revealed ? (
          <div className="training-answer" aria-live="polite">
            <div className="training-meaning">
              <h2>{t(current.word.uz)}</h2>
              {current.word.phoneticUz && <small>[{t(current.word.phoneticUz)}]</small>}
            </div>
            <strong lang={course}>{current.word.exampleEn}</strong>
            <p>{t(current.word.exampleUz)}</p>
            <button
              type="button"
              className="btn btn-surface"
              onClick={() => play(true, true)}
            >
              <IconSpeaker />
              <span>{t("Gapni eshitish")}</span>
            </button>
          </div>
        ) : (
          <>
            <p>{t("Bu soʻz oʻzbekchada nima?")}</p>
            <button
              type="button"
              className="btn btn-green btn-full"
              onClick={() => setRevealed(true)}
            >
              <IconCards /> {t("Tarjimasini koʻrish")}
            </button>
          </>
        )}
      </section>

      {revealed && (
        <div ref={ratings} className="flashcard-actions" role="group" aria-label={t("Esda qolish darajasi")}>
          <strong>{t("Eslay oldingmi?")}</strong>
          <button
            type="button"
            className="btn"
            onClick={() => handleRate("again")}
          >
            {t("Yana")}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => handleRate("hard")}
          >
            {t("Qiyin")}
          </button>
          <button
            type="button"
            className="btn btn-green"
            onClick={() => handleRate("easy")}
          >
            {t("Oson")}<IconCheck size={20} />
          </button>
        </div>
      )}
    </main>
  );
}
