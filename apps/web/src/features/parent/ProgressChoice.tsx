import { useEffect, useRef, useState } from "react";
import { kidsApi } from "../../api";

type Side = { en: { xp: number; lessons: number }; ru: { xp: number; lessons: number } };

type Props = {
  t: (text: string) => string;
  account: Side;
  guest: Side;
  onResolved: () => void;
};

function sideText(side: Side, t: (text: string) => string) {
  return `${t("Ingliz tili")}: ${side.en.xp} XP, ${side.en.lessons} ${t("dars")}. ${t("Rus tili")}: ${side.ru.xp} XP, ${side.ru.lessons} ${t("dars")}.`;
}

export function ProgressChoice({ t, account, guest, onResolved }: Props) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    cardRef.current?.scrollIntoView({ block: "center" });
  }, []);

  async function choose(keep: "account" | "guest") {
    setBusy(true);
    setFailed(false);
    try {
      await kidsApi.resolveProgressChoice(keep);
      onResolved();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section
      ref={cardRef}
      className="parent-gate progress-choice"
      aria-labelledby="progress-choice-title"
    >
      <h2 id="progress-choice-title">{t("Qaysi progress davom etsin?")}</h2>
      <p>
        {t(
          "Bu qurilmadagi mehmon progressi va Google hisobidagi progress alohida saqlangan. Tanlanmagan progress oʻchirilmaydi.",
        )}
      </p>
      <p>
        <strong>{t("Google hisobi")}</strong>
        <br />
        {sideText(account, t)}
      </p>
      <p>
        <strong>{t("Shu qurilmadagi mehmon")}</strong>
        <br />
        {sideText(guest, t)}
      </p>
      {failed && <p role="alert">{t("Tanlov saqlanmadi. Qayta urinib koʻring.")}</p>}
      <div className="parent-gate-actions">
        <button type="button" className="btn btn-green" disabled={busy} onClick={() => choose("account")}>
          {t("Hisobdagi progressni saqlash")}
        </button>
        <button type="button" className="btn btn-surface" disabled={busy} onClick={() => choose("guest")}>
          {t("Shu qurilmadagi progressni saqlash")}
        </button>
      </div>
    </section>
  );
}
