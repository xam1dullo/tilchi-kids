// Builds the sticky PR brief from the Playwright JSON report of e2e/ui-lint.spec.ts.
// Writes ui-lint-report/lintapple.json (all findings + lintapple summary) and ui-lint-report/brief.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { summarizeFindings } from "lintapple";

const DIR = "ui-lint-report";
const MARKER = "<!-- ui-lint-brief -->";
const MAX_ROWS = 10;

let results;
try {
  results = JSON.parse(readFileSync(`${DIR}/results.json`, "utf8"));
} catch (error) {
  results = { suites: [], errors: [{ message: String(error) }] };
}
const findings = [];
let checks = 0;
const unfinished = [];

function walk(suite) {
  for (const child of suite.suites ?? []) walk(child);
  for (const spec of suite.specs ?? [])
    for (const t of spec.tests) {
      checks++;
      const meta = JSON.parse(t.annotations.find((a) => a.type === "ui-lint")?.description ?? "{}");
      const result = t.results.at(-1);
      const report = result?.attachments.find((a) => a.name === "lintapple findings");
      if (report) {
        const json = JSON.parse(
          report.body ? Buffer.from(report.body, "base64").toString("utf8") : readFileSync(report.path, "utf8"),
        );
        for (const f of json.findings) findings.push({ ...f, ...meta });
      } else if (result?.status !== "passed") {
        unfinished.push(spec.title);
      }
    }
}
for (const suite of results.suites) walk(suite);
// No checks at all means the run did not finish.
const harnessErrors = (results.errors?.length ?? 0) || (checks ? 0 : 1);

const summary = summarizeFindings(findings);
mkdirSync(DIR, { recursive: true });
writeFileSync(`${DIR}/lintapple.json`, `${JSON.stringify({ checks, unfinished, findings, summary }, null, 2)}\n`);

const clip = (value, max) => {
  const text = String(value ?? "").replace(/\s+/g, " ");
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};
const cell = (value, max = 80) => clip(value, max).replace(/\|/g, "\\|");
const code = (value) => (value ? `\`${cell(value).replace(/`/g, "'")}\`` : "");
// Positional selectors are long; the end names the element.
const tail = (value, max = 70) => (value.length > max ? `…${value.slice(-(max - 1))}` : value);
const unique = (values) => [...new Set(values.filter(Boolean))].join(", ");
const show = (v) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v);

const runUrl = process.env.RUN_URL;
const artifact = runUrl ? `[\`ui-lint-report\` artifact](${runUrl}#artifacts)` : "`apps/web/ui-lint-report/` (local)";
const incomplete = unfinished.length + harnessErrors;
const lines = [];

if (!summary.occurrences && !incomplete) {
  lines.push(`✅ UI-lint: 0 findings`, "", `${checks} checks passed.`);
} else {
  lines.push(
    `❌ UI-lint: ${summary.occurrences} findings (${summary.byRule.length} rules)`,
    "",
    `${checks} checks · ${summary.problems} distinct problems · ${summary.failed} failed · ${summary.unresolved} unresolved` +
      (incomplete ? ` · ${incomplete} checks did not finish: ${unfinished.join(", ") || "harness error"}` : ""),
  );
  const groups = [...summary.groups].sort((a, b) => b.occurrences.length - a.occurrences.length);
  if (groups.length) {
    lines.push(
      "",
      "| # | Rule | Element | State | Viewport / theme | Measured | Expected / fix |",
      "| --: | --- | --- | --- | --- | --- | --- |",
    );
    for (const { finding: f, occurrences: o } of groups.slice(0, MAX_ROWS)) {
      const screens = unique(o.map((x) => x.viewport && `${x.viewport.width}×${x.viewport.height}`));
      lines.push(
        `| ${o.length} | ${cell(f.rule)} | ${code(tail(f.elementKey ?? f.selector))} | ${cell(unique(o.map((x) => x.state)))} | ${cell(`${screens} · ${unique(o.map((x) => x.colorScheme))}`)} | ${code(unique(o.map((x) => clip(show(x.actual), 40))))} | ${cell(`${show(f.expected)}. ${f.fix ?? ""}`, 120)} |`,
      );
    }
  }
  const more = groups.length - MAX_ROWS;
  lines.push("", `${more > 0 ? `…and ${more} more. ` : ""}Full report: ${artifact}`);
}
lines.push("", MARKER);

const brief = `${lines.join("\n")}\n`;
writeFileSync(`${DIR}/brief.md`, brief);
process.stdout.write(brief);
