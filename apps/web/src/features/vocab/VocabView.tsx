import { useEffect, useRef, useState } from "react";
import type { PathTopic, ReviewRating, VocabEntry } from "../../api";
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
  const [vocabFilter, setVocabFilter] = useState<VocabFilter>("all");
  const [vocabTopicId, setVocabTopicId] = useState<string>("all");
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);
  const [speechMsg, setSpeechMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const missCountRef = useRef<Record<string, number>>({});
  const stopListenRef = useRef<(() => void) | null>(null);
  const autoPlayRunId = useRef(0);

  const speechSupported = !speechUnavailable && isSpeechRecognitionSupported();

  const byTopic =
    vocabTopicId === "all"
      ? vocab
      : vocab.filter((w) => w.topicId === vocabTopicId);

  const filtered = byTopic.filter((w) =>
    vocabFilter === "learned"
      ? w.learned
      : vocabFilter === "new"
        ? !w.learned
        : vocabFilter === "review"
          ? w.needsReview
          : true,
  );

  const spotlight =
    vocab.find((w) => w.id === activeWordId) ?? filtered[0] ?? null;

  useEffect(() => {
    return () => {
      autoPlayRunId.current++;
      stopListenRef.current?.();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!autoPlaying) {
      autoPlayRunId.current++;
      stopSpeech();
      return;
    }
    const runId = ++autoPlayRunId.current;
    const list = filtered;
    if (list.length === 0) {
      setAutoPlaying(false);
      return;
    }
    let cancelled = false;
    (async () => {
      for (const word of list) {
        if (cancelled || autoPlayRunId.current !== runId) break;
        setActiveWordId(word.id);
        await speakEnglishAsync(word.en, false, word.audioEnUrl);
        if (cancelled || autoPlayRunId.current !== runId) break;
        await new Promise((r) => setTimeout(r, 750));
      }
      if (!cancelled && autoPlayRunId.current === runId) {
        setAutoPlaying(false);
      }
    })();
    return () => {
      cancelled = true;
      stopSpeech();
    };
  }, [autoPlaying, vocabTopicId, vocabFilter]);

  function handleMicPractice(word: VocabEntry) {
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    setAutoPlaying(false);
    setSpeechMsg(null);
    setListening(true);
    const session = listenForEnglishWord({
      onResult: (transcript) => {
        if (matchesSpokenWord(transcript, word.en)) {
          playTone("ok", muted);
          missCountRef.current[word.id] = 0;
          setSpeechMsg({
            ok: true,
            text: `${t("Zoʻr talaffuz!")} ("${transcript}")`,
          });
          onRecordSpeechResult(word.id, "easy");
        } else {
          playTone("bad", muted);
          const misses = (missCountRef.current[word.id] ?? 0) + 1;
          missCountRef.current[word.id] = misses;
          setSpeechMsg({
            ok: false,
            text: `${t("Yana bir bor aytib koʻr:")} ${word.en}`,
          });
          if (misses >= 2) {
            onRecordSpeechResult(word.id, "again");
          }
        }
      },
      onError: (code) => {
        if (code !== "no-speech" && code !== "aborted") setSpeechUnavailable(true);
        setSpeechMsg({
          ok: false,
          text: t("Ovoz eshitilmadi. Mikrofon ruxsatini tekshiring."),
        });
      },
      onEnd: () => {
        setListening(false);
      },
    });
    stopListenRef.current = session?.abort ?? null;
    if (!session) setListening(false);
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
            onClick={() => setAutoPlaying((v) => !v)}
          >
            {autoPlaying ? <IconPause size={18} /> : <IconPlay size={18} />}
            <span>{t(autoPlaying ? "Toʻxtatish" : "Hammasini eshit")}</span>
          </button>
          <button
            type="button"
            className="btn btn-blue"
            onClick={() => onStartTraining(vocabTopicId)}
          >
            <IconCards size={18} />
            <span>{t("Kartochkalar")}</span>
          </button>
        </div>
      </div>

      <p>
        {t(
          "Soʻzni bosing va inglizcha talaffuzini hamda misol gapni eshiting.",
        )}
      </p>

      <div className="vocab-filters">
        {topics.length > 0 && (
          <div className="topic-filter">
            <label htmlFor="vocab-topic">{t("Mavzu")}</label>
            <select
              id="vocab-topic"
              className="input"
              value={vocabTopicId}
              onChange={(event) => {
                setAutoPlaying(false);
                setActiveWordId(null);
                setSpeechMsg(null);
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
              setAutoPlaying(false);
              setActiveWordId(null);
              setSpeechMsg(null);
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

      {filtered.length === 0 && <p role="status">{t("Bu tanlovda soʻz yoʻq. Boshqa mavzu yoki holatni tanla.")}</p>}

      {spotlight && (
        <div className="example-box">
          <div className="row-between">
            <strong>
              <WordVisual visual={spotlight.visual} imageUrl={spotlight.imageUrl} />{" "}
              <span lang="en">{spotlight.en}</span> [{t(spotlight.phoneticUz)}]
            </strong>
            <div className="row">
              <button
                type="button"
                className="btn btn-blue"
                onClick={() =>
                  speakEnglish(
                    spotlight.exampleEn,
                    true,
                    undefined,
                    spotlight.sentenceAudioEnUrl,
                  )
                }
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
                  <span>{t(listening ? "Tinglanmoqda..." : "Aytib koʻr")}</span>
                </button>
              ) : (
                <LocalEcho key={spotlight.id} t={t} />
              )}
            </div>
          </div>
          <strong lang="en">{spotlight.exampleEn}</strong>
          <p>{t(spotlight.exampleUz)}</p>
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
                  onClick={() =>
                    speakEnglish(spotlight.en, true, undefined, spotlight.audioEnUrl)
                  }
                >
                  <IconSpeaker size={16} />
                  <span>{t("Tinglab qaytar")}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="vocab-grid">
        {filtered.map((w) => {
          const isActive = spotlight?.id === w.id;
          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={isActive}
              className={`vocab-tile ${isActive ? "vocab-tile-active" : w.learned ? "vocab-tile-learned" : ""}`}
              onClick={() => {
                setAutoPlaying(false);
                setSpeechMsg(null);
                setActiveWordId(w.id);
                speakEnglish(w.en, false, undefined, w.audioEnUrl);
              }}
            >
              <span className="visual-lg">
                <WordVisual visual={w.visual} imageUrl={w.imageUrl} />
              </span>
              <span lang="en">{w.en}</span>
              <span className="vocab-uz">[{t(w.phoneticUz)}]</span>
              <span className="vocab-uz">{t(w.uz)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
