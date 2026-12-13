import { describe, expect, it } from "vitest";
import { aggregateCsv, dumpDataset, parseDataset, summary, type Dataset, type Trial } from "./model";

const complete: Trial = { outcome: "complete", seconds: 12, help: 0, back: 1 };
const sample: Dataset = [
  {
    id: 1,
    course: "en",
    personal: complete,
    quick: complete,
    hero: "owl",
    theme: "ocean",
    retestTheme: "ocean",
    recall: 0,
  },
  {
    id: 6,
    course: "ru",
    personal: { ...complete, seconds: 2, help: 1 },
    theme: "berry",
    retestTheme: "garden",
    recall: 3,
  },
  { id: 7, course: "ru", personal: { ...complete, outcome: "stopped" }, theme: "ocean" },
  { id: 8, course: "en", personal: { ...complete, outcome: "skipped" } },
  { id: 12, course: "en", personal: { ...complete, seconds: null } },
];

describe("observer data", () => {
  it("round-trips partial observations and boundary values", () => {
    const rows: Dataset = [
      ...sample,
      {
        id: 9,
        course: "en",
        quick: { ...complete, seconds: 1800, help: 99, back: 99 },
      },
    ];
    expect(parseDataset(dumpDataset(rows))).toEqual(rows);
    expect(parseDataset("[]")).toEqual([]);
  });

  it("rejects duplicate IDs and duplicate fields without echoing pasted text", () => {
    expect(() => dumpDataset([...sample, ...sample.slice(0, 1)])).toThrow();
    expect(() => parseDataset('[{"id":1,"id":2,"course":"ru"}]')).toThrow();
    expect(() => parseDataset("private name")).toThrow(/^Kuzatuv/);
  });

  it("rejects unknown fields, invalid categories, missing values and out-of-range numbers", () => {
    for (const patch of [
      { id: 0 },
      { id: 13 },
      { id: 1.5 },
      { id: "1" },
      { course: "uz" },
      { course: undefined },
      { name: "private" },
      { hero: "cat" },
      { theme: "blue" },
      { retestTheme: null },
      { recall: 4 },
      { recall: 0.5 },
      { recall: -1 },
      { quick: [] },
      { personal: null },
    ]) {
      expect(() => parseDataset(JSON.stringify([{ ...sample[0], ...patch }]))).toThrow();
    }
    for (const patch of [
      { outcome: "unknown" },
      { seconds: -1 },
      { seconds: 1801 },
      { seconds: undefined },
      { help: 100 },
      { help: false },
      { back: 1.5 },
      { back: -1 },
      { notes: "private" },
    ]) {
      const rows = [{ ...sample[0], quick: { ...complete, ...patch } }];
      expect(() => parseDataset(JSON.stringify(rows))).toThrow();
    }
    expect(() => parseDataset("{}")).toThrow();
  });

  it("keeps completion, timing, recall and paired observations separate", () => {
    expect(summary(sample)).toEqual({
      personal: { completed: 3, skipped: 1, stopped: 1, independent: 2, timed: 2, median: 7 },
      quick: { completed: 1, skipped: 0, stopped: 0, independent: 1, timed: 1, median: 12 },
      recallN: 2,
      recallTotal: 3,
      pairedN: 1,
      timedPairs: 1,
      personalMinusQuick: 0,
      stableTheme: 1,
      themePairs: 2,
    });
    expect(summary([]).quick.median).toBeNull();
    expect(summary([{ id: 1, course: "ru", quick: { ...complete, seconds: 0 } }]).quick.median).toBe(0);
  });

  it("compares times within completed pairs, excluding absent and skipped responses", () => {
    const quick = complete;
    const pair = (seconds: number | null) => ({ ...complete, seconds });
    expect(
      summary([
        { id: 1, course: "ru", quick, personal: pair(8) },
        { id: 2, course: "ru", quick, personal: pair(10) },
        { id: 3, course: "ru", quick, personal: pair(null) },
        { id: 4, course: "en", quick, personal: { ...complete, outcome: "skipped" } },
      ]),
    ).toMatchObject({ pairedN: 3, timedPairs: 2, personalMinusQuick: -3 });
    expect(summary([]).personalMinusQuick).toBeNull();
  });

  it("exports only overall and age totals, leaving missing medians blank", () => {
    const [keys, ...rows] = aggregateCsv(sample)
      .trimEnd()
      .split("\r\n")
      .map((line) => line.split(","));
    expect(keys).not.toContain("id");
    expect(rows).toHaveLength(3);
    const [all, younger, older] = rows.map((row) =>
      Object.fromEntries((keys ?? []).map((key, i) => [key, row[i] ?? ""])),
    );
    expect(all).toMatchObject({ participants: "5", personal_help: "1", personal_back: "5", theme_ocean: "2" });
    expect(younger).toMatchObject({ age: "ages 6-7", participants: "2", hero_owl: "1", personal_median: "7" });
    expect(older).toMatchObject({ age: "ages 8-10", participants: "3", hero_owl: "0", personal_median: "" });
  });
});
