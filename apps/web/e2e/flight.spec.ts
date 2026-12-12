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
      expect(art.height).toBeGreaterThan(width * 0.64);
    } else if (width <= 800) {
      expect(panel.x + panel.width).toBeLessThanOrEqual(art.x + 1);
    } else {
      expect(panel.x + panel.width).toBeLessThan(width * 0.45);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole("button", {name:"Rus tili", exact:true}).click();
    await expect(page.getByRole("button", {name:"Rus tili", exact:true})).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", {name:"Xarita", exact:true}).click();
    await expect(page.locator(".world-start")).toBeVisible();
    await expect(page.locator(".course-select")).toHaveValue("ru");
  });
}
