import { parseAgeBand, parseStage, type AgeBand, type ProgressionStage } from "./policy";

export const SNAPSHOT_SCHEMA_VERSION = 1;

export type LearningFields = {
  schemaVersion: number;
  ageBand?: AgeBand;
  progressionStage?: ProgressionStage;
};

export type NormalizedSnapshot = LearningFields & Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// One boundary for D1 JSON and localStorage. Legacy rows keep every other
// field. Invalid age or stage is dropped instead of being guessed.
export function normalizeSnapshot(input: unknown): NormalizedSnapshot {
  const next: Record<string, unknown> = { schemaVersion: SNAPSHOT_SCHEMA_VERSION };
  if (!isRecord(input)) return next as NormalizedSnapshot;
  for (const key of Object.keys(input)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    if (key === "schemaVersion" || key === "ageBand" || key === "progressionStage") continue;
    next[key] = input[key];
  }
  const ageBand = parseAgeBand(input.ageBand);
  const progressionStage = parseStage(input.progressionStage);
  if (ageBand) next.ageBand = ageBand;
  if (progressionStage) next.progressionStage = progressionStage;
  return next as NormalizedSnapshot;
}

export function withLearningFields(
  snapshot: unknown,
  fields: { ageBand?: AgeBand; progressionStage?: ProgressionStage },
): NormalizedSnapshot {
  const base = isRecord(snapshot) ? snapshot : {};
  return normalizeSnapshot({
    ...base,
    ageBand: fields.ageBand,
    progressionStage: fields.progressionStage,
  });
}
