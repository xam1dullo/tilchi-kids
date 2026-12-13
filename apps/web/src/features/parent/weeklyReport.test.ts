import { describe, expect, it, vi } from "vitest";
import { sendReport, untilTashkentMidnight, weeklyReport, weeklyText } from "./weeklyReport";
import { toUzScript } from "../../script";

const now = Date.parse("2027-01-01T19:00:00Z"); // 2 January in Tashkent
const day = (date: string, independent = 2) => ({
  day: date,
  lessons: 1,
  independent,
  assisted: 1,
  missed: 1,
  recalled: 1,
  wordIds: ["red", "blue"],
});
const latin = (text: string) => text;

describe("rolling parent report", () => {
  it("rolls over at Tashkent midnight and never includes earlier or future rows", () => {
    expect(untilTashkentMidnight(now - 1)).toBe(1);
    expect(untilTashkentMidnight(now)).toBe(86_400_000);
    const days = [
      day("2026-12-19"),
      day("2026-12-20"),
      day("2026-12-26"),
      day("2026-12-27"),
      day("2027-01-02"),
      day("2027-01-03"),
    ];
    const report = weeklyReport(days, now);
    expect(report.range).toBe("27.12.2026 – 02.01.2027");
    expect(report.current.days).toBe(2);
    expect(report.previous.days).toBe(2);
    expect(report.dailyLessons.map(({ lessons }) => lessons)).toEqual([1, 0, 0, 0, 0, 0, 1]);
    expect(report.dailyLessons[6]?.day).toBe("2027-01-02");
    expect(weeklyReport([day("2026-12-26")], now - 1).current.days).toBe(1);
    expect(weeklyReport([day("2026-12-26")], now).current.days).toBe(0);
  });

  it("counts distinct words, includes repeated lessons and keeps recalls out of the denominator", () => {
    const report = weeklyReport(
      [
        day("2027-01-01"),
        {
          ...day("2027-01-02"),
          lessons: 2,
          wordIds: ["blue", "yellow"],
        },
      ],
      now,
    );
    expect(report.current).toMatchObject({
      days: 2,
      lessons: 3,
      independent: 4,
      assisted: 2,
      missed: 2,
      recalled: 2,
      total: 8,
      words: 3,
    });
    expect(report.comparison).toBeUndefined();
  });

  it("omits unsupported comparisons, even after many questions in a single sitting", () => {
    expect(weeklyReport(undefined, now).current.days).toBe(0);
    expect(weeklyReport([day("2026-12-26", 20), day("2026-12-29"), day("2026-12-30")], now).comparison).toBeUndefined();
    expect(
      weeklyReport([day("2026-12-21", 1), day("2026-12-26", 1), day("2026-12-29"), day("2026-12-30")], now).comparison,
    ).toBeUndefined();
  });

  it("shares course, dates and counts but no word or profile identifiers", () => {
    const rows = [day("2026-12-21", 6), day("2026-12-26", 6), day("2026-12-29"), day("2026-12-30")];
    const report = weeklyReport(
      rows.map((row) => ({ ...row, childName: "Maxfiy", id: "secret" })),
      now,
    );
    expect(report.comparison).toEqual({ current: 50, previous: 75 });
    expect(weeklyText(report, "Rus tili", latin)).toContain("50%");
    const text = weeklyText(report, "Rus tili", (s) => toUzScript(s, "cyr"));
    expect(text).toContain("Рус тили");
    expect(text).toContain("27.12.2026");
    expect(text).toContain("75%");
    expect(text).not.toMatch(/Maxfiy|secret|red|blue/);
  });
});

describe("user initiated sharing", () => {
  it("passes only the selected report into native sharing and never copies on cancel", async () => {
    const writeText = vi.fn();
    const share = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new DOMException("cancel", "AbortError"));
    const client = { share, clipboard: { writeText } };
    expect(await sendReport("sample", client)).toBe("shared");
    expect(share).toHaveBeenCalledWith({ text: "sample" });
    expect(await sendReport("sample", client)).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("allows manual copy if native sharing or the clipboard is unavailable", async () => {
    const writeText = vi.fn();
    expect(await sendReport("sample", { clipboard: { writeText } })).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("sample");
    expect(await sendReport("sample", {})).toBe("manual");
    expect(
      await sendReport("sample", {
        share: vi.fn().mockRejectedValue(new Error("blocked")),
        clipboard: { writeText: vi.fn().mockRejectedValue(new Error("blocked")) },
      }),
    ).toBe("manual");
  });
});
