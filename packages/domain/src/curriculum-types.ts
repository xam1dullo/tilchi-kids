export type GameType =
  | "learn_card"
  | "picture_pick"
  | "listen_pick"
  | "match_pair"
  | "word_build"
  | "sentence_build"
  | "memory_match";

export type ChoiceOption = {
  id: string;
  label: string;
  visual: string;
  speakText: string;
};

export type MatchPair = {
  id: string;
  en: string;
  uz: string;
  visual: string;
};

export type VocabWord = {
  id: string;
  en: string;
  uz: string;
  phoneticUz: string;
  exampleEn: string;
  exampleUz: string;
  visual: string;
  topicId: string;
  difficulty?: 1 | 2 | 3;
  tags?: string[];
  imageUrl?: string | null;
  audioEnUrl?: string | null;
  sentenceAudioEnUrl?: string | null;
};

export type GameItem =
  | {
      id: string;
      wordId: string;
      type: "learn_card";
      promptUz: string;
      wordEn: string;
      wordUz: string;
      phoneticUz: string;
      exampleEn: string;
      exampleUz: string;
      visual: string;
    }
  | {
      id: string;
      wordId: string;
      type: "picture_pick";
      promptUz: string;
      targetEn: string;
      options: ChoiceOption[];
      correctOptionId: string;
    }
  | {
      id: string;
      wordId: string;
      type: "listen_pick";
      promptUz: string;
      speakText: string;
      hintUz?: string;
      options: ChoiceOption[];
      review?: { speakText: string; options: ChoiceOption[] };
      correctOptionId: string;
    }
  | {
      id: string;
      wordId: string;
      type: "match_pair";
      promptUz: string;
      pairs: MatchPair[];
    }
  | {
      id: string;
      wordId: string;
      type: "word_build";
      promptUz: string;
      hintUz: string;
      visual: string;
      targetWord: string;
      letters: string[];
    }
  | {
      id: string;
      wordId: string;
      type: "sentence_build";
      promptUz: string;
      hintUz: string;
      visual: string;
      targetSentence: string;
      words: string[];
    }
  | {
      id: string;
      wordId: string;
      type: "memory_match";
      promptUz: string;
      pairs: MatchPair[];
    };

export type Lesson = {
  id: string;
  topicId: string;
  order: number;
  titleUz: string;
  gameType: GameType;
  items: GameItem[];
};

export type Topic = {
  id: string;
  order: number;
  titleUz: string;
  titleEn: string;
  descriptionUz: string;
  artUrl: string;
  lessons: Lesson[];
};

export type CurriculumBank = {
  topics: Topic[];
  vocabulary: VocabWord[];
};
