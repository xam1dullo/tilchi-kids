// Pure learning policy. No React, DOM, storage, or D1.

export const AGE_BANDS = ["6-7", "8-9", "10+"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const PROGRESSION_STAGES = [1, 2, 3] as const;
export type ProgressionStage = (typeof PROGRESSION_STAGES)[number];

export const LEARNING_GAMES = [
  "learn_card",
  "picture_pick",
  "listen_pick",
  "match_pair",
  "word_build",
  "sentence_build",
  "memory_match",
] as const;
export type LearningGame = (typeof LEARNING_GAMES)[number];

export type HudMode = "minimal" | "standard" | "full";
export type DifficultyCap = 1 | 2 | 3;

export type LearningPolicy = {
  ageBand: AgeBand;
  stage: ProgressionStage;
  allowedGames: readonly LearningGame[];
  maxOptions: number;
  roundSize: number;
  autoSpeak: boolean;
  hudMode: HudMode;
  optionalTimerEnabled: boolean;
  difficultyCap: DifficultyCap;
};

export type ProgressionStats = {
  stage?: unknown;
  /** Days with at least one completed practice. Calendar gaps do not count. */
  activePlayDays?: unknown;
  /** Fraction 0–1, or a percent 2–100. Omitted means there is no evidence yet. */
  recentAccuracy?: unknown;
};

const DASHES = /[\u2010\u2011\u2012\u2013\u2014\u2212]/g;
const BAND_SET = new Set<string>(AGE_BANDS);

const young = ["learn_card", "picture_pick", "listen_pick"] as const;
const match = [...young, "match_pair"] as const;
const build = [...match, "word_build", "memory_match"] as const;
const all = [...build, "sentence_build"] as const;

// Round size stays at the researched session cap (5 / 8 / 12). Stage ramps the
// challenge inside that cap: fewer choices, simpler games, then a wider set.
const TABLE: Record<AgeBand, Record<ProgressionStage, Omit<LearningPolicy, "ageBand" | "stage">>> = {
  "6-7": {
    1: { allowedGames: young, maxOptions: 2, roundSize: 5, autoSpeak: true, hudMode: "minimal", optionalTimerEnabled: false, difficultyCap: 1 },
    2: { allowedGames: match, maxOptions: 3, roundSize: 5, autoSpeak: true, hudMode: "minimal", optionalTimerEnabled: false, difficultyCap: 1 },
    3: { allowedGames: [...match, "memory_match"], maxOptions: 3, roundSize: 5, autoSpeak: true, hudMode: "minimal", optionalTimerEnabled: false, difficultyCap: 2 },
  },
  "8-9": {
    1: { allowedGames: match, maxOptions: 3, roundSize: 8, autoSpeak: true, hudMode: "standard", optionalTimerEnabled: false, difficultyCap: 2 },
    2: { allowedGames: [...match, "word_build"], maxOptions: 3, roundSize: 8, autoSpeak: false, hudMode: "standard", optionalTimerEnabled: false, difficultyCap: 2 },
    3: { allowedGames: build, maxOptions: 4, roundSize: 8, autoSpeak: false, hudMode: "standard", optionalTimerEnabled: false, difficultyCap: 3 },
  },
  "10+": {
    1: { allowedGames: build, maxOptions: 3, roundSize: 12, autoSpeak: false, hudMode: "full", optionalTimerEnabled: false, difficultyCap: 2 },
    2: { allowedGames: all, maxOptions: 4, roundSize: 12, autoSpeak: false, hudMode: "full", optionalTimerEnabled: true, difficultyCap: 3 },
    3: { allowedGames: all, maxOptions: 4, roundSize: 12, autoSpeak: false, hudMode: "full", optionalTimerEnabled: true, difficultyCap: 3 },
  },
};

const FLOW_ACCURACY = 0.8;
const SAFETY_ACCURACY = 0.65;
const DAYS_TO_ADVANCE: Record<ProgressionStage, number> = { 1: 3, 2: 6, 3: Number.POSITIVE_INFINITY };

export function parseAgeBand(value: unknown): AgeBand | undefined {
  if (typeof value !== "string") return;
  const folded = value.trim().replace(DASHES, "-");
  return BAND_SET.has(folded) ? folded as AgeBand : undefined;
}

export function normalizeAgeBand(value: unknown): AgeBand {
  return parseAgeBand(value) ?? "8-9";
}

export function parseStage(value: unknown): ProgressionStage | undefined {
  return value === 1 || value === 2 || value === 3 ? value : undefined;
}

export function normalizeStage(value: unknown): ProgressionStage {
  return parseStage(value) ?? 1;
}

/** Passport storage still uses the en dash the profile picker was shipped with. */
export function ageBandToProfileAge(band: AgeBand): string {
  if (band === "6-7") return "6\u20137";
  if (band === "8-9") return "8\u20139";
  return "10+";
}

export function getLearningPolicy(ageBand: unknown, stage: unknown): LearningPolicy {
  const band = normalizeAgeBand(ageBand);
  const step = normalizeStage(stage);
  const row = TABLE[band][step];
  return {
    ageBand: band,
    stage: step,
    allowedGames: [...row.allowedGames],
    maxOptions: row.maxOptions,
    roundSize: row.roundSize,
    autoSpeak: row.autoSpeak,
    hudMode: row.hudMode,
    optionalTimerEnabled: row.optionalTimerEnabled,
    difficultyCap: row.difficultyCap,
  };
}

function wholeDays(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

function accuracyRatio(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) return;
  return value > 1 ? value / 100 : value;
}

export function computeNextStage(stats?: ProgressionStats | null): ProgressionStage {
  if (!stats || typeof stats !== "object") return 1;
  const stage = normalizeStage(stats.stage);
  const accuracy = accuracyRatio(stats.recentAccuracy);
  if (accuracy === undefined) return stage;
  if (accuracy < SAFETY_ACCURACY) return stage === 1 ? 1 : (stage - 1) as ProgressionStage;
  const days = wholeDays(stats.activePlayDays);
  if (stage < 3 && accuracy >= FLOW_ACCURACY && days >= DAYS_TO_ADVANCE[stage]) {
    return (stage + 1) as ProgressionStage;
  }
  return stage;
}

type DayCounts = {
  lessons?: unknown;
  independent?: unknown;
  assisted?: unknown;
  missed?: unknown;
};

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return value;
}

export function progressionStatsFromDays(stage: unknown, days: readonly DayCounts[] | undefined): ProgressionStats {
  let activePlayDays = 0;
  let asked = 0;
  let independent = 0;
  for (const day of days ?? []) {
    if (!day || typeof day !== "object") continue;
    if (count(day.lessons) > 0) activePlayDays += 1;
    const own = count(day.independent);
    independent += own;
    asked += own + count(day.assisted) + count(day.missed);
  }
  return {
    stage: normalizeStage(stage),
    activePlayDays,
    recentAccuracy: asked > 0 ? independent / asked : undefined,
  };
}
