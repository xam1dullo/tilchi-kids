import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function download(page: Page, name: string) {
  const pending = page.waitForEvent("download");
  await button(page, name).click();
  return readFile(await (await pending).path(), "utf8");
}

async function checkPage(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
}

for (const { width, participant, course, order } of [
  { width: 360, participant: "1", course: "en", order: ["Tanishuv bilan", "Tez boshlash"] },
  { width: 1280, participant: "2", course: "ru", order: ["Tez boshlash", "Tanishuv bilan"] },
]) {
  test(`pilot records both trials in memory and restores them from JSON at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const requests: string[] = [];
    page.on("request", request => {
      if (request.url().includes("/v1/")) requests.push(request.url());
    });
    await page.goto("/pilot.html");
    const participants = page.getByRole("combobox", { name: "Ishtirokchi" });
    await participants.selectOption(participant);
    await page.getByRole("combobox", { name: "Kurs" }).selectOption(course);
    const start = button(page, "Kuzatuvni boshlash");
    const parent = page.getByRole("checkbox", { name: "Ota-ona roziligi" });
    const child = page.getByRole("checkbox", { name: "Bola roziligi" });
    await expect(start).toBeDisabled();
    await parent.check();
    await expect(start).toBeDisabled();
    await parent.uncheck();
    await child.check();
    await expect(start).toBeDisabled();
    await parent.check();
    await checkPage(page);
    await start.click();

    const remove = button(page, "Ishtirokchini oʻchirish");
    for (const [index, name] of order.entries()) {
      if (index === 1) await button(page, "Keyingi urinish").click();
      await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
      await checkPage(page);
      await page.getByLabel("Birinchi javobgacha soniya").fill(String(15 + index));
      await page.getByLabel("Yordam soni").fill(String(index));
      await page.getByLabel("Ortga bosishlar").fill(String(2 - index));
      await page.getByRole("combobox", { name: "Natija" }).selectOption(index ? "skipped" : "complete");
      await button(page, "Saqlash").click();
      await expect(remove).toBeVisible();
      await expect(page.locator("body")).toContainText(`P0${participant}`);
      await checkPage(page);
    }

    const json = await download(page, "JSON saqlash");
    const first = participant === "1" ? "personal" : "quick";
    const second = participant === "1" ? "quick" : "personal";
    expect(JSON.parse(json)).toMatchObject([{
      id: Number(participant),
      course,
      [first]: { outcome: "complete", seconds: 15, help: 0, back: 2 },
      [second]: { outcome: "skipped", seconds: 16, help: 1, back: 1 },
    }]);
    const csv = await download(page, "CSV olish");
    const [header, ...rows] = csv.trim().split(/\r?\n/);
    const columns = header.split(",");
    const totals = rows.map(row => Object.fromEntries(row.split(",").map((v, i) => [columns[i], v])));
    expect(totals).toMatchObject([
      { age: "all", participants: "1", [first + "_completed"]: "1", [second + "_skipped"]: "1" },
      { age: "ages 6-7", participants: "1", [first + "_back"]: "2", [second + "_help"]: "1" },
      { age: "ages 8-10", participants: "0" },
    ]);
    expect(csv).not.toContain(`P0${participant}`);

    await page.reload();
    await expect(start).toBeDisabled();
    await expect(remove).toHaveCount(0);
    const upload = page.getByLabel("JSON yuklash");
    await upload.setInputFiles({ name: "pilot.json", mimeType: "application/json", buffer: Buffer.from(json) });
    await expect(remove).toBeVisible();
    await upload.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from("{") });
    await expect(page.getByRole("alert")).toBeVisible();
    expect(JSON.parse(await download(page, "JSON saqlash"))).toEqual(JSON.parse(json));
    expect(await download(page, "CSV olish")).toBe(csv);
    await checkPage(page);

    page.once("dialog", dialog => dialog.dismiss());
    await remove.click();
    await expect(remove).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await remove.click();
    await expect(remove).toHaveCount(0);
    await checkPage(page);
    expect(requests).toEqual([]);
  });
}

test("follow-ups need fresh permission, ignore interrupted recall and preserve a measured zero", async ({page}) => {
  await page.setViewportSize({width:320, height:568});
  await page.goto("/pilot.html");
  const trial = {outcome: "complete", seconds: 12, help:0, back:0};
  const data = [{id:8, course:"ru", personal:trial, quick:trial, theme:"garden"}];
  await page.getByLabel("JSON yuklash").setInputFiles({
    name:"pilot.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(data))
  });
  const permit = async () => {
    await page.getByLabel("Ota-ona roziligi").check();
    await page.getByLabel("Bola roziligi").check();
  };
  const recall = button(page,"Ertasi kuni · Ranglarni eslash");
  await expect(recall).toBeDisabled();
  await permit();
  await recall.click();
  await expect(page.getByText(/rus tilida/)).toBeVisible();
  await checkPage(page);
  await button(page,"Toʻxtatish").click();
  await expect(recall).toBeDisabled();
  expect(JSON.parse(await download(page,"JSON saqlash"))).toEqual(data);
  await permit();
  await recall.click();
  for(let i=0;i<3;i++){
    await button(page,"Kuzatuvchi uchun").click();
    await button(page,"Yoʻq").click();
  }
  const theme = button(page,"3-uchrashuv · Mavzu tanlash");
  await expect(theme).toBeDisabled();
  await permit();
  await theme.click();
  await checkPage(page);
  await button(page,"1-rasm").click();
  expect(JSON.parse(await download(page,"JSON saqlash"))).toEqual([{...data[0],recall:0,retestTheme:"garden"}]);
});
