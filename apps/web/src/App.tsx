import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { kidsApi, type GameItem, type LessonDetail, type PracticePhase } from "./api";
import {
  IconBook,
  IconCertificate,
  IconCheck,
  IconClose,
  IconFamily,
  IconHelp,
  IconHint,
  IconLock,
  IconNext,
  IconPath,
  IconQuest,
  IconSpeaker,
} from "./icons";
import { toUzScript, type UzScript } from "./script";
import { playTone, speakEnglish, stopSpeech } from "./sound";

type Tab = "learn" | "quests" | "vocab" | "parent";
type Mode = "onboard" | "shell" | "lesson" | "done" | "paywall";

const WELCOME_KEY = "tilchi_kids_age_group";
const SCRIPT_KEY = "tilchi_kids_script";
function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const fruitArtwork = new Map([
  ["🍎", "apple"],
  ["🫐", "blueberries"],
  ["🍋", "lemon"],
  ["🍓", "strawberry"],
  ["🍒", "cherries"],
  ["🍌", "banana"],
  ["🍇", "grapes"],
]);

function WordVisual({ visual }: { visual: string }) {
  const fruit = fruitArtwork.get(visual);
  return fruit ? (
    <img
      className="fruit-art"
      src={`/art/fruit/${fruit}.webp`}
      alt=""
      width="192"
      height="192"
    />
  ) : (
    <span aria-hidden="true">{visual}</span>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [loginResult] = useState(() => window.location.hash);
  const returnedToParent = loginResult === "#parent" || loginResult === "#parent-login-error";
  const [tab, setTab] = useState<Tab>(() => returnedToParent ? "parent" : "learn");
  const [mode, setMode] = useState<Mode>(() => {
    if (returnedToParent) return "shell";
    try {
      return window.localStorage.getItem(WELCOME_KEY) ? "shell" : "onboard";
    } catch {
      return "shell";
    }
  });
  const [uzScript, setUzScript] = useState<UzScript>(() => {
    try {
      return window.localStorage.getItem(SCRIPT_KEY) === "cyr" ? "cyr" : "lat";
    } catch {
      return "lat";
    }
  });
  const t = useCallback(
    (text: string) => toUzScript(text, uzScript),
    [uzScript],
  );
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [claimedCard, setClaimedCard] = useState<{ id: string; isNew: boolean } | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [modelAnswer, setModelAnswer] = useState<{ label: string; visual?: string } | null>(null);
  const [openedCheckpoints, setOpenedCheckpoints] = useState<string[]>([]);
  const [copiedReport, setCopiedReport] = useState(false);

  // Lesson state
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [attemptId, setAttemptId] = useState<string>("");
  const [step, setStep] = useState(0);
  const [combo, setCombo] = useState(0);
  const [reviewQueue, setReviewQueue] = useState<GameItem[]>([]);
  const [inReview, setInReview] = useState(false);
  const [audioFallback, setAudioFallback] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [builtLetters, setBuiltLetters] = useState<number[]>([]);
  const [pairMistake, setPairMistake] = useState(false);
  const [selectedEn, setSelectedEn] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [checkResult, setCheckResult] = useState<{
    correct: boolean;
    feedbackUz: string;
  } | null>(null);
  const [doneStats, setDoneStats] = useState<{
    xpEarned: number;
    accuracy: number;
    card?: { id: string; isNew: boolean };
  } | null>(null);

  // Vocabulary dictionary filter & active spotlight word
  const [vocabFilter, setVocabFilter] = useState<"all" | "learned" | "new">(
    "all",
  );
  const [activeWordId, setActiveWordId] = useState<string | null>(null);

  // Parent state
  const [childInput, setChildInput] = useState("");
  const [goalInput, setGoalInput] = useState(15);
  const [parentNotice, setParentNotice] = useState<string | null>(null);

  // GSAP refs
  const lessonBodyRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const promptRequest = useRef(0);
  const trophyRef = useRef<HTMLImageElement>(null);

  // TanStack Queries
  const pathQuery = useQuery({
    queryKey: ["kids", "path"],
    queryFn: kidsApi.getPath,
  });

  const vocabQuery = useQuery({
    queryKey: ["kids", "vocabulary"],
    queryFn: kidsApi.getVocabulary,
  });

  const data = pathQuery.data;
  const vocab = vocabQuery.data?.words ?? [];
  const profile = data?.profile;
  const albumIds = profile?.albumIds ?? [];
  const freeLimit = data?.freeDailyLimit ?? 3;

  useEffect(() => {
    if (profile) {
      setChildInput(profile.childName);
      setGoalInput(profile.dailyGoalMin);
    }
  }, [profile]);

  useEffect(() => () => stopSpeech(), []);

  // TanStack Mutations
  const startLessonMut = useMutation({
    mutationFn: (lessonId: string) => kidsApi.getLesson(lessonId),
    onSuccess: ({ lesson: loaded }) => {
      setLesson(loaded);
      setAttemptId(`att-${crypto.randomUUID().slice(0, 10)}`);
      setStep(0);
      setOpenedCheckpoints([]);
      setCombo(0);
      setReviewQueue([]);
      setInReview(false);
      resetItemState();
      setErrorMsg(null);
      if (mode === "onboard") rememberWelcome();
      setMode("lesson");
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) {
        setMode("paywall");
      } else {
        setErrorMsg("Darsni ochib boʻlmadi. Qayta urinib koʻring.");
      }
    },
  });

  const checkItemMut = useMutation({
    mutationFn: (vars: { lessonId: string; itemId: string; answer: string; phase: PracticePhase }) =>
      kidsApi.checkItem(vars.lessonId, vars.itemId, vars.answer, attemptId, vars.phase),
    onSuccess: (res, vars) => {
      const item = lesson?.items.find((entry) => entry.id === vars.itemId);
      if (!item) return;
      setErrorMsg(null);
      if (item.type === "learn_card") {
        setCheckResult({ correct: true, feedbackUz: "Endi birga topamiz!" });
        return;
      }
      const independentlyCorrect = res.correct && vars.phase === "first" && res.firstStatus === "independent";
      if (!inReview && !independentlyCorrect) {
        setReviewQueue((prev) => prev.some((entry) => entry.id === item.id) ? prev : [...prev, item]);
      }
      if (res.correct) {
        if (independentlyCorrect) {
          setCombo((count) => count + 1);
        } else {
          setCombo(0);
        }
        setOpenedCheckpoints((prev) => prev.includes(item.id) ? prev : [...prev, item.id]);
        setModelAnswer(null);
        setHintText(null);
        playTone("ok", muted);
        setCheckResult({ correct: true, feedbackUz: res.feedbackUz });
        return;
      }
      setCombo(0);
      if (vars.phase !== "reveal") playTone("bad", muted);
      if (item.type === "match_pair") {
        setCheckResult({ correct: false, feedbackUz: res.feedbackUz });
        return;
      }
      const options = item.type === "listen_pick" && inReview
        ? item.review?.options ?? item.options
        : "options" in item ? item.options : [];
      const model = options.find((option) => option.id === res.correctOptionId);
      setModelAnswer(model ? { label: model.label, visual: model.visual } : { label: res.correctAnswer });
      speakEnglish(model?.speakText ?? res.correctAnswer, true);
      setHintText(null);
      setSelectedChoice(null);
      setBuiltLetters([]);
    },
    onError: () => setErrorMsg("Javobni tekshirib boʻlmadi. Qayta urinib koʻr."),
  });

  const completeLessonMut = useMutation({
    mutationFn: ({ id, attemptId }: { id: string; attemptId: string }) => kidsApi.completeLesson(id, attemptId),
    onSuccess: async (res) => {
      playTone("win", muted);
      setDoneStats({ xpEarned: res.xpEarned, accuracy: res.accuracy, card: res.card });
      setClaimedCard(null);
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setMode("done");
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) {
        setMode("paywall");
      } else {
        setErrorMsg(err.status === 409
          ? "Bu oʻyin sessiyasi tugadi. Chiqib, oʻyinni qayta boshlang."
          : "Natijani saqlab boʻlmadi. Qayta urinib koʻring.");
      }
    },
  });

  const logoutMut = useMutation({
    mutationFn: kidsApi.logout,
    onSuccess: () => {
      window.history.replaceState(null, "", `${window.location.pathname}#parent`);
      window.location.reload();
    },
    onError: () => setParentNotice("Chiqib boʻlmadi. Qayta urinib koʻring."),
  });

  const settingsMut = useMutation({
    mutationFn: kidsApi.updateSettings,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setParentNotice("Saqlandi.");
    },
    onError: () => setErrorMsg("Sozlamalarni saqlab boʻlmadi."),
  });

  const busy =
    startLessonMut.isPending ||
    checkItemMut.isPending ||
    completeLessonMut.isPending ||
    logoutMut.isPending ||
    settingsMut.isPending;

  const activeItems = inReview ? reviewQueue : (lesson?.items ?? []);
  const activeItem = activeItems[step];
  const currentItem = useMemo(() => {
    if (inReview && activeItem?.type === "listen_pick" && activeItem.review) {
      return { ...activeItem, ...activeItem.review };
    }
    return activeItem;
  }, [activeItem, inReview]);

  function resetItemState() {
    setSelectedChoice(null);
    setBuiltLetters([]);
    setSelectedEn(null);
    setMatchedIds([]);
    setPairMistake(false);
    setCheckResult(null);
    promptRequest.current++;
    setAudioFallback(null);
    setHintText(null);
    setModelAnswer(null);
    setErrorMsg(null);
  }

  function switchScript(next: UzScript) {
    setUzScript(next);
    try {
      window.localStorage.setItem(SCRIPT_KEY, next);
    } catch {
      // ignore
    }
  }

  function playPrompt(text: string, slow = false) {
    const request = ++promptRequest.current;
    const fallback = () => {
      if (request === promptRequest.current) setAudioFallback(text);
    };
    if (!speakEnglish(text, slow, fallback)) fallback();
  }

  function handleHint() {
    if (!currentItem || busy || checkResult || modelAnswer) return;
    if (currentItem.type === "picture_pick" || currentItem.type === "listen_pick") {
      playPrompt(currentItem.type === "picture_pick" ? currentItem.targetEn : currentItem.speakText, true);
      const text = currentItem.type === "picture_pick" ? currentItem.targetEn : currentItem.speakText;
      setHintText(currentItem.type === "listen_pick" && currentItem.hintUz
        ? currentItem.hintUz
        : `Inglizcha soʻzning birinchi harfi: ${text[0]?.toUpperCase()}`);
    } else if (currentItem.type === "word_build") {
      setHintText(`Harflar soni: ${currentItem.letters.length}`);
    }
  }

  function handleDontKnow() {
    if (!currentItem || !lesson || busy || checkResult || modelAnswer) return;
    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: currentItem.id,
      answer: "reveal",
      phase: inReview ? "review_helped" : "reveal",
    });
  }

  function handleOpenChest() {
    if (claimedCard || !doneStats?.card) return;
    setClaimedCard(doneStats.card);
    const word = vocab.find((entry) => entry.id === doneStats.card?.id);
    if (word) speakEnglish(word.en, false);
  }

  // Auto-speak English on entering learn_card or listen_pick (when sound is on)
  useEffect(() => {
    if (mode !== "lesson" || !currentItem || muted) return;
    if (currentItem.type === "learn_card") {
      speakEnglish(currentItem.wordEn, false);
    } else if (currentItem.type === "listen_pick") {
      playPrompt(currentItem.speakText);
    }
    return () => { promptRequest.current++; };
  }, [mode, currentItem, muted]);

  useLayoutEffect(() => {
    if (mode !== "lesson") return;
    window.scrollTo(0, 0);
    questionRef.current?.focus({ preventScroll: true });
  }, [mode, currentItem, step, inReview]);

  // GSAP playful micro-motion on lesson step change (lazy-loaded, honoring prefers-reduced-motion)
  useLayoutEffect(() => {
    if (mode !== "lesson" || !lessonBodyRef.current || prefersReducedMotion()) {
      return;
    }
    let active = true;
    let revert: (() => void) | undefined;
    import("gsap").then(({ default: gsap }) => {
      if (!active || !lessonBodyRef.current) return;
      const ctx = gsap.context(() => {
        gsap.from(lessonBodyRef.current, {
          y: 14,
          opacity: 0,
          duration: 0.28,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, lessonBodyRef);
      revert = () => ctx.revert();
    });
    return () => {
      active = false;
      revert?.();
    };
  }, [mode, step]);

  // GSAP celebration pop on lesson completion (lazy-loaded)
  useLayoutEffect(() => {
    if (mode !== "done" || !trophyRef.current || prefersReducedMotion()) {
      return;
    }
    let active = true;
    let revert: (() => void) | undefined;
    import("gsap").then(({ default: gsap }) => {
      if (!active || !trophyRef.current) return;
      const ctx = gsap.context(() => {
        gsap.from(trophyRef.current, {
          scale: 0.65,
          rotation: -6,
          opacity: 0,
          duration: 0.45,
          ease: "back.out(1.7)",
          clearProps: "transform,opacity",
        });
      });
      revert = () => ctx.revert();
    });
    return () => {
      active = false;
      revert?.();
    };
  }, [mode]);

  const checkCurrentAnswer = useCallback(() => {
    if (!lesson || !currentItem || busy || checkResult) return;

    if (currentItem.type === "learn_card") {
      checkItemMut.mutate({
        lessonId: lesson.id,
        itemId: currentItem.id,
        answer: "learned",
        phase: "first",
      });
      return;
    }

    let answer = "";
    if (
      currentItem.type === "picture_pick" ||
      currentItem.type === "listen_pick"
    ) {
      if (!selectedChoice) return;
      answer = selectedChoice;
    } else if (currentItem.type === "word_build") {
      if (builtLetters.length !== currentItem.letters.length) return;
      answer = builtLetters.map((idx) => currentItem.letters[idx]).join("");
    } else {
      return;
    }

    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: currentItem.id,
      answer,
      phase: inReview
        ? (modelAnswer || hintText ? "review_helped" : "review")
        : modelAnswer
          ? "retry"
          : hintText
            ? "helped"
            : "first",
    });
  }, [
    lesson,
    currentItem,
    busy,
    checkResult,
    selectedChoice,
    builtLetters,
    inReview,
    modelAnswer,
    hintText,
    checkItemMut,
  ]);

  const goNext = useCallback(() => {
    if (!lesson || busy) return;
    stopSpeech();
    if (step + 1 < activeItems.length) {
      setStep((s) => s + 1);
      resetItemState();
      return;
    }
    // If main lesson finished and there are missed items, run gentle mistake review
    if (!inReview && reviewQueue.length > 0) {
      setInReview(true);
      setStep(0);
      resetItemState();
      return;
    }
    completeLessonMut.mutate({
      id: lesson.id,
      attemptId,
    });
  }, [
    lesson,
    busy,
    step,
    activeItems.length,
    inReview,
    reviewQueue.length,
    attemptId,
    completeLessonMut,
  ]);

  // Keyboard shortcuts inside Lesson Room
  useEffect(() => {
    if (mode !== "lesson" || !currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
          (e.target instanceof Element && e.target.closest("button, input, select, textarea, a"))) return;
      if (e.key === "Enter") {
        if (checkResult) {
          goNext();
        } else {
          checkCurrentAnswer();
        }
        return;
      }
      if (
        !checkResult && !busy &&
        (currentItem?.type === "picture_pick" ||
          currentItem?.type === "listen_pick")
      ) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentItem.options.length) {
          const opt = currentItem.options[inReview ? currentItem.options.length - 1 - idx : idx];
          setSelectedChoice(opt.id);
          if (currentItem.type === "picture_pick") {
            speakEnglish(opt.speakText);
          }
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, currentItem, busy, inReview, checkResult, checkCurrentAnswer, goNext]);

  function handlePairPick(
    item: Extract<GameItem, { type: "match_pair" }>,
    side: "en" | "uz",
    pairId: string,
  ) {
    if (busy || checkResult || matchedIds.includes(pairId)) return;
    if (side === "en") {
      setSelectedEn(pairId);
      const pair = item.pairs.find((p) => p.id === pairId);
      if (pair) speakEnglish(pair.en);
      return;
    }
    if (!selectedEn) return;
    if (selectedEn === pairId) {
      playTone("ok", muted);
      const next = [...matchedIds, pairId];
      setMatchedIds(next);
      setSelectedEn(null);
      if (next.length === item.pairs.length && lesson) {
        checkItemMut.mutate(
          {
            lessonId: lesson.id,
            itemId: item.id,
            answer: "completed",
            phase: inReview ? (pairMistake ? "review_helped" : "review") : pairMistake ? "helped" : "first",
          },
          {
            onError: () => {
              // Roll back final pair so the learner is never trapped
              setMatchedIds(matchedIds);
            },
          },
        );
      }
    } else {
      setPairMistake(true);
      playTone("bad", muted);
      setSelectedEn(null);
    }
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = childInput.trim();
    if (!trimmed || busy) return;
    setParentNotice(null);
    settingsMut.mutate({ childName: trimmed, dailyGoalMin: goalInput });
  }

  function rememberWelcome() {
    try {
      window.localStorage.setItem(WELCOME_KEY, "seen");
    } catch {
      // The welcome screen can still be dismissed without storage.
    }
  }

  const scriptPicker = (
    <div className="script-switch" role="group" aria-label={t("Yozuv turi")}>
      <button type="button" className="script-btn" aria-pressed={uzScript === "lat"} onClick={() => switchScript("lat")}>Lot</button>
      <button type="button" className="script-btn" aria-pressed={uzScript === "cyr"} onClick={() => switchScript("cyr")}>Кир</button>
    </div>
  );

  if (mode === "onboard") {
    return (
      <main className="onboard-stage">
        <header className="welcome-header">
          <strong>Tilchi Kids</strong>
          {scriptPicker}
        </header>
        <section className="welcome-cover">
          <img src="/art/orchard.webp" alt="" width="960" height="640" fetchPriority="high" className="welcome-art" />
          <div className="welcome-copy">
            <h1>{t("Inglizcha sarguzasht")}</h1>
            <p>{t("Tilchi bilan ranglarni eshit, top va ayt!")}</p>
            <button type="button" className="btn btn-green btn-full" disabled={busy} onClick={() => startLessonMut.mutate(data?.topics[0]?.lessons[0]?.id ?? "colors-1")}>
              {t(busy ? "Oʻyin ochilyapti…" : "Oʻyinni boshlash")}
            </button>
            <button type="button" className="btn welcome-library" disabled={busy} onClick={() => {
              rememberWelcome();
              setMode("shell");
            }}>
              {t("Barcha oʻyinlar")}
            </button>
            {errorMsg && <p role="alert">{t(errorMsg)}</p>}
          </div>
        </section>
      </main>
    );
  }

  // FOCUS LESSON ROOM
  if (mode === "lesson" && lesson && currentItem) {
    const totalSteps = activeItems.length || 1;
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
      !checkResult && !modelAnswer &&
      (currentItem.type === "picture_pick" ||
        currentItem.type === "listen_pick" ||
        currentItem.type === "word_build");

    return (
      <main className={`lesson-stage${isGarden ? " lesson-garden" : ""}`}>
        <header className="lesson-header">
          <button
            type="button"
            aria-label={t("Chiqish")}
            disabled={busy}
            className="btn btn-surface icon-btn"
            onClick={() => {
              promptRequest.current++;
              stopSpeech();
              setMode("shell");
            }}
          >
            <IconClose />
          </button>
          <strong>{t(lesson.titleUz)}</strong>
          <span className="num stat-key">{inReview && t("Takrorlash ")}{step + 1}/{totalSteps}</span>
        </header>

        <div className={`adventure-scene${isGarden ? " adventure-garden" : ""}`}>
          {isGarden && <img className="garden-art" src="/art/orchard.webp" alt="" width="960" height="640" />}
          <div className="checkpoint-board">
            <div className="checkpoint-path" role="progressbar" aria-label={t("Oʻtilgan bekatlar")} aria-valuemin={0} aria-valuemax={checkpoints.length || 1} aria-valuenow={completedCheckpoints}>
              {checkpoints.map((item, index) => (
                <span key={item.id} className={`checkpoint${openedCheckpoints.includes(item.id) ? " checkpoint-open" : ""}`}>
                  {openedCheckpoints.includes(item.id) ? <IconCheck size={20} /> : index + 1}
                </span>
              ))}
            </div>
            <span className="checkpoint-count num">{completedCheckpoints}/{checkpoints.length} {t("bekat")}</span>
          </div>
        </div>

        {(inReview || combo >= 2) && (
        <div className="row">
          {inReview && (
            <span className="review-banner">
              {t("Yordamsiz qayta mashq")}
            </span>
          )}
          {combo >= 2 && (
            <span className="combo-banner num">
              {t(`${combo} ketma-ket toʻgʻri!`)}
            </span>
          )}
        </div>

        )}
        {!isGarden && <div className="coach-row">
          <img
            src="/art/tilchi-mascot.jpg"
            alt="Tilchi ustozi"
            className="coach-img"
          />
          <div className="coach-bubble">
            <strong>{coachLine}</strong>
          </div>
        </div>}

        <div ref={lessonBodyRef} className="lesson-body">
          {errorMsg && (
            <div className="card">
              <p role="alert">{t(errorMsg)}</p>
            </div>
          )}
          <h1 ref={questionRef} tabIndex={-1}>{t(currentItem.promptUz)}</h1>
          {showModel && (
            <div className="hint-box" role="status">
              <p>{t("Birga koʻramiz. Endi shu javobni oʻzing tanla yoki yasab koʻr.")}</p>
              <strong lang={currentItem.type === "word_build" ? "en" : undefined}>
                {showModel.visual && <WordVisual visual={showModel.visual} />}
                {" "}{currentItem.type === "word_build" ? showModel.label : t(showModel.label)}
              </strong>
            </div>
          )}

          {currentItem.type === "learn_card" && (
            <div className="learn-card">
              <div className="learn-visual-stage"><WordVisual visual={currentItem.visual} /></div>
              <h2 lang="en">{currentItem.wordEn}</h2>
              <span className="phonetic">[{currentItem.phoneticUz}]</span>
              <h2>{currentItem.wordUz}</h2>
              <div className="speaker-row">
                <button
                  type="button"
                  className="btn btn-blue"
                  onClick={() => speakEnglish(currentItem.wordEn, false)}
                >
                  <IconSpeaker />
                  <span>Soʻzni eshitish</span>
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => speakEnglish(currentItem.wordEn, true)}
                >
                  Sekin
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => speakEnglish(currentItem.exampleEn, true)}
                >
                  Gapni eshitish
                </button>
              </div>
              <div className="example-box">
                <strong lang="en">{currentItem.exampleEn}</strong>
                <p>{currentItem.exampleUz}</p>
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
                  Sekin
                </button>
              </div>
              <div className="choice-grid">
                {(inReview ? currentItem.options.slice().reverse() : currentItem.options).map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busy || Boolean(checkResult)}
                    aria-pressed={selectedChoice === opt.id}
                    className={`choice-tile ${selectedChoice === opt.id ? "choice-tile-selected" : ""}`}
                    onClick={() => {
                      setSelectedChoice(opt.id);
                      speakEnglish(opt.speakText);
                    }}
                  >
                    <span className="tile-key num">{idx + 1}</span>
                    <span className="visual-lg"><WordVisual visual={opt.visual} /></span>
                    <span>{opt.label}</span>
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
                  onClick={() => playPrompt(currentItem.speakText)}
                >
                  <IconSpeaker />
                  <span>{t("Tinglash")}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-surface"
                  onClick={() => playPrompt(currentItem.speakText, true)}
                >
                  {t("Sekinroq")}
                </button>
              </div>
              {audioFallback && (
                <p className="prompt-transcript" role="status">
                  <strong lang="en">{audioFallback}</strong>
                </p>
              )}
              <div className={`choice-grid${isGarden ? " garden-choices" : ""}`}>
                {(inReview ? currentItem.options.slice().reverse() : currentItem.options).map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busy || Boolean(checkResult)}
                    aria-pressed={selectedChoice === opt.id}
                    className={`choice-tile ${selectedChoice === opt.id ? "choice-tile-selected" : ""}`}
                    onClick={() => setSelectedChoice(opt.id)}
                  >
                    {!isGarden && <span className="tile-key num">{idx + 1}</span>}
                    <span className="visual-lg" aria-hidden="true"><WordVisual visual={opt.visual} /></span>
                    {isGarden ? <span>{t(opt.label)}</span> : <span lang="en">{opt.label}</span>}
                  </button>
                ))}
              </div>
            </>
          )}

          {currentItem.type === "word_build" && (
            <>
              <div className="card">
                <div className="row">
                  <span className="visual-lg"><WordVisual visual={currentItem.visual} /></span>
                  <h2>{currentItem.hintUz}</h2>
                </div>
              </div>
              <div className="word-tray">
                {builtLetters.map((letterIdx, pos) => (
                  <button
                    key={`slot-${pos}`}
                    type="button"
                    disabled={busy || Boolean(checkResult)}
                    className="letter-tile"
                    onClick={() =>
                      setBuiltLetters((prev) => prev.filter((_, i) => i !== pos))
                    }
                  >
                    {currentItem.letters[letterIdx]}
                  </button>
                ))}
              </div>
              <div className="letter-bank">
                {currentItem.letters.map((ch, idx) => {
                  const used = builtLetters.includes(idx);
                  return (
                    <button
                      key={`bank-${idx}`}
                      type="button"
                      disabled={used || Boolean(checkResult)}
                      className="letter-tile letter-tile-bank"
                      onClick={() => setBuiltLetters((prev) => [...prev, idx])}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </>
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
                      className={`choice-tile match-tile ${done ? "choice-tile-done" : selected ? "choice-tile-selected" : ""}`}
                      onClick={() => handlePairPick(currentItem, "en", pair.id)}
                    >
                      <span className="visual-lg"><WordVisual visual={pair.visual} /></span>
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
                        onClick={() =>
                          handlePairPick(currentItem, "uz", pair.id)
                        }
                      >
                        <span>{pair.uz}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
          {canHelp && (
            <div className="helper-row">
              <button
                type="button"
                className="btn btn-surface"
                disabled={busy}
                onClick={handleHint}
              >
                <IconHint size={20} />
                {t("Eslatma")}
              </button>
              <button
                type="button"
                className="btn btn-surface"
                disabled={busy}
                onClick={handleDontKnow}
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
            {!checkResult && currentItem.type !== "match_pair" && (
              <button
                type="button"
                disabled={!canCheck || busy}
                className="btn btn-green"
                onClick={checkCurrentAnswer}
              >
                {t(
                  currentItem.type === "learn_card"
                    ? "Tushundim"
                    : "Tekshirish",
                )}
              </button>
            )}
            {checkResult && (
              <button
                type="button"
                disabled={busy}
                className="btn"
                onClick={goNext}
              >
                {t("Davom etish")}
              </button>
            )}
          </div>
        </footer>
      </main>
    );
  }

  return (
    <div className="shell">
      <nav className="rail" aria-label="Asosiy navigatsiya">
        <button
          type="button"
          className="brand"
          onClick={() => {
            setMode("shell");
            setTab("learn");
          }}
        >
          <img
            src="/art/tilchi-mascot.jpg"
            alt=""
            className="brand-mark"
          />
          <span>Tilchi Kids</span>
        </button>
        <button
          type="button"
          aria-current={tab === "learn" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "learn" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => {
            setMode("shell");
            setTab("learn");
          }}
        >
          <IconPath />
          <span>{t("Oʻrganish")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "quests" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "quests" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => {
            setMode("shell");
            setTab("quests");
          }}
        >
          <IconQuest />
          <span>{t("Vazifalar")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "vocab" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "vocab" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => {
            setMode("shell");
            setTab("vocab");
          }}
        >
          <IconBook />
          <span>{t("Lugʻat")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "parent" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "parent" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => {
            setParentNotice(null);
            setCopiedReport(false);
            setMode("shell");
            setTab("parent");
          }}
        >
          <IconFamily />
          <span>{t("Ota-ona")}</span>
        </button>
      </nav>

      <main className="stage">
        <header className="game-header">
          <strong>Tilchi Kids</strong>
          {scriptPicker}
        </header>
        {profile && tab !== "learn" && (
          <div className="card mobile-hud">
            <div className="row-between mobile-hud-row num">
              <strong className="mobile-name">{profile.childName}</strong>
              <div className="row">
                <strong>{profile.xp} XP</strong>
                <strong>{profile.streakDays} kun</strong>
                <strong>
                  {profile.plan === "premium"
                    ? "Premium"
                    : `${data.remainingFreeLessons}/${freeLimit}`}
                </strong>
              </div>
            </div>
          </div>
        )}

        {(errorMsg || pathQuery.isError) && (
          <div className="card">
            <p role="alert">{t(errorMsg || "Server bilan bogʻlanib boʻlmadi.")}</p>
            <div className="row">
              <button
                type="button"
                className="btn btn-blue"
                onClick={() => {
                  setErrorMsg(null);
                  pathQuery.refetch();
                  vocabQuery.refetch();
                }}
              >
                Qayta yuklash
              </button>
            </div>
          </div>
        )}

        {pathQuery.isLoading && <p>Yuklanmoqda...</p>}

        {mode === "done" && doneStats && (() => {
          const card = claimedCard && vocab.find((word) => word.id === claimedCard.id);
          const hasReward = Boolean(doneStats.card);
          return (
            <section className="card confetti-stage">
              <img
                ref={trophyRef}
                src="/art/trophy-win.jpg"
                alt=""
                className="trophy-img"
                width="144"
                height="144"
              />
              <h1>{t("Sarguzasht yakunlandi!")}</h1>
              <p className="num">{t(`+${doneStats.xpEarned} XP · Mustaqil javoblar: ${doneStats.accuracy}%`)}</p>

              {card && (
                <div className="chest-box" role="status">
                  <span className="visual-lg" aria-hidden="true"><WordVisual visual={card.visual} /></span>
                  <h2 lang="en">{card.en}</h2>
                  <p>{t(claimedCard?.isNew ? "Yangi kartochka albomingga qoʻshildi!" : "Bu kartochka albomingda bor.")}</p>
                </div>
              )}
              <button
                type="button"
                className="btn btn-green btn-full"
                onClick={hasReward && !claimedCard ? handleOpenChest : () => { setMode("shell"); setTab("learn"); }}
              >
                {t(hasReward && !claimedCard ? "Sandiqni ochish" : "Davom etish")}
              </button>
            </section>
          );
        })()}

        {mode === "paywall" && (
          <section className="card">
            <div className="mascot-card">
              <img
                src="/art/tilchi-mascot.jpg"
                alt="Tilchi Kids maskoti"
                className="mascot-img"
              />
              <h1>{t(`Bugungi ${freeLimit} ta bepul dars tugadi`)}</h1>
            </div>
            <p>{t("Ertaga yangi darslarni boshlashing mumkin.")}</p>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => setMode("shell")}
              >
                {t("Orqaga")}
              </button>
            </div>
          </section>
        )}

        {mode === "shell" && tab === "learn" && data && (() => {
          const allLessons = data.topics.flatMap((t) => t.lessons);
          const nextLesson =
            allLessons.find((l) => !l.completed) ?? allLessons[0];
          const featuredTopic = data.topics.find((topic) => topic.lessons.some((entry) => entry.id === nextLesson?.id));

          return (
            <>
              {profile && nextLesson && (
                <section className="hero-companion">
                  <img
                    src={featuredTopic?.id === "topic-colors" ? "/art/orchard.webp" : featuredTopic?.artUrl}
                    alt=""
                    width="960"
                    height="640"
                    className="hero-art"
                  />
                  <div className="hero-speech">
                    <h1>{t(nextLesson.titleUz)}</h1>
                    <p>{t(featuredTopic?.descriptionUz ?? "Eshit, top va ovoz chiqarib ayt.")}</p>
                    <div className="row">
                      <button
                        type="button"
                        disabled={busy}
                        className="btn btn-green"
                        onClick={() => startLessonMut.mutate(nextLesson.id)}
                      >
                        {t(nextLesson.completed ? "Qayta mashq qilish" : "Oʻynash")}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              <div className="world-library">
              {data.topics.map((topic) => {
                const doneInUnit = topic.lessons.filter(
                  (l) => l.completed,
                ).length;
                const unitPct = Math.round(
                  (doneInUnit / Math.max(1, topic.lessons.length)) * 100,
                );
                return (
                  <section key={topic.id} className="unit">
                    <div
                      className="unit-banner"
                    >
                      <div className="unit-banner-text">
                        <h2>{t(topic.titleUz)}</h2>
                        <span className="unit-kicker" lang="en">{topic.titleEn}</span>
                        <div className="unit-progress">
                          <div className="unit-track">
                            <div
                              className="unit-fill"
                              style={{ width: `${unitPct}%` }}
                            />
                          </div>
                          <span className="unit-kicker num">
                            {doneInUnit}/{topic.lessons.length}
                          </span>
                        </div>
                      </div>
                      <img
                        src={topic.artUrl}
                        alt=""
                        loading="lazy"
                        width="96"
                        height="96"
                        className="unit-art"
                      />
                    </div>
                    <div className="path-column">
                      {topic.lessons.map((lesson) => (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={busy}
                          aria-current={lesson.id === nextLesson?.id && !lesson.completed ? "step" : undefined}
                          className="node-btn"
                          onClick={() => startLessonMut.mutate(lesson.id)}
                        >
                          <span className="node-marker" aria-hidden="true">
                            {lesson.completed ? <IconCheck size={20} /> : lesson.order}
                          </span>
                          <span>{t(lesson.titleUz)}</span>
                          <IconNext size={20} />
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
              </div>
            </>
          );
        })()}

        {mode === "shell" && tab === "quests" && data && (
          <>
            <section className="card">
              <h1>{t("Takrorlash")}</h1>
              <p>{t("Ranglarni yana bir bor eshitib, topib koʻr.")}</p>
              <div className="row">
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-blue"
                  onClick={() =>
                    startLessonMut.mutate(
                      data.topics[0]?.lessons[0]?.id ?? "colors-1",
                    )
                  }
                >
                  {t("Mashq qilish")}
                </button>
              </div>
            </section>

            <section className="card">
              <h1>{t("Kunlik vazifalar")}</h1>
              {data.quests.map((q) => (
                <div key={q.id} className="quest-row">
                  <div className="row-between">
                    <p>{t(q.titleUz)}</p>
                    <strong className="num">
                      {q.current}/{q.target}
                    </strong>
                  </div>
                  <div className="track">
                    <div
                      className="fill"
                      style={{
                        width: `${Math.round((q.current / q.target) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>

            <section className="card">
              <div className="row-between">
                <h2>{t("Mening kartochkalar albomim")}</h2>
                <strong className="num">
                  {albumIds.length}/{vocab.length}
                </strong>
              </div>
              <p>
                {t(
                  "Har bir dars oxirida sandiq ochib yangi inglizcha kartochkalar yigʻ!",
                )}
              </p>
              <div className="album-grid">
                {vocab.map((w) => {
                  const unlocked = albumIds.includes(w.id) || w.learned;
                  return (
                    <button
                      key={`alb-${w.id}`}
                      type="button"
                      disabled={!unlocked}
                      className={`album-card ${unlocked ? "album-card-unlocked" : "album-card-locked"}`}
                      onClick={() => unlocked && speakEnglish(w.en, false)}
                    >
                      <span className="visual-lg">
                        {unlocked ? <WordVisual visual={w.visual} /> : <IconLock size={32} />}
                      </span>
                      <span lang="en">{unlocked ? w.en : "???"}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card">
              <h2>{t("Yutuqlar")}</h2>
              <div className="choice-grid">
                {data.achievements.map((a) => (
                  <div
                    key={a.id}
                    className={`choice-tile ${a.unlocked ? "choice-tile-done" : ""}`}
                  >
                    <span>{t(a.titleUz)}</span>
                    <span>{t(a.unlocked ? "Ochildi" : "Yopiq")}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {mode === "shell" && tab === "vocab" && (() => {
          const filtered = vocab.filter((w) =>
            vocabFilter === "learned"
              ? w.learned
              : vocabFilter === "new"
                ? !w.learned
                : true,
          );
          const spotlight = vocab.find((w) => w.id === activeWordId) ?? null;

          return (
            <section className="card">
              <h1>Mening lugʻatim</h1>
              <p>
                Soʻzni bosing va inglizcha talaffuzini hamda misol gapni
                eshiting.
              </p>
              <div className="row">
                <button
                  type="button"
                  className={`btn ${vocabFilter === "all" ? "btn-blue" : ""}`}
                  onClick={() => setVocabFilter("all")}
                >
                  Hammasi ({vocab.length})
                </button>
                <button
                  type="button"
                  className={`btn ${vocabFilter === "learned" ? "btn-green" : ""}`}
                  onClick={() => setVocabFilter("learned")}
                >
                  Oʻrganganlarim ({vocab.filter((w) => w.learned).length})
                </button>
                <button
                  type="button"
                  className={`btn ${vocabFilter === "new" ? "btn-blue" : ""}`}
                  onClick={() => setVocabFilter("new")}
                >
                  Yangi ({vocab.filter((w) => !w.learned).length})
                </button>
              </div>

              {spotlight && (
                <div className="example-box">
                  <div className="row-between">
                    <strong lang="en">
                      <WordVisual visual={spotlight.visual} /> {spotlight.en} [{spotlight.phoneticUz}]
                    </strong>
                    <button
                      type="button"
                      className="btn btn-blue"
                      onClick={() => speakEnglish(spotlight.exampleEn, true)}
                    >
                      <IconSpeaker />
                      <span>Gapni eshitish</span>
                    </button>
                  </div>
                  <strong lang="en">{spotlight.exampleEn}</strong>
                  <p>{spotlight.exampleUz}</p>
                </div>
              )}

              <div className="vocab-grid">
                {filtered.map((w) => {
                  const isActive = activeWordId === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      className={`vocab-tile ${isActive ? "vocab-tile-active" : w.learned ? "vocab-tile-learned" : ""}`}
                      onClick={() => {
                        setActiveWordId(w.id);
                        speakEnglish(w.en, false);
                      }}
                    >
                      <span className="visual-lg"><WordVisual visual={w.visual} /></span>
                      <span lang="en">{w.en}</span>
                      <span className="vocab-uz">[{w.phoneticUz}]</span>
                      <span className="vocab-uz">{w.uz}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {mode === "shell" && tab === "parent" && profile && (
          <section className="card">
            {!data?.signedIn ? (
              <>
                <h1>{t("Ota-ona uchun kirish")}</h1>
                <p>{t("Bolaning natijalarini saqlash va sozlamalarni boshqarish uchun kiring.")}</p>
                {loginResult === "#parent-login-error" && <p role="alert">{t("Google orqali kirib boʻlmadi. Qayta urinib koʻring.")}</p>}
                {data?.googleEnabled ? (
                  <a className="btn btn-blue" href={kidsApi.googleLogin}>{t("Google orqali kirish")}</a>
                ) : (
                  <p role="status">{t("Google orqali kirish hozircha sozlanmagan.")}</p>
                )}
              </>
            ) : (
              <>
                <h1>Ota-ona paneli</h1>
                <div className="stat-grid num">
                  <div className="stat-cell">
                    <span className="stat-value">{profile.xp}</span>
                    <span className="stat-key">Jami XP</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-value">
                      {profile.completedLessonIds.length}
                    </span>
                    <span className="stat-key">Darslar</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-value">{profile.streakDays}</span>
                    <span className="stat-key">Kun</span>
                  </div>
                </div>
                <form
                  onSubmit={handleSaveSettings}
                  style={{ display: "grid", gap: 14 }}
                >
                  <label className="parent-field">
                    {t("Bolaning ismi")}
                    <input
                      className="input"
                      value={childInput}
                      maxLength={40}
                      required
                      onChange={(e) => setChildInput(e.target.value)}
                    />
                  </label>
                  <label className="parent-field">
                    {t("Kunlik mashq maqsadi")}
                    <select
                      className="input"
                      value={goalInput}
                      onChange={(e) => setGoalInput(Number(e.target.value))}
                    >
                      <option value={10}>{t("10 daqiqa")}</option>
                      <option value={15}>{t("15 daqiqa")}</option>
                      <option value={20}>{t("20 daqiqa")}</option>
                    </select>
                  </label>
                  <button type="submit" disabled={busy} className="btn btn-blue">
                    {t("Saqlash")}
                  </button>
                </form>
                {parentNotice && <p>{t(parentNotice)}</p>}

                {(() => {
                  const learnedWords = vocab.filter((word) => word.learned);
                  const practice = profile.lastPractice;
                  const reviewLines = (practice?.reviewWordIds ?? []).flatMap((id) => {
                    const word = vocab.find((entry) => entry.id === id);
                    return word ? [word] : [];
                  });
                  const reportText = practice ? [
                    `Tilchi Kids · ${profile.childName}`,
                    `Oxirgi oʻyin: ${practice.lessonTitleUz}`,
                    `Mustaqil: ${practice.independent}. Yordam bilan: ${practice.assisted}. Topilmagan: ${practice.missed}.`,
                    `Qayta mashqda yordamsiz: ${practice.recalled}.`,
                    ...reviewLines.map((word) => `Takrorlash: ${word.en}. Birga ayting: ${word.exampleEn}`),
                  ].join("\n") : "";

                  const rank =
                    profile.completedLessonIds.length >= 6
                      ? "Oltin daraja"
                      : profile.completedLessonIds.length >= 2
                        ? "Kumush daraja"
                        : "Bronza daraja";

                  return (
                    <>
                      <div className="tg-report">
                        <h2>{t("Oxirgi oʻyin natijasi")}</h2>
                        {practice ? (
                          <>
                            <strong>{t(practice.lessonTitleUz)}</strong>
                            <dl className="practice-results num">
                              <div><dt>{t("Mustaqil")}</dt><dd>{practice.independent}</dd></div>
                              <div><dt>{t("Yordam bilan")}</dt><dd>{practice.assisted}</dd></div>
                              <div><dt>{t("Topilmagan")}</dt><dd>{practice.missed}</dd></div>
                            </dl>
                            <p>{t(`Qayta mashqda yordamsiz: ${practice.recalled}.`)}</p>
                            {reviewLines.length > 0 && (
                              <>
                                <h3>{t("Keyingi mashq")}</h3>
                                <ul className="practice-review">
                                  {reviewLines.map((word) => (
                                    <li key={word.id}>
                                      <button type="button" className="btn btn-surface" onClick={() => speakEnglish(word.exampleEn)}>
                                        <IconSpeaker />
                                        <span lang="en">{word.exampleEn}</span>
                                      </button>
                                      <span>{t(word.exampleUz)}</span>
                                    </li>
                                  ))}
                                </ul>
                                <p>{t("Gapni birga ayting, keyin boladan soʻzni boshqa rasmda topishini soʻrang.")}</p>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-blue"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(reportText);
                                  setCopiedReport(true);
                                } catch {
                                  setParentNotice("Hisobotdan nusxa olib boʻlmadi.");
                                }
                              }}
                            >
                              {t(copiedReport ? "Nusxalandi!" : "Telegram uchun nusxalash")}
                            </button>
                          </>
                        ) : <p>{t("Birinchi oʻyin tugagach, javoblar shu yerda koʻrinadi.")}</p>}
                      </div>

                      <div className="cert-card">
                        <IconCertificate size={36} />
                        <h2>{t("Tilchi Kids Sertifikati")}</h2>
                        <h1>{profile.childName}</h1>
                        <p>
                          {t(
                            `${rank} · ${learnedWords.length} ta inglizcha soʻz · ${profile.xp} XP`,
                          )}
                        </p>
                        <button
                          type="button"
                          className="btn btn-green"
                          onClick={() => window.print()}
                        >
                          {t("Sertifikatni chop etish")}
                        </button>
                      </div>
                    </>
                  );
                })()}

                <button type="button" disabled={busy} className="btn btn-surface" onClick={() => logoutMut.mutate()}>
                  {t("Akkauntdan chiqish")}
                </button>
              </>
            )}
          </section>
        )}
      </main>

      <aside className="aside">
        {profile && (
          <>
            <section className="card">
              <div className="mascot-card">
                <img
                  src="/art/tilchi-mascot.jpg"
                  alt="Tilchi Kids maskoti"
                  className="mascot-img"
                />
                <div style={{ flex: 1, display: "grid", gap: 8 }}>
                  <h2>{profile.childName}</h2>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setMuted((m) => !m)}
                  >
                    {muted ? "Ovoz oʻchiq" : "Ovoz yoqiq"}
                  </button>
                </div>
              </div>
              <div className="stat-grid num">
                <div className="stat-cell">
                  <span className="stat-value">{profile.xp}</span>
                  <span className="stat-key">XP</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-value">
                    {profile.streakDays}
                  </span>
                  <span className="stat-key">Kun</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-value">
                    {profile.plan === "premium"
                      ? "∞"
                      : data.remainingFreeLessons}
                  </span>
                  <span className="stat-key">Bepul</span>
                </div>
              </div>
            </section>

            {data && (
              <section className="card">
                <h2>Bugungi vazifalar</h2>
                {data.quests.map((q) => (
                  <div key={q.id} className="quest-row">
                    <div className="row-between">
                      <span className="stat-key">{q.titleUz}</span>
                      <span className="stat-key num">
                        {q.current}/{q.target}
                      </span>
                    </div>
                    <div className="track">
                      <div
                        className="fill fill-blue"
                        style={{
                          width: `${Math.round((q.current / q.target) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </section>
            )}

          </>
        )}
      </aside>
    </div>
  );
}
