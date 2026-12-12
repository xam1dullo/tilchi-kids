import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 } });

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function finishColors(page: Page, course: "en" | "ru", assisted: boolean) {
  await page.goto(`/?course=${course}`);
  const steps = [
    "Oʻyinni boshlash", "Oʻtkazib yuborish", "Tushundim",
    ...(assisted ? ["Koʻk rezavor"] : []),
    "Qizil olma", "Davom etish", "Koʻk", "Davom etish", "Sariq", "Davom etish", "Qizil qulupnay",
    ...(assisted ? ["Davom etish", "Koʻk baliq", "Qizil atirgul"] : []),
  ];
  for (const name of steps) await button(page, name).click();
  const completion = page.waitForResponse(response => new URL(response.url()).pathname.endsWith("/complete"));
  await button(page, "Davom etish").click();
  const { profile } = await (await completion).json();
  expect(profile.lastPractice.reviewWordIds).toEqual(assisted ? ["w-red"] : []);
  await expect(page.locator(".reward-meter")).toBeVisible();
}

for (const [course, target, distractors] of [
  ["en", "Red", /^(Blue|Green|Yellow|Orange|Purple|Pink|White|Black|Brown)$/],
  ["ru", "Красный", /^(Синий|Зелёный|Жёлтый|Оранжевый|Фиолетовый|Розовый|Белый|Чёрный|Коричневый)$/],
] as const) {
  test(`${course} review allows exit and retry without changing rewards or contacting the API`, async ({ page }) => {
    await finishColors(page, course, true);
    const meter = page.locator(".reward-meter");
    const reward = await meter.innerText();
    const requests: string[] = [];
    page.on("request", request => {
      if (new URL(request.url()).pathname.startsWith("/v1/")) requests.push(request.url());
    });

    const start = button(page, "Soʻzni top");
    const game = page.locator(".rescue-game");
    await start.click();
    await expect(game).toBeVisible();
    await button(page, "Chiqish").click();
    await expect(game).toBeHidden();
    await expect(meter).toHaveText(reward, { useInnerText: true });

    await start.click();
    await page.evaluate(() => {
      window.speechSynthesis.speak = utterance => {
        document.body.dataset.spoken = utterance.lang + "/" + utterance.text;
        utterance.onend?.(new SpeechSynthesisEvent("end", {utterance}));
      };
    });
    await button(page, "Soʻzni eshitish").click();
    await expect(page.locator("body")).toHaveAttribute("data-spoken", (course === "ru" ? "ru-RU/" : "en-US/") + target);
    const wrong = game.getByRole("button", { name: distractors }).first();
    const finish = button(page, "Natijaga qaytish");
    await wrong.click();
    await expect(wrong).toBeDisabled();
    await expect(finish).toBeHidden();
    await game.getByRole("button", { name: target, exact: true }).click();
    await finish.click();
    await expect(game).toBeHidden();
    await expect(meter).toHaveText(reward, { useInnerText: true });
    await start.click();
    await expect(finish).toBeHidden();
    await expect(game.locator(".rescue-choices button:disabled")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(start).toBeFocused();
    expect(requests).toEqual([]);

    await button(page, "Sandiqni ochish").click();
    await expect(page.locator(`.chest-box [lang=${course}]`)).toBeVisible();
  });
}

test("a perfect lesson skips word rescue", async ({ page }) => {
  await finishColors(page, "en", false);
  await expect(button(page, "Soʻzni top")).toHaveCount(0);
  await expect(button(page, "Sandiqni ochish")).toBeEnabled();
});

test("three different misses give three playable questions, then the child can continue", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("tilchi_muted", "yes"));
  await page.goto("/?course=en");
  for (const label of [
    "Oʻyinni boshlash", "Oʻtkazib yuborish", "Tushundim",
    "Koʻk rezavor", "Qizil olma", "Davom etish",
    "Qizil", "Koʻk", "Davom etish",
    "Qizil", "Sariq", "Davom etish",
    "Qizil qulupnay", "Davom etish",
    "Qizil atirgul", "Davom etish",
    "Koʻk rezavor", "Davom etish",
    "Sariq joʻja", "Davom etish", "Soʻzni top",
  ]) await button(page, label).click();
  const game = page.getByRole("dialog");
  await expect(button(page, "Soʻzni eshitish")).toHaveCount(0);
  for (const [index, answer] of ["Red", "Blue", "Yellow"].entries()) {
    await expect(game).toContainText(`${index + 1} / 3`);
    await expect(game.getByRole("heading")).toBeFocused();
    await game.getByRole("button", {name: answer, exact: true}).click();
    const next = button(page, index === 2 ? "Natijaga qaytish" : "Keyingi soʻz");
    await expect(next).toBeInViewport({ratio: 1});
    await next.click();
  }
  await expect(button(page, "Soʻzni top")).toBeFocused();
  await button(page, "Xaritaga qaytish").click();
  await expect(page.locator(".world-start")).toBeVisible();
});
