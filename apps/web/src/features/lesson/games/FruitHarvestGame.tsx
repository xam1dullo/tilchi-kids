import type { ChoiceOption } from "../../../api";
import { WordVisual } from "../../../components/WordVisual";

type Props = {
  t: (text: string) => string;
  options: ChoiceOption[];
  selected: string | null;
  busy: boolean;
  won: boolean;
  retry: boolean;
  onPick: (id: string) => void;
};

export function FruitHarvestGame({ t, options, selected, busy, won, retry, onPick }: Props) {
  const caught = won ? options.find((fruit) => fruit.id === selected) : undefined;

  return (
    <div className="fruit-field" role="group" aria-label={t("Mevali shoxlar")}>
      {options.map((fruit, index) => {
        const active = fruit.id === selected;
        const basketHere = active || (selected === null && index === Math.floor(options.length / 2));
        return (
          <div key={fruit.id} className="fruit-lane" data-caught={Boolean(active && caught)}>
            <button
              type="button"
              className="fruit-pick"
              aria-pressed={active}
              data-retry={active && retry && !busy}
              disabled={busy || won}
              onClick={() => onPick(fruit.id)}
            >
              <span className="fruit-pick-visual" aria-hidden="true">
                <WordVisual visual={fruit.visual} />
              </span>
              <span className="fruit-name">{t(fruit.label)}</span>
            </button>
            <div className="fruit-basket">
              {basketHere && (
                <span role="img" aria-label={t(caught ? `${caught.label} savatda` : "Boʻsh savat")}>
                  <span aria-hidden="true">🧺</span>
                  {caught && (
                    <span className="basket-fruit" aria-hidden="true"><WordVisual visual={caught.visual} /></span>
                  )}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
