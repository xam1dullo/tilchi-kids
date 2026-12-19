import { expect, test, type Page } from "@playwright/test";
import { unlockParentSettings } from "./parent-gate";

const tap = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("local introduction changes first lesson and survives course changes without sending a name", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const requests: string[] = [];
  page.on("request", r => { if (r.url().includes("/v1/")) requests.push(r.url() + (r.postData() ?? "")); });
  await page.goto("/#parent");
  // Start now enters the lesson, so setup is opened from the profile before the first lesson.
  await page.getByRole("button", { name: /zgartirish/ }).click();
  await page.locator("#learner-nickname").fill("Zukkoy");
  for (const name of ["6–7", "Davom etish", "Dengiz", "Futbol", "Davom etish", "Tulki", "Okean", "Davom etish"]) {
    await tap(page, name);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await expect(page.locator(".learner-summary")).toContainText("Dengiz jonivorlari");
  await tap(page, "Saqlash");
  await tap(page, "Darsga oʻtish");
  await tap(page, "Oʻyinni boshlash");
  await expect(page.locator(".learn-definition")).toContainText(/whale/i);
  await tap(page, "Chiqish");
  await expect(page.locator(".learner-identity")).toContainText("Zukkoy");
  await page.evaluate(() => document.fonts.ready);
  const clearance = await page.evaluate(() =>
    document.querySelector(".rail")!.getBoundingClientRect().top -
    document.querySelector(".world-start")!.getBoundingClientRect().bottom);
  expect(clearance).toBeGreaterThanOrEqual(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
  await page.locator(".course-select").selectOption("ru");
  await expect(page.locator(".learner-identity")).toContainText("Zukkoy");
  await expect(page.locator(".world-hero")).toContainText("Dengiz jonivorlari");
  await page.locator(".learner-identity").click();
  await tap(page, "Davom etish");
  await tap(page, "Davom etish");
  await tap(page, "Mevalar");
  await tap(page, "Quyon");
  await tap(page, "Davom etish");
  await tap(page, "Saqlash");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "berry");
  await tap(page, "Oʻyinni boshlash");
  await expect(page.locator(".learn-definition")).toContainText(/кит/i);
  expect(requests.join(" ")).not.toContain("Zukkoy");
});

test("using a hint then leaving cannot award an independent drop", async ({page}) => {
  await page.goto("/");
  for (const name of ["Oʻyinni boshlash","Tushundim","Eslatma","Chiqish","Davom etish","Qizil olma"]) await tap(page,name);
  await expect(page.getByRole("button", {name:"Davom etish"})).toBeVisible();
  await expect(page.locator(".arena-drops")).toContainText("0 tomchi");
});

test("after a failed completion response the receipt is reused and the alert clears", async ({page}) => {
  await page.route("**/complete", async route => {
    const result = await route.fetch();
    expect(result.ok()).toBeTruthy();
    await route.abort();
  }, { times: 1 });
  await page.goto("/");
  for (const name of ["Oʻyinni boshlash","Tushundim","Qizil olma","Davom etish","Koʻk","Davom etish","Sariq","Davom etish","Qizil qulupnay","Davom etish"]) await tap(page,name);
  await expect(page.getByRole("alert")).toBeVisible();
  await tap(page, "Davom etish");
  await expect(page.locator(".reward-meter")).toContainText("+60 XP");
  await tap(page, "Sandiqni ochish");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("recognition stays local by default and the parent can revoke permission", async ({ page }) => {
  await page.addInitScript(() => { Object.assign(window, {SpeechRecognition: class {}}); });
  await page.goto("/#vocab");
  await expect(page.locator(".vocab-focus")).toBeVisible();
  await expect(page.getByRole("button",{name:"Aytib koʻr"})).toHaveCount(0);
  await tap(page,"Profil");
  await unlockParentSettings(page);
  await tap(page,"Talaffuzni tekshirishga ruxsat berish");
  await page.reload();
  await unlockParentSettings(page);
  await tap(page,"Faqat qurilmada yozish");
  await page.reload();
  await unlockParentSettings(page);
  await expect(page.getByRole("button",{name:"Talaffuzni tekshirishga ruxsat berish"})).toBeVisible();
});

test("a corrected review after feedback is assisted", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Oʻyinni boshlash","Tushundim","Koʻk rezavor","Qizil olma","Davom etish","Koʻk","Davom etish","Sariq","Davom etish","Qizil qulupnay","Davom etish","Koʻk baliq","Qizil atirgul"]) await tap(page,name);
  const done=page.waitForResponse("**/complete");
  await tap(page,"Davom etish");
  expect((await (await done).json()).profile.lastPractice.recalled).toBe(0);
});
