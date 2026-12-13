import { Hero } from "../../profile/Hero";
import type { HeroId } from "../../profile/profile";
import { StepTrack } from "../StepTrack";
import { course } from "../../../course";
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
import { type EchoControl, LocalEcho } from "../../vocab/LocalEcho";

type Props = {
  speechAllowed?: boolean;
  onLocalOnly?: () => void;
  heroId?: HeroId;
  t: (text: string) => string;
  words: VocabEntry[];
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
};

type Feedback = "ready" | "connecting" | "listening" | "checking" | "correct" | "retry" | "quiet" | "local";
type Listening = {
  session?: NonNullable<ReturnType<typeof listenForEnglishWord>>;
  timeout?: number;
  waitingForResult?: boolean;
  stopped?: boolean;
};

const microphoneTimeoutMs = 15000;
const listeningTimeoutMs = 10000;
const resultTimeoutMs = 4000;

const colorPictures = new Map([
  ["w-red", "🍎"],
  ["w-blue", "🫐"],
  ["w-green", "🍏"],
  ["w-yellow", "🍋"],
]);

const feedbackText: Record<Exclude<Feedback, "ready">, string> = {
  connecting: "Mikrofonni kutyapman…",
  listening: "Tinglayapman. Qani, ayt!",
  checking: "Tekshiryapman…",
  correct: "Zoʻr! Toʻgʻri aytding.",
  retry: "Yana bir bor aytib koʻr!",
  quiet: "Ovozingni eshitmadim. Yana aytib koʻr!",
  local: "Ovozingni yoz va eshitib koʻr.",
};

export function SayGame({ heroId = "owl", t, words, muted, speechAllowed, onLocalOnly, onToggleMute, onExit }: Props) {
  const round = words.slice(0, 3);
  const [step, setStep] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [recognitionAvailable, setRecognitionAvailable] = useState(isSpeechRecognitionSupported);
  const [local, setLocal] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>("ready");
  const listening = useRef<Listening | null>(null);
  const echo = useRef<EchoControl>(null);
  const soundMuted = useRef(muted);
  const word = round[step];
  const recordingMode = !speechAllowed || local || !recognitionAvailable;
  const busy = feedback === "connecting" || feedback === "listening" || feedback === "checking";
  const language = course === "ru" ? "ruscha" : "inglizcha";
  const isColor = word?.topicId === "topic-colors";
  const statusText = recordingMode
    ? muted ? "Ovoz oʻchiq. Tinglash uchun yuqoridagi ovoz tugmasini bos."
      : isColor ? `Rangini ${language} ayt. Keyin ovozingni eshit.` : feedbackText.local
    : feedback === "ready"
      ? `Rasmga qara. ${isColor ? "Rangini" : "Soʻzni"} ${language} ayt.`
      : feedbackText[feedback];

  function cancelListening() {
    const attempt = listening.current;
    listening.current = null;
    if (!attempt) return;
    window.clearTimeout(attempt.timeout);
    attempt.session?.abort();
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
    setPlaybackFailed(false);
    setFeedback("connecting");

    function setDeadline(callback: () => void, delay: number) {
      window.clearTimeout(attempt.timeout);
      attempt.timeout = window.setTimeout(callback, delay);
    }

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

    function waitForResult() {
      if (listening.current !== attempt || attempt.waitingForResult) return;
      attempt.waitingForResult = true;
      setFeedback("checking");
      setDeadline(() => finish("local"), resultTimeoutMs);
    }

    setDeadline(() => finish("local"), microphoneTimeoutMs);
    const session = listenForEnglishWord({
      onAudioStart: () => {
        if (listening.current !== attempt || attempt.waitingForResult) return;
        setFeedback("listening");
        setDeadline(() => {
          attempt.stopped = true;
          waitForResult();
          try {
            attempt.session?.stop();
          } catch {
            finish("local");
          }
        }, listeningTimeoutMs);
      },
      onAudioEnd: waitForResult,
      onResult: (answer) => finish(matchesSpokenWord(answer, currentWord.en) ? "correct" : "retry"),
      onError: (code) => finish(code === "no-speech" ? "quiet" : "local"),
      onEnd: () => finish(attempt.stopped ? "local" : "quiet"),
    });

    if (listening.current !== attempt) {
      session?.abort();
    } else if (session) {
      attempt.session = session;
    } else {
      finish("local");
    }
  }

  function moveTo(next: number) {
    cancelListening();
    stopSpeech();
    setFeedback("ready");
    setShowWord(false);
    setPlaybackFailed(false);
    setStep(next);
  }

  return (
    <main className="lesson-stage play-arena study-game">
      <header className="lesson-header">
        <IconButton label={t("Chiqish")} onClick={onExit}><IconClose /></IconButton>
        <strong>{word ? `${step + 1}/${round.length}` : t("Raund tugadi")}</strong>
        <IconButton
          label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
          aria-pressed={muted}
          onClick={() => {
            if (!muted) {
              stopSpeech();
              echo.current?.cancel();
            }
            onToggleMute();
          }}
        >
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </IconButton>
      </header>
      <StepTrack label={t("Raund progressi")} completed={step} total={round.length} />

      <section className="pavilion-table say-stage">
        <h1>{t("Ayt")}</h1>
        {word ? (
          <>
            <div className="say-picture" role="img" aria-label={t(word.uz)}>
              <WordVisual visual={colorPictures.get(word.id) ?? word.visual} imageUrl={word.imageUrl} />
            </div>
            {(showWord || feedback === "correct") && (
              <strong className="say-word" lang={course}>{word.en}</strong>
            )}
            <div className={`tilchi-dialogue${feedback === "correct" ? " say-correct" : ""}`}>
              <Hero id={heroId} size={48} interactive label={t("Qahramon bilan salomlash")} onTap={() => playTone("tap", muted)} />
              <p role="status">{t(playbackFailed ? "Ovoz ishlamadi. Soʻzni oʻqib koʻr." : statusText)}</p>
            </div>

            <div className="say-controls">
              {recordingMode ? (
                !muted && <LocalEcho key={word.id} ref={echo} t={t} muted={muted} />
              ) : feedback !== "correct" && (
                <>
                  <button
                    type="button"
                    className="btn btn-green"
                    disabled={busy}
                    onClick={() => startListening(word)}
                  >
                    <IconMic size={20} />
                    {t(busy ? "Biroz kut…" : course === "ru" ? "Ruscha ayt" : "Inglizcha ayt")}
                  </button>
                  <span>{t("Tekshirishda ovoz brauzerning nutq xizmatiga yuborilishi mumkin.")}</span>
                  {!muted && <button type="button" className="btn btn-surface" onClick={() => {
                    cancelListening();
                    setFeedback("ready");
                    setPlaybackFailed(false);
                    setLocal(true);
                    onLocalOnly?.();
                  }}>
                    {t("Shu qurilmada yozish")}
                  </button>}
                </>
              )}
              <button type="button" className="btn btn-surface" disabled={busy} onClick={() => {
                setShowWord(true);
                setPlaybackFailed(false);
                if (muted) return;
                echo.current?.cancel();
                speakEnglish(word.en, false, () => setPlaybackFailed(true), word.audioEnUrl);
              }}>
                {!muted && <IconSpeaker size={20} />}
                {t(muted ? "Matnni koʻrsat" : "Soʻzni eshitish")}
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
              <Hero id={heroId} size={48} interactive label={t("Qahramon bilan salomlash")} onTap={() => playTone("tap", muted)} />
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
