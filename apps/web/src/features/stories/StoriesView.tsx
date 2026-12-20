import { useEffect, useState } from "react";
import { kidsApi } from "../../api";
import { IconCheck, IconClose, IconCrown, IconNext, IconSpeaker, IconStar } from "../../icons";
import { playComboTone, playTone, speakEnglish } from "../../sound";
import { Hero } from "../profile/Hero";
import {
  KID_STORIES,
  readCompletedStoryIds,
  saveCompletedStoryId,
  type KidStory,
} from "./stories";
import "./stories.css";

type Props = {
  t: (text: string) => string;
  muted: boolean;
  storageKey: string;
  completedStoryIds?: string[];
};

export function StoriesView({ t, muted, storageKey, completedStoryIds }: Props) {
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    typeof window === "undefined" ? [] : readCompletedStoryIds(storageKey),
  );
  useEffect(() => {
    if (!completedStoryIds) return;
    const local = readCompletedStoryIds(storageKey);
    const merged = [...local];
    for (const id of completedStoryIds) if (!merged.includes(id)) merged.push(id);
    if (merged.length !== local.length) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(merged));
      } catch {
        /* Local completion still shows in memory. */
      }
    }
    setCompletedIds(merged);
    for (const id of local) {
      if (!completedStoryIds.includes(id)) void kidsApi.completeStory(id).catch(() => undefined);
    }
  }, [completedStoryIds, storageKey]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(1);
  const [answeredTurns, setAnsweredTurns] = useState<Record<string, boolean>>({});
  const [wrongHint, setWrongHint] = useState<string | null>(null);
  const [solvedCount, setSolvedCount] = useState(0);

  const activeStory: KidStory | undefined = KID_STORIES.find((s) => s.id === activeId);

  const openStory = (story: KidStory) => {
    setActiveId(story.id);
    setVisibleCount(1);
    setAnsweredTurns({});
    setWrongHint(null);
    setSolvedCount(0);
    const firstTurn = story.turns[0];
    if (!muted && firstTurn) {
      speakEnglish(firstTurn.en);
    }
  };

  const closeStory = () => {
    setActiveId(null);
    setWrongHint(null);
  };

  const advanceTurn = (story: KidStory) => {
    setWrongHint(null);
    const nextCount = Math.min(story.turns.length, visibleCount + 1);
    setVisibleCount(nextCount);
    const nextTurn = story.turns[nextCount - 1];
    if (nextTurn && !muted) {
      speakEnglish(nextTurn.en);
    }
    if (nextCount === story.turns.length && !nextTurn?.question) {
      const updated = saveCompletedStoryId(storageKey, story.id);
      setCompletedIds(updated);
      void kidsApi.completeStory(story.id).catch(() => undefined);
      playTone("win", muted);
    }
  };

  const answerQuestion = (story: KidStory, turnId: string, optionId: string, correctId: string, hintUz: string) => {
    if (optionId === correctId) {
      const nextSolved = solvedCount + 1;
      setSolvedCount(nextSolved);
      setAnsweredTurns((prev) => ({ ...prev, [turnId]: true }));
      setWrongHint(null);
      playComboTone(nextSolved, muted);
      if (visibleCount === story.turns.length) {
        const updated = saveCompletedStoryId(storageKey, story.id);
        setCompletedIds(updated);
        playTone("win", muted);
      }
    } else {
      setWrongHint(hintUz);
      playTone("bad", muted);
    }
  };

  if (activeStory) {
    const shownTurns = activeStory.turns.slice(0, visibleCount);
    const latestTurn = shownTurns[shownTurns.length - 1];
    const activeQuestion =
      latestTurn && latestTurn.question && !answeredTurns[latestTurn.id]
        ? { turnId: latestTurn.id, question: latestTurn.question }
        : null;
    const isFinished = visibleCount >= activeStory.turns.length && !activeQuestion;
    const nextStory = KID_STORIES.find((story) => story.id !== activeStory.id && !completedIds.includes(story.id));

    return (
      <section className="garden-stories" aria-label={t("Mini-Hikoyalar")}>
        <div className="story-reader">
          <div className="story-reader-bar">
            <h3>{t(activeStory.titleUz)}</h3>
            <button type="button" className="btn btn-surface" onClick={closeStory}>
              <IconClose size={18} />
              {t("Orqaga")}
            </button>
          </div>

          <ol className="story-turns">
            {shownTurns.map((turn) => (
              <li key={turn.id} className="story-turn">
                <Hero id={turn.hero} size={46} />
                <div className="story-bubble-wrap">
                  <button
                    type="button"
                    className="story-bubble"
                    onClick={() => {
                      if (!muted) speakEnglish(turn.en);
                    }}
                  >
                    <span className="story-speaker">
                      <span>{t(turn.speakerUz)}</span>
                      <IconSpeaker size={16} />
                    </span>
                    <span className="story-en" lang="en">{turn.en}</span>
                    <span className="story-uz">{t(turn.uz)}</span>
                  </button>
                  {!muted && (
                    <button
                      type="button"
                      className="btn btn-surface story-slow"
                      aria-label={t("Sekin tinglash")}
                      onClick={() => speakEnglish(turn.en, true)}
                    >
                      {t("Sekin")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {activeQuestion && (
            <div className="story-question" role="region" aria-label={t("Hikoya savoli")}>
              <p>{t(activeQuestion.question.promptUz)}</p>
              <div className="story-options">
                {activeQuestion.question.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="btn btn-surface"
                    onClick={() =>
                      answerQuestion(
                        activeStory,
                        activeQuestion.turnId,
                        opt.id,
                        activeQuestion.question.correctId,
                        activeQuestion.question.hintUz,
                      )
                    }
                  >
                    {t(opt.labelUz)}
                  </button>
                ))}
              </div>
              {wrongHint && <p className="story-hint" role="status">{t(wrongHint)}</p>}
            </div>
          )}

          {!activeQuestion && !isFinished && (
            <button
              type="button"
              className="btn btn-green"
              onClick={() => advanceTurn(activeStory)}
            >
              {t("Keyingi")}
              <IconNext />
            </button>
          )}

          {isFinished && (
            <div className="story-finish" role="status">
              <div className="story-finish-copy">
                <Hero id={activeStory.hero} size={48} />
                <div>
                  <strong>{t("Hikoya tugadi! Barakalla!")}</strong>
                  <span>{t("Yangi soʻzlarni juda zoʻr tushunding.")}</span>
                </div>
              </div>
              <div className="story-finish-actions">
                {nextStory && (
                  <button type="button" className="btn btn-green" onClick={() => openStory(nextStory)}>
                    {t("Keyingi hikoya")}
                    <IconNext />
                  </button>
                )}
                <button type="button" className={nextStory ? "btn btn-surface" : "btn btn-green"} onClick={closeStory}>
                  <IconCheck />
                  {t("Boshqa hikoya")}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="garden-stories" aria-label={t("Mini-Hikoyalar")}>
      <div className="stories-head">
        <div>
          <h2>{t("Mini-Hikoyalar")}</h2>
          <p>{t("Qisqa suhbatlarni tingla va qahramonlarga yordam ber.")}</p>
        </div>
        <strong className="num">
          <IconStar filled size={18} /> {completedIds.length}/{KID_STORIES.length}
        </strong>
      </div>
      <div className="stories-progress">
        <div className="track" aria-hidden="true">
          <div className="fill" style={{ width: `${Math.round((completedIds.length / KID_STORIES.length) * 100)}%` }} />
        </div>
        {completedIds.length === KID_STORIES.length && (
          <span className="stories-master-badge">
            <IconCrown size={18} />
            {t("Oltin hikoyachi")}
          </span>
        )}
      </div>
      <div className="stories-grid">
        {KID_STORIES.map((story) => {
          const done = completedIds.includes(story.id);
          return (
            <button
              key={story.id}
              type="button"
              className="story-card"
              data-done={done}
              onClick={() => openStory(story)}
            >
              <Hero id={story.hero} size={50} />
              <span className="story-card-meta">
                <strong>{t(story.titleUz)}</strong>
                <span lang="en">{story.titleEn}</span>
                <span className="story-badge">
                  {done ? <IconCheck size={16} /> : <IconSpeaker size={16} />}
                  {done ? t("Oʻqildi") : t(story.badgeUz)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
