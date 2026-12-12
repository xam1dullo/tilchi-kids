import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../apps/web/package.json", import.meta.url))("@playwright/test");
const browser = await chromium.launch();
try {
  for (const [width,height] of [[320,568],[375,667]]) {
    const samples = [];
    for (let i=0;i<3;i++) {
      const page = await browser.newPage({viewport: {width,height},colorScheme:"dark"});
      await page.goto("http://127.0.0.1:5176/?course=ru");
      const click = name => page.getByRole("button",{name,exact:true}).click({ timeout:5000 });
      await click("Oʻyinni boshlash");
      await page.locator("#learner-nickname").fill("Yulduz");
      for (const label of ["6–7","Davom etish","Hayvonlar","Rasm chizish","Davom etish","Quyon","Mevalar","Davom etish","Saqlash","Chiqish"]) await click(label);
      await page.locator(".world-start").waitFor({timeout:5000});
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
      });
      samples.push(await page.evaluate(() => {
        const button = document.querySelector(".world-start").getBoundingClientRect();
        const top = document.querySelector(".rail").getBoundingClientRect().top;
        return Math.max(0,Math.min(100, Math.round(100*(top-button.top)/button.height)));
      }));
      await page.close();
    }
    console.log(width, samples, "median", samples.sort((a,b)=>a-b)[1]);
  }
} finally { await browser.close(); }
