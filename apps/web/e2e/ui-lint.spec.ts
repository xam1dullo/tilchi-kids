import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { expectUI } from "lintapple/playwright";

// expectUI checks only the current page, so viewports × themes come from ui-policy.json and run here.
const policy = JSON.parse(readFileSync(join(import.meta.dirname, "../ui-policy.json"), "utf8")) as {
  viewports: { width: number; height: number }[];
  colorSchemes: ("light" | "dark")[];
};

const WELCOME_KEY = "tilchi_kids_age_group";

async function openPath(page: Page) {
  await page.addInitScript((key) => window.localStorage.setItem(key, "seen"), WELCOME_KEY);
  await page.goto("/");
  await expect(page.locator(".world-library .unit").first()).toBeVisible();
}

const states: Record<string, (page: Page) => Promise<void>> = {
  welcome: async (page) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Tilchi bilan inglizcha oʻyna!" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Oʻyinni boshlash" })).toBeVisible();
  },
  path: openPath,
  lesson: async (page) => {
    await openPath(page);
    const lesson = page.waitForResponse(
      (r) => r.url().endsWith("/v1/lessons/colors-1") && r.ok(),
    );
    await page.locator(".unit").first().locator(".node-btn").first().click();
    await lesson;
    // colors-1 opens on a learn card; continue to the first question with answer options.
    await page.getByRole("button", { name: "Tushundim" }).click();
    await page.getByRole("button", { name: "Davom etish" }).click();
    await expect(page.locator(".lesson-body h1")).toBeVisible();
    await expect(page.locator(".choice-tile").first()).toBeVisible();
  },
  parent: async (page) => {
    await page.goto("/#parent");
    await expect(page.getByRole("heading", { name: "Ota-ona uchun kirish" })).toBeVisible();
  },
  privacy: async (page) => {
    // Vite dev falls back to the SPA for /privacy; Workers assets serve this file there in production.
    await page.goto("/privacy.html");
    await expect(page).toHaveTitle("Maxfiylik siyosati | Tilchi Kids");
    await expect(page.locator("h1")).toBeVisible();
  },
};

for (const [state, reach] of Object.entries(states))
  for (const viewport of policy.viewports)
    for (const colorScheme of policy.colorSchemes)
      test.describe(() => {
        test.use({ viewport, colorScheme });
        test(`${state} ${viewport.width}x${viewport.height} ${colorScheme}`, async ({ page }, testInfo) => {
          testInfo.annotations.push({
            type: "ui-lint",
            description: JSON.stringify({ state, viewport, colorScheme }),
          });
          await reach(page);
          await expectUI(page, testInfo);
        });
      });
