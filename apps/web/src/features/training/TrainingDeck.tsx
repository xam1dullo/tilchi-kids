import { useEffect, useState } from "react";
import type { ReviewRating, TrainingCard } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { IconCheck, IconClose, IconSpeaker, IconSpeakerOff } from "../../icons";
import { playTone, speakEnglish, stopSpeech } from "../../sound";

type Props = {
  t: (text: string) => string;
  cards: TrainingCard[];
  muted: boolean;
  busy: boolean;
  onToggleMute: () => void;
  onFinish: (reviews: Array<{ wordId: string; rating: ReviewRating }>) => void;
  onExit: () => void;
};

export function TrainingDeck({
  t,
  cards,
  muted,
  busy,
  onToggleMute,
  onFinish,
  onExit,
}: Props) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviews, setReviews] = useState<Array<{ wordId: string; rating: ReviewRating }>>([]);
  const [done, setDone] = useState(false);

  const current = cards[index];

  useEffect(() => {
    if (!current || done || muted) return;
    speakEnglish(current.word.en, false, undefined, current.word.audioEnUrl);
    return () => stopSpeech();
  }, [current, done, muted]);

  if (cards.length === 0) {
    return (
      <main className="lesson-stage">
        <header className="lesson-header">
          <button
            type="button"
            aria-label={t("Chiqish")}
            className="btn btn-surface icon-btn"
            onClick={onExit}
          >
            <IconClose />
          </button>
          <strong>{t("Fleshkarta takrorlash")}</strong>
        </header>
        <section className="card">
          <h1>{t("Hozircha takrorlash uchun karta yoʻq")}</h1>
          <p>{t("Yangi dars boshlang va soʻzlar bu yerga qoʻshiladi.")}</p>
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
      <main className="lesson-stage">
        <section className="card confetti-stage">
          <IconCheck size={48} />
          <h1>{t("Takrorlash yakunlandi!")}</h1>
          <p className="num">
            {t(`Oson: ${easyCount} · Qiyin: ${hardCount} · Yana: ${againCount}`)}
          </p>
          <button
            type="button"
            disabled={busy}
            className="btn btn-green btn-full"
            onClick={() => onFinish(reviews)}
          >
            {t(busy ? "Saqlanmoqda..." : "Natijani saqlash")}
          </button>
        </section>
      </main>
    );
  }

  function handleRate(rating: ReviewRating) {
    if (!current) return;
    playTone(rating === "again" ? "bad" : "ok", muted);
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
    <main className="lesson-stage">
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
        <strong>{t("Fleshkarta takrorlash")}</strong>
        <button
          type="button"
          aria-label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
          aria-pressed={muted}
          className="btn btn-surface icon-btn"
          onClick={onToggleMute}
        >
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </button>
        <span className="num stat-key">
          {index + 1}/{cards.length}
        </span>
      </header>

      <div
        className="track"
        role="progressbar"
        aria-label={t("Takrorlash jarayoni")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="fill" style={{ width: `${pct}%` }} />
      </div>

      <section className="flashcard">
        <div className="row-between" style={{ width: "100%" }}>
          <span className="review-banner">{t(levelLabel)}</span>
          {current.lapses > 0 && (
            <span className="stat-key num">
              {t("Takrorlash")}: {current.lapses}
            </span>
          )}
        </div>

        <div className="learn-visual-stage">
          <WordVisual visual={current.word.visual} imageUrl={current.word.imageUrl} />
        </div>

        <h1 lang="en">{current.word.en}</h1>

        <div className="speaker-row">
          <button
            type="button"
            className="btn btn-blue"
            onClick={() =>
              speakEnglish(current.word.en, false, undefined, current.word.audioEnUrl)
            }
          >
            <IconSpeaker />
            <span>{t("Soʻzni eshitish")}</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              speakEnglish(current.word.en, true, undefined, current.word.audioEnUrl)
            }
          >
            {t("Sekin")}
          </button>
        </div>

        {revealed ? (
          <div className="example-box">
            <h2>{t(current.word.uz)}</h2>
            <span className="phonetic">[{t(current.word.phoneticUz)}]</span>
            <strong lang="en">{current.word.exampleEn}</strong>
            <p>{t(current.word.exampleUz)}</p>
            <button
              type="button"
              className="btn btn-surface"
              onClick={() =>
                speakEnglish(
                  current.word.exampleEn,
                  true,
                  undefined,
                  current.word.sentenceAudioEnUrl,
                )
              }
            >
              <IconSpeaker />
              <span>{t("Gapni eshitish")}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-green btn-full"
            onClick={() => setRevealed(true)}
          >
            {t("Tarjimasini koʻrish")}
          </button>
        )}
      </section>

      {revealed && (
        <div className="flashcard-actions" role="group" aria-label={t("Esda qolish darajasi")}>
          <button
            type="button"
            className="btn btn-surface"
            onClick={() => handleRate("again")}
          >
            {t("Yana")}
          </button>
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => handleRate("hard")}
          >
            {t("Qiyin")}
          </button>
          <button
            type="button"
            className="btn btn-green"
            onClick={() => handleRate("easy")}
          >
            {t("Oson")}
          </button>
        </div>
      )}
    </main>
  );
}
