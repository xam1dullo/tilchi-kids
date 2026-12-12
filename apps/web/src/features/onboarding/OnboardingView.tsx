import { useState, type ReactNode } from "react";
import { IconButton } from "../../components/IconButton";
import { preload } from "react-dom";
import { course, courseName, switchCourse } from "../../course";
import { IconFamily, IconPath, IconPlay, IconSpeaker } from "../../icons";
import { speakEnglish } from "../../sound";
import "./welcome.css";

type Props = {
  t: (text: string) => string;
  scriptPicker: ReactNode;
  busy: boolean;
  waiting: boolean;
  errorMsg: string | null;
  onStartFirstLesson: () => void;
  onOpenLibrary: () => void;
  onOpenParent: () => void;
};

export function Wordmark() {
  return <strong className="wordmark"><img src="/art/fruit/apple.webp" alt="" width="40" height="40" />Tilchi Kids</strong>;
}

export function OnboardingView({ t, scriptPicker, busy, waiting, errorMsg, onStartFirstLesson, onOpenLibrary, onOpenParent }: Props) {
  const [unavailable, setUnavailable] = useState(false);
  const greetings = { en: "Hello!", ru: "Привет!" };
  preload("/art/orchard-story.webp", { as: "image", fetchPriority: "high" });
  return (
    <main className="orchard-cover">
      <header className="cover-tools">
        <Wordmark />
        <div>
          {scriptPicker}
          <button type="button" className="cover-link" onClick={onOpenParent} disabled={busy}>
            <IconFamily size={20} />{t("Ota-ona")}
          </button>
        </div>
      </header>
      <div className="cover-story">
        <img className="cover-art" src="/art/orchard-story.webp" alt="" fetchPriority="high" />
        <section className="cover-entry">
          <h1>{t("Olma bogʻi")}</h1>
          <p>{t("Qahramoningni tanla va sevimli mavzungdan boshla!")}</p>
          <fieldset>
            <legend>{t("Qaysi tilni oʻrganamiz?")}</legend>
            <div className="course-options">
              {(["en", "ru"] as const).map(id => (
                <button key={id} type="button" disabled={busy} aria-pressed={course === id}
                  onClick={() => switchCourse(id)}>
                  {t(courseName[id])}
                  <span aria-hidden="true" className="course-sample" lang={id}>{greetings[id]}</span>
                </button>
              ))}
              <IconButton disabled={busy} label={t("Salomlashishni eshitish")}
                onClick={() => {
                  setUnavailable(false);
                  speakEnglish(greetings[course], false, () => setUnavailable(true));
                }}>
                <IconSpeaker />
              </IconButton>
            </div>
            {unavailable && <p role="status">{t("Ovoz chiqmadi. Salomlashish soʻzi")} <b lang={course}>{greetings[course]}</b></p>}
          </fieldset>
          <button type="button" className="btn cover-play" disabled={busy || waiting} onClick={onStartFirstLesson}>
            <IconPlay />{t(busy ? "Oʻyin ochilyapti…" : "Oʻyinni boshlash")}
          </button>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
          <button type="button" className="cover-link cover-map" disabled={busy} onClick={onOpenLibrary}>
            <IconPath size={20} />{t("Xarita")}
          </button>
        </section>
      </div>
    </main>
  );
}
