import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { KID_STORIES } from "./stories";
import { StoriesView } from "./StoriesView";

describe("KID_STORIES", () => {
  it("provides 6 kid-friendly stories with 4-6 turns and 2 interactive questions each", () => {
    expect(KID_STORIES).toHaveLength(6);
    for (const story of KID_STORIES) {
      expect(story.turns.length).toBeGreaterThanOrEqual(4);
      expect(story.turns.length).toBeLessThanOrEqual(6);
      const questions = story.turns.filter((turn) => Boolean(turn.question));
      expect(questions).toHaveLength(2);
      for (const turn of questions) {
        const q = turn.question!;
        expect(q.options.some((opt) => opt.id === q.correctId)).toBe(true);
      }
    }
  });

  it("renders the Mini-Hikoyalar story picker with all 6 stories and progress bar", () => {
    const html = renderToStaticMarkup(
      <StoriesView t={(text) => text} muted storageKey="test:stories" />,
    );
    expect(html).toContain("Mini-Hikoyalar");
    expect(html).toContain("Qizil olma!");
    expect(html).toContain("Salom, doʻstim!");
    expect(html).toContain("Nechta yulduz?");
    expect(html).toContain("Mening bogʻim");
    expect(html).toContain("Kichkina mushukcha");
    expect(html).toContain("Moviy dengiz");
    expect(html).toContain("0/6");
  });
});
