import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createKidsApp } from "./index";
import { FREE_DAILY_LIMIT, KidsStore } from "./store";
import type { Bindings } from "./auth";

const origin = "http://localhost:5176";
const apiOrigin = "http://localhost:8789";
const migration = readFileSync(new URL("../migrations/0002_accounts_progress.sql", import.meta.url), "utf8");

function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(migration);
  const env: Bindings = {
    ENVIRONMENT: "development", APP_ORIGIN: origin, API_ORIGIN: apiOrigin, ALLOWED_ORIGINS: origin,
    DB: {
      prepare(sql) {
        const query = sqlite.prepare(sql);
        const statement = (params: (string | number | null)[]): ReturnType<Bindings["DB"]["prepare"]> => ({
          bind: (...values) => statement(values),
          first: async <T>() => (query.get(...params) ?? null) as T | null,
          run: async () => ({ meta: { changes: Number(query.run(...params).changes) } }),
        });
        return statement([]);
      },
    },
  };

  function browser() {
    const cookies = new Map<string, string>();
    return {
      cookies,
      async request(path: string, init: RequestInit = {}) {
        const response = await createKidsApp().request(path, {
          ...init,
          headers: {
            Origin: origin,
            Cookie: [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; "),
            ...init.headers,
          },
        }, env);
        for (const line of response.headers.getSetCookie()) {
          const [pair] = line.split(";");
          const [name, value] = pair.split("=");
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
const check = (browser: Browser, attemptId: string, itemId: string, answer: string, phase = "first") =>
  post(browser, "/v1/lessons/colors-1/check", { attemptId, itemId, answer, phase });
const complete = (browser: Browser, attemptId: string) =>
  post(browser, "/v1/lessons/colors-1/complete", { attemptId });

async function answerRound(browser: Browser, attemptId: string) {
  for (const [id, answer] of [["c1-1", "red"], ["c1-2", "blue"], ["c1-3", "yellow"], ["c1-transfer", "red"]]) {
    expect((await check(browser, attemptId, id, answer)).status).toBe(200);
  }
}

afterEach(() => vi.unstubAllGlobals());

describe("D1 progress and parent sessions", () => {
  it("isolates guests, blocks untrusted writes and returns the curriculum", async () => {
    const { browser } = fixture();
    const a = browser();
    expect((await a.request("/v1/path", { headers: { "X-Parent-Id": "demo-parent" } })).status).toBe(401);
    expect((await a.request("/v1/auth/session", { method: "POST", headers: { Origin: "https://example.org" } })).status).toBe(403);
    const boot = await startGuest(a);
    expect(boot.headers.getSetCookie()[0]).toContain("HttpOnly");
    expect(boot.headers.get("Cache-Control")).toBe("no-store");
    const path = await (await a.request("/v1/path")).json() as { topics: unknown[]; remainingFreeLessons: number };
    expect(path.topics).toHaveLength(10);
    expect(path.remainingFreeLessons).toBe(FREE_DAILY_LIMIT);
    const b = browser();
    await startGuest(b);
    await answerRound(a, "round-a");
    await complete(a, "round-a");
    expect(await (await b.request("/v1/path")).json()).toMatchObject({ profile: { xp: 0, albumIds: [] } });
    expect((await a.request("/v1/parent/settings", { method: "PATCH" })).status).toBe(403);
    expect((await post(a, "/v1/parent/upgrade")).status).toBe(503);
  });

  it("stores actual answers across requests and awards once under concurrent completion", async () => {
    const { browser } = fixture();
    const a = browser();
    await startGuest(a);
    const lesson = await (await a.request("/v1/lessons/colors-1")).json() as { lesson: { items: unknown[] } };
    for (const item of lesson.lesson.items) expect(item).not.toHaveProperty("correctOptionId");
    expect((await complete(a, "round-a")).status).toBe(409);
    expect(await (await check(a, "round-a", "c1-1", "reveal", "reveal")).json()).toMatchObject({ correct: false, correctAnswer: "Qizil olma" });
    expect(await (await check(a, "round-a", "c1-1", "red", "retry")).json()).toMatchObject({ firstStatus: "assisted" });
    await check(a, "round-a", "c1-2", "blue", "helped");
    await check(a, "round-a", "c1-3", "yellow");
    await check(a, "round-a", "c1-transfer", "red");
    expect(await (await check(a, "round-a", "c1-1", "red", "review")).json()).toMatchObject({ correctAnswer: "Qizil atirgul" });

    const both = await Promise.all([complete(a, "round-a"), complete(a, "round-a")]);
    const [first, second] = await Promise.all(both.map((response) => response.json()));
    expect(first).toEqual(second);
    expect(first).toMatchObject({ accuracy: 50, profile: {
      xp: 40, dailyLessonsUsed: 1, albumIds: ["w-red"], lastPractice: { independent: 2, assisted: 2, recalled: 1 },
    } });
    await answerRound(a, "round-b");
    await answerRound(a, "round-c");
    await answerRound(a, "round-d");
    const outcomes = await Promise.all(["round-b", "round-c", "round-d"].map((id) => complete(a, id)));
    expect(outcomes.map((res) => res.status).sort()).toEqual([200, 200, 402]);
  });

  it("validates Google state and signature, links guest progress, revokes logout, and restores the account", async () => {
    const { browser, env } = fixture();
    env.GOOGLE_CLIENT_ID = "test-client";
    env.GOOGLE_CLIENT_SECRET = "not-a-production-secret";
    const keys = await crypto.subtle.generateKey({
      name: "RSASSA-PKCS1-v1_5", modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256",
    }, true, ["sign", "verify"]);
    const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
    let nonce: string | null = null;
    let audience = env.GOOGLE_CLIENT_ID;
    const mockFetch = vi.fn(async (url: string) => {
      if (url.endsWith("/certs")) return Response.json({ keys: [{ ...publicKey, kid: "test-key" }] });
      const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
      const now = Math.floor(Date.now() / 1000);
      const jwt = `${encode({ alg: "RS256", kid: "test-key" })}.${encode({
        iss: "https://accounts.google.com", aud: audience, sub: "test-parent", nonce, iat: now, exp: now + 300,
      })}`;
      const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(jwt));
      return Response.json({ id_token: `${jwt}.${Buffer.from(signature).toString("base64url")}` });
    });
    vi.stubGlobal("fetch", mockFetch);
    const a = browser();
    await startGuest(a);
    await answerRound(a, "round-a");
    await complete(a, "round-a");
    const oldGuest = a.cookies.get("kids_guest")!;
    const begin = async (client: Browser) => {
      const start = await client.request("/v1/auth/google/start");
      const target = new URL(start.headers.get("Location")!);
      expect(target.searchParams.get("code_challenge_method")).toBe("S256");
      nonce = target.searchParams.get("nonce");
      return target.searchParams.get("state");
    };
    const callback = (client: Browser, state: string | null) => client.request(`/v1/auth/google/callback?state=${state}&code=fixture`);
    await begin(a);
    expect((await callback(a, "invalid")).headers.get("Location")).toContain("#parent-login-error");
    expect(mockFetch).not.toHaveBeenCalled();
    audience = "wrong-client";
    expect((await callback(a, await begin(a))).headers.get("Location")).toContain("#parent-login-error");
    audience = env.GOOGLE_CLIENT_ID;
    expect((await callback(a, await begin(a))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect(await (await a.request("/v1/path")).json()).toMatchObject({ signedIn: true, profile: { xp: 60, albumIds: ["w-red"] } });
    const guestReplay = browser();
    guestReplay.cookies.set("kids_guest", oldGuest);
    expect((await guestReplay.request("/v1/path")).status).toBe(401);
    expect((await a.request("/v1/parent/settings", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childName: "Ali" }),
    })).status).toBe(200);
    const oldParent = a.cookies.get("kids_parent")!;
    expect((await post(a, "/v1/auth/logout")).status).toBe(200);
    a.cookies.set("kids_parent", oldParent);
    expect((await a.request("/v1/path")).status).toBe(401);

    const b = browser();
    await startGuest(b);
    expect((await callback(b, await begin(b))).headers.get("Location")).toBe(`${origin}/#parent`);
    expect(await (await b.request("/v1/path")).json()).toMatchObject({ signedIn: true, profile: { childName: "Ali", xp: 60 } });
  });

  it("advances streak across Tashkent days after an answer", () => {
    const store = new KidsStore();
    const day1 = Date.UTC(2026, 11, 8, 10);
    const day2 = Date.UTC(2026, 11, 9, 10);
    store.completeLesson("parent", "colors-1", 3, 3, "first", day1);
    store.checkItem("parent", "animals-1", "a1-1", "cat", day2);
    expect(store.completeLesson("parent", "animals-1", 3, 3, "second", day2)).toMatchObject({
      ok: true, profile: { streakDays: 2, dailyLessonsUsed: 1 },
    });
  });
});
