import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { translate, type UiLocale } from "../../i18n";
import { toUzScript } from "../../script";
import { AgeBandSelector } from "./AgeBandSelector";

const locales: UiLocale[] = ["uz-lat", "uz-cyr", "en", "ru"];

it("renders one row of age bands and marks the default band in every UI locale", () => {
  for (const locale of locales) {
    const t = (text: string) => translate(text, locale);
    const html = renderToStaticMarkup(
      <AgeBandSelector t={t} value="8-9" onChange={() => {}} hint={locale === "en"} />,
    );
    expect(html).toContain("6\u20137");
    expect(html).toContain("8\u20139");
    expect(html).toContain("10+");
    expect(html).toContain(t("Yosh guruhi"));
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/aria-pressed/g)).toHaveLength(3);
  }
  const english = renderToStaticMarkup(
    <AgeBandSelector t={(text) => translate(text, "en")} value="10+" onChange={() => {}} hint />,
  );
  expect(english).toContain("Age group");
  expect(english).toContain("You can change this later.");
  const russian = renderToStaticMarkup(
    <AgeBandSelector t={(text) => translate(text, "ru")} value="6-7" onChange={() => {}} />,
  );
  expect(russian).toContain("Возраст");
  const cyrillic = renderToStaticMarkup(
    <AgeBandSelector t={(text) => translate(text, "uz-cyr")} value="6-7" onChange={() => {}} />,
  );
  expect(cyrillic).toContain(toUzScript("Yosh guruhi", "cyr"));
});
