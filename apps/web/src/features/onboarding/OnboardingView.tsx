import type { ReactNode } from "react";
import { IconFamily, IconPlay } from "../../icons";

type Props = {
  t: (text: string) => string;
  scriptPicker: ReactNode;
  busy: boolean;
  errorMsg: string | null;
  onStartFirstLesson: () => void;
  onOpenLibrary: () => void;
  onOpenParent: () => void;
};

const worlds = [
  { title: "Ranglar", words: "Red, yellow, green", art: "unit-colors.jpg" },
  { title: "Hayvonlar", words: "Cat, dog, rabbit", art: "unit-animals.jpg" },
  { title: "Mevalar", words: "Apple, banana, grapes", art: "unit-fruits.jpg" },
];

export function OnboardingView({
  t,
  scriptPicker,
  busy,
  errorMsg,
  onStartFirstLesson,
  onOpenLibrary,
  onOpenParent,
}: Props) {
  return (
    <main className="onboard-stage">
      <header className="welcome-header">
        <div className="welcome-brand">
          <img src="/art/tilchi-mascot.jpg" alt="" width="44" height="44" />
          <strong>Tilchi Kids</strong>
        </div>
        <div className="welcome-tools">
          <button type="button" className="btn welcome-parent" onClick={onOpenParent} disabled={busy}>
            <IconFamily size={20} />
            {t("Ota-ona")}
          </button>
          {scriptPicker}
        </div>
      </header>

      <section className="welcome-cover">
        <div className="welcome-copy">
          <h1>{t("Tilchi bilan inglizcha oʻyna!")}</h1>
          <p>{t("Olma bogʻiga kir. Ranglarni inglizcha eshit, top va ayt.")}</p>
          <button type="button" className="btn btn-green" disabled={busy} onClick={onStartFirstLesson}>
            <IconPlay size={20} />
            {t(busy ? "Oʻyin ochilyapti…" : "Oʻyinni boshlash")}
          </button>
          <small>{t("6–10 yosh · Hisobsiz oʻynash mumkin")}</small>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
        </div>
        <img
          src="/art/orchard-story.webp"
          alt=""
          width="1200"
          height="800"
          fetchPriority="high"
          className="welcome-art"
        />
      </section>

      <section className="welcome-worlds" aria-labelledby="welcome-worlds-title">
        <div className="row-between">
          <h2 id="welcome-worlds-title">{t("Oʻyin olamlari")}</h2>
          <button type="button" className="btn welcome-library" disabled={busy} onClick={onOpenLibrary}>
            {t("Barcha oʻyinlar")}
          </button>
        </div>
        <ul>
          {worlds.map((world) => (
            <li key={world.art}>
              <img src={`/art/${world.art}`} alt="" width="72" height="72" />
              <div>
                <strong>{t(world.title)}</strong>
                <small lang="en">{world.words}</small>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
