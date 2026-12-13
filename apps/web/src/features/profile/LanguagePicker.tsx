import { useId } from "react";
import { UI_LOCALES, setLocale, type UiLocale } from "../../i18n";

type Props = {
  locale: UiLocale;
  t: (text: string) => string;
  compact?: boolean;
};

// UI language picker. Each option is written in its own language, so it is readable
// whatever the current UI language is. Kept separate from the learning course picker.
export function LanguagePicker({ locale, t, compact = false }: Props) {
  const id = useId();
  return (
    <div className={compact ? "language-picker language-picker-compact" : "language-picker"}>
      {!compact && <label htmlFor={id}>{t("Ilova tili")}</label>}
      <select
        id={id}
        className="lang-select"
        value={locale}
        aria-label={t("Ilova tili")}
        onChange={event => setLocale(event.target.value as UiLocale)}
      >
        {UI_LOCALES.map(option => (
          <option key={option.id} value={option.id} lang={option.id === "uz-cyr" ? "uz-Cyrl" : option.id === "uz-lat" ? "uz" : option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
