import { expect, test } from "@playwright/test";
import { unlockParentSettings } from "./parent-gate";

test("course, script and vocabulary selection stay in context", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const start = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole("button", { name: "Rus tili", exact: true }).click();
  await expect(page.locator(".course-options [aria-pressed=true]")).toContainText("Привет!");
  await page.getByRole("button", { name: "Xarita", exact: true }).click();
  await page.getByRole("button", { name: "Lugʻat" }).click();
  const search = page.getByRole("searchbox");
  for (const term of ["қизил", "krasniy"]) {
    await search.fill(term);
    const word = page.locator(".vocab-tile").filter({ hasText: "Красный" }).first();
    await word.click();
    await expect(page.locator("#vocab-current")).toBeInViewport();
    await page.locator(".vocab-return").click();
    await expect(word).toBeFocused();
    await expect(search).toHaveValue(term);
  }
  await page.locator(".course-select").selectOption("en");
  await expect(page.locator(".vocab-tile [lang=en]").first()).toBeVisible();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(start);
});

test("stalled speech, pending drops and the final challenge", async ({ page }) => {
  await page.addInitScript(() => { window.speechSynthesis.speak = () => {}; });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  for (const name of ["Oʻyinni boshlash", "Oʻtkazib yuborish", "Tushundim", "Qizil olma", "Davom etish"]) await press(name);
  await expect(page.locator(".prompt-transcript")).toContainText("Find blue.");
  await press("Koʻk");
  await press("Davom etish");
  await press("Matnni koʻrsat");
  await expect(page.locator(".prompt-transcript")).toContainText("Find yellow.");
  await press("Chiqish");
  await expect(page.locator(".world-hero")).toContainText("Savol 4/5");
  await expect(page.locator(".world-hero")).toContainText("2 tomchi");
  await press("Davom etish");
  await press("Sariq");
  await press("Davom etish");
  await expect(page.getByText(/Maxsus sinov/)).toBeVisible();
  await press("Qizil qulupnay");
  await press("Davom etish");
  await expect(page.locator(".practice-words button")).toHaveCount(3);
  await expect(page.locator(".reward-room")).toContainText("Hammasi toʻgʻri!");
  await press("Xaritaga qaytish");
  await press("Ota-ona");
  await unlockParentSettings(page);
  await expect(page.getByText("Haftalik hisobot", { exact: true })).toBeVisible();
});
