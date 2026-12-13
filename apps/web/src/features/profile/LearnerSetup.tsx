import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { ageBandToProfileAge, normalizeAgeBand } from "@tilchi-kids/domain";
import { IconCheck, IconNext } from "../../icons";
import { AgeBandSelector } from "./AgeBandSelector";
import { Hero } from "./Hero";
import {
  biography,
  defaultLearner,
  firstTopic,
  heroes,
  hobbies,
  interests,
  nicknameLimit,
  themes,
  validNickname,
  type HeroId,
  type Learner,
  type Theme,
} from "./profile";
import "./learner.css";

type Props = {
  initial?: Learner;
  t: (s: string) => string;
  onSave: (value: Learner) => void;
  onSkip: () => void;
  onPreview: (theme: Theme) => void;
};

export function validateNickname(value: string) {
  return validNickname(value.trim()) ? undefined : "invalid_nickname";
}

const headings = ["Tanishamiz!", "Sevimli narsalarim", "Mening olamim", "Hammasi tayyor!"];

function PilotBadge() {
  return (
    <svg aria-hidden="true" width="54" height="30" viewBox="0 0 54 30" fill="var(--accent)">
      <path d="m27 1 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" />
      <path d="M0 10h9l5 5H5Zm6 8h11l-1 5h-4ZM54 10h-9l-5 5h9Zm-6 8H37l1 5h4Z" />
    </svg>
  );
}

function Choice({ selected, onChoose, children }: { selected: boolean; onChoose: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onChoose}>
      {children}
      {selected && (
        <span className="learner-check">
          <IconCheck size={16} />
        </span>
      )}
    </button>
  );
}

export function LearnerSetup({ initial, t, onSave, onSkip, onPreview }: Props) {
  const form = useForm({ defaultValues: initial ?? defaultLearner });
  const draft = useSelector(form.store, (state) => state.values);
  const setDraft = (value: Learner) => {
    for (const key of Object.keys(value) as Array<keyof Learner>) {
      if (form.getFieldValue(key) !== value[key]) form.setFieldValue(key, value[key]);
    }
  };
  const [step, setStep] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const nickname = draft.nickname.trim();
  const invalid = !validNickname(nickname);
  const last = step === headings.length - 1;

  const topic = firstTopic(draft);
  const bio = biography(draft);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, []);

  function move(next: number) {
    setStep(next);
    top.current?.scrollIntoView({ block: "nearest" });
    title.current?.focus({ preventScroll: true });
  }

  return (
    <form
      className="learner-setup"
      onSubmit={(event) => {
        event.preventDefault();
        if (invalid || validateNickname(draft.nickname)) return;
        if (last) onSave({ ...draft, nickname });
        else move(step + 1);
      }}
    >
      <div ref={top} className="learner-passport">
        <PilotBadge />
        <strong>{t("Sayohat pasporti")}</strong>
      </div>
      <div className="learner-tools">
        <strong>
          <span className="learner-progress" aria-hidden="true">
            {headings.map((label, i) => (
              <span key={label} data-reached={i <= step} />
            ))}
          </span>
          {t("Qadam")} {step + 1} / {headings.length}
        </strong>
        <button
          type="button"
          onClick={() => {
            onPreview(initial?.theme ?? defaultLearner.theme);
            onSkip();
          }}
        >
          {t(initial ? "Bekor qilish" : "Oʻtkazib yuborish")}
        </button>
      </div>
      <div className="learner-heading">
        {step === 0 && (
          <div className="learner-pilot">
            <Hero id={initial?.hero ?? "fox"} size={128} />
          </div>
        )}
        <h1 ref={title} tabIndex={-1} aria-live="polite">
          {t(headings[step] ?? "")}
        </h1>
      </div>

      {step === 0 && (
        <>
          <div className="learner-name">
            <label htmlFor="learner-nickname">{t("Taxallusing (ixtiyoriy)")}</label>
            <form.Field name="nickname" validators={{ onChange: ({ value }) => validateNickname(value) }}>
              {(field) => (
                <input
                  className="input"
                  id="learner-nickname"
                  name={field.name}
                  value={field.state.value}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={nicknameLimit}
                  placeholder={t("Masalan, Quyosh")}
                  aria-invalid={invalid}
                  aria-describedby="learner-hint"
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              )}
            </form.Field>
            <span id="learner-hint" aria-live="polite">
              {t(
                invalid
                  ? "Bitta soʻz yoz. Raqam va boʻsh joy ishlatma."
                  : "Haqiqiy ismingni yozma. Oʻzingga taxallus oʻylab top!",
              )}
            </span>
          </div>
          <AgeBandSelector
            t={t}
            value={normalizeAgeBand(draft.age)}
            onChange={(band) => setDraft({ ...draft, age: ageBandToProfileAge(band) })}
          />
        </>
      )}

      {step === 1 &&
        (["interest", "hobby"] as const).map((field) => (
          <fieldset key={field}>
            <legend>{t(field === "interest" ? "Nimaga qiziqasan?" : "Nima qilishni yoqtirasan?")}</legend>
            <div className="learner-options">
              {(field === "interest" ? interests : hobbies).map((item) => (
                <Choice
                  key={item.id}
                  selected={draft[field] === item.id}
                  onChoose={() => setDraft({ ...draft, [field]: draft[field] === item.id ? "" : item.id })}
                >
                  <Picture id={item.id} />
                  {t(item.label)}
                </Choice>
              ))}
            </div>
          </fieldset>
        ))}

      {step === 2 && (
        <>
          <fieldset>
            <legend>{t("Kim bilan oʻynaysan?")}</legend>
            <div className="learner-options learner-heroes">
              {(Object.keys(heroes) as HeroId[]).map((hero) => (
                <Choice key={hero} selected={draft.hero === hero} onChoose={() => setDraft({ ...draft, hero })}>
                  <Hero id={hero} size={78} />
                  {t(heroes[hero])}
                </Choice>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t("Qaysi ranglar yoqadi?")}</legend>
            <div className="learner-options learner-three">
              {(Object.keys(themes) as Theme[]).map((theme) => (
                <Choice
                  key={theme}
                  selected={draft.theme === theme}
                  onChoose={() => {
                    setDraft({ ...draft, theme });
                    onPreview(theme);
                  }}
                >
                  <span data-theme={theme} className="learner-swatch" />
                  {t(themes[theme])}
                </Choice>
              ))}
            </div>
          </fieldset>
        </>
      )}

      {last && (
        <div className="learner-summary">
          <div className="learner-pilot">
            <Hero id={draft.hero} size={132} />
          </div>
          <h2>
            {nickname || t("Bilimdon")}
            {draft.age && ` · ${draft.age} ${t("yosh")}`}
          </h2>
          {bio && <p>{t(bio)}</p>}
          {topic && (
            <p>
              {t("Birinchi mavzu")} · <strong>{t(topic)}</strong>
            </p>
          )}
          <strong>
            {t(heroes[draft.hero])} · {t(themes[draft.theme])}
          </strong>
        </div>
      )}

      <div className="learner-actions">
        {step > 0 && (
          <button type="button" onClick={() => move(step - 1)}>
            {t("Orqaga")}
          </button>
        )}
        <button type="submit" className="btn btn-green" disabled={invalid}>
          {t(last ? "Saqlash" : "Davom etish")}
          {last ? <IconCheck /> : <IconNext />}
        </button>
      </div>
    </form>
  );
}

// Small silhouettes keep the choices recognizable without relying on emoji fonts.
const pictures: Record<string, ReactNode> = {
  animals: (
    <>
      <circle cx="5" cy="10" r="2.4" />
      <circle cx="10" cy="5" r="2.4" />
      <circle cx="16" cy="5" r="2.4" />
      <circle cx="20" cy="11" r="2.4" />
      <path d="M6 16Q12 5 18 16Q22 23 12 20Q2 23 6 16" />
    </>
  ),
  transport: (
    <path
      fillRule="evenodd"
      d="M3 11 6 5H18L21 11Q23 11 23 14V19H20V21H16V19H8V21H4V19H1V14Q1 11 3 11M6 11H18L16 7H8ZM4 14v2h3v-2zm13 0v2h3v-2z"
    />
  ),
  sea: (
    <path
      fillRule="evenodd"
      d="M1 12Q10 1 18 10L23 6V18L18 14Q10 23 1 12M6 11a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0"
    />
  ),
  nature: <path d="M12 1 5 10H8L3 15H7L2 20H10V23H14V20H22L17 15H21L16 10H19Z" />,
  art: <path d="M2 22 4 15 9 20ZM5 13 15 3 21 9 11 19ZM16 2Q18-1 21 2L22 3Q25 6 22 8Z" />,
  sports: (
    <path
      fillRule="evenodd"
      d="M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22M8 4L12 6 16 4 21 10 18 14 19 18 14 21 12 18 9 21 5 18 6 14 3 10ZM12 8 7 12 9 16H15L17 12Z"
    />
  ),
  cooking: <path d="M10 3H14V5Q20 5 21 8H3Q4 5 10 5ZM0 10H24V13H21V17Q21 21 17 21H7Q3 21 3 17V13H0Z" />,
  building: <path d="M7 2H17V11H7ZM1 13H11V22H1ZM13 13H23V22H13Z" />,
};

function Picture({ id }: { id: string }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {pictures[id]}
    </svg>
  );
}
