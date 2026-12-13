import { AGE_BANDS, type AgeBand } from "../../../../api/src/learning/policy";
import { ageBandText, type UiLocale } from "../../i18n";
import "./age-band.css";

type Props = {
  locale: UiLocale;
  value: AgeBand;
  onChange: (band: AgeBand) => void;
  hint?: boolean;
  className?: string;
};

export function AgeBandSelector({ locale, value, onChange, hint = false, className }: Props) {
  const copy = ageBandText(locale);
  return (
    <fieldset className={className ? `age-band ${className}` : "age-band"}>
      <legend>{copy.legend}</legend>
      <div className="age-band-row" role="group" aria-label={copy.legend}>
        {AGE_BANDS.map((band) => (
          <button key={band} type="button" aria-pressed={value === band} onClick={() => onChange(band)}>
            {copy.bands[band]}
          </button>
        ))}
      </div>
      {hint ? <small className="age-band-hint">{copy.hint}</small> : null}
    </fieldset>
  );
}
