import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { UI_LOCALES } from "../../i18n";
import { AgeBandSelector } from "./AgeBandSelector";

it("renders one row of age bands and marks the default band", () => {
  for (const locale of UI_LOCALES) {
    const html = renderToStaticMarkup(
      <AgeBandSelector locale={locale} value="8-9" onChange={() => {}} hint={locale === "en"} />,
    );
    expect(html).toContain("6\u20137");
    expect(html).toContain("8\u20139");
    expect(html).toContain("10+");
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/aria-pressed/g)).toHaveLength(3);
  }
  const english = renderToStaticMarkup(
    <AgeBandSelector locale="en" value="10+" onChange={() => {}} hint />,
  );
  expect(english).toContain("Age group");
  expect(english).toContain("You can change this later.");
  const russian = renderToStaticMarkup(<AgeBandSelector locale="ru" value="6-7" onChange={() => {}} />);
  expect(russian).toContain("Возраст");
  const cyrillic = renderToStaticMarkup(<AgeBandSelector locale="uz-Cyrl" value="6-7" onChange={() => {}} />);
  expect(cyrillic).toContain("Ёш гуруҳи");
});
