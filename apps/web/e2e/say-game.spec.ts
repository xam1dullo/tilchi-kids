import { devices, expect, test, type Page } from "@playwright/test";
import { unlockParentSettings } from "./parent-gate";

test.use({
  ...devices["Pixel 7"],
  deviceScaleFactor: 1,
  permissions: ["microphone"],
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
});

async function openSayGame(page: Page) {
  await page.goto("/#parent");
  await unlockParentSettings(page);
  await page.getByRole("button", { name: "Talaffuzni tekshirishga ruxsat berish" }).tap();
  await page.getByRole("button", { name: "Xarita", exact: true }).tap();
  await page.getByRole("button", { name: "Ayt", exact: true }).tap();
  const picture = page.getByRole("img", { name: "Qizil", exact: true });
  await expect(picture).toBeVisible();
  await expect(picture.locator("img")).toHaveAttribute("src", "/art/fruit/apple.webp");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(412);
}

test("Ayt gives feedback on a phone and advances to the next picture", async ({ page }) => {
  await page.addInitScript(() => {
    const replies = ["green", "red", "blue"];
    class Recognition {
      onresult?: (event: { results: Array<Array<{ transcript: string }>> }) => void;
      onend?: () => void;

      start() {
        const transcript = replies.shift() ?? "";
        queueMicrotask(() => {
          this.onresult?.({ results: [[{ transcript }]] });
          this.onend?.();
        });
      }

      abort() {
        this.onend?.();
      }
    }
    Object.defineProperty(window, "SpeechRecognition", { value: Recognition });
  });

  await openSayGame(page);
  const speak = page.getByRole("button", { name: "Inglizcha ayt", exact: true });
  const feedback = page.getByRole("status");
  await speak.tap();
  await expect(feedback).toHaveText("Yana bir bor aytib koʻr!");
  await speak.tap();
  await expect(feedback).toHaveText("Zoʻr! Toʻgʻri aytding.");
  await expect(page.getByText("Red", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Keyingi rasm" }).tap();
  await expect(page.getByRole("img", { name: "Koʻk", exact: true })).toBeVisible();
  await speak.tap();
  await expect(feedback).toHaveText("Zoʻr! Toʻgʻri aytding.");
  await page.getByRole("button", { name: "Keyingi rasm" }).tap();
  await page.getByRole("button", { name: "Yakunlash" }).tap();
  await expect(page.getByText("2 ta soʻzni topding!", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Xaritaga qaytish" }).tap();
  await expect(page.getByRole("button", { name: "Ayt", exact: true })).toBeVisible();
});

for (const repliesAfterStop of [true, false]) {
  test(`Ayt ${repliesAfterStop ? "accepts a result after listening stops" : "offers recording when a result never arrives"}`, async ({ page }) => {
    await page.addInitScript((replies) => {
      class Recognition {
        onaudiostart?: () => void;
        onaudioend?: () => void;
        onresult?: (event: { results: Array<Array<{ transcript: string }>> }) => void;

        start() {
          queueMicrotask(() => this.onaudiostart?.());
        }

        stop() {
          this.onaudioend?.();
          if (replies) setTimeout(() => this.onresult?.({ results: [[{ transcript: "red" }]] }), 500);
        }

        abort() {}
      }
      Object.defineProperty(window, "SpeechRecognition", { value: Recognition });
    }, repliesAfterStop);

    await openSayGame(page);
    await page.clock.install();
    await page.getByRole("button", { name: "Inglizcha ayt", exact: true }).tap();
    const feedback = page.getByRole("status");
    await expect(feedback).toHaveText("Tinglayapman. Qani, ayt!");
    await page.clock.fastForward(10100);
    await expect(feedback).toHaveText("Tekshiryapman…");
    await page.clock.fastForward(repliesAfterStop ? 600 : 4100);

    if (repliesAfterStop) {
      await expect(feedback).toHaveText("Zoʻr! Toʻgʻri aytding.");
    } else {
      await expect(page.getByRole("button", { name: "Ayt va ovozingni eshit" })).toBeVisible();
    }
  });
}

for (const failure of ["network", "constructor"] as const) {
  test(`Ayt offers local recording after a ${failure} failure`, async ({ page }) => {
    await page.addInitScript((kind) => {
      class Recognition {
        onerror?: (event: { error: string }) => void;

        constructor() {
          if (kind === "constructor") throw new Error("Speech recognition unavailable");
        }

        start() {
          queueMicrotask(() => this.onerror?.({ error: "network" }));
        }

        abort() {}
      }
      Object.defineProperty(window, "SpeechRecognition", { value: Recognition });
    }, failure);

    await openSayGame(page);
    await page.getByRole("button", { name: "Inglizcha ayt", exact: true }).tap();
    await expect(page.getByRole("button", { name: "Ayt va ovozingni eshit" })).toBeVisible();
  });
}

test("recording plays on a phone without speech recognition", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined });
    Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined });
  });

  await openSayGame(page);
  await page.getByRole("button", { name: "Ayt va ovozingni eshit" }).tap();
  const stop = page.getByRole("button", { name: "Yozishni tugatish" });
  await expect(stop).toBeVisible();
  // Leave enough audio for the browser to encode a playable sample.
  await page.waitForTimeout(300);
  await stop.tap();
  const audio = page.locator("audio");
  await expect(audio).toHaveAttribute("src", /^blob:/);
  await audio.evaluate((element) => element.play());
  await page.getByRole("button", { name: "Keyingi rasm" }).tap();
  await expect(audio).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ayt va ovozingni eshit" })).toBeVisible();
});
