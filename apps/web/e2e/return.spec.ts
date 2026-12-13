import { expect, test } from "@playwright/test";

for (const [home, invite, language] of [
  ["en", "ru", "Ingliz tili"],
  ["ru", "en", "Rus tili"],
]) {
  test(`a preview in ${invite} keeps a paused ${home} answer and its drop`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const invitation = `/?intro=1&course=${invite}`;
    await page.goto(`/?course=${home}`);
    for (const name of ["Oʻyinni boshlash", "Oʻtkazib yuborish", "Tushundim", "Qizil olma"]) {
      await button(name).click();
    }
    await expect(button("Davom etish")).toBeVisible();
    await expect(page.locator(".arena-drops")).toContainText("1 tomchi");

    await page.goto(invitation);
    await page.locator(".intro-tour").click();
    await expect(page.locator(`.first-word-listen [lang="${invite}"]`)).toBeVisible();
    await page.goto("/");
    await expect(page.locator(".course-select")).toHaveValue(home);

    await page.goto(invitation);
    await expect(button(language)).toContainText("2/5");
    await expect(button(language)).toHaveAccessibleDescription("Davom · 2/5");
    await button(language).click();
    const resume = page.locator(".cover-play");
    await expect(resume).toHaveText("Darsni davom ettirish");
    await expect(resume).toBeInViewport({ ratio: 1 });
    await page.locator(".lang-select").selectOption("uz-cyr");
    await expect(page.locator("html")).toHaveAttribute("lang", "uz-Cyrl");
    await page.setViewportSize({ width: 568, height: 320 });
    await expect(resume).toBeInViewport({ ratio: 1 });
    await page.locator(".lang-select").selectOption("uz-lat");
    await expect(page.locator("html")).toHaveAttribute("lang", "uz-Latn");
    await page.setViewportSize({ width: 320, height: 568 });
    await resume.click();
    await expect(page.getByText("2/5", { exact: true })).toBeVisible();
    await expect(page.locator(".arena-feedback")).toBeVisible();
    await button("Davom etish").click();
    await expect(page.getByText("3/5", { exact: true })).toBeVisible();
    await expect(page.locator(".arena-drops")).toContainText("1 tomchi");

    await page.goto(invitation);
    if (invite === "ru") {
      await button("Xarita").click();
      await expect(page.locator("#map-title")).toBeInViewport();
    } else {
      await button("Oʻyinni boshlash").click();
      await button("Oʻtkazib yuborish").click();
      await expect(page.locator(`.learn-definition [lang="${invite}"]`)).toBeVisible();
    }
    await page.goto("/");
    await expect(page.locator(".course-select")).toHaveValue(invite);
  });
}
