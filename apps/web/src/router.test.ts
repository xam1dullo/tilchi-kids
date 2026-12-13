import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { createAppRouter } from "./router";

async function load(href: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [href] }));
  await router.load();
  return router;
}

describe("app router", () => {
  it.each(["/", "/?course=ru", "/?intro=1&course=ru&utm_source=example", "/?course=en#learn", "/#vocab", "/#parent", "/#parent-login-error", "/#quests"])(
    "keeps the existing URL %s and matches the app route",
    async (href) => {
      const router = await load(href);
      expect(router.state.matches.map((match) => match.routeId)).toContain("/");
      expect(router.state.location.href).toBe(href);
    },
  );

  it("falls back to the app for unknown paths", async () => {
    const router = await load("/unknown/page?course=ru#learn");
    // Unknown paths are rendered by the root notFoundComponent, which shows the same App.
    expect(router.state.matches.map((match) => match.routeId)).toEqual(["__root__"]);
    expect(router.state.location.href).toBe("/unknown/page?course=ru#learn");
  });
});
