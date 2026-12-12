import { Hero } from "../profile/Hero";
import { type RefObject, useEffect, useRef, useState } from "react";
import { IconButton } from "../../components/IconButton";
import type { GameItem, LessonDetail, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import {
  IconCheck,
  IconNext,
  IconClose,
  IconDrop,
  IconHelp,
  IconHint,
  IconSpeaker,
  IconSpeakerOff,
} from "../../icons";
import { course } from "../../course";
import { speakEnglish, stopSpeech } from "../../sound";
import { LearnWord } from "./LearnWord";
import { ListeningText } from "./ListeningText";
import { RetryHint } from "./RetryHint";
import { FruitHarvestGame } from "./games/FruitHarvestGame";
import { MemoryMatchGame } from "./games/MemoryMatchGame";
import { SentenceBuilderGame } from "./games/SentenceBuilderGame";

import { StepTrack } from "./StepTrack";

function PreviewAudio({ word, t }: { word: VocabEntry; t: (text: string) => string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => () => stopSpeech(), []);

  function play(slow: boolean) {
    setFailed(false);
    speakEnglish(word.en, slow, () => setFailed(true), word.audioEnUrl);
  }

  return (
    <>
      <div className="speaker-row">
        <button type="button" className="btn btn-blue" onClick={() => play(false)}>
          <IconSpeaker /> {t("Soʻzni eshitish")}
        </button>
        <button type="button" className="btn btn-surface" onClick={() => play(true)}>
          {t("Sekin")}
        </button>
      </div>
      {failed && <small role="status">{t("Ovoz ishlamadi. Soʻzni oʻqib koʻr.")}</small>}
    </>
  );
}

function Firework() {
  return (
    <svg viewBox="0 0 76 56" fill="var(--accent)">
      <path d="M40 12 44 22 55 25 45 30 43 42 37 32 26 31 34 23Z" />
      <path d="M9 27Q11 34 17 35Q10 37 9 44Q7 37 1 35Q8 33 9 27M61 1Q62 7 68 8Q62 9 61 15Q60 9 54 8Q60 7 61 1" />
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <path d="M27 17 17 9M20 25 9 23M50 17 53 13M59 30 72 33M53 37 60 46M31 40 27 48" />
      </g>
      <circle cx="38" cy="5" r="3" fill="currentColor" />
      <circle cx="69" cy="21" r="3" />
      <circle cx="44" cy="51" r="3" />
    </svg>
  );
}

type Props = {
  t: (text: string) => string;
  lesson: LessonDetail;
  vocab?: VocabEntry[];
  currentItem: GameItem;
  step: number;
  totalSteps: number;
  inReview: boolean;
  combo: number;
  roundDrops: number;
  needsRetry: boolean;
  checking: boolean;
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
  onMemoryMistake?: () => void;
  onMemorySolved: (item: Extract<GameItem, { type: "memory_match" }>, hadMistake: boolean) => void;
  onHint: () => void;
  onDontKnow: () => void;
  onCheck: () => void;
  onNext: () => void;
};

export function LessonRoom({
  t,
  lesson,
  vocab,
  currentItem,
  step,
  totalSteps,
  inReview,
  combo,
  roundDrops,
  needsRetry,
  checking,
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
  onMemorySolved, onMemoryMistake,
  onHint,
  onDontKnow,
  onCheck,
  onNext,
}: Props) {
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (busy) return;
    if (checkResult) continueRef.current?.focus();
    else if (needsRetry || modelAnswer || errorMsg) questionRef.current?.focus();
  }, [busy, checkResult, needsRetry, modelAnswer, errorMsg, questionRef]);

  const [previewedId, setPreviewedId] = useState<string>();
  const introduction = currentItem.type === "word_build" && !inReview && !checkResult &&
    !hintText && !modelAnswer && !needsRetry && builtLetters.length === 0 &&
    previewedId !== currentItem.id &&
    !lesson.items.slice(0, step).some(item => item.wordId === currentItem.wordId)
    ? vocab?.find(word => word.id === currentItem.wordId && !word.learned && !word.needsReview)
    : undefined;

  const isGarden = lesson.topicId === "topic-colors" || lesson.topicId === "topic-fruits";
  const isHarvest = lesson.id === "colors-1" && !inReview;
  const transfer = isHarvest && currentItem.id === "c1-transfer";
  const question = introduction ? "Soʻzni eslab qol"
    : transfer ? "Rangni yangi rasmda top!"
    : currentItem.id === "c1-1" && !inReview ? "Tingla va mevani tanla"
    : currentItem.id === "c1-1" && inReview ? "Eshit va rangni top"
    : currentItem.promptUz;
  const progress = step + Number(Boolean(checkResult?.correct));
  const goal = totalSteps;
  const isInstantChoice = currentItem.type === "picture_pick" || currentItem.type === "listen_pick";
  const prompt = currentItem.type === "listen_pick" ? currentItem.speakText
    : currentItem.type === "picture_pick" ? currentItem.targetEn : "";
  const showModel = !checkResult && modelAnswer;

  const canCheck = Boolean(introduction) || currentItem.type === "learn_card"
    || (currentItem.type === "word_build" && builtLetters.length === currentItem.letters.length)
    || (currentItem.type === "sentence_build" && sentenceIndices.length === currentItem.words.length);

  const canHelp =
    !introduction &&
    !checkResult &&
    !modelAnswer &&
    (isInstantChoice ||
      currentItem.type === "word_build" ||
      currentItem.type === "sentence_build");

  const isAutoCompleteGame =
    currentItem.type === "match_pair" || currentItem.type === "memory_match";

  return (
    <main className={`study-scene${isGarden ? " study-orchard" : ""}`}>
      <span className="study-cloud" aria-hidden="true" />
      <span className="study-cloud" aria-hidden="true" />
      <div className="lesson-stage play-arena study-sheet">
        <header className="lesson-header">
          <IconButton label={t("Chiqish")} disabled={busy} onClick={onExit}>
            <IconClose />
          </IconButton>
          <strong>
            {t(inReview ? "Takrorlash" : transfer ? "Maxsus sinov" : lesson.titleUz)}
            <span className="num stat-key">{step + 1}/{totalSteps}</span>
          </strong>
          <IconButton
            label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
            aria-pressed={muted}
            onClick={onToggleMute}
          >
            {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
          </IconButton>
        </header>

        <div className="arena-progress">
          <StepTrack label={t("Raund progressi")} completed={progress} total={goal} current={step} />
          <span className="arena-drops num"><IconDrop size={20} /> {roundDrops} {t("tomchi")}</span>
        </div>

        {isHarvest && !transfer && <FruitHarvestGame t={t} opened={openedCheckpoints} />}

        <div className="lesson-body arena-body" aria-busy={checking}>
          {errorMsg && (
            <div className="card">
              <p role="alert">{t(errorMsg)}</p>
            </div>
          )}
          <h1 ref={questionRef} tabIndex={-1}>
            {t(question)}
          </h1>
          {showModel && (
            <div className="hint-box" role="status">
              <p>
                {t(isInstantChoice ? "Endi shu javobni tanla." : "Mana namuna. Oʻzing tuzib koʻr.")}
              </p>
              <strong
                lang={
                  currentItem.type === "word_build" ||
                  currentItem.type === "sentence_build"
                    ? course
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
            <LearnWord
              key={currentItem.id}
              t={t}
              item={currentItem}
              muted={muted}
              word={vocab?.find((word) => word.id === currentItem.wordId)}
            />
          )}

          {isInstantChoice && (
            <>
              {muted && currentItem.type === "picture_pick" && (
                <strong lang={course}>{currentItem.targetEn}</strong>
              )}
              {!muted && <div className="speaker-row">
                <button
                  type="button"
                  className="btn btn-blue speaker-hero"
                  onClick={() => onPlayPrompt(prompt)}
                >
                  <IconSpeaker />
                  {currentItem.type === "picture_pick"
                    ? <span lang={course}>{currentItem.targetEn}</span>
                    : t("Tinglash")}
                </button>
                <button
                  type="button"
                  className="btn btn-surface"
                  onClick={() => onPlayPrompt(prompt, true)}
                >
                  {t("Sekin")}
                </button>
              </div>}
              {currentItem.type === "listen_pick" && (
                <ListeningText
                  key={`${currentItem.id}-${inReview}`}
                  t={t}
                  text={prompt}
                  muted={muted}
                  failed={audioFallback === prompt}
                />
              )}
              {currentItem.type === "picture_pick" && !muted && audioFallback === prompt && (
                <small role="status">{t("Ovoz ishlamadi. Yuqoridagi soʻzga mos rasmni tanla.")}</small>
              )}
              <div className="choice-grid" data-count={currentItem.options.length}>
                {(inReview ? currentItem.options.slice().reverse() : currentItem.options).map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busy || Boolean(checkResult)}
                    aria-pressed={selectedChoice === opt.id}
                    aria-keyshortcuts={`Alt+${idx + 1}`}
                    className={[
                      "choice-tile",
                      selectedChoice === opt.id && "choice-tile-selected",
                      selectedChoice === opt.id && checkResult?.correct && "choice-won",
                      selectedChoice === opt.id && needsRetry && !checking && "choice-retry",
                    ].filter(Boolean).join(" ")}
                    onClick={() => onSelectChoice(opt.id)}
                  >
                    {selectedChoice === opt.id && checkResult?.correct && <IconCheck size={24} />}
                    <span className="tile-key num" aria-hidden="true">Alt+{idx + 1}</span>
                    <span className="visual-lg" aria-hidden="true">
                      <WordVisual visual={opt.visual} />
                    </span>
                    <span>{t(opt.label)}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {introduction && (
            <div className="learn-card">
              <div className="learn-visual-stage" aria-hidden="true">
                <WordVisual visual={introduction.visual} imageUrl={introduction.imageUrl} />
              </div>
              <div className="learn-definition">
                <strong lang={course}>{introduction.en.toUpperCase()}</strong>
                <h2>{t(introduction.uz)}</h2>
              </div>
              {!muted && <PreviewAudio key={currentItem.id} word={introduction} t={t} />}
            </div>
          )}

          {currentItem.type === "word_build" && !introduction && (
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
                    aria-label={`${currentItem.letters[letterIdx]}, ${t("olib tashlash")}`}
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
                      disabled={busy || used || Boolean(checkResult)}
                      aria-label={`${ch}, ${t("qoʻshish")}`}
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
                      disabled={busy || done || Boolean(checkResult)}
                      aria-pressed={selected}
                      className={`choice-tile match-tile ${done ? "choice-tile-done" : selected ? "choice-tile-selected" : ""}`}
                      onClick={() => onPairPick(currentItem, "en", pair.id)}
                    >
                      <span className="visual-lg">
                        <WordVisual visual={pair.visual} />
                      </span>
                      <span lang={course}>{pair.en}</span>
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
                        disabled={busy || done || Boolean(checkResult)}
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
              key={`${currentItem.id}-${inReview}`}
              t={t}
              item={currentItem}
              disabled={busy || Boolean(checkResult)}
              muted={muted}
              saveFailed={Boolean(errorMsg)}
              onMistake={onMemoryMistake}
              onSolved={(hadMistake) => onMemorySolved(currentItem, hadMistake)}
            />
          )}

          {needsRetry && !checking && !hintText && (
            <div className="retry-hint" role="status">
              <RetryHint item={currentItem} selected={selectedChoice} t={t} />
            </div>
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
            <div className="hint-box" role="status">
              <strong>{t(hintText)}</strong>
            </div>
          )}
        </div>

        {(checkResult || (!isAutoCompleteGame && !isInstantChoice)) && (
          <footer className="study-footer">
            {checkResult && (
              <div className="arena-feedback" role="status">
                {checkResult.correct && (
                  <span className="answer-fireworks" aria-hidden="true">
                    <Firework />
                    <Firework />
                  </span>
                )}
                <Hero id="fox" size={48} />
                <div>
                  <strong>{t(checkResult.feedbackUz)}</strong>
                  {combo >= 2 && <small>{t(`${combo} ketma-ket!`)}</small>}
                </div>
              </div>
            )}
            <button
              type="button"
              ref={continueRef}
              disabled={busy || (!checkResult && !canCheck)}
              className="btn btn-green"
              onClick={introduction ? () => {
                setPreviewedId(currentItem.id);
                questionRef.current?.focus();
              } : checkResult ? onNext : onCheck}
            >
              {t(introduction ? "Soʻzni tuzish" : checkResult ? "Davom etish" : currentItem.type === "learn_card" ? "Tushundim" : "Tekshirish")}
              {introduction || checkResult || currentItem.type === "learn_card" ? <IconNext /> : <IconCheck />}
            </button>
          </footer>
        )}
      </div>
    </main>
  );
}
