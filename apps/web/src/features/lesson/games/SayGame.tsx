import { useEffect, useRef, useState } from "react";
import type { VocabEntry } from "../../../api";
import { IconButton } from "../../../components/IconButton";
import { WordVisual } from "../../../components/WordVisual";
import { IconClose, IconMic, IconNext, IconPath, IconSpeaker, IconSpeakerOff } from "../../../icons";
import {
  isSpeechRecognitionSupported,
  listenForEnglishWord,
  matchesSpokenWord,
  playTone,
  speakEnglish,
  stopSpeech,
} from "../../../sound";
import { LocalEcho } from "../../vocab/LocalEcho";

type Props = {
  t: (text: string) => string;
  words: VocabEntry[];
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
};

type Feedback = "ready" | "listening" | "correct" | "retry" | "quiet" | "local";
type Listening = { abort?: () => void; timeout?: number };

const colorPictures = new Map([
  ["w-red", "🍎"],
  ["w-blue", "🫐"],
  ["w-green", "🍏"],
  ["w-yellow", "🍋"],
]);

const feedbackText: Record<Feedback, string> = {
  ready: "Rasmga qara va soʻzni inglizcha ayt.",
  listening: "Tinglayapman. Qani, ayt!",
  correct: "Zoʻr! Toʻgʻri aytding.",
  retry: "Yana bir bor aytib koʻr!",
  quiet: "Ovozingni eshitmadim. Yana aytib koʻr!",
  local: "Ovozingni yoz va eshitib koʻr.",
};

export function SayGame({ t, words, muted, onToggleMute, onExit }: Props) {
  const round = words.slice(0, 3);
  const [step, setStep] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [recognitionAvailable, setRecognitionAvailable] = useState(isSpeechRecognitionSupported);
  const [local, setLocal] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>("ready");
  const listening = useRef<Listening | null>(null);
  const soundMuted = useRef(muted);
  const word = round[step];
  const recordingMode = local || !recognitionAvailable;
  const isColor = word?.topicId === "topic-colors";
  const statusText = recordingMode
    ? isColor ? "Rangini inglizcha ayt. Keyin ovozingni eshit." : feedbackText.local
    : feedback === "ready" && isColor
      ? "Rasmga qara. Rangini inglizcha ayt."
      : feedbackText[feedback];

  function cancelListening() {
    const attempt = listening.current;
    listening.current = null;
    if (!attempt) return;
    window.clearTimeout(attempt.timeout);
    attempt.abort?.();
  }

  useEffect(() => {
    soundMuted.current = muted;
  }, [muted]);

  useEffect(() => () => {
    cancelListening();
    stopSpeech();
  }, []);

  function startListening(currentWord: VocabEntry) {
    if (listening.current) return;
    const attempt: Listening = {};
    listening.current = attempt;
    setFeedback("listening");

    function finish(result: Feedback) {
      if (listening.current !== attempt) return;
      cancelListening();
      setFeedback(result);
      if (result === "correct") {
        setCorrect((count) => count + 1);
        playTone("ok", soundMuted.current);
      } else if (result === "local") {
        setRecognitionAvailable(false);
      }
    }

    const abort = listenForEnglishWord({
      onResult: (answer) => finish(matchesSpokenWord(answer, currentWord.en) ? "correct" : "retry"),
      onError: (code) => finish(code === "no-speech" ? "quiet" : "local"),
      onEnd: () => finish("quiet"),
    });

    if (listening.current !== attempt) {
      abort?.();
    } else if (abort) {
      attempt.abort = abort;
      attempt.timeout = window.setTimeout(() => finish("quiet"), 8000);
    } else {
      finish("local");
    }
  }

  function moveTo(next: number) {
    cancelListening();
    stopSpeech();
    setFeedback("ready");
    setShowWord(false);
    setStep(next);
  }

  return (
    <main className="lesson-stage play-arena">
      <header className="lesson-header">
        <IconButton label={t("Chiqish")} onClick={onExit}><IconClose /></IconButton>
        <strong>{word ? `${step + 1}/${round.length}` : t("Raund tugadi")}</strong>
        <IconButton
          label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
          aria-pressed={muted}
          onClick={() => {
            if (!muted) stopSpeech();
            onToggleMute();
          }}
        >
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </IconButton>
      </header>

      <section className="pavilion-table say-stage">
        <h1>{t("Ayt")}</h1>
        {word ? (
          <>
            <div className="say-picture" role="img" aria-label={t(word.uz)}>
              <WordVisual visual={colorPictures.get(word.id) ?? word.visual} imageUrl={word.imageUrl} />
            </div>
            {(showWord || feedback === "correct") && (
              <strong className="say-word" lang="en">{word.en}</strong>
            )}
            <div className={`tilchi-dialogue${feedback === "correct" ? " say-correct" : ""}`}>
              <img src="/art/tilchi-mascot.jpg" alt="Tilchi" width="48" height="48" />
              <p role="status">{t(statusText)}</p>
            </div>

            <div className="say-controls">
              {recordingMode ? (
                <LocalEcho key={word.id} t={t} />
              ) : feedback !== "correct" && (
                <>
                  <button
                    type="button"
                    className="btn btn-green"
                    disabled={feedback === "listening"}
                    onClick={() => startListening(word)}
                  >
                    <IconMic size={20} />
                    {t(feedback === "listening" ? "Tinglayapman…" : "Inglizcha ayt")}
                  </button>
                  <small>{t("Tekshirishda ovoz brauzerning nutq xizmatiga yuborilishi mumkin.")}</small>
                  <button type="button" className="btn btn-surface" onClick={() => {
                    cancelListening();
                    setFeedback("ready");
                    setLocal(true);
                  }}>
                    {t("Shu qurilmada yozish")}
                  </button>
                </>
              )}
              <button type="button" className="btn btn-surface" disabled={feedback === "listening"} onClick={() => {
                setShowWord(true);
                speakEnglish(word.en, false, undefined, word.audioEnUrl);
              }}>
                <IconSpeaker size={20} />
                {t("Soʻzni eshitish")}
              </button>
              <button
                type="button"
                className={`btn say-next ${feedback === "correct" || recordingMode ? "btn-green" : "btn-surface"}`}
                onClick={() => moveTo(step + 1)}
              >
                {t(step + 1 === round.length ? "Yakunlash" : "Keyingi rasm")}
                <IconNext size={20} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="tilchi-dialogue">
              <img src="/art/tilchi-mascot.jpg" alt="Tilchi" width="48" height="48" />
              <p>{t(correct > 0 ? `${correct} ta soʻzni topding!` : "Aytish mashqi tugadi!")}</p>
            </div>
            <div className="pavilion-actions">
              <button type="button" className="btn btn-green" onClick={() => {
                setCorrect(0);
                moveTo(0);
              }}>
                {t("Qayta oʻynash")}
              </button>
              <button type="button" className="btn btn-surface" onClick={onExit}>
                <IconPath size={20} /> {t("Xaritaga qaytish")}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
