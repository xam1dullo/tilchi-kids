import { expect, test } from "@playwright/test";

for (const [course, entry] of [["en", "home"], ["ru", "invitation"]] as const) {
  test(`an expired ${course} lesson starts a fresh attempt from the ${entry}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.clock.install();
    const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
    const answer = async () => {
      await press("Tushundim");
      const check = page.waitForRequest(request =>
        request.method() === "POST" && new URL(request.url()).pathname.endsWith("/check"));
      await press("Qizil olma");
      await expect(page.locator(".answer-fireworks")).toBeVisible();
      await expect(page.locator(".arena-drops")).toHaveText("1 tomchi");
      return (await check).postDataJSON().attemptId as string;
    };

    await page.goto(`/?course=${course}`);
    await press("Oʻyinni boshlash");
    await press("Oʻtkazib yuborish");
    const original = await answer();
    const restart = page.locator(entry === "home" ? ".world-start" : ".cover-play");
    if (entry === "home") {
      await page.clock.fastForward(24 * 60 * 60_000);
      await page.goto("/");
    } else {
      await page.goto(`/?intro=1&course=${course}`);
      await expect(restart).toHaveText("Darsni davom ettirish");
      await page.clock.fastForward(56 * 60_000);
    }

    await expect(restart).toHaveText("Boshidan boshlash");
    if (entry === "home") {
      await page.setViewportSize({ width: 568, height: 320 });
      await page.evaluate(() => document.fonts.ready);
      const rail = (await page.locator(".rail").boundingBox())!;
      for (const control of [restart, page.locator(".world-map-link")]) {
        await expect(control).toBeInViewport({ ratio: 1 });
        const box = (await control.boundingBox())!;
        expect(box.y + box.height).toBeLessThanOrEqual(rail.y);
      }
      await page.setViewportSize({ width: 320, height: 568 });
    }
    await restart.click();
    await expect(page.locator(`.learn-definition [lang="${course}"]`)).toBeVisible();
    await expect(page.getByText("1/5", { exact: true })).toBeVisible();
    await expect(page.locator(".arena-drops")).toHaveText("0 tomchi");
    await expect(page.locator(".answer-fireworks")).toHaveCount(0);
    const fresh = await answer();
    expect(fresh).toMatch(/^att-/);
    expect(fresh).not.toBe(original);
  });
}
