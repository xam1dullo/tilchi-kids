import { LearnerSetup } from "./features/profile/LearnerSetup";
import { Hero } from "./features/profile/Hero";
import {
  biography,
  loadLearner,
  saveLearner,
  forgetLearner,
  type Theme,
  type Learner,
} from "./features/profile/profile";
import { forgetLearning } from "./features/profile/learningSync";
import { useLearningPolicy } from "./features/profile/useLearningPolicy";
import { journeyTopics, dayKey } from "./features/profile/journey";
import { parseAgeBand } from "@tilchi-kids/domain";
import { MarketGame } from "./features/lesson/games/MarketGame";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { setProgressRefresher } from "./progress-queue";
import { toggleMuted, uiStore } from "./ui-store";
import { IconButton } from "./components/IconButton";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  kidsApi,
  requestId,
  type GameItem,
  type ParentProfile,
  type LessonDetail,
  type PracticePhase,
  type ReviewRating,
  type TrainingCard,
  type VocabEntry,
} from "./api";
import { RewardScene } from "./features/reward/RewardScene";
import { MemoryPavilion } from "./features/lesson/games/MemoryPavilion";
import { SayGame } from "./features/lesson/games/SayGame";
import { PracticeResult } from "./features/reward/PracticeResult";
import { RoundStars } from "./features/lesson/RoundStars";
import { LessonRoom } from "./features/lesson/LessonRoom";
import { course, courseName, switchCourse, rememberCourse } from "./course";
import { checkpointKey, readCheckpoint, saveCheckpoint, clearDeviceProgress } from "./checkpoint";
import { OnboardingView, Wordmark } from "./features/onboarding/OnboardingView";
import { ParentView } from "./features/parent/ParentView";
import { useLessonReturn } from "./features/path/useLessonReturn";
import { questionPosition, restartStation, resumeStation } from "./features/path/nextVisit";
import { LearnPathView } from "./features/path/LearnPathView";
import { QuestsView } from "./features/quests/QuestsView";
import { TrainingDeck } from "./features/training/TrainingDeck";
import { VocabView } from "./features/vocab/VocabView";
import {
  IconNext,
  IconBook,
  IconDrop,
  IconPath,
  IconPlay,
  IconFamily,
  IconQuest,
  IconSpeaker,
  IconSpeakerOff,
} from "./icons";
import { ConfirmDialog } from "./features/parent/ConfirmDialog";
import { currentLocale, subscribeLocale, translate } from "./i18n";
import { playTone, speakEnglish, stopSpeech } from "./sound";

type Tab = "learn" | "quests" | "vocab" | "parent";
type Mode = "onboard" | "shell" | "lesson" | "training" | "recall" | "market" | "memory" | "say" | "done" | "paywall";

export function App({ welcome }: { welcome: boolean }) {
  const WELCOME_KEY = course === "ru" ? "tilchi_kids_welcome_ru" : "tilchi_kids_age_group";
  const queryClient = useQueryClient();
  const [loginResult] = useState(() => window.location.hash);
  const returnedToParent = loginResult === "#parent" || loginResult === "#parent-login-error";
  const [tab, setTab] = useState<Tab>(() =>
    returnedToParent ? "parent" : loginResult === "#quests" ? "quests" : loginResult === "#vocab" ? "vocab" : "learn",
  );
  const [mode, setMode] = useState<Mode>(() => {
    if (returnedToParent || ["#learn", "#quests", "#vocab"].includes(loginResult)) return "shell";
    if (welcome || new URLSearchParams(window.location.search).get("intro") === "1") return "onboard";
    try {
      return window.localStorage.getItem(WELCOME_KEY) ? "shell" : "onboard";
    } catch {
      return "shell";
    }
  });
  const locale = useSyncExternalStore(subscribeLocale, currentLocale);
  const [pendingCourse, setPendingCourse] = useState<{ course: "en" | "ru"; section: string }>();
  const t = useCallback((text: string) => translate(text, locale), [locale]);

  const [mapRequested, setMapRequested] = useState(false);
  const [selectedMapTopic, setSelectedMapTopic] = useState<string>();
  const [miniGame, setMiniGame] = useState<{ topicId: string; words: VocabEntry[] }>();
  const muted = useStore(uiStore, (state) => state.muted);
  useEffect(() => {
    if (muted) stopSpeech();
    try {
      sessionStorage.setItem("tilchi_muted", muted ? "yes" : "no");
    } catch {
      /* private mode */
    }
  }, [muted]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
  const [setup, setSetup] = useState(false);
  const [preview, setPreview] = useState<Theme>();
  const [personal, setPersonal] = useState<{ owner: string; value?: Learner }>();
  const [restoredHelp, setRestoredHelp] = useState(false);
  const deckId = useRef("");
  const [childInput, setChildInput] = useState("");
  const [goalInput, setGoalInput] = useState(15);
  const [parentNotice, setParentNotice] = useState<string | null>(null);

  // Refs
  const questionRef = useRef<HTMLHeadingElement>(null);
  const promptRequest = useRef(0);

  // TanStack Queries
  // Before retrying a write that lost the revision race, refresh cached progress.
  useEffect(() => {
    setProgressRefresher(() => queryClient.invalidateQueries({ queryKey: ["kids"] }));
    return () => setProgressRefresher(undefined);
  }, [queryClient]);

  const pathQuery = useQuery({
    queryKey: ["kids", "path"],
    queryFn: kidsApi.getPath,
    refetchOnWindowFocus: tab === "parent",
  });

  const vocabQuery = useQuery({
    queryKey: ["kids", "vocabulary"],
    queryFn: kidsApi.getVocabulary,
    enabled: mode !== "onboard",
    refetchOnWindowFocus: tab === "parent",
  });

  const owner = pathQuery.data?.profile.id.replace(/:ru$/, "") ?? "";
  const voiceKey = "tilchi_kids_speech:" + owner;
  const [speechSetting, setSpeechSetting] = useState<{ key: string; allowed: boolean }>();
  const speechAllowed = useMemo(() => {
    if (speechSetting?.key === voiceKey) return speechSetting.allowed;
    try {
      return localStorage.getItem(voiceKey) === "yes";
    } catch {
      return false;
    }
  }, [speechSetting, voiceKey]);
  function changeSpeech(allowed: boolean) {
    setSpeechSetting({ key: voiceKey, allowed });
    try {
      if (allowed) localStorage.setItem(voiceKey, "yes");
      else localStorage.removeItem(voiceKey);
    } catch {
      /* Keep the choice only for this session. */
    }
  }
  const learner = useMemo(() => (personal?.owner === owner ? personal.value : loadLearner(owner)), [owner, personal]);
  const learning = useLearningPolicy({
    ownerId: owner,
    learner,
    snapshot: pathQuery.data,
    practiceDays: pathQuery.data?.profile.weeklyDays,
    onLearner: (value) => setPersonal({ owner, value }),
  });
  const trainingDueQuery = useQuery({
    queryKey: ["kids", "training-due", learning.policy.roundSize],
    enabled: mode === "shell" && tab === "quests",
    queryFn: () => kidsApi.getTrainingCards(undefined, learning.policy.roundSize),
  });
  const data = useMemo(
    () =>
      pathQuery.data && {
        ...pathQuery.data,
        topics: journeyTopics(pathQuery.data.topics, learner),
      },
    [pathQuery.data, learner],
  );
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = preview ?? learner?.theme ?? "garden";
  }, [learner, preview]);
  useLayoutEffect(() => {
    if (!mapRequested || !data || mode !== "shell" || tab !== "learn") return;
    const heading = document.getElementById("map-title");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
    setMapRequested(false);
  }, [mapRequested, data, mode, tab]);
  const recallKey = "tilchi_kids_recall:" + course + ":" + data?.profile.id;
  const recalledToday = useMemo(() => {
    if (mode !== "shell") return false;
    try {
      return localStorage.getItem(recallKey) === dayKey();
    } catch {
      return false;
    }
  }, [mode, recallKey, dayKey()]);

  const vocab = vocabQuery.data?.words ?? [];
  const profile = data?.profile;
  const progressKey = profile && checkpointKey(profile.id);
  const started = useRef(0);
  const { checkpoint: saved, restartId } = useLessonReturn(
    mode === "shell" || mode === "onboard" ? progressKey : undefined,
  );
  const other = course === "en" ? "ru" : "en";
  const otherId = other === "ru" ? owner + ":ru" : owner;
  const { checkpoint: paused } = useLessonReturn(
    mode === "onboard" && owner ? checkpointKey(otherId, other) : undefined,
  );
  const restart = data && restartStation(data.topics, restartId);

  useEffect(() => {
    if (mode !== "lesson" || !progressKey || !lesson || !attemptId) return;
    saveCheckpoint(progressKey, {
      lessonId: lesson.id,
      attemptId,
      started: started.current,
      step,
      combo,
      drops: roundDrops,
      itemIds: lesson.items.map((item) => item.id),
      reviewIds: reviewQueue.map((item) => item.id),
      helped: restoredHelp || !!hintText || !!modelAnswer || needsRetry,
      pairMistake,
      inReview,
      opened: openedCheckpoints,
      correct: !!checkResult?.correct,
    });
  }, [
    mode,
    progressKey,
    lesson,
    attemptId,
    step,
    combo,
    roundDrops,
    reviewQueue,
    inReview,
    openedCheckpoints,
    checkResult,
    restoredHelp,
    hintText,
    modelAnswer,
    needsRetry,
    pairMistake,
  ]);

  useEffect(() => {
    document.documentElement.lang = locale === "uz-cyr" ? "uz-Cyrl" : locale === "uz-lat" ? "uz-Latn" : locale;
  }, [locale]);

  const freeLimit = data?.freeDailyLimit ?? 3;
  const dueCount = trainingDueQuery.data?.dueCount ?? 0;

  useEffect(() => {
    if (profile) {
      setChildInput(profile.childName);
      setGoalInput(profile.dailyGoalMin);
    }
  }, [profile?.id, profile?.childName, profile?.dailyGoalMin]);

  useEffect(() => () => stopSpeech(), []);

  function rememberWelcome() {
    rememberCourse();
    try {
      window.localStorage.setItem(WELCOME_KEY, "seen");
    } catch {
      // Ignore storage errors
    }
  }

  function resetItemState() {
    setRestoredHelp(false);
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
    setAttemptId(c?.attemptId ?? `att-${requestId()}`);
    setStep(c?.step ?? 0);
    setOpenedCheckpoints(c?.opened ?? []);
    setRoundDrops(c?.drops ?? 0);
    setCombo(c?.combo ?? 0);
    setReviewQueue(c?.reviewIds.map((id) => loaded.items.find((item) => item.id === id)!) ?? []);
    setInReview(c?.inReview ?? false);
    resetItemState();
    setRestoredHelp(!!c?.helped);
    setPairMistake(!!c?.pairMistake);
    if (c?.correct) setCheckResult({ correct: true, feedbackUz: "Topding! Barakalla!" });
    window.scrollTo(0, 0);
    rememberWelcome();
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#learn");
    setMode("lesson");
  }

  const startLessonMut = useMutation({
    mutationFn: (lessonId: string) => {
      void queryClient.prefetchQuery({ queryKey: ["kids", "vocabulary"], queryFn: kidsApi.getVocabulary });
      return kidsApi.getLesson(lessonId);
    },
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else setErrorMsg("Darsni ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const startBossMut = useMutation({
    mutationFn: (topicId: string) => kidsApi.getBossLesson(topicId, learning.ageBand),
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) setMode("paywall");
      else setErrorMsg("Boss sinovini ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const startTrainingMut = useMutation({
    mutationFn: (topicId?: string) => kidsApi.getTrainingCards(topicId, learning.policy.roundSize, tab !== "vocab"),
    onSuccess: ({ cards }) => {
      if (!cards.length) {
        setErrorMsg("Takrorlash uchun hali soʻz yoʻq. Avval bitta bekatdan oʻt.");
        return;
      }
      deckId.current = requestId();
      setTrainingCards(cards);
      setErrorMsg(null);
      window.scrollTo(0, 0);
      setMode("training");
    },
    onError: () => setErrorMsg("Fleshkartalarni yuklab boʻlmadi."),
  });

  const submitTrainingMut = useMutation({
    mutationFn: (reviews: Array<{ wordId: string; rating: ReviewRating }>) =>
      kidsApi.submitTrainingReview(reviews, deckId.current),
    onSuccess: async (res) => {
      playTone("win", muted);
      await queryClient.invalidateQueries({ queryKey: ["kids"] });
      setDoneStats({ xpEarned: res.xpEarned });
      setMode("done");
    },
    onError: () => setErrorMsg("Natijani saqlab boʻlmadi."),
  });

  const singleSpeechReviewMut = useMutation({
    mutationFn: (vars: { wordId: string; rating: ReviewRating }) => kidsApi.submitTrainingReview([vars]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kids"] });
    },
  });

  const checkItemMut = useMutation({
    mutationFn: (vars: { lessonId: string; itemId: string; answer: string; phase: PracticePhase }) =>
      kidsApi.checkItem(vars.lessonId, vars.itemId, vars.answer, attemptId, vars.phase),
    onSuccess: (res, vars) => {
      // check writes kids_progress; keep cached path/vocabulary/training fresh.
      void queryClient.invalidateQueries({ queryKey: ["kids"] });
      const item = lesson?.items.find((entry) => entry.id === vars.itemId);
      if (!item) return;
      setErrorMsg(null);
      const independentlyCorrect = res.correct && vars.phase === "first" && res.firstStatus === "independent";
      if (!inReview && !independentlyCorrect) {
        setReviewQueue((prev) => (prev.some((entry) => entry.id === item.id) ? prev : [...prev, item]));
      }
      if (res.correct) {
        setCombo((count) => (independentlyCorrect ? count + 1 : 0));
        if (independentlyCorrect) setRoundDrops((count) => res.roundDrops ?? count + 1);
        setNeedsRetry(false);
        setOpenedCheckpoints((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
        setModelAnswer(null);
        setHintText(null);
        playTone("ok", muted);
        setCheckResult({
          correct: true,
          feedbackUz: independentlyCorrect
            ? "Topding! Bir tomchi!"
            : vars.phase === "review"
              ? "Eslab qolding!"
              : "Topding! Barakalla!",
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
          ? (item.review?.options ?? item.options)
          : "options" in item
            ? item.options
            : [];
      const model = options.find((option) => option.id === res.correctOptionId);
      setModelAnswer(model ? { label: model.label, visual: model.visual } : { label: res.correctAnswer });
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
    mutationFn: ({ id, attemptId }: { id: string; attemptId: string }) => kidsApi.completeLesson(id, attemptId),
    onSuccess: async (res) => {
      playTone("win", muted);
      setErrorMsg(null);
      if (progressKey) saveCheckpoint(progressKey);
      setDoneStats({
        xpEarned: res.xpEarned,

        practice: res.profile.lastPractice,
        stars: res.stars,
        dropsEarned: res.dropsEarned,
        streakRecovered: res.streakRecovered,
        card: res.card,
      });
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
    onSuccess: () => {
      clearDeviceProgress(owner);
      forgetLearner(owner);
      forgetLearning();
      window.location.assign("/");
    },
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

  function playPrompt(text: string, slow = false) {
    if (muted) return;
    setAudioFallback(null);
    const request = ++promptRequest.current;
    const fallback = () => {
      if (request === promptRequest.current) setAudioFallback(text);
    };
    speakEnglish(text, slow, fallback);
  }

  function handleHint() {
    if (!currentItem || busy || checkResult || modelAnswer) return;
    if (currentItem.type === "picture_pick" || currentItem.type === "listen_pick") {
      const text = currentItem.type === "picture_pick" ? currentItem.targetEn : currentItem.speakText;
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

  useEffect(() => {
    if (mode !== "lesson" || !currentItem || muted) return;
    if (currentItem.type === "learn_card") {
      speakEnglish(currentItem.wordEn, false, undefined, vocab.find((w) => w.id === currentItem.wordId)?.audioEnUrl);
    } else if (currentItem.type === "listen_pick") {
      playPrompt(currentItem.speakText);
    } else if (learning.policy.autoSpeak && currentItem.type === "picture_pick") {
      playPrompt(currentItem.targetEn);
    }
    return () => {
      promptRequest.current++;
    };
  }, [mode, currentItem, muted, learning.policy.autoSpeak]);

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
  }, [lesson, busy, step, activeItems.length, inReview, reviewQueue.length, attemptId, completeLessonMut]);

  const checkCurrentAnswer = useCallback(
    (choice?: string) => {
      if (!lesson || !currentItem || busy || checkResult) return;

      if (currentItem.type === "learn_card") {
        goNext();
        return;
      }

      let answer = "";
      if (currentItem.type === "picture_pick" || currentItem.type === "listen_pick") {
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
          ? modelAnswer || hintText || needsRetry || restoredHelp
            ? "review_helped"
            : "review"
          : modelAnswer || needsRetry
            ? "retry"
            : hintText || restoredHelp
              ? "helped"
              : "first",
      });
    },
    [
      lesson,
      currentItem,
      busy,
      checkResult,
      goNext,
      muted,
      needsRetry,
      restoredHelp,
      builtLetters,
      sentenceIndices,
      inReview,
      modelAnswer,
      hintText,
      checkItemMut,
    ],
  );

  useEffect(() => {
    if (mode !== "lesson" || !currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        (e.altKey && e.key === "Enter") ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.closest("button, input, select, textarea, a"))
      )
        return;
      if (e.key === "Enter") {
        if (checkResult) goNext();
        else checkCurrentAnswer();
        return;
      }
      if (
        e.altKey &&
        !checkResult &&
        !busy &&
        (currentItem?.type === "picture_pick" || currentItem?.type === "listen_pick")
      ) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentItem.options.length) {
          const opt = currentItem.options[inReview ? currentItem.options.length - 1 - idx : idx];
          if (opt) checkCurrentAnswer(opt.id);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, currentItem, busy, inReview, checkResult, checkCurrentAnswer, goNext]);

  function handlePairPick(item: Extract<GameItem, { type: "match_pair" }>, side: "en" | "uz", pairId: string) {
    if (busy || checkResult || matchedIds.includes(pairId)) return;
    if (side === "en") {
      setSelectedEn(pairId);
      const pair = item.pairs.find((p) => p.id === pairId);
      if (pair && !muted) speakEnglish(pair.en);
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

  function handleMemorySolved(item: Extract<GameItem, { type: "memory_match" }>, hadMistake: boolean) {
    if (!lesson || busy || checkResult) return;
    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: item.id,
      answer: "completed",
      phase: inReview ? (hadMistake ? "review_helped" : "review") : hadMistake ? "helped" : "first",
    });
  }

  function handleSaveSettings(e: React.FormEvent, values?: { childName: string; dailyGoalMin: number }) {
    e.preventDefault();
    const trimmed = (values?.childName ?? childInput).trim();
    if (!trimmed || busy) return;
    setParentNotice(null);
    settingsMut.mutate({ childName: trimmed, dailyGoalMin: values?.dailyGoalMin ?? goalInput });
  }

  function openTab(nextTab: Tab, showMap = false) {
    if (nextTab === "learn") rememberWelcome();
    setMapRequested(showMap);
    window.history.replaceState(null, "", window.location.pathname + window.location.search + "#" + nextTab);
    if (nextTab === "parent") {
      void queryClient.invalidateQueries({ queryKey: ["kids", "path"] });
      void queryClient.invalidateQueries({ queryKey: ["kids", "vocabulary"] });
    }
    setTab(nextTab);
    setMode("shell");
    window.scrollTo(0, 0);
  }

  function beginJourney(value?: Learner) {
    const topics = journeyTopics(pathQuery.data?.topics ?? [], value);
    const pending = resumeStation(topics, progressKey ? readCheckpoint(progressKey) : undefined);
    const first = topics.flatMap((topic) => topic.lessons).find((entry) => !entry.completed);
    startLessonMut.mutate(pending?.id ?? first?.id ?? "colors-1");
  }

  if (setup) {
    return (
      <main className="setup-page">
        <LearnerSetup
          initial={learner}
          t={t}
          onPreview={setPreview}
          onSkip={() => {
            setPreview(undefined);
            setSetup(false);
            if (mode === "onboard") beginJourney(learner);
          }}
          onSave={(value) => {
            setPreview(undefined);
            setSetup(false);
            setSelectedMapTopic(undefined);
            saveLearner(owner, value);
            setPersonal({ owner, value });
            const band = parseAgeBand(value.age);
            if (band) learning.rememberAge(band);
            if (mode === "onboard") beginJourney(value);
            window.scrollTo(0, 0);
          }}
        />
      </main>
    );
  }

  if (mode === "onboard") {
    const resume = data && resumeStation(data.topics, saved);
    const ready = data?.remainingFreeLessons === 0 ? undefined : restart;
    return (
      <OnboardingView
        resume={resume}
        restartTitle={ready?.title}
        otherProgress={paused && questionPosition(paused)}
        t={t}
        locale={locale}
        ageBand={learning.ageBand}
        onAgeBand={learning.setAgeBand}
        busy={busy}
        waiting={pathQuery.isFetching}
        errorMsg={pathQuery.isError ? "Darsni yuklab boʻlmadi. Qayta urinib koʻr." : errorMsg}
        onStartFirstLesson={async () => {
          if (pathQuery.isError) {
            const refreshed = await pathQuery.refetch();
            if (!refreshed.isSuccess) return;
          }
          setErrorMsg(null);
          stopSpeech();
          if (ready) startLessonMut.mutate(ready.id);
          else if (learner || resume) beginJourney(learner);
          else setSetup(true);
        }}
        onOpenLibrary={() => openTab("learn", true)}
        onOpenParent={() => openTab("parent")}
      />
    );
  }

  if ((mode === "market" || mode === "recall") && miniGame) {
    return (
      <MarketGame
        onCompleted={() => {
          try {
            localStorage.setItem(recallKey, dayKey());
          } catch {
            /* Local-only reminder */
          }
        }}
        recall={mode === "recall"}
        t={t}
        words={miniGame.words}
        muted={muted}
        onExit={() => {
          setMiniGame(undefined);
          openTab("learn");
        }}
      />
    );
  }

  if (mode === "say" && miniGame) {
    return (
      <SayGame
        speechAllowed={speechAllowed}
        onLocalOnly={() => changeSpeech(false)}
        t={t}
        words={miniGame.words}
        muted={muted}
        onToggleMute={() => toggleMuted()}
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
        onToggleMute={() => toggleMuted()}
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
        onToggleMute={() => toggleMuted()}
        onFinish={(reviews) => {
          setErrorMsg(null);
          submitTrainingMut.mutate(reviews);
        }}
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
        hudMode={learning.policy.hudMode}
        optionalTimerEnabled={learning.policy.optionalTimerEnabled}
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
        onToggleMute={() => toggleMuted()}
        onPlayPrompt={playPrompt}
        onSelectChoice={checkCurrentAnswer}
        onAddLetter={(idx) => setBuiltLetters((prev) => [...prev, idx])}
        onRemoveLetterAt={(pos) => setBuiltLetters((prev) => prev.filter((_, i) => i !== pos))}
        onAddSentenceWord={(idx) => setSentenceIndices((prev) => [...prev, idx])}
        onRemoveSentenceWordAt={(pos) => setSentenceIndices((prev) => prev.filter((_, i) => i !== pos))}
        onClearSentenceWords={() => setSentenceIndices([])}
        onPairPick={handlePairPick}
        onMemoryMistake={() => setPairMistake(true)}
        onMemorySolved={(item, missed) => handleMemorySolved(item, missed || pairMistake)}
        onHint={handleHint}
        onDontKnow={handleDontKnow}
        onCheck={() => checkCurrentAnswer()}
        onNext={goNext}
      />
    );
  }

  if (mode === "done" && doneStats) {
    const card = doneStats.card;
    const next = doneStats.stars && data?.topics.flatMap((topic) => topic.lessons).find((entry) => !entry.completed);
    return (
      <RewardScene
        hero={learner?.hero}
        nickname={learner?.nickname}
        lesson={lesson ?? undefined}
        t={t}
        muted={muted}
        card={card}
        word={card && vocab.find((word) => word.id === card.id)}
        next={
          next && (data?.remainingFreeLessons == null || data.remainingFreeLessons > 0) ? (
            <button
              type="button"
              className="btn btn-green"
              disabled={busy}
              onClick={() => startLessonMut.mutate(next.id)}
            >
              <IconPlay size={20} /> {t("Keyingi bekat")}
            </button>
          ) : null
        }
        actions={
          <>
            <button type="button" className="btn btn-surface" disabled={busy} onClick={() => openTab("learn")}>
              <IconPath size={20} /> {t("Xaritaga qaytish")}
            </button>
            {errorMsg && <p role="alert">{t(errorMsg)}</p>}
          </>
        }
      >
        {doneStats.stars ? (
          <RoundStars t={t} stars={doneStats.stars} />
        ) : (
          <img src="/art/trophy-win.jpg" alt="" className="trophy-img" width="144" height="144" />
        )}
        {doneStats.stars && lesson && profile && doneStats.practice?.lessonId === lesson.id ? (
          <PracticeResult
            lesson={lesson}
            profile={profile}
            practice={doneStats.practice}
            drops={doneStats.dropsEarned ?? 0}
            vocab={vocab}
            muted={muted}
            t={t}
          />
        ) : (
          <h1>{t(doneStats.stars ? "Bekatdan oʻtding!" : "Mashq tugadi!")}</h1>
        )}
        <div className="reward-meter">
          <strong>+{doneStats.xpEarned} XP</strong>
          {!!doneStats.dropsEarned && (
            <strong>
              <IconDrop size={20} /> +{doneStats.dropsEarned} {t("tomchi")}
            </strong>
          )}
        </div>
        {doneStats.streakRecovered && <p>{t("Kunlar seriyang tiklandi!")}</p>}
      </RewardScene>
    );
  }

  return (
    <div className="play-shell">
      <header className="game-header">
        <Wordmark />
        <nav className="rail" aria-label={t("Asosiy navigatsiya")}>
          <button
            type="button"
            aria-current={tab === "learn" && mode === "shell" ? "page" : undefined}
            className={`nav-item ${tab === "learn" && mode === "shell" ? "nav-item-active" : ""}`}
            onClick={() => openTab("learn", tab === "learn" && mode === "shell")}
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
        <select
          className="course-select"
          value={course}
          aria-label={t("Oʻrganiladigan til")}
          disabled={busy}
          onChange={(e) => {
            if (
              tab === "parent" &&
              data?.signedIn &&
              profile &&
              (childInput !== profile.childName || goalInput !== profile.dailyGoalMin)
            ) {
              setPendingCourse({ course: e.target.value === "ru" ? "ru" : "en", section: tab });
              return;
            }
            switchCourse(e.target.value === "ru" ? "ru" : "en", tab);
          }}
        >
          <option value="en">{t("Ingliz kursi")}</option>
          <option value="ru">{t("Rus kursi")}</option>
        </select>
        <div className="header-actions">
          <IconButton
            label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
            aria-pressed={muted}
            onClick={() => toggleMuted()}
          >
            {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
          </IconButton>
        </div>
      </header>

      <main className="stage">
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
                {t("Qayta yuklash")}
              </button>
            </div>
          </div>
        )}

        {pathQuery.isLoading && <p>{t("Yuklanmoqda...")}</p>}

        {mode === "paywall" && (
          <section className="card">
            <div className="mascot-card">
              <Hero id={learner?.hero ?? "fox"} size={76} />
              <h1>{t(`Bugungi ${freeLimit} ta bepul dars tugadi`)}</h1>
            </div>
            <p>{t("Ertaga yangi darslarni boshlashing mumkin.")}</p>
            <button
              type="button"
              className="btn btn-green"
              disabled={busy}
              onClick={() => startTrainingMut.mutate(undefined)}
            >
              {t("Soʻzlarni takrorlash")}
            </button>
            <div className="row">
              <button type="button" className="btn" onClick={() => setMode("shell")}>
                {t("Orqaga")}
              </button>
            </div>
          </section>
        )}

        {mode === "shell" && tab === "learn" && data && (
          <button
            type="button"
            className="learner-identity"
            disabled={busy}
            onClick={() => {
              stopSpeech();
              setSetup(true);
              window.scrollTo(0, 0);
            }}
          >
            <Hero id={learner?.hero ?? "owl"} size={52} />
            <span>
              <strong>{learner?.nickname || t("Mening olamim")}</strong>
              {(!learner || biography(learner)) && (
                <span>{t(learner ? biography(learner) : "Qahramon, rang va qiziqishlarni tanla")}</span>
              )}
            </span>
            <IconNext />
          </button>
        )}
        {mode === "shell" && tab === "learn" && data && (
          <LearnPathView
            recalledToday={recalledToday}
            policy={learning.policy}
            dueWordIds={trainingDueQuery.data?.cards.filter((card) => card.due).map((card) => card.word.id)}
            checkpoint={saved}
            restartLessonId={restart?.id}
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
            speechAllowed={speechAllowed}
            onLocalOnly={() => changeSpeech(false)}
            t={t}
            topics={data?.topics ?? []}
            vocab={vocab}
            muted={muted}
            onStartTraining={(topicId) => startTrainingMut.mutate(topicId)}
            onRecordSpeechResult={(wordId, rating) => singleSpeechReviewMut.mutate({ wordId, rating })}
          />
        )}

        {mode === "shell" && tab === "parent" && data && (
          <ParentView
            locale={locale}
            ageBand={learning.ageBand}
            onAgeBand={(band) => {
              learning.setAgeBand(band);
              if (data.signedIn) settingsMut.mutate({ ageBand: band });
            }}
            speechAllowed={speechAllowed}
            onChangeSpeech={changeSpeech}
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

      {pendingCourse && (
        <ConfirmDialog
          message={t("Oʻzgarishlar saqlanmagan. Saqlamasdan tilni almashtirasizmi?")}
          confirmLabel={t("Almashtirish")}
          cancelLabel={t("Bekor qilish")}
          onCancel={() => setPendingCourse(undefined)}
          onConfirm={() => {
            const next = pendingCourse;
            setPendingCourse(undefined);
            switchCourse(next.course, next.section);
          }}
        />
      )}
    </div>
  );
}
