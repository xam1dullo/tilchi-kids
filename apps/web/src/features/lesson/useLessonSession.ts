import { useMutation } from "@tanstack/react-query";
import type { AgeBand } from "@tilchi-kids/domain";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  kidsApi,
  requestId,
  type GameItem,
  type LessonDetail,
  type ParentProfile,
  type PracticePhase,
  type VocabEntry,
} from "../../api";
import { readCheckpoint, saveCheckpoint } from "../../checkpoint";
import { playComboTone, playTone, speakEnglish, stopSpeech } from "../../sound";
import {
  extractSubmittedAnswer,
  resolveCheckPhase,
  resolveCurrentItem,
  resolveHintForItem,
} from "./lessonLogic";

export type DoneStats = {
  xpEarned: number;
  practice?: ParentProfile["lastPractice"];
  stars?: number;
  dropsEarned?: number;
  streakRecovered?: boolean;
  card?: { id: string; isNew: boolean };
  bestCombo?: number;
};

type UseLessonSessionParams = {
  active: boolean;
  muted: boolean;
  ageBand: AgeBand;
  autoSpeak: boolean;
  progressKey?: string;
  vocab: VocabEntry[];
  externalBusy: boolean;
  onEnterLesson: () => void;
  onCompleteLesson: (stats: DoneStats) => void;
  onPaywall: () => void;
  onError: (message: string | null) => void;
  onClearSelectedMapTopic: () => void;
  onRememberWelcome: () => void;
  onInvalidateKids: () => Promise<void>;
  onPrefetchVocabulary: () => void;
};

function findVocabAudioUrl(vocab: VocabEntry[], text?: string | null): string | null | undefined {
  if (!text) return undefined;
  const normalized = text.trim().toLowerCase();
  if (!normalized) return undefined;
  for (const word of vocab) {
    if (word.en.trim().toLowerCase() === normalized && word.audioEnUrl) return word.audioEnUrl;
    if (word.exampleEn.trim().toLowerCase() === normalized && word.sentenceAudioEnUrl) return word.sentenceAudioEnUrl;
  }
  return undefined;
}

export function useLessonSession({
  active,
  muted,
  ageBand,
  autoSpeak,
  progressKey,
  vocab,
  externalBusy,
  onEnterLesson,
  onCompleteLesson,
  onPaywall,
  onError,
  onClearSelectedMapTopic,
  onRememberWelcome,
  onInvalidateKids,
  onPrefetchVocabulary,
}: UseLessonSessionParams) {
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [attemptId, setAttemptId] = useState<string>("");
  const [step, setStep] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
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
  const [hintText, setHintText] = useState<string | null>(null);
  const [modelAnswer, setModelAnswer] = useState<{ label: string; visual?: string } | null>(null);
  const [openedCheckpoints, setOpenedCheckpoints] = useState<string[]>([]);
  const [restoredHelp, setRestoredHelp] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    correct: boolean;
    feedbackUz: string;
  } | null>(null);

  const started = useRef(0);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const promptRequest = useRef(0);

  const resetItemState = useCallback(() => {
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
    onError(null);
  }, [onError]);

  const enterLoadedLesson = useCallback(
    (loaded: LessonDetail) => {
      onClearSelectedMapTopic();
      setLesson(loaded);
      const c = progressKey ? readCheckpoint(progressKey, loaded) : undefined;
      started.current = c?.started ?? Date.now();
      setAttemptId(c?.attemptId ?? `att-${requestId()}`);
      setStep(c?.step ?? 0);
      setOpenedCheckpoints(c?.opened ?? []);
      setRoundDrops(c?.drops ?? 0);
      setCombo(c?.combo ?? 0);
      setBestCombo(c?.combo ?? 0);
      setReviewQueue(
        c?.reviewIds.map((id) => loaded.items.find((item) => item.id === id)).filter((item): item is GameItem => Boolean(item)) ??
          [],
      );
      setInReview(c?.inReview ?? false);
      resetItemState();
      setRestoredHelp(!!c?.helped);
      setPairMistake(!!c?.pairMistake);
      if (c?.correct) setCheckResult({ correct: true, feedbackUz: "Topding! Barakalla!" });
      window.scrollTo(0, 0);
      onRememberWelcome();
      window.history.replaceState(null, "", window.location.pathname + window.location.search + "#learn");
      onEnterLesson();
    },
    [onClearSelectedMapTopic, onEnterLesson, onRememberWelcome, progressKey, resetItemState],
  );

  const startLessonMut = useMutation({
    mutationFn: (lessonId: string) => {
      onPrefetchVocabulary();
      return kidsApi.getLesson(lessonId);
    },
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) onPaywall();
      else onError("Darsni ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const startBossMut = useMutation({
    mutationFn: (topicId: string) => kidsApi.getBossLesson(topicId, ageBand),
    onSuccess: ({ lesson: loaded }) => enterLoadedLesson(loaded),
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) onPaywall();
      else onError("Boss sinovini ochib boʻlmadi. Qayta urinib koʻring.");
    },
  });

  const checkItemMut = useMutation({
    mutationFn: (vars: { lessonId: string; itemId: string; answer: string; phase: PracticePhase }) =>
      kidsApi.checkItem(vars.lessonId, vars.itemId, vars.answer, attemptId, vars.phase),
    onSuccess: (res, vars) => {
      // check writes kids_progress; keep cached path/vocabulary/training fresh.
      void onInvalidateKids();
      const item = lesson?.items.find((entry) => entry.id === vars.itemId);
      if (!item) return;
      onError(null);
      const independentlyCorrect = res.correct && vars.phase === "first" && res.firstStatus === "independent";
      if (!inReview && !independentlyCorrect) {
        setReviewQueue((prev) => (prev.some((entry) => entry.id === item.id) ? prev : [...prev, item]));
      }
      if (res.correct) {
        const nextCombo = independentlyCorrect ? combo + 1 : 0;
        setCombo(nextCombo);
        setBestCombo((best) => Math.max(best, nextCombo));
        if (independentlyCorrect) setRoundDrops((count) => res.roundDrops ?? count + 1);
        setNeedsRetry(false);
        setOpenedCheckpoints((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
        setModelAnswer(null);
        setHintText(null);
        playComboTone(nextCombo, muted);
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
      const modelText = model?.speakText ?? res.correctAnswer;
      if (!muted) speakEnglish(modelText, true, undefined, findVocabAudioUrl(vocab, modelText));
      setHintText(null);
      setSelectedChoice(null);
      setBuiltLetters([]);
      setSentenceIndices([]);
    },
    onError: (error: Error & { status?: number }) => {
      if (error.status === 402) onPaywall();
      else onError("Javobni tekshirib boʻlmadi. Qayta urinib koʻr.");
    },
  });

  const completeLessonMut = useMutation({
    mutationFn: ({ id, attemptId: currentAttemptId }: { id: string; attemptId: string }) =>
      kidsApi.completeLesson(id, currentAttemptId),
    onSuccess: async (res) => {
      playTone("win", muted);
      onError(null);
      if (progressKey) saveCheckpoint(progressKey);
      const stats: DoneStats = {
        xpEarned: res.xpEarned,
        practice: res.profile.lastPractice,
        stars: res.stars,
        dropsEarned: res.dropsEarned,
        streakRecovered: res.streakRecovered,
        card: res.card,
        bestCombo,
      };
      await onInvalidateKids();
      onCompleteLesson(stats);
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 402) onPaywall();
      else {
        if (err.status === 409 && progressKey) saveCheckpoint(progressKey);
        onError(
          err.status === 409
            ? "Bu oʻyin sessiyasi tugadi. Chiqib, oʻyinni qayta boshlang."
            : "Natijani saqlab boʻlmadi. Qayta urinib koʻring.",
        );
      }
    },
  });

  useEffect(() => {
    if (!active || !progressKey || !lesson || !attemptId) return;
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
    active,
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

  const lessonBusy =
    startLessonMut.isPending ||
    startBossMut.isPending ||
    checkItemMut.isPending ||
    completeLessonMut.isPending;
  const busy = externalBusy || lessonBusy;

  const activeItems = inReview ? reviewQueue : (lesson?.items ?? []);
  const activeItem = activeItems[step];
  const currentItem = useMemo(() => resolveCurrentItem(activeItem, inReview), [activeItem, inReview]);

  const playPrompt = useCallback(
    (text: string, slow = false) => {
      if (muted) return;
      setAudioFallback(null);
      const request = ++promptRequest.current;
      const fallback = () => {
        if (request === promptRequest.current) setAudioFallback(text);
      };
      speakEnglish(text, slow, fallback, findVocabAudioUrl(vocab, text));
    },
    [muted, vocab],
  );

  const handleHint = useCallback(() => {
    if (!currentItem || busy || checkResult || modelAnswer) return;
    const hint = resolveHintForItem(currentItem);
    if (!hint) return;
    if (hint.speakText) playPrompt(hint.speakText, true);
    setHintText(hint.hintText);
  }, [busy, checkResult, currentItem, modelAnswer, playPrompt]);

  const handleDontKnow = useCallback(() => {
    if (!currentItem || !lesson || busy || checkResult || modelAnswer) return;
    checkItemMut.mutate({
      lessonId: lesson.id,
      itemId: currentItem.id,
      answer: "reveal",
      phase: inReview ? "review_helped" : "reveal",
    });
  }, [busy, checkItemMut, checkResult, currentItem, inReview, lesson, modelAnswer]);

  useEffect(() => {
    if (!active || !currentItem || muted) return;
    if (currentItem.type === "learn_card") {
      speakEnglish(currentItem.wordEn, false, undefined, vocab.find((w) => w.id === currentItem.wordId)?.audioEnUrl);
    } else if (currentItem.type === "listen_pick") {
      playPrompt(currentItem.speakText);
    } else if (autoSpeak && currentItem.type === "picture_pick") {
      playPrompt(currentItem.targetEn);
    }
    return () => {
      promptRequest.current++;
    };
  }, [active, currentItem, muted, autoSpeak, playPrompt, vocab]);

  useLayoutEffect(() => {
    if (!active) return;
    window.scrollTo(0, 0);
    questionRef.current?.focus({ preventScroll: true });
  }, [active, currentItem, step, inReview]);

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
  }, [lesson, busy, step, activeItems.length, inReview, reviewQueue.length, attemptId, completeLessonMut, resetItemState]);

  const checkCurrentAnswer = useCallback(
    (choice?: string) => {
      if (!lesson || !currentItem || busy || checkResult) return;

      if (currentItem.type === "learn_card") {
        goNext();
        return;
      }

      const answer = extractSubmittedAnswer(currentItem, { choice, builtLetters, sentenceIndices });
      if (!answer) return;
      if (currentItem.type === "picture_pick" || currentItem.type === "listen_pick") {
        setSelectedChoice(answer);
        playTone("tap", muted);
      }

      checkItemMut.mutate({
        lessonId: lesson.id,
        itemId: currentItem.id,
        answer,
        phase: resolveCheckPhase({
          inReview,
          hasModelAnswer: Boolean(modelAnswer),
          hasHint: Boolean(hintText),
          needsRetry,
          restoredHelp,
        }),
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
    if (!active || !currentItem) return;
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
  }, [active, currentItem, busy, inReview, checkResult, checkCurrentAnswer, goNext]);

  const handlePairPick = useCallback(
    (item: Extract<GameItem, { type: "match_pair" }>, side: "en" | "uz", pairId: string) => {
      if (busy || checkResult || matchedIds.includes(pairId)) return;
      if (side === "en") {
        setSelectedEn(pairId);
        const pair = item.pairs.find((p) => p.id === pairId);
        if (pair && !muted) speakEnglish(pair.en, false, undefined, findVocabAudioUrl(vocab, pair.en));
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
    },
    [busy, checkItemMut, checkResult, inReview, lesson, matchedIds, muted, pairMistake, selectedEn],
  );

  const handleMemorySolved = useCallback(
    (item: Extract<GameItem, { type: "memory_match" }>, hadMistake: boolean) => {
      if (!lesson || busy || checkResult) return;
      checkItemMut.mutate({
        lessonId: lesson.id,
        itemId: item.id,
        answer: "completed",
        phase: inReview ? (hadMistake ? "review_helped" : "review") : hadMistake ? "helped" : "first",
      });
    },
    [busy, checkItemMut, checkResult, inReview, lesson],
  );

  const cancelPendingSpeech = useCallback(() => {
    promptRequest.current++;
    stopSpeech();
  }, []);

  return {
    lesson,
    currentItem,
    step,
    totalSteps: activeItems.length || 1,
    inReview,
    combo,
    roundDrops,
    needsRetry,
    checking: checkItemMut.isPending,
    lessonBusy,
    openedCheckpoints,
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
    startLesson: (lessonId: string) => startLessonMut.mutate(lessonId),
    startBoss: (topicId: string) => startBossMut.mutate(topicId),
    playPrompt,
    checkCurrentAnswer,
    addLetter: (idx: number) => setBuiltLetters((prev) => [...prev, idx]),
    removeLetterAt: (pos: number) => setBuiltLetters((prev) => prev.filter((_, i) => i !== pos)),
    addSentenceWord: (idx: number) => {
      if (currentItem?.type === "sentence_build" && !muted) {
        const word = currentItem.words[idx];
        if (word) speakEnglish(word, false, undefined, findVocabAudioUrl(vocab, word));
      }
      setSentenceIndices((prev) => [...prev, idx]);
    },
    removeSentenceWordAt: (pos: number) => setSentenceIndices((prev) => prev.filter((_, i) => i !== pos)),
    clearSentenceWords: () => setSentenceIndices([]),
    handlePairPick,
    markPairMistake: () => setPairMistake(true),
    handleMemorySolved: (item: Extract<GameItem, { type: "memory_match" }>, missed: boolean) =>
      handleMemorySolved(item, missed || pairMistake),
    handleHint,
    handleDontKnow,
    goNext,
    cancelPendingSpeech,
  };
}
