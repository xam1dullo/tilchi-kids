import { useEffect, useState } from "react";
import type { ParentProfile } from "../../api";
import { activityText, comparisonText, sendReport, untilTashkentMidnight, weeklyReport, weeklyText } from "./weeklyReport";

type Translate = (text: string) => string;

export function AnswerCounts({ counts, t }: {
  counts: { independent: number; assisted: number; missed: number; recalled: number };
  t: Translate;
}) {
  return (
    <>
      <dl className="practice-results num">
        <div><dt>{t("Mustaqil")}</dt><dd>{counts.independent}</dd></div>
        <div><dt>{t("Yordam bilan")}</dt><dd>{counts.assisted}</dd></div>
        <div><dt>{t("Topilmagan")}</dt><dd>{counts.missed}</dd></div>
      </dl>
      {counts.recalled > 0 && (
        <p>{t(`Qayta mashqda ${counts.recalled} ta javobni yordamsiz topdi.`)}</p>
      )}
    </>
  );
}

export function WeeklySummary({ rows, language, t }: {
  rows: ParentProfile["weeklyDays"];
  language: string;
  t: Translate;
}) {
  const [now, setNow] = useState(Date.now);
  const [action, setAction] = useState<Awaited<ReturnType<typeof sendReport>>>();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNow(Date.now());
      setAction(undefined);
    }, untilTashkentMidnight(now));
    return () => window.clearTimeout(timer);
  }, [now]);

  const report = weeklyReport(rows, now);
  const { current: week, dailyLessons } = report;
  const peak = Math.max(1, ...dailyLessons.map((entry) => entry.lessons));
  const text = weeklyText(report, language, t);

  return (
    <section className="family-block family-paper">
      <h2>{t("Haftalik hisobot")}</h2>
      <small className="num">{report.range} · {t("Toshkent vaqti")}</small>
      {!week.days ? (
        <p>{t("Oxirgi 7 kun uchun hali maʼlumot yoʻq. Dars tugagach, uning natijasi shu yerda koʻrinadi.")}</p>
      ) : (
        <>
          <p>{activityText(report, t)}</p>
          <figure className="family-week">
            <figcaption>{t("Tugatilgan darslar")}</figcaption>
            <dl className="num">
              {dailyLessons.map(({ day, lessons }) => (
                <div key={day}>
                  <dt><time dateTime={day}>{day.slice(8)}<span>.{day.slice(5, 7)}</span></time></dt>
                  <dd>
                    {lessons}
                    <span aria-hidden="true" style={{ height: 56 * lessons / peak }} />
                  </dd>
                </div>
              ))}
            </dl>
          </figure>
          <AnswerCounts counts={week} t={t} />
          {report.comparison && <p>{comparisonText(report, t)}</p>}
          <button type="button" className="btn btn-surface" onClick={async () => setAction(await sendReport(text))}>
            {t("Telegram orqali ulashish")}
          </button>
          <small role="status">
            {action === "copied"
              ? t("Hisobot nusxalandi. Uni Telegramdagi suhbatga joylang.")
              : action === "manual"
                ? t("Hisobotni quyidan nusxalab, Telegramga joylang.")
                : t("Ulashish oynasidan Telegramni tanlang. Oyna ochilmasa, matn nusxalanadi. Ism kiritilmaydi.")}
          </small>
          {action === "manual" && (
            <textarea
              aria-label={t("Haftalik hisobot matni")}
              readOnly
              rows={6}
              value={text}
              onFocus={(event) => event.target.select()}
            />
          )}
        </>
      )}
    </section>
  );
}
