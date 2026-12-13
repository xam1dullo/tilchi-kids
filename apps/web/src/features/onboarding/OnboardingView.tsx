import { useState } from "react";
import type { AgeBand } from "@tilchi-kids/domain";
import type { UiLocale } from "../../i18n";
import { AgeBandSelector } from "../profile/AgeBandSelector";
import { LanguagePicker } from "../profile/LanguagePicker";
import { IconButton } from "../../components/IconButton";
import { course, courseName, switchCourse } from "../../course";
import { IconCheck, IconFamily, IconPath, IconNext, IconPlay, IconSpeaker } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";
import { Landmark } from "../path/Landmark";
import { ShareCourse } from "../parent/ShareCourse";
import { FirstWord } from "./FirstWord";
import "./welcome.css";

type Props = {
  t: (text: string) => string;
  locale: UiLocale;
  ageBand: AgeBand;
  onAgeBand: (band: AgeBand) => void;
  busy: boolean;
  waiting: boolean;
  errorMsg: string | null;
  resume?: { title: string; status: string };
  restartTitle?: string;
  otherProgress?: string;
  onStartFirstLesson: () => void;
  onOpenLibrary: () => void;
  onOpenParent: () => void;
};

export function Wordmark() {
  return (
    <strong className="wordmark">
      <img src="/favicon.svg" alt="" width="40" height="40" />
      <span>
        Tilchi <b>Kids</b>
      </span>
    </strong>
  );
}

const questions: ReadonlyArray<readonly [string, string]> = [
  ["Hisob ochish kerakmi?", "Yoʻq. Bola taxallus tanlashi yoki tanishuvni oʻtkazib yuborishi mumkin."],
  [
    "Nechta dars bepul?",
    "Har bir til uchun kuniga 3 ta yangi dars bepul. Keyin ham soʻzlarni takrorlash va mini oʻyinlar ochiq.",
  ],
  [
    "Natijalar qayerda saqlanadi?",
    "Hisobsiz oʻynaganda natijalar shu brauzerga bogʻlanadi. Brauzer maʼlumotlarini oʻchirsangiz, ularga kirish yoʻqolishi mumkin.",
  ],
  [
    "Mikrofon kerakmi?",
    "Tinglash va rasm tanlash uchun kerak emas. Talaffuzni tekshirishga ruxsat bersangiz, brauzer ovozni tashqi xizmatga yuborishi mumkin.",
  ],
];

function jump(selector: string) {
  stopSpeech();
  const target = document.querySelector<HTMLElement>(selector);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "center" });
}

export function OnboardingView({
  t,
  locale,
  ageBand,
  onAgeBand,
  busy,
  waiting,
  errorMsg,
  resume,
  restartTitle,
  otherProgress,
  onStartFirstLesson,
  onOpenLibrary,
  onOpenParent,
}: Props) {
  const [unavailable, setUnavailable] = useState(false);
  const params = new URLSearchParams(window.location.search);
  const campaign = params.get("intro") === "1" && params.get("course") === course;
  const lastLesson =
    resume ?? (restartTitle ? { title: restartTitle, status: "Bu darsni yana birga oʻynaymiz!" } : undefined);
  const returnAction = resume ? "Darsni davom ettirish" : restartTitle ? "Boshidan boshlash" : undefined;
  const greetings = { en: "Hello!", ru: "Привет!" };
  const openParent = () => {
    stopSpeech();
    onOpenParent();
  };
  return (
    <main className="flight-cover">
      <header className="cover-tools">
        <Wordmark />
        <button className="cover-link cover-about" type="button" onClick={() => jump("#questions h2")}>
          {t("Savollar")}
        </button>
        <LanguagePicker locale={locale} t={t} compact />
        <button type="button" className="cover-link cover-parent" onClick={openParent} disabled={busy}>
          <IconFamily size={22} />
          {t("Ota-ona")}
        </button>
      </header>
      <div className="intro-hero">
        <picture className="cover-art">
          <source media="(max-width: 800px)" srcSet="/art/story-small.webp" />
          <img src="/art/story.webp" width="1080" height="864" alt="" fetchPriority="high" />
        </picture>
        <section className="cover-entry">
          <h1>
            {campaign ? (
              <>
                {t(course === "ru" ? "Rus tilini" : "Ingliz tilini")} <span>{t("oʻrganamiz!")}</span>
              </>
            ) : (
              <>
                {t("Oʻynab")} <span>{t("til oʻrganamiz!")}</span>
              </>
            )}
          </h1>
          {lastLesson ? (
            <p className="cover-resume" id="cover-resume">
              <strong>{t(lastLesson.title)}</strong>
              <span>{t(lastLesson.status)}</span>
            </p>
          ) : (
            <p>
              {t(
                campaign
                  ? "6–10 yoshli bolalar uchun har kuni 3 ta bepul dars. Izohlar oʻzbek tilida."
                  : "6–10 yoshli bolalar uchun ingliz va rus tili. Kuniga 3 ta dars bepul.",
              )}
            </p>
          )}
          <fieldset aria-labelledby="course-label">
            <legend id="course-label">{t("Qaysi tilni oʻrganamiz?")}</legend>
            <div className="course-options">
              {(["en", "ru"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  disabled={busy}
                  aria-pressed={course === id}
                  aria-describedby={id !== course && otherProgress ? "other-progress" : undefined}
                  onClick={() => {
                    stopSpeech();
                    switchCourse(id);
                  }}
                >
                  {course === id && <IconCheck size={20} />}
                  {t(courseName[id])}
                  {id !== course && otherProgress ? (
                    <span id="other-progress" aria-hidden="true">
                      {t("Davom")} · {otherProgress}
                    </span>
                  ) : (
                    <span aria-hidden="true" lang={id}>
                      {greetings[id]}
                    </span>
                  )}
                </button>
              ))}
              <IconButton
                disabled={busy}
                label={t("Salomlashishni eshitish")}
                onClick={() => {
                  setUnavailable(false);
                  speakEnglish(greetings[course], false, () => setUnavailable(true));
                }}
              >
                <IconSpeaker />
              </IconButton>
            </div>
            {unavailable && (
              <p role="status">
                {t("Ovoz chiqmadi. Salomlashish soʻzi")} <b lang={course}>{greetings[course]}</b>
              </p>
            )}
          </fieldset>
          <AgeBandSelector t={t} value={ageBand} onChange={onAgeBand} />
          <button
            type="button"
            className="btn cover-play"
            disabled={busy || waiting}
            aria-describedby={lastLesson ? "cover-resume" : undefined}
            onClick={onStartFirstLesson}
          >
            <IconPlay />
            {t(busy ? "Oʻyin ochilyapti…" : (returnAction ?? "Oʻyinni boshlash"))}
          </button>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
          <button type="button" className="cover-link intro-tour" onClick={() => jump("#demo")}>
            {t("Mashqni sinab koʻrish")} <IconNext size={20} />
          </button>
        </section>
      </div>
      <div className="intro-stops">
        <div className="intro-route">
          <h2>
            <img src="/art/fruit/apple.webp" width="56" height="56" alt="" />
            {t("Olma bogʻi")}
          </h2>
          {(
            [
              ["animals", "Hayvonlar"],
              ["numbers", "Raqamlar"],
              ["sea", "Dengiz"],
              ["transport", "Transport"],
            ] as const
          ).map(([id, label]) => (
            <span key={id}>
              <span aria-hidden="true">
                <Landmark id={"topic-" + id} fallback="/favicon.svg" />
              </span>
              {t(label)}
            </span>
          ))}
          <button
            type="button"
            className="cover-link"
            disabled={busy}
            onClick={() => {
              stopSpeech();
              onOpenLibrary();
            }}
          >
            <IconPath />
            {t("Xarita")}
          </button>
        </div>
      </div>
      <section className="intro-row" id="demo" tabIndex={-1} aria-labelledby="intro-exercise">
        <div className="intro-copy">
          <strong>{t("Sinov mashqi")}</strong>
          <h2 id="intro-exercise">{t("Uchta mevani topa olasanmi?")}</h2>
          <p>{t("Soʻzni bosib eshit. Keyin unga mos mevani tanla. Adashsang, oʻzbekcha yordam beramiz.")}</p>
        </div>
        <FirstWord
          t={t}
          returnAction={returnAction}
          onStart={onStartFirstLesson}
          disabled={busy || waiting}
          errorMsg={errorMsg}
        />
      </section>
      <section className="intro-row intro-family">
        <div className="intro-copy">
          <strong>{t("Ota-onalar uchun")}</strong>
          <h2>{t("Bugun qaysi soʻzlarni oʻzi topdi?")}</h2>
          <p>
            {t(
              "Oxirgi 7 kundagi darslarni koʻring. Farzandingiz qachon yordam olganini bilib, qiyin soʻzlarni birga takrorlang.",
            )}
          </p>
          <button className="cover-link" type="button" disabled={busy} onClick={openParent}>
            {t("Ota-ona boʻlimini ochish")} <IconNext size={20} />
          </button>
          <ShareCourse t={t} />
        </div>
        <figure className="intro-sample">
          <figcaption>{t("Hisobot namunasi")}</figcaption>
          <h3>{t("Ranglar bogʻi")}</h3>
          <p>
            {t("Mustaqil topdi")} <b>4</b>
          </p>
          <p>
            {t("Yordam bilan topdi")} <b>1</b>
          </p>
          <span>{t("Birga takrorlang")}</span>
          <strong>
            <img loading="lazy" src="/art/fruit/lemon.webp" alt="" width="44" height="44" />
            <span lang={course}>{course === "ru" ? "Жёлтый" : "Yellow"}</span> · {t("Sariq")}
          </strong>
        </figure>
      </section>
      <section id="questions">
        <div className="intro-row">
          <div className="intro-copy">
            <h2 tabIndex={-1}>{t("Koʻp beriladigan savollar")}</h2>
            <a href="/privacy.html">{t("Maxfiylik qoidalari")}</a>
          </div>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{t(question)}</summary>
                <p>{t(answer)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <footer className="intro-footer">
        <Wordmark />
        <button type="button" className="cover-link intro-start" onClick={() => jump(".cover-play")}>
          {t("Tilni tanlash")} <IconNext size={20} />
        </button>
      </footer>
    </main>
  );
}
