import { expect, test } from "@playwright/test";

for (const { course, width, height, words, firstLesson } of [
  { course: "en", width: 390, height: 844, words: ["Apple", "Lemon", "Banana"], firstLesson: /^Red$/i },
  { course: "ru", width: 1440, height: 900, words: ["Яблоко", "Лимон", "Банан"], firstLesson: /^Красный$/i },
]) {
  test(`a returning learner can preview ${course} without spending a lesson at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem("tilchi_kids_age_group", "seen");
      localStorage.setItem("tilchi_kids_welcome_ru", "seen");
    });
    const writes: string[] = [];
    page.on("request", request => {
      const { pathname } = new URL(request.url());
      if (request.method() === "POST" && /^\/v1\/(lessons|training|mini-games)\//.test(pathname)) {
        writes.push(pathname);
      }
    });
    await page.goto(`/?intro=1&course=${course}`);
    const start = page.locator(".cover-play");
    await expect(start).toBeEnabled();
    await page.locator(".intro-tour").click();
    const demo = page.locator("#demo .first-word");
    const prompt = demo.locator(".first-word-listen");
    await expect(prompt).toBeInViewport();
    await expect(prompt).toContainText(words[0]);
    await demo.locator('[data-fruit="banana"]').click();
    await expect(demo.getByRole("status")).toContainText("Yana urinib koʻr");
    await expect(prompt).toContainText(words[0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    for (const [i, fruit] of ["apple", "lemon", "banana"].entries()) {
      await expect(prompt).toContainText(words[i]);
      await demo.locator(`[data-fruit="${fruit}"]`).click();
      await demo.locator(".first-word-next").click();
    }
    await expect(prompt).toContainText(words[0]);
    const question = page.locator("#questions details").first();
    await question.locator("summary").click();
    await expect(question).toHaveJSProperty("open", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.locator(".intro-start").click();
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(writes).toEqual([]);
    await start.click();
    await page.getByRole("button", { name: "Oʻtkazib yuborish" }).click();
    await expect(page.locator(`.learn-definition [lang="${course}"]`)).toHaveText(firstLesson);
  });
}
