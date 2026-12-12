import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function visit(search: string, saved = "en") {
  const location = new URL("https://kids.tilchi.uz/" + search);
  const history = { replaceState: (_state: unknown, _title: string, url: URL) => { location.href = url.href; } };
  const store = new Map([["tilchi_kids_course", saved]]);
  vi.stubGlobal("window", { location, history });
  vi.stubGlobal("localStorage", { getItem: store.get.bind(store), setItem: store.set.bind(store) });
  return { location, preferred: () => store.get("tilchi_kids_course") };
}

it("previews both languages on an invitation without replacing the last course", async () => {
  const { location, preferred } = visit("?intro=1&course=ru");
  const session = await import("./course");
  expect(session.coursePath("/v1/path")).toBe("/v1/path?course=ru");
  expect(preferred()).toBe("en");
  session.switchCourse("en");
  session.switchCourse("ru");
  expect(location.search).toBe("?intro=1&course=ru");
  expect(session.speechLocale).toBe("ru-RU");
  expect(preferred()).toBe("en");
  session.rememberCourse();
  expect(preferred()).toBe("ru");
  session.switchCourse("en", "learn");
  expect(location.hash).toBe("#learn");
  expect(preferred()).toBe("en");
});

it("still saves a course chosen outside an invitation", async () => {
  const { preferred } = visit("?course=ru");
  const session = await import("./course");
  expect(preferred()).toBe("ru");
  session.switchCourse("en");
  expect(preferred()).toBe("en");
});

it("uses the URL when device storage is blocked", async () => {
  const { location } = visit("?intro=1&course=ru");
  vi.stubGlobal("localStorage", null);
  const session = await import("./course");
  expect(session.currentCourse()).toBe("ru");
  session.rememberCourse();
  session.switchCourse("en", "learn");
  expect(location.searchParams.get("course")).toBe("en");
});
