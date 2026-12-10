import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  kidsApi,
  type GameItem,
  type LessonDetail,
  type PracticePhase,
  type ReviewRating,
  type TrainingCard,
} from "./api";
import { WordVisual } from "./components/WordVisual";
import { LessonRoom } from "./features/lesson/LessonRoom";
import { OnboardingView } from "./features/onboarding/OnboardingView";
import { ParentView } from "./features/parent/ParentView";
import { LearnPathView } from "./features/path/LearnPathView";
import { QuestsView } from "./features/quests/QuestsView";
import { TrainingDeck } from "./features/training/TrainingDeck";
import { VocabView } from "./features/vocab/VocabView";
import {
  IconBook,
  IconFamily,
  IconPath,
  IconQuest,
  IconSpeaker,
  IconSpeakerOff,
} from "./icons";
import { toUzScript, type UzScript } from "./script";
import { playTone, speakEnglish, stopSpeech } from "./sound";

type Tab = "learn" | "quests" | "vocab" | "parent";
type Mode = "onboard" | "shell" | "lesson" | "training" | "done" | "paywall";

const WELCOME_KEY = "tilchi_kids_age_group";
const SCRIPT_KEY = "tilchi_kids_script";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [loginResult] = useState(() => window.location.hash);
  const returnedToParent =
    loginResult === "#parent" || loginResult === "#parent-login-error";
  const [tab, setTab] = useState<Tab>(() =>
    returnedToParent ? "parent" : "learn",
  );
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
  const t = useCallback((text: string) => toUzScript(text, uzScript), [uzScript]);

  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [claimedCard, setClaimedCard] = useState<{ id: string; isNew: boolean } | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [modelAnswer, setModelAnswer] = useState<{ label: string; visual?: string } | null>(null);
  const [openedCheckpoints, setOpenedCheckpoints] = useState<string[]>([]);
  const [copiedReport, setCopiedReport] = useState(false);

  // Lesson & training state
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [trainingCards, setTrainingCards] = useState<TrainingCard[]>([]);
  const [attemptId, setAttemptId] = useState<string>("");
  const [step, setStep] = useState(0);
  const [combo, setCombo] = useState(0);
  const [reviewQueue, setReviewQueue] = useState<GameItem[]>([]);
  const [inReview, setInReview] = useState(false);
  const [audioFallback, setAudioFallback] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [builtLetters, setBuiltLetters] = useState<number[]>([]);
  const [sentenceIndices, setSentenceIndices] = useState<number[]>([]);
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

  // Parent state
  const [childInput, setChildInput] = useState("");
  const [goalInput, setGoalInput] = useState(15);
  const [parentNotice, setParentNotice] = useState<string | null>(null);

  // Refs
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

  const trainingDueQuery = useQuery({
    queryKey: ["kids", "training-due"],
    queryFn: () => kidsApi.getTrainingCards(undefined, 12),
  });

  const data = pathQuery.data;
  const vocab = vocabQuery.data?.words ?? [];
  const profile = data?.profile;
  const freeLimit = data?.freeDailyLimit ?? 3;
  const dueCount = trainingDueQuery.data?.dueCount ?? 0;

  useEffect(() => {
    if (profile) {
      setChildInput(profile.childName);
      setGoalInput(profile.dailyGoalMin);
    }
  }, [profile]);

  useEffect(() => () => stopSpeech(), []);

  function rememberWelcome() {
    try {
      window.localStorage.setItem(WELCOME_KEY, "seen");
    } catch {
      // Ignore storage errors
    }
  }

  function resetItemState() {
    setSelectedChoice(null);
    setBuiltLetters([]);
    setSentenceIndices([]);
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

  function enterLoadedLesson(loaded: LessonDetail) {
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
  }

  const startLessonMut = useMutation({
    mutationFn: (lessonId: string) => kidsApi.getLesson(lessonId),
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else setErrorMsg("Darsni ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const startBossMut = useMutation({
    mutationFn: (topicId: string) => kidsApi.getBossLesson(topicId),
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else setErrorMsg("Boss sinovini ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const startTrainingMut = useMutation({
    mutationFn: (topicId?: string) => kidsApi.getTrainingCards(topicId, 12),
    onSuccess: ({ cards }) => {
      setTrainingCards(cards);
      setErrorMsg(null);
      setMode("training");
    },
    onError: () => setErrorMsg("Fleshkartalarni yuklab boʻlmadi."),
  });

  const submitTrainingMut = useMutation({
    mutationFn: (reviews: Array<{ wordId: string; rating: ReviewRating }>) =>
      kidsApi.submitTrainingReview(reviews),
    onSuccess: async (res) => {
      playTone("win", muted);
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setDoneStats({ xpEarned: res.xpEarned, accuracy: 100 });
      setClaimedCard(null);
      setMode("done");
    },
    onError: () => setErrorMsg("Natijani saqlab boʻlmadi."),
  });

  const singleSpeechReviewMut = useMutation({
    mutationFn: (vars: { wordId: string; rating: ReviewRating }) =>
      kidsApi.submitTrainingReview([vars]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kids"] });
    },
  });

  const checkItemMut = useMutation({
    mutationFn: (vars: {
      lessonId: string;
      itemId: string;
      answer: string;
      phase: PracticePhase;
    }) =>
      kidsApi.checkItem(
        vars.lessonId,
        vars.itemId,
        vars.answer,
        attemptId,
        vars.phase,
      ),
    onSuccess: (res, vars) => {
      const item = lesson?.items.find((entry) => entry.id === vars.itemId);
      if (!item) return;
      setErrorMsg(null);
      if (item.type === "learn_card") {
        setCheckResult({ correct: true, feedbackUz: "Endi birga topamiz!" });
        return;
      }
      const independentlyCorrect =
        res.correct && vars.phase === "first" && res.firstStatus === "independent";
      if (!inReview && !independentlyCorrect) {
        setReviewQueue((prev) =>
          prev.some((entry) => entry.id === item.id) ? prev : [...prev, item],
        );
      }
      if (res.correct) {
        setCombo((count) => (independentlyCorrect ? count + 1 : 0));
        setOpenedCheckpoints((prev) =>
          prev.includes(item.id) ? prev : [...prev, item.id],
        );
        setModelAnswer(null);
        setHintText(null);
        playTone("ok", muted);
        setCheckResult({ correct: true, feedbackUz: res.feedbackUz });
        return;
      }
      setCombo(0);
      if (vars.phase !== "reveal") playTone("bad", muted);
      if (item.type === "match_pair" || item.type === "memory_match") {
        setCheckResult({ correct: false, feedbackUz: res.feedbackUz });
        return;
      }
      const options =
        item.type === "listen_pick" && inReview
          ? item.review?.options ?? item.options
          : "options" in item
            ? item.options
            : [];
      const model = options.find((option) => option.id === res.correctOptionId);
      setModelAnswer(
        model
          ? { label: model.label, visual: model.visual }
          : { label: res.correctAnswer },
      );
      speakEnglish(model?.speakText ?? res.correctAnswer, true);
      setHintText(null);
      setSelectedChoice(null);
      setBuiltLetters([]);
      setSentenceIndices([]);
    },
    onError: () => setErrorMsg("Javobni tekshirib boʻlmadi. Qayta urinib koʻr."),
  });

  const completeLessonMut = useMutation({
    mutationFn: ({ id, attemptId }: { id: string; attemptId: string }) =>
      kidsApi.completeLesson(id, attemptId),
    onSuccess: async (res) => {
      playTone("win", muted);
      setDoneStats({
        xpEarned: res.xpEarned,
        accuracy: res.accuracy,
        card: res.card,
      });
      setClaimedCard(null);
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setMode("done");
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else {
        setErrorMsg(
          err.status === 409
            ? "Bu oʻyin sessiyasi tugadi. Chiqib, oʻyinni qayta boshlang."
            : "Natijani saqlab boʻlmadi. Qayta urinib koʻring.",
        );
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

  const deleteMut = useMutation({
    mutationFn: kidsApi.deleteAccount,
    onSuccess: () => window.location.assign("/"),
    onError: () => setParentNotice("Maʼlumotlarni oʻchirib boʻlmadi. Qayta urinib koʻring."),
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
    startBossMut.isPending ||
    startTrainingMut.isPending ||
    submitTrainingMut.isPending ||
    checkItemMut.isPending ||
    completeLessonMut.isPending ||
    logoutMut.isPending ||
    deleteMut.isPending ||
    settingsMut.isPending;

  const activeItems = inReview ? reviewQueue : (lesson?.items ?? []);
  const activeItem = activeItems[step];
  const currentItem = useMemo(() => {
    if (inReview && activeItem?.type === "listen_pick" && activeItem.review) {
      return { ...activeItem, ...activeItem.review };
    }
    return activeItem;
  }, [activeItem, inReview]);

  function switchScript(next: UzScript) {
    setUzScript(next);
    try {
      window.localStorage.setItem(SCRIPT_KEY, next);
    } catch {
      // Ignore storage errors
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
    if (
      currentItem.type === "picture_pick" ||
      currentItem.type === "listen_pick"
    ) {
      const text =
        currentItem.type === "picture_pick"
          ? currentItem.targetEn
          : currentItem.speakText;
      playPrompt(text, true);
      setHintText(
        currentItem.type === "listen_pick" && currentItem.hintUz
          ? currentItem.hintUz
          : `Inglizcha soʻzning birinchi harfi: ${text[0]?.toUpperCase()}`,
      );
    } else if (currentItem.type === "word_build") {
      setHintText(`Harflar soni: ${currentItem.letters.length}`);
    } else if (currentItem.type === "sentence_build") {
      setHintText(`Soʻzlar soni: ${currentItem.words.length}`);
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
    if (word) speakEnglish(word.en, false, undefined, word.audioEnUrl);
  }

  useEffect(() => {
    if (mode !== "lesson" || !currentItem || muted) return;
    if (currentItem.type === "learn_card") {
      speakEnglish(currentItem.wordEn, false);
    } else if (currentItem.type === "listen_pick") {
      playPrompt(currentItem.speakText);
    }
    return () => {
      promptRequest.current++;
    };
  }, [mode, currentItem, muted]);

  useLayoutEffect(() => {
    if (mode !== "lesson") return;
    window.scrollTo(0, 0);
    questionRef.current?.focus({ preventScroll: true });
  }, [mode, currentItem, step, inReview]);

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
    } else if (currentItem.type === "sentence_build") {
      if (sentenceIndices.length !== currentItem.words.length) return;
      answer = sentenceIndices.map((idx) => currentItem.words[idx]).join(" ");
    } else {
      return;
    }

    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: currentItem.id,
      answer,
      phase: inReview
        ? modelAnswer || hintText
          ? "review_helped"
          : "review"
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
    sentenceIndices,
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
    if (!inReview && reviewQueue.length > 0) {
      setInReview(true);
      setStep(0);
      resetItemState();
      return;
    }
    completeLessonMut.mutate({ id: lesson.id, attemptId });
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

  useEffect(() => {
    if (mode !== "lesson" || !currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element &&
          e.target.closest("button, input, select, textarea, a"))
      )
        return;
      if (e.key === "Enter") {
        if (checkResult) goNext();
        else checkCurrentAnswer();
        return;
      }
      if (
        !checkResult &&
        !busy &&
        (currentItem?.type === "picture_pick" ||
          currentItem?.type === "listen_pick")
      ) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentItem.options.length) {
          const opt =
            currentItem.options[
              inReview ? currentItem.options.length - 1 - idx : idx
            ];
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
            phase: inReview
              ? pairMistake
                ? "review_helped"
                : "review"
              : pairMistake
                ? "helped"
                : "first",
          },
          {
            onError: () => setMatchedIds(matchedIds),
          },
        );
      }
    } else {
      setPairMistake(true);
      playTone("bad", muted);
      setSelectedEn(null);
    }
  }

  function handleMemorySolved(
    item: Extract<GameItem, { type: "memory_match" }>,
    hadMistake: boolean,
  ) {
    if (!lesson || busy || checkResult) return;
    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: item.id,
      answer: "completed",
      phase: inReview
        ? hadMistake
          ? "review_helped"
          : "review"
        : hadMistake
          ? "helped"
          : "first",
    });
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = childInput.trim();
    if (!trimmed || busy) return;
    setParentNotice(null);
    settingsMut.mutate({ childName: trimmed, dailyGoalMin: goalInput });
  }

  const scriptPicker = (
    <div className="script-switch" role="group" aria-label={t("Yozuv turi")}>
      <button
        type="button"
        className="script-btn"
        aria-pressed={uzScript === "lat"}
        onClick={() => switchScript("lat")}
      >
        Lot
      </button>
      <button
        type="button"
        className="script-btn"
        aria-pressed={uzScript === "cyr"}
        onClick={() => switchScript("cyr")}
      >
        Кир
      </button>
    </div>
  );

  if (mode === "onboard") {
    return (
      <OnboardingView
        t={t}
        scriptPicker={scriptPicker}
        busy={busy}
        errorMsg={errorMsg}
        onStartFirstLesson={() =>
          startLessonMut.mutate(data?.topics[0]?.lessons[0]?.id ?? "colors-1")
        }
        onOpenLibrary={() => {
          rememberWelcome();
          setMode("shell");
        }}
      />
    );
  }

  if (mode === "training") {
    return (
      <TrainingDeck
        t={t}
        cards={trainingCards}
        muted={muted}
        busy={submitTrainingMut.isPending}
        onToggleMute={() => setMuted((m) => !m)}
        onFinish={(reviews) => submitTrainingMut.mutate(reviews)}
        onExit={() => setMode("shell")}
      />
    );
  }

  if (mode === "lesson" && lesson && currentItem) {
    return (
      <LessonRoom
        t={t}
        lesson={lesson}
        currentItem={currentItem}
        step={step}
        totalSteps={activeItems.length || 1}
        inReview={inReview}
        combo={combo}
        openedCheckpoints={openedCheckpoints}
        busy={busy}
        muted={muted}
        errorMsg={errorMsg}
        audioFallback={audioFallback}
        hintText={hintText}
        modelAnswer={modelAnswer}
        checkResult={checkResult}
        selectedChoice={selectedChoice}
        builtLetters={builtLetters}
        sentenceIndices={sentenceIndices}
        selectedEn={selectedEn}
        matchedIds={matchedIds}
        lessonBodyRef={lessonBodyRef}
        questionRef={questionRef}
        onExit={() => {
          promptRequest.current++;
          stopSpeech();
          setMode("shell");
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onPlayPrompt={playPrompt}
        onSelectChoice={setSelectedChoice}
        onAddLetter={(idx) => setBuiltLetters((prev) => [...prev, idx])}
        onRemoveLetterAt={(pos) =>
          setBuiltLetters((prev) => prev.filter((_, i) => i !== pos))
        }
        onAddSentenceWord={(idx) =>
          setSentenceIndices((prev) => [...prev, idx])
        }
        onRemoveSentenceWordAt={(pos) =>
          setSentenceIndices((prev) => prev.filter((_, i) => i !== pos))
        }
        onClearSentenceWords={() => setSentenceIndices([])}
        onPairPick={handlePairPick}
        onMemorySolved={handleMemorySolved}
        onHint={handleHint}
        onDontKnow={handleDontKnow}
        onCheck={checkCurrentAnswer}
        onNext={goNext}
      />
    );
  }

  return (
    <div className="shell">
      <nav className="rail" aria-label={t("Asosiy navigatsiya")}>
        <button
          type="button"
          className="brand"
          onClick={() => {
            setMode("shell");
            setTab("learn");
          }}
        >
          <img src="/art/tilchi-mascot.jpg" alt="" className="brand-mark" />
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
          <div className="header-actions">
            <button
              type="button"
              aria-label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
              aria-pressed={muted}
              className="btn btn-surface icon-btn"
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
            </button>
            {scriptPicker}
          </div>
        </header>

        {profile && tab !== "learn" && (
          <div className="card mobile-hud">
            <div className="row-between mobile-hud-row num">
              <strong className="mobile-name">{profile.childName}</strong>
              <div className="row">
                <strong>{profile.xp} XP</strong>
                <strong>
                  {profile.streakDays} {t("kun")}
                </strong>
                <strong>
                  {profile.plan === "premium"
                    ? "Premium"
                    : `${data?.remainingFreeLessons}/${freeLimit}`}
                </strong>
              </div>
            </div>
          </div>
        )}

        {(errorMsg || pathQuery.isError) && (
          <div className="card">
            <p role="alert">
              {t(errorMsg || "Server bilan bogʻlanib boʻlmadi.")}
            </p>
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
                {t("Qayta yuklash")}
              </button>
            </div>
          </div>
        )}

        {pathQuery.isLoading && <p>{t("Yuklanmoqda...")}</p>}

        {mode === "done" &&
          doneStats &&
          (() => {
            const card =
              claimedCard && vocab.find((word) => word.id === claimedCard.id);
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
                <p className="num">
                  +{doneStats.xpEarned} XP ·{" "}
                  {t(`Mustaqil javoblar: ${doneStats.accuracy}%`)}
                </p>

                {card && (
                  <div className="chest-box" role="status">
                    <span className="visual-lg" aria-hidden="true">
                      <WordVisual
                        visual={card.visual}
                        imageUrl={card.imageUrl}
                      />
                    </span>
                    <h2 lang="en">{card.en}</h2>
                    <p>
                      {t(
                        claimedCard?.isNew
                          ? "Yangi kartochka albomingga qoʻshildi!"
                          : "Bu kartochka albomingda bor.",
                      )}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-green btn-full"
                  onClick={
                    hasReward && !claimedCard
                      ? handleOpenChest
                      : () => {
                          setMode("shell");
                          setTab("learn");
                        }
                  }
                >
                  {t(
                    hasReward && !claimedCard
                      ? "Sandiqni ochish"
                      : "Davom etish",
                  )}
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

        {mode === "shell" && tab === "learn" && data && (
          <LearnPathView
            t={t}
            data={data}
            busy={busy}
            onStartLesson={(id) => startLessonMut.mutate(id)}
            onStartBoss={(topicId) => startBossMut.mutate(topicId)}
          />
        )}

        {mode === "shell" && tab === "quests" && data && (
          <QuestsView
            t={t}
            data={data}
            vocab={vocab}
            busy={busy}
            dueCount={dueCount}
            onStartLesson={(id) => startLessonMut.mutate(id)}
            onStartTraining={(topicId) => startTrainingMut.mutate(topicId)}
          />
        )}

        {mode === "shell" && tab === "vocab" && (
          <VocabView
            t={t}
            topics={data?.topics ?? []}
            vocab={vocab}
            muted={muted}
            onStartTraining={(topicId) => startTrainingMut.mutate(topicId)}
            onRecordSpeechResult={(wordId, rating) =>
              singleSpeechReviewMut.mutate({ wordId, rating })
            }
          />
        )}

        {mode === "shell" && tab === "parent" && data && (
          <ParentView
            t={t}
            data={data}
            vocab={vocab}
            loginResult={loginResult}
            childInput={childInput}
            goalInput={goalInput}
            parentNotice={parentNotice}
            copiedReport={copiedReport}
            busy={busy}
            onChangeChildInput={setChildInput}
            onChangeGoalInput={setGoalInput}
            onSaveSettings={handleSaveSettings}
            onSetCopiedReport={setCopiedReport}
            onSetParentNotice={setParentNotice}
            onLogout={() => logoutMut.mutate()}
            onDeleteData={() => deleteMut.mutate()}
          />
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
                    aria-pressed={muted}
                    className="btn"
                    onClick={() => setMuted((m) => !m)}
                  >
                    {t(muted ? "Ovoz oʻchiq" : "Ovoz yoqiq")}
                  </button>
                </div>
              </div>
              <div className="stat-grid num">
                <div className="stat-cell">
                  <span className="stat-value">{profile.xp}</span>
                  <span className="stat-key">XP</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-value">{profile.streakDays}</span>
                  <span className="stat-key">{t("Kun")}</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-value">
                    {profile.plan === "premium"
                      ? "∞"
                      : data?.remainingFreeLessons}
                  </span>
                  <span className="stat-key">{t("Bepul")}</span>
                </div>
              </div>
            </section>

            {data && (
              <section className="card">
                <h2>{t("Bugungi vazifalar")}</h2>
                {data.quests.map((q) => (
                  <div key={q.id} className="quest-row">
                    <div className="row-between">
                      <span className="stat-key">{t(q.titleUz)}</span>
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
