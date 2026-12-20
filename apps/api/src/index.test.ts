import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createKidsApp } from "./index";
import { FREE_DAILY_LIMIT, KidsStore } from "./store";
import { CURRICULUM } from "@tilchi-kids/domain";
import { clientKey, type Bindings } from "./auth";

const origin = "http://localhost:5176";
const apiOrigin = "http://localhost:8789";
const migration = readFileSync(new URL("../migrations/0002_accounts_progress.sql", import.meta.url), "utf8");
const curriculumMigration = readFileSync(new URL("../migrations/0003_curriculum_srs.sql", import.meta.url), "utf8");

function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(migration);
  sqlite.exec(curriculumMigration);
  const env: Bindings = {
    ENVIRONMENT: "development",
    APP_ORIGIN: origin,
    API_ORIGIN: apiOrigin,
    ALLOWED_ORIGINS: origin,
    DB: {
      prepare(sql) {
        const query = sqlite.prepare(sql);
        const statement = (params: (string | number | null)[]): ReturnType<Bindings["DB"]["prepare"]> => ({
          bind: (...values) => statement(values),
          first: async <T>() => (query.get(...params) ?? null) as T | null,
          all: async <T = Record<string, unknown>>() => ({
            results: query.all(...params) as T[],
          }),
          raw: async <T = unknown[]>() => {
            const rows = query.all(...params) as Record<string, unknown>[];
            return rows.map((row) => Object.values(row)) as T[];
          },
          run: async () => ({ meta: { changes: Number(query.run(...params).changes) } }),
        });
        return statement([]);
      },
      batch: async <T = unknown>(statements: ReturnType<Bindings["DB"]["prepare"]>[]) => {
        const out: { results: T[] }[] = [];
        for (const stmt of statements) {
          out.push(await stmt.all<T>());
        }
        return out;
      },
    },
  };

  function browser() {
    const cookies = new Map<string, string>();
    return {
      cookies,
      async request(path: string, init: RequestInit = {}) {
        const response = await createKidsApp().request(
          path,
          {
            ...init,
            headers: {
              Origin: origin,
              Cookie: [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; "),
              ...init.headers,
            },
          },
          env,
        );
        for (const line of response.headers.getSetCookie()) {
          const [pair = ""] = line.split(";");
          const separator = pair.indexOf("=");
          const name = separator < 0 ? pair : pair.slice(0, separator);
          const value = separator < 0 ? "" : pair.slice(separator + 1);
          if (/Max-Age=0/i.test(line)) cookies.delete(name);
          else cookies.set(name, value);
        }
        return response;
      },
    };
  }
  return { browser, env, sqlite };
}

type Browser = ReturnType<ReturnType<typeof fixture>["browser"]>;
const post = (browser: Browser, path: string, body?: unknown) =>
  browser.request(path, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
const startGuest = (browser: Browser) => post(browser, "/v1/auth/session");
const check = (
  browser: Browser,
  lessonId: string,
  attemptId: string,
  itemId: string,
  answer: string,
  phase = "first",
) => post(browser, `/v1/lessons/${lessonId}/check`, { attemptId, itemId, answer, phase });
const complete = (browser: Browser, lessonId: string, attemptId: string) =>
  post(browser, `/v1/lessons/${lessonId}/complete`, { attemptId });

async function answerRound(browser: Browser, attemptId: string) {
  for (const [id = "", answer = ""] of [
    ["c1-1", "red"],
    ["c1-2", "blue"],
    ["c1-3", "yellow"],
    ["c1-transfer", "red"],
  ]) {
    expect((await check(browser, "colors-1", attemptId, id, answer)).status).toBe(200);
  }
}

async function completeLessonWithReveals(browser: Browser, lessonId: string, attemptId: string) {
  const payload = (await (await browser.request(`/v1/lessons/${lessonId}`)).json()) as {
    lesson: { items: { id: string; type: string }[] };
  };
  for (const item of payload.lesson.items) {
    if (item.type === "learn_card") continue;
    expect((await check(browser, lessonId, attemptId, item.id, "reveal", "reveal")).status).toBe(200);
  }
  return complete(browser, lessonId, attemptId);
}

afterEach(() => vi.unstubAllGlobals());

describe("D1 progress and parent sessions", () => {
  it("isolates guests, blocks untrusted writes and returns the curriculum", async () => {
    const { browser } = fixture();
    const a = browser();
    expect((await a.request("/v1/path", { headers: { "X-Parent-Id": "demo-parent" } })).status).toBe(401);
    expect(
      (await a.request("/v1/auth/session", { method: "POST", headers: { Origin: "https://example.org" } })).status,
    ).toBe(403);
    const boot = await startGuest(a);
    expect(boot.headers.getSetCookie()[0]).toContain("HttpOnly");
    expect(boot.headers.get("Cache-Control")).toBe("no-store");
    const path = (await (await a.request("/v1/path")).json()) as { topics: unknown[]; remainingFreeLessons: number };
    expect(path.topics).toHaveLength(24);
    expect(path.remainingFreeLessons).toBeNull();
    const b = browser();
    await startGuest(b);
    await answerRound(a, "round-a");
    await complete(a, "colors-1", "round-a");
    expect(await (await b.request("/v1/path")).json()).toMatchObject({ profile: { xp: 0, albumIds: [] } });
    expect((await a.request("/v1/parent/settings", { method: "PATCH" })).status).toBe(403);
    expect((await post(a, "/v1/parent/upgrade")).status).toBe(503);
  });

  it("isolates lesson attempts, rewards and review history by language", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    expect((await a.request("/v1/path?course=fr")).status).toBe(400);
    expect((await a.request("/v1/path?course=en&course=ru")).status).toBe(400);
    const path = async (query = "") => (await a.request(`/v1/path${query}`)).json();
    const before = await path();
    expect(before).toEqual(await path("?course=en"));
    expect(before).toMatchObject({ course: "en", profile: { xp: 0 } });
    expect(await path("?course=ru")).toMatchObject({ course: "ru", profile: { xp: 0 } });
    const vocab = await (await a.request("/v1/vocabulary?course=ru")).json();
    expect(vocab).toMatchObject({
      words: expect.arrayContaining([
        expect.objectContaining({ id: "w-red", en: expect.stringMatching(/^красный$/iu) }),
      ]),
    });
    for (const route of ["/v1/lessons/colors-1", "/v1/topics/topic-colors/boss"]) {
      const lesson = await (await a.request(route + "?course=ru")).json();
      expect(JSON.stringify(lesson)).toMatch(/красн/iu);
    }

    // The same item ID has different valid answers in the two courses.
    const spelling = await post(a, "/v1/lessons/colors-2/check?course=ru", {
      attemptId: "spell",
      itemId: "c2-2",
      answer: "reveal",
      phase: "reveal",
    });
    const answer = (await spelling.json()) as { correctAnswer: string };
    expect(answer.correctAnswer).toMatch(/^[А-ЯЁ]+$/iu);
    expect(
      await (
        await post(a, "/v1/lessons/colors-2/check?course=ru", {
          attemptId: "spell",
          itemId: "c2-2",
          answer: answer.correctAnswer.toLowerCase(),
          phase: "retry",
        })
      ).json(),
    ).toMatchObject({ correct: true });
    expect(await (await check(a, "colors-2", "spell", "c2-2", answer.correctAnswer)).json()).toMatchObject({
      correct: false,
    });
    await answerRound(a, "shared");
    const finishRu = () => post(a, "/v1/lessons/colors-1/complete?course=ru", { attemptId: "shared" });
    expect((await finishRu()).status).toBe(409);
    for (const itemId of ["c1-1", "c1-2", "c1-3", "c1-transfer"]) {
      const response = await post(a, "/v1/lessons/colors-1/check?course=ru", {
        attemptId: "shared",
        itemId,
        answer: "reveal",
        phase: "reveal",
      });
      expect(response.status).toBe(200);
    }
    expect(await (await finishRu()).json()).toMatchObject({ xpEarned: 20 });
    expect(await (await complete(a, "colors-1", "shared")).json()).toMatchObject({ xpEarned: 60 });
    const review = await post(a, "/v1/training/review?course=ru", {
      reviews: [{ wordId: "w-red", rating: "easy" }],
    });
    expect(await review.json()).toMatchObject({ xpEarned: 5 });
    const cards = async (course: string) => {
      const res = await a.request(`/v1/training/cards?topicId=topic-colors&limit=10&course=${course}`);
      const deck = (await res.json()) as { cards: { word: { id: string }; reviewCount: number }[] };
      return deck.cards.find((card) => card.word.id === "w-red");
    };
    expect(await cards("ru")).toMatchObject({ reviewCount: 1 });
    expect(await cards("en")).toMatchObject({ reviewCount: 0 });
    expect(await path("?course=ru")).toMatchObject({
      profile: { xp: 25, lastPractice: { missed: 4 }, weeklyDays: [{ lessons: 1, independent: 0, missed: 4 }] },
    });
    expect(await path()).toMatchObject({
      profile: { xp: 60, lastPractice: { independent: 4 }, weeklyDays: [{ lessons: 1, independent: 4, missed: 0 }] },
    });
  });

  it("persists failed and helped review attempts before a later correct retry", async () => {
    const a = fixture().browser();
    await startGuest(a);
    const answer = (id: string, value: string, phase: string) => check(a, "colors-1", "correction", id, value, phase);
    await answer("c1-1", "blue", "first");
    await answer("c1-1", "red", "retry");
    await answer("c1-1", "blue", "review");
    await answer("c1-1", "red", "review");
    await answer("c1-2", "blue", "helped");
    await answer("c1-2", "blue", "review_helped");
    await answer("c1-2", "blue", "review");
    await answer("c1-3", "yellow", "first");
    await answer("c1-transfer", "red", "first");
    expect(await (await complete(a, "colors-1", "correction")).json()).toMatchObject({
      profile: {
        lastPractice: { independent: 2, assisted: 2, recalled: 0 },
        weeklyDays: [{ recalled: 0 }],
      },
    });
  });

  it("applies training once across concurrent retries and scopes receipts to the course", async () => {
    const { browser, sqlite } = fixture();
    const a = browser();
    await startGuest(a);
    await a.request("/v1/path");
    const submit = (rating = "easy", course = "en") =>
      post(a, "/v1/training/review?course=" + course, {
        submissionId: "round-1",
        reviews: [{ wordId: "w-red", rating }],
      });
    const both = await Promise.all([submit(), submit()]);
    const responses = await Promise.all(both.map((r) => r.json()));
    expect(responses[0]).toEqual(responses[1]);
    expect(responses[0]).toMatchObject({ xpEarned: 5, profile: { xp: 5, dailyXp: 5 } });
    expect(await (await submit()).json()).toEqual(responses[0]);
    expect((await submit("hard")).status).toBe(409);
    expect(sqlite.prepare("SELECT review_count, correct_count FROM child_word_mastery").all()).toEqual([
      { review_count: 1, correct_count: 0 },
    ]);
    expect(await (await submit("hard", "ru")).json()).toMatchObject({ xpEarned: 3, profile: { xp: 3 } });
  });

  it("keeps self-assessed practice separate from checked answers and corrected mistakes", async () => {
    const { browser, sqlite } = fixture();
    const a = browser();
    await startGuest(a);
    const rate = (rating: string) =>
      post(a, "/v1/training/review", {
        reviews: [{ wordId: "w-red", rating }],
      });
    await rate("again");
    await rate("hard");
    await rate("easy");
    await rate("easy");
    expect(await (await a.request("/v1/path")).json()).toMatchObject({
      profile: { xp: 13, dailyXp: 13, lastLessonDay: "", dailyCorrect: 0, mistakeWordIds: ["w-red"] },
    });
    expect(sqlite.prepare("SELECT level, review_count, correct_count FROM child_word_mastery").get()).toMatchObject({
      level: "learning",
      review_count: 4,
      correct_count: 0,
    });
    expect(await (await a.request("/v1/vocabulary")).json()).toMatchObject({
      words: expect.arrayContaining([expect.objectContaining({ id: "w-red", learned: false, needsReview: true })]),
    });
    expect(await (await a.request("/v1/training/cards?reviewOnly=true")).json()).toMatchObject({
      cards: [{ word: { id: "w-red" } }],
      dueCount: 1,
    });
  });

  it("rotates flagged words in a short review deck while preserving mistake evidence", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    const rate = (ids: string[]) =>
      post(a, "/v1/training/review", {
        reviews: ids.map((wordId) => ({ wordId, rating: "again" })),
      });
    await rate(["w-red", "w-blue"]);
    const next = async () => {
      const { cards } = (await (await a.request("/v1/training/cards?reviewOnly=true&limit=1")).json()) as {
        cards: Array<{ word: { id: string } }>;
      };
      return cards[0]?.word.id;
    };
    const first = await next();
    await rate(first === undefined ? [] : [first]);
    expect(await next()).not.toBe(first);
  });

  it("excludes unseen cards from reviews and puts due mastered words before new material", async () => {
    const { browser, sqlite } = fixture();
    const a = browser();
    await startGuest(a);
    const reviews = async () => (await a.request("/v1/training/cards?reviewOnly=true")).json();
    expect(await reviews()).toEqual({ cards: [], dueCount: 0 });
    await post(a, "/v1/training/review", { reviews: [{ wordId: "w-yellow", rating: "easy" }] });
    expect(await reviews()).toEqual({ cards: [], dueCount: 0 });
    sqlite.exec("UPDATE child_word_mastery SET level = 'mastered', next_review_at = 1");
    expect(await (await a.request("/v1/training/cards?limit=1")).json()).toMatchObject({
      cards: [{ word: { id: "w-yellow" }, due: true }],
      dueCount: 1,
    });
    await answerRound(a, "colors");
    await complete(a, "colors-1", "colors");
    expect(await reviews()).toMatchObject({
      cards: [{ word: { id: "w-yellow" } }, { word: { id: "w-red" } }, { word: { id: "w-blue" } }],
    });
  });

  it("counts duplicate first answers and transfer reviews once even when requests race", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    const answer = async (id: string, value: string, phase = "first") =>
      (await check(a, "colors-1", "resumed", id, value, phase)).json();

    const first = await Promise.all([answer("c1-2", "blue"), answer("c1-2", "blue")]);
    for (const result of first) {
      expect(result).toMatchObject({ firstStatus: "independent", roundDrops: 1 });
    }
    expect(await answer("c1-1", "blue")).toMatchObject({ firstStatus: "missed", roundDrops: 1 });
    expect(await answer("c1-1", "red")).toMatchObject({ firstStatus: "assisted", roundDrops: 1 });
    const reviews = await Promise.all([answer("c1-1", "red", "review"), answer("c1-1", "red", "review")]);
    for (const result of reviews) {
      expect(result).toMatchObject({ firstStatus: "assisted", correctAnswer: "Qizil atirgul", roundDrops: 1 });
    }
    await answer("c1-3", "yellow");
    expect(await answer("c1-transfer", "red")).toMatchObject({ roundDrops: 3 });
    const finish = async () => (await complete(a, "colors-1", "resumed")).json();
    const outcome = await finish();
    expect(outcome).toMatchObject({
      xpEarned: 50,
      dropsEarned: 3,
      accuracy: 75,
      profile: { dailyCorrect: 3, lastPractice: { independent: 3, assisted: 1, recalled: 1 } },
    });
    await answer("c1-1", "red");
    expect(await finish()).toEqual(outcome);
  });

  it("stores actual answers across requests and awards once under concurrent completion", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    const lesson = (await (await a.request("/v1/lessons/colors-1")).json()) as { lesson: { items: unknown[] } };
    for (const item of lesson.lesson.items) expect(item).not.toHaveProperty("correctOptionId");
    expect((await complete(a, "colors-1", "round-a")).status).toBe(409);
    expect(await (await check(a, "colors-1", "round-a", "c1-1", "reveal", "reveal")).json()).toMatchObject({
      correct: false,
      correctAnswer: "Qizil olma",
    });
    expect(await (await check(a, "colors-1", "round-a", "c1-1", "red", "retry")).json()).toMatchObject({
      firstStatus: "assisted",
    });
    await check(a, "colors-1", "round-a", "c1-2", "blue", "helped");
    await check(a, "colors-1", "round-a", "c1-3", "yellow");
    await check(a, "colors-1", "round-a", "c1-transfer", "red");
    expect(await (await check(a, "colors-1", "round-a", "c1-1", "red", "review")).json()).toMatchObject({
      correctAnswer: "Qizil atirgul",
    });

    const both = await Promise.all([complete(a, "colors-1", "round-a"), complete(a, "colors-1", "round-a")]);
    const [first, second] = await Promise.all(both.map((response) => response.json()));
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      accuracy: 50,
      stars: 1,
      dropsEarned: 2,
      profile: {
        xp: 40,
        dailyLessonsUsed: 1,
        albumIds: ["w-red"],
        lastPractice: { independent: 2, assisted: 2, recalled: 1 },
      },
    });
    await answerRound(a, "round-b");
    await answerRound(a, "round-c");
    await answerRound(a, "round-d");
    const replayOutcomes = await Promise.all(
      ["round-b", "round-c", "round-d"].map((id) => complete(a, "colors-1", id)),
    );
    expect(replayOutcomes.every((res) => res.status === 200)).toBe(true);
    const replayScores = await Promise.all(replayOutcomes.map((res) => res.json() as Promise<{ dropsEarned: number }>));
    expect(replayScores.map((outcome) => outcome.dropsEarned).sort()).toEqual([0, 0, 2]);
    expect(await (await a.request("/v1/path")).json()).toMatchObject({
      profile: {
        dailyLessonsUsed: 1,
        roundScores: { "colors-1": { stars: 3, drops: 4 } },
        weeklyDays: [
          {
            lessons: 4,
            independent: 14,
            assisted: 2,
            missed: 0,
            recalled: 1,
            wordIds: ["w-red", "w-blue", "w-yellow"],
          },
        ],
      },
    });
  });

  it("keeps new lessons open after the daily quota while billing is unavailable", async () => {
    const { browser, env } = fixture();
    env.ENVIRONMENT = "production";
    const a = browser();
    await startGuest(a);

    for (const [lessonId, attemptId] of [
      ["colors-1", "limit-1"],
      ["colors-2", "limit-2"],
      ["colors-3", "limit-3"],
    ] as const) {
      expect((await completeLessonWithReveals(a, lessonId, attemptId)).status).toBe(200);
    }
    expect((await a.request("/v1/lessons/animals-1")).status).toBe(200);
    expect((await completeLessonWithReveals(a, "animals-1", "limit-4")).status).toBe(200);
    expect((await a.request("/v1/lessons/animals-1?course=ru")).status).toBe(200);
    expect((await a.request("/v1/training/cards")).status).toBe(200);
    expect((await a.request("/v1/lessons/colors-1")).status).toBe(200);
    expect((await a.request("/v1/topics/topic-colors/boss")).status).toBe(200);
    await answerRound(a, "limit-replay");
    expect((await complete(a, "colors-1", "limit-replay")).status).toBe(200);
  });

  it("does not apply the free daily limit while billing is unavailable", () => {
    const store = new KidsStore();
    const now = Date.now();
    for (const lessonId of ["colors-1", "colors-2", "colors-3"]) {
      expect(store.completeLesson("parent", lessonId, 4, 4, `${lessonId}-1`, now)).toMatchObject({
        ok: true,
      });
    }
    expect(store.completeLesson("parent", "animals-1", 4, 4, "animals-1-1", now)).toMatchObject({
      ok: true,
    });
    expect(store.completeLesson("parent", "colors-1", 4, 4, "colors-1-replay", now)).toMatchObject({
      ok: true,
    });
  });

  it("keeps this week's word targets and completion on the course progress", async () => {
    const { browser } = fixture();
    const guest = browser();
    await startGuest(guest);
    const ids = ["w-red", "w-blue", "w-yellow"];
    expect((await post(guest, "/v1/weekly/targets", { week: 12, ids })).status).toBe(200);
    expect(await (await post(guest, "/v1/weekly/targets", { week: 12, ids: ["w-green", "w-black", "w-white"] })).json()).toMatchObject({
      weekly: { week: 12, ids, completed: false },
    });
    expect((await post(guest, "/v1/weekly/complete", { week: 12 })).status).toBe(200);
    await answerRound(guest, "weekly-sync");
    expect((await complete(guest, "colors-1", "weekly-sync")).status).toBe(200);
    expect(await (await guest.request("/v1/path")).json()).toMatchObject({
      weekly: { week: 12, ids, completed: true },
      profile: { xp: 60 },
    });
    expect(await (await guest.request("/v1/path?course=ru")).json()).not.toHaveProperty("weekly");
  });

  it("keeps story completions on the saved progress and does not store introduction answers", async () => {
    const { browser } = fixture();
    const guest = browser();
    await startGuest(guest);
    expect(
      (
        await guest.request("/v1/learner", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nickname: "Aziza",
            age: "6–7",
            interest: "animals",
            hobby: "art",
            hero: "fox",
            theme: "ocean",
          }),
        })
      ).status,
    ).toBe(404);
    expect((await post(guest, "/v1/stories/complete", { storyId: "story-red-apple" })).status).toBe(200);
    expect((await post(guest, "/v1/stories/complete?course=ru", { storyId: "story-blue-sea" })).status).toBe(200);
    await answerRound(guest, "learner-sync");
    expect((await complete(guest, "colors-1", "learner-sync")).status).toBe(200);

    const restored = browser();
    for (const [key, value] of guest.cookies) restored.cookies.set(key, value);
    const restoredPath = await (await restored.request("/v1/path")).json();
    expect(restoredPath).toMatchObject({
      completedStoryIds: ["story-red-apple"],
      profile: { xp: 60 },
    });
    expect(restoredPath).not.toHaveProperty("learner");
    expect(await (await restored.request("/v1/path?course=ru")).json()).toMatchObject({
      completedStoryIds: ["story-blue-sea"],
    });
  });

  it("keeps the best memory deck per guest without awarding lesson progress", async () => {
    const { browser } = fixture();
    const a = browser();
    const b = browser();
    await startGuest(a);
    await startGuest(b);
    const route = "/v1/mini-games/memory";
    expect((await post(a, route, { topicId: "unknown", pairs: 3 })).status).toBe(404);
    expect((await post(a, route, { topicId: "topic-colors", pairs: 6 })).status).toBe(400);
    expect(await (await post(a, route, { topicId: "topic-colors", pairs: 4 })).json()).toEqual({ best: 4 });
    expect(await (await post(a, route, { topicId: "topic-colors", pairs: 3 })).json()).toEqual({ best: 4 });

    const restored = browser();
    for (const [key, value] of a.cookies) restored.cookies.set(key, value);
    expect(await (await restored.request("/v1/path")).json()).toMatchObject({
      profile: { xp: 0, dailyLessonsUsed: 0, bestMemoryPairs: { "topic-colors": 4 } },
    });
    const other = (await (await b.request("/v1/path")).json()) as { profile: { bestMemoryPairs?: unknown } };
    expect(other.profile.bestMemoryPairs).toBeUndefined();
  });

  it("validates Google state and signature, links guest progress, revokes logout, and restores the account", async () => {
    const { browser, env } = fixture();
    env.GOOGLE_CLIENT_ID = "test-client";
    env.GOOGLE_CLIENT_SECRET = "not-a-production-secret";
    const keys = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
    let nonce: string | null = null;
    let audience = env.GOOGLE_CLIENT_ID;
    const mockFetch = vi.fn(async (url: string) => {
      if (url.endsWith("/certs")) return Response.json({ keys: [{ ...publicKey, kid: "test-key" }] });
      const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
      const now = Math.floor(Date.now() / 1000);
      const jwt = `${encode({ alg: "RS256", kid: "test-key" })}.${encode({
        iss: "https://accounts.google.com",
        aud: audience,
        sub: "test-parent",
        nonce,
        iat: now,
        exp: now + 300,
      })}`;
      const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(jwt));
      return Response.json({ id_token: `${jwt}.${Buffer.from(signature).toString("base64url")}` });
    });
    vi.stubGlobal("fetch", mockFetch);
    const a = browser();
    await startGuest(a);
    await answerRound(a, "round-a");
    await complete(a, "colors-1", "round-a");
    await post(a, "/v1/mini-games/memory?course=ru", { topicId: "topic-colors", pairs: 4 });
    const oldGuest = a.cookies.get("kids_guest")!;
    const begin = async (client: Browser) => {
      const start = await client.request("/v1/auth/google/start");
      const target = new URL(start.headers.get("Location")!);
      expect(target.searchParams.get("code_challenge_method")).toBe("S256");
      nonce = target.searchParams.get("nonce");
      return target.searchParams.get("state");
    };
    const callback = (client: Browser, state: string | null) =>
      client.request(`/v1/auth/google/callback?state=${state}&code=fixture`);
    await begin(a);
    expect((await callback(a, "invalid")).headers.get("Location")).toContain("#parent-login-error");
    expect(mockFetch).not.toHaveBeenCalled();
    audience = "wrong-client";
    expect((await callback(a, await begin(a))).headers.get("Location")).toContain("#parent-login-error");
    audience = env.GOOGLE_CLIENT_ID;
    expect((await callback(a, await begin(a))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect(await (await a.request("/v1/path")).json()).toMatchObject({
      signedIn: true,
      profile: { xp: 60, albumIds: ["w-red"] },
    });
    const guestReplay = browser();
    guestReplay.cookies.set("kids_guest", oldGuest);
    expect((await guestReplay.request("/v1/path")).status).toBe(401);
    expect(
      (
        await a.request("/v1/parent/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ childName: "Ali" }),
        })
      ).status,
    ).toBe(200);
    const oldParent = a.cookies.get("kids_parent")!;
    expect((await post(a, "/v1/auth/logout")).status).toBe(200);
    a.cookies.set("kids_parent", oldParent);
    expect((await a.request("/v1/path")).status).toBe(401);

    const b = browser();
    await startGuest(b);
    expect((await callback(b, await begin(b))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect(await (await b.request("/v1/path?course=ru")).json()).toMatchObject({
      signedIn: true,
      profile: { xp: 0, bestMemoryPairs: { "topic-colors": 4 } },
    });
    expect(await (await b.request("/v1/path")).json()).toMatchObject({
      signedIn: true,
      profile: {
        childName: "Ali",
        xp: 60,
        albumIds: ["w-red"],
        lastPractice: { lessonId: "colors-1", independent: 4 },
        roundScores: { "colors-1": { stars: 3, drops: 4 } },
      },
    });
  });

  it("keeps guest lessons when a returning Google account has no saved progress", async () => {
    const { browser, env } = fixture();
    env.GOOGLE_CLIENT_ID = "test-client";
    env.GOOGLE_CLIENT_SECRET = "not-a-production-secret";
    const keys = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
    let nonce: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/certs")) return Response.json({ keys: [{ ...publicKey, kid: "test-key" }] });
        const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
        const now = Math.floor(Date.now() / 1000);
        const jwt = `${encode({ alg: "RS256", kid: "test-key" })}.${encode({
          iss: "https://accounts.google.com",
          aud: env.GOOGLE_CLIENT_ID,
          sub: "empty-parent",
          nonce,
          iat: now,
          exp: now + 300,
        })}`;
        const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(jwt));
        return Response.json({ id_token: `${jwt}.${Buffer.from(signature).toString("base64url")}` });
      }),
    );
    const begin = async (client: Browser) => {
      const start = await client.request("/v1/auth/google/start");
      const target = new URL(start.headers.get("Location")!);
      nonce = target.searchParams.get("nonce");
      return target.searchParams.get("state");
    };
    const callback = (client: Browser, state: string | null) =>
      client.request(`/v1/auth/google/callback?state=${state}&code=fixture`);

    const first = browser();
    await startGuest(first);
    expect((await callback(first, await begin(first))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect((await post(first, "/v1/auth/logout")).status).toBe(200);

    const guest = browser();
    await startGuest(guest);
    await answerRound(guest, "guest-return");
    await complete(guest, "colors-1", "guest-return");
    expect((await callback(guest, await begin(guest))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect(await (await guest.request("/v1/path")).json()).toMatchObject({
      signedIn: true,
      profile: { xp: 60, albumIds: ["w-red"] },
    });
  });

  it("asks the parent which progress to keep when the Google account and the guest both have progress", async () => {
    const { browser, env, sqlite } = fixture();
    env.GOOGLE_CLIENT_ID = "test-client";
    env.GOOGLE_CLIENT_SECRET = "not-a-production-secret";
    const keys = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"],
    );
    const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
    let nonce: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/certs")) return Response.json({ keys: [{ ...publicKey, kid: "test-key" }] });
        const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
        const now = Math.floor(Date.now() / 1000);
        const jwt = `${encode({ alg: "RS256", kid: "test-key" })}.${encode({
          iss: "https://accounts.google.com",
          aud: env.GOOGLE_CLIENT_ID,
          sub: "shared-parent",
          nonce,
          iat: now,
          exp: now + 300,
        })}`;
        const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(jwt));
        return Response.json({ id_token: `${jwt}.${Buffer.from(signature).toString("base64url")}` });
      }),
    );
    const begin = async (client: Browser) => {
      const start = await client.request("/v1/auth/google/start");
      const target = new URL(start.headers.get("Location")!);
      nonce = target.searchParams.get("nonce");
      return target.searchParams.get("state");
    };
    const callback = (client: Browser, state: string | null) =>
      client.request(`/v1/auth/google/callback?state=${state}&code=fixture`);

    const account = browser();
    await startGuest(account);
    await answerRound(account, "account-round");
    await complete(account, "colors-1", "account-round");
    expect((await callback(account, await begin(account))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect((await post(account, "/v1/auth/logout")).status).toBe(200);

    const guest = browser();
    await startGuest(guest);
    await answerRound(guest, "guest-round");
    await complete(guest, "colors-1", "guest-round");
    const guestXp = ((await (await guest.request("/v1/path")).json()) as { profile: { xp: number } }).profile.xp;
    expect(guestXp).toBeGreaterThan(0);
    expect((await callback(guest, await begin(guest))).headers.get("Location")).toBe(
      `${origin}/#parent-progress-choice`,
    );
    const choice = (await (await guest.request("/v1/auth/progress-choice")).json()) as {
      pending: boolean;
      account: { en: { xp: number } };
      guest: { en: { xp: number } };
    };
    expect(choice.pending).toBe(true);
    expect(choice.account.en.xp).toBe(guestXp);
    expect(choice.guest.en.xp).toBe(guestXp);
    expect(await (await guest.request("/v1/path")).json()).toMatchObject({ signedIn: true, profile: { xp: guestXp } });

    const before = sqlite.prepare("SELECT owner_id, snapshot FROM kids_progress ORDER BY owner_id").all();
    expect((await post(guest, "/v1/auth/progress-choice", { keep: "account" })).status).toBe(200);
    expect(await (await guest.request("/v1/auth/progress-choice")).json()).toEqual({ pending: false });
    expect(sqlite.prepare("SELECT owner_id, snapshot FROM kids_progress ORDER BY owner_id").all()).toEqual(before);
    expect((await post(guest, "/v1/auth/logout")).status).toBe(200);
    expect(await (await guest.request("/v1/path")).json()).toMatchObject({ signedIn: false, profile: { xp: guestXp } });
  });

  it("lets the parent continue with this device's guest progress without deleting the account progress", async () => {
    const { browser, env, sqlite } = fixture();
    env.GOOGLE_CLIENT_ID = "test-client";
    env.GOOGLE_CLIENT_SECRET = "not-a-production-secret";
    const keys = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"],
    );
    const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
    let nonce: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/certs")) return Response.json({ keys: [{ ...publicKey, kid: "test-key" }] });
        const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
        const now = Math.floor(Date.now() / 1000);
        const jwt = `${encode({ alg: "RS256", kid: "test-key" })}.${encode({
          iss: "https://accounts.google.com",
          aud: env.GOOGLE_CLIENT_ID,
          sub: "shared-parent-guest",
          nonce,
          iat: now,
          exp: now + 300,
        })}`;
        const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(jwt));
        return Response.json({ id_token: `${jwt}.${Buffer.from(signature).toString("base64url")}` });
      }),
    );
    const begin = async (client: Browser) => {
      const start = await client.request("/v1/auth/google/start");
      nonce = new URL(start.headers.get("Location")!).searchParams.get("nonce");
      return new URL(start.headers.get("Location")!).searchParams.get("state");
    };
    const callback = (client: Browser, state: string | null) =>
      client.request(`/v1/auth/google/callback?state=${state}&code=fixture`);

    const account = browser();
    await startGuest(account);
    await answerRound(account, "account-round");
    await complete(account, "colors-1", "account-round");
    expect((await callback(account, await begin(account))).headers.get("Location")).toBe(`${origin}/#parent`);
    const accountOwner = (
      sqlite.prepare("SELECT owner_id FROM kids_google_identities WHERE subject = ?").get("shared-parent-guest") as {
        owner_id: string;
      }
    ).owner_id;
    expect((await post(account, "/v1/auth/logout")).status).toBe(200);

    const guest = browser();
    await startGuest(guest);
    await answerRound(guest, "guest-round");
    await complete(guest, "colors-1", "guest-round");
    await completeLessonWithReveals(guest, "colors-2", "guest-second");
    const guestXp = ((await (await guest.request("/v1/path")).json()) as { profile: { xp: number } }).profile.xp;
    expect((await callback(guest, await begin(guest))).headers.get("Location")).toBe(
      `${origin}/#parent-progress-choice`,
    );
    expect((await post(guest, "/v1/auth/progress-choice", { keep: "guest" })).status).toBe(200);
    expect(await (await guest.request("/v1/path")).json()).toMatchObject({ signedIn: true, profile: { xp: guestXp } });
    expect(
      (
        sqlite.prepare("SELECT owner_id FROM kids_google_identities WHERE subject = ?").get("shared-parent-guest") as {
          owner_id: string;
        }
      ).owner_id,
    ).not.toBe(accountOwner);
    expect(
      (sqlite.prepare("SELECT count(*) AS n FROM kids_progress WHERE owner_id = ?").get(accountOwner) as { n: number }).n,
    ).toBe(1);
  });

  it("rate limits only new guest sessions per client IP (IPv6 by /64)", async () => {
    const { browser, env } = fixture();
    const seen: string[] = [];
    let allowed = 1;
    env.AUTH_LIMITER = {
      limit: async ({ key }) => {
        seen.push(key);
        return { success: allowed-- > 0 };
      },
    };
    const first = browser();
    const ip = (n: number) => ({ "CF-Connecting-IP": `2001:db8:1:2::${n}` });
    expect((await first.request("/v1/auth/session", { method: "POST", headers: ip(1) })).status).toBe(200);
    // Returning visitor with a valid cookie is never limited.
    expect((await first.request("/v1/auth/session", { method: "POST", headers: ip(1) })).status).toBe(200);
    const blocked = await browser().request("/v1/auth/session", { method: "POST", headers: ip(2) });
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ error: "rate_limited" });
    expect(seen).toEqual(["2001:db8:1:2", "2001:db8:1:2"]);
    expect((await first.request("/v1/path")).status).toBe(200);
  });

  it("buckets IPv6 by normalized /64 and IPv4-mapped by IPv4", () => {
    expect(clientKey("2001:db8::1")).toBe("2001:db8:0:0");
    expect(clientKey("2001:0db8:0000:0000:abcd::9")).toBe("2001:db8:0:0");
    expect(clientKey("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(clientKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("deletes all of the owner's data and only theirs", async () => {
    const { browser, sqlite } = fixture();
    const owned = (ownerId: string) =>
      ["kids_progress", "child_word_mastery", "kids_sessions", "kids_google_identities"].reduce(
        (sum, table) =>
          sum +
          Number(
            (sqlite.prepare(`SELECT count(*) AS n FROM ${table} WHERE owner_id = ?`).get(ownerId) as { n: number }).n,
          ),
        0,
      );
    const [a, b] = [browser(), browser()];
    for (const guest of [a, b]) {
      await startGuest(guest);
      await guest.request("/v1/path");
      await post(guest, "/v1/training/review?course=ru", {
        reviews: [{ wordId: "w-red", rating: "hard" }],
      });
      await answerRound(guest, `del-${guest === a ? "a" : "b"}`);
    }
    const owners = (sqlite.prepare("SELECT owner_id FROM kids_sessions").all() as { owner_id: string }[]).map(
      (r) => r.owner_id,
    );
    expect(owners).toHaveLength(2);
    const before = owners.map(owned);
    expect(before.every((n) => n >= 1)).toBe(true);
    const res = await post(a, "/v1/account/delete?course=ru");
    expect(sqlite.prepare("SELECT count(*) AS n FROM kids_progress").get()).toMatchObject({ n: 2 });
    expect(sqlite.prepare("SELECT count(*) AS n FROM child_word_mastery").get()).toMatchObject({ n: 1 });
    expect(res.status).toBe(200);
    expect(a.cookies.size).toBe(0);
    const after = owners.map(owned);
    expect(after.filter((n) => n === 0)).toHaveLength(1);
    expect(after.some((n, i) => n === before[i])).toBe(true);
    expect((await a.request("/v1/path")).status).toBe(401);
    expect((await b.request("/v1/path")).status).toBe(200);
  });

  it("counts matching vocabulary once by curriculum ID, never by exercise-local ID", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    await check(a, "animals-2", "farm", "a2-1", "completed");
    expect((await complete(a, "animals-2", "farm")).status).toBe(409);
    expect(await (await a.request("/v1/path")).json()).not.toHaveProperty("profile.weeklyDays");
    const result = await completeLessonWithReveals(a, "animals-2", "farm");
    expect(result.status).toBe(200);
    const { profile } = (await result.json()) as { profile: { weeklyDays: Array<{ wordIds: string[] }> } };
    const words = profile.weeklyDays[0]?.wordIds;
    expect(words).toEqual(expect.arrayContaining(["w-dog", "w-cat", "w-fish", "w-bird", "w-horse"]));
    expect(words).not.toContain("p1");
    expect(new Set(words).size).toBe(words?.length);
  });

  it("buckets lesson summaries at Tashkent midnight and prunes expired days after a restart", () => {
    const midnight = Date.UTC(2026, 11, 31, 19);
    const day = 86_400_000;
    const owner = "parent";
    const legacy = new KidsStore();
    legacy.recordMemoryRound(owner, "topic-colors", 3);
    const original = legacy.snapshot(owner);
    expect(original.profile.weeklyDays).toBeUndefined();
    const store = new KidsStore(original);
    const play = (now: number, attempt: string) => {
      for (const [item = "", answer = ""] of [
        ["c1-1", "red"],
        ["c1-2", "blue"],
        ["c1-3", "yellow"],
        ["c1-transfer", "red"],
      ]) {
        store.checkItem(owner, "colors-1", item, answer, now, attempt);
      }
      expect(store.completeLesson(owner, "colors-1", 0, 1, attempt, now, true).ok).toBe(true);
    };
    play(midnight - 1, "last");
    play(midnight, "first");
    const history = store.getPath(owner, midnight).profile.weeklyDays;
    expect(history).toEqual(
      ["2026-12-31", "2027-01-01"].map((date) => ({
        day: date,
        lessons: 1,
        independent: 4,
        assisted: 0,
        missed: 0,
        recalled: 0,
        wordIds: ["w-red", "w-blue", "w-yellow"],
      })),
    );
    history?.[0]?.wordIds.pop();
    for (let n = 1; n <= 12; n++) play(midnight + n * day, "day-" + n);
    const persisted = store.snapshot(owner, midnight + 12 * day);
    expect(persisted.profile.weeklyDays).toHaveLength(14);
    expect(persisted.profile.weeklyDays?.[0]?.wordIds).toHaveLength(3);
    expect(persisted.profile.bestMemoryPairs).toEqual({ "topic-colors": 3 });
    const restored = new KidsStore(persisted);
    const later = midnight + 13 * day;
    expect(restored.getPath(owner, later).profile.weeklyDays?.[0]?.day).toBe("2027-01-01");
    expect(restored.snapshot(owner, later).profile.weeklyDays).toHaveLength(13);
    expect(restored.getPath(owner, midnight + 26 * day).profile.weeklyDays).toEqual([]);
  });

  it("advances streak across Tashkent days after an answer", () => {
    const store = new KidsStore();
    const day1 = Date.UTC(2026, 11, 8, 10);
    const day2 = Date.UTC(2026, 11, 9, 10);
    store.completeLesson("parent", "colors-1", 3, 3, "first", day1);
    store.checkItem("parent", "animals-1", "a1-1", "cat", day2);
    expect(store.completeLesson("parent", "animals-1", 3, 3, "second", day2)).toMatchObject({
      ok: true,
      profile: { streakDays: 2, dailyLessonsUsed: 1 },
    });
  });

  it("recovers one missed streak day without consuming a replay's free lesson quota", () => {
    const store = new KidsStore();
    const day = (date: number) => Date.UTC(2026, 11, date, 9);
    store.completeLesson("parent", "colors-1", 4, 4, "first", day(8));
    store.completeLesson("parent", "colors-1", 4, 4, "replay", day(9));
    expect(store.getPath("parent", day(11))).toMatchObject({ streakCanRecover: true, profile: { streakDays: 2 } });
    expect(store.completeLesson("parent", "colors-1", 4, 4, "recovery", day(11))).toMatchObject({
      streakRecovered: true,
      profile: { streakDays: 3, dailyLessonsUsed: 0 },
    });
    expect(store.getPath("parent", day(13))).toMatchObject({ streakCanRecover: false, profile: { streakDays: 0 } });
  });

  it("serves dynamic curriculum from D1 via Drizzle and reflects live admin updates", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);

    // First read auto-seeds 24 topics into D1
    const initialPath = (await (await a.request("/v1/path")).json()) as { topics: { id: string }[] };
    expect(initialPath.topics).toHaveLength(24);

    // Dynamically add topic #25 + word + lesson through Drizzle admin API
    expect(
      (
        await post(a, "/v1/admin/topics", {
          id: "topic-space",
          order: 25,
          titleUz: "Koinot",
          titleEn: "Space",
          descriptionUz: "Sayyoralar va raketalar.",
          artUrl: "/art/nature.jpg",
        })
      ).status,
    ).toBe(200);

    expect(
      (
        await post(a, "/v1/admin/words", {
          id: "w-rocket",
          topicId: "topic-space",
          en: "Rocket",
          uz: "Raketa",
          phoneticUz: "rokit",
          exampleEn: "The rocket flies high.",
          exampleUz: "Raketa baland uchadi.",
          visual: "🚀",
          difficulty: 2,
          tags: ["noun", "space"],
        })
      ).status,
    ).toBe(200);

    const updatedPath = (await (await a.request("/v1/path")).json()) as { topics: { id: string }[] };
    expect(updatedPath.topics).toHaveLength(25);
    expect(updatedPath.topics[24]?.id).toBe("topic-space");

    const vocab = (await (await a.request("/v1/vocabulary")).json()) as {
      words: { id: string; difficulty?: number }[];
    };
    expect(vocab.words.some((w) => w.id === "w-rocket" && w.difficulty === 2)).toBe(true);
  });

  it("adds new bundled topics to an already-seeded D1 without overwriting admin edits", async () => {
    const { browser, env, sqlite } = fixture();
    const a = browser();
    await startGuest(a);
    expect(((await (await a.request("/v1/path")).json()) as { topics: unknown[] }).topics).toHaveLength(24);

    // Simulate a DB seeded before the explorer topics shipped, plus an admin edit on a seed row.
    const newTopics = "('topic-weather','topic-sea','topic-jobs','topic-sports','topic-city','topic-kitchen')";
    sqlite.exec(`
      DELETE FROM curriculum_lesson_items WHERE lesson_id IN (SELECT id FROM curriculum_lessons WHERE topic_id IN ${newTopics});
      DELETE FROM curriculum_lessons WHERE topic_id IN ${newTopics};
      DELETE FROM curriculum_words WHERE topic_id IN ${newTopics};
      DELETE FROM curriculum_topics WHERE id IN ${newTopics};
      UPDATE curriculum_topics SET title_uz = 'Ranglar (admin)' WHERE id = 'topic-colors';
    `);

    const path = (await (await a.request("/v1/path")).json()) as {
      topics: { id: string; titleUz: string; lessons: unknown[] }[];
    };
    expect(path.topics).toHaveLength(24);
    expect(path.topics[23]).toMatchObject({ id: "topic-kitchen" });
    expect(path.topics[23]?.lessons).toHaveLength(3);
    expect(path.topics[0]?.titleUz).toBe("Ranglar (admin)");
    expect((await a.request("/v1/lessons/weather-1")).status).toBe(200);

    // Steady state: nothing missing, so no seed batch runs again.
    const batch = vi.spyOn(env.DB, "batch");
    expect((await a.request("/v1/path")).status).toBe(200);
    expect(batch).not.toHaveBeenCalled();

    // Admin trims a seed lesson's items; the next read must keep the trim (no item-level re-seed).
    const intro = CURRICULUM.find((t) => t.id === "topic-weather")?.lessons[0]?.items[0];
    expect(
      (
        await post(a, "/v1/admin/lessons", {
          id: "weather-1",
          topicId: "topic-weather",
          order: 1,
          titleUz: "Issiq va sovuq",
          gameType: "picture_pick",
          items: [intro],
        })
      ).status,
    ).toBe(200);
    expect((await a.request("/v1/path")).status).toBe(200);
    const trimmed = (await (await a.request("/v1/lessons/weather-1")).json()) as {
      lesson: { items: { id: string }[] };
    };
    expect(trimmed.lesson.items.map((i) => i.id)).toEqual(["we1-intro"]);
  });

  it("runs dynamic Boss Challenge (sentence_build + memory_match) and SM-2 spaced repetition", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);

    const bossRes = await a.request("/v1/topics/topic-colors/boss");
    expect(bossRes.status).toBe(200);
    const { lesson } = (await bossRes.json()) as {
      lesson: {
        id: string;
        items: Array<{
          id: string;
          type: string;
          words?: string[];
          hintUz?: string;
          options?: Array<{ label: string }>;
        }>;
      };
    };
    expect(lesson.id).toBe("boss:topic-colors");
    // A listen hint must not name any answer option.
    for (const item of lesson.items.filter((i) => i.type === "listen_pick")) {
      for (const option of item.options ?? [])
        expect((item.hintUz ?? "").toLowerCase()).not.toContain(option.label.toLowerCase());
    }
    expect(lesson.items).toHaveLength(6);
    expect(lesson.items.some((i) => i.type === "sentence_build")).toBe(true);
    expect(lesson.items.some((i) => i.type === "memory_match")).toBe(true);
    for (const item of lesson.items) {
      expect(item).not.toHaveProperty("targetSentence");
      expect(item).not.toHaveProperty("correctOptionId");
      expect(item).not.toHaveProperty("targetWord");
    }

    // SM-2 training cards + rating persistence in Drizzle
    const deckRes = await a.request("/v1/training/cards?topicId=topic-colors&limit=5");
    expect(deckRes.status).toBe(200);
    const deck = (await deckRes.json()) as { cards: Array<{ word: { id: string }; level: string }> };
    expect(deck.cards).toHaveLength(5);

    const firstWordId = deck.cards[0]?.word.id;
    const secondWordId = deck.cards[1]?.word.id;
    const reviewRes = await post(a, "/v1/training/review", {
      reviews: [
        { wordId: firstWordId, rating: "easy" },
        { wordId: secondWordId, rating: "again" },
      ],
    });
    expect(reviewRes.status).toBe(200);
    const reviewed = (await reviewRes.json()) as {
      xpEarned: number;
      results: Array<{ wordId: string; level: string; lapses: number }>;
    };
    expect(reviewed.xpEarned).toBe(5);
    expect(reviewed.results[0]).toMatchObject({ wordId: firstWordId, level: "learning", lapses: 0 });
    expect(reviewed.results[1]).toMatchObject({ wordId: secondWordId, level: "learning", lapses: 1 });

    // Re-fetching cards prioritizes the lapsed word first
    const nextDeck = (await (await a.request("/v1/training/cards?topicId=topic-colors&limit=5")).json()) as {
      cards: Array<{ word: { id: string }; lapses: number }>;
    };
    expect(nextDeck.cards[0]?.word.id).toBe(secondWordId);
    expect(nextDeck.cards[0]?.lapses).toBe(1);
  });
});
