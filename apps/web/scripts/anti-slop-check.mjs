#!/usr/bin/env node
// Static anti-slop check for apps/web/src. Zero dependencies.
// Usage: node scripts/anti-slop-check.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
const srcRoot = join(webRoot, "src");
// src/pilot (moderator pilot page) is outside the redesign scope.
const excludedDirs = new Set(["pilot"]);
const celebration = "features/reward/celebration.css";
const extensions = new Set([".css", ".ts", ".tsx"]);
const allowedWeights = new Set(["400", "700", "normal", "bold", "inherit"]);
const badShorthandWeights = /^(100|200|300|500|600|800|900|lighter|bolder)$/;

const rules = [
  {
    id: "banned-font",
    test: (line) => /\binter\b/i.test(line) || /instrument\s+serif/i.test(line) || /\bgeist\b/i.test(line) || /\bmonospace\b/i.test(line),
    message: "banned font (Inter, Instrument Serif, Geist, monospace)",
  },
  { id: "em-dash", test: (line) => line.includes("\u2014"), message: "em dash" },
  { id: "pill", test: (line) => /border-radius:\s*999px/.test(line), message: "pill radius (999px)" },
  {
    id: "divider",
    test: (line) => /<hr\b/.test(line) || /border-(top|bottom|block-start|block-end):/.test(line),
    message: "divider (hr or top/bottom border)",
  },
  {
    id: "animation",
    test: (line) => /@keyframes\b/.test(line) || /(^|[;{\s])animation(-name)?\s*:/.test(line),
    message: "animation outside features/reward/celebration.css",
    skip: (file) => file === celebration,
  },
  { id: "small", test: (line) => /<small[\s/>]/.test(line), message: "<small> micro text", only: ".tsx" },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!(dir === srcRoot && excludedDirs.has(name))) walk(path, out); }
    else if (extensions.has(name.slice(name.lastIndexOf(".")))) out.push(path);
  }
  return out;
}

// Blank out comments (keeping newlines) so commented-out rules do not count.
function stripComments(text, ext) {
  const blank = (m) => m.replace(/[^\n]/g, " ");
  let out = text.replace(/\/\*[\s\S]*?\*\//g, blank);
  if (ext !== ".css") out = out.replace(/(^|[^:"'\x60\\])\/\/[^\n]*/g, (m, pre) => pre + blank(m.slice(pre.length)));
  return out;
}

const findings = [];
for (const path of walk(srcRoot).sort()) {
  const file = relative(srcRoot, path).split(sep).join("/");
  const ext = path.slice(path.lastIndexOf("."));
  const lines = stripComments(readFileSync(path, "utf8"), ext).split("\n");
  lines.forEach((line, index) => {
    const at = "src/" + file + ":" + (index + 1);
    for (const rule of rules) {
      if (rule.only && rule.only !== ext) continue;
      if (rule.skip && rule.skip(file)) continue;
      if (rule.test(line)) findings.push(at + "  [" + rule.id + "] " + rule.message + ": " + line.trim().slice(0, 120));
    }
    for (const m of line.matchAll(/font-?[wW]eight\s*[:=]\s*["']?([\w]+)/g)) {
      if (!allowedWeights.has(m[1]) && !/^(var|calc)$/.test(m[1])) {
        findings.push(at + "  [font-weight] disallowed weight " + m[1] + " (only 400, 700, normal, bold, inherit)");
      }
    }
    if (ext === ".css") {
      for (const m of line.matchAll(/(^|[;{\s])font:\s*([^;}]+)/g)) {
        const weight = m[2].trim().split(/\s+/)[0];
        if (badShorthandWeights.test(weight)) findings.push(at + "  [font-weight] disallowed weight " + weight + " in font shorthand");
      }
    }
  });
}

if (findings.length) {
  console.error(findings.join("\n"));
  console.error("\nanti-slop: " + findings.length + " issue(s) in apps/web/src");
  process.exit(1);
}
console.log("anti-slop: clean");
