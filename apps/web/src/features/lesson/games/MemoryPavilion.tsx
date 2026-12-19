import { Hero } from "../../profile/Hero";
import type { HeroId } from "../../profile/profile";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { kidsApi, type GameItem, type PathResponse, type VocabEntry } from "../../../api";
import { IconButton } from "../../../components/IconButton";
import { IconCheck, IconClose, IconPath, IconSpeaker, IconSpeakerOff } from "../../../icons";
import { playTone, stopSpeech } from "../../../sound";
import { MemoryMatchGame } from "./MemoryMatchGame";

type Props = {
  heroId?: HeroId;
  t: (text: string) => string;
  words: VocabEntry[];
  topicId: string;
  topicName: string;
  initialBest: number;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
};

export function MemoryPavilion({ heroId = "owl", t, words, topicId, topicName, initialBest, muted, onToggleMute, onExit }: Props) {
  const queryClient = useQueryClient();
  const [round, setRound] = useState(() => Math.max(0, Math.min(initialBest - 2, 2)));
  const [solved, setSolved] = useState(false);

  const item = useMemo<Extract<GameItem, { type: "memory_match" }>>(() => {
    const start = (round * 3) % words.length;
    const length = Math.min(3 + round, 5, words.length);
    const pairs = Array.from({ length }, (_, offset) => words[(start + offset) % words.length])
      .filter((word) => word !== undefined)
      .map((word) => ({ id: word.id, en: word.en, uz: word.uz, visual: word.visual }));
    return {
      id: `pavilion-${round}`,
      wordId: pairs[0]?.id ?? "",
      type: "memory_match",
      promptUz: "Juftini top",
      pairs,
    };
  }, [round, words]);

  const saveRound = useMutation({
    mutationFn: (pairs: number) => kidsApi.saveMemoryRound(topicId, pairs),
    onSuccess: ({ best }) => {
      queryClient.setQueryData<PathResponse>(["kids", "path"], (path) => {
        if (!path) return path;
        const recorded = path.profile.bestMemoryPairs ?? {};
        return {
          ...path,
          profile: { ...path.profile, bestMemoryPairs: { ...recorded, [topicId]: best } },
        };
      });
      void queryClient.invalidateQueries({ queryKey: ["kids"] });
    },
  });

  useEffect(() => () => stopSpeech(), []);

  return (
    <main className="lesson-stage play-arena study-game memory-pavilion">
      <header className="lesson-header">
        <IconButton label={t("Chiqish")} disabled={saveRound.isPending} onClick={onExit}>
          <IconClose />
        </IconButton>
        <strong>{t(topicName)}</strong>
        <IconButton label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")} aria-pressed={muted} onClick={onToggleMute}>
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </IconButton>
      </header>
      <section className="pavilion-table">
        <h1>{t("Juftini top")}</h1>
        <div className="tilchi-dialogue">
          <Hero id={heroId} size={48} interactive label={t("Qahramon bilan salomlash")} onTap={() => playTone("tap", muted)} />
          <p>{t(solved ? "Hamma juftlikni topding!" : "Karta och. Soʻzni eshit va mos rasmni top.")}</p>
        </div>
        <MemoryMatchGame
          key={item.id}
          t={t}
          item={item}
          disabled={solved}
          muted={muted}
          vocab={words}
          onSolved={() => {
            playTone("win", muted);
            setSolved(true);
            saveRound.mutate(item.pairs.length);
          }}
        />
        {saveRound.isPending && (
          <p className="memory-score" role="status">
            {t("Natija saqlanyapti…")}
          </p>
        )}
        {saveRound.isError && (
          <div className="memory-score" role="alert">
            <p>{t("Natija saqlanmadi.")}</p>
            <button type="button" className="btn btn-surface" onClick={() => saveRound.mutate(item.pairs.length)}>
              {t("Qayta saqlash")}
            </button>
          </div>
        )}
        {solved && saveRound.isSuccess && (
          <div className="pavilion-actions">
            <button
              type="button"
              className="btn btn-green"
              onClick={() => {
                saveRound.reset();
                setSolved(false);
                setRound((value) => value + 1);
              }}
            >
              <IconCheck size={20} />
              {t("Yangi kartalar")}
            </button>
            <button type="button" className="btn btn-surface" onClick={onExit}>
              <IconPath size={20} />
              {t("Xaritaga qaytish")}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
