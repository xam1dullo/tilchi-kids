import type { ReactNode } from "react";
import { preload } from "react-dom";
import { IconFamily, IconPath, IconPlay } from "../../icons";

type Props = {
  t: (text: string) => string;
  scriptPicker: ReactNode;
  busy: boolean;
  errorMsg: string | null;
  onStartFirstLesson: () => void;
  onOpenLibrary: () => void;
  onOpenParent: () => void;
};

export function OnboardingView({ t, scriptPicker, busy, errorMsg, onStartFirstLesson, onOpenLibrary, onOpenParent }: Props) {
  preload("/art/orchard-story.webp", { as: "image", fetchPriority: "high" });
  return (
    <main className="game-opening">
      <header className="game-opening-header">
        <strong>Tilchi Kids</strong>
        <div className="welcome-tools">
          <button type="button" className="btn" onClick={onOpenParent} disabled={busy}>
            <IconFamily size={20} />
            {t("Ota-ona")}
          </button>
          {scriptPicker}
        </div>
      </header>

      <section className="game-start">
        <h1>{t("Olma bogʻi")}</h1>
        <p>{t("Qani, Tilchi bilan bogʻdagi mevalarni topamiz!")}</p>
        <button type="button" className="btn btn-green" disabled={busy} onClick={onStartFirstLesson}>
          <IconPlay />
          {t(busy ? "Oʻyin ochilyapti…" : "Oʻyinni boshlash")}
        </button>
        <button type="button" className="btn btn-surface" disabled={busy} onClick={onOpenLibrary}>
          <IconPath size={20} />
          {t("Xarita")}
        </button>
        {errorMsg && <p role="alert">{t(errorMsg)}</p>}
      </section>
    </main>
  );
}
