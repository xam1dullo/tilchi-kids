import { expect, test } from "@playwright/test";

for (const [width, height] of [[320,568], [390,844], [568,320], [844,390], [768,1024], [1440,900]]) {
  test(`flight cover shows its artwork and primary action at ${width}px`, async ({page}) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const start = page.getByRole("button", {name:"Oʻyinni boshlash"});
    await expect(start).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    await expect(start).toBeInViewport({ratio:1});
    const img = page.locator(".cover-art img");
    await img.evaluate((node: HTMLImageElement) => node.decode());
    const art = (await img.boundingBox())!;
    const header = (await page.locator(".cover-tools").boundingBox())!;
    expect(art.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    const panel = (await page.locator(".cover-entry").boundingBox())!;
    if (height > width) {
      expect(art.y + art.height * 0.85).toBeLessThan(panel.y);
      // 320px cover art is intentionally smaller so the start button stays on the first screen.
      expect(art.height).toBeGreaterThan(width * 0.4);
    } else if (width <= 800) {
      expect(panel.x + panel.width).toBeLessThanOrEqual(art.x + 1);
    } else {
      expect(panel.x + panel.width).toBeLessThan(width * 0.45);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole("button", {name:"Rus tili", exact:true}).click();
    await expect(page.getByRole("button", {name:"Rus tili", exact:true})).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", {name:"Xarita", exact:true}).click();
    await expect(page.locator("#map-title")).toBeInViewport();
    await page.getByRole("button", {name: "Darsga qaytish"}).click();
    await expect(page.locator(".world-start")).toBeVisible();
    await expect(page.locator(".course-select")).toHaveValue("ru");
  });
}

for (const [width, height] of [[320, 568], [1440, 900]]) {
  test(`journey map and confirmed answer feedback at ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height});
    const press = (name: string) => page.getByRole("button", {name, exact: true}).click();
    await page.goto("/?course=en#learn");
    const map = page.locator(".world-map-link");
    const start = page.locator(".world-start");
    await expect(map).toBeInViewport({ratio: 1});
    await expect(start).toBeInViewport({ratio: 1});
    if (width === 320) {
      const rail = (await page.locator(".rail").boundingBox())!;
      const button = (await start.boundingBox())!;
      expect(button.y + button.height).toBeLessThanOrEqual(rail.y);
    }
    await map.click();
    const atlas = page.locator(".world-atlas");
    const current = atlas.locator('button[aria-pressed="true"]');
    await expect(current).toBeInViewport();
    await expect(current.locator(".atlas-art")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(atlas.locator("button[aria-pressed]:disabled").first()).toBeDisabled();
    await current.click();
    await expect(start).toBeInViewport({ratio: 1});
    await start.click();
    await press("Tushundim");
    // Decorative fireworks were removed; a confirmed correct answer marks the chosen tile.
    const burst = page.locator(".choice-won");
    await expect(burst).toHaveCount(0);
    await press("Koʻk rezavor");
    await expect(page.getByRole("status").filter({hasText: "degani qizil"})).toBeVisible();
    await expect(burst).toHaveCount(0);
    await press("Qizil olma");
    await expect(burst.first()).toBeVisible();
    await expect(burst.locator("svg")).toHaveCount(1);
    await press("Davom etish");
    await expect(burst).toHaveCount(0);
    await expect(page.getByRole("button", {name:"Koʻk",exact:true})).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
