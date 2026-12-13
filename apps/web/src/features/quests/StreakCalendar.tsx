import type { ParentProfile } from "../../api";
import { IconCheck, IconDrop, IconStar } from "../../icons";
import { Hero } from "../profile/Hero";
import { buildStreakWeek } from "./streakCalendar";

type Props = {
  profile: ParentProfile;
  streakCanRecover?: boolean;
  t: (text: string) => string;
  now?: Date;
};

export function StreakCalendar({ profile, streakCanRecover = false, t, now }: Props) {
  const days = buildStreakWeek(profile, now);
  const activeCount = days.filter((d) => d.state === "done").length;
  const streak = profile.streakDays;
  const headline =
    streak >= 2
      ? t(`${streak} kun ketma-ket! Ajoyib!`)
      : streak === 1
        ? t("1 kunlik zanjir boshlandi!")
        : t("Bugun bitta dars qil, zanjir yonadi!");

  return (
    <section className="garden-streak" aria-label={t("Haftalik zanjir")}>
      <div className="streak-head">
        <Hero id={streak >= 3 ? "owl" : "fox"} size={52} />
        <div>
          <h2>{headline}</h2>
          <p>
            {streakCanRecover
              ? t("Muz qalqon faol! 1 ta dars tugatsang seriyang saqlanadi.")
              : streak >= 1
                ? t("1 kun dam olsang ham bogʻing seni kutadi.")
                : t("Har kuni 1 ta qisqa dars qilsang, daraxting tez oʻsadi.")}
          </p>
        </div>
        <span className="streak-count num" aria-label={t(`Bu hafta ${activeCount} kun`)}>
          <IconStar filled size={18} /> {activeCount}/7
        </span>
      </div>
      <ol className="streak-days">
        {days.map((cell) => (
          <li key={cell.dayKey} className="streak-day" data-state={cell.state}>
            <span className="streak-dot" aria-hidden="true">
              {cell.state === "done" ? (
                <IconCheck size={18} />
              ) : cell.state === "today" ? (
                <IconDrop size={18} />
              ) : null}
            </span>
            <span className="streak-label">{t(cell.labelUz)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
