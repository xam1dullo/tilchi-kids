import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ParentGate } from "./ParentGate";

it("asks an adult to enter a product before parent settings open", () => {
  const html = renderToStaticMarkup(<ParentGate t={(s) => s} onUnlock={() => {}} onCancel={() => {}} />);
  expect(html).toContain("Ota-onalar uchun tekshiruv");
  expect(html).toContain("Davom etish uchun koʻpaytmani yozing.");
  expect(html).toMatch(/[6-9] × [6-9] =/);
  expect(html).toContain('inputMode="numeric"');
  expect(html).toContain("Tekshirish");
  expect(html).toContain("Bekor qilish");
});
