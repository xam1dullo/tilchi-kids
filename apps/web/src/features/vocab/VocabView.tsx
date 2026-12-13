import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PathTopic, ReviewRating, VocabEntry } from "../../api";
import { course } from "../../course";
import "./vocab.css";
import { indexWords, searchWords } from "./search";
import { type EchoControl, LocalEcho } from "./LocalEcho";
import { WordVisual } from "../../components/WordVisual";
import { IconCards, IconCheck, IconStar, IconMic, IconPause, IconPlay, IconSpeaker } from "../../icons";
import {
  isSpeechRecognitionSupported,
  listenForEnglishWord,
  matchesSpokenWord,
  playTone,
  speakEnglish,
  speakEnglishAsync,
  stopSpeech,
} from "../../sound";

const PAGE_SIZE = 8;
type VocabFilter = "all" | "learned" | "new" | "review";

type Props = {
  speechAllowed?: boolean;
  onLocalOnly?: () => void;
  t: (text: string) => string;
  topics: PathTopic[];
  vocab: VocabEntry[];
  muted: boolean;
  onStartTraining: (topicId?: string) => void;
  onStartWeakPractice?: (words: VocabEntry[]) => void;
  onRecordSpeechResult: (wordId: string, rating: ReviewRating) => void;
};

export function VocabView({
  t,
  topics,
  vocab,
  muted,
  onStartTraining,
  onStartWeakPractice,
  onRecordSpeechResult,
  speechAllowed,
  onLocalOnly,
}: Props) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const details = useRef<HTMLElement>(null);
  const selectedTile = useRef<HTMLButtonElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const [focusTarget, setFocusTarget] = useState<"word" | "tile" | null>(null);
  const [vocabFilter, setVocabFilter] = useState<VocabFilter>("all");
  const [vocabTopicId, setVocabTopicId] = useState<string>("all");
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const echo = useRef<EchoControl>(null);
  const [speechMsg, setSpeechMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [audioFailed, setAudioFailed] = useState(false);
  const missCountRef = useRef<Record<string, number>>({});
  const stopListenRef = useRef<(() => void) | null>(null);
  const autoPlayRunId = useRef(0);

  const speechSupported = !speechUnavailable && isSpeechRecognitionSupported();
  const checkSpeech = !!speechAllowed && speechSupported && !localOnly;

  const index = useMemo(() => indexWords(vocab), [vocab]);
  const byTopic = vocabTopicId === "all" ? vocab : vocab.filter((w) => w.topicId === vocabTopicId);
  const weakWords = useMemo(() => vocab.filter((w) => w.needsReview).slice(0, 5), [vocab]);

  const matching = index.filter(({ word }) => {
    if (vocabTopicId !== "all" && word.topicId !== vocabTopicId) return false;
    if (vocabFilter === "learned") return word.learned;
    if (vocabFilter === "new") return !word.learned;
    if (vocabFilter === "review") return word.needsReview;
    return true;
  });

  const filtered = searchWords(matching, search);
  const pages = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.max(0, Math.min(page, pages - 1));
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const spotlight = visible.find((w) => w.id === activeWordId) ?? visible[0] ?? null;

  function changePage(next: number) {
    resetPractice();
    setPage(next);
    setActiveWordId(null);
    setFocusTarget("tile");
  }

  // Focus after React has rendered the new word or page. Returning to the
  // selected tile lets keyboard users continue with the next word.
  useLayoutEffect(() => {
    if (!focusTarget) return;
    const target = focusTarget === "word" ? details.current : selectedTile.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: focusTarget === "word" ? "start" : "center" });
    setFocusTarget(null);
  }, [focusTarget]);

  useLayoutEffect(() => {
    if (audioFailed) notice.current?.scrollIntoView({ block: "nearest" });
    if (speechMsg) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [audioFailed, speechMsg]);

  function returnToWords() {
    resetPractice();
    setFocusTarget("tile");
  }

  useEffect(() => {
    return () => {
      autoPlayRunId.current++;
      stopListenRef.current?.();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (muted) resetPractice();
  }, [muted]);

  function resetPractice(keepEcho = false) {
    if (!keepEcho) echo.current?.cancel();
    autoPlayRunId.current++;
    stopListenRef.current?.();
    stopListenRef.current = null;
    stopSpeech();
    setListening(false);
    setAutoPlaying(false);
    setSpeechMsg(null);
    setAudioFailed(false);
  }

  function play(word: VocabEntry, sentence = false, slow = false) {
    resetPractice();
    setActiveWordId(word.id);
    if (muted) return;
    speakEnglish(
      sentence ? word.exampleEn : word.en,
      slow,
      () => setAudioFailed(true),
      sentence ? word.sentenceAudioEnUrl : word.audioEnUrl,
    );
  }

  async function togglePlaylist() {
    resetPractice();
    if (autoPlaying || muted) return;
    setAutoPlaying(true);
    const run = autoPlayRunId.current;
    for (const [i, word] of visible.entries()) {
      if (run !== autoPlayRunId.current) return;
      setActiveWordId(word.id);
      await speakEnglishAsync(word.en, false, word.audioEnUrl, () => {
        if (run !== autoPlayRunId.current) return;
        setAudioFailed(true);
        setAutoPlaying(false);
        autoPlayRunId.current++;
      });
      if (run !== autoPlayRunId.current) return;
      if (i + 1 < visible.length) await new Promise((resolve) => setTimeout(resolve, 750));
    }
    if (run === autoPlayRunId.current) setAutoPlaying(false);
  }

  function handleMicPractice(word: VocabEntry) {
    resetPractice();
    if (listening) return;
    setListening(true);
    const timer = window.setTimeout(() => {
      resetPractice();
      setSpeechMsg({ ok: false, text: t("Ovozingni eshitmadim. Yana aytib koʻr.") });
    }, 15000);
    let finished = false;
    function finish() {
      if (finished) return false;
      finished = true;
      window.clearTimeout(timer);
      setListening(false);
      return true;
    }
    const session = listenForEnglishWord({
      onResult: (transcript) => {
        if (!finish()) return;
        if (matchesSpokenWord(transcript, word.en)) {
          playTone("ok", muted);
          missCountRef.current[word.id] = 0;
          setSpeechMsg({
            ok: true,
            text: t("Barakalla! Soʻzni toʻgʻri aytding."),
          });
          onRecordSpeechResult(word.id, "easy");
        } else {
          playTone("bad", muted);
          const misses = (missCountRef.current[word.id] ?? 0) + 1;
          missCountRef.current[word.id] = misses;
          setSpeechMsg({
            ok: false,
            text: t("Yana bir bor aytib koʻr."),
          });
          if (misses === 2) {
            onRecordSpeechResult(word.id, "again");
          }
        }
      },
      onError: (code) => {
        if (!finish() || code === "aborted") return;
        if (code !== "no-speech") setSpeechUnavailable(true);
        setSpeechMsg({
          ok: false,
          text: t(
            code === "no-speech"
              ? "Ovozingni eshitmadim. Yana aytib koʻr."
              : "Talaffuzni tekshira olmadim. Soʻzni tinglab takrorla.",
          ),
        });
      },
      onEnd: () => {
        if (finish()) setSpeechMsg({ ok: false, text: t("Ovozingni eshitmadim. Yana aytib koʻr.") });
      },
    });
    if (!session) {
      finish();
      setSpeechUnavailable(true);
      return;
    }
    stopListenRef.current = () => {
      finished = true;
      window.clearTimeout(timer);
      session.abort();
    };
  }

  const learnedCount = byTopic.filter((w) => w.learned).length;
  const reviewCount = byTopic.filter((w) => w.needsReview).length;

  return (
    <section className="card vocab-page">
      <div className="row-between">
        <div className="vocab-heading">
          <h1>{t("Mening lugʻatim")}</h1>
          <span className="num">
            <IconStar filled={learnedCount > 0} size={18} />
            {t("Oʻrganganlarim")} {learnedCount}/{byTopic.length}
          </span>
        </div>
        <div className="row vocab-actions">
          {weakWords.length > 0 && onStartWeakPractice && (
            <button
              type="button"
              className="btn btn-green"
              onClick={() => {
                resetPractice();
                onStartWeakPractice(weakWords);
              }}
            >
              <IconStar filled size={18} />
              <span>{t(`Zaif soʻzlarni takrorlash (${weakWords.length})`)}</span>
            </button>
          )}
          <button
            type="button"
            aria-pressed={autoPlaying}
            className={`btn ${autoPlaying ? "btn-green" : "btn-surface"}`}
            disabled={!visible.length || muted}
            onClick={togglePlaylist}
          >
            {autoPlaying ? <IconPause size={18} /> : <IconPlay size={18} />}
            <span>
              {autoPlaying
                ? t(`Toʻxta ${spotlight ? visible.indexOf(spotlight) : -1 + 1}/${visible.length}`)
                : t(visible.length ? `${visible.length} ta soʻzni eshit` : "Tinglash")}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => {
              resetPractice();
              onStartTraining(vocabTopicId);
            }}
          >
            <IconCards size={18} />
            <span>{t("Kartochkalar")}</span>
          </button>
        </div>
      </div>

      <div className="vocab-filters">
        {topics.length > 0 && (
          <div className="topic-filter">
            <label htmlFor="vocab-topic">{t("Mavzu")}</label>
            <select
              id="vocab-topic"
              className="input"
              value={vocabTopicId}
              onChange={(event) => {
                resetPractice();
                setActiveWordId(null);
                setPage(0);
                setVocabTopicId(event.target.value);
                if (vocabFilter === "review") setVocabFilter("all");
              }}
            >
              <option value="all">{t("Barcha mavzular")}</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {t(topic.titleUz)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="topic-filter">
          <label htmlFor="vocab-status">{t("Soʻzlar")}</label>
          <select
            id="vocab-status"
            className="input"
            value={vocabFilter}
            onChange={(event) => {
              resetPractice();
              setActiveWordId(null);
              setPage(0);
              setVocabFilter(event.target.value as VocabFilter);
            }}
          >
            <option value="all">
              {t("Hammasi")} ({byTopic.length})
            </option>
            <option value="learned">
              {t("Oʻrganganlarim")} ({learnedCount})
            </option>
            <option value="new">
              {t("Yangi")} ({byTopic.length - learnedCount})
            </option>
            {(reviewCount > 0 || vocabFilter === "review") && (
              <option value="review">
                {t("Takrorlash")} ({reviewCount})
              </option>
            )}
          </select>
        </div>

        <div className="topic-filter vocab-search">
          <label htmlFor="vocab-search">{t("Soʻz qidirish")}</label>
          <input
            id="vocab-search"
            className="input"
            type="search"
            placeholder={t("Soʻz, tarjima yoki talaffuzni qidir")}
            value={search}
            onChange={(event) => {
              resetPractice();
              setSearch(event.target.value);
              setPage(0);
              setActiveWordId(null);
            }}
          />
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="row">
          <p role="status">{t("Soʻz topilmadi. Yozuvni yoki mavzuni tekshir.")}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSearch("");
              setVocabFilter("all");
              setVocabTopicId("all");
              changePage(0);
            }}
          >
            {t("Hammasi")}
          </button>
        </div>
      )}

      <div className="vocab-library">
        {spotlight && (
          <article
            className="vocab-focus"
            ref={details}
            tabIndex={-1}
            aria-labelledby="vocab-current"
            onKeyDown={(event) => {
              if (event.key === "Escape") returnToWords();
            }}
          >
            <div className="vocab-word" aria-live="polite">
              <span className="visual-lg">
                <WordVisual visual={spotlight.visual} imageUrl={spotlight.imageUrl} />
              </span>
              <div>
                <h2 id="vocab-current" lang={course}>
                  {spotlight.en}
                </h2>
                <p>{t(spotlight.uz)}</p>
                {spotlight.phoneticUz && <span>[{t(spotlight.phoneticUz)}]</span>}
              </div>
              <button
                type="button"
                className="btn btn-green icon-btn"
                aria-label={t("Soʻzni eshitish")}
                disabled={muted}
                onClick={() => play(spotlight)}
              >
                <IconSpeaker />
              </button>
            </div>
            <div>
              <strong lang={course}>{spotlight.exampleEn}</strong>
              <p>{t(spotlight.exampleUz)}</p>
            </div>
            <div className="row vocab-practice">
              <button
                type="button"
                className="btn btn-surface"
                disabled={muted}
                onClick={() => play(spotlight, true, true)}
              >
                <IconSpeaker />
                <span>{t("Gapni eshitish")}</span>
              </button>
              {checkSpeech ? (
                <button
                  type="button"
                  aria-describedby="vocab-mic-notice"
                  aria-pressed={listening}
                  className={`btn ${listening ? "btn-green" : "btn-surface"}`}
                  onClick={() => handleMicPractice(spotlight)}
                >
                  <IconMic size={18} />
                  <span>{t(listening ? "Toʻxtatish" : "Aytib koʻr")}</span>
                </button>
              ) : (
                <LocalEcho key={spotlight.id} ref={echo} muted={muted} t={t} onStart={() => resetPractice(true)} />
              )}
            </div>
            {checkSpeech && (
              <div className="vocab-voice">
                <span id="vocab-mic-notice">
                  {t(
                    checkSpeech
                      ? "Tekshirishda ovoz brauzerning nutq xizmatiga yuborilishi mumkin."
                      : "Ovozing faqat shu qurilmada qoladi.",
                  )}
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    resetPractice();
                    setLocalOnly(true);
                    onLocalOnly?.();
                  }}
                >
                  {t(checkSpeech ? "Faqat shu qurilmada yozish" : "Talaffuzni tekshirishga qaytish")}
                </button>
              </div>
            )}
            {(muted || audioFailed) && (
              <p ref={notice} className="vocab-notice" role="status">
                {t(
                  muted
                    ? "Ovoz oʻchiq. Tinglash uchun yuqoridagi ovoz tugmasini bos."
                    : "Ovoz chiqmadi. Rasm va yozuvga qarab takrorla.",
                )}
              </p>
            )}
            {speechMsg && (
              <div
                ref={feedback}
                className={`mic-feedback ${speechMsg.ok ? "mic-feedback-ok" : "mic-feedback-retry"}`}
                role="status"
              >
                <span>{speechMsg.text}</span>
                {!speechMsg.ok && !muted && (
                  <button type="button" className="btn btn-surface" onClick={() => play(spotlight, false, true)}>
                    <IconSpeaker size={16} />
                    <span>{t("Tinglab qaytar")}</span>
                  </button>
                )}
              </div>
            )}
            {activeWordId && !autoPlaying && (
              <button type="button" className="btn vocab-return" onClick={returnToWords}>
                {t("Soʻzlarga qaytish")}
              </button>
            )}
          </article>
        )}

        <div className="vocab-results">
          <div className="vocab-grid">
            {visible.map((w) => {
              const isActive = spotlight?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={isActive}
                  className={`vocab-tile ${isActive ? "vocab-tile-active" : w.learned ? "vocab-tile-learned" : ""}`}
                  ref={isActive ? selectedTile : null}
                  onClick={() => {
                    play(w);
                    setFocusTarget("word");
                  }}
                >
                  <span className="visual-lg">
                    <WordVisual visual={w.visual} imageUrl={w.imageUrl} />
                  </span>
                  <span className="vocab-name" lang={course}>
                    {w.en}
                    {w.learned && <IconCheck size={18} />}
                  </span>
                  <span className="vocab-uz">{t(w.uz)}</span>
                  {w.phoneticUz && <span className="vocab-uz">[{t(w.phoneticUz)}]</span>}
                </button>
              );
            })}
          </div>
          {pages > 1 && (
            <nav className="word-pages" aria-label={t("Lugʻat sahifalari")}>
              <button className="btn" type="button" disabled={!currentPage} onClick={() => changePage(currentPage - 1)}>
                {t("Oldingi")}
              </button>
              <span aria-live="polite">
                {currentPage + 1} / {pages}
              </span>
              <button
                className="btn"
                type="button"
                disabled={currentPage + 1 === pages}
                onClick={() => changePage(currentPage + 1)}
              >
                {t("Keyingi")}
              </button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
