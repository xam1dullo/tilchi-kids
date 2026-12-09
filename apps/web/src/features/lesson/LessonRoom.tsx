import type { RefObject } from "react";
import type { GameItem, LessonDetail } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import {
  IconCheck,
  IconClose,
  IconHelp,
  IconHint,
  IconSpeaker,
  IconSpeakerOff,
} from "../../icons";
import { speakEnglish } from "../../sound";
import { MemoryMatchGame } from "./games/MemoryMatchGame";
import { SentenceBuilderGame } from "./games/SentenceBuilderGame";

type Props = {
  t: (text: string) => string;
  lesson: LessonDetail;
  currentItem: GameItem;
  step: number;
  totalSteps: number;
  inReview: boolean;
  combo: number;
  openedCheckpoints: string[];
  busy: boolean;
  muted: boolean;
  errorMsg: string | null;
  audioFallback: string | null;
  hintText: string | null;
  modelAnswer: { label: string; visual?: string } | null;
  checkResult: { correct: boolean; feedbackUz: string } | null;
  selectedChoice: string | null;
  builtLetters: number[];
  sentenceIndices: number[];
  selectedEn: string | null;
  matchedIds: string[];
  lessonBodyRef: RefObject<HTMLDivElement | null>;
  questionRef: RefObject<HTMLHeadingElement | null>;
  onExit: () => void;
  onToggleMute: () => void;
  onPlayPrompt: (text: string, slow?: boolean) => void;
  onSelectChoice: (id: string) => void;
  onAddLetter: (idx: number) => void;
  onRemoveLetterAt: (pos: number) => void;
  onAddSentenceWord: (idx: number) => void;
  onRemoveSentenceWordAt: (pos: number) => void;
  onClearSentenceWords: () => void;
  onPairPick: (
    item: Extract<GameItem, { type: "match_pair" }>,
    side: "en" | "uz",
    pairId: string,
  ) => void;
  onMemorySolved: (item: Extract<GameItem, { type: "memory_match" }>, hadMistake: boolean) => void;
  onHint: () => void;
  onDontKnow: () => void;
  onCheck: () => void;
  onNext: () => void;
};

export function LessonRoom({
  t,
  lesson,
  currentItem,
  step,
  totalSteps,
  inReview,
  combo,
  openedCheckpoints,
  busy,
  muted,
  errorMsg,
  audioFallback,
  hintText,
  modelAnswer,
  checkResult,
  selectedChoice,
  builtLetters,
  sentenceIndices,
  selectedEn,
  matchedIds,
  lessonBodyRef,
  questionRef,
  onExit,
  onToggleMute,
  onPlayPrompt,
  onSelectChoice,
  onAddLetter,
  onRemoveLetterAt,
  onAddSentenceWord,
  onRemoveSentenceWordAt,
  onClearSentenceWords,
  onPairPick,
  onMemorySolved,
  onHint,
  onDontKnow,
  onCheck,
  onNext,
}: Props) {
  const checkpoints = lesson.items.filter((item) => item.type !== "learn_card");
  const isGarden = lesson.id === "colors-1";
  const completedCheckpoints = openedCheckpoints.length;
  const showModel = !checkResult && modelAnswer;

  const canCheck =
    currentItem.type === "learn_card"
      ? true
      : currentItem.type === "picture_pick" ||
          currentItem.type === "listen_pick"
        ? Boolean(selectedChoice)
        : currentItem.type === "word_build"
          ? builtLetters.length === currentItem.letters.length
          : currentItem.type === "sentence_build"
            ? sentenceIndices.length === currentItem.words.length
            : false;

  const coachLine = checkResult
    ? checkResult.correct
      ? t("Zoʻr topding! Barakalla!")
      : t("Hechqisi yoʻq, birga oʻrganamiz!")
    : inReview
      ? t("Xatolarni tuzatamiz! Endi aniq topasan.")
      : currentItem.type === "learn_card"
        ? t("Yangi soʻz! Eshit va ovoz chiqarib qaytar.")
        : t("Diqqat bilan qara va toʻgʻri javobni tanla!");

  const canHelp =
    !checkResult &&
    !modelAnswer &&
    (currentItem.type === "picture_pick" ||
      currentItem.type === "listen_pick" ||
      currentItem.type === "word_build" ||
      currentItem.type === "sentence_build");

  const isAutoCompleteGame =
    currentItem.type === "match_pair" || currentItem.type === "memory_match";

  return (
    <main className={`lesson-stage${isGarden ? " lesson-garden" : ""}`}>
      <header className="lesson-header">
        <button
          type="button"
          aria-label={t("Chiqish")}
          disabled={busy}
          className="btn btn-surface icon-btn"
          onClick={onExit}
        >
          <IconClose />
        </button>
        <strong>{t(lesson.titleUz)}</strong>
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
          {inReview && t("Takrorlash ")}
          {step + 1}/{totalSteps}
        </span>
      </header>

      <div className={`adventure-scene${isGarden ? " adventure-garden" : ""}`}>
        {isGarden && (
          <img
            className="garden-art"
            src="/art/orchard.webp"
            alt=""
            width="960"
            height="640"
          />
        )}
        <div className="checkpoint-board">
          <div
            className="checkpoint-path"
            role="progressbar"
            aria-label={t("Oʻtilgan bekatlar")}
            aria-valuemin={0}
            aria-valuemax={checkpoints.length || 1}
            aria-valuenow={completedCheckpoints}
          >
            {checkpoints.map((item, index) => (
              <span
                key={item.id}
                className={`checkpoint${openedCheckpoints.includes(item.id) ? " checkpoint-open" : ""}`}
              >
                {openedCheckpoints.includes(item.id) ? (
                  <IconCheck size={20} />
                ) : (
                  index + 1
                )}
              </span>
            ))}
          </div>
          <span className="checkpoint-count num">
            {completedCheckpoints}/{checkpoints.length} {t("bekat")}
          </span>
        </div>
      </div>

      {(inReview || combo >= 2) && (
        <div className="row">
          {inReview && (
            <span className="review-banner">{t("Yordamsiz qayta mashq")}</span>
          )}
          {combo >= 2 && (
            <span className="combo-banner num">
              {t(`${combo} ketma-ket toʻgʻri!`)}
            </span>
          )}
        </div>
      )}

      {!isGarden && (
        <div className="coach-row">
          <img
            src="/art/tilchi-mascot.jpg"
            alt="Tilchi ustozi"
            className="coach-img"
          />
          <div className="coach-bubble">
            <strong>{coachLine}</strong>
          </div>
        </div>
      )}

      <div ref={lessonBodyRef} className="lesson-body">
        {errorMsg && (
          <div className="card">
            <p role="alert">{t(errorMsg)}</p>
          </div>
        )}
        <h1 ref={questionRef} tabIndex={-1}>
          {t(currentItem.promptUz)}
        </h1>
        {showModel && (
          <div className="hint-box" role="status">
            <p>
              {t(
                "Birga koʻramiz. Endi shu javobni oʻzing tanla yoki yasab koʻr.",
              )}
            </p>
            <strong
              lang={
                currentItem.type === "word_build" ||
                currentItem.type === "sentence_build"
                  ? "en"
                  : undefined
              }
            >
              {showModel.visual && <WordVisual visual={showModel.visual} />}{" "}
              {currentItem.type === "word_build" ||
              currentItem.type === "sentence_build"
                ? showModel.label
                : t(showModel.label)}
            </strong>
          </div>
        )}

        {currentItem.type === "learn_card" && (
          <div className="learn-card">
            <div className="learn-visual-stage">
              <WordVisual visual={currentItem.visual} />
            </div>
            <h2 lang="en">{currentItem.wordEn}</h2>
            <span className="phonetic">[{t(currentItem.phoneticUz)}]</span>
            <h2>{t(currentItem.wordUz)}</h2>
            <div className="speaker-row">
              <button
                type="button"
                className="btn btn-blue"
                onClick={() => speakEnglish(currentItem.wordEn, false)}
              >
                <IconSpeaker />
                <span>{t("Soʻzni eshitish")}</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => speakEnglish(currentItem.wordEn, true)}
              >
                {t("Sekin")}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => speakEnglish(currentItem.exampleEn, true)}
              >
                {t("Gapni eshitish")}
              </button>
            </div>
            <div className="example-box">
              <strong lang="en">{currentItem.exampleEn}</strong>
              <p>{t(currentItem.exampleUz)}</p>
            </div>
          </div>
        )}

        {currentItem.type === "picture_pick" && (
          <>
            <div className="speaker-row">
              <button
                type="button"
                className="btn btn-blue speaker-hero"
                onClick={() => speakEnglish(currentItem.targetEn, false)}
              >
                <IconSpeaker />
                <span lang="en">{currentItem.targetEn}</span>
              </button>
              <button
                type="button"
                className="btn btn-surface"
                onClick={() => speakEnglish(currentItem.targetEn, true)}
              >
                {t("Sekin")}
              </button>
            </div>
            <div className="choice-grid">
              {(inReview
                ? currentItem.options.slice().reverse()
                : currentItem.options
              ).map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy || Boolean(checkResult)}
                  aria-pressed={selectedChoice === opt.id}
                  className={`choice-tile ${selectedChoice === opt.id ? "choice-tile-selected" : ""}`}
                  onClick={() => {
                    onSelectChoice(opt.id);
                    speakEnglish(opt.speakText);
                  }}
                >
                  <span className="tile-key num">{idx + 1}</span>
                  <span className="visual-lg">
                    <WordVisual visual={opt.visual} />
                  </span>
                  <span>{t(opt.label)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {currentItem.type === "listen_pick" && (
          <>
            <div className="speaker-row">
              <button
                type="button"
                className="btn btn-blue speaker-hero"
                onClick={() => onPlayPrompt(currentItem.speakText)}
              >
                <IconSpeaker />
                <span>{t("Tinglash")}</span>
              </button>
              <button
                type="button"
                className="btn btn-surface"
                onClick={() => onPlayPrompt(currentItem.speakText, true)}
              >
                {t("Sekin")}
              </button>
            </div>
            {audioFallback && (
              <p className="prompt-transcript" role="status">
                <strong lang="en">{audioFallback}</strong>
              </p>
            )}
            <div className={`choice-grid${isGarden ? " garden-choices" : ""}`}>
              {(inReview
                ? currentItem.options.slice().reverse()
                : currentItem.options
              ).map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy || Boolean(checkResult)}
                  aria-pressed={selectedChoice === opt.id}
                  className={`choice-tile ${selectedChoice === opt.id ? "choice-tile-selected" : ""}`}
                  onClick={() => onSelectChoice(opt.id)}
                >
                  {!isGarden && <span className="tile-key num">{idx + 1}</span>}
                  <span className="visual-lg" aria-hidden="true">
                    <WordVisual visual={opt.visual} />
                  </span>
                  <span>{t(opt.label)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {currentItem.type === "word_build" && (
          <>
            <div className="card">
              <div className="row">
                <span className="visual-lg">
                  <WordVisual visual={currentItem.visual} />
                </span>
                <h2>{t(currentItem.hintUz)}</h2>
              </div>
            </div>
            <div className="word-tray" aria-label={t("Tanlangan harflar")}>
              {builtLetters.map((letterIdx, pos) => (
                <button
                  key={`slot-${pos}`}
                  type="button"
                  disabled={busy || Boolean(checkResult)}
                  aria-label={`${currentItem.letters[letterIdx]} — ${t("olib tashlash")}`}
                  className="letter-tile"
                  onClick={() => onRemoveLetterAt(pos)}
                >
                  {currentItem.letters[letterIdx]}
                </button>
              ))}
              {Array.from({
                length: Math.max(
                  0,
                  currentItem.letters.length - builtLetters.length,
                ),
              }).map((_, emptyIdx) => (
                <span
                  key={`empty-${emptyIdx}`}
                  className="letter-slot-empty"
                  aria-hidden="true"
                />
              ))}
            </div>
            <div className="letter-bank" aria-label={t("Harflar banki")}>
              {currentItem.letters.map((ch, idx) => {
                const used = builtLetters.includes(idx);
                return (
                  <button
                    key={`bank-${idx}`}
                    type="button"
                    disabled={used || Boolean(checkResult)}
                    aria-label={`${ch} — ${t("qoʻshish")}`}
                    className="letter-tile letter-tile-bank"
                    onClick={() => onAddLetter(idx)}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {currentItem.type === "sentence_build" && (
          <SentenceBuilderGame
            t={t}
            item={currentItem}
            placedIndices={sentenceIndices}
            disabled={busy || Boolean(checkResult)}
            onAddWord={onAddSentenceWord}
            onRemoveWordAt={onRemoveSentenceWordAt}
            onClear={onClearSentenceWords}
          />
        )}

        {currentItem.type === "match_pair" && (
          <div className="match-columns">
            <div className="match-col">
              {currentItem.pairs.map((pair) => {
                const done = matchedIds.includes(pair.id);
                const selected = selectedEn === pair.id;
                return (
                  <button
                    key={`en-${pair.id}`}
                    type="button"
                    disabled={done || Boolean(checkResult)}
                    aria-pressed={selected}
                    className={`choice-tile match-tile ${done ? "choice-tile-done" : selected ? "choice-tile-selected" : ""}`}
                    onClick={() => onPairPick(currentItem, "en", pair.id)}
                  >
                    <span className="visual-lg">
                      <WordVisual visual={pair.visual} />
                    </span>
                    <span lang="en">{pair.en}</span>
                  </button>
                );
              })}
            </div>
            <div className="match-col">
              {currentItem.pairs
                .slice()
                .reverse()
                .map((pair) => {
                  const done = matchedIds.includes(pair.id);
                  return (
                    <button
                      key={`uz-${pair.id}`}
                      type="button"
                      disabled={done || Boolean(checkResult)}
                      className={`choice-tile match-tile ${done ? "choice-tile-done" : ""}`}
                      onClick={() => onPairPick(currentItem, "uz", pair.id)}
                    >
                      <span>{t(pair.uz)}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {currentItem.type === "memory_match" && (
          <MemoryMatchGame
            t={t}
            item={currentItem}
            disabled={busy || Boolean(checkResult)}
            muted={muted}
            onSolved={(hadMistake) => onMemorySolved(currentItem, hadMistake)}
          />
        )}

        {canHelp && (
          <div className="helper-row">
            <button
              type="button"
              className="btn btn-surface"
              disabled={busy}
              onClick={onHint}
            >
              <IconHint size={20} />
              {t("Eslatma")}
            </button>
            <button
              type="button"
              className="btn btn-surface"
              disabled={busy}
              onClick={onDontKnow}
            >
              <IconHelp size={20} />
              {t("Bilmayman")}
            </button>
          </div>
        )}

        {hintText && (
          <div className="hint-box">
            <strong>{t(hintText)}</strong>
          </div>
        )}
      </div>

      <footer
        className={`dock ${checkResult ? (checkResult.correct ? "dock-ok" : "dock-hint") : ""}`}
      >
        <div className="dock-inner">
          <h2 role="status">{checkResult ? t(checkResult.feedbackUz) : ""}</h2>
          {!checkResult && !isAutoCompleteGame && (
            <button
              type="button"
              disabled={!canCheck || busy}
              className="btn btn-green"
              onClick={onCheck}
            >
              {t(
                currentItem.type === "learn_card" ? "Tushundim" : "Tekshirish",
              )}
            </button>
          )}
          {checkResult && (
            <button
              type="button"
              disabled={busy}
              className="btn"
              onClick={onNext}
            >
              {t("Davom etish")}
            </button>
          )}
        </div>
      </footer>
    </main>
  );
}
