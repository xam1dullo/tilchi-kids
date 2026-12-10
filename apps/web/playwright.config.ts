import { defineConfig } from "@playwright/test";

// ui-lint gate: local stack only (local D1, wrangler dev, vite). Never production.
// 127.0.0.1 is in env.dev ALLOWED_ORIGINS. UI_LINT_API_PORT avoids a running `pnpm dev`.
const API_PORT = process.env.UI_LINT_API_PORT ?? "8789";
const WEB = "http://127.0.0.1:5176";
const API = `http://127.0.0.1:${API_PORT}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  outputDir: "ui-lint-report/test-results",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "ui-lint-report/results.json" }],
    ["html", { outputFolder: "ui-lint-report/html", open: "never" }],
  ],
  use: {
    baseURL: WEB,
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: [
    {
      command:
        `pnpm --dir ../.. db:migrate:local && pnpm --dir ../api exec wrangler dev --env dev --local --ip 127.0.0.1 --port ${API_PORT}`,
      url: `${API}/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: "pnpm exec vite --host 127.0.0.1 --port 5176 --strictPort",
      url: WEB,
      env: { VITE_API_URL: API },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
