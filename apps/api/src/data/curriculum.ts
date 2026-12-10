import type { Topic, VocabWord } from "./curriculum-types";
import { CORE_TOPICS, CORE_VOCABULARY } from "./topics/core-topics";
import { EVERYDAY_TOPICS, EVERYDAY_VOCABULARY } from "./topics/everyday-topics";
import { WORLD_TOPICS, WORLD_VOCABULARY } from "./topics/world-topics";
import { EXPLORER_TOPICS, EXPLORER_VOCABULARY } from "./topics/explorer-topics";

export type {
  ChoiceOption,
  CurriculumBank,
  GameItem,
  GameType,
  Lesson,
  MatchPair,
  Topic,
  VocabWord,
} from "./curriculum-types";

export const VOCABULARY: VocabWord[] = [
  ...CORE_VOCABULARY,
  ...EVERYDAY_VOCABULARY,
  ...WORLD_VOCABULARY,
  ...EXPLORER_VOCABULARY,
];

export const CURRICULUM: Topic[] = [
  ...CORE_TOPICS,
  ...EVERYDAY_TOPICS,
  ...WORLD_TOPICS,
  ...EXPLORER_TOPICS,
];
