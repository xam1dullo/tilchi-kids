import { expect, test, type Page } from "@playwright/test";
import { unlockParentSettings } from "./parent-gate";

function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}

test("Russian progress survives refresh and stays separate from English", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/");
  await press(page, "Rus tili");
  await expect(page.getByRole("button", { name: "Rus tili" })).toHaveAttribute("aria-pressed", "true");
  await press(page, "Oʻyinni boshlash");
  await expect(page.getByText("Красный", { exact: true })).toBeVisible();
  await press(page, "Tushundim");
  await press(page, "Qizil olma");
  await press(page, "Davom etish");
  await expect(page.getByText("3/5", { exact: true })).toBeVisible();
  await page.reload();
  await press(page, "Davom etish");
  await expect(page.getByText("3/5", { exact: true })).toBeVisible();
  await expect(page.locator(".arena-drops")).toContainText("1 tomchi");
  for (const choice of ["Koʻk", "Sariq", "Qizil qulupnay"]) {
    await press(page, choice);
    await press(page, "Davom etish");
  }
  await expect(page.locator(".reward-meter")).toContainText("+4 tomchi");
  await press(page, "Sandiqni ochish");
  await expect(page.locator(".chest-box [lang=ru]")).toBeVisible();
  // The map button can sit on the chest trigger, so an immediate click is ignored.
  await page.waitForTimeout(400);
  await press(page, "Xaritaga qaytish");
  await expect(page.locator('[aria-current="step"]')).toContainText("Eshitib top");
  await press(page, "Profil");
  await unlockParentSettings(page);
  await expect(page.getByText("Oxirgi oʻyin natijasi")).toBeVisible();
  await page.locator(".course-select").selectOption("en");
  await expect(page.getByText("Farzandingiz qanday oʻrganadi?")).toBeVisible();
  await press(page, "Xarita");
  await expect(page.locator(".game-meters")).toContainText("0 XP");
  await press(page, "Oʻyinni boshlash");
  await expect(page.getByText("Red", { exact: true })).toBeVisible();
});

test("Uzbek Cyrillic and target language are independent on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?course=ru");
  await page.locator(".lang-select").selectOption("uz-cyr");
  await expect(page.locator("html")).toHaveAttribute("lang", "uz-Cyrl");
  await expect(page.getByRole("button", { name: "Рус тили" })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".cover-play").click();
  await expect(page.getByText("Красный", { exact: true })).toBeVisible();
  await expect(page.getByText("Қизил", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("market teaches a set of three Russian fruit names with a retry", async ({ page }) => {
  const names = new Map([
    ["Яблоко", "Olma"], ["Банан", "Banan"], ["Виноград", "Uzum"], ["Клубника", "Qulupnay"],
    ["Лимон", "Limon"], ["Черешня", "Gilos"], ["Черника", "Koʻk rezavor"],
  ]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?course=ru#learn");
  await press(page, "Tilchi bozori");
  const prompt = page.locator(".fruit-market button [lang=ru]");
  for (let i = 0; i < 3; i++) {
    const target = names.get(await prompt.innerText())!;
    if (i === 0) {
      const wrong = (await page.locator(".market-stalls button").allInnerTexts()).find(n => n !== target)!;
      await press(page, wrong);
      await expect(page.getByRole("status")).toContainText("Yana tanlab koʻr");
    }
    await press(page, target);
  }
  await expect(page.getByText("Savat toʻldi!")).toBeVisible();
  await press(page, "Xaritaga qaytish");
  await expect(page.locator(".game-meters")).toContainText("0 XP");
});

test("dictionary pages and Uzbek or Russian searches share one selection", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?course=ru#vocab");
  const tiles = page.locator(".vocab-tile");
  await expect(tiles).toHaveCount(8);
  await press(page, "Keyingi");
  await expect(page.locator(".word-pages [aria-live]")).toContainText("2 /");
  const search = page.getByRole("searchbox");
  await search.fill("желтый");
  await expect(page.locator(".vocab-word h2")).toHaveText("Жёлтый");
  await search.fill("qizil");
  await expect(page.locator(".vocab-word h2")).toHaveText("Красный");
  await search.clear();
  await expect(page.locator(".word-pages [aria-live]")).toContainText("1 /");
});
