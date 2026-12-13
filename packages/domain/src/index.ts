// Shared pure-TS learning domain. No React, DOM, storage, or D1.
export {
  AGE_BANDS,
  LEARNING_GAMES,
  PROGRESSION_STAGES,
  ageBandToProfileAge,
  computeNextStage,
  getLearningPolicy,
  normalizeAgeBand,
  normalizeStage,
  parseAgeBand,
  parseStage,
  progressionStatsFromDays,
  type AgeBand,
  type DifficultyCap,
  type HudMode,
  type LearningGame,
  type LearningPolicy,
  type ProgressionStage,
  type ProgressionStats,
} from "./policy";

export {
  SNAPSHOT_SCHEMA_VERSION,
  normalizeSnapshot,
  withLearningFields,
  type LearningFields,
  type NormalizedSnapshot,
} from "./snapshot";

export {
  CURRICULUM,
  VOCABULARY,
  type ChoiceOption,
  type CurriculumBank,
  type GameItem,
  type GameType,
  type Lesson,
  type MatchPair,
  type Topic,
  type VocabWord,
} from "./curriculum";
