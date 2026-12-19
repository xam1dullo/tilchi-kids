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
  await expect(page.locator(".game-island").first()).toBeVisible();
}

const states: Record<string, (page: Page) => Promise<void>> = {
  welcome: async (page) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Olma bogʻi" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Oʻyinni boshlash" })).toBeVisible();
  },
  path: openPath,
  lesson: async (page) => {
    await page.addInitScript(() => {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.speak = (utterance) => {
        utterance.dispatchEvent(new SpeechSynthesisErrorEvent("error", { utterance, error: "voice-unavailable" }));
      };
    });
    await openPath(page);
    const lesson = page.waitForResponse(
      (r) => r.url().endsWith("/v1/lessons/colors-1") && r.ok(),
    );
    await page.locator(".game-island").locator(".node-btn").first().click();
    await lesson;
    // colors-1 opens on a learn card; continue to the first question with answer options.
    await page.getByRole("button", { name: "Tushundim" }).click();
    await expect(page.locator(".lesson-body h1")).toBeVisible();
    await expect(page.getByRole("button", { name: "Qizil olma", exact: true })).toBeVisible();
    await expect(page.getByText("Find the red fruit.", { exact: true })).toBeVisible();
  },
  parent: async (page) => {
    await page.goto("/#parent");
    await expect(page.locator(".family-view h1")).toBeVisible();
  },
  privacy: async (page) => {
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

test("garden round gives feedback, saves rewards, and opens the next checkpoint", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Oʻyinni boshlash" }).click();
  await page.getByRole("button", { name: "Tushundim" }).click();

  let releaseAnswer = () => {};
  const responseHeld = new Promise<void>((resolve) => {
    releaseAnswer = resolve;
  });
  await page.route("**/v1/lessons/colors-1/check", async (route) => {
    await responseHeld;
    await route.continue();
  }, { times: 1 });

  const wrong = page.getByRole("button", { name: "Koʻk rezavor" });
  await wrong.click();
  await expect(wrong).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".arena-body")).toHaveAttribute("aria-busy", "true");
  releaseAnswer();
  await expect(page.getByRole("status").filter({ hasText: "degani qizil" })).toBeVisible();

  for (const choice of ["Qizil olma", "Koʻk", "Sariq", "Qizil qulupnay", "Qizil atirgul"]) {
    await page.getByRole("button", { name: choice, exact: true }).click();
    if (choice === "Qizil olma") {
      await expect(page.getByRole("img", { name: "Qizil olma savatda" })).toBeVisible();
    }
    await page.getByRole("button", { name: "Davom etish" }).click();
  }

  await expect(page.getByRole("img", { name: "3 tadan 2 yulduz" })).toBeVisible();
  await expect(page.locator(".reward-meter")).toContainText("+3 tomchi");
  await page.getByRole("button", { name: "Sandiqni ochish" }).click();
  await expect(page.getByText("Albomga yangi stiker!")).toBeVisible();
  // The map button can sit on the chest trigger, so an immediate click is ignored.
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Xaritaga qaytish" }).click();
  await page.reload();
  await expect(page.locator('[aria-current="step"]')).toContainText("Eshitib top");
  await expect(page.locator(".game-meters")).toContainText("3 tomchi");
  await expect(page.locator(".game-meters")).toContainText("50 XP");
});

test("memory pavilion saves the bigger deck across reloads", async ({ page }) => {
  await openPath(page);
  await page.getByRole("button", { name: "Juftini top", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Juftini top" })).toBeVisible();
  const score = page.locator(".memory-board").getByRole("status");
  const closed = (position: number) => page.getByRole("button", { name: `Yopiq karta ${position}`, exact: true });

  // Discover matches by turning cards over, independent of the shuffled layout.
  const remaining = new Set([1, 2, 3, 4, 5, 6]);
  for (const first of remaining) {
    remaining.delete(first);
    for (const second of remaining) {
      await closed(first).click();
      await closed(second).click();
      const card = page.locator(".memory-card").nth(first - 1);
      if (await card.getAttribute("disabled") !== null) {
        remaining.delete(second);
        break;
      }
      await expect(score).toContainText("Boshqa juftlikni sinab koʻr.");
      await expect(closed(first)).toBeEnabled();
    }
    expect(remaining.size % 2).toBe(0);
  }

  await expect(score).toContainText("3/3 juftlik");
  await page.getByRole("button", { name: "Yangi kartalar" }).click();
  await expect(score).toContainText("0/4 juftlik");
  await page.getByRole("button", { name: "Chiqish" }).click();
  await expect(page.locator(".orchard-island")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Juftini top", exact: true }).click();
  await expect(score).toContainText("0/4 juftlik");
});
