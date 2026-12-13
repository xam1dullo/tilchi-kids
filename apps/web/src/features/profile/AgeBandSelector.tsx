import { AGE_BANDS, type AgeBand } from "../../../../api/src/learning/policy";
import "./age-band.css";

const labels: Record<AgeBand, string> = { "6-7": "6\u20137", "8-9": "8\u20139", "10+": "10+" };

type Props = {
  t: (text: string) => string;
  value: AgeBand;
  onChange: (band: AgeBand) => void;
  hint?: boolean;
  className?: string;
};

export function AgeBandSelector({ t, value, onChange, hint = false, className }: Props) {
  const legend = t("Yosh guruhi");
  return (
    <fieldset className={className ? `age-band ${className}` : "age-band"}>
      <legend>{legend}</legend>
      <div className="age-band-row" role="group" aria-label={legend}>
        {AGE_BANDS.map((band) => (
          <button key={band} type="button" aria-pressed={value === band} onClick={() => onChange(band)}>
            {labels[band]}
          </button>
        ))}
      </div>
      {hint ? <span className="age-band-hint">{t("Keyin ham oʻzgartirish mumkin.")}</span> : null}
    </fieldset>
  );
}
