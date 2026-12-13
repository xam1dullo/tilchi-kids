import type { ParentProfile } from "../../api";

export type StreakDayState = "done" | "today" | "missed" | "upcoming";

export type StreakDayCell = {
  dayKey: string;
  labelUz: string;
  lessons: number;
  state: StreakDayState;
};

const WEEKDAY_LABELS_UZ = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"] as const;

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildStreakWeek(
  profile: Pick<ParentProfile, "weeklyDays" | "dailyLessonsUsed" | "lastLessonDay">,
  now: Date = new Date(),
): StreakDayCell[] {
  const todayKey = toDayKey(now);
  // JS getDay(): 0=Sun..6=Sat -> Monday-first offset 0..6
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);

  const lessonsByDay = new Map<string, number>();
  for (const entry of profile.weeklyDays ?? []) {
    lessonsByDay.set(entry.day, (lessonsByDay.get(entry.day) ?? 0) + entry.lessons);
  }
  if (profile.dailyLessonsUsed > 0) {
    lessonsByDay.set(todayKey, Math.max(lessonsByDay.get(todayKey) ?? 0, profile.dailyLessonsUsed));
  } else if (profile.lastLessonDay) {
    lessonsByDay.set(profile.lastLessonDay, Math.max(lessonsByDay.get(profile.lastLessonDay) ?? 0, 1));
  }

  return WEEKDAY_LABELS_UZ.map((labelUz, index) => {
    const cellDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    const dayKey = toDayKey(cellDate);
    const lessons = lessonsByDay.get(dayKey) ?? 0;
    let state: StreakDayState;
    if (lessons > 0) {
      state = "done";
    } else if (dayKey === todayKey) {
      state = "today";
    } else if (dayKey < todayKey) {
      state = "missed";
    } else {
      state = "upcoming";
    }
    return { dayKey, labelUz, lessons, state };
  });
}
