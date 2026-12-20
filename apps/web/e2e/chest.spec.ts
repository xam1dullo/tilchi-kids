import { expect, test, type Page } from "@playwright/test";

const viewport = { width: 320, height: 568 };
test.use({ viewport, video: { mode: "on", size: viewport } });

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function finishFirstLesson(page: Page) {
  let completions = 0;
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/v1/lessons/colors-1/complete") {
      completions++;
    }
  });
  await page.goto("/?course=en");
  await button(page, "Oʻyinni boshlash").click();
  await button(page, "Tushundim").click();
  for (const answer of ["Qizil olma", "Koʻk", "Sariq", "Qizil qulupnay"]) {
    await button(page, answer).click();
    await button(page, "Davom etish").click();
  }

  await expect(page.locator(".reward-meter")).toContainText("+4 tomchi");
  expect(completions).toBe(1);
  return () => completions;
}

async function openFirstChest(page: Page, pauseReveal = false) {
  const completions = await finishFirstLesson(page);
  await button(page, "Sandiqni ochish").click();
  // The map button can sit on the chest trigger. A click within 300ms and 12px
  // of that opening tap is ignored as a repeat tap.
  await page.waitForTimeout(400);
  const chest = page.locator(".chest-box");
  const timings = await chest.evaluate((node, pause) => {
    const animations = node.getAnimations({ subtree: true });
    // Freeze the early-exit case so a slow CI machine cannot finish it first.
    if (pause) animations.forEach(animation => animation.pause());
    return animations.map(animation => Number(animation.effect!.getComputedTiming().endTime));
  }, pauseReveal);
  await expect(button(page, "Sandiqni ochish")).toHaveCount(0);
  await expect(page.locator(".reward-meter")).toHaveCount(0);
  await expect(chest.getByRole("heading", { name: "Tabriklayman!" })).toBeFocused();
  await expect(chest.locator(".treasure-stage svg").first()).toBeAttached();
  await expect(chest.locator(".treasure-stage .treasure-sticker")).toHaveCount(1);
  for (const action of ["Keyingi dars", "Xaritaga qaytish"]) {
    await expect(button(page, action)).toBeEnabled();
    await expect(button(page, action)).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  return { chest, timings, completions };
}

test.describe("full chest reveal", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a perfect first lesson adds exactly one sticker", async ({ page }) => {
    const { chest, timings, completions } = await openFirstChest(page);
    expect(Math.max(...timings)).toBeGreaterThan(0);
    expect(Math.max(...timings)).toBeLessThanOrEqual(1800);
    await chest.evaluate(async node => {
      await Promise.all(node.getAnimations({ subtree: true }).map(animation => animation.finished));
    });
    await expect(chest.getByRole("heading", { name: "Tabriklayman!" })).toBeVisible();
    await expect(chest.locator("[lang=en]")).toHaveText("Red");
    await expect(chest.getByText("Albomga yangi stiker!", { exact: true })).toBeVisible();
    await expect(chest.locator(".treasure-sticker")).toBeInViewport();
    await button(page, "Xaritaga qaytish").click();
    await expect(page.locator('[aria-current="step"]')).toContainText("Eshitib top");
    const saved = page.waitForResponse(response =>
      response.request().method() === "GET" && new URL(response.url()).pathname === "/v1/path");
    await page.reload();
    const { profile } = await (await saved).json();
    expect(profile.albumIds).toEqual(["w-red"]);
    expect(completions()).toBe(1);
  });
});

test.describe("leaving a chest immediately", () => {
  test.use({ reducedMotion: "no-preference" });

  test("returning to the map does not wait for the reveal", async ({ page }) => {
    const { chest, timings, completions } = await openFirstChest(page, true);
    expect(timings.length).toBeGreaterThan(0);
    await button(page, "Xaritaga qaytish").click();
    await expect(chest).toHaveCount(0);
    await expect(page.locator('[aria-current="step"]')).toContainText("Eshitib top");
    expect(completions()).toBe(1);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the sticker is readable immediately and the next lesson opens", async ({ page }) => {
    const { chest, timings, completions } = await openFirstChest(page);
    expect(timings).toEqual([]);
    await expect(chest.getByText("Albomga yangi stiker!", { exact: true })).toBeVisible();
    await expect(chest.locator("[lang=en]")).toHaveText("Red");
    await page.keyboard.press("Escape");
    await expect(button(page, "Sandiqni ochish")).toBeFocused();
    await button(page, "Sandiqni ochish").click();
    await expect(chest.locator(".treasure-sticker")).toHaveCount(1);
    await expect(chest.locator("[lang=en]")).toHaveText("Red");
    await button(page, "Keyingi dars").press("Enter");
    await expect(chest).toHaveCount(0);
    await expect(page.locator(".learn-definition [lang=en]")).toHaveText("Green");
    expect(completions()).toBe(1);
  });
});

test.describe("repeat taps", () => {
  test.use({ hasTouch: true, reducedMotion: "no-preference" });

  for (const size of [viewport, { width: 390, height: 844 }]) {
    test(`double tapping the chest keeps its sound and sticker at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size);
      const completions = await finishFirstLesson(page);
      const trigger = button(page, "Sandiqni ochish");
      await trigger.scrollIntoViewIfNeeded();
      const box = (await trigger.boundingBox())!;
      const x = Math.round(box.x + box.width / 2);
      const y = Math.round(box.y + box.height / 2);
      // An accidental speaker click cancels the chime even if the sticker stays visible.
      await page.evaluate(() => {
        document.addEventListener("click", event => {
          if ((event.target as Element).closest(".chest-box button")) {
            document.body.dataset.chestAction = "clicked";
          }
        });
      });
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      await expect(page.locator(".chest-box [lang=en]")).toHaveText("Red");
      // Let the repeat-tap guard expire before leaving for the map.
      await page.waitForTimeout(400);
      await expect(page.locator("body")).not.toHaveAttribute("data-chest-action", "clicked");
      await button(page, "Xaritaga qaytish").tap();
      await expect(page.locator('[aria-current="step"]')).toContainText("Eshitib top");
      expect(completions()).toBe(1);
    });
  }
});

test("the lesson supplies sticker details while vocabulary is unavailable", async ({ page }) => {
  await page.route("**/v1/vocabulary**", route => route.fulfill({ json: { words: [] } }));
  const { chest } = await openFirstChest(page);
  await expect(chest.locator("[lang=en]")).toHaveText("Red");
  await expect(chest.getByText("Qizil", { exact: true })).toBeVisible();
  await expect(chest.locator(".treasure-sticker img")).toBeVisible();
});
