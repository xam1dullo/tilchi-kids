import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";

const sql = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

it("counts exact return days once per profile and suppresses small cells", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(sql("../migrations/0002_accounts_progress.sql"));
    const insert = db.prepare("INSERT INTO kids_progress(owner_id, snapshot) VALUES (?, ?)");
    function add(id: string, days: number[]) {
      const weeklyDays = days.map(day => ({ day: `2026-12-${String(day).padStart(2, "0")}`, lessons: 3 }));
      insert.run(id, JSON.stringify({ profile: { weeklyDays } }));
    }
    // It is already December 15 in Tashkent.
    const report = db.prepare(sql("returns.sql").replaceAll("'now'", "'2026-12-14 19:00:00'"));
    for (let i = 0; i < 10; i++) {
      add(String(i), i < 5 ? [1, 2, 3, 3, 9] : [7, 10, 14]);
      if (i < 9) add(i + ":ru", [3, 4, 10]);
    }
    add("immature", [8, 9, 15]);
    insert.run("legacy", '{"profile":{}}');
    expect(report.all()).toEqual([{
      first_day: "2026-12-02", last_day: "2026-12-07", course: "en",
      eligible: 10, d1: 5, d1_pct: 50, d7: null, d7_pct: null,
    }]);
    add("9:ru", [2]);
    expect(report.all()[1]).toMatchObject({ course: "ru", eligible: 10, d1: null, d7: null });
  } finally {
    db.close();
  }
});
