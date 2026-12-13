import { buildWakeUpRound, getLearningPolicy, type LearningPolicy, type WakeUpRound } from "@tilchi-kids/domain";
import type { ParentProfile, VocabEntry } from "../../api";

const DEFAULT_POLICY = getLearningPolicy("8-9", 1);

export function wakeUpPlan(
  profile: ParentProfile,
  vocab: VocabEntry[],
  now: number,
  policy: LearningPolicy = DEFAULT_POLICY,
  dueWordIds: readonly string[] = [],
): WakeUpRound<VocabEntry> {
  return buildWakeUpRound({
    lastLessonDay: profile.lastLessonDay,
    reviewWordIds: profile.lastPractice?.reviewWordIds,
    mistakeWordIds: profile.mistakeWordIds,
    dueWordIds,
    vocab,
    policy,
    nowMs: now,
  });
}

export function returnWords(profile: ParentProfile, vocab: VocabEntry[], now: number): VocabEntry[] {
  if (!profile.lastPractice) return [];
  const plan = buildWakeUpRound({
    lastLessonDay: profile.lastLessonDay,
    reviewWordIds: profile.lastPractice.reviewWordIds,
    mistakeWordIds: profile.mistakeWordIds,
    vocab,
    policy: DEFAULT_POLICY,
    nowMs: now,
  });
  return plan.reason === "returning_day" ? plan.words : [];
}
