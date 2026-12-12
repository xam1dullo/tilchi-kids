import { useEffect, useRef, useState } from "react";
import type { PathTopic, ReviewRating, VocabEntry } from "../../api";
import { course } from "../../course";
import "./vocab.css";
import { LocalEcho } from "./LocalEcho";
import { WordVisual } from "../../components/WordVisual";
import {
  IconCards,
  IconMic,
  IconPause,
  IconPlay,
  IconSpeaker,
} from "../../icons";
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
const normalize = (text: string) =>
  text.trim().toLowerCase().replace(/ё/g, "е").replace(/[ʻʼ’‘']/g, "");

type VocabFilter = "all" | "learned" | "new" | "review";

type Props = {
  t: (text: string) => string;
  topics: PathTopic[];
  vocab: VocabEntry[];
  muted: boolean;
  onStartTraining: (topicId?: string) => void;
  onRecordSpeechResult: (wordId: string, rating: ReviewRating) => void;
};

export function VocabView({
  t,
  topics,
  vocab,
  muted,
  onStartTraining,
  onRecordSpeechResult,
}: Props) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const [vocabFilter, setVocabFilter] = useState<VocabFilter>("all");
  const [vocabTopicId, setVocabTopicId] = useState<string>("all");
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);
  const [speechMsg, setSpeechMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [audioFailed, setAudioFailed] = useState(false);
  const missCountRef = useRef<Record<string, number>>({});
  const stopListenRef = useRef<(() => void) | null>(null);
  const autoPlayRunId = useRef(0);

  const speechSupported = !speechUnavailable && isSpeechRecognitionSupported();

  const byTopic =
    vocabTopicId === "all"
      ? vocab
      : vocab.filter((w) => w.topicId === vocabTopicId);

  const matching = byTopic.filter((w) =>
    vocabFilter === "learned"
      ? w.learned
      : vocabFilter === "new"
        ? !w.learned
        : vocabFilter === "review"
          ? w.needsReview
          : true,
  );

  const query = normalize(search);
  const filtered = query ? matching.filter(word =>
    [word.en, word.uz, t(word.uz)].some(text => normalize(text).includes(query)),
  ) : matching;
  const pages = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.max(0, Math.min(page, pages - 1));
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const spotlight = visible.find(w => w.id === activeWordId) ?? visible[0] ?? null;

  function changePage(next: number) {
    resetPractice();
    setPage(next);
    setActiveWordId(null);
    grid.current?.focus();
    grid.current?.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    return () => {
      autoPlayRunId.current++;
      stopListenRef.current?.();
      stopSpeech();
    };
  }, []);

  function resetPractice() {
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
    speakEnglish(
      sentence ? word.exampleEn : word.en,
      slow,
      () => setAudioFailed(true),
      sentence ? word.sentenceAudioEnUrl : word.audioEnUrl,
    );
  }

  async function togglePlaylist() {
    resetPractice();
    if (autoPlaying) return;
    setAutoPlaying(true);
    const run = autoPlayRunId.current;
    for (const word of visible) {
      if (run !== autoPlayRunId.current) return;
      setActiveWordId(word.id);
      await speakEnglishAsync(word.en, false, word.audioEnUrl, () => {
        setAudioFailed(true);
        setAutoPlaying(false);
        autoPlayRunId.current++;
      });
      if (run !== autoPlayRunId.current) return;
      await new Promise((resolve) => setTimeout(resolve, 750));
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
    function finish() {
      window.clearTimeout(timer);
      setListening(false);
    }
    const session = listenForEnglishWord({
      onResult: (transcript) => {
        finish();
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
        finish();
        if (code === "aborted") return;
        if (code !== "no-speech") setSpeechUnavailable(true);
        setSpeechMsg({
          ok: false,
          text: t(code === "no-speech"
            ? "Ovozingni eshitmadim. Yana aytib koʻr."
            : "Talaffuzni tekshira olmadim. Soʻzni tinglab takrorla."),
        });
      },
      onEnd: finish,
    });
    if (!session) {
      finish();
      setSpeechUnavailable(true);
      return;
    }
    stopListenRef.current = () => {
      window.clearTimeout(timer);
      session.abort();
    };
  }

  const reviewCount = byTopic.filter((w) => w.needsReview).length;

  return (
    <section className="card vocab-page">
      <div className="row-between">
        <h1>{t("Mening lugʻatim")}</h1>
        <div className="row vocab-actions">
          <button
            type="button"
            aria-pressed={autoPlaying}
            className={`btn ${autoPlaying ? "btn-green" : "btn-surface"}`}
            disabled={!filtered.length}
            onClick={togglePlaylist}
          >
            {autoPlaying ? <IconPause size={18} /> : <IconPlay size={18} />}
            <span>{t(autoPlaying ? "Toʻxtatish" : "Tinglash")}</span>
          </button>
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => { resetPractice(); onStartTraining(vocabTopicId); }}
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
                <option key={topic.id} value={topic.id}>{t(topic.titleUz)}</option>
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
            <option value="all">{t("Hammasi")} ({byTopic.length})</option>
            <option value="learned">{t("Oʻrganganlarim")} ({byTopic.filter((w) => w.learned).length})</option>
            <option value="new">{t("Yangi")} ({byTopic.filter((w) => !w.learned).length})</option>
            {(reviewCount > 0 || vocabFilter === "review") && (
              <option value="review">{t("Takrorlash")} ({reviewCount})</option>
            )}
          </select>
        </div>
      </div>

      <input className="input" type="search" aria-label={t("Soʻz qidirish")}
        placeholder={t("Soʻz yoki tarjimani qidir")} value={search}
        onChange={event => {
          resetPractice();
          setSearch(event.target.value);
          setPage(0);
          setActiveWordId(null);
        }}
      />

      {filtered.length === 0 && <p role="status">{t("Soʻz topilmadi. Yozuvni yoki mavzuni tekshir.")}</p>}

      {spotlight && (
        <article className="vocab-focus">
          <div className="vocab-word" aria-live="polite">
            <span className="visual-lg">
              <WordVisual visual={spotlight.visual} imageUrl={spotlight.imageUrl} />
            </span>
            <div>
              <h2 lang={course}>{spotlight.en}</h2>
              <p>{t(spotlight.uz)}</p>
              {spotlight.phoneticUz && <small>[{t(spotlight.phoneticUz)}]</small>}
            </div>
            <button
              type="button"
              className="btn btn-green icon-btn"
              aria-label={t("Soʻzni eshitish")}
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
              onClick={() => play(spotlight, true, true)}
            >
              <IconSpeaker />
              <span>{t("Gapni eshitish")}</span>
            </button>
            {speechSupported ? (
              <button
                type="button"
                aria-pressed={listening}
                className={`btn ${listening ? "btn-green" : "btn-surface"}`}
                onClick={() => handleMicPractice(spotlight)}
              >
                <IconMic size={18} />
                <span>{t(listening ? "Toʻxtatish" : "Aytib koʻr")}</span>
              </button>
            ) : (
              <LocalEcho key={spotlight.id} t={t} onStart={resetPractice} />
            )}
          </div>
          {speechSupported && (
            <small>{t("Tekshirishda ovoz brauzerning nutq xizmatiga yuborilishi mumkin.")}</small>
          )}
          {audioFailed && (
            <p role="status">{t("Ovoz chiqmadi. Rasm va yozuvga qarab takrorla.")}</p>
          )}
          {speechMsg && (
            <div
              className={`mic-feedback ${speechMsg.ok ? "mic-feedback-ok" : "mic-feedback-retry"}`}
              role="status"
            >
              <span>{speechMsg.text}</span>
              {!speechMsg.ok && (
                <button
                  type="button"
                  className="btn btn-surface"
                  onClick={() => play(spotlight, false, true)}
                >
                  <IconSpeaker size={16} />
                  <span>{t("Tinglab qaytar")}</span>
                </button>
              )}
            </div>
          )}
        </article>
      )}

      <div ref={grid} tabIndex={-1} className="vocab-grid">
        {visible.map((w) => {
          const isActive = spotlight?.id === w.id;
          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={isActive}
              className={`vocab-tile ${isActive ? "vocab-tile-active" : w.learned ? "vocab-tile-learned" : ""}`}
              onClick={() => play(w)}
            >
              <span className="visual-lg">
                <WordVisual visual={w.visual} imageUrl={w.imageUrl} />
              </span>
              <span lang={course}>{w.en}</span>
              <span className="vocab-uz">{t(w.uz)}</span>
              {w.phoneticUz && <small className="vocab-uz">[{t(w.phoneticUz)}]</small>}
            </button>
          );
        })}
      </div>
      {pages > 1 && (
        <nav className="word-pages" aria-label={t("Lugʻat sahifalari")}>
          <button className="btn" type="button" disabled={!currentPage} onClick={() => changePage(currentPage - 1)}>
            {t("Oldingi")}
          </button>
          <small aria-live="polite">{currentPage + 1} / {pages}</small>
          <button className="btn" type="button" disabled={currentPage + 1 === pages} onClick={() => changePage(currentPage + 1)}>
            {t("Keyingi")}
          </button>
        </nav>
      )}
    </section>
  );
}
