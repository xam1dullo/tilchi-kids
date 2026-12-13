import {
  ageBandToProfileAge,
  computeNextStage,
  getLearningPolicy,
  normalizeSnapshot,
  parseAgeBand,
  progressionStatsFromDays,
  withLearningFields,
  type AgeBand,
  type LearningPolicy,
  type ProgressionStage,
} from "@tilchi-kids/domain";
import { defaultLearner, saveLearner, type Learner } from "./profile";

const STORAGE_KEY = "tilchi_kids_learning_v1";

export type DeviceLearning = {
  ageBand?: AgeBand;
  progressionStage?: ProgressionStage;
};

export type AlignedLearning = {
  ageBand: AgeBand;
  progressionStage: ProgressionStage;
  policy: LearningPolicy;
  ageWasChosen: boolean;
  shouldPersistStage: boolean;
};

type PracticeDay = {
  lessons?: number;
  independent?: number;
  assisted?: number;
  missed?: number;
};

function readRaw(): unknown {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

export function readDeviceLearning(): DeviceLearning {
  const normalized = normalizeSnapshot(readRaw());
  return {
    ageBand: normalized.ageBand,
    progressionStage: normalized.progressionStage,
  };
}

export function writeDeviceLearning(value: DeviceLearning): void {
  const normalized = normalizeSnapshot(value);
  const stored: DeviceLearning = {};
  if (normalized.ageBand) stored.ageBand = normalized.ageBand;
  if (normalized.progressionStage) stored.progressionStage = normalized.progressionStage;
  try {
    if (!stored.ageBand && !stored.progressionStage) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* The in-memory choice still applies for this visit. */
  }
}

export function forgetLearning(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Storage may be disabled. */
  }
}

export function alignLearning(input: {
  device?: unknown;
  learnerAge?: unknown;
  snapshot?: unknown;
  practiceDays?: readonly PracticeDay[];
}): AlignedLearning {
  const device = normalizeSnapshot(input.device);
  const snap = normalizeSnapshot(input.snapshot);
  const learnerBand = parseAgeBand(input.learnerAge);
  const chosen = device.ageBand ?? learnerBand ?? snap.ageBand;
  const storedStage = device.progressionStage ?? snap.progressionStage;
  const stats = progressionStatsFromDays(storedStage ?? 1, input.practiceDays);
  const progressionStage = computeNextStage(stats);
  const ageBand = chosen ?? "8-9";
  return {
    ageBand,
    progressionStage,
    policy: getLearningPolicy(ageBand, progressionStage),
    ageWasChosen: chosen !== undefined,
    shouldPersistStage: stats.recentAccuracy !== undefined || storedStage !== undefined,
  };
}

export function syncSnapshot(snapshot: unknown, aligned: AlignedLearning) {
  return withLearningFields(snapshot, {
    ageBand: aligned.ageWasChosen ? aligned.ageBand : undefined,
    progressionStage: aligned.shouldPersistStage ? aligned.progressionStage : undefined,
  });
}

export function learnerWithAge(learner: Learner | undefined, band: AgeBand): Learner {
  return { ...(learner ?? defaultLearner), age: ageBandToProfileAge(band) };
}

export function rememberLearnerAge(ownerId: string, learner: Learner | undefined, band: AgeBand): Learner {
  const next = learnerWithAge(learner, band);
  if (ownerId) saveLearner(ownerId, next);
  return next;
}
