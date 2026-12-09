import type { ReactNode } from "react";

type Props = {
  t: (text: string) => string;
  scriptPicker: ReactNode;
  busy: boolean;
  errorMsg: string | null;
  onStartFirstLesson: () => void;
  onOpenLibrary: () => void;
};

export function OnboardingView({
  t,
  scriptPicker,
  busy,
  errorMsg,
  onStartFirstLesson,
  onOpenLibrary,
}: Props) {
  return (
    <main className="onboard-stage">
      <header className="welcome-header">
        <strong>Tilchi Kids</strong>
        {scriptPicker}
      </header>
      <section className="welcome-cover">
        <img
          src="/art/orchard.webp"
          alt=""
          width="960"
          height="640"
          fetchPriority="high"
          className="welcome-art"
        />
        <div className="welcome-copy">
          <h1>{t("Inglizcha sarguzasht")}</h1>
          <p>{t("Tilchi bilan ranglarni eshit, top va ayt!")}</p>
          <button
            type="button"
            className="btn btn-green btn-full"
            disabled={busy}
            onClick={onStartFirstLesson}
          >
            {t(busy ? "Oʻyin ochilyapti…" : "Oʻyinni boshlash")}
          </button>
          <button
            type="button"
            className="btn welcome-library"
            disabled={busy}
            onClick={onOpenLibrary}
          >
            {t("Barcha oʻyinlar")}
          </button>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
        </div>
      </section>
    </main>
  );
}
