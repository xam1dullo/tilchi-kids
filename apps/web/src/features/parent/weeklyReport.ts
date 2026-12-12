import type { ParentProfile } from "../../api";

type Days = NonNullable<ParentProfile["weeklyDays"]>;
type Translate = (s: string) => string;
const dayMs = 86_400_000;
const tashkentOffset = 5 * 3_600_000;

export function untilTashkentMidnight(now: number) {
  return dayMs - (now + tashkentOffset) % dayMs;
}

function summarize(days: Days) {
  const { lessons, independent, assisted, missed, recalled } = days.reduce((sum, row) => ({
    lessons: sum.lessons + row.lessons,
    independent: sum.independent + row.independent,
    assisted: sum.assisted + row.assisted,
    missed: sum.missed + row.missed,
    recalled: sum.recalled + row.recalled,
  }), { lessons: 0, independent: 0, assisted: 0, missed: 0, recalled: 0 });
  return {
    lessons, independent, assisted, missed, recalled,
    // Recalled answers are retries of previous questions.
    total: independent + assisted + missed,
    days: new Set(days.map((row) => row.day)).size,
    words: new Set(days.flatMap((row) => row.wordIds)).size,
  };
}

function rate(period: ReturnType<typeof summarize>) {
  // Avoid describing a difference between single sessions or very short samples.
  if (period.days < 2 || period.total < 8) return;
  return Math.round(period.independent / period.total * 100);
}

export function weeklyReport(rows: Days = [], now = Date.now()) {
  const date = (ago: number) => new Date(now + tashkentOffset - ago * dayMs).toISOString().slice(0, 10);
  const format = (iso: string) => iso.split("-").reverse().join(".");
  const today = date(0);
  const start = date(6);
  const previousStart = date(13);
  const currentRows = rows.filter((row) => row.day >= start && row.day <= today);
  const current = summarize(currentRows);
  const dailyLessons = Array.from({ length: 7 }, (_, i) => {
    const day = date(6 - i);
    const lessons = currentRows.reduce((n, row) => row.day === day ? n + row.lessons : n, 0);
    return { day, lessons };
  });
  const previous = summarize(rows.filter((row) => row.day >= previousStart && row.day < start));
  const currentRate = rate(current);
  const previousRate = rate(previous);
  return {
    range: `${format(start)} – ${format(today)}`,
    current,
    dailyLessons,
    previous,
    comparison: currentRate !== undefined && previousRate !== undefined
      ? { current: currentRate, previous: previousRate }
      : undefined,
  };
}

type WeeklyReport = ReturnType<typeof weeklyReport>;

export function activityText({ current: week }: WeeklyReport, t: Translate) {
  return t(`Oxirgi 7 kunning ${week.days} kunida farzandingiz mashq qildi. U ${week.lessons} ta darsni tugatdi va ${week.words} ta turli soʻz ustida ishladi.`);
}

export function comparisonText(report: WeeklyReport, t: Translate) {
  const { comparison, current, previous } = report;
  if (!comparison) return "";
  return t(`Mustaqil javoblar ulushi oxirgi 7 kunda ${comparison.current}% (${current.independent}/${current.total}), avvalgi 7 kunda ${comparison.previous}% (${previous.independent}/${previous.total}).`);
}

// Share the visible aggregate without names, account IDs or individual word history.
export function weeklyText(report: WeeklyReport, language: string, t: Translate) {
  const { current: week, range } = report;
  return [
    "Tilchi Kids · " + t(language),
    t("Haftalik hisobot") + " · " + range,
    activityText(report, t),
    t(`Mustaqil javoblar soni ${week.independent}. Yordam bilan ${week.assisted}. Topilmagan javoblar soni ${week.missed}.`),
    week.recalled ? t(`Qayta mashqda ${week.recalled} ta javobni yordamsiz topdi.`) : "",
    comparisonText(report, t),
  ].filter(Boolean).join("\n");
}

type ShareClient = {
  share?: Navigator["share"];
  clipboard?: Pick<Clipboard, "writeText">;
};

export async function sendReport(text: string, client: ShareClient = navigator) {
  if (client.share) {
    try {
      await client.share({ text });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  try {
    if (!client.clipboard) return "manual";
    await client.clipboard.writeText(text);
    return "copied";
  } catch {
    return "manual";
  }
}
