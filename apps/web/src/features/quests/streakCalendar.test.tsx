import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ParentProfile } from "../../api";
import { StreakCalendar } from "./StreakCalendar";
import { buildStreakWeek } from "./streakCalendar";

const baseProfile: ParentProfile = {
  id: "p1",
  parentName: "Ona",
  childName: "Ali",
  dailyGoalMin: 10,
  plan: "free",
  xp: 50,
  dailyXp: 20,
  dailyCorrect: 5,
  streakDays: 3,
  dailyLessonsUsed: 1,
  completedLessonIds: ["colors-1"],
  mistakeWordIds: [],
  albumIds: [],
  weeklyDays: [
    { day: "2026-12-07", lessons: 1, independent: 4, assisted: 0, missed: 0, recalled: 0, wordIds: [] },
    { day: "2026-12-08", lessons: 2, independent: 8, assisted: 0, missed: 0, recalled: 0, wordIds: [] },
  ],
};

describe("buildStreakWeek", () => {
  it("marks completed weeklyDays, today, missed, and upcoming days Monday through Sunday", () => {
    // 2026-12-10 is Thursday (index 3)
    const cells = buildStreakWeek(baseProfile, new Date(2026, 11, 10, 12, 0));
    expect(cells.map((c) => c.labelUz)).toEqual(["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]);
    expect(cells[0]?.state).toBe("done");
    expect(cells[1]?.state).toBe("done");
    expect(cells[2]?.state).toBe("missed");
    expect(cells[3]?.state).toBe("done"); // dailyLessonsUsed = 1 on Thursday
    expect(cells[4]?.state).toBe("upcoming");
  });

  it("marks today as today when no lesson has been done yet", () => {
    const cells = buildStreakWeek(
      { weeklyDays: [], dailyLessonsUsed: 0 },
      new Date(2026, 11, 10, 12, 0),
    );
    expect(cells[3]?.state).toBe("today");
  });
});

describe("StreakCalendar", () => {
  it("renders celebratory streak copy and 7 day cells", () => {
    const html = renderToStaticMarkup(
      <StreakCalendar profile={baseProfile} t={(s) => s} now={new Date(2026, 11, 10, 12, 0)} />,
    );
    expect(html).toContain("3 kun ketma-ket! Ajoyib!");
    expect(html).toContain("3/7");
    expect(html).toContain("Du");
    expect(html).toContain("Ya");
  });

  it("shows Muz qalqon recovery copy when streakCanRecover is true", () => {
    const html = renderToStaticMarkup(
      <StreakCalendar
        profile={baseProfile}
        streakCanRecover
        t={(text) => text}
        now={new Date("2026-12-13T10:00:00Z")}
      />,
    );
    expect(html).toContain("Muz qalqon faol!");
  });
});
