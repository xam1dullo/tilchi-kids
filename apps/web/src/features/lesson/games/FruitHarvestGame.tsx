import { WordVisual } from "../../../components/WordVisual";

// An assisted answer also earns fruit. Only independent recall earns a drop.
const harvest = [
  { checkpoint: "c1-1", visual: "🍎", label: "Qizil olma" },
  { checkpoint: "c1-2", visual: "🫐", label: "Koʻk rezavor" },
  { checkpoint: "c1-3", visual: "🍋", label: "Sariq limon" },
];

type Props = {
  t: (text: string) => string;
  opened: string[];
};

export function FruitHarvestGame({ t, opened }: Props) {
  const count = harvest.filter(({ checkpoint }) => opened.includes(checkpoint)).length;
  const goal = count === 0 ? "Rangni top, meva ol!"
    : count === harvest.length ? "Savat toʻldi!"
    : `Yana ${harvest.length - count} ta rang top!`;
  return (
    <div className="harvest-goal" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 10h20l-2.2 9H4.2L2 10Zm4 0 4-7m8 7-4-7M9 13v3m6-3v3" />
      </svg>
      <strong>{t(goal)}</strong>
      <span className="harvest-slots">
        {harvest.map(({ checkpoint, visual, label }) => (
          <span key={checkpoint} className="harvest-slot">
            {opened.includes(checkpoint) && (
              <span role="img" aria-label={t(`${label} savatda`)}><WordVisual visual={visual} /></span>
            )}
          </span>
        ))}
      </span>
    </div>
  );
}
