import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../apps/web/package.json", import.meta.url))("@playwright/test");
const browser = await chromium.launch();
try {
  for (const course of ["en", "ru"]) {
    const trials = [];
    for (let i = 0; i < 3; i++) {
      const page = await browser.newPage({ viewport: {width: 360, height: 640} });
      const paths = [];
      page.on("request", req => {
        const path = new URL(req.url()).pathname;
        if (path.startsWith("/v1/") && req.method() !== "OPTIONS") paths.push(path);
      });
      await page.goto("http://127.0.0.1:5176/?course=" + course, {waitUntil:"networkidle"});
      await page.locator(".cover-play:enabled").waitFor({timeout: 8000});
      if (!paths.includes("/v1/path") || await page.locator('[role=alert]').count()) throw Error("invalid trial");
      trials.push(paths.length);
      await page.close();
    }
    console.log(course, trials, "median", [...trials].sort((a,b)=>a-b)[1]);
  }
} finally { await browser.close(); }
