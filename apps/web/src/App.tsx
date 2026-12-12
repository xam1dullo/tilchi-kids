import { MarketGame } from "./features/lesson/games/MarketGame";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconButton } from "./components/IconButton";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  kidsApi,
  type GameItem,
  type ParentProfile,
  type LessonDetail,
  type PracticePhase,
  type ReviewRating,
  type TrainingCard,
  type VocabEntry,
} from "./api";
import { WordVisual } from "./components/WordVisual";
import { MemoryPavilion } from "./features/lesson/games/MemoryPavilion";
import { SayGame } from "./features/lesson/games/SayGame";
import { PracticeResult } from "./features/reward/PracticeResult";
import { RoundStars } from "./features/lesson/RoundStars";
import { LessonRoom } from "./features/lesson/LessonRoom";
import { course, courseName, switchCourse } from "./course";
import { checkpointKey, readCheckpoint, saveCheckpoint, clearDeviceProgress } from "./checkpoint";
import { OnboardingView, Wordmark } from "./features/onboarding/OnboardingView";
import { ParentView } from "./features/parent/ParentView";
import { LearnPathView } from "./features/path/LearnPathView";
import { QuestsView } from "./features/quests/QuestsView";
import { TrainingDeck } from "./features/training/TrainingDeck";
import { VocabView } from "./features/vocab/VocabView";
import {
  IconBook,
  IconDrop,
  IconPath,
  IconPlay,
  IconFamily,
  IconQuest,
  IconSpeaker,
  IconSpeakerOff,
} from "./icons";
import { toUzScript, type UzScript } from "./script";
import { playTone, speakEnglish, stopSpeech } from "./sound";

type Tab = "learn" | "quests" | "vocab" | "parent";
type Mode = "onboard" | "shell" | "lesson" | "training" | "recall" | "market" | "memory" | "say" | "done" | "paywall";

const SCRIPT_KEY = "tilchi_kids_script";

export function App({ welcome }: { welcome: boolean }) {
  const WELCOME_KEY = course === "ru" ? "tilchi_kids_welcome_ru" : "tilchi_kids_age_group";
  const queryClient = useQueryClient();
  const [loginResult] = useState(() => window.location.hash);
  const returnedToParent =
    loginResult === "#parent" || loginResult === "#parent-login-error";
  const [tab, setTab] = useState<Tab>(() =>
    returnedToParent ? "parent" : loginResult === "#quests" ? "quests" : loginResult === "#vocab" ? "vocab" : "learn",
  );
  const [mode, setMode] = useState<Mode>(() => {
    if (welcome) return "onboard";
    if (returnedToParent || ["#learn", "#quests", "#vocab"].includes(loginResult)) return "shell";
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

  const [selectedMapTopic, setSelectedMapTopic] = useState<string>();
  const [miniGame, setMiniGame] = useState<{ topicId: string; words: VocabEntry[] }>();
  const [muted, setMuted] = useState(() => {
    try { return sessionStorage.getItem("tilchi_muted") === "yes"; } catch { return false; }
  });
  useEffect(() => {
    if (muted) stopSpeech();
    try { sessionStorage.setItem("tilchi_muted", muted ? "yes" : "no"); } catch { /* private mode */ }
  }, [muted]);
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
  const [roundDrops, setRoundDrops] = useState(0);
  const [needsRetry, setNeedsRetry] = useState(false);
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
    practice?: ParentProfile["lastPractice"];

    stars?: number;
    dropsEarned?: number;
    streakRecovered?: boolean;
    card?: { id: string; isNew: boolean };
  } | null>(null);

  // Parent state
  const [childInput, setChildInput] = useState("");
  const [goalInput, setGoalInput] = useState(15);
  const [parentNotice, setParentNotice] = useState<string | null>(null);

  // Refs
  const questionRef = useRef<HTMLHeadingElement>(null);
  const promptRequest = useRef(0);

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
  const progressKey = profile && checkpointKey(profile.id);
  const started = useRef(0);
  const saved = useMemo(() => mode === "shell" && progressKey ? readCheckpoint(progressKey) : undefined,
    [mode, progressKey]);

  useEffect(() => {
    if (mode !== "lesson" || !progressKey || !lesson || !attemptId) return;
    saveCheckpoint(progressKey, {
      lessonId: lesson.id, attemptId, started: started.current, step, combo, drops: roundDrops,
      itemIds: lesson.items.map(item => item.id), reviewIds: reviewQueue.map(item => item.id),
      inReview, opened: openedCheckpoints, correct: !!checkResult?.correct,
    });
  }, [mode, progressKey, lesson, attemptId, step, combo, roundDrops, reviewQueue, inReview, openedCheckpoints, checkResult]);

  useEffect(() => {
    document.documentElement.lang = uzScript === "cyr" ? "uz-Cyrl" : "uz-Latn";
  }, [uzScript]);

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
    setNeedsRetry(false);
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
    setSelectedMapTopic(undefined);
    setLesson(loaded);
    const c = progressKey ? readCheckpoint(progressKey, loaded) : undefined;
    started.current = c?.started ?? Date.now();
    setAttemptId(c?.attemptId ?? `att-${crypto.randomUUID()}`);
    setStep(c?.step ?? 0);
    setOpenedCheckpoints(c?.opened ?? []);
    setRoundDrops(c?.drops ?? 0);
    setCombo(c?.combo ?? 0);
    setReviewQueue(c?.reviewIds.map(id => loaded.items.find(item => item.id === id)!) ?? []);
    setInReview(c?.inReview ?? false);
    resetItemState();
    if (c?.correct) setCheckResult({ correct: true, feedbackUz: "Topding! Barakalla!" });
    window.scrollTo(0, 0);
    if (mode === "onboard") rememberWelcome();
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#learn");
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
      window.scrollTo(0, 0);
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
      setDoneStats({ xpEarned: res.xpEarned });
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
      const independentlyCorrect =
        res.correct && vars.phase === "first" && res.firstStatus === "independent";
      if (!inReview && !independentlyCorrect) {
        setReviewQueue((prev) =>
          prev.some((entry) => entry.id === item.id) ? prev : [...prev, item],
        );
      }
      if (res.correct) {
        setCombo((count) => (independentlyCorrect ? count + 1 : 0));
        if (independentlyCorrect) setRoundDrops((count) => res.roundDrops ?? count + 1);
        setNeedsRetry(false);
        setOpenedCheckpoints((prev) =>
          prev.includes(item.id) ? prev : [...prev, item.id],
        );
        setModelAnswer(null);
        setHintText(null);
        playTone("ok", muted);
        setCheckResult({
          correct: true,
          feedbackUz: independentlyCorrect ? "Topding! Bir tomchi!" : "Topding! Barakalla!",
        });
        return;
      }
      setCombo(0);
      if (vars.phase !== "reveal") playTone("bad", muted);
      if (item.type === "match_pair" || item.type === "memory_match") {
        setCheckResult({ correct: false, feedbackUz: res.feedbackUz });
        return;
      }
      if (vars.answer !== "reveal" && !needsRetry && !modelAnswer) {
        setNeedsRetry(true);
        setBuiltLetters([]);
        setSentenceIndices([]);
        return;
      }
      setNeedsRetry(false);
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
      if (!muted) speakEnglish(model?.speakText ?? res.correctAnswer, true);
      setHintText(null);
      setSelectedChoice(null);
      setBuiltLetters([]);
      setSentenceIndices([]);
    },
    onError: (error: Error & { status?: number }) => {
      if (error.status === 402) setMode("paywall");
      else setErrorMsg("Javobni tekshirib boʻlmadi. Qayta urinib koʻr.");
    },
  });

  const completeLessonMut = useMutation({
    mutationFn: ({ id, attemptId }: { id: string; attemptId: string }) =>
      kidsApi.completeLesson(id, attemptId),
    onSuccess: async (res) => {
      playTone("win", muted);
      if (progressKey) saveCheckpoint(progressKey);
      setDoneStats({
        xpEarned: res.xpEarned,

        practice: res.profile.lastPractice,
        stars: res.stars,
        dropsEarned: res.dropsEarned,
        streakRecovered: res.streakRecovered,
        card: res.card,
      });
      setClaimedCard(null);
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setMode("done");
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else {
        if (err.status === 409 && progressKey) saveCheckpoint(progressKey);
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
    onSuccess: () => { clearDeviceProgress(); window.location.assign("/"); },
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
    setAudioFallback(null);
    const request = ++promptRequest.current;
    const fallback = () => {
      if (request === promptRequest.current) setAudioFallback(text);
    };
    speakEnglish(text, slow, fallback);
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
          : `Soʻzning birinchi harfi: ${text[0]?.toUpperCase()}`,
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
    if (word && !muted) speakEnglish(word.en, false, undefined, word.audioEnUrl);
  }

  useEffect(() => {
    if (mode !== "lesson" || !currentItem || muted) return;
    if (currentItem.type === "learn_card") {
      speakEnglish(currentItem.wordEn, false, undefined, vocab.find(w => w.id === currentItem.wordId)?.audioEnUrl);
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

  const checkCurrentAnswer = useCallback((choice?: string) => {
    if (!lesson || !currentItem || busy || checkResult) return;

    if (currentItem.type === "learn_card") {
      goNext();
      return;
    }

    let answer = "";
    if (
      currentItem.type === "picture_pick" ||
      currentItem.type === "listen_pick"
    ) {
      if (!choice) return;
      setSelectedChoice(choice);
      answer = choice;
      playTone("tap", muted);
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
        : modelAnswer || needsRetry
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
    goNext,
    muted,
    needsRetry,
    builtLetters,
    sentenceIndices,
    inReview,
    modelAnswer,
    hintText,
    checkItemMut,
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
          checkCurrentAnswer(opt.id);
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

  function openTab(nextTab: Tab) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#" + nextTab);
    setTab(nextTab);
    setMode("shell");
    window.scrollTo(0, 0);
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
        busy={busy || pathQuery.isPending}
        errorMsg={pathQuery.isError ? "Darsni yuklab boʻlmadi. Qayta urinib koʻr." : errorMsg}
        onStartFirstLesson={() =>
          pathQuery.isError ? void pathQuery.refetch() : startLessonMut.mutate(data?.topics[0]?.lessons[0]?.id ?? "colors-1")
        }
        onOpenLibrary={() => {
          rememberWelcome();
          openTab("learn");
        }}
        onOpenParent={() => openTab("parent")}
      />
    );
  }

  if ((mode === "market" || mode === "recall") && miniGame) {
    return <MarketGame recall={mode === "recall"} t={t} words={miniGame.words} muted={muted} onExit={() => {
      setMiniGame(undefined);
      openTab("learn");
    }} />;
  }

  if (mode === "say" && miniGame) {
    return (
      <SayGame
        t={t}
        words={miniGame.words}
        muted={muted}
        onToggleMute={() => setMuted((value) => !value)}
        onExit={() => {
          setMiniGame(undefined);
          openTab("learn");
        }}
      />
    );
  }

  if (mode === "memory" && miniGame) {
    return (
      <MemoryPavilion
        t={t}
        words={miniGame.words}
        topicId={miniGame.topicId}
        topicName={data?.topics.find((topic) => topic.id === miniGame.topicId)?.titleUz ?? ""}
        initialBest={profile?.bestMemoryPairs?.[miniGame.topicId] ?? 0}
        muted={muted}
        onToggleMute={() => setMuted((value) => !value)}
        onExit={() => {
          setMiniGame(undefined);
          openTab("learn");
        }}
      />
    );
  }

  if (mode === "training") {
    return (
      <TrainingDeck
        t={t}
        errorMsg={errorMsg}
        cards={trainingCards}
        muted={muted}
        busy={submitTrainingMut.isPending}
        onToggleMute={() => setMuted((m) => !m)}
        onFinish={(reviews) => { setErrorMsg(null); submitTrainingMut.mutate(reviews); }}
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
        roundDrops={roundDrops}
        needsRetry={needsRetry}
        checking={checkItemMut.isPending}
        openedCheckpoints={openedCheckpoints}
        busy={busy}
        muted={muted}
        errorMsg={errorMsg}
        vocab={vocab}
        audioFallback={muted && currentItem.type === "listen_pick" ? currentItem.speakText : audioFallback}
        hintText={hintText}
        modelAnswer={modelAnswer}
        checkResult={checkResult}
        selectedChoice={selectedChoice}
        builtLetters={builtLetters}
        sentenceIndices={sentenceIndices}
        selectedEn={selectedEn}
        matchedIds={matchedIds}
        questionRef={questionRef}
        onExit={() => {
          promptRequest.current++;
          stopSpeech();
          setMode("shell");
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onPlayPrompt={playPrompt}
        onSelectChoice={checkCurrentAnswer}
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
        onCheck={() => checkCurrentAnswer()}
        onNext={goNext}
      />
    );
  }

  if (mode === "done" && doneStats) {
    const card = claimedCard && vocab.find((word) => word.id === claimedCard.id);
    const next = doneStats.stars && data?.topics.flatMap((topic) => topic.lessons).find((entry) => !entry.completed);
    return (
      <main className="round-reward">
        <div className="reward-room">
          {doneStats.stars ? <RoundStars t={t} stars={doneStats.stars} />
            : <img src="/art/trophy-win.jpg" alt="" className="trophy-img" width="144" height="144" />}
          {doneStats.stars && lesson && profile && doneStats.practice?.lessonId === lesson.id ? (
            <PracticeResult lesson={lesson} profile={profile} practice={doneStats.practice}
              drops={doneStats.dropsEarned ?? 0} vocab={vocab} muted={muted} t={t} />
          ) : <h1>{t(doneStats.stars ? "Bekatdan oʻtding!" : "Mashq tugadi!")}</h1>}
          <div className="reward-meter">
            <strong>+{doneStats.xpEarned} XP</strong>
            {!!doneStats.dropsEarned && (
              <strong><IconDrop size={20} /> +{doneStats.dropsEarned} {t("tomchi")}</strong>
            )}
          </div>
          {doneStats.streakRecovered && <p>{t("Kunlar seriyang tiklandi!")}</p>}
          {card && (
            <div className="chest-box" role="status">
              <span className="visual-lg" aria-hidden="true">
                <WordVisual visual={card.visual} imageUrl={card.imageUrl} />
              </span>
              <h2 lang={course}>{card.en}</h2>
              <p>{t(claimedCard?.isNew ? "Albomga yangi stiker!" : "Bu stiker albomingda bor.")}</p>
            </div>
          )}
          {doneStats.card && !claimedCard ? (
            <button type="button" className="btn btn-green" onClick={handleOpenChest}>
              {t("Sandiqni ochish")}
            </button>
          ) : next && (data?.remainingFreeLessons == null || data.remainingFreeLessons > 0) ? (
            <button type="button" className="btn btn-green" disabled={busy} onClick={() => startLessonMut.mutate(next.id)}>
              <IconPlay size={20} /> {t("Keyingi bekat")}
            </button>
          ) : null}
          <button type="button" className="btn btn-surface" disabled={busy} onClick={() => openTab("learn")}>
            <IconPath size={20} /> {t("Xaritaga qaytish")}
          </button>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
        </div>
      </main>
    );
  }

  return (
    <div className="play-shell">
      <nav className="rail" aria-label={t("Asosiy navigatsiya")}>
        <button
          type="button"
          aria-current={tab === "learn" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "learn" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => openTab("learn")}
        >
          <IconPath />
          <span>{t("Xarita")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "quests" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "quests" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => openTab("quests")}
        >
          <IconQuest />
          <span>{t("Bogʻ")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "vocab" && mode === "shell" ? "page" : undefined}
          className={`nav-item ${tab === "vocab" && mode === "shell" ? "nav-item-active" : ""}`}
          onClick={() => openTab("vocab")}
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
            openTab("parent");
          }}
        >
          <IconFamily />
          <span>{t("Ota-ona")}</span>
        </button>
      </nav>

      <main className="stage">
        <header className="game-header">
          <Wordmark />
          <select className="course-select" value={course} aria-label={t("Oʻrganiladigan til")}
            disabled={busy} onChange={e => switchCourse(e.target.value === "ru" ? "ru" : "en", tab)}>
            <option value="en">{t(courseName.en)}</option>
            <option value="ru">{t(courseName.ru)}</option>
          </select>
          <div className="header-actions">
            <IconButton
              label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
              aria-pressed={muted}
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
            </IconButton>
            {scriptPicker}
          </div>
        </header>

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
            <button type="button" className="btn btn-green" disabled={busy} onClick={() => startTrainingMut.mutate(undefined)}>
              {t("Soʻzlarni takrorlash")}
            </button>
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
            checkpoint={saved}
            resumeLessonId={saved?.lessonId}
            onStartTraining={(topicId) => startTrainingMut.mutate(topicId)}
            t={t}
            data={data}
            busy={busy}
            vocab={vocab}
            selectedTopicId={selectedMapTopic}
            onSelectTopic={setSelectedMapTopic}
            onStartMiniGame={(game, topicId, words) => {
              setMiniGame({ topicId, words });
              setMode(game);
              window.scrollTo(0, 0);
            }}
            onStartLesson={(id) => startLessonMut.mutate(id)}
            onStartBoss={(topicId) => startBossMut.mutate(topicId)}
          />
        )}

        {mode === "shell" && tab === "quests" && data && (
          <QuestsView
            muted={muted}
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
            checkpoint={saved}
            onOpenMap={() => openTab("learn")}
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

    </div>
  );
}
