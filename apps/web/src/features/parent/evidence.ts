import type { PathResponse, VocabEntry } from "../../api";
import type { Checkpoint } from "../../checkpoint";

export type TopicMasteryRow = {
  id: string;
  titleUz: string;
  completedLessons: number;
  totalLessons: number;
  learnedWords: number;
  totalWords: number;
  mastered: boolean;
  pct: number;
};

export type IndependentAccuracy = {
  independent: number;
  assisted: number;
  missed: number;
  total: number;
  ratePct: number | null;
};

export type NextParentStep =
  | { kind: "resume"; lessonTitleUz: string }
  | { kind: "review_words"; words: VocabEntry[] }
  | { kind: "next_lesson"; topicTitleUz: string; lessonTitleUz: string }
  | { kind: "all_done"; learnedCount: number; topicCount: number }
  | { kind: "start_first" };

export type LearningEvidenceData = {
  topicRows: TopicMasteryRow[];
  visibleTopics: TopicMasteryRow[];
  masteredTopicCount: number;
  totalTopics: number;
  accuracy: IndependentAccuracy;
  weakWords: VocabEntry[];
  totalWeakWordCount: number;
  nextStep: NextParentStep;
};

function computeAccuracy(profile: PathResponse["profile"]): IndependentAccuracy {
  const days = profile.weeklyDays ?? [];
  let independent = 0;
  let assisted = 0;
  let missed = 0;
  for (const row of days) {
    independent += row.independent;
    assisted += row.assisted;
    missed += row.missed;
  }
  let total = independent + assisted + missed;

  if (total === 0 && profile.lastPractice) {
    independent = profile.lastPractice.independent;
    assisted = profile.lastPractice.assisted;
    missed = profile.lastPractice.missed;
    total = independent + assisted + missed;
  }

  return {
    independent,
    assisted,
    missed,
    total,
    ratePct: total > 0 ? Math.round((independent / total) * 100) : null,
  };
}

export function buildLearningEvidence(
  data: PathResponse,
  vocab: VocabEntry[],
  checkpoint?: Checkpoint,
): LearningEvidenceData {
  const { profile, topics } = data;
  const completedSet = new Set(profile.completedLessonIds);
  const mistakeSet = new Set(profile.mistakeWordIds);

  const wordsByTopic = new Map<string, VocabEntry[]>();
  for (const word of vocab) {
    const list = wordsByTopic.get(word.topicId);
    if (list) {
      list.push(word);
    } else {
      wordsByTopic.set(word.topicId, [word]);
    }
  }

  const topicRows: TopicMasteryRow[] = topics.map((topic) => {
    const totalLessons = topic.lessons.length;
    const completedLessons = topic.lessons.filter(
      (lesson) => lesson.completed || completedSet.has(lesson.id),
    ).length;
    const topicVocab = wordsByTopic.get(topic.id) ?? [];
    const totalWords = topicVocab.length;
    const learnedWords = topicVocab.filter((word) => word.learned).length;
    const mastered = totalLessons > 0 && completedLessons === totalLessons;
    const pct =
      totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : totalWords > 0
          ? Math.round((learnedWords / totalWords) * 100)
          : 0;
    return {
      id: topic.id,
      titleUz: topic.titleUz,
      completedLessons,
      totalLessons,
      learnedWords,
      totalWords,
      mastered,
      pct,
    };
  });

  const started = topicRows.filter((row) => row.completedLessons > 0 || row.learnedWords > 0);
  const inProgress = started.filter((row) => !row.mastered);
  const recentlyMastered = started.filter((row) => row.mastered).slice(-3);
  const orderedStarted = [...inProgress, ...recentlyMastered];
  const nextUnstarted = topicRows.find((row) => row.completedLessons === 0 && row.learnedWords === 0);
  let visibleTopics: TopicMasteryRow[];
  if (orderedStarted.length > 0) {
    visibleTopics = nextUnstarted
      ? [...orderedStarted.slice(0, 3), nextUnstarted]
      : orderedStarted.slice(0, 4);
  } else {
    visibleTopics = [];
  }

  const allWeakWords = vocab.filter((word) => word.needsReview || mistakeSet.has(word.id));
  const weakWords = allWeakWords.slice(0, 3);

  const pausedTopic =
    checkpoint &&
    topics.find(
      (topic) =>
        topic.lessons.some((lesson) => lesson.id === checkpoint.lessonId) ||
        `boss:${topic.id}` === checkpoint.lessonId,
    );
  const pausedLesson =
    pausedTopic?.lessons.find((lesson) => lesson.id === checkpoint?.lessonId)?.titleUz ??
    (pausedTopic ? `${pausedTopic.titleUz} · Yakuniy sinov` : "");

  let nextStep: NextParentStep;
  if (checkpoint && pausedLesson) {
    nextStep = { kind: "resume", lessonTitleUz: pausedLesson };
  } else if (weakWords.length > 0) {
    nextStep = { kind: "review_words", words: weakWords };
  } else {
    let foundNext: { topicTitleUz: string; lessonTitleUz: string } | undefined;
    for (const topic of topics) {
      const lesson = topic.lessons.find((item) => !item.completed && !completedSet.has(item.id));
      if (lesson) {
        foundNext = { topicTitleUz: topic.titleUz, lessonTitleUz: lesson.titleUz };
        break;
      }
    }
    if (foundNext) {
      nextStep = { kind: "next_lesson", ...foundNext };
    } else if (topics.length > 0) {
      nextStep = {
        kind: "all_done",
        learnedCount: vocab.filter((word) => word.learned).length,
        topicCount: topics.length,
      };
    } else {
      nextStep = { kind: "start_first" };
    }
  }

  return {
    topicRows,
    visibleTopics,
    masteredTopicCount: topicRows.filter((row) => row.mastered).length,
    totalTopics: topicRows.length,
    accuracy: computeAccuracy(profile),
    weakWords,
    totalWeakWordCount: allWeakWords.length,
    nextStep,
  };
}
