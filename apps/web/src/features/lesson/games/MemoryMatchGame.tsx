import { IconStar } from "../../../icons";
import { shuffled } from "./shuffled";
import { course } from "../../../course";
import { useEffect, useRef, useState } from "react";
import type { GameItem, VocabEntry } from "../../../api";
import { WordVisual } from "../../../components/WordVisual";
import { playTone, speakEnglish } from "../../../sound";

type MemoryItem = Extract<GameItem, { type: "memory_match" }>;

type MemoryCard = {
  cardId: string;
  pairId: string;
  side: "en" | "uz";
  label: string;
  visual?: string;
  speakText?: string;
};

type Props = {
  t: (text: string) => string;
  item: MemoryItem;
  disabled: boolean;
  muted: boolean;
  onMistake?: () => void;
  onSolved: (hadMistake: boolean) => void;
  saveFailed?: boolean;
  vocab?: VocabEntry[];
};

export function MemoryMatchGame({
  t,
  item,
  disabled,
  muted,
  onSolved, onMistake,
  saveFailed,
  vocab,
}: Props) {
  const [cards] = useState<MemoryCard[]>(() => {
    const raw: MemoryCard[] = [];
    for (const pair of item.pairs) {
      raw.push({
        cardId: `en-${pair.id}`,
        pairId: pair.id,
        side: "en",
        label: pair.en,
        speakText: pair.en,
      });
      raw.push({
        cardId: `uz-${pair.id}`,
        pairId: pair.id,
        side: "uz",
        label: pair.uz,
        visual: pair.visual,
      });
    }
    return shuffled(raw);
  });

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const hadMistakeRef = useRef(false);
  const solvedRef = useRef(false);
  const flipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (flipTimer.current) clearTimeout(flipTimer.current);
  }, []);

  function handleFlip(card: MemoryCard) {
    if (disabled || locked || solvedRef.current) return;
    if (matchedPairIds.includes(card.pairId) || flippedIds.includes(card.cardId)) return;

    if (card.speakText && !muted) {
      const normalized = card.speakText.trim().toLowerCase();
      const audioUrl = vocab?.find((w) => w.en.trim().toLowerCase() === normalized)?.audioEnUrl;
      speakEnglish(card.speakText, false, undefined, audioUrl);
    }

    const nextFlipped = [...flippedIds, card.cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length < 2) return;

    const first = cards.find((c) => c.cardId === nextFlipped[0]);
    const second = card;
    if (!first) return;

    if (first.pairId === second.pairId && first.side !== second.side) {
      playTone("ok", muted);
      const nextMatched = [...matchedPairIds, first.pairId];
      setMatchedPairIds(nextMatched);
      setFlippedIds([]);
      if (nextMatched.length === item.pairs.length) {
        solvedRef.current = true;
        onSolved(hadMistakeRef.current);
      }
    } else {
      hadMistakeRef.current = true;
      onMistake?.();
      playTone("bad", muted);
      setLocked(true);
      flipTimer.current = setTimeout(() => {
        setFlippedIds([]);
        setLocked(false);
        flipTimer.current = null;
      }, 750);
    }
  }

  return (
    <div className="memory-board">
      <div className="memory-score" role="status">
        <strong>{matchedPairIds.length}/{item.pairs.length} {t("juftlik")}</strong>
        {locked && <span>{t("Boshqa juftlikni sinab koʻr.")}</span>}
      </div>
      {saveFailed && matchedPairIds.length === item.pairs.length && (
        <button type="button" className="btn btn-green" disabled={disabled} onClick={() => onSolved(hadMistakeRef.current)}>
          {t("Qayta saqlash")}
        </button>
      )}
      <div className="memory-grid" data-pairs={item.pairs.length} role="group" aria-label={t("Xotira kartochkalari")}>
        {cards.map((card, index) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isOpen = isMatched || flippedIds.includes(card.cardId);
          return (
            <button
              key={card.cardId}
              type="button"
              disabled={disabled || isMatched}
              aria-disabled={locked || undefined}
              aria-label={!isOpen ? t(`Yopiq karta ${index + 1}`) : undefined}
              aria-pressed={isOpen}
              className={`memory-card ${isMatched ? "memory-card-done" : isOpen ? "memory-card-open" : ""}`}
              onClick={() => handleFlip(card)}
            >
              {isOpen ? (
                <>
                  {card.visual && (
                    <span className="visual-lg">
                      <WordVisual visual={card.visual} />
                    </span>
                  )}
                  <span lang={card.side === "en" ? course : undefined}>
                    {card.side === "en" ? card.label : t(card.label)}
                  </span>
                </>
              ) : (
                <span className="memory-back" aria-hidden="true"><IconStar filled size={40} /></span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
