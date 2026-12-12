import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { GameItem } from "../../api";
import { FruitHarvestGame } from "./games/FruitHarvestGame";
import { RetryHint } from "./RetryHint";
import { LearnWord } from "./LearnWord";

const active = vi.hoisted(() => ({ course: "en" as "en" | "ru" }));
vi.mock("../../course", () => active);
const t = (value: string) => value;
const item: GameItem = {
  type: "listen_pick", id: "c1-1", wordId: "w-red",
  promptUz: "Rangni top", speakText: "Find the red fruit.",
  options: [{ id: "blue", label: "Koʻk rezavor", speakText: "Blueberries", visual: "🫐" }],
};

describe("orchard lesson", () => {
  it("fills the basket once per checkpoint and ignores unrelated questions", () => {
    const output = (opened: string[]) => renderToStaticMarkup(<FruitHarvestGame t={t} opened={opened} />);
    const first = output(["c1-1", "c1-1", "c1-transfer"]);
    expect(first).toContain("Yana 2 ta meva ter!");
    expect(first).toContain('aria-label="Qizil olma savatda"');
    expect(output(["c1-1", "c1-2", "c1-3"])).toContain("Savat toʻldi!");
  });

  it.each([
    ["en", "Blue", "Red"],
    ["ru", "Синий", "Красный"],
  ] as const)("explains both colors in %s without transliterating them", (course, picked, target) => {
    active.course = course;
    const feedback = renderToStaticMarkup(<RetryHint item={item} selected="blue" t={t} />);
    expect(feedback).toContain(`lang="${course}">${picked}</span>`);
    expect(feedback).toContain(`lang="${course}">${target}</span>`);
    expect(feedback).toContain("Yana urinib koʻr!");
  });

  it("keeps the example optional and preserves the exercise-specific picture", () => {
    active.course = "ru";
    const intro = renderToStaticMarkup(<LearnWord t={t} item={{
      type: "learn_card", id: "c1-intro", wordId: "w-red", promptUz: "Eshit va qaytar",
      visual: "🍎", wordEn: "Красный", wordUz: "Qizil", phoneticUz: "krasniy",
      exampleEn: "Это красное яблоко.", exampleUz: "Bu qizil olma.",
    }} />);
    expect(intro).toContain("/art/fruit/apple.webp");
    expect(intro).toContain('lang="ru">Красный');
    expect(intro).toMatch(/<details[^>]*>.*Это красное яблоко.*<\/details>/);
    expect(intro).not.toContain("<details open");
  });
});
