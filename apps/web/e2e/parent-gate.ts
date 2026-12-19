import type { Page } from "@playwright/test";

// Parent settings stay closed until an adult answers the multiplication check.
export async function unlockParentSettings(page: Page) {
  if (await page.locator("details.parent-zone[open]").count()) return;
  await page.locator("summary.parent-zone-summary").click();
  const problem = await page.locator(".parent-gate-problem").innerText();
  const match = problem.match(/(\d+)\s*×\s*(\d+)/);
  if (!match) throw new Error(`parent gate problem missing: ${problem}`);
  await page.locator(".parent-gate-answer").fill(String(Number(match[1]) * Number(match[2])));
  await page.getByRole("button", { name: "Tekshirish", exact: true }).click();
  await page.locator("details.parent-zone[open]").waitFor();
}
