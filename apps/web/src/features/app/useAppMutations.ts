import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { kidsApi, requestId, type ReviewRating, type TrainingCard } from "../../api";
import { clearDeviceProgress } from "../../checkpoint";
import { playTone } from "../../sound";
import type { DoneStats } from "../lesson/useLessonSession";
import { forgetLearning } from "../profile/learningSync";
import { forgetLearner } from "../profile/profile";

interface UseAppMutationsOptions {
  owner: string;
  muted: boolean;
  roundSize: number;
  excludeVocabTab: boolean;
  invalidateAll: () => Promise<void>;
  onOpenTraining: (cards: TrainingCard[]) => void;
  onCompleteTraining: (stats: DoneStats) => void;
  onError: (message: string | null) => void;
  onParentNotice: (message: string | null) => void;
}

export function useAppMutations({
  owner,
  muted,
  roundSize,
  excludeVocabTab,
  invalidateAll,
  onOpenTraining,
  onCompleteTraining,
  onError,
  onParentNotice,
}: UseAppMutationsOptions) {
  const deckId = useRef("");

  const startTrainingMut = useMutation({
    mutationFn: (topicId?: string) => kidsApi.getTrainingCards(topicId, roundSize, excludeVocabTab),
    onSuccess: ({ cards }) => {
      if (!cards.length) {
        onError("Takrorlash uchun hali soʻz yoʻq. Avval bitta bekatdan oʻt.");
        return;
      }
      deckId.current = requestId();
      onError(null);
      window.scrollTo(0, 0);
      onOpenTraining(cards);
    },
    onError: () => onError("Fleshkartalarni yuklab boʻlmadi."),
  });

  const submitTrainingMut = useMutation({
    mutationFn: (reviews: Array<{ wordId: string; rating: ReviewRating }>) =>
      kidsApi.submitTrainingReview(reviews, deckId.current),
    onSuccess: async (res) => {
      playTone("win", muted);
      await invalidateAll();
      onCompleteTraining({ xpEarned: res.xpEarned });
    },
    onError: () => onError("Natijani saqlab boʻlmadi."),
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
    onError: () => onParentNotice("Chiqib boʻlmadi. Qayta urinib koʻring."),
  });

  const deleteMut = useMutation({
    mutationFn: kidsApi.deleteAccount,
    onSuccess: () => {
      clearDeviceProgress(owner);
      forgetLearner(owner);
      forgetLearning();
      window.location.assign("/");
    },
    onError: () => onParentNotice("Maʼlumotlarni oʻchirib boʻlmadi. Qayta urinib koʻring."),
  });

  const settingsMut = useMutation({
    mutationFn: kidsApi.updateSettings,
    onSuccess: async () => {
      await invalidateAll();
      onParentNotice("Saqlandi.");
    },
    onError: () => onError("Sozlamalarni saqlab boʻlmadi."),
  });

  const appMutationsBusy =
    startTrainingMut.isPending ||
    submitTrainingMut.isPending ||
    logoutMut.isPending ||
    deleteMut.isPending ||
    settingsMut.isPending;

  return {
    startTrainingMut,
    submitTrainingMut,
    singleSpeechReviewMut,
    logoutMut,
    deleteMut,
    settingsMut,
    appMutationsBusy,
  };
}
