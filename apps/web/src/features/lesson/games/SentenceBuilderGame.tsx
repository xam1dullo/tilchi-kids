import { course } from "../../../course";
import type { GameItem } from "../../../api";
import { WordVisual } from "../../../components/WordVisual";

type SentenceItem = Extract<GameItem, { type: "sentence_build" }>;

type Props = {
  t: (text: string) => string;
  item: SentenceItem;
  placedIndices: number[];
  disabled: boolean;
  onAddWord: (idx: number) => void;
  onRemoveWordAt: (pos: number) => void;
  onClear: () => void;
};

export function SentenceBuilderGame({
  t,
  item,
  placedIndices,
  disabled,
  onAddWord,
  onRemoveWordAt,
  onClear,
}: Props) {
  return (
    <>
      <div className="card">
        <div className="row">
          <span className="visual-lg">
            <WordVisual visual={item.visual} />
          </span>
          <h2>{t(item.hintUz)}</h2>
        </div>
      </div>

      <div className="sentence-tray" aria-label={t("Tanlangan soʻzlar")}>
        {placedIndices.length === 0 && (
          <span className="sentence-placeholder">
            {t("Soʻzlarni tartib bilan bosing...")}
          </span>
        )}
        {placedIndices.map((wordIdx, pos) => (
          <button
            key={`sent-slot-${pos}`}
            type="button"
            disabled={disabled}
            aria-label={`${item.words[wordIdx]}, ${t("olib tashlash")}`}
            className="word-chip word-chip-placed"
            onClick={() => onRemoveWordAt(pos)}
          >
            <span lang={course}>{item.words[wordIdx]}</span>
          </button>
        ))}
      </div>

      {placedIndices.length > 0 && !disabled && (
        <div className="row">
          <button
            type="button"
            className="btn btn-surface"
            onClick={onClear}
          >
            {t("Tozalash")}
          </button>
        </div>
      )}

      <div className="sentence-bank" aria-label={t("Soʻzlar banki")}>
        {item.words.map((word, idx) => {
          const used = placedIndices.includes(idx);
          return (
            <button
              key={`sent-bank-${idx}`}
              type="button"
              disabled={used || disabled}
              aria-label={`${word}, ${t("qoʻshish")}`}
              className="word-chip"
              onClick={() => onAddWord(idx)}
            >
              <span lang={course}>{word}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
