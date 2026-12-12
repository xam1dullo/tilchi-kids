import { useState, type ReactNode } from "react";
import { IconButton } from "../../components/IconButton";
import { course, courseName, switchCourse } from "../../course";
import { IconCheck, IconFamily, IconPath, IconPlay, IconSpeaker } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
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
  return <strong className="wordmark"><img src="/favicon.svg" alt="" width="40" height="40" /><span>Tilchi <b>Kids</b></span></strong>;
}

export function OnboardingView({ t, scriptPicker, busy, waiting, errorMsg, onStartFirstLesson, onOpenLibrary, onOpenParent }: Props) {
  const [unavailable, setUnavailable] = useState(false);
  const greetings = { en: "Hello!", ru: "Привет!" };
  return (
    <main className="flight-cover">
      <div className="cover-hills" aria-hidden="true" />
      <picture className="cover-art">
        <source media="(prefers-color-scheme: dark) and (min-aspect-ratio: 2/1), (prefers-color-scheme: dark) and (max-width: 800px), (prefers-color-scheme: dark) and (max-aspect-ratio: 6/5)" srcSet="/art/night-small.webp" />
        <source media="(prefers-color-scheme: dark)" srcSet="/art/night.webp" />
        <source media="(min-aspect-ratio: 2/1), (max-width: 800px), (max-aspect-ratio: 6/5)" srcSet="/art/flight-small.webp" />
        <img src="/art/flight.webp" width="1672" height="941" alt="" fetchPriority="high" />
      </picture>
      <header className="cover-tools">
        <Wordmark />
        {scriptPicker}
        <button type="button" className="cover-link" onClick={() => { stopSpeech(); onOpenParent(); }} disabled={busy}>
          <IconFamily size={22} />{t("Ota-ona")}
        </button>
      </header>
      <section className="cover-entry">
        <h1>{t("Tillar olamiga")} <span>{t("uchamiz!")}</span></h1>
        <fieldset>
          <legend>{t("Qaysi tilni oʻrganamiz?")}</legend>
          <div className="course-options">
            {(["en", "ru"] as const).map(id => (
              <button key={id} type="button" disabled={busy} aria-pressed={course === id}
                onClick={() => { stopSpeech(); switchCourse(id); }}>
                {course === id && <IconCheck size={20} />}
                {t(courseName[id])}
                <span aria-hidden="true" lang={id}>{greetings[id]}</span>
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
        <div className="cover-destination">
          <img src="/art/fruit/apple.webp" width="40" height="40" alt="" />
          <h2>{t("Olma bogʻi")}</h2>
          <button type="button" className="cover-link" disabled={busy} onClick={() => { stopSpeech(); onOpenLibrary(); }}>
            <IconPath size={22} />{t("Xarita")}
          </button>
        </div>
      </section>
    </main>
  );
}
