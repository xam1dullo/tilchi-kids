const heroes = ["owl", "fox", "rabbit", "bear"] as const;
const themes = ["garden", "ocean", "berry"] as const;

export type Trial = {
  outcome: "complete" | "skipped" | "stopped";
  seconds: number | null;
  help: number;
  back: number;
};

export type Entry = {
  id: number;
  course: "en" | "ru";
  personal?: Trial;
  quick?: Trial;
  hero?: (typeof heroes)[number];
  theme?: (typeof themes)[number];
  retestTheme?: (typeof themes)[number];
  recall?: number;
};

export type Dataset = Entry[];

function record(value: unknown, fields: string[]): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => fields.includes(key))
  );
}

function count(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max;
}

function trial(value: unknown): value is Trial {
  return (
    record(value, ["outcome", "seconds", "help", "back"]) &&
    (value.outcome === "complete" || value.outcome === "skipped" || value.outcome === "stopped") &&
    (value.seconds === null || (typeof value.seconds === "number" && value.seconds >= 0 && value.seconds <= 1800)) &&
    count(value.help, 99) &&
    count(value.back, 99)
  );
}

function entry(value: unknown): value is Entry {
  return (
    record(value, ["id", "course", "personal", "quick", "hero", "theme", "retestTheme", "recall"]) &&
    count(value.id, 12) &&
    value.id > 0 &&
    (value.course === "en" || value.course === "ru") &&
    (value.personal === undefined || trial(value.personal)) &&
    (value.quick === undefined || trial(value.quick)) &&
    (value.hero === undefined || heroes.some((hero) => hero === value.hero)) &&
    (value.theme === undefined || themes.some((theme) => theme === value.theme)) &&
    (value.retestTheme === undefined || themes.some((theme) => theme === value.retestTheme)) &&
    (value.recall === undefined || count(value.recall, 3))
  );
}

export function parseDataset(raw: string): Dataset {
  // Never include pasted content in errors, even for malformed JSON.
  const invalid = new Error("Kuzatuv ma’lumotlari noto‘g‘ri.");
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw invalid;
  }
  if (
    !Array.isArray(data) ||
    data.length > 12 ||
    !data.every(entry) ||
    new Set(data.map((row) => row.id)).size !== data.length
  )
    throw invalid;

  // JSON.parse silently overwrites duplicate keys. All accepted string values
  // are fixed tokens, so each colon in a valid export belongs to one field.
  const fields = data.reduce((n, row) => n + Object.keys(row).length + (row.personal ? 4 : 0) + (row.quick ? 4 : 0), 0);
  if (raw.split(":").length - 1 !== fields) throw invalid;
  return data;
}

export function dumpDataset(data: Dataset): string {
  return JSON.stringify(parseDataset(JSON.stringify(data)), null, 2);
}

function median(values: number[]) {
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  if (!values.length) return null;
  const upper = values[middle] ?? 0;
  const lower = values[middle - 1] ?? upper;
  return values.length % 2 ? upper : (lower + upper) / 2;
}

function trialSummary(data: Dataset, mode: "personal" | "quick") {
  const trials = data.flatMap((row) => row[mode] ?? []);
  const complete = trials.filter((t) => t.outcome === "complete");
  const times = complete.flatMap((t) => t.seconds ?? []);
  return {
    completed: complete.length,
    skipped: trials.filter((t) => t.outcome === "skipped").length,
    stopped: trials.filter((t) => t.outcome === "stopped").length,
    timed: times.length,
    median: median(times),
    independent: complete.filter((t) => !t.help).length,
  };
}

export function summary(data: Dataset) {
  const differences = data.flatMap(({ personal, quick }) =>
    personal?.outcome === "complete" &&
    quick?.outcome === "complete" &&
    personal.seconds !== null &&
    quick.seconds !== null
      ? [personal.seconds - quick.seconds]
      : [],
  );
  const pairs = data.filter((row) => row.theme && row.retestTheme);
  return {
    personal: trialSummary(data, "personal"),
    quick: trialSummary(data, "quick"),
    recallN: data.filter((row) => row.recall !== undefined).length,
    recallTotal: data.reduce((sum, row) => sum + (row.recall ?? 0), 0),
    timedPairs: differences.length,
    personalMinusQuick: median(differences),
    pairedN: data.filter((row) => row.personal?.outcome === "complete" && row.quick?.outcome === "complete").length,
    stableTheme: pairs.filter((row) => row.theme === row.retestTheme).length,
    themePairs: pairs.length,
  };
}

function totals(age: string, rows: Dataset) {
  const { personal, quick, ...other } = summary(rows);
  const result: Record<string, string | number | null> = { age, participants: rows.length };
  for (const mode of ["personal", "quick"] as const) {
    for (const [key, value] of Object.entries(mode === "personal" ? personal : quick)) {
      result[mode + "_" + key] = value;
    }
    for (const key of ["help", "back"] as const) {
      result[mode + "_" + key] = rows.reduce((sum, row) => sum + (row[mode]?.[key] ?? 0), 0);
    }
  }
  for (const hero of heroes) result["hero_" + hero] = rows.filter((row) => row.hero === hero).length;
  for (const theme of themes) {
    result["theme_" + theme] = rows.filter((row) => row.theme === theme).length;
    result["retestTheme_" + theme] = rows.filter((row) => row.retestTheme === theme).length;
  }
  return { ...result, ...other };
}

export function aggregateCsv(data: Dataset): string {
  const valid = parseDataset(JSON.stringify(data));
  const groups = [
    totals("all", valid),
    totals(
      "ages 6-7",
      valid.filter((row) => row.id <= 6),
    ),
    totals(
      "ages 8-10",
      valid.filter((row) => row.id > 6),
    ),
  ];
  return (
    [Object.keys(groups[0] ?? {}), ...groups.map((row) => Object.values(row))]
      .map((row) => row.join(","))
      .join("\r\n") + "\r\n"
  );
}
