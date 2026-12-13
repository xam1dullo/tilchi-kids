import { useMutation } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { parseAgeBand } from "@tilchi-kids/domain";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { kidsApi, requestId, type ReviewRating, type TrainingCard, type VocabEntry } from "./api";
import { checkpointKey, clearDeviceProgress, readCheckpoint } from "./checkpoint";
import { course, rememberCourse, switchCourse } from "./course";
import { AppHeader } from "./features/app/AppHeader";
import { useKidsQueries, useTrainingDueQuery } from "./features/app/useKidsQueries";
import { useSpeechPermission } from "./features/app/useSpeechPermission";
import { MarketGame } from "./features/lesson/games/MarketGame";
import { MemoryPavilion } from "./features/lesson/games/MemoryPavilion";
import { SayGame } from "./features/lesson/games/SayGame";
import { LessonRoom } from "./features/lesson/LessonRoom";
import { RoundStars } from "./features/lesson/RoundStars";
import { type DoneStats, useLessonSession } from "./features/lesson/useLessonSession";
import { OnboardingView } from "./features/onboarding/OnboardingView";
import { ConfirmDialog } from "./features/parent/ConfirmDialog";
import { ParentView } from "./features/parent/ParentView";
import { LearnPathView } from "./features/path/LearnPathView";
import { questionPosition, restartStation, resumeStation } from "./features/path/nextVisit";
import { useLessonReturn } from "./features/path/useLessonReturn";
import { Hero } from "./features/profile/Hero";
import { dayKey, journeyTopics } from "./features/profile/journey";
import { LearnerSetup } from "./features/profile/LearnerSetup";
import { forgetLearning } from "./features/profile/learningSync";
import {
  biography,
  forgetLearner,
  type Learner,
  loadLearner,
  saveLearner,
  type Theme,
} from "./features/profile/profile";
import { useLearningPolicy } from "./features/profile/useLearningPolicy";
import { QuestsView } from "./features/quests/QuestsView";
import { PracticeResult } from "./features/reward/PracticeResult";
import { RewardScene } from "./features/reward/RewardScene";
import { TrainingDeck } from "./features/training/TrainingDeck";
import { VocabView } from "./features/vocab/VocabView";
import { currentLocale, subscribeLocale, translate } from "./i18n";
import { IconDrop, IconNext, IconPath, IconPlay } from "./icons";
import { playTone, stopSpeech } from "./sound";
import { toggleMuted, uiStore } from "./ui-store";

type Tab = "learn" | "quests" | "vocab" | "parent";
type Mode = "onboard" | "shell" | "lesson" | "training" | "recall" | "market" | "memory" | "say" | "done" | "paywall";

export function App({ welcome }: { welcome: boolean }) {
  const WELCOME_KEY = course === "ru" ? "tilchi_kids_welcome_ru" : "tilchi_kids_age_group";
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
  const [copiedReport, setCopiedReport] = useState(false);
  const [trainingCards, setTrainingCards] = useState<TrainingCard[]>([]);
  const [doneStats, setDoneStats] = useState<DoneStats | null>(null);

  // Parent & learner setup state
  const [setup, setSetup] = useState(false);
  const [preview, setPreview] = useState<Theme>();
  const [personal, setPersonal] = useState<{ owner: string; value?: Learner }>();
  const deckId = useRef("");
  const [childInput, setChildInput] = useState("");
  const [goalInput, setGoalInput] = useState(15);
  const [parentNotice, setParentNotice] = useState<string | null>(null);

  // TanStack Queries
  const { pathQuery, vocabQuery, invalidateAll, invalidateParentTab, prefetchVocabulary } = useKidsQueries({
    tab,
    mode,
  });

  const owner = pathQuery.data?.profile.id.replace(/:ru$/, "") ?? "";
  const { speechAllowed, changeSpeech } = useSpeechPermission(owner);
  const learner = useMemo(() => (personal?.owner === owner ? personal.value : loadLearner(owner)), [owner, personal]);
  const learning = useLearningPolicy({
    ownerId: owner,
    learner,
    snapshot: pathQuery.data,
    practiceDays: pathQuery.data?.profile.weeklyDays,
    onLearner: (value) => setPersonal({ owner, value }),
  });

  const trainingDueQuery = useTrainingDueQuery({
    enabled: mode === "shell" && (tab === "learn" || tab === "quests"),
    roundSize: learning.policy.roundSize,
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

  const rememberWelcome = useCallback(() => {
    rememberCourse();
    try {
      window.localStorage.setItem(WELCOME_KEY, "seen");
    } catch {
      // Ignore storage errors
    }
  }, [WELCOME_KEY]);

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
      await invalidateAll();
      setDoneStats({ xpEarned: res.xpEarned });
      setMode("done");
    },
    onError: () => setErrorMsg("Natijani saqlab boʻlmadi."),
  });

  const singleSpeechReviewMut = useMutation({
    mutationFn: (vars: { wordId: string; rating: ReviewRating }) => kidsApi.submitTrainingReview([vars]),
    onSuccess: () => {
      void invalidateAll();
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
      await invalidateAll();
      setParentNotice("Saqlandi.");
    },
    onError: () => setErrorMsg("Sozlamalarni saqlab boʻlmadi."),
  });

  const appMutationsBusy =
    startTrainingMut.isPending ||
    submitTrainingMut.isPending ||
    logoutMut.isPending ||
    deleteMut.isPending ||
    settingsMut.isPending;

  const handleClearSelectedMapTopic = useCallback(() => setSelectedMapTopic(undefined), []);
  const handleEnterLesson = useCallback(() => setMode("lesson"), []);
  const handlePaywall = useCallback(() => setMode("paywall"), []);
  const handleCompleteLesson = useCallback((stats: DoneStats) => {
    setDoneStats(stats);
    setMode("done");
  }, []);

  const session = useLessonSession({
    active: mode === "lesson",
    muted,
    ageBand: learning.ageBand,
    autoSpeak: learning.policy.autoSpeak,
    progressKey,
    vocab,
    externalBusy: appMutationsBusy,
    onEnterLesson: handleEnterLesson,
    onCompleteLesson: handleCompleteLesson,
    onPaywall: handlePaywall,
    onError: setErrorMsg,
    onClearSelectedMapTopic: handleClearSelectedMapTopic,
    onRememberWelcome: rememberWelcome,
    onInvalidateKids: invalidateAll,
    onPrefetchVocabulary: prefetchVocabulary,
  });

  const busy = appMutationsBusy || session.lessonBusy;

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
    if (nextTab === "parent") invalidateParentTab();
    setTab(nextTab);
    setMode("shell");
    window.scrollTo(0, 0);
  }

  function beginJourney(value?: Learner) {
    const topics = journeyTopics(pathQuery.data?.topics ?? [], value);
    const pending = resumeStation(topics, progressKey ? readCheckpoint(progressKey) : undefined);
    const first = topics.flatMap((topic) => topic.lessons).find((entry) => !entry.completed);
    session.startLesson(pending?.id ?? first?.id ?? "colors-1");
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
          if (ready) session.startLesson(ready.id);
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

  if (mode === "lesson" && session.lesson && session.currentItem) {
    return (
      <LessonRoom
        t={t}
        lesson={session.lesson}
        currentItem={session.currentItem}
        step={session.step}
        totalSteps={session.totalSteps}
        inReview={session.inReview}
        hudMode={learning.policy.hudMode}
        optionalTimerEnabled={learning.policy.optionalTimerEnabled}
        combo={session.combo}
        roundDrops={session.roundDrops}
        needsRetry={session.needsRetry}
        checking={session.checking}
        openedCheckpoints={session.openedCheckpoints}
        busy={busy}
        muted={muted}
        errorMsg={errorMsg}
        vocab={vocab}
        audioFallback={
          muted && session.currentItem.type === "listen_pick" ? session.currentItem.speakText : session.audioFallback
        }
        hintText={session.hintText}
        modelAnswer={session.modelAnswer}
        checkResult={session.checkResult}
        selectedChoice={session.selectedChoice}
        builtLetters={session.builtLetters}
        sentenceIndices={session.sentenceIndices}
        selectedEn={session.selectedEn}
        matchedIds={session.matchedIds}
        questionRef={session.questionRef}
        onExit={() => {
          session.cancelPendingSpeech();
          setMode("shell");
        }}
        onToggleMute={() => toggleMuted()}
        onPlayPrompt={session.playPrompt}
        onSelectChoice={session.checkCurrentAnswer}
        onAddLetter={session.addLetter}
        onRemoveLetterAt={session.removeLetterAt}
        onAddSentenceWord={session.addSentenceWord}
        onRemoveSentenceWordAt={session.removeSentenceWordAt}
        onClearSentenceWords={session.clearSentenceWords}
        onPairPick={session.handlePairPick}
        onMemoryMistake={session.markPairMistake}
        onMemorySolved={session.handleMemorySolved}
        onHint={session.handleHint}
        onDontKnow={session.handleDontKnow}
        onCheck={() => session.checkCurrentAnswer()}
        onNext={session.goNext}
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
        lesson={session.lesson ?? undefined}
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
              onClick={() => session.startLesson(next.id)}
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
        {doneStats.stars && session.lesson && profile && doneStats.practice?.lessonId === session.lesson.id ? (
          <PracticeResult
            lesson={session.lesson}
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
      <AppHeader
        tab={tab}
        inShell={mode === "shell"}
        course={course}
        busy={busy}
        muted={muted}
        t={t}
        onOpenTab={openTab}
        onOpenParentTab={() => {
          setParentNotice(null);
          setCopiedReport(false);
          openTab("parent");
        }}
        onCourseChange={(nextCourse) => {
          if (
            tab === "parent" &&
            data?.signedIn &&
            profile &&
            (childInput !== profile.childName || goalInput !== profile.dailyGoalMin)
          ) {
            setPendingCourse({ course: nextCourse, section: tab });
            return;
          }
          switchCourse(nextCourse, tab);
        }}
        onToggleMuted={() => toggleMuted()}
      />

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
            onStartLesson={session.startLesson}
            onStartBoss={session.startBoss}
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
            onStartLesson={session.startLesson}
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
