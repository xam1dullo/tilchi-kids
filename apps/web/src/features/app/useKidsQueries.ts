import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { kidsApi } from "../../api";
import { setProgressRefresher } from "../../progress-queue";

export const kidsQueryKeys = {
  all: ["kids"] as const,
  path: ["kids", "path"] as const,
  vocabulary: ["kids", "vocabulary"] as const,
  trainingDue: (roundSize: number) => ["kids", "training-due", roundSize] as const,
};

export function useKidsQueries({
  tab,
  mode,
}: {
  tab: "learn" | "quests" | "vocab" | "parent";
  mode: string;
}) {
  const queryClient = useQueryClient();

  // Before retrying a write that lost the revision race, refresh cached progress.
  useEffect(() => {
    setProgressRefresher(() => queryClient.invalidateQueries({ queryKey: kidsQueryKeys.all }));
    return () => setProgressRefresher(undefined);
  }, [queryClient]);

  const pathQuery = useQuery({
    queryKey: kidsQueryKeys.path,
    queryFn: kidsApi.getPath,
    refetchOnWindowFocus: tab === "parent",
  });

  const vocabQuery = useQuery({
    queryKey: kidsQueryKeys.vocabulary,
    queryFn: kidsApi.getVocabulary,
    enabled: mode !== "onboard",
    refetchOnWindowFocus: tab === "parent",
  });

  const invalidateAll = useCallback(
    () => queryClient.invalidateQueries({ queryKey: kidsQueryKeys.all }),
    [queryClient],
  );

  const invalidateParentTab = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: kidsQueryKeys.path });
    void queryClient.invalidateQueries({ queryKey: kidsQueryKeys.vocabulary });
  }, [queryClient]);

  const prefetchVocabulary = useCallback(() => {
    void queryClient.prefetchQuery({ queryKey: kidsQueryKeys.vocabulary, queryFn: kidsApi.getVocabulary });
  }, [queryClient]);

  return {
    pathQuery,
    vocabQuery,
    invalidateAll,
    invalidateParentTab,
    prefetchVocabulary,
  };
}

export function useTrainingDueQuery({
  enabled,
  roundSize,
}: {
  enabled: boolean;
  roundSize: number;
}) {
  return useQuery({
    queryKey: kidsQueryKeys.trainingDue(roundSize),
    enabled,
    queryFn: () => kidsApi.getTrainingCards(undefined, roundSize),
  });
}
