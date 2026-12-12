import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WordVisual } from "./WordVisual";

const render = (visual: string) => renderToStaticMarkup(<WordVisual visual={visual} />);

describe("Word illustrations", () => {
  it("renders art instead of OS glyphs across animals, transfers and pigments", () => {
    for (const visual of [..."🐱🐶🐦🐟🦁🐰🐘🦆🐴🐄🐻🐸🍐🍑🍉🍏🌹🦋🐤🔴🔵🟢🟡🟠🟣🩷⚪⚫🟤", "☀️"]) {
      const markup = render(visual);
      expect(markup).toContain("<svg");
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).not.toContain("NaN");
      expect(markup).not.toContain(visual);
    }
  });

  it("renders the given count of beads with and without variation selectors", () => {
    for (let n = 1; n <= 10; n++) {
      const visual = n === 10 ? "🔟" : n + "\uFE0F\u20E3";
      expect(render(visual).match(/<circle/g)).toHaveLength(n);
      expect(render(visual.replace("\uFE0F", "")).match(/<circle/g)).toHaveLength(n);
    }
  });

  it("respects image overrides, fruit artwork and accessible names", () => {
    expect(render("🍎")).toContain("/art/fruit/apple.webp");
    expect(renderToStaticMarkup(<WordVisual visual="🐱" alt="Mushuk" />)).toContain('aria-label="Mushuk"');
    expect(renderToStaticMarkup(<WordVisual visual="🐱" alt="Mushuk" imageUrl="/cat.webp"/>)).toContain('src="/cat.webp"');
  });
});
