import { expect, test, type Page } from "@playwright/test";
import { unlockParentSettings } from "./parent-gate";

const mainSiteLink = (page: Page) => page.locator('a[href^="https://tilchi.uz"]');

test("main site link stays hidden and unreachable by keyboard before the parent check", async ({ page }) => {
  await page.goto("/#parent");
  const summary = page.locator("summary.parent-zone-summary");
  await expect(summary).toBeVisible();
  const link = mainSiteLink(page);
  await expect(link).toHaveCount(1);
  await expect(link).toBeHidden();

  let summaryVisits = 0;
  for (let press = 0; press < 200 && summaryVisits < 2; press++) {
    await page.keyboard.press("Tab");
    expect(await link.evaluate((node) => node === document.activeElement)).toBe(false);
    if (await summary.evaluate((node) => node === document.activeElement)) summaryVisits++;
  }
  expect(summaryVisits, "Tab must go through the whole page and come back to the parent section").toBe(2);
});

for (const width of [320, 390, 1440])
  test(`main site link opens tilchi.uz in the same window by keyboard at ${width}px`, async ({ page, context }) => {
    await page.route("https://tilchi.uz/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>Tilchi</title>" }));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#parent");
    await unlockParentSettings(page);

    const link = page.getByRole("link", { name: "Tilchi asosiy sayti: tilchi.uz", exact: true });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);

    await page.getByRole("link", { name: "Maxfiylik siyosati", exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("https://tilchi.uz/");
    expect(context.pages()).toHaveLength(1);
  });
